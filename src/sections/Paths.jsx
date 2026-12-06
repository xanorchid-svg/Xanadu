import { useRef } from 'react'
import { Reveal, Rise, Shimmer } from '../components/Reveal'
import { LINKS, photoUrl } from '../lib/links'
import { isTouch } from '../lib/sky'
import { scrollToTarget } from '../lib/scroll'
import Sigil from '../components/Sigil'

const DOORS = [
  {
    kind: 'seeker',
    photo: 'photo-1522075782449-e45a34f1ddfb',
    role: 'The Seeker',
    title: 'I am seeking',
    text: 'You feel the pull toward something: healing, community, service, devotion. You may not have the words for it yet. You don\u2019t need them. You need a place built to receive you exactly where you are.',
    cta: 'Sign up free',
    href: '#join',
    hues: ['#B58BE0', '#E09AC4', '#8F9BE6'],
  },
  {
    kind: 'container',
    photo: 'photo-1792060052578-9dbe661cadbd',
    role: 'Containers \u00b7 Sacred spaces',
    title: 'I hold a space',
    text: 'You have prepared the land. The space is ready. List what happens there, meet guides who want to hold it, and welcome the Seekers who would thrive with you.',
    cta: 'Apply as a founding Container',
    href: LINKS.container,
    hues: ['#9DBB7A', '#6FB7BF', '#E8BF8A'],
  },
  {
    kind: 'facilitator',
    photo: 'photo-1778694276998-4cfd1f84bfe1',
    role: 'Facilitators \u00b7 Guides',
    title: 'I guide',
    text: 'Your work deserves the right room and the right people in it. Post your gatherings and one-on-one sessions, gather reviews, see who\u2019s coming, and let the people looking for you find you.',
    cta: 'Apply as a founding Facilitator',
    href: LINKS.facilitator,
    hues: ['#E8BF8A', '#E09AC4', '#6FB7BF'],
  },
]

function Door({ d, i }) {
  const ref = useRef(null)
  const onMove = (e) => {
    if (isTouch()) return
    const el = ref.current
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--lx', `${x * 100}%`)
    el.style.setProperty('--ly', `${y * 100}%`)
    el.style.transform = `perspective(900px) rotateY(${(x - 0.5) * 10}deg) rotateX(${(0.5 - y) * 8}deg)`
  }
  const onLeave = () => { ref.current.style.transform = '' }
  return (
    <Rise delay={i * 0.12} className="door-wrap">
      <a ref={ref} href={d.href} className="door" onPointerMove={onMove} onPointerLeave={onLeave}
        onClick={d.href.startsWith('#') ? (e) => { e.preventDefault(); scrollToTarget(d.href) } : undefined}
        style={{ '--h1': d.hues[0], '--h2': d.hues[1], '--h3': d.hues[2] }} data-cursor="hover">
        <span className="door-photo" aria-hidden="true">
          <img src={photoUrl(d.photo, 900, 1300)} alt="" loading="lazy" decoding="async" />
        </span>
        <span className="door-frame" aria-hidden="true" />
        <span className="door-light" aria-hidden="true" />
        <span className="door-sigil"><Sigil kind={d.kind} hues={d.hues} /></span>
        <span className="door-body">
          <span className="door-role">{d.role}</span>
          <span className="door-title">{d.title}</span>
          <span className="door-text">{d.text}</span>
          <span className="door-cta">{d.cta} <i aria-hidden="true">→</i></span>
        </span>
      </a>
    </Rise>
  )
}

export default function Paths() {
  return (
    <section id="paths" className="paths">
      <div className="wrap">
        <p className="eyebrow center">Who we connect</p>
        <Reveal className="display center">Which <Shimmer>door</Shimmer> is yours?</Reveal>
        <Rise as="p" className="body center narrow">
          Three threads, one fabric. None is complete without the others.
        </Rise>
        <div className="doors">
          {DOORS.map((d, i) => <Door key={d.role} d={d} i={i} />)}
        </div>
      </div>
    </section>
  )
}
