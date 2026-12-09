import { useState } from 'react'
import Shell from '../components/Shell'
import Button from '../components/Button'
import Emblem from '../components/Emblem'
import { Shimmer } from '../components/Reveal'
import { rpc } from '../lib/db'
import { CATEGORIES, iso, crToday } from '../lib/events'
import { LINKS } from '../lib/links'

const ROLES = [
  { v: 'facilitator', label: 'I hold it', hint: 'You teach, guide or lead it' },
  { v: 'container', label: 'It’s at my space', hint: 'Your studio, center or land' },
  { v: 'both', label: 'Both', hint: 'You hold it at your own space' },
  { v: 'neither', label: 'I’m sharing it', hint: 'Someone else holds it' },
]
const TOWNS = ['Playa Guiones', 'Playa Pelada', 'Nosara town', 'Garza', 'San Juanillo', 'Ostional', 'Sámara', 'Other']
const TYPES = CATEGORIES.map((c) => c.label).filter((l) => l !== 'Festivals & parties')

const EMPTY = { name: '', email: '', phone: '', role: '', title: '', start_date: '', end_date: '', start_time: '', end_time: '', venue: '', town: '', price_note: '', contact: '', link: '', description: '', types: [], trap: '', freq: '', weekdays: [], ends: 'never', ends_on: '', count: '' }

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const ord = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`
const isoDay = (iso) => { const d = new Date(`${iso}T12:00:00`); return ((d.getDay() + 6) % 7) + 1 }

/** How it repeats (Xan, Dec 9, 2026): each date becomes its own listing, three months ahead at a time. */
function Repeats({ f, setF }) {
  const day = f.start_date ? isoDay(f.start_date) : 0
  const dom = f.start_date ? Number(f.start_date.slice(8, 10)) : 0
  const nth = dom ? Math.ceil(dom / 7) : 0
  const set = (p) => setF((x) => ({ ...x, ...p }))
  const weekly = f.freq === 'weekly' || f.freq === 'biweekly'
  return (
    <div className="share-repeat">
      <label className="field"><span>Repeats</span>
        <select value={f.freq} onChange={(e) => set({ freq: e.target.value, weekdays: (e.target.value === 'weekly' || e.target.value === 'biweekly') && day && !f.weekdays.length ? [day] : f.weekdays })}>
          <option value="">Doesn’t repeat</option>
          <option value="weekly">Every week</option>
          <option value="biweekly">Every 2 weeks</option>
          <option value="monthly_date" disabled={!dom}>{dom ? `Every month on the ${ord(dom)}` : 'Every month on the same date'}</option>
          <option value="monthly_weekday" disabled={!dom || nth > 4}>{dom ? `Every month on the ${ord(nth)} ${DAY_NAMES[day - 1]}` : 'Every month on the same weekday'}</option>
        </select>
      </label>
      {weekly && (
        <div className="share-chips" role="group" aria-label="On these days">
          {DAYS.map((d, i) => {
            const on = f.weekdays.includes(i + 1)
            return <button key={d} type="button" className={`cal-chip ${on ? 'is-on' : ''}`} aria-pressed={on}
              onClick={() => set({ weekdays: on ? f.weekdays.filter((x) => x !== i + 1 || i + 1 === day) : [...f.weekdays, i + 1].sort() })}>{d}</button>
          })}
        </div>
      )}
      {f.freq && (
        <div className="share-grid">
          <label className="field"><span>Ends</span>
            <select value={f.ends} onChange={(e) => set({ ends: e.target.value })}>
              <option value="never">Keeps going</option>
              <option value="date">On a date</option>
              <option value="count">After a number of times</option>
            </select>
          </label>
          {f.ends === 'date' && <label className="field"><span>Last date</span><input type="date" required min={f.start_date} value={f.ends_on} onChange={(e) => set({ ends_on: e.target.value })} /></label>}
          {f.ends === 'count' && <label className="field"><span>How many times</span><input type="number" required min={2} max={200} value={f.count} onChange={(e) => set({ count: e.target.value })} placeholder="e.g. 8" /></label>}
        </div>
      )}
    </div>
  )
}

/** List your gathering: anyone can share one. A person looks at it, and we email the sharer when it's live. */
export default function ShareRitualPage() {
  const [f, setF] = useState(EMPTY)
  const [state, setState] = useState('idle') // idle | sending | done
  const [error, setError] = useState('')
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const today = crToday()

  const submit = async (e) => {
    e.preventDefault()
    if (state === 'sending') return
    if (f.trap) { setState('done'); return } // quietly drop bots
    if (!f.role) { setError('Tell us how you’re connected to it.'); return }
    setState('sending'); setError('')
    const tags = f.types.map((t) => CATEGORIES.find((c) => c.label === t)?.tags?.[0]).filter(Boolean)
    const { error: err } = await rpc('submit_public_event', {
      p: {
        name: f.name, email: f.email, phone: f.phone, role: f.role, title: f.title,
        start_date: f.start_date, end_date: f.end_date, start_time: f.start_time, end_time: f.end_time,
        venue: f.venue, town: f.town === 'Other' ? '' : f.town, price_note: f.price_note,
        contact: f.contact || f.phone, link: f.link, description: f.description, tags,
        ...(f.freq ? { repeat: { freq: f.freq, weekdays: f.weekdays, ends_on: f.ends === 'date' ? f.ends_on : '', count: f.ends === 'count' ? f.count : '' } } : {}),
      },
    })
    if (err) { setError(err.message.replace(/^.*?: /, '')); setState('idle'); return }
    setState('done')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (state === 'done') {
    const asSpace = f.role === 'container'
    return (
      <Shell>
        <article className="cal cal-pad center share-done">
          <div className="join-done-mark"><Emblem electrons /></div>
          <h1 className="display center">Thank you{f.name ? `, ${f.name.trim().split(/\s+/)[0]}` : ''}.</h1>
          <p className="lede center deep-lede">We received {f.title || 'your gathering'}. A person looks at every gathering before it goes up, and we’ll email you as soon as it’s live.</p>
          {f.role !== 'neither' && (
            <>
              <p className="body center narrow">While you wait: join Xanadu free as a {asSpace ? 'Container' : 'Facilitator'} to see who’s going, gather reviews, connect with people in the community and build the perfect ritual or retreat.</p>
              <div className="closing-actions">
                <Button href={asSpace ? LINKS.container : LINKS.facilitator}>Join free as a {asSpace ? 'Container' : 'Facilitator'}</Button>
                <Button href={asSpace ? LINKS.facilitator : LINKS.container} variant="ghost">Join as a {asSpace ? 'Facilitator' : 'Container'}</Button>
              </div>
            </>
          )}
          <p className="share-more"><a href="/gatherings">See the Gatherings calendar</a> · <button type="button" onClick={() => { setF({ ...EMPTY, name: f.name, email: f.email, phone: f.phone, role: f.role }); setState('idle') }}>Share another</button></p>
        </article>
      </Shell>
    )
  }

  return (
    <Shell>
      <article className="cal">
        <header className="cal-hero is-compact">
          <p className="eyebrow center">Free · for everyone in Nosara</p>
          <h1 className="display center">List your <Shimmer>gathering</Shimmer></h1>
          <p className="cal-sub center">Classes, circles, ceremonies, workshops and retreats. A person looks at every one, and we’ll email you when it’s live.</p>
        </header>

        <form className="share-form wrap" onSubmit={submit}>
          <input className="hp-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={f.trap} onChange={set('trap')} />

          <fieldset className="share-sec">
            <legend>About you</legend>
            <div className="share-grid">
              <label className="field"><span>Your name</span><input required autoComplete="name" value={f.name} onChange={set('name')} placeholder="Full name" /></label>
              <label className="field"><span>Your email</span><input required type="email" autoComplete="email" value={f.email} onChange={set('email')} placeholder="you@example.com" /></label>
              <label className="field"><span>WhatsApp <small>optional</small></span><input type="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} placeholder="+506 8888 8888" /></label>
            </div>
            <div className="field">
              <span>How are you connected to it?</span>
              <div className="share-roles">
                {ROLES.map((r) => (
                  <button type="button" key={r.v} className={`share-role ${f.role === r.v ? 'is-on' : ''}`} aria-pressed={f.role === r.v} onClick={() => setF((x) => ({ ...x, role: r.v }))}>
                    <b>{r.label}</b><small>{r.hint}</small>
                  </button>
                ))}
              </div>
            </div>
          </fieldset>

          <fieldset className="share-sec">
            <legend>The gathering</legend>
            <label className="field"><span>Name</span><input required minLength={3} maxLength={160} value={f.title} onChange={set('title')} placeholder="Full moon sound bath" /></label>
            <div className="share-grid">
              <label className="field"><span>Date</span><input required type="date" min={today} value={f.start_date} onChange={set('start_date')} /></label>
              <label className="field"><span>Ends <small>for retreats</small></span><input type="date" min={f.start_date || today} value={f.end_date} onChange={set('end_date')} /></label>
              <label className="field"><span>Starts</span><input value={f.start_time} onChange={set('start_time')} maxLength={20} placeholder="6:30 pm" /></label>
              <label className="field"><span>Ends <small>optional</small></span><input value={f.end_time} onChange={set('end_time')} maxLength={20} placeholder="8:00 pm" /></label>
            </div>
            <Repeats f={f} setF={setF} />
            <div className="share-grid">
              <label className="field"><span>Place</span><input value={f.venue} onChange={set('venue')} maxLength={160} placeholder="Studio, center or “shared when you book”" /></label>
              <label className="field"><span>Area</span>
                <select className="share-select" value={f.town} onChange={set('town')}>
                  <option value="">Choose…</option>
                  {TOWNS.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              <label className="field"><span>Price</span><input value={f.price_note} onChange={set('price_note')} maxLength={120} placeholder="$20, by donation, free" /></label>
            </div>
            <div className="field">
              <span>What kind <small>up to 3</small></span>
              <div className="apply-chips">
                {TYPES.map((t) => {
                  const on = f.types.includes(t)
                  return <button type="button" key={t} className={`apply-chip ${on ? 'is-on' : ''}`} aria-pressed={on}
                    onClick={() => setF((x) => ({ ...x, types: on ? x.types.filter((y) => y !== t) : x.types.length < 3 ? [...x.types, t] : x.types }))}>{t}</button>
                })}
              </div>
            </div>
            <label className="field"><span>What happens <small>a few lines</small></span><textarea rows={4} maxLength={2000} value={f.description} onChange={set('description')} placeholder="What people will experience, who it’s for, what to bring" /></label>
            <div className="share-grid">
              <label className="field"><span>How people book or ask</span><input value={f.contact} onChange={set('contact')} maxLength={200} placeholder="WhatsApp number, email or @instagram" /></label>
              <label className="field"><span>Link <small>optional</small></span><input value={f.link} onChange={set('link')} maxLength={500} placeholder="Website or booking page" /></label>
            </div>
          </fieldset>

          {error && <p className="join-error" role="alert">{error}</p>}
          <div className="share-submit">
            <button type="submit" className="btn btn-pearl" disabled={state === 'sending'} data-cursor="hover"><span className="btn-label">{state === 'sending' ? 'Sending…' : 'Share my gathering'}</span></button>
            <p className="join-fine">Free to list. We may edit for clarity. <a href={LINKS.terms}>Terms</a> · <a href={LINKS.privacy}>Privacy</a></p>
          </div>
        </form>
      </article>
    </Shell>
  )
}
