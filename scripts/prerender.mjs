// Runs after `vite build`: draws the home page and the Gatherings page into plain HTML, so phones on a slow
// connection see the page before any JavaScript has arrived. The browser then takes this HTML over (src/main.jsx).
//   dist/index.html      the home page, drawn
//   dist/gatherings.html the Gatherings page, drawn, with its own link-preview title and picture
//   dist/app.html        the empty shell every other page starts from (see the rewrites in vercel.json)
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const shell = readFileSync(join(dist, 'index.html'), 'utf8')
if (!shell.includes('<div id="root"></div>')) throw new Error('prerender: dist/index.html has no empty #root')

const { render } = await import(pathToFileURL(join(root, 'dist-server', 'entry-server.js')).href)

// A few components read the address while drawing (which menu item is current, filters in the link). The page code is
// loaded first, without a window, so no library mistakes the build for a browser; then a bare address is supplied.
const at = (path) => {
  globalThis.window = {
    location: { pathname: path, search: '', hash: '', href: `https://dreamxanadu.com${path}`, origin: 'https://dreamxanadu.com' },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  }
  return render(path)
}

const fill = (html, path, body) =>
  html.replace('<div id="root"></div>', `<div id="root" data-prerendered="${path}">${body}</div>`)

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
function withMeta(html, m) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(m.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(m.description)}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(m.ogTitle ?? m.title)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(m.description)}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${esc(m.url)}`)
    .replace(/(<meta property="og:image" content=")[^"]*/, `$1${esc(m.image ?? 'https://www.dreamxanadu.com/og-home.jpg')}`)
    .replace(/(<meta property="og:image:alt" content=")[^"]*/, `$1${esc(m.imageAlt ?? m.ogTitle ?? m.title)}`)
}

// the empty shell, for every page that isn't prerendered
writeFileSync(join(dist, 'app.html'), shell)

const home = at('/')
writeFileSync(join(dist, 'index.html'), fill(shell, '/', home))

const gatherings = at('/gatherings')
delete globalThis.window
writeFileSync(join(dist, 'gatherings.html'), fill(withMeta(shell, {
  title: 'Gatherings · Nosara — Xanadu',
  ogTitle: 'Gatherings in Nosara · Xanadu',
  description: 'Circles, dance, sound, yoga, retreats, family & kids and more around Nosara, Costa Rica, in one place. Updated every day. Join free or apply as a facilitator or container.',
  url: 'https://www.dreamxanadu.com/gatherings',
  image: 'https://www.dreamxanadu.com/og-gatherings.jpg',
  imageAlt: 'Gatherings in Nosara on Xanadu',
}), '/gatherings', gatherings))

rmSync(join(root, 'dist-server'), { recursive: true, force: true })
console.log(`prerendered / (${(home.length / 1024).toFixed(0)} KB) and /gatherings (${(gatherings.length / 1024).toFixed(0)} KB)`)
