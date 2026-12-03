// Excerpt from UniFind (private repository), shared for portfolio review.
// © 2026 Kudos Etim. All rights reserved. Not licensed for reuse.
// A Vite build plugin: one pre-rendered page per campus place, so shared links
// preview properly in WhatsApp and search engines before the app loads.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import places from './src/data/buildings.json' with { type: 'json' }

const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

// After a build, give every place its own page at /p/<id>/ with its name and a short
// description in the page header, so a shared link shows a proper preview in WhatsApp
// and search engines. The page itself is the normal app, which opens on that place.
function placePages() {
  return {
    name: 'unifind-place-pages',
    apply: 'build',
    closeBundle() {
      const html = readFileSync('dist/index.html', 'utf8')
      for (const p of places) {
        const title = `${p.name} · UNIUYO Town Campus · UniFind`
        const about = `${p.name} (${p.category}) on University of Uyo Town Campus.${
          p.nicknames.length ? ` Also called ${p.nicknames.join(', ')}.` : ''
        } Open for the map and directions.`
        const head = [
          `<title>${escape(title)}</title>`,
          `<meta name="description" content="${escape(about)}" />`,
          `<meta property="og:title" content="${escape(p.name)}" />`,
          `<meta property="og:description" content="${escape(about)}" />`,
          `<meta property="og:site_name" content="UniFind" />`,
          `<meta property="og:type" content="place" />`,
          `<link rel="canonical" href="https://unifind360.pages.dev/p/${p.id}/" />`,
          // Structured data so search engines understand it's a place on campus.
          `<script type="application/ld+json">${JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Place',
            name: p.name,
            alternateName: p.nicknames,
            description: about,
            containedInPlace: { '@type': 'CollegeOrUniversity', name: 'University of Uyo, Town Campus' },
            ...(p.lat != null ? { geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lng } } : {}),
          }).replace(/</g, '\\u003c')}</script>`,
        ].join('\n    ')
        // P24 Public building page: plain, fast content that shows (and is indexed) before
        // the app loads; the app then takes over the page.
        const body = `<div id="root"><main class="pub">
      <!-- UniFind logo (inline SVG, trimmed from this excerpt) -->
<p class="pub__kicker">UNIUYO · Town Campus</p>
      <h1>${escape(p.name)}</h1>
      ${p.nicknames.length ? `<p class="pub__aka">Also called ${escape(p.nicknames.join(', '))}</p>` : ''}
      <p>${escape(p.category)}${p.inside ? ` · Inside: ${escape(p.inside)}` : ''}</p>
      <a class="pub__open" href="/p/${p.id}/">Open in UniFind for directions</a>
    </main></div>`
        const page = html
          .replace(/<title>.*?<\/title>/, head)
          .replace(/<meta name="description"[^>]*>\s*/, '')
          .replace('<div id="root"></div>', body)
        // /p/<id>/ is the share and QR link; /place/<id>/ keeps early links working.
        for (const dir of ['p', 'place']) {
          mkdirSync(`dist/${dir}/${p.id}`, { recursive: true })
          writeFileSync(`dist/${dir}/${p.id}/index.html`, page)
        }
      }
      console.log(`Made share pages for ${places.length} places in dist/p/`)
    },
  }
}
