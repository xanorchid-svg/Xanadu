// "Looking for something else?" — what the Nosara community recommends when someone asks in the WhatsApp groups.
// Reads public.community_recommendations (status 'live' only; the team reviews the rest first).
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/account'
import { logClick } from '../lib/events'

const ORDER = ['Health & healing', 'Bodywork & beauty', 'Movement & practice', 'Kids & family', 'Pets', 'Home & repairs', 'Cars & getting around', 'Food & shops', 'Stays & spaces']

/** Costa Rican mobiles (6, 7, 8…) and foreign numbers open WhatsApp; landlines (2…) open the phone. */
function phoneLink(phone = '') {
  const d = phone.replace(/[^\d]/g, '')
  if (!d) return null
  const n = d.length === 8 ? `506${d}` : d
  const landline = n.startsWith('5062')
  return landline ? { href: `tel:+${n}`, label: 'Call', kind: 'phone' } : { href: `https://wa.me/${n}`, label: 'WhatsApp', kind: 'whatsapp' }
}
const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } }
const reviewsOf = (id) => id ? `https://www.google.com/maps/place/?q=place_id:${id}` : ''

function Rec({ r }) {
  const p = phoneLink(r.phone)
  const tap = (kind) => () => logClick(null, kind, r.name)
  return (
    <li className="lf-rec">
      <div className="lf-rec-top">
        <b>{r.name}</b>
        {r.mentions > 1 && <span className="lf-count">Recommended {r.mentions}×</span>}
      </div>
      {r.about && <p>{r.about}</p>}
      {r.area && <small>{r.area}</small>}
      <p className="lf-actions">
        {p && <a href={p.href} target="_blank" rel="noopener" onClick={tap(p.kind)}>{p.label}</a>}
        {r.website && <a href={r.website} target="_blank" rel="noopener" onClick={tap('link')}>{host(r.website)}</a>}
        {r.instagram && <a href={`https://instagram.com/${r.instagram}`} target="_blank" rel="noopener" onClick={tap('instagram')}>@{r.instagram}</a>}
        {r.email && <a href={`mailto:${r.email}`} onClick={tap('email')}>Email</a>}
        {r.google_place_id && <a href={reviewsOf(r.google_place_id)} target="_blank" rel="noopener" onClick={tap('link')}>Google reviews</a>}
      </p>
    </li>
  )
}

export default function LookingFor() {
  const [rows, setRows] = useState([])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [open, setOpen] = useState(() => new Set())

  useEffect(() => {
    let live = true
    supabase.from('community_recommendations')
      .select('id, ask, category, name, about, area, phone, website, instagram, email, google_place_id, mentions, asked_on')
      .eq('status', 'live')
      .then(({ data }) => { if (live && data) setRows(data) }, () => {})
    return () => { live = false }
  }, [])

  // One card per thing people asked for, its recommendations most-mentioned first.
  const asks = useMemo(() => {
    const s = q.trim().toLowerCase()
    const hit = (r) => !s || [r.ask, r.name, r.about, r.area, r.category].join(' ').toLowerCase().includes(s)
    const by = new Map()
    for (const r of rows) {
      if (cat && r.category !== cat) continue
      if (!hit(r)) continue
      const k = r.ask
      if (!by.has(k)) by.set(k, { ask: k, category: r.category, recs: [], latest: r.asked_on || '' })
      const a = by.get(k)
      a.recs.push(r)
      if ((r.asked_on || '') > a.latest) a.latest = r.asked_on
    }
    const list = [...by.values()]
    list.forEach((a) => a.recs.sort((x, y) => y.mentions - x.mentions || x.name.localeCompare(y.name)))
    return list.sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category) || b.recs.reduce((n, r) => n + r.mentions, 0) - a.recs.reduce((n, r) => n + r.mentions, 0))
  }, [rows, q, cat])

  const cats = useMemo(() => ORDER.filter((c) => rows.some((r) => r.category === c)), [rows])
  if (!rows.length) return null
  const searching = !!q.trim()
  const toggle = (k) => setOpen((o) => { const n = new Set(o); n.has(k) ? n.delete(k) : n.add(k); return n })

  return (
    <section className="lf" id="looking-for">
      <div className="lf-threshold" aria-hidden="true"><i /><b>✦</b><i /></div>
      <p className="eyebrow center">Asked and answered by the Nosara community</p>
      <h2 className="display center lf-h">Looking for something else?</h2>
      <p className="body center narrow">When someone in town asks for an IV drip, a chiropractor or an honest mechanic, the community answers. Here’s who they keep recommending.</p>

      <form className="lf-search" role="search" onSubmit={(e) => e.preventDefault()}>
        <svg className="lf-search-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.6-3.6" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="What are you looking for? IV drip, chiropractor, vet…" aria-label="Search what the community recommends" enterKeyHint="search" />
        {q && <button type="button" className="lf-search-x" onClick={() => setQ('')} aria-label="Clear search">×</button>}
      </form>
      {searching && <p className="lf-found">{asks.reduce((n, a) => n + a.recs.length, 0)} {asks.reduce((n, a) => n + a.recs.length, 0) === 1 ? 'recommendation' : 'recommendations'} for “{q.trim()}”</p>}
      <div className="lf-cats" role="group" aria-label="Kind">
        <button type="button" className={`cal-chip ${!cat ? 'is-on' : ''}`} onClick={() => setCat('')}>All</button>
        {cats.map((c) => <button key={c} type="button" className={`cal-chip ${cat === c ? 'is-on' : ''}`} onClick={() => setCat(cat === c ? '' : c)}>{c}</button>)}
      </div>

      {!asks.length && <p className="cal-empty">Nothing yet for that. Ask the community, and we’ll add what they say.</p>}
      <div className="lf-grid">
        {asks.map((a) => {
          const shown = searching || open.has(a.ask)
          return (
            <article key={a.ask} className={`lf-ask ${shown ? 'is-open' : ''}`}>
              <button type="button" className="lf-ask-h" aria-expanded={shown} onClick={() => toggle(a.ask)}>
                <small>{a.category}</small>
                <b>{a.ask}</b>
                <span>{a.recs.length === 1 ? a.recs[0].name : `${a.recs.length} recommendations`}</span>
              </button>
              {shown && <ul className="lf-recs">{a.recs.map((r) => <Rec key={r.id} r={r} />)}</ul>}
            </article>
          )
        })}
      </div>
      <p className="rt-sess-host">From the Nosara community WhatsApp groups. Offer one of these yourself? <a href="/apply/facilitator">Apply free as a Facilitator</a> or <a href="/apply/container">as a space</a>.</p>
    </section>
  )
}
