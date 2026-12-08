import { useSyncExternalStore } from 'react'

// The stay a visitor designs, shared between "Design your stay" and the waitlist form.
// words / region / about: the "A little about you" answers on the sign-up forms (shared by the section and the modal).
let state = { seeking: [], length: null, work: null, where: [], words: '', region: '', about: '' }
const subs = new Set()

export const setStay = (patch) => {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }
  subs.forEach((f) => f())
}

export const useStay = () =>
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => state, () => state)

export const describeStay = (s) =>
  [s.seeking.length ? s.seeking.join(', ') : null, s.length, s.work, s.where.length ? s.where.join(', ') : null].filter(Boolean).join(' · ')
