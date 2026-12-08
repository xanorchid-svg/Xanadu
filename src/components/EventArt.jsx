/**
 * The picture for a gathering whose organizer hasn't shared a flyer yet: a small poster drawn by the site itself
 * (night sky, a soft glow in one of Xanadu's colors, the emblem, the gathering's name and place). No photo is
 * invented: when a real flyer arrives it simply takes this card's place.
 */
const GLOWS = ['#B58BE0', '#6FB7BF', '#E8BF8A', '#E09AC4', '#9DBB7A', '#8F9BE6']
const hash = (s = '') => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

export default function EventArt({ e, className = '', detail = true }) {
  const h = hash(`${e.title}|${e.venue}`)
  const glow = GLOWS[h % GLOWS.length]
  const glow2 = GLOWS[(h >> 3) % GLOWS.length]
  const place = (e.venue ?? '').split(/[,(]/)[0].trim() || e.town || 'Nosara'
  return (
    <span className={`ev-art ${className}`} aria-hidden="true"
      style={{ '--g1': glow, '--g2': glow2, '--gx': `${20 + (h % 60)}%`, '--gy': `${25 + ((h >> 5) % 40)}%` }}>
      <img className="ev-art-mark" src="/logo-static.webp" alt="" draggable="false" />
      <b className="ev-art-title">{e.title}</b>
      {detail && <small className="ev-art-place">{place}</small>}
    </span>
  )
}
