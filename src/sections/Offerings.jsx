import { useEffect, useRef } from 'react'
import Button from '../components/Button'
import { onScrollFrame } from '../lib/scroll'
import { Reveal, Rise, Shimmer } from '../components/Reveal'
import { openJoin } from '../lib/joinModal'
import { LINKS } from '../lib/links'
import { iso, minutes, showsAfterStart, useEvents } from '../lib/events'
import EventCard from '../components/EventCard'

/** What anyone can open today, no account needed. */
const OPEN = [
  { t: 'The Gatherings calendar', d: 'Classes, circles, ceremonies, dance, breathwork and retreats around Nosara, with a map and filters for every kind of practice.' },
  { t: 'Every detail', d: 'When and where, the price, and how to reach the host directly.' },
  { t: 'Studio classes', d: 'Daily yoga, Pilates and movement schedules from the studios themselves.' },
]

/** What a free account opens. */
const MEMBER = [
  { t: 'See who’s going', d: 'Say you’re going to a gathering and see who else will be there.', c: ['#E09AC4', '#B58BE0'] },
  { t: 'Chat with the community', d: 'Talk with the people going, and meet the community near you before you arrive.', c: ['#6FB7BF', '#8F9BE6'] },
  { t: 'One-on-one sessions', d: 'Private sessions with personally reviewed guides: bodywork, massage, somatic therapy, coaching and healing.', c: ['#9DBB7A', '#6FB7BF'] },
  { t: 'Reviews', d: 'Reviews are for members. Sign up free to read what people who went really thought of a guide, a space or a gathering, and to share your own.', c: ['#E8BF8A', '#E09AC4'] },
  { t: 'Matched to you', d: 'Tell us your stay and we’ll match you to the spaces, guides and gatherings that fit.', c: ['#B58BE0', '#E8BF8A'] },
  { t: 'Message hosts', d: 'Ask a space or a guide anything, all in one place.', c: ['#8F9BE6', '#9DBB7A'] },
]

/** Three ways in, all free. */
const DOORS = [
  { role: 'Seeker', line: 'Looking for a gathering, a practice, a place or a way of living.', cta: 'Sign up free' },
  { role: 'Container', line: 'You hold a retreat space, a studio, a village or land with community.', cta: 'Apply free', href: LINKS.container },
  { role: 'Facilitator', line: 'You guide sessions, classes, retreats or trainings.', cta: 'Apply free', href: LINKS.facilitator },
]

/** Open to everyone: what's on now, with no sign-up. */
export function OpenToAll() {
  const { events, loading } = useEvents()
  // the next ones to start come first; series already under way only fill the gaps
  const today = iso(new Date())
  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  // anything later today still counts; what has already finished today doesn't
  const notOver = (e) => e.start_date > today || minutes(e.end_time || e.start_time || '') > nowMin
  const starting = events.filter((e) => e.start_date && e.start_date >= today && notOver(e))
  const next = [...starting, ...events.filter((e) => !starting.includes(e) && e.start_date !== today && showsAfterStart(e))].slice(0, 4)
  return (
    <section id="open" className="offer">
      <div className="wrap">
        <p className="eyebrow center">Open to everyone · Now in Nosara, Costa Rica</p>
        <Reveal className="display center">No account <Shimmer>needed</Shimmer>.</Reveal>
        <Rise as="p" className="body center narrow">
          Trusted spaces, guides and gatherings for a different way of living. Start with the gatherings: everything happening around Nosara is in one calendar, open to anyone, so you can find your way in before you ever sign up.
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
            <a href="/gatherings" className="deep-link offer-all" data-cursor="hover"><span>See all gatherings</span><i>→</i></a>
            <a href="/share" className="deep-link offer-all" data-cursor="hover"><span>List your gathering free</span><i>→</i></a>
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
          Signing up is free. Join Xanadu to read reviews, say you’re going, see who else is, message the community and find sessions like bodywork and guidance.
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
        <p className="offer-fine">No fees to join or apply. One-on-one sessions open soon, as our first Facilitators join. Every Container and Facilitator is personally reviewed.</p>
      </div>
    </section>
  )
}
