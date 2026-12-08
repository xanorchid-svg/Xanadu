import { useEffect, useRef } from 'react'
import Button from '../components/Button'
import { onScrollFrame } from '../lib/scroll'
import { Reveal, Rise, Shimmer } from '../components/Reveal'
import { openJoin } from '../lib/joinModal'
import { LINKS } from '../lib/links'
import { crNow, overToday, showsAfterStart, useEvents } from '../lib/events'
import EventCard from '../components/EventCard'

/** What anyone can open today, no account needed. */
const OPEN = [
  { t: 'The Gatherings calendar', d: 'Classes, circles, ceremonies and retreats around Nosara, on one map.' },
  { t: 'Every detail', d: 'When, where, the price and how to reach the host.' },
  { t: 'Studio classes', d: 'Daily yoga, Pilates and movement schedules.' },
]

/** What a free account opens. */
const MEMBER = [
  { t: 'See who’s going', d: 'Say you’re going and see who else is.', c: ['#E09AC4', '#B58BE0'] },
  { t: 'Chat with the community', d: 'Meet people before you arrive.', c: ['#6FB7BF', '#8F9BE6'] },
  { t: 'One-on-one sessions', d: 'Bodywork, healing and coaching with reviewed guides. Opening soon.', c: ['#9DBB7A', '#6FB7BF'] },
  { t: 'Reviews', d: 'Read what people really thought, and share your own.', c: ['#E8BF8A', '#E09AC4'] },
  { t: 'Matched to you', d: 'Spaces, guides and gatherings that fit your stay.', c: ['#B58BE0', '#E8BF8A'] },
  { t: 'Message hosts', d: 'Ask a space or a guide anything.', c: ['#8F9BE6', '#9DBB7A'] },
]

/** Three ways in, all free. */
const DOORS = [
  { role: 'Seeker', line: 'Find gatherings, practices and places.', cta: 'Join free' },
  { role: 'Container', line: 'You hold a space, a studio or land.', cta: 'Apply free', href: LINKS.container },
  { role: 'Facilitator', line: 'You guide sessions, classes or retreats.', cta: 'Apply free', href: LINKS.facilitator },
]

/** Open to everyone: what's on now, with no sign-up. */
export function OpenToAll() {
  const { events, loading } = useEvents()
  // the next ones to start come first; series already under way only fill the gaps
  const { date: today, min: nowMin } = crNow() // Nosara time
  // anything later today still counts; what has already finished today doesn't
  const notOver = (e) => e.start_date > today || !overToday(e, nowMin, 90)
  const starting = events.filter((e) => e.start_date && e.start_date >= today && notOver(e))
  const next = [...starting, ...events.filter((e) => !starting.includes(e) && e.start_date !== today && showsAfterStart(e))].slice(0, 4)
  return (
    <section id="open" className="offer">
      <div className="wrap">
        <p className="eyebrow center">Open to everyone · Now in Nosara, Costa Rica</p>
        <Reveal className="display center">No account <Shimmer>needed</Shimmer>.</Reveal>
        <Rise as="p" className="body center narrow">
          Everything happening around Nosara, in one calendar. Free to browse, no sign-up.
        </Rise>

        <div className="offer-grid">
          <Rise className="offer-list">
            <p className="offer-k">Free for everyone</p>
            <ul>
              {OPEN.map((o) => (
                <li key={o.t}><b>{o.t}</b><span>{o.d}</span></li>
              ))}
            </ul>
          </Rise>
          <Rise className="offer-now" delay={0.1}>
            <p className="offer-k">Coming up</p>
            {loading ? (
              <div className="offer-skel" aria-hidden="true"><i /><i /><i /></div>
            ) : next.length ? (
              <div className="offer-events">{next.map((e) => <EventCard key={e.id} e={e} showDate />)}</div>
            ) : (
              <p className="body">New gatherings are added every week.</p>
            )}
            <div className="offer-cta">
              <Button href="/gatherings">See all gatherings →</Button>
              <a href="/share" className="deep-link" data-cursor="hover"><span>List your gathering free</span><i>→</i></a>
            </div>
          </Rise>
        </div>
      </div>
    </section>
  )
}

/** With a free account: everything beyond browsing. Follows "No account needed." with a "…but": a thread of light
 *  draws down from the section above and "Come closer" gathers itself letter by letter as it scrolls into view. */
export function Members() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    return onScrollFrame(
      () => { const r = el.getBoundingClientRect(); return { top: r.top, vh: window.innerHeight } },
      ({ top, vh }) => {
        // 0 while the section is still below the screen, 1 once its top reaches about a third of the way down
        const p = Math.min(1, Math.max(0, (vh - top) / (vh * 0.68)))
        el.style.setProperty('--closer', p.toFixed(3))
      },
    )
  }, [])
  return (
    <section id="members" ref={ref} className="offer offer-members">
      <div className="wrap">
        <div className="closer-bridge" aria-hidden="true">
          <span className="closer-thread" />
          <span className="closer-but">…but</span>
        </div>
        <h2 className="display center closer-title">Come <Shimmer>closer</Shimmer>.</h2>
        <p className="eyebrow center closer-eyebrow">With a free account</p>
        <Rise as="p" className="body center narrow">
          A free account lets you take part. Here’s what it opens.
        </Rise>
        <div className="perk-row">
          {MEMBER.map((m, i) => (
            <Rise key={m.t} className="perk iri-border" delay={i * 0.06} style={{ '--a': m.c[0], '--b': m.c[1] }}>
              <span className="perk-mark" aria-hidden="true"><i /></span>
              <h3 className="perk-t">{m.t}</h3>
              <p className="perk-d">{m.d}</p>
            </Rise>
          ))}
        </div>
        <div className="free-doors">
          {DOORS.map((d, i) => (
            <Rise key={d.role} className="free-door iri-border" delay={0.1 + i * 0.08}>
              <span className="free-badge">Free</span>
              <p className="free-role">{d.role}</p>
              <p className="free-line">{d.line}</p>
              {d.href ? <Button href={d.href} variant={i ? 'ghost' : 'pearl'}>{d.cta}</Button> : <Button onClick={openJoin} aria-haspopup="dialog">{d.cta}</Button>}
            </Rise>
          ))}
        </div>
        <p className="offer-fine">No fees to join or apply. Every Container and Facilitator is personally reviewed.</p>
      </div>
    </section>
  )
}
