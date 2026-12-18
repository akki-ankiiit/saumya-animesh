# Architecture report

Phase 1 output. It is based on local reports, the 128 screenshots and frames extracted from the two recorded `.webm` files. Nothing was re-scraped.

## 1. What the reference actually does

The reference is a Canva-published site. Its four "pages" are anchors (`#page-…`) inside one nested scroll container, not real routes. Its URL never changes, which is why `motion-analysis.json` shows the same URL in all 40 interaction frames.

`reference/motion/opening-*.png` is **not usable evidence**. All 40 frames show the closed envelope; the click never fired and only the handwriting line animates. The real sequence comes from `reference/opened-invitation/*.webm` (390×844, 35 s, sampled at 4 fps).

| # | Observed behaviour | Classification |
|---|---|---|
| 1 | Closed envelope with embossed paper, seal monogram and "Click to open". The script line "to celebrate our love" draws in during the first second. | Real animation (entrance) |
| 2 | Click: the whole scene washes to burgundy in about 0.5 s, and the seal shrinks and floats alone on the colour field. | Page transition (colour wash) |
| 3 | A cream envelope with the seal fades up from the burgundy. | Real animation |
| 4 | The flap opens and the lace-edged "Save the Date" card with a photo rises out of the envelope (about 1.2 s, eased, no bounce). Then it holds. | Real animation (the hero sequence) |
| 5 | Nav active state switches to "Our Story" while the scene is still on screen. The user then scrolls and the card scrolls up and away. | Instant state change, then ordinary scroll |
| 6 | Story sections reveal on scroll with opacity and a slight Y translation. The countdown reads `DD:HH:MM:SS`, with the target date shown under it. | Real animation (scroll reveal) |
| 7 | Nav links (Home, Our Story, Details, RSVP) jump to anchors. | Instantaneous navigation, with no page transition |

Other motion measured: a single CSS `spin` (12 s, linear, infinite, currently paused) and many `opacity 0.1s ease-out` transitions.

**Conclusion.** The opening sequence is the only choreographed animation. Everything else is scroll reveals or instant jumps. The reference has no real routing. We will add proper routes with a short crossfade, which is an improvement and not a copy.

## 2. Design direction (original)

The reference palette is cream paper and burgundy `rgb(112,28,28)`, with Lora, Roxborough CF and Abramo Script. The generic cream, wine and gold palette is not proprietary, but we will not reuse its artwork, seal, lace card, photographs, layout or copy.

Our identity: **"letterpress botanical"**.
- Ivory paper, deep wine accent, antique-gold hairlines.
- A drawn SVG olive or wheat botanical sprig. Not roses, not lace.
- A rectangular double-ruled card instead of a lace die-cut.
- A circular wax seal with a custom ligature monogram, built in SVG with a feTurbulence emboss.
- Typography: Cormorant Garamond (OFL) for headings and body, and Pinyon Script (OFL) for script accents. Both are self-hosted via `@fontsource`.

## 3. Stack and dependency reuse

From `~/Documents/orchestrated-clone/node_modules`, I can reuse React 19, React DOM, Vite 8, TypeScript and `@vitejs/plugin-react` by version. `.venv` is a symlink to that project's Python environment, and PIL and ffmpeg are available. It also contains GSAP and Lenis, which we will not use.

To install fresh: `react-router`, `motion`, `@playwright/test`, `@fontsource/cormorant-garamond`, `@fontsource/pinyon-script`. Playwright needs a browser download.

## 4. Structure

```
src/
  data/wedding.ts        single source of truth (Phase 10)
  lib/                   countdown.ts (Intl + timezone), rsvp-adapter.ts, useReducedMotion.ts
  styles/                tokens.css, base.css, paper.css
  components/            Envelope/, WaxSeal, Monogram, Nav, Reveal, Countdown, Timeline, Botanical
  routes/                Home, OurStory, Details, Rsvp
  App.tsx, main.tsx
public/assets/           WebP images, original SVGs
qa/  tests/              Playwright specs and screenshots
```

### Component contracts
- `<Envelope onOpened />`: a state machine `idle → hover → releasing → flap → card → done`.
  - The seal is a real `<button>`, so Enter and Space work.
  - The session flag `envelope-opened` in `sessionStorage` skips the replay on internal navigation.
  - Reduced motion jumps straight to `done` with a 150 ms fade.
- `<Nav />`: persistent, hidden until opened, uses `NavLink` for active state, and has a bottom-bar layout on mobile.
- `<Reveal>`: IntersectionObserver plus CSS transition, with no Motion needed.
- `<PageTransition>`: Motion `AnimatePresence mode="wait"`, 250 ms opacity and 8 px Y. Navigation never depends on the animation completing, and reduced motion removes it.
- `countdown.ts`: converts the configured wall-clock date plus an IANA timezone to a UTC instant, and is unit-tested.
- `rsvp-adapter.ts`: `submit(payload)` returns `{status: 'delivered' | 'dev-only'}`. With no endpoint set it logs locally and the UI says "Development mode: not delivered".

