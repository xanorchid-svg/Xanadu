// Day, week and month ranges for the Gatherings calendar.
import { addDays, at, fmtDay, iso } from './events'

export const SPANS = ['Day', 'Week', 'Month']

/** Monday of the week a date falls in. */
export const weekStart = (d) => addDays(d, -((at(d).getDay() + 6) % 7))
export const monthStart = (d) => `${d.slice(0, 7)}-01`
export const monthEnd = (d) => { const x = at(monthStart(d)); return iso(new Date(x.getFullYear(), x.getMonth() + 1, 0, 12)) }

/** The first and last day a span shows around a date. */
export function rangeFor(span, d) {
  if (span === 'Day') return [d, d]
  if (span === 'Week') return [weekStart(d), addDays(weekStart(d), 6)]
  return [monthStart(d), monthEnd(d)]
}

/** One step back or forward. */
export function step(span, d, n) {
  if (span === 'Day') return addDays(d, n)
  if (span === 'Week') return addDays(d, 7 * n)
  const x = at(monthStart(d))
  return iso(new Date(x.getFullYear(), x.getMonth() + n, 1, 12))
}

export function spanLabel(span, d) {
  if (span === 'Day') return fmtDay(d, { weekday: 'long', month: 'long', day: 'numeric' })
  if (span === 'Week') {
    const [a, b] = rangeFor('Week', d)
    const sameMonth = a.slice(0, 7) === b.slice(0, 7)
    return `${fmtDay(a, { month: 'short', day: 'numeric' })} – ${fmtDay(b, sameMonth ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}`
  }
  return fmtDay(monthStart(d), { month: 'long', year: 'numeric' })
}

