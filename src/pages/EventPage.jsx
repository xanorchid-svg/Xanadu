import { lazy, Suspense, useEffect, useState } from 'react'
import Shell from '../components/Shell'
import Button from '../components/Button'
import { openJoin } from '../lib/joinModal'
import { categoriesOf, kindsOf, contactLink, downloadIcs, googleCalendarUrl, logClick, safeLink, thumb, timeRange, useEvent, whenText } from '../lib/events'
import { CalendarJoin } from './CalendarPage'
import { spotKey, spotOf } from '../lib/places'

const EventMap = lazy(() => import('../components/EventMap'))

/** One event, open to everyone: what, when, where, price and how to reach the host. */
export default function EventPage({ id }) {
  const { event: e, loading } = useEvent(id)
  const [copied, setCopied] = useState(false)
  const [calOpen, setCalOpen] = useState(false)

  useEffect(() => {
    if (!e) return
    document.title = `${e.title} · ${whenText(e)} — Xanadu`
    const meta = document.querySelector('meta[name="description"]')
    if (meta) meta.setAttribute('content', `${e.title}${e.venue ? ` at ${e.venue}` : ''}, ${whenText(e)}. ${e.description ?? ''}`.slice(0, 300))
  }, [e])

  const share = async () => {
    logClick(e.id, 'share')
    const url = `${window.location.origin}/event/${e.id}`
    try {
      if (navigator.share) await navigator.share({ title: e.title, url })
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000) }
    } catch { /* they closed the share sheet */ }
  }

  if (loading) return <Shell><article className="cal"><p className="cal-empty cal-pad">Loading…</p></article></Shell>
  if (!e) {
    return (
      <Shell>
        <article className="cal cal-pad center">
          <h1 className="display center">This one has passed or moved.</h1>
          <p className="lede center deep-lede">See everything that’s coming up instead.</p>
          <div className="closing-actions"><Button href="/gatherings">See all gatherings</Button></div>
        </article>
      </Shell>
    )
  }

  const contact = contactLink(e.contact)
  const link = safeLink(e.link)
  const verified = !!(e.space_id || e.facilitator_id)
  const types = [...categoriesOf(e)]
  const spot = spotOf(e)
  const pageUrl = `${window.location.origin}/event/${e.id}`
  const contactKind = !contact ? '' : contact.href.startsWith('mailto:') ? 'email' : contact.href.includes('instagram') ? 'instagram' : 'whatsapp'
  const directions = spot ? `https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}` : ''
  const save = () => { logClick(e.id, 'save'); openJoin() }

  return (
    <Shell>
      <article className="cal">
        <div className="ev">
          <a href="/gatherings" className="deep-back" data-cursor="hover">← All gatherings</a>
          <div className="ev-grid">
            {e.photo_url && <div className="ev-poster"><img src={thumb(e.photo_url, 1000)} onError={(ev) => { if (ev.currentTarget.src !== e.photo_url) ev.currentTarget.src = e.photo_url }} alt={`Poster for ${e.title}`} /></div>}
            <div className="ev-info">
              <p className="eyebrow">{[kindsOf(e) || 'Gathering', verified ? 'Verified host ✦' : ''].filter(Boolean).join(' · ')}</p>
              <h1 className="ev-title">{e.title}</h1>
              <dl className="ev-facts">
                <div><dt>When</dt><dd>{whenText(e)}{timeRange(e) && <><br />{timeRange(e)}</>}</dd></div>
                {e.repeat_label && <div><dt>Repeats</dt><dd>{e.repeat_label}</dd></div>}
                {e.host && <div><dt>With</dt><dd>{e.host}</dd></div>}
                {(e.venue || e.town) && <div><dt>Where</dt><dd>{[e.venue, e.town].filter(Boolean).join(', ')}</dd></div>}
                {e.price_note && <div><dt>Price</dt><dd>{e.price_note}</dd></div>}
                {e.contact && !contact && <div><dt>Contact</dt><dd>{e.contact}</dd></div>}
              </dl>
              {types.length > 0 && <p className="cal-meta">{types.map((t) => <span key={t} className="cal-tag">{t}</span>)}</p>}
              {e.description && <p className="ev-desc">{e.description}</p>}
              {spot && (
                <div className="ev-map">
                  <Suspense fallback={<div className="xmap xmap-mini" />}>
                    <EventMap mini pins={[{ key: spotKey(spot), spot, count: 1, title: e.venue || spot.label }]} />
                  </Suspense>
                  <p className="ev-note">{spot.exact ? (e.venue || spot.label) : `${spot.label} · the exact spot comes from the host`}</p>
                </div>
              )}
              <div className="ev-actions">
                {contact && <Button href={contact.href} target="_blank" onClick={() => logClick(e.id, contactKind)}>{contact.label}</Button>}
                {!contact && <Button onClick={() => { logClick(e.id, 'going'); openJoin() }} aria-haspopup="dialog">I’m going</Button>}
                {directions && <Button href={directions} variant="ghost" target="_blank" onClick={() => logClick(e.id, 'directions')}>Directions</Button>}
                <div className="ev-cal">
                  <Button variant="ghost" onClick={() => setCalOpen((o) => !o)} aria-expanded={calOpen}>Add to calendar</Button>
                  {calOpen && (
                    <div className="ev-cal-menu" role="menu">
                      <a role="menuitem" href={googleCalendarUrl(e, pageUrl)} target="_blank" rel="noopener" onClick={() => { logClick(e.id, 'calendar'); setCalOpen(false) }}>Google Calendar</a>
                      <button role="menuitem" type="button" onClick={() => { logClick(e.id, 'calendar'); downloadIcs(e, pageUrl); setCalOpen(false) }}>Apple, Outlook or other (.ics)</button>
                    </div>
                  )}
                </div>
                {link && <Button href={link} variant="ghost" target="_blank" onClick={() => logClick(e.id, 'link')}>Host’s page</Button>}
                <button type="button" className="cal-chip" onClick={share}>{copied ? 'Link copied' : 'Share'}</button>
                <button type="button" className="cal-chip ev-save" onClick={save} aria-haspopup="dialog" aria-label="Save this gathering">♡ Save</button>
                {contact && <button type="button" className="cal-chip" onClick={() => { logClick(e.id, 'going'); openJoin() }} aria-haspopup="dialog">I’m going</button>}
              </div>
              <p className="ev-note">Saving, reviews, “I’m going” and who’s going are for members, and signing up is free. Booking and payment happen with the host.</p>
              <p className="ev-note">Something wrong with this listing? <a href={`mailto:networkxanadu@gmail.com?subject=${encodeURIComponent(`Listing: ${e.title}`)}`}>Tell us</a> and we’ll fix it.</p>
              {!verified && (
                <div className="ev-claim iri-border">
                  <a className="ev-claim-btn" href={`https://app.dreamxanadu.com/event/${e.id}`}>This is my event</a>
                  <p>Claim it to get it verified, see who’s going and collect reviews. Free for Facilitators and spaces. Or <a href={`mailto:networkxanadu@gmail.com?subject=${encodeURIComponent(`Please remove: ${e.title}`)}`}>ask us to take it down</a>.</p>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="ev-sticky" role="group" aria-label="Quick actions">
          {contact ? <a className="ev-sticky-main" href={contact.href} target="_blank" rel="noopener" onClick={() => logClick(e.id, contactKind)}>{contact.label}</a>
            : <button type="button" className="ev-sticky-main" onClick={() => { logClick(e.id, 'going'); openJoin() }}>I’m going</button>}
          {directions && <a href={directions} target="_blank" rel="noopener" onClick={() => logClick(e.id, 'directions')} aria-label="Directions">Map</a>}
          <a href={googleCalendarUrl(e, pageUrl)} target="_blank" rel="noopener" onClick={() => logClick(e.id, 'calendar')} aria-label="Add to Google Calendar">+ Cal</a>
          <button type="button" onClick={save} aria-label="Save">♡</button>
        </div>
        <CalendarJoin />
      </article>
    </Shell>
  )
}
