# UniFind — the digital layer of your campus

**Campus map and wayfinding web app · Brand, design system, product design and front-end build by [Kudos Etim](https://kudosetim.vercel.app)**

**Status:** In beta at the University of Uyo, Town Campus. Tested by about 30 students and 2 staff.
**Try it:** [unifind360.pages.dev](https://unifind360.pages.dev) · **Case study:** [kudosetim.vercel.app/work/unifind](https://kudosetim.vercel.app/work/unifind)

> The source code is private while UniFind is in beta. This repository is a public showcase: what the product does, how it is built, and selected excerpts, so you can see the work and who did it. Full code walkthroughs are available on request.

![UniFind Explore screen, dark theme](https://kudosetim.vercel.app/work/unifind/explore-dark.webp)

---

## The problem

Finding things on a Nigerian campus still runs on word of mouth. Freshers walk in circles, students miss exams in unfamiliar halls, and lecturers spend the day answering one call: *"Sir, where are you?"*

UniFind has to work for a 16-year-old fresher and a 55-year-old lecturer, outdoors in bright sun, on a low-end Android phone with patchy data.

## What I did

I built UniFind alone, end to end:

| Stage | What I did |
| --- | --- |
| Product | Wrote the product brief, rewriting it four times as the scope got sharper |
| UX | Information architecture and core flows: Today, Explore, Schedule, Ask |
| Brand | Logo, colour system, Figtree typography, voice and a custom icon set |
| UI | Design system and high-fidelity screens in dark and light themes |
| Front-end | Built the web app, now in beta |
| Launch | A 60-second explainer film |

## Key decisions

1. **Building level, not room level.** Phone GPS on campus is accurate to about 10–30 m. That is right for buildings and wrong for rooms, so routes end at the building, and rooms and offices appear as text on the building's card.
2. **Staff publish once.** Verified lecturers set their office, a one-tap status and their hours. Students search a name and get directions. No phone number is shown unless the lecturer chooses.
3. **Exam venues are the signature moment.** A student types "CSC 401 exam" and gets the venue, a countdown and a route. If the venue moves, everyone who saved it gets an urgent notice.
4. **Calm first use.** No tour, no pop-ups and no forced sign-up. Location is asked for only on Directions, and sign-in only when you save something.
5. **Built for the phones people have.** It's a browser app that opens from a QR code or WhatsApp link. Search works before the map loads, glass effects fall back to solid on weak phones, animations can be switched off, and the core works offline.

## Screens

| Explore | Search | Place | Route |
| --- | --- | --- | --- |
| ![Explore](https://kudosetim.vercel.app/work/unifind/explore-dark.webp) | ![Search](https://kudosetim.vercel.app/work/unifind/search-dark.webp) | ![Place](https://kudosetim.vercel.app/work/unifind/place-dark.webp) | ![Route](https://kudosetim.vercel.app/work/unifind/route-dark.webp) |

Light-theme versions and the 60-second explainer film are in the [case study](https://kudosetim.vercel.app/work/unifind).

## Brand

- **Mark:** a location pin cut into a rounded tile, set beside the name in Figtree 800
- **Colour:** green-led, with one bright accent that always means "go"

| Lime | Forest | Charcoal | Go | You | Background |
| --- | --- | --- | --- | --- | --- |
| `#B4F06A` | `#0F241A` | `#0B100E` | `#136F34` | `#1663C7` | `#F3F5F2` |

## How it's built

| Layer | What it uses |
| --- | --- |
| App | React 19 and Vite 7, plain CSS driven by a token-based design system |
| Map | MapLibre GL with a custom map style; the road and path network comes from OpenStreetMap |
| Routing | My own shortest-path routing (Dijkstra's method) that runs **on the phone**, for walking and driving, including one-way roads and car-park drop-offs |
| Data | Supabase (Postgres) with row-level security, plus a map editor where verified staff suggest changes and admins review them |
| Offline | Installable Progressive Web App (vite-plugin-pwa and Workbox): the app shell and campus map are cached, so it opens and searches with no data |
| Alerts | Web push for exam and event changes, plus calendar alarms that still ring with mobile data off |
| Sharing | A build step that pre-renders a page for every campus place, so a link shared on WhatsApp shows a proper preview and search engines can index it |
| Hosting | Cloudflare Pages |

## Selected code excerpts

These are short files from the private repository, picked to show how I think and build. They contain no keys.

| File | What it shows |
| --- | --- |
| [`excerpts/on-device-routing.js`](excerpts/on-device-routing.js) | Shortest walking and driving routes, computed on the phone with Dijkstra's method and a hand-written priority queue. It respects one-way roads and finds the best place to park, then walk. |
| [`excerpts/forgiving-search.js`](excerpts/forgiving-search.js) | Search that copes with how students really type: "nedu up", "NEDU-UP" and "Nedu  Up" all find the New Education Block, nicknames included, ranked by how well they match. |
| [`excerpts/useLocation.js`](excerpts/useLocation.js) | A React hook that asks for location only when someone taps Directions, and handles denied, indoor or no-GPS cases calmly. |
| [`excerpts/design-tokens.css`](excerpts/design-tokens.css) | Part of the design system: every colour token states what it is for and the contrast it meets (for example "4.5:1+ on bg"). |
| [`excerpts/place-pages.vite-plugin.js`](excerpts/place-pages.vite-plugin.js) | A Vite build plugin that writes a share page for every place, with Open Graph tags and schema.org data. |

## What's next

- A map editor on satellite view
- Exams, events and staff presence
- More campuses and universities

---

Designed and built by **Kudos Etim**, product designer and design engineer.
[Portfolio](https://kudosetim.vercel.app) · [LinkedIn](https://www.linkedin.com/in/kudosetim) · kudosetim1@gmail.com

© 2026 Kudos Etim. All rights reserved. This showcase is shared for portfolio review. The UniFind name, brand and code are not licensed for reuse.
