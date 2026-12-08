import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import Shell from '../components/Shell'
import Button from '../components/Button'
import { Reveal, Rise, Shimmer } from '../components/Reveal'
import { openJoin } from '../lib/joinModal'
import Dropdown from '../components/Dropdown'
import { FAMILIES, KIDS_TYPE, SCHOOLS, kidsOnly, addDays, at, categoriesOf, joinMidway, logClick, thumb, showsAfterStart, classesBetween, contactLink, fmtDay, iso, minutes, useEvents, useStudioClasses } from '../lib/events'
import { STUDIOS, locate, miles, spotKey, spotOf } from '../lib/places'
import EventCard from '../components/EventCard'
// import LookingFor from '../components/LookingFor' // paused, see below
import CalendarViews from '../components/CalendarViews'
import { spanLabel, step } from '../lib/calendarSpan'
import { specialOn } from '../lib/specialDays'
import { useHydrated } from '../lib/hydrate'

const EventMap = lazy(() => import('../components/EventMap'))

export { EventCard }

/** Reads a shared view from the address: ?day=weekend&family=Move,Heal&time=Evening&free=1&retreats=1&view=map&q=cacao */
function readParams(today) {
  const p = new URLSearchParams(window.location.search)
  const list = (k) => (p.get(k) ?? '').split(',').map((x) => x.trim()).filter(Boolean)
  const d = p.get('day') ?? ''
  const day = d === 'today' ? today : d === 'tomorrow' ? addDays(today, 1) : d === 'weekend' ? 'weekend' : /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= today ? d : 'all'
  const fams = list('family').map((l) => CHIPS.find((c) => c.label.toLowerCase() === l.toLowerCase())?.family ?? FAMILIES.find((f) => f.label.toLowerCase() === l.toLowerCase())?.label).filter(Boolean)
  const allTypes = FAMILIES.flatMap((f) => f.types)
  const types = [...new Set([...fams.flatMap((f) => FAMILIES.find((x) => x.label === f).types), ...list('type').filter((t) => allTypes.includes(t))])]
  const times = list('time').filter((t) => ['Morning', 'Midday', 'Afternoon', 'Evening'].includes(t))
  const v = (p.get('view') ?? '').toLowerCase()
  return { day, types, times, free: false /* the Free filter is paused for now */, retreats: p.get('retreats') === '1', view: v === 'map' ? 'Map' : v === 'week' ? 'Week' : 'List', q: (p.get('q') ?? '').slice(0, 60) }
}

/** The quick chips: each one is a family of types, in the words people think in. */
const CHIPS = [
  { label: 'Move', family: 'Move' },
  { label: 'Heal', family: 'Still & heal' },
  { label: 'Inner work', family: 'Inner work' },
  { label: 'Gather', family: 'Gather' },
  { label: 'Kids & nature', family: 'Family & nature' },
]
/** Single types up front: one tap shows those gatherings plus every studio's classes, open, for the day picked. */
/** Dance gets its own chip near the front: ecstatic dance and every other dance in one tap. */
const DANCE = ['Ecstatic dance', 'Dance & movement']
const TYPE_CHIPS = [
  { label: 'Yoga', type: 'Yoga' },
  { label: 'Pilates', type: 'Pilates & mobility' },
]
const shortName = (t = '') => t.replace(/\s*(Yoga Resort|Nosara|Studio|Centre|Center)\b/gi, '').replace(/\s+·.*$/, '').trim().slice(0, 22)
const DAYS_AHEAD = 14
/** A studio's website: its home page and the plain address (the schedule itself is shown here on Xanadu). */
const siteOf = (url) => { try { const u = new URL(url); return { href: u.origin, label: u.hostname.replace(/^www\./, '') } } catch { return null } }
/** A retreat or immersion: tagged as one, or several days you book as a whole. */
const isRetreat = (e) => categoriesOf(e).has('Retreats') || (!!e.end_date && e.end_date !== e.start_date && !joinMidway(e))
const nights = (e) => e.end_date && e.end_date !== e.start_date ? Math.round((at(e.end_date) - at(e.start_date)) / 864e5) : 0
const range = (e) => {
  if (!e.end_date || e.end_date === e.start_date) return fmtDay(e.start_date, { weekday: 'short', month: 'short', day: 'numeric' })
  const same = e.start_date.slice(0, 7) === e.end_date.slice(0, 7)
  return `${fmtDay(e.start_date, { month: 'short', day: 'numeric' })} – ${fmtDay(e.end_date, same ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}`
}

/**
 * A flyer as a small picture: portrait, showing the top of the flyer (where the name usually is), sharp on phones.
 * Tapping it opens the whole flyer, readable, without leaving the list.
 */
function FlyerThumb({ e, className, width, contain = false }) {
  if (!e.photo_url) return <span className={className} aria-hidden="true"><i>✦</i></span>
  const open = (ev) => { ev.preventDefault(); ev.stopPropagation(); window.dispatchEvent(new CustomEvent('xanadu:flyer', { detail: { src: e.photo_url, title: e.title, id: e.id } })) }
  const fallback = (ev) => { if (ev.currentTarget.src !== e.photo_url) ev.currentTarget.src = e.photo_url }
  return (
    <span className={`${className} ${contain ? 'is-contain' : ''}`} role="button" tabIndex={0} aria-label={`See the flyer for ${e.title}`}
      onClick={open} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') open(ev) }}>
      {contain && <img className="pic-bg" src={thumb(e.photo_url, 120)} alt="" aria-hidden="true" onError={fallback} />}
      <img src={thumb(e.photo_url, width)} alt="" loading="lazy" decoding="async" onError={fallback} />
      <em className="pic-zoom" aria-hidden="true">⤢</em>
    </span>
  )
}

/** On phones: a small "List yours" button that tucks away while you scroll down and comes back when you scroll up. */
function ListFab() {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const on = () => { const y = window.scrollY; if (Math.abs(y - last) > 8) { setHidden(y > last && y > 300); last = y } }
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return <a href="/share" className={`rt-fab ${hidden ? 'is-hidden' : ''}`} aria-label="List your gathering for free">+ List yours</a>
}

/** Phone-width screens, where every filter folds into one Filters panel. Starts false so the prerendered page matches. */
function useNarrow() {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)')
    const on = () => setNarrow(mq.matches)
    on(); mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return narrow
}

