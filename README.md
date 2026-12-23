# saumya-animesh

Saumya & Animesh’s interactive wedding invitation for 23–24 January 2027 at Grand Lotus, Bilaspur. Built with React, Vite, TypeScript and GSAP.

## Run

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # type-check + production build into dist/
npm run preview      # http://127.0.0.1:4173
npm run verify       # check the production assets and size budgets
npm test             # Playwright: build and test the production preview
```

## Personalise

`src/data/saumya-animesh.json` and `src/data/wedding.ts` supply the invitation details. Keep the event calendar (`public/assets/wedding.ics`), page metadata and countdown label in sync with date changes. The countdown uses Asia/Kolkata time.

The original-resolution gallery portraits load as the gallery approaches the viewport. Only guest-facing assets belong in `public/`. The Lora fonts use WOFF2. The optional local Abramo script falls back to Corinthia.

## Hosting

Serve `dist/` over HTTPS with Brotli or gzip for HTML, JS, CSS and SVG. Use a fallback to `index.html` so `/our-story`, and `/details` work as direct links. Cache content-hashed bundles long term; revalidate HTML and unversioned assets.

## Layout

`src/main.tsx` loads the invitation (`src/App.tsx`, `src/components`, `src/styles/invitation.css`). Earlier design assets live outside the public build in `src/legacy/assets`.

Tests run in Chromium and Playwright's WebKit (`npm test`). WebKit is not Safari and not a physical iPhone.

`reference/` (the local research corpus) is not committed and is ignored by Git.

Commercial fonts are untracked (`src/assets/fonts-restricted/`); see `reports/asset-rights.json` for licensing details.
