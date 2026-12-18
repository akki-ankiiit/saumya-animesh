# Visual QA report: refinement pass

Scope: the implementation at commit `50a7d2d` was functionally complete but visually below the required standard. This pass replaced the stationery, photography, typography and page compositions, rebuilt the opening choreography and re-verified every viewport. Evidence is under `qa/visual-comparison/`.

## 1. Audit of commit 50a7d2d (headed Chromium, six viewports, paired with the reference)

Sheets: `before-vs-ref-<viewport>.jpg` (reference on top, ours below), `before-after-<viewport>.jpg`.

| Area | Finding |
|---|---|
| Envelope artwork | Flat CSS triangles with a gradient; one loud, wallpaper-like leaf pattern; no thickness, folds or contact shadows. Read as a basic illustration. |
| Wax seal | A small vector disc that looked like a button; no wax thickness, border or lighting. 100 px on a phone vs roughly 40% of the width in the reference. |
| Paper | Visible tile seams, coarse emboss, no grain or fibre. |
| Photography | Procedurally generated sunsets. They carried none of the wedding story the reference tells with real photographs. |
| Typography | One mid-weight serif plus a heavy script everywhere; tracked small caps for every label; no display hierarchy. |
| Composition | Our Story and Details were text-led blocks on flat colour; no editorial image treatment; RSVP generic. |
| Mobile | The landscape envelope was small (about 250 px tall) leaving a large empty wine field; the reference fills the screen. |
| Opening choreography | Overlapping but independent effects; an upside-down flap lining was found earlier; no lining, no shadow movement, weak sense of depth. |
| Navigation | Acceptable. Kept. |

## 2. What changed

**Pass 1: stationery, photography, typography, composition**
- Stationery is now a set of lit raster layers rendered by `scripts/make_stationery.py`: seamless grain tile with fibres, embossed botanical overlay, envelope interior with printed lining and shadow, front panels with real bevels and a shadow cast by the bottom panel onto the sides, flap exterior and lining, deckled cotton card with debossed gold-foil rules, and a gold sprig divider. All are original; nothing derives from the reference.
- The wax seal is a **Blender Cycles render** (`scripts/render_seal.py`): irregular poured edge, rounded lip, beaded border, recessed plate, bubbles and tool marks, subsurface wax with a clear coat, a real contact shadow and transparent background. The monogram is live text lit by an SVG filter, so initials remain configurable.
- Temporary photography is 12 CC0 wedding photographs (people mostly from behind, veiled or in detail), cropped per slot and given one warm matte grade by `scripts/make_photos.py`. Provenance per file in `reports/photo-provenance.json`.
- Type system: Italiana (display), Cormorant Garamond (text), Corinthia (script), all self-hosted OFL. Specimen: `font-specimen.png`. Headings use the "caps with a script connecting word" device, in an original treatment.
- Compositions: framed photographs with offset gold keylines, an arch portrait with the names set large, a sticky overlapping photo collage, a full-bleed pull quote, a mosaic gallery, venue photographs with an overlapping paper plate, a closing section over a photograph, a wax-seal stamp on RSVP confirmation.

**Pass 2: choreography, mobile, per-page polish**
- One timing table drives the whole opening (`T` and `D` in `Envelope.tsx`): press, release, wash, floating seal, envelope arrives with a slight push-in, seal handoff, flap, card, settle. About 4.0 s total; the card is visible from about 2.5 s.
- The flap is an alpha-masked raster with a `perspective() rotateX()` transform; faces swap and the z-order changes once it passes vertical. No `preserve-3d`, no `backface-visibility`, no `clip-path` in the animated path. This removes the combination flagged as risky in Safari.
- Flap shading and the shadow beneath it change with the rotation; the ground shadow settles as the envelope arrives; the card casts its own shadow.
- A dedicated **portrait envelope (1.2 : 1)** for phones replaces the short landscape one; wide desktops use a side-by-side layout so the envelope can be large.
- RSVP controls, FAQ, timeline and confirmation restyled; option labels corrected after review at 320 px.

**Pass 3: capture, compare, fix**
- Recaptured all states at all six viewports in headed Chromium and fixed: card names wrapping at large sizes, option-label crowding at 320 px, a lone-word eyebrow wrap, an oversized portrait on small phones, emboss competing with body text, closed-state seal measurement in tests, and first-load weight (preload fetched the wrong seal size; emboss alpha was near-lossless: phone first load 2.5 MB to 1.7 MB).
- A capture once showed the opened page scrolled by 155 px. It did not reproduce in 12 further runs (scrollY was 0 each time), so it was treated as a harness flake; the capture script now checks and resets scroll.

## 3. Verification

- TypeScript: clean. Production build: passes. `scripts/verify_build.py`: OK (32 production assets, no reference leakage, local fonts).
- Playwright: **96 / 96 passing** on the production build: 66 in Chromium (envelope, navigation, countdown, RSVP, quality, responsive at six viewports) and 30 in Playwright's WebKit (envelope, navigation, countdown, RSVP).
- Opening frames: reference / before / after (Chromium) / after (WebKit): `opening-frames-ref-before-after.jpg`; also `opening-frames-1440.jpg`, `opening-frames-320.jpg`. Inspected for layer intersections and disappearing artwork: none found in the final sequence.
- Transfer weight, measured on the production build: phone first load 1.7 MB (everything for the opening is preloaded), 2.2 MB for the whole page scrolled; desktop 2.0 MB and 2.5 MB.
- Per-viewport sheets: `responsive-<viewport>.jpg` (closed, opened, Our Story x2, Details x2, RSVP x2) and pairings with the reference `final-vs-ref-<viewport>.jpg`.

## 4. Honest assessment

- The stationery now reads as physical, folded, embossed paper and a poured wax seal; at 1:1 on a phone the detail holds (grain, deckled card edge, foil, bevels). The opening is physically plausible: the flap lifts about its hinge, passes behind the card, the card rises out of the pocket and in front of the open flap.
- It is **not** a copy of the reference and no similarity score was computed. The reference's lace die-cut card and cream seal were deliberately not reproduced.
- The wax and paper are procedural renders. A professional stationery photographer's real macro shots of paper would still beat them at very large sizes.

## 5. Remaining limitations

1. **Safari/iPhone not tested.** WebKit coverage is Playwright's WebKit build on macOS. It renders the sequence identically and passes the interaction tests, but that is not Safari itself or a physical iPhone. The SVG lighting filter on the monogram and the transform-animated flap are the items to check on a real device first.
2. **Photographs are placeholders with real people.** CC0 clears copyright, not model rights. Replace all before publishing. One gallery image shows a face in profile.
3. **Opening length** is about 4 s (longer than the 2.8 s starting spec) because the physical sequence needs time; the card is visible from about 2.5 s. There is no skip control; reduced motion opens instantly.
4. **Closed sheet** on very wide or very tall screens is composed from CSS (tile textures plus a clip-path flap), not a single raster, so its flap is geometric and softer than the envelope's.
5. **Landscape phones** (e.g. 844x390) work but the envelope is small there.
6. **Weight**: 1.7 MB on a phone for the first screen is acceptable for the experience but not light; the largest items are the paper layers and card.
7. **Assets are rebuilt by scripts.** Re-rendering the seal needs Blender (`/Applications/Blender.app`); other assets need only Python with Pillow and numpy.
8. **Billing:** actual spend is not visible from this session, so none is reported.
