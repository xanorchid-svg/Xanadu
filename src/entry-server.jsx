// Build-time only: renders the home page and the Gatherings page to plain HTML, so a visitor sees the page
// while the JavaScript is still downloading (scripts/prerender.mjs writes the result into dist/).
// The browser then picks up this same HTML and brings it to life (hydrateRoot in src/main.jsx).
import { Suspense } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App.jsx'
import CalendarPage from './pages/CalendarPage.jsx'
import { setHydrating, HydrationDone } from './lib/hydrate'

setHydrating(true)

export const PAGES = { '/': App, '/gatherings': CalendarPage }

export function render(path) {
  const Page = PAGES[path]
  // same Suspense boundary as main.jsx, so the markup lines up when the browser takes it over
  return renderToString(<Suspense fallback={null}><Page /><HydrationDone /></Suspense>)
}
