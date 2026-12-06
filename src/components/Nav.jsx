import { useEffect, useRef, useState } from 'react'
import Button from './Button'
import Emblem from './Emblem'
import { scrollToTarget, onScrollFrame, scrollState } from '../lib/scroll'
import { openJoin } from '../lib/joinModal'
import { LINKS } from '../lib/links'

const ITEMS = [
  { label: 'Why Xanadu', href: '#why' },
  { label: 'Your stay', href: '#stay' },
  { label: 'The network', href: '#network' },
  { label: 'The Origin', href: '#origin' },
  { label: 'The app', href: '#app' },
  { label: 'Gatherings', href: '/gatherings', page: true },
]

// the Gatherings page and each gathering on it count as being there
const here = (href) => href === '/gatherings' && /^\/(gatherings|rituals|constellation|events|calendar|event\/)/.test(window.location.pathname)

export default function Nav({ home = true }) {
  const [solid, setSolid] = useState(!home)
  const barRef = useRef(null)

  useEffect(() => {
    return onScrollFrame(
      () => ({ y: scrollState.y, vh: window.innerHeight, max: document.documentElement.scrollHeight - window.innerHeight }),
      ({ y, vh, max }) => {
        setSolid(!home || y > vh * 0.6)
        if (barRef.current) barRef.current.style.transform = `scaleX(${max > 0 ? y / max : 0})`
      }
    )
  }, [home])

  // on the home page links glide; on other pages they go home to that section
  const link = (href) => (home ? href : `/${href}`)
  const go = (e, href) => {
    if (!home) return
    e.preventDefault()
    scrollToTarget(href)
  }

  return (
    <header className={`nav ${solid ? 'is-solid' : ''}`}>
      <a href={home ? '#top' : '/'} className="nav-logo" onClick={(e) => go(e, '#top')} aria-label="Xanadu home">
        <span className="nav-mark"><Emblem animated={false} /></span>
        <span className="nav-word">XANADU</span>
      </a>
      <nav className="nav-links" aria-label="Sections">
        {ITEMS.map((it) => (
          <a key={it.href} aria-current={it.page && here(it.href) ? 'page' : undefined} className={it.page && here(it.href) ? 'is-here' : undefined} href={it.page ? it.href : link(it.href)} onClick={it.page ? undefined : (e) => go(e, it.href)}>{it.label}</a>
        ))}
      </nav>
      <a href="/gatherings" className={`nav-cal ${here('/gatherings') ? 'is-here' : ''}`} aria-current={here('/gatherings') ? 'page' : undefined} data-cursor="hover">Gatherings</a>
      <div className="nav-actions">
        <a href={LINKS.signin} className="nav-signin" data-cursor="hover">Sign in</a>
        <Button className="nav-cta" onClick={openJoin} aria-haspopup="dialog">Join free</Button>
      </div>
      <div className="nav-progress"><div ref={barRef} className="nav-progress-bar" /></div>
    </header>
  )
}
