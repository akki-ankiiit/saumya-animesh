# Wedding invitation

An interactive digital wedding invitation: a textured envelope with a wax seal that opens to reveal the invitation, followed by Our Story, Details and RSVP sections. React, Vite, TypeScript, CSS custom properties and Motion for the envelope timeline. No router, no UI framework.

All content is **temporary sample data** (Avery and Jordan, Fairholme Gardens, 9 October 2027). Nothing here is the real couple's information yet.

## Run

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # type-check + production build into dist/
npm run preview      # http://127.0.0.1:4173
npm run verify       # Python checks on dist/ (needs .venv with Pillow)
npm test             # Playwright: builds, serves a preview, runs 96 tests (66 Chromium + 30 WebKit)
npm run assets       # rebuild stationery layers, wax seal (add -- --seal to re-render in Blender) and photos
```

## Personalise

Edit **`src/data/wedding.ts`**. It holds the names and initials (the wax-seal monogram is live text), date and IANA timezone (the countdown and all date text derive from it), RSVP deadline, venues and map links, timeline, dress code, registry, accommodation, FAQ, story, copy for every section and photograph paths. Set `placeholder: false` to remove the footer note about sample details.

Photographs: the current ones are temporary CC0 placeholders (credits in `reports/photo-provenance.json`). Replace the files in `public/assets/photos/` (same names, or change the paths and `width`/`height` in `wedding.ts`). WebP, 1200 to 1800 px wide is plenty. The wax-seal monogram is live text taken from the initials in `wedding.ts`; no artwork needs re-rendering when names change.

Fonts: Italiana (display), Cormorant Garamond (text) and Corinthia (script), self-hosted via `@fontsource`.

Colours, type scale, spacing and motion timings are tokens in `src/styles/tokens.css`.

## RSVP delivery

`src/lib/rsvp.ts` is the only place that sends data. With no endpoint it runs in **development mode**: the reply is kept in `localStorage` (`wedding:rsvp-dev-log`), and the UI states clearly that it was **not delivered**. To collect real replies, set `VITE_RSVP_ENDPOINT` (see `.env.example`) to a URL that accepts a JSON POST (a Google Apps Script web app, a Supabase edge function, Formspree-style service, etc.), or change `deliver` in `rsvp.ts`.

## Hosting

Serve `dist/` as static files with a fallback to `index.html` so that `/our-story`, `/details` and `/rsvp` work as direct links.

## Layout

`src/components` (Envelope, WaxSeal, Nav, Countdown, ...), `src/sections` (OurStory, Details, Rsvp), `src/lib`, `src/styles`, `public/assets/stationery` (lit paper layers and the wax seal), `scripts` (asset generators `make_stationery.py`, `render_seal.py` (Blender), `make_photos.py`; `verify_build.py`; plus the earlier scraping tools), `reports` (research, architecture, asset rights, QA, visual QA), `tests`, `qa` (capture and contact-sheet tools; `qa/visual-comparison` has the before/after evidence).

Tests run in Chromium and Playwright's WebKit (`npm test`). WebKit is not Safari and not a physical iPhone.

`reference/` (the local research corpus) is not committed and is ignored by Git.

## Original-template reconstruction (current)

The site now reproduces the owner's Canva template from measured data: `qa/ref-dump2.mjs` (capture), `scripts/build_scenes.py` (-> `src/scenes`), `src/components/SceneView.tsx` (renderer). Fidelity numbers and limitations: `reports/visual-fidelity.md`. The earlier independent design is in `src/legacy/` and git commit `a6774b4`. Commercial fonts are untracked (`src/assets/fonts-restricted/`); do not deploy a local build that bundles them without licences.
