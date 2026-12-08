import { useState } from 'react'
import Emblem from '../components/Emblem'
import { Reveal, Rise, Shimmer } from '../components/Reveal'
import { LINKS } from '../lib/links'
import { useStay, describeStay } from '../lib/stay'
import { auth } from '../lib/db'
import GoogleJoin from '../components/GoogleJoin'
import AboutYou from '../components/AboutYou'
import { joinAnswers } from '../lib/seeking'
import { scrollToTarget } from '../lib/scroll'

export default function Join() {
  const stay = useStay()
  const [form, setForm] = useState({ name: '', email: '', password: '', trap: '' })
  const [state, setState] = useState('idle') // idle | sending | check-email | done
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const stayText = describeStay(stay)
  const intention = () => [stayText && `Stay: ${stayText}`, stay.words.trim(), stay.region.trim() && `Lives in ${stay.region.trim()}`, stay.about.trim() && `About: ${stay.about.trim()}`].filter(Boolean).join('\n\n')

  const submit = async (e) => {
    e.preventDefault()
    if (state === 'sending') return
    if (form.trap) { setState('done'); return } // quietly drop bots
    setState('sending'); setError('')
    try {
      const r = await (await auth()).createSeeker({ name: form.name, email: form.email, password: form.password, intention: intention(), stay, source: 'join-section', answers: joinAnswers(stay) })
      setState(r)
    } catch (err) {
      setError(err.message); setState('idle')
    }
  }

  return (
    <section id="join" className="join">
      <div className="wrap join-grid">
        <div className="join-copy">
          <p className="eyebrow">Free to join</p>
          <Reveal className="display">Be first through <Shimmer>the door</Shimmer>.</Reveal>
          <Rise as="p" className="body">
            Signing up is free. Create your account with the stay you dream of, then say you're going, see who else is, read reviews and meet the community. One-on-one sessions are coming soon.
          </Rise>
          <Rise as="p" className="join-hosts" delay={0.15}>
            Hold a space or guide others? Applying is free too: <a className="text-link" href={LINKS.container}>apply as a Container</a> or <a className="text-link" href={LINKS.facilitator}>a Facilitator</a>.
          </Rise>
        </div>

        <Rise className="join-card iri-border" delay={0.1}>
          {state === 'done' || state === 'check-email' ? (
            <div className="join-done" role="status">
              <div className="join-done-mark"><Emblem electrons /></div>
              {state === 'done' ? (
                <>
                  <p className="display small">You have been <Shimmer>received</Shimmer>.</p>
                  <p className="body">Your Xanadu account is ready. <a href={LINKS.signin}>Sign in</a> to find your gathering this week, see who's going and read reviews. Come as you are.</p>
                </>
              ) : (
                <>
                  <p className="display small">One last <Shimmer>step</Shimmer>.</p>
                  <p className="body">We sent a link to {form.email.trim()}. Tap it to confirm your account, then sign in to find your gathering this week.</p>
                </>
              )}
            </div>
          ) : (
            <form onSubmit={submit} className="join-form">
              <input className="hp-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={form.trap} onChange={set('trap')} />
              <p className="join-step">A little about you</p>
              <AboutYou />
              {(stay.length || stay.work || stay.where.length > 0) ? (
                <div className="field">
                  <span>Your stay</span>
                  <p className="join-stay">{[stay.length, stay.work, ...stay.where].filter(Boolean).map((t) => <em key={t} className="chip is-set">{t}</em>)}</p>
                </div>
              ) : (
                <button type="button" className="join-design" onClick={() => scrollToTarget('#stay')}>Design your stay ↑</button>
              )}
              <p className="join-step">Create your account</p>
              <GoogleJoin intention={intention} stay={stay} source="join-section" onError={setError} />
              <label className="field">
                <span>Your name</span>
                <input required autoComplete="name" value={form.name} onChange={set('name')} placeholder="Full name" />
              </label>
              <label className="field">
                <span>Your email</span>
                <input required type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="you@example.com" />
              </label>
              <label className="field">
                <span>Create a password</span>
                <input required type="password" minLength={8} autoComplete="new-password" value={form.password} onChange={set('password')} placeholder="At least 8 characters" />
              </label>
              <button type="submit" className="btn btn-pearl join-submit" disabled={state === 'sending'} data-cursor="hover">
                <span className="btn-label">{state === 'sending' ? 'Sending…' : 'Sign up free'}</span>
              </button>
              {error && <p className="join-error" role="alert">{error}</p>}
              <p className="join-fine">We'll only write when it matters. <a href={LINKS.terms}>Terms</a> · <a href={LINKS.privacy}>Privacy</a></p>
            </form>
          )}
        </Rise>
      </div>
    </section>
  )
}