## 5. Motion spec for the envelope

Total time is about 2.8 s, and it can be skipped.
1. Hover or touch: seal scale 1.03, a subtle highlight shift (150 ms).
2. Activate: the seal cracks, lifts 6 px and fades (350 ms).
3. The flap rotates with `rotateX` from 0 to -180° and a z-index swap at 90°, with `cubic-bezier(.3,.7,.2,1)` over 900 ms.
4. The card translates up 70% out of the envelope (800 ms, with the 3D flap behind it).
5. The envelope drops away and the card scales to the page hero (600 ms), then nav fades in.

Only transform and opacity are animated.

## 6. Asset plan

See `reports/asset-rights.json`. **No captured asset ships.** The reference has 55 unique media files: 17 `.woff`, 20 `.woff2`, 12 `.png` and 6 `.jpg`. They are Canva-hosted artwork, couple photos, seal and envelope art, and commercial fonts, and none has a verified licence. Production uses original SVG artwork. Photographs need to be placed by the couple, and until then I will use generated neutral placeholder images, clearly marked.

## 7. Risks
- **Payment and key:** a cap on spend is not enforceable from here (see the budget note in the final report).
- **Browser download:** Playwright needs one, and I will check the network before relying on it.
- **Git:** the repository has no commits and `reference/` is 119 MB. I propose to commit it only with `.gitignore` excluding `.venv`, `node_modules`, `dist`, `__pycache__` and `reference/assets` and `reference/screenshots` binaries, pending your decision.
- **Placeholders:** wedding details are placeholders only. The reference's date, 27.11.2027, and the names it uses will not be copied.

---

## 8. As built (implementation addendum)

**Navigation decision.** The earlier "direct URL" observation and the anchor finding are both true: the Canva site publishes `/our-story`, `/details`, `/rsvp` paths, but they all serve one document that scrolls to a section. The build mirrors this with no router: one page, four sections (`#home`, `#our-story`, `#details`, `#rsvp`), and paths `/`, `/our-story`, `/details`, `/rsvp` that map to them. Nav clicks `pushState` and scroll; a scroll spy keeps the active link and URL (`replaceState`) in step; `popstate` handles back/forward; `scrollRestoration` is manual. The server must fall back to `index.html` for those paths (Vite dev/preview do). React Router was not needed. The page scrolls the document, not a nested container, which keeps mobile address-bar and restoration behaviour native.

**Envelope.** `Envelope.tsx` drives a Motion timeline (`animate`) over independent layers: back liner, card, pocket (3 clipped paper triangles), flap (two-faced, `rotateX` about its top hinge with `perspective`, z-order swapped once past vertical), wax seal (raster, live monogram text), closed paper sheet and a drop shadow under the flap. A seal handoff (floating seal to flap seal) uses measured rects. About 3.3 s total; reduced motion jumps to the final state. `sessionStorage` suppresses replay; deep links skip the envelope.

**Defects found and fixed during QA**: clip-path reveals never triggered (IntersectionObserver treats a fully clipped element as hidden; now a clipped child inside an observed host); mirrored flap lining (back face needs its own inverted clip-path); card text hidden under the pocket; hidden cue link took keyboard focus; stage taller than viewport at 1440x900 and 1280x800; stray nav underline dot; non-seamless paper tile.

**Layout of files**: `src/data/wedding.ts` (all content), `src/lib` (dates, rsvp adapter, nav, hooks), `src/components`, `src/sections`, `src/styles` (tokens, base, nav, envelope, sections, rsvp), `scripts/make_assets.py` (asset generator), `scripts/verify_build.py`, `tests/` (Playwright), `qa/` (screenshot helpers).

## 9. Visual refinement addendum

- **Layers.** The envelope is six independently animatable raster layers (interior, card, front panels, flap exterior, flap lining, wax seal) plus a ground shadow, in `public/assets/stationery/`. Landscape (1.42:1), phone-landscape (`-sm`) and phone-portrait (`-p`, 1.2:1) variants are selected by CSS custom properties in `envelope.css`.
- **Flap.** A single element with `transform: perspective() rotateX()`; the exterior and lining are separate faces toggled at 90 degrees and the element's z-order drops behind the card at the same moment. This replaced `preserve-3d` + `backface-visibility` + `clip-path` (flagged as risky in Safari).
- **Timeline.** One table (`T`, `D` in `Envelope.tsx`) of start times and durations; every Motion animation is started together with its own delay, so the sequence is read and tuned in one place.
- **Seal.** `scripts/render_seal.py` (Blender Cycles) renders a blank wax seal with a real contact shadow; the monogram is live SVG text lit by a shared filter (`SealDefs`), so initials stay configurable.
- **Assets.** `scripts/make_assets.py` runs the stationery and photo generators and writes `reports/production-assets.json`; `scripts/verify_build.py` checks the build against it.
