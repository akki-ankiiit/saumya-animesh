# saumya-animesh

Saumya & Animesh’s interactive wedding invitation for 23–24 January 2027 at Grand Lotus, Bilaspur. Built with React, Vite, TypeScript and GSAP, with a separate admin dashboard.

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

## RSVP delivery

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local` and in the hosting build environment. Vite bundles these public values; never use a secret or service-role key. `src/lib/rsvp.ts` inserts into `wedding_rsvps` without requesting rows back. Keep anonymous access insert-only. Missing configuration shows a submission error. Browser tests intercept inserts so they never create real RSVPs.

## Administrator dashboard

Apply `supabase/migrations/202612190001_admin_delete_rsvp.sql` once in the Supabase SQL Editor to enable administrator-only deletion. It requires the existing `public.is_wedding_admin()` function and administrator SELECT policy. Open a guest’s details and select **Delete response** to review and confirm removal.

Open `/admin/login` with the administrator's Supabase email and password. The browser keeps the session in tab storage and checks `is_wedding_admin()` before loading responses. Keep the table's administrator-only SELECT policy enabled. The dashboard refreshes on Postgres Changes when enabled for `wedding_rsvps`, and also every 30 seconds while visible. Totals include every database response. Export PDF saves all matching pages of guests or messages. Sign out after use.

## Hosting

Serve `dist/` over HTTPS with Brotli or gzip for HTML, JS, CSS and SVG. Use a fallback to `index.html` so `/our-story`, `/details`, `/rsvp`, `/admin/login` and `/admin` work as direct links. Cache content-hashed bundles long term; revalidate HTML and unversioned assets.

## Layout

`src/main.tsx` loads either the invitation (`src/App.tsx`, `src/components`, `src/styles/invitation.css`) or the dashboard (`src/admin`). Earlier design assets live outside the public build in `src/legacy/assets`.

Tests run in Chromium and Playwright's WebKit (`npm test`). WebKit is not Safari and not a physical iPhone.

`reference/` (the local research corpus) is not committed and is ignored by Git.

Commercial fonts are untracked (`src/assets/fonts-restricted/`); see `reports/asset-rights.json` for licensing details.