/** Marks the filter bar as stuck (soft shadow, firmer glass) once it's pinned under the menu. */
function StuckSentinel() {
  useEffect(() => {
    const el = document.querySelector('.rt-sentinel')
    const bar = document.querySelector('.rt-bar')
    if (!el || !bar || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => bar.classList.toggle('is-stuck', !e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: '-80px 0px 0px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <div className="rt-sentinel" aria-hidden="true" />
}

/** The whole flyer, on top of the page. */
function FlyerView() {
  const [f, setF] = useState(null)
  useEffect(() => {
    const on = (ev) => setF(ev.detail)
    const esc = (ev) => { if (ev.key === 'Escape') setF(null) }
    window.addEventListener('xanadu:flyer', on)
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('xanadu:flyer', on); window.removeEventListener('keydown', esc) }
  }, [])
  if (!f) return null
  return (
    <div className="flyer-view" data-lenis-prevent role="dialog" aria-label={`Flyer for ${f.title}`} onClick={() => setF(null)}>
      <img src={thumb(f.src, 1200)} onError={(ev) => { if (ev.currentTarget.src !== f.src) ev.currentTarget.src = f.src }} alt={`Flyer for ${f.title}`} onClick={(ev) => ev.stopPropagation()} />
      <div className="flyer-view-bar" onClick={(ev) => ev.stopPropagation()}>
        <a href={`/event/${f.id}`} className="cal-chip is-on">See details</a>
        <button type="button" className="cal-chip" onClick={() => setF(null)}>Close</button>
      </div>
    </div>
  )
}

/** Schools for families here for a season: shown on top whenever Kids & family is picked. */
function Schooling() {
  return (
    <section className="rt-shelf sc-shelf" aria-labelledby="sc-h">
      <div className="rt-shelf-top">
        <h2 className="rt-shelf-h" id="sc-h">Schooling</h2>
        <span className="sc-note">For families here for a season</span>
      </div>
      <div className="rt-shelf-row sc-row">
        {SCHOOLS.map((s) => (
          <a key={s.name} href={s.url} target="_blank" rel="noopener" className="sc iri-border" data-cursor="hover" onClick={() => logClick(null, 'link', s.short)}>
            <small className="sc-kind">{s.kind}</small>
            <b className="sc-name">{s.name}</b>
            <span className="sc-about">{s.about}</span>
            <span className="sc-meta">{s.ages} · {s.where}</span>
            <em className="sc-go">Visit their website ↗</em>
          </a>
        ))}
      </div>
    </section>
  )
}

/** A retreat as a card: the picture first, then the dates and length, what, where and price. */
function RetreatCard({ e }) {
  const n = nights(e)
  return (
    <a href={`/event/${e.id}`} className="rc iri-border" data-cursor="hover">
      <FlyerThumb e={e} className="rc-pic" width={720} contain />
      <span className="rc-body">
        <small className="rc-when">{range(e)}{n ? ` · ${n} night${n > 1 ? 's' : ''}` : ''}</small>
        <b className="rc-title">{e.title}</b>
        <span className="rc-where">{[e.venue, e.town].filter(Boolean).join(' · ')}</span>
        {e.price_note && <span className="rc-price">{e.price_note}</span>}
      </span>
    </a>
  )
}
const FAR = [1, 3, 5, 10, 25]
const LOC_KEY = 'xanadu_location_ok'
const locOk = () => { try { return localStorage.getItem(LOC_KEY) } catch { return null } }
const setLocOk = (v) => { try { localStorage.setItem(LOC_KEY, v) } catch { /* private mode */ } }
const fmtMiles = (m) => m < 0.2 ? 'Right here' : `${m < 10 ? m.toFixed(1) : Math.round(m)} mi away`
const isFree = (e) => /\b(free|gratis|gratuito)\b/i.test(e.price_note ?? '')
const endOf = (e) => e.end_date || e.start_date
/** The parts of the day: morning (before 11), midday (11–2), afternoon (2–5), evening (5 on). */
const TIMES = [
  { label: 'Morning', hint: 'Before 11 am' },
  { label: 'Midday', hint: '11 am – 2 pm' },
  { label: 'Afternoon', hint: '2 – 5 pm' },
  { label: 'Evening', hint: 'From 5 pm' },
]
const partOf = (e) => {
  const m = minutes(e.start_time ?? '')
  if (m >= 24 * 60) return 'Time to be confirmed'
  return m < 11 * 60 ? 'Morning' : m < 14 * 60 ? 'Midday' : m < 17 * 60 ? 'Afternoon' : 'Evening'
}
const PARTS = ['Morning', 'Midday', 'Afternoon', 'Evening', 'Time to be confirmed']
/** The same gathering on more than one date: a weekly or regular gathering. */
const seriesKey = (e) => `${(e.title ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}|${(e.venue ?? '').toLowerCase().slice(0, 12)}`
const weekdayPlural = (d) => `${fmtDay(d, { weekday: 'long' })}s`

/** One gathering as a row: the time big on the left, what and where in the middle, a small picture on the right. */
function EventRow({ e, day, weekly, me }) {
  const spot = me ? spotOf(e) : null
  const verified = !!(e.space_id || e.facilitator_id)
  const t = (e.start_time ?? '').trim().match(/^(\d{1,2}(?::\d{2})?)\s*(am|pm)?/i)
  const running = day && e.start_date < day && !joinMidway(e)
  return (
    <a href={`/event/${e.id}`} className="rr" data-cursor="hover">
      <span className="rr-time">
        {running ? <><b className="rr-on">Ongoing</b><small>until {fmtDay(endOf(e), { month: 'short', day: 'numeric' })}</small></>
          : t ? <><b>{t[1]}</b><small>{(t[2] ?? '').toLowerCase()}</small></> : <small>Time tbc</small>}
      </span>
      <FlyerThumb e={e} className="rr-pic is-flyer" width={480} />
      <span className="rr-body">
        <span className="rr-title">{e.title}</span>
        <span className="rr-where">{[e.venue, e.town].filter(Boolean).join(' · ')}</span>
        <span className="rr-meta">
          {e.price_note && <span>{e.price_note}</span>}
          {spot && <span className="rr-far">{spot.exact ? '' : '~'}{fmtMiles(miles(me, spot))}</span>}
          {weekly && <em className="rr-badge">Weekly</em>}
          {e.end_date && e.end_date !== e.start_date && !running && <em className="rr-badge is-range">{range(e)}{nights(e) ? ` · ${nights(e)} night${nights(e) > 1 ? 's' : ''}` : ''}</em>}
          {verified && <em className="rr-badge is-verified">Verified host ✦</em>}
        </span>
      </span>
    </a>
  )
}

/** The studios' timetable for a day, folded into one line until opened. */
function ClassesFold({ list, open: start = false }) {
  const [open, setOpen] = useState(start)
  if (!list.length) return null
  return (
    <div className={`cls-fold ${open ? 'is-open' : ''}`}>
      <button type="button" className="cls-fold-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span aria-hidden="true">{open ? '−' : '+'}</span> {list.length} studio class{list.length > 1 ? 'es' : ''}
      </button>
      {open && <ul className="cls-list">{list.map((c) => <ClassRow key={c.id + c.date} c={c} />)}</ul>}
    </div>
  )
}

/** Every retreat ahead, by the month it begins. */
function RetreatList({ list }) {
  if (!list.length) return <p className="cal-empty">No retreats match yet. New ones are added every week.</p>
  const by = new Map()
  for (const e of list) { const k = e.start_date.slice(0, 7); by.set(k, [...(by.get(k) ?? []), e]) }
  return [...by.entries()].map(([k, l]) => (
    <section key={k} className="cal-day">
      <h2 className="cal-day-h">{fmtDay(`${k}-01`, { month: 'long', year: 'numeric' })}</h2>
      <div className="rc-grid">{l.map((e) => <RetreatCard key={e.id} e={e} />)}</div>
    </section>
  ))
}

/** A day's gatherings, in morning, afternoon and evening. */
function DayBlock({ day, list, classes, title, series, timed, openClasses, me }) {
  // drop-ins sit at their time on each day they run; anything else that began earlier is "Also running"
  const now = timed ? [] : list.filter((e) => e.start_date < day && !joinMidway(e))
  const rest = list.filter((e) => e.start_date >= day || joinMidway(e))
  return (
    <section className="cal-day">
      {title && (
        <h2 className="cal-day-h">
          {title}
          {specialOn(day).map((x) => <span key={x.label} className={`rt-special is-${x.kind}`}>{x.icon} {x.label}</span>)}
        </h2>
      )}
      {PARTS.map((p) => {
        const items = rest.filter((e) => partOf(e) === p)
        if (!items.length) return null
        return (
          <div key={p} className="rr-part">
            <p className="rr-part-h">{p}</p>
            {items.map((e) => <EventRow key={e.id} e={e} me={me} weekly={series.has(seriesKey(e))} />)}
          </div>
        )
      })}
      {now.length > 0 && (
        <div className="rr-part">
          <p className="rr-part-h">Also running</p>
          {now.map((e) => <EventRow key={e.id} e={e} day={day} me={me} />)}
        </div>
      )}
      <ClassesFold list={classes} open={openClasses} />
      {!list.length && !classes.length && <p className="rr-none">Nothing on this day yet.</p>}
    </section>
  )
}

export default function CalendarPage() {
  const hydrated = useHydrated()
  const today = useMemo(() => iso(new Date()), [])
  const { events, loading, failed } = useEvents({ kids: true })
  const studioClasses = useStudioClasses()
  // the page's choices live in the address, so a view can be shared ("this weekend · Move")
  const init = useMemo(() => readParams(today), [today])
  const [day, setDay] = useState(init.day) // 'all' | 'weekend' | a date
  const [types, setTypes] = useState(init.types)
  const [free, setFree] = useState(init.free)
  const [retreats, setRetreats] = useState(init.retreats)
  const [times, setTimes] = useState(init.times)
  const [me, setMe] = useState(null)
  const [far, setFar] = useState(0) // 0 = any distance
  const [asking, setAsking] = useState(false)
  const [locMsg, setLocMsg] = useState('')
  // near: asked from the Near me filter, so start at a nearby distance instead of "any"
  const locate_ = ({ near = false } = {}) => {
    if (!navigator.geolocation) { setLocMsg('This browser can’t share a location.'); return }
    setLocMsg('Finding you…')
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocOk('yes'); setMe({ lat: p.coords.latitude, lng: p.coords.longitude }); if (near) setFar(5); setLocMsg(''); setAsking(false) },
      () => { setLocMsg('Location is off for this site. You can turn it on in your browser settings.'); setAsking(false) },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    )
  }
  const wantLocation = () => {
    if (locOk() === 'yes') return locate_()
    setAsking(true)
    setTimeout(() => document.querySelector('.rt-ask')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60)
  }
  const narrow = useNarrow()
  const [view, setView] = useState(init.view)
  const [q, setQ] = useState(init.q)
  useEffect(() => {
    const p = new URLSearchParams()
    if (day !== 'all') p.set('day', day === today ? 'today' : day === addDays(today, 1) ? 'tomorrow' : day)
    const fams = FAMILIES.filter((f) => f.types.every((t) => types.includes(t)))
    const famTypes = new Set(fams.flatMap((f) => f.types))
    if (fams.length) p.set('family', fams.map((f) => CHIPS.find((c) => c.family === f.label)?.label ?? f.label).join(','))
    const loose = types.filter((t) => !famTypes.has(t))
    if (loose.length) p.set('type', loose.join(','))
    if (times.length) p.set('time', times.join(','))
    if (free) p.set('free', '1')
    if (retreats) p.set('retreats', '1')
    if (view !== 'List') p.set('view', view.toLowerCase())
    if (q.trim()) p.set('q', q.trim())
    const next = `${window.location.pathname}${p.toString() ? `?${p}` : ''}`
    if (next !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, '', next)
  }, [day, types, times, free, retreats, view, q, today])
  const [searching, setSearching] = useState(!!init.q)
  const [viewCopied, setViewCopied] = useState(false)
  const shareView = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: 'Gatherings in Nosara · Xanadu', url })
      else { await navigator.clipboard.writeText(url); setViewCopied(true); setTimeout(() => setViewCopied(false), 2000) }
    } catch { /* closed */ }
  }
  const [picking, setPicking] = useState(false)
  const [pickMonth, setPickMonth] = useState(today)
  const [picked, setPicked] = useState(null)
  const [weekOf, setWeekOf] = useState(today)
  const [nowMin, setNowMin] = useState(() => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() })
  useEffect(() => {
    const id = setInterval(() => { const d = new Date(); setNowMin(d.getHours() * 60 + d.getMinutes()) }, 60000)
    return () => clearInterval(id)
  }, [])

  // the strip: Upcoming, Today, Tomorrow, This weekend, then each date for two weeks
  const strip = useMemo(() => Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i)), [today])
  const dow = (at(today).getDay() + 6) % 7
  const weekend = dow >= 4 ? [today, addDays(today, 6 - dow)] : [addDays(today, 4 - dow), addDays(today, 6 - dow)]
  const [a, b] = day === 'all' ? [today, '9999-12-31'] : day === 'weekend' ? weekend : [day, day]

  // what matches the chips, the type list and the search, before dates
  const matches = useMemo(() => {
    const words = q.trim().toLowerCase()
    return events.filter((e) => {
      if (free && !isFree(e)) return false
      if (retreats && !isRetreat(e)) return false
      // retreats stay off the everyday calendar: they show once Retreats is picked (Xan, Dec 8, 2026).
      // A retreat with drop-in days still shows, on every day it runs.
      if (!retreats && isRetreat(e) && !joinMidway(e) && !types.includes('Retreats')) return false
      if (times.length && !times.includes(partOf(e))) return false
      if (far && me) { const s = spotOf(e); if (!s || miles(me, s) > far) return false }
      if (types.length) { const mine = categoriesOf(e); if (!types.some((t) => mine.has(t))) return false }
      // kids' programs stay out of the everyday feed: they show once Kids & family is picked
      if (kidsOnly(e) && !types.includes(KIDS_TYPE)) return false
      if (words && !`${e.title} ${e.description} ${e.venue} ${e.town} ${(e.tags ?? []).join(' ')}`.toLowerCase().includes(words)) return false
      return true
    })
  }, [events, types, q, free, times, far, me, retreats])

  // anything finished earlier today drops off
  const notOver = (e) => e.start_date !== today || endOf(e) !== today || minutes(e.end_time || e.start_time || '') + (e.end_time ? 0 : 90) > nowMin
  const shown = useMemo(() => matches.filter((e) => e.start_date && e.start_date <= b && endOf(e) >= a && notOver(e) && (e.start_date >= a || showsAfterStart(e))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [matches, a, b, nowMin])

  // gatherings that come back again and again: on "Upcoming" they sit once on the Every week shelf
  const series = useMemo(() => {
    const by = new Map()
    for (const e of matches) { if (!e.start_date || (e.end_date && e.end_date !== e.start_date)) continue; const k = seriesKey(e); by.set(k, [...(by.get(k) ?? []), e]) }
    const out = new Map()
    for (const [k, l] of by) if (new Set(l.map((e) => e.start_date)).size >= 2) out.set(k, l.sort((x, y) => x.start_date.localeCompare(y.start_date)))
    return out
  }, [matches])

  const happening = useMemo(() => matches.filter((e) => {
    if (!e.start_date || e.start_date > today || endOf(e) < today || e.start_date !== today) return false
    const s = minutes(e.start_time ?? ''); if (s >= 24 * 60) return false
    const end = e.end_time ? minutes(e.end_time) : s + 90
    return s <= nowMin && nowMin < end
  }), [matches, today, nowMin])

  // every studio has a pin, with or without gatherings there; classes come from its timetable
  const studios = useMemo(() => {
    const out = []
    for (const st of STUDIOS) {
      const spot = locate(st.venue, st.town)
      if (!spot) continue
      const link = st.link || studioClasses.find((c) => c.studio === st.name && c.link)?.link || ''
      out.push({ ...st, spot, link, has: studioClasses.some((c) => c.studio === st.name) })
    }
    return out
  }, [studioClasses])
  const classSpot = useMemo(() => new Map(studioClasses.map((c) => { const s = locate(c.venue ?? '', c.town ?? ''); return [c.id, s ? spotKey(s) : ''] })), [studioClasses])

  // map pins for what's shown, plus the studios
  const pins = useMemo(() => {
    const by = new Map()
    for (const e of shown) {
      const s = spotOf(e)
      if (!s) continue
      const k = spotKey(s)
      const p = by.get(k) ?? { key: k, spot: s, count: 0, title: '' }
      p.count += 1
      p.place = s.exact ? e.venue || s.label : s.label
      if (!p.studios) p.label = shortName(p.place)
      p.title = p.count > 1 ? `${p.count} gatherings · ${p.place}` : `${e.title} · ${p.place}`
      by.set(k, p)
    }
    for (const st of studios) {
      const k = spotKey(st.spot)
      const p = by.get(k) ?? { key: k, spot: st.spot, count: 0, title: '' }
      p.studios = [...(p.studios ?? []), st]
      p.place = p.studios.map((x) => x.name).join(' & ')
      p.label = p.studios.map((x) => shortName(x.name)).join(' & ')
      p.title = `${p.place} · ${p.studios.every((x) => x.note && !x.has) ? (p.studios[0].pinLabel ?? 'by reservation') : 'classes'}${p.count ? ` and ${p.count} gathering${p.count > 1 ? 's' : ''}` : ''}`
      by.set(k, p)
    }
    return [...by.values()]
  }, [shown, studios])
  const pin = pins.find((p) => p.key === picked)

  // studio classes for the days on screen (folded under each day)
  const classes = useMemo(() => {
    const end = b > addDays(today, DAYS_AHEAD - 1) ? addDays(today, DAYS_AHEAD - 1) : b
    const words = q.trim().toLowerCase()
    return classesBetween(studioClasses, a, end)
      .filter((c) => !types.length || (c.tags ?? []).some((t) => types.includes(t)))
      .filter((c) => !words || `${c.title} ${c.studio} ${c.teacher} ${c.venue}`.toLowerCase().includes(words))
      .filter((c) => !free || isFree(c))
      .filter((c) => !times.length || times.includes(partOf(c)))
      .filter((c) => { if (!far || !me) return true; const s = locate(c.venue ?? '', c.town ?? ''); return s && miles(me, s) <= far })
  }, [studioClasses, types, q, a, b, today, free, times, far, me])

  // the days to list, each with its gatherings (regulars too, marked Weekly)
  const days = useMemo(() => {
    const list = pin ? shown.filter((e) => { const s = spotOf(e); return s && spotKey(s) === pin.key }) : shown
    const by = new Map()
    const put = (k, e) => { if (!by.has(k)) by.set(k, []); by.get(k).push(e) }
    for (const e of list) {
      const k = e.start_date < a ? a : e.start_date
      // drop-in gatherings over several days sit on every day they run (up to two months ahead)
      if (e.end_date && e.end_date > e.start_date && joinMidway(e)) {
        const last = [endOf(e), b, addDays(a, 60)].sort()[0]
        for (let d = k; d <= last; d = addDays(d, 1)) put(d, e)
      } else put(k, e)
    }
    if (day !== 'all') for (let d = a; d <= b; d = addDays(d, 1)) if (!by.has(d)) by.set(d, [])
    const cls = new Map()
    for (const c of classes) { if (!cls.has(c.date)) cls.set(c.date, []); cls.get(c.date).push(c) }
    if (pin) for (const [k, l] of cls) cls.set(k, l.filter((c) => classSpot.get(c.id) === pin.key))
    if (day === 'all') for (const [k, l] of cls) if (k <= addDays(today, 6) && l.length && !by.has(k)) by.set(k, [])
    return [...by.entries()].sort(([x], [y]) => x.localeCompare(y)).map(([k, l]) => [k, l, cls.get(k) ?? []])
      .filter(([, l, c]) => !pin || l.length || c.length)
  }, [shown, pin, day, a, b, classes, today, classSpot])

  const shelf = day === 'all' && !pin && !q.trim()
    ? [...series.values()].map((l) => l.find((e) => notOver(e)) ?? l[0]).filter(Boolean).sort((x, y) => x.start_date.localeCompare(y.start_date)).slice(0, 8)
    : []
  const dayTitle = (k) => k === today ? `Today · ${fmtDay(k, { month: 'long', day: 'numeric' })}` : k === addDays(today, 1) ? `Tomorrow · ${fmtDay(k, { month: 'long', day: 'numeric' })}` : fmtDay(k)
  const count = days.reduce((n, [, l, c]) => n + l.length + c.length, 0) + shelf.length
  // Yoga or Pilates picked on its own: the studios' timetables open under each day, with the studios listed up top
  const studioPick = types.length > 0 && types.every((t) => TYPE_CHIPS.some((c) => c.type === t))
  const studioCounts = studioPick
    ? [...classes.filter((c) => day !== 'all' || c.date <= addDays(today, 6)).reduce((m, c) => m.set(c.studio, (m.get(c.studio) ?? 0) + 1), new Map()).entries()].sort((x, y) => y[1] - x[1])
    : []
  const studioPin = (name) => { const st = studios.find((x) => x.name === name); return st?.spot ? spotKey(st.spot) : null }
  const familyOn = (f) => FAMILIES.find((x) => x.label === f).types.every((t) => types.includes(t))
  const toggleFamily = (f) => {
    const fam = FAMILIES.find((x) => x.label === f).types
    setTypes((cur) => familyOn(f) ? cur.filter((t) => !fam.includes(t)) : [...new Set([...cur, ...fam])])
  }
  const reset = () => { setRetreats(false); setDay('all'); setTypes([]); setFree(false); setTimes([]); setFar(0); setQ(''); setPicked(null) }
  const pickDay = (d) => { setDay(d); setPicked(null); setPicking(false) }

  return (
    <Shell>
      <article className="cal">
        {/* The stage holds the filters and what they filter: the bar stays with you while you browse, then lets go when the list ends. */}
        <div className="rt-stage">
        <StuckSentinel />
        <div className="rt-bar">
          <div className="rt-inner">
            <div className="rt-head">
              <h1 className="rt-title"><Shimmer>Gatherings</Shimmer> <span>· Nosara, Costa Rica</span></h1>
              <p className="rt-tagline">weaving your xanadu one ritual at a time</p>
              <a href="/share" className="rt-list-pill" data-cursor="hover">+ List your gathering</a>
            </div>
            <div className="rt-days" role="group" aria-label="When">
              <button type="button" className={`rt-day is-wide ${day === 'all' ? 'is-on' : ''}`} aria-pressed={day === 'all'} onClick={() => pickDay('all')}><b>Upcoming</b><small>All</small></button>
              {!hydrated ? (
                // prerendered: the dates fill in as the page wakes, so a page built yesterday never shows yesterday as Today
                Array.from({ length: DAYS_AHEAD + 1 }, (_, i) => (
                  <button key={i} type="button" className={`rt-day ${i === 2 ? 'is-wide' : ''}`} tabIndex={-1} aria-hidden="true"><b>{['Today', 'Tmrw', 'Weekend'][i] ?? '\u00a0'}</b><small>&nbsp;</small></button>
                ))
              ) : strip.map((d, i) => (
                <button key={d} type="button" className={`rt-day ${day === d ? 'is-on' : ''}`} aria-pressed={day === d} onClick={() => pickDay(d)}>
                  <b>{i === 0 ? 'Today' : i === 1 ? 'Tmrw' : fmtDay(d, { weekday: 'short' })}</b>
                  <small>{i < 2 ? fmtDay(d, { weekday: 'short', day: 'numeric' }) : at(d).getDate()}</small>
                  {specialOn(d).filter((x) => x.kind === 'moon' || x.kind === 'sky').slice(0, 1).map((x) => <i key={x.label} className="rt-day-mark" title={x.label}>{x.icon}</i>)}
                </button>
              )).flatMap((el, i) => i === 1 ? [el, (
                <button key="weekend" type="button" className={`rt-day is-wide ${day === 'weekend' ? 'is-on' : ''}`} aria-pressed={day === 'weekend'} onClick={() => pickDay('weekend')}><b>Weekend</b><small>{`${fmtDay(weekend[0], { weekday: 'short' })}–${fmtDay(weekend[1], { weekday: 'short' })}`}</small></button>
              )] : [el])}
              <button type="button" className={`rt-day rt-pick ${picking ? 'is-on' : ''}`} aria-expanded={picking} aria-label="Pick a date" onClick={() => { setPicking((p) => !p); setPickMonth(day.length === 10 ? day : today) }}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
              </button>
            </div>

            {(() => {
              // the pieces each filter is made of, shared by the laptop row and the phone's single Filters panel
              const timeList = (close) => (
                <ul className="dd-list">
                  <li><button type="button" className={`dd-item ${!times.length ? 'is-on' : ''}`} onClick={() => { setTimes([]); close() }}>Any time</button></li>
                  {TIMES.map((t) => {
                    const on = times.includes(t.label)
                    return (
                      <li key={t.label}>
                        <button type="button" className={`dd-item dd-check ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={() => setTimes((cur) => on ? cur.filter((x) => x !== t.label) : [...cur, t.label])}>
                          <i aria-hidden="true">{on ? '✓' : ''}</i>{t.label}<small className="dd-hint">{t.hint}</small>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )
              const nearList = (close) => !me ? (
                <div className="dd-near">
                  <p>See what’s close to you. Your location is used only on this page and isn’t saved.</p>
                  <button type="button" className="cal-chip is-on" disabled={locMsg === 'Finding you…'} onClick={() => locate_({ near: true })}>{locMsg === 'Finding you…' ? 'Finding you…' : '◉ Use my location'}</button>
                  {locMsg && locMsg !== 'Finding you…' && <p className="dd-near-msg" role="status">{locMsg}</p>}
                </div>
              ) : (
                <ul className="dd-list">
                  <li><button type="button" className={`dd-item ${!far ? 'is-on' : ''}`} onClick={() => { setFar(0); close() }}>Any distance</button></li>
                  {FAR.map((m) => (
                    <li key={m}><button type="button" className={`dd-item ${far === m ? 'is-on' : ''}`} onClick={() => { setFar(m); close() }}>Within {m} mi</button></li>
                  ))}
                  <li><button type="button" className="dd-item" onClick={() => { setMe(null); setFar(0); close() }}>Stop using my location</button></li>
                </ul>
              )
              const danceOn = DANCE.some((t) => types.includes(t))
              const quick = (
                <>
                  <button type="button" className={`cal-chip ${danceOn ? 'is-on' : ''}`} aria-pressed={danceOn} onClick={() => { setTypes((cur) => danceOn ? cur.filter((x) => !DANCE.includes(x)) : [...new Set([...cur, ...DANCE])]); setPicked(null) }}>Dance</button>
                  <button type="button" className={`cal-chip rt-retreat-chip ${retreats ? 'is-on' : ''}`} aria-pressed={retreats} onClick={() => { setRetreats((x) => !x); setPicked(null) }}>Retreats</button>
                  {TYPE_CHIPS.map((c) => {
                    const on = types.includes(c.type)
                    return <button key={c.type} type="button" className={`cal-chip ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={() => { setTypes((cur) => on ? cur.filter((x) => x !== c.type) : [...cur, c.type]); setPicked(null) }}>{c.label}</button>
                  })}
                  {CHIPS.map((c) => (
                    <button key={c.label} type="button" className={`cal-chip ${familyOn(c.family) ? 'is-on' : ''}`} aria-pressed={familyOn(c.family)} onClick={() => toggleFamily(c.family)}>{c.label}</button>
                  ))}
                </>
              )
              const families = (
                <div className="dd-types">
                  {FAMILIES.map((f) => {
                    const all = familyOn(f.label)
                    return (
                      <div key={f.label} className="dd-fam">
                        <button type="button" className={`dd-fam-h ${all ? 'is-on' : ''}`} onClick={() => toggleFamily(f.label)}>
                          {f.label}<span>{all ? 'Clear' : 'All'}</span>
                        </button>
                        <ul className="dd-list">
                          {f.types.map((t) => {
                            const on = types.includes(t)
                            return (
                              <li key={t}>
                                <button type="button" className={`dd-item dd-check ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={() => setTypes((cur) => on ? cur.filter((x) => x !== t) : [...cur, t])}>
                                  <i aria-hidden="true">{on ? '✓' : ''}</i>{t}
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    )
                  })}
                </div>
              )
              const search = (
                <button type="button" className={`cal-chip rt-icon ${searching || q ? 'is-on' : ''}`} aria-label="Search" aria-expanded={searching} onClick={() => setSearching((s) => !s)}>
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
                </button>
              )
              const views = (
                <div className="cal-view rt-views" role="group" aria-label="View">
                  {['List', 'Week', 'Map'].map((v) => (
                    <button key={v} type="button" className={`${view === v ? 'is-on' : ''} ${v === 'Week' ? 'rt-week-btn' : ''}`} aria-pressed={view === v} onClick={() => { setView(v); setPicked(null) }}>{v}</button>
                  ))}
                </div>
              )
              const nearValue = !me ? 'Off' : far ? `${far} mi` : 'Any distance'

              if (narrow) {
                // phones: every filter in one panel, so nothing hides off the side of the screen
                const count = types.length + times.length + (retreats ? 1 : 0) + (me ? 1 : 0)
                const keep = () => {}
                return (
                  <div className="rt-chips rt-chips-phone">
                    <Dropdown label="Filters" value={count ? `${count} on` : 'All'} active={count > 0} wide>
                      {(close) => (
                        <div className="ff">
                          <p className="ff-h">Quick picks</p>
                          <div className="ff-chips">{quick}</div>
                          <p className="ff-h">Time</p>
                          {timeList(keep)}
                          <p className="ff-h">Near me</p>
                          {nearList(keep)}
                          <p className="ff-h">Every type</p>
                          {families}
                          <div className="dd-foot">
                            <button type="button" className="cal-chip" onClick={() => { setTypes([]); setTimes([]); setRetreats(false); setFar(0) }}>Clear all</button>
                            <button type="button" className="cal-chip is-on" onClick={close}>Show gatherings</button>
                          </div>
                        </div>
                      )}
                    </Dropdown>
                    {search}
                    {views}
                  </div>
                )
              }
              return (
                <div className="rt-chips">
                  <Dropdown label="Time" value={!times.length ? 'Any' : times.length === 1 ? times[0] : `${times.length} times`} active={times.length > 0}>
                    {timeList}
                  </Dropdown>
                  <Dropdown label="Near me" value={nearValue} active={!!me}>
                    {nearList}
                  </Dropdown>
                  {quick}
                  <Dropdown label="More" value={types.length ? `${types.length} picked` : 'Every type'} active={types.length > 0} wide>
                    {(close) => (
                      <>
                        {families}
                        <div className="dd-foot">
                          <button type="button" className="cal-chip" onClick={() => setTypes([])}>Clear all</button>
                          <button type="button" className="cal-chip is-on" onClick={close}>Done</button>
                        </div>
                      </>
                    )}
                  </Dropdown>
                  {search}
                  <button type="button" className="cal-chip rt-share" onClick={shareView}>{viewCopied ? 'Link copied' : 'Share this view'}</button>
                  {views}
                </div>
              )
            })()}

            {searching && (
              <label className="cal-search rt-search">
                <span className="sr-only">Search gatherings</span>
                <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cacao, ecstatic dance, Guiones…" />
              </label>
            )}
          </div>
        </div>

        {asking && (
          <div className="rt-ask iri-border" role="dialog" aria-label="Use your location">
            <p className="rt-ask-h">See how far each gathering is from you</p>
            <p className="rt-ask-b">Xanadu uses your location only on this page, to show distances and what’s near you on the map. It isn’t saved or shared.</p>
            <div className="rt-ask-a">
              <button type="button" className="cal-chip is-on" onClick={() => locate_()}>Use my location</button>
              <button type="button" className="cal-chip" onClick={() => { setLocOk('no'); setAsking(false) }}>Not now</button>
            </div>
          </div>
        )}
        {locMsg && <p className="rt-locmsg" role="status">{locMsg}</p>}

        {picking && (
          <div className="rt-picker">
            <div className="cv-step">
              <button type="button" className="cv-arrow" onClick={() => setPickMonth((c) => step('Month', c, -1))} disabled={pickMonth.slice(0, 7) <= today.slice(0, 7)} aria-label="Previous month">‹</button>
              <h2 className="cv-label">{spanLabel('Month', pickMonth)}</h2>
              <button type="button" className="cv-arrow" onClick={() => setPickMonth((c) => step('Month', c, 1))} aria-label="Next month">›</button>
            </div>
            <CalendarViews span="Month" cursor={pickMonth} today={today} events={matches} classes={[]} renderClass={() => null} onOpenDay={(d) => pickDay(d)} />
          </div>
        )}

        {happening.length > 0 && view === 'List' && (day === 'all' || day === today) && (
          <div className="rt-now">
            <span className="rt-now-dot" aria-hidden="true" />
            <span><b>Happening now</b> · {happening.map((e) => <a key={e.id} href={`/event/${e.id}`}>{e.title}{e.venue ? `, ${e.venue}` : ''}</a>).reduce((acc, el, i) => i ? [...acc, ' · ', el] : [el], [])}</span>
          </div>
        )}

        {view === 'Week' && (
          <>
            <div className="cv-nav">
              <div className="cv-step">
                <button type="button" className="cv-arrow" onClick={() => setWeekOf((c) => step('Week', c, -1))} disabled={weekOf <= today} aria-label="Previous week">‹</button>
                <h2 className="cv-label">{spanLabel('Week', weekOf)}</h2>
                <button type="button" className="cv-arrow" onClick={() => setWeekOf((c) => step('Week', c, 1))} aria-label="Next week">›</button>
                {weekOf !== today && <button type="button" className="cal-chip" onClick={() => setWeekOf(today)}>This week</button>}
              </div>
            </div>
            <CalendarViews span="Week" cursor={weekOf} today={today} events={matches} classes={classesBetween(studioClasses, addDays(weekOf, -7), addDays(weekOf, 7)).filter((c) => !types.length || (c.tags ?? []).some((t) => types.includes(t)))}
              renderClass={() => null} onOpenDay={(d) => { pickDay(d); setView('List') }} />
          </>
        )}

        {view === 'Map' && (
          <div className="cal-mapwrap rt-mapwrap">
            <Suspense fallback={<div className="xmap" />}>
              <EventMap pins={pins} picked={picked} onPick={setPicked} me={me} />
            </Suspense>
            <div className="rt-legend" aria-hidden="true"><span><i className="is-studio">◎</i>Studio</span><span><i>✦</i>Gathering</span><span><i className="is-area" />Area only</span></div>
            {!me && <button type="button" className="rt-me-btn" onClick={wantLocation}>◉ Near me</button>}
            {pin ? (
              <div className="rt-place iri-border">
                <div className="rt-place-top">
                  <b className="rt-place-name">{pin.place}</b>
                  <button type="button" className="rt-place-x" aria-label="Close" onClick={() => setPicked(null)}>×</button>
                </div>
                <span className="rt-place-sub">
                  {pin.studios?.length
                    ? (pin.studios.some((x) => x.has) ? `Studio classes${pin.count ? ` and ${pin.count} gathering${pin.count > 1 ? 's' : ''}` : ''} below` : (pin.studios.find((x) => x.note)?.note ?? 'Their class timetable isn’t on Xanadu yet'))
                    : (pin.count === 1 ? 'One gathering here, below' : `${pin.count} gatherings here, below`)}
                  {me && <span className="rr-far">{fmtMiles(miles(me, pin.spot))}</span>}
                </span>
                <span className="rt-place-links">
                  {[...new Map((pin.studios ?? []).map((x) => [siteOf(x.link)?.href, { ...siteOf(x.link), name: x.name }])).values()].filter((w) => w.href).map((w) => <a key={w.href} href={w.href} target="_blank" rel="noopener" onClick={() => logClick(null, 'link', w.name)}>{w.label} ↗</a>)}
                  {(pin.studios ?? []).filter((x) => x.contact && contactLink(x.contact)).map((x) => <a key={`c-${x.name}`} href={contactLink(x.contact).href} target="_blank" rel="noopener" onClick={() => logClick(null, 'whatsapp', x.name)}>Message {x.name} ↗</a>)}
                  <a href={`https://www.google.com/maps/dir/?api=1&destination=${pin.spot.lat},${pin.spot.lng}`} target="_blank" rel="noopener" onClick={() => logClick(null, 'directions', pin.place)}>Directions ↗</a>
                  <button type="button" className="rt-place-see" onClick={() => document.querySelector('.rt-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>See what’s on ↓</button>
                </span>
              </div>
            ) : <p className="rt-map-hint">Tap a place to see its classes and gatherings.</p>}
          </div>
        )}

        {view !== 'Week' && (
          <div className="cal-list rt-list" aria-live="polite">
            {loading && <p className="cal-empty">Loading what’s on…</p>}
            {!loading && failed && <p className="cal-empty">The calendar didn’t load. Please refresh the page.</p>}
            {!loading && !failed && count === 0 && day === 'all' && (
              <div className="cal-empty">
                <p>Nothing matches yet.</p>
                <button type="button" className="cal-chip" onClick={reset}>Show everything</button>
              </div>
            )}

            {types.includes(KIDS_TYPE) && !retreats && !pin && <Schooling />}

            {retreats && (
              <RetreatList list={shown.filter((e) => e.start_date >= today)} />
            )}

            {/* the Retreats shelf no longer sits on top of Upcoming: retreats show only once Retreats is picked (Xan, Dec 8, 2026) */}
            {!retreats && studioCounts.length > 0 && (
              <section className="rt-shelf rt-studios">
                <h2 className="rt-shelf-h">Studios with classes {day === 'all' ? 'this week' : day === 'weekend' ? 'this weekend' : fmtDay(day, { weekday: 'long' })}</h2>
                <div className="rt-studio-row" role="group" aria-label="Studios">
                  <button type="button" className={`cal-chip ${!picked ? 'is-on' : ''}`} aria-pressed={!picked} onClick={() => setPicked(null)}>All studios · {studioCounts.reduce((n, [, x]) => n + x, 0)}</button>
                  {studioCounts.map(([name, n]) => {
                    const k = studioPin(name)
                    const on = !!k && picked === k
                    return <button key={name} type="button" className={`cal-chip ${on ? 'is-on' : ''}`} aria-pressed={on} disabled={!k} onClick={() => setPicked(on ? null : k)}>{name} · {n}</button>
                  })}
                </div>
              </section>
            )}

            {!retreats && shelf.length > 0 && (
              <section className="rt-shelf">
                <h2 className="rt-shelf-h">Every week</h2>
                <div className="rt-shelf-row">
                  {shelf.map((e) => (
                    <a key={e.id} href={`/event/${e.id}`} className="rt-reg" data-cursor="hover">
                      <small>{weekdayPlural(e.start_date)}{e.start_time ? ` · ${e.start_time}` : ''}</small>
                      <b>{e.title}</b>
                      <span>{[e.venue, e.town].filter(Boolean).join(' · ')}</span>
                      <em>Next: {e.start_date === today ? 'today' : e.start_date === addDays(today, 1) ? 'tomorrow' : fmtDay(e.start_date, { weekday: 'short', month: 'short', day: 'numeric' })}</em>
                    </a>
                  ))}
                </div>
              </section>
            )}

            {!retreats && days.map(([k, list, cls]) => (
              <DayBlock key={`${k}-${picked ?? ""}`} day={k} list={list} classes={cls} series={series} timed={times.length > 0} openClasses={!!pin || studioPick} me={me} title={day === 'all' || day === 'weekend' || !day ? dayTitle(k) : dayTitle(k)} />
            ))}
          </div>
        )}

        </div>

        {/* Sessions paused by Xan (Dec 3, 2026) until Facilitators have applied; bring back with <SessionsTeaser /> */}
        {/* "Looking for something else?" (local services) paused by Xan (Dec 8, 2026) for a deeper review; bring back with <LookingFor /> */}
        <p className="rt-sess-host">Gatherings are run by independent organizers, not by Xanadu. Details can change, so check with the organizer before you go. <a href="/terms">Terms</a></p>
        <CalendarJoin />
        <FlyerView />
        <ListFab />
      </article>
    </Shell>
  )
}

/** One-on-one sessions: the same categories as the app's Sessions, open to members. */
const SESSIONS = [
  { label: 'Bodywork', blurb: 'Massage, chiropractic, acupuncture and more' },
  { label: 'Energy & sound', blurb: 'Reiki, private sound healing, energy work' },
  { label: 'Inner work', blurb: 'Coaching, therapy, constellations, somatic work' },
  { label: 'Guidance', blurb: 'Astrology, human design, akashic records' },
  { label: 'Private classes', blurb: 'Private yoga, surf, aerial, Spanish, music' },
  { label: 'Women’s health', blurb: 'Doulas, birth and postpartum support' },
]
function SessionsTeaser() {
  return (
    <section className="rt-sessions">
      <p className="eyebrow center">One-on-one, with a free account</p>
      <h2 className="display center rt-sessions-h">Sessions</h2>
      <p className="body center narrow">Private sessions with personally reviewed guides around Nosara. Sign up free to see who offers them, read reviews and message them directly.</p>
      <div className="rt-sess-grid">
        {SESSIONS.map((x) => (
          <button key={x.label} type="button" className="rt-sess iri-border" onClick={openJoin} aria-haspopup="dialog" data-cursor="hover">
            <b>{x.label}</b><span>{x.blurb}</span><em>Sign up free to see guides →</em>
          </button>
        ))}
      </div>
      <p className="rt-sess-host">Offer sessions yourself? <a href="/apply/facilitator">Apply free as a Facilitator</a>.</p>
    </section>
  )
}

/** One studio class: time, class, where, who, price, and how to reach the studio. */
function ClassRow({ c }) {
  const [open, setOpen] = useState(false)
  const contact = contactLink(c.contact)
  return (
    <li className={`cls-row ${open ? 'is-open' : ''}`}>
      <button type="button" className="cls-main" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="cls-time">{c.start_time}{c.end_time ? `–${c.end_time}` : ''}</span>
        <span className="cls-title">{c.title}</span>
        <span className="cls-where">{c.studio}{c.room && c.studio === 'Bodhi Tree' ? ` · ${c.room}` : ''}{c.teacher ? ` · ${c.teacher}` : ''}</span>
      </button>
      {open && (
        <div className="cls-more">
          <p><b>Price</b> {c.price_note || 'Ask the studio'}</p>
          <p><b>Where</b> {[c.venue, c.town].filter(Boolean).join(', ')}</p>
          {c.notes && <p>{c.notes}</p>}
          <p className="cls-actions">
            {contact && <a href={contact.href} target="_blank" rel="noopener" onClick={() => logClick(null, contact.href.startsWith('mailto:') ? 'email' : contact.href.includes('instagram') ? 'instagram' : 'whatsapp', c.studio)}>{contact.label.replace('the host', 'the studio')}</a>}
            {!contact && c.contact && <span>{c.contact}</span>}
            {siteOf(c.link) && <a href={siteOf(c.link).href} target="_blank" rel="noopener" onClick={() => logClick(null, 'link', c.studio)}>{siteOf(c.link).label}</a>}
          </p>
          <p className="cls-src">From {c.studio}’s own schedule, checked {fmtDay(c.checked_on, { month: 'short', day: 'numeric' })}. Times can change: check with the studio.</p>
        </div>
      )}
    </li>
  )
}

/** The way in: everything beyond browsing is for members. */
export function CalendarJoin() {
  return (
    <section className="cal-join">
      <Reveal as="h2" className="display center">See who’s <Shimmer>going</Shimmer>.</Reveal>
      <Rise as="p" className="lede center deep-lede" delay={0.15}>
        Signing up is free. Join Xanadu to read reviews, say you’re going, see who else is, message the community and find sessions like bodywork and guidance.
      </Rise>
      <Rise className="closing-actions" delay={0.25}>
        <Button onClick={openJoin} aria-haspopup="dialog">Join Xanadu free</Button>
        <Button href="/share" variant="ghost">List your gathering free</Button>
      </Rise>
    </section>
  )
}
