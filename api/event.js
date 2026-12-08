/* global process */
// Link previews for WhatsApp, Instagram, iMessage and the rest. The site is a single-page app, so link
// previewers (which don't run JavaScript) would only ever see the home page's title and picture. This function
// serves the site's empty page shell (dist/app.html) with the right title, description and picture for one gathering (/event/:id) or for
// the Gatherings page, then the app loads as usual.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const SUPABASE = 'https://gutqzqxybcnnpwfbkjsq.supabase.co'
const KEY = 'sb_publishable_7jInxBTTLrcqSP_OgCZApA_NlZG8Mpg'
const SITE = 'https://www.dreamxanadu.com'

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const verOf = (u) => [...u].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36)
const day = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

let shell = ''
async function indexHtml(host) {
  if (shell) return shell
  try { shell = readFileSync(join(process.cwd(), 'dist', 'app.html'), 'utf8'); return shell } catch { /* not bundled */ }
  const res = await fetch(`https://${host && /^(www\.)?dreamxanadu\.com$/i.test(host) ? host : 'dreamxanadu.com'}/app.html`)
  shell = await res.text()
  return shell
}

function withMeta(html, m) {
  const tags = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:type" content="${m.type ?? 'website'}" />`,
    `<meta property="og:url" content="${esc(m.url)}" />`,
    `<meta property="og:image" content="${esc(m.image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:site_name" content="Xanadu" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
    `<meta name="twitter:image" content="${esc(m.image)}" />`,
  ].join('\n    ')
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    .replace(/<meta\s+(name|property)="(description|og:[^"]+|twitter:[^"]+)"[^>]*>\s*/gi, '')
    .replace(/<head>/i, `<head>\n    ${tags}`)
}

export default async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || ''
  const html = await indexHtml(host)
  let meta = null

  if (req.query.page === 'gatherings') {
    meta = {
      title: 'Gatherings in Nosara · Xanadu',
      description: 'Classes, circles, ceremonies, dance, breathwork and retreats around Nosara, Costa Rica. Open to everyone, updated every day.',
      url: `${SITE}/gatherings`, image: `${SITE}/og-gatherings.jpg`,
    }
  } else if (/^[0-9a-f-]{36}$/i.test(req.query.id ?? '')) {
    try {
      const r = await fetch(`${SUPABASE}/rest/v1/community_events?id=eq.${req.query.id}&status=eq.live&select=title,description,start_date,end_date,start_time,venue,town,price_note,photo_url`, {
        headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
      })
      const [e] = await r.json()
      if (e) {
        const when = e.start_date ? `${day(e.start_date)}${e.end_date && e.end_date !== e.start_date ? ` – ${day(e.end_date)}` : ''}${e.start_time ? ` · ${e.start_time}` : ''}` : ''
        const where = [e.venue, e.town].filter(Boolean).join(', ')
        meta = {
          title: `${e.title} · ${when || 'Nosara'}`,
          description: [where, e.price_note, (e.description ?? '').slice(0, 160)].filter(Boolean).join(' · '),
          url: `${SITE}/event/${req.query.id}`,
          // the flyer as a JPEG sized for previews (api/og.js); v= changes when the flyer does, so apps refetch it
          image: e.photo_url ? `${SITE}/api/og?id=${req.query.id}&v=${verOf(e.photo_url)}` : `${SITE}/og-gatherings.jpg`,
          type: 'article',
        }
      }
    } catch { /* fall back to the plain page */ }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600')
  res.status(200).send(meta ? withMeta(html, meta) : html)
}
