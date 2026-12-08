/* eslint-disable react-refresh/only-export-components -- entry file, not hot-reloaded */
import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import { setHydrating, HydrationDone } from './lib/hydrate'
import App from './App.jsx'
// the deeper pages load only when someone opens them
const PathPage = lazy(() => import('./pages/PathPage.jsx'))
const TrustPage = lazy(() => import('./pages/TrustPage.jsx'))
const StoryPage = lazy(() => import('./pages/StoryPage.jsx'))
const OriginPage = lazy(() => import('./pages/OriginPage.jsx'))
const LivingNetworkPage = lazy(() => import('./pages/LivingNetworkPage.jsx'))
const ApplyPage = lazy(() => import('./pages/ApplyPage.jsx'))
const CalendarPage = lazy(() => import('./pages/CalendarPage.jsx'))
const EventPage = lazy(() => import('./pages/EventPage.jsx'))
const ShareRitualPage = lazy(() => import('./pages/ShareRitualPage.jsx'))
const Privacy = lazy(() => import('./pages/LegalPage.jsx').then((m) => ({ default: m.Privacy })))
const Terms = lazy(() => import('./pages/LegalPage.jsx').then((m) => ({ default: m.Terms })))
import './styles.css'
import { inject } from '@vercel/analytics'

// page views, counted by Vercel (free tier, no cookies); turn it on under the project's Analytics tab
inject()

// A tiny router: the home page plus the "dive deeper" pages.
// Old addresses (/seeker, /creation…) land on the closest new page.
const ROUTES = {
  '/': App,
  '/path': PathPage,
  '/trust': TrustPage,
  '/story': StoryPage,
  '/origin': OriginPage,
  '/living-network': LivingNetworkPage,
  '/creation': StoryPage,
  '/apply/container': () => <ApplyPage role="container" />,
  '/apply/facilitator': () => <ApplyPage role="facilitator" />,
  '/calendar': CalendarPage,
  '/events': CalendarPage,
  '/constellation': CalendarPage,
  '/gatherings': CalendarPage,
  '/share': ShareRitualPage,
  '/list-your-ritual': ShareRitualPage,
  '/rituals': CalendarPage,
  '/list-your-gathering': ShareRitualPage,
  '/privacy': Privacy,
  '/terms': Terms,
}
const path = window.location.pathname.replace(/\/+$/, '') || '/'
// one event: /event/<id>, open to everyone
const eventId = path.match(/^\/event\/([0-9a-f-]{36})$/i)?.[1]
if (eventId) ROUTES[path] = () => <EventPage id={eventId} />
const Page = ROUTES[path] ?? App
if (!ROUTES[path]) window.history.replaceState(null, '', '/' + window.location.hash)
if (path === '/creation') window.history.replaceState(null, '', '/story')
if (['/events', '/calendar', '/constellation', '/rituals'].includes(path)) window.history.replaceState(null, '', '/gatherings' + window.location.search)
const titles = { '/apply/container': 'Apply as a Container', '/apply/facilitator': 'Apply as a Facilitator', '/privacy': 'Privacy Policy', '/terms': 'Terms of Service', '/path': 'How the match works', '/trust': 'How we verify', '/story': 'Our story', '/creation': 'Our story', '/living-network': 'The living network', '/origin': 'The Origin', '/calendar': 'Gatherings', '/events': 'Gatherings', '/constellation': 'Gatherings', '/gatherings': 'Gatherings · Nosara', '/share': 'List your gathering', '/list-your-gathering': 'List your gathering' }
if (titles[path]) document.title = `${titles[path]} — Xanadu`

const root = document.getElementById('root')
const tree = (
  <React.StrictMode>
    <Suspense fallback={null}><Page /><HydrationDone /></Suspense>
  </React.StrictMode>
)
// The home and Gatherings pages arrive already drawn (scripts/prerender.mjs). Take that HTML over in place rather than
// redrawing it, so nothing flickers and the opening animations carry on. A Gatherings link carrying filters
// (?day=weekend…) is drawn fresh instead, since the built page shows the unfiltered view.
const built = root.dataset.prerendered
const canonical = path === '/rituals' ? '/gatherings' : path
if (built && built === canonical && (path === '/' || !window.location.search)) {
  setHydrating(true)
  ReactDOM.hydrateRoot(root, tree, {
    onRecoverableError: (e) => console.warn('[xanadu] prerender mismatch, page redrawn:', e?.message ?? e),
  })
} else {
  root.textContent = ''
  ReactDOM.createRoot(root).render(tree)
}
