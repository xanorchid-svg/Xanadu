/* global Buffer */
// The picture in a gathering's link preview (WhatsApp, iMessage, Instagram…). Flyers are stored as WebP and in
// every shape; WhatsApp on phones often shows no picture for WebP, and crops tall flyers to a sliver. This turns
// the organizer's flyer into a 1200×630 JPEG: the whole flyer, centered, over a soft blurred copy of itself.
import sharp from 'sharp'

const SUPABASE = 'https://gutqzqxybcnnpwfbkjsq.supabase.co'
const KEY = 'sb_publishable_7jInxBTTLrcqSP_OgCZApA_NlZG8Mpg'
const W = 1200
const H = 630
// only pictures the site itself stores
const ALLOWED = /^https:\/\/(gutqzqxybcnnpwfbkjsq\.supabase\.co\/storage\/v1\/object\/public\/|(www\.|app\.)?dreamxanadu\.com\/)/

export default async function handler(req, res) {
  const id = String(req.query.id ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(id)) { res.status(404).end(); return }
  try {
    const r = await fetch(`${SUPABASE}/rest/v1/community_events?id=eq.${id}&status=eq.live&select=photo_url`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
    })
    const [e] = await r.json()
    if (!e?.photo_url || !ALLOWED.test(e.photo_url)) { res.status(404).end(); return }
    const pic = await fetch(e.photo_url)
    if (!pic.ok) throw new Error(`flyer ${pic.status}`)
    const src = Buffer.from(await pic.arrayBuffer())

    const backdrop = await sharp(src).resize(W, H, { fit: 'cover' }).blur(28).modulate({ brightness: 0.45 }).toBuffer()
    const flyer = await sharp(src).resize(W - 80, H - 40, { fit: 'inside' }).toBuffer({ resolveWithObject: true })
    const jpg = await sharp(backdrop)
      .composite([{ input: flyer.data, left: Math.round((W - flyer.info.width) / 2), top: Math.round((H - flyer.info.height) / 2) }])
      .jpeg({ quality: 80, progressive: true, mozjpeg: true })
      .toBuffer()

    res.setHeader('Content-Type', 'image/jpeg')
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800')
    res.status(200).send(jpg)
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store')
    res.status(502).send(String(err?.message ?? err))
  }
}
