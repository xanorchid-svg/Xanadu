// Small, fast reads of Xanadu's public data (live gatherings, studio classes, local recommendations) straight from
// the database's REST API, without the full Supabase client. That client is ~250 KB, almost all of it sign-in code,
// so it now loads only when someone signs up, applies or finishes joining (see auth() below).
// Same project and publishable key as src/lib/account.js; the public can only read what row-level security allows.
const API = 'https://auth.dreamxanadu.com'
const KEY = 'sb_publishable_7jInxBTTLrcqSP_OgCZApA_NlZG8Mpg'
const HEADERS = { apikey: KEY, Authorization: `Bearer ${KEY}` }

/**
 * Read rows: select('community_events', { select: 'id,title', status: 'eq.live', order: 'start_date.asc.nullslast', limit: 400 })
 * Filters use PostgREST syntax (eq., in.(...), etc.). Resolves to { data, error } like the Supabase client.
 */
export async function select(table, params = {}) {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))
  try {
    const r = await fetch(`${API}/rest/v1/${table}?${qs}`, { headers: HEADERS })
    if (!r.ok) return { data: null, error: { message: await r.text() } }
    return { data: await r.json(), error: null }
  } catch (e) {
    return { data: null, error: { message: e.message } }
  }
}

/**
 * A public list (events, classes, recommendations) from the site's own copy on Vercel, kept for a minute close to
 * the visitor (api/live.js). Falls back to reading the database directly if that copy can't be reached
 * (for example while running the site locally).
 */
export async function liveList(kind, table, params) {
  try {
    const r = await fetch(`/api/live?kind=${kind}`)
    if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) return { data: await r.json(), error: null }
  } catch { /* fall through */ }
  return select(table, params)
}

/** Call a public database function. Resolves to { data, error } like supabase.rpc. */
export async function rpc(fn, args = {}) {
  try {
    const r = await fetch(`${API}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { ...HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      keepalive: true,
    })
    const text = await r.text()
    let body = null
    try { body = text ? JSON.parse(text) : null } catch { body = text }
    if (!r.ok) return { data: null, error: { message: body?.message || text || 'Request failed' } }
    return { data: body, error: null }
  } catch (e) {
    return { data: null, error: { message: e.message } }
  }
}

/** The sign-up and application helpers (and the full Supabase client), loaded only when they're needed. */
export const auth = () => import('./account')
