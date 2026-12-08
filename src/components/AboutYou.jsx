import { useStay, setStay } from '../lib/stay'
import { SEEK_FAMILIES } from '../lib/seeking'

// "A little about you" on the Seeker sign-up (Join section and the Join window). The picks are the same as
// "Design your stay" and the app's "What are you seeking?", so they stay in step and land in the member's profile.
export default function AboutYou() {
  const s = useStay()
  const toggle = (t) => setStay((x) => ({ seeking: x.seeking.includes(t) ? x.seeking.filter((v) => v !== t) : [...x.seeking, t] }))
  const text = (k) => (e) => setStay({ [k]: e.target.value })
  return (
    <>
      <div className="field">
        <span>What are you seeking?</span>
        <p className="apply-sub">Tap everything that calls to you.</p>
        <div className="seek-families">
          {SEEK_FAMILIES.map((f) => (
            <div key={f.label} className="seek-family">
              <p className="seek-family-label">{f.label}</p>
              <div className="apply-chips">
                {f.types.map((t) => {
                  const on = s.seeking.includes(t)
                  return <button type="button" key={t} className={`apply-chip ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={() => toggle(t)}>{t}</button>
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <label className="field">
        <span>In your own words <small>optional</small></span>
        <textarea rows={3} maxLength={2000} value={s.words} onChange={text('words')} placeholder="A feeling, a shift, a remembering… or simply what you’d love to find." />
      </label>
      <label className="field">
        <span>Where you live <small>optional</small></span>
        <input maxLength={120} value={s.region} onChange={text('region')} autoComplete="address-level2" placeholder="e.g. Nosara, or Denver, Colorado" />
      </label>
      <label className="field">
        <span>About you <small>optional</small></span>
        <textarea rows={3} maxLength={1500} value={s.about} onChange={text('about')} placeholder="Who you are, what you love, what brings you to Xanadu." />
      </label>
    </>
  )
}
