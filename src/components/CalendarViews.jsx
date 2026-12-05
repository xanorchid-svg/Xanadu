import { addDays, at, fmtDay, minutes, showsAfterStart } from '../lib/events'
import { monthEnd, monthStart, weekStart } from '../lib/calendarSpan'
import EventCard from './EventCard'

const byTime = (x, y) => minutes(x.start_time) - minutes(y.start_time)
/** Events starting on a day (multi-day ones sit on their first day in the grids). */
const startingOn = (events, d) => events.filter((e) => e.start_date === d).sort(byTime)
/** Events already running on a day that began earlier. */
const runningOn = (events, d) => events.filter((e) => e.start_date < d && (e.end_date || e.start_date) >= d && showsAfterStart(e))

function Chip({ e }) {
  return (
    <a href={`/event/${e.id}`} className="cv-ev" data-cursor="hover" title={e.title}>
      {e.start_time && <b>{e.start_time.replace(/\s?(am|pm)$/i, (m) => m.trim().toLowerCase())}</b>}
      <span>{e.title}</span>
    </a>
  )
}

/** Day, week or month, on a grid. Tapping a day in the week or month opens that day. */
export default function CalendarViews({ span, cursor, today, events, classes, onOpenDay, renderClass }) {
  if (span === 'Day') {
    const list = startingOn(events, cursor)
    const running = runningOn(events, cursor)
    const cls = classes.filter((c) => c.date === cursor)
    return (
      <div className="cal-list cv-dayview">
        {!list.length && !running.length && !cls.length && <p className="cal-empty">Nothing on this day yet.</p>}
        {list.length > 0 && <div className="cal-cards">{list.map((e) => <EventCard key={e.id} e={e} />)}</div>}
        {cls.length > 0 && (
          <div className="cls">
            <p className="cls-h">Studio classes</p>
            <ul className="cls-list">{cls.map(renderClass)}</ul>
          </div>
        )}
        {running.length > 0 && (
          <div className="cv-running">
            <p className="cls-h">Also running</p>
            <div className="cal-cards">{running.map((e) => <EventCard key={e.id} e={e} showDate />)}</div>
          </div>
        )}
      </div>
    )
  }

  if (span === 'Week') {
    const a = weekStart(cursor)
    const days = Array.from({ length: 7 }, (_, i) => addDays(a, i))
    return (
      <div className="cv-week">
        {days.map((d) => {
          const list = startingOn(events, d)
          const n = classes.filter((c) => c.date === d).length
          return (
            <section key={d} className={`cv-wday ${d === today ? 'is-today' : ''} ${d < today ? 'is-past' : ''}`}>
              <button type="button" className="cv-wday-h" onClick={() => onOpenDay(d)} data-cursor="hover">
                <span>{fmtDay(d, { weekday: 'short' })}</span><b>{at(d).getDate()}</b>
              </button>
              <div className="cv-wday-list">
                {list.map((e) => <Chip key={e.id} e={e} />)}
                {n > 0 && <button type="button" className="cv-more" onClick={() => onOpenDay(d)}>+ {n} studio class{n > 1 ? 'es' : ''}</button>}
                {!list.length && !n && <span className="cv-none">·</span>}
              </div>
            </section>
          )
        })}
      </div>
    )
  }

  // Month
  const first = monthStart(cursor)
  const last = monthEnd(cursor)
  const start = weekStart(first)
  const cells = []
  for (let d = start; d <= last || cells.length % 7; d = addDays(d, 1)) cells.push(d)
  return (
    <div className="cv-month">
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => <span key={w} className="cv-dow">{w}</span>)}
      {cells.map((d) => {
        const list = startingOn(events, d)
        const out = d.slice(0, 7) !== first.slice(0, 7)
        return (
          <button key={d} type="button" onClick={() => onOpenDay(d)} data-cursor="hover"
            className={`cv-cell ${out ? 'is-out' : ''} ${d === today ? 'is-today' : ''} ${d < today ? 'is-past' : ''} ${list.length ? 'has' : ''}`}
            aria-label={`${fmtDay(d)}: ${list.length ? `${list.length} gathering${list.length > 1 ? 's' : ''}` : 'nothing yet'}`}>
            <span className="cv-num">{at(d).getDate()}</span>
            <span className="cv-titles">
              {list.slice(0, 3).map((e) => <span key={e.id} className="cv-t">{e.title}</span>)}
              {list.length > 3 && <span className="cv-plus">+{list.length - 3} more</span>}
            </span>
            {list.length > 0 && <span className="cv-dots" aria-hidden="true">{list.slice(0, 4).map((e) => <i key={e.id} />)}</span>}
          </button>
        )
      })}
    </div>
  )
}
