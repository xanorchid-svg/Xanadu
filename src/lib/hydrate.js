import { useEffect, useSyncExternalStore } from 'react'

// The home and Gatherings pages arrive as ready-made HTML (built by scripts/prerender.mjs). While the browser takes
// that HTML over, the first render has to match it exactly, so anything that depends on today's date, this device's
// saved data or the address waits one beat (useHydrated) and fills in straight after.
export let hydrating = false
export const setHydrating = (v) => { hydrating = v }

/** Sits after the page inside the same Suspense boundary: once the page has been taken over, normal rendering resumes. */
export function HydrationDone() {
  useEffect(() => { hydrating = false }, [])
  return null
}

/** false during the build and the browser's first pass over prerendered HTML; true from then on. */
const never = () => () => {}
export function useHydrated() {
  // React uses the third answer while building and while taking over prerendered HTML, the second everywhere else
  return useSyncExternalStore(never, () => true, () => false)
}
