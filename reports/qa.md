# QA report

> Superseded in part by `reports/visual-qa.md` (visual refinement pass). Current result: **96 / 96 Playwright tests pass** on the production build (66 Chromium, 30 WebKit). The notes below describe the original functional pass.

Run against the **production build** served by `vite preview` (Chromium headless via Playwright 1.66). Final run: **66 / 66 tests passed** (about 1 minute, 4 workers). `tsc --noEmit` and `vite build` pass. `scripts/verify_build.py`: OK (14 production assets verified, no Canva or reference strings, no real couple names, local fonts present).

Build size: JS 328 KB (109 KB gzipped), CSS 32 KB, WebP images 1.9 MB (14 files), fonts 284 KB on disk (woff2 about 130 KB downloaded).

## What was tested

| Area | Checks |
|---|---|
| Envelope (9) | starts closed, scroll-locked, nav hidden and content `inert`; every phase reached (opening, seal swap, flap behind card, open); focus lands on the names heading; repeated clicks/taps cannot restart or break it; Enter and Space on the seal; not replayed after reload or internal navigation; reduced motion opens in under 1.5 s; touch tap on 390 px; opened-state screenshot |
| Navigation (9) | direct access to `/our-story`, `/details`, `/rsvp` (envelope skipped, correct section and active link); `/` shows the envelope; nav click updates URL, active state and scroll; back/forward; scroll-spy updates link and URL; keyboard Enter on a link; works with reduced motion; 320 px nav targets >= 44 px and inside the viewport, tap works |
| Countdown (4) | exact values from the configured date and timezone, ticking, DST-correct offset, finished state |
| RSVP (7) | validation summary (`role=alert`), `aria-invalid`/`aria-describedby`, focus on first invalid field; conditional plus-one and dietary fields; guest name required; 500-character limit; development mode never claims delivery, sends no network request, logs locally; FAQ expand/collapse; 320 px inputs at least 16 px and targets at least 44 px |
| Quality (6) | zero console errors or warnings, failed requests or external hosts across the whole journey and all routes; all images load (including lazy ones) and have alt; CSS textures resolve; both fonts loaded from local files; every link well formed, external ones `_blank` + `noopener`; content comes from `wedding.ts` |
| Responsive (6 viewports x 5 = 30) | 1920x1080, 1440x900, 1280x800, 768x1024, 390x844, 320x568: closed envelope fits its viewport with text, seal and hint not overlapping and no horizontal overflow; opened composition inside the viewport below the nav; each route has no element past the right edge and no horizontal scroll; screenshots saved |

Screenshots (`qa/screenshots/`, not committed): closed, opened, and top and full page of each route at each viewport. Opening frames: `qa/opening-1440.jpg`, `qa/opening-844x390.jpg`; mobile frames were reviewed during development (`node qa/frames.mjs 390 844`).

## Defects found and fixed during QA

1. Scroll-reveal clip animation never fired (clipped element reported as non-intersecting by IntersectionObserver), so three photos never loaded. Fixed by observing an unclipped host.
2. Open flap lining rendered upside down (clip-path flipped with the back face). Fixed.
3. Card text ran under the pocket flap. Text re-laid out, address line shortened (`venue.city`).
4. Invisible "Our story" cue took keyboard focus before the seal. Now `inert` while closed.
5. Closed/opened stage taller than the viewport at 1440x900, 1280x800 and 320x568; envelope sizing budget and short-phone rules corrected. A wide-desktop side-by-side layout makes the envelope large on big screens.
6. Paper and emboss textures had a visible tile seam; regenerated as seamless.
7. 1 px stray nav underline on inactive links.

## Honest assessment

- The opening reads as physical: the flap rotates about its hinge with perspective and passes behind the card, the card slides out of the pocket, shadows fall under the flap and on the card. The timing (about 3.3 s) was judged from frame sequences, not from a frame-rate profiler.
- The design is an independent "letterpress botanical" direction (ivory paper, wine, antique gold, olive-sprig emboss, Cormorant Garamond and Pinyon Script). It is not a copy of the reference, and no similarity score was computed.
- The placeholder "photographs" are generated soft landscapes; they establish composition and crop but are not photography. Real photos will change the feel, especially the arch crops (portrait photos suit them best).

## Known limitations

- Only Chromium was tested. Safari and Firefox were **not** run. The flap uses `preserve-3d`, `backface-visibility` and `clip-path` together; this is a known source of Safari bugs and should be checked on a real iPhone.
- Not tested on real phones; touch is simulated. Performance was not profiled on low-end devices (only transform and opacity animate; no filter animates).
- RSVP has no backend: development mode only (see README). Replies are not delivered.
- Placeholder content: names, date, venues, links (`example.com`, generic Maps queries) are all sample data.
- The envelope replays once per browser session (`sessionStorage`); a guest who closes the tab sees it again.
- Landscape phones (844x390) are supported with a side-by-side layout, but the envelope is small there.
- Hosting must provide an SPA fallback for `/our-story`, `/details`, `/rsvp`.

## Saumya & Animesh personalization (pre-invitation RSVP)
- Content from the supplied PDF applied across Home, Our Story (welcome + photos), Details, RSVP; layout/artwork unchanged.
  Scenes are regenerated with `python3 scripts/personalize_scenes.py` (originals kept in `scripts/scenes-orig/`).
- Photos: 01-07 under `public/assets/photographs/saumya-animesh/` (user-provided; `07-envelope-couple.webp` is the card photo).
- Map: `https://maps.app.goo.gl/gKgmH5heS2ksLBst8` (supplied by the couple) on the Details map buttons; the link was not resolved or verified here.
- Year, exact times, address, RSVP deadline and endpoint are unconfirmed: no countdown, no invented details, RSVP form states that replies are not delivered until an endpoint is configured.
- Results: `tsc` + `vite build` pass. Playwright (chromium + webkit): 77 pass; the "no console errors" test fails in both browsers on GSAP warnings (`[data-heart-fill] not found`) from the separate uncommitted `src/lib/sceneMotion.ts` / `Petals.tsx` work, not from this change. One webkit content test was flaky once and passed on rerun.
- Visual checks were done at 1440, 390 and 320 only; 1920, 1280 and 768 were not reviewed by eye.
