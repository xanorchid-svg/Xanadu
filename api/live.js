// What's on, kept for a minute on Vercel's servers around the world, so a visitor in Nosara gets the list from a
// server close by instead of waiting on the database each time. Only public, approved rows: the same reads the site
// made straight from Supabase (row-level security still decides what the publishable key can see).
// Keep each query in step with the page that uses it (src/lib/events.js, src/components/LookingFor.jsx).
const SUPABASE = 'https://gutqzqxybcnnpwfbkjsq.supabase.co'
const KEY = 'sb_publishable_7jInxBTTLrcqSP_OgCZApA_NlZG8Mpg'

export const QUERIES = {
  events: ['community_events', {
    select: 'id,title,description,start_date,end_date,start_time,end_time,venue,town,price_note,contact,link,tags,photo_url,space_id,facilitator_id',
    status: 'eq.live', order: 'start_date.asc.nullslast', limit: '400',
  }],
  classes: ['studio_classes', {
    select: 'id,studio,title,weekday,class_date,start_time,end_time,teacher,room,price_note,venue,town,contact,link,tags,notes,checked_on',
    active: 'eq.true', limit: '1000',
  }],
  recommendations: ['community_recommendations', {
    select: 'id,ask,category,name,about,area,website,instagram,google_place_id,mentions,asked_on,has_contact',
    status: 'eq.live',
  }],
}

export default async function handler(req, res) {
  const q = QUERIES[req.query.kind]
  if (!q) { res.status(404).json({ error: 'unknown list' }); return }
  try {
    const r = await fetch(`${SUPABASE}/rest/v1/${q[0]}?${new URLSearchParams(q[1])}`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
    })
    if (!r.ok) throw new Error(`database said ${r.status}`)
    const rows = await r.json()
    // fresh for a minute; for two more, the last copy is served instantly while a new one is fetched behind it
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=120')
    res.status(200).json(rows)
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store')
    res.status(502).json({ error: e.message })
  }
}
