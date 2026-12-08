import EventArt from './EventArt'
import { categoriesOf, fmtDay, thumb, timeRange } from '../lib/events'

/** A short list of an event's types, for its card. */
const typesOf = (e) => [...categoriesOf(e)].slice(0, 2)

export default function EventCard({ e, showDate = false }) {
  const day = showDate && e.start_date ? fmtDay(e.start_date, { weekday: 'short', month: 'short', day: 'numeric' }) : ''
  const verified = !!(e.space_id || e.facilitator_id)
  return (
    <a href={`/event/${e.id}`} className="cal-card" data-cursor="hover">
      <div className="cal-thumb">
        {e.photo_url ? <img src={thumb(e.photo_url, 300)} onError={(ev) => { if (ev.currentTarget.src !== e.photo_url) ev.currentTarget.src = e.photo_url }} alt="" loading="lazy" decoding="async" /> : <EventArt e={e} detail={false} />}
      </div>
      <div className="cal-card-body">
        <p className="cal-time">{[day, timeRange(e) || (day ? '' : 'Time to be confirmed')].filter(Boolean).join(' · ')}{e.end_date && e.end_date !== e.start_date ? ` · until ${fmtDay(e.end_date, { month: 'short', day: 'numeric' })}` : ''}</p>
        <h3 className="cal-title">{e.title}</h3>
        <p className="cal-where">{[e.venue, e.town].filter(Boolean).join(' · ')}</p>
        <p className="cal-meta">
          {e.price_note && <span>{e.price_note}</span>}
          {typesOf(e).map((t) => <span key={t} className="cal-tag">{t}</span>)}
          {verified && <span className="cal-tag is-verified">Verified host ✦</span>}
        </p>
      </div>
    </a>
  )
}

