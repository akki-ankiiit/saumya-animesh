# Visual fidelity report: reconstruction of the original

Ownership of the Canva template was confirmed by the user, so the original artwork is used. Method: `qa/ref-dump2.mjs` measured the original at six viewports (leaf-level text fragments, images, clips, svg paths, links). `scripts/build_scenes.py` turned that into `src/scenes/*.json`. `src/components/SceneView.tsx` renders it, scaled from the nearest measured width. `qa/compare.py` compares identical viewport and scroll offset screenshots.

## Results (grayscale SSIM, window 7; 'masked' excludes Canva's footer bar region and embedded iframes)

| Viewport | Page | SSIM | masked | worst shot | shots |
|---|---|---|---|---|---|
| 1280x800 | details | 0.948 | 0.952 | 0.922 | 8 |
| 1280x800 | home | 0.640 | 0.641 | 0.387 | 2 |
| 1280x800 | our-story | 0.927 | 0.931 | 0.842 | 11 |
| 1280x800 | rsvp | 0.876 | 0.906 | 0.607 | 6 |
| 1440x900 | details | 0.949 | 0.953 | 0.922 | 8 |
| 1440x900 | home | 0.588 | 0.588 | 0.397 | 2 |
| 1440x900 | our-story | 0.936 | 0.939 | 0.856 | 11 |
| 1440x900 | rsvp | 0.899 | 0.924 | 0.648 | 7 |
| 1920x1080 | details | 0.939 | 0.942 | 0.887 | 8 |
| 1920x1080 | home | 0.641 | 0.642 | 0.433 | 2 |
| 1920x1080 | our-story | 0.950 | 0.953 | 0.888 | 11 |
| 1920x1080 | rsvp | 0.890 | 0.912 | 0.675 | 6 |
| 320x568 | details | 0.856 | 0.859 | 0.598 | 6 |
| 320x568 | home | 0.569 | 0.571 | 0.321 | 2 |
| 320x568 | our-story | 0.801 | 0.810 | 0.537 | 8 |
| 320x568 | rsvp | 0.709 | 0.787 | 0.340 | 5 |
| 390x844 | details | 0.886 | 0.891 | 0.642 | 6 |
| 390x844 | home | 0.634 | 0.634 | 0.359 | 2 |
| 390x844 | our-story | 0.834 | 0.842 | 0.593 | 8 |
| 390x844 | rsvp | 0.728 | 0.811 | 0.434 | 5 |
| 768x1024 | details | 0.918 | 0.922 | 0.795 | 7 |
| 768x1024 | home | 0.653 | 0.653 | 0.393 | 2 |
| 768x1024 | our-story | 0.926 | 0.931 | 0.762 | 10 |
| 768x1024 | rsvp | 0.852 | 0.896 | 0.587 | 6 |

Overall mean SSIM **0.869** (masked 0.883). Excluding the scrolled Home shots, which only show Canva's footer bar: 0.890. **58 of 143 comparable shots reach the 0.95 target; the project as a whole does NOT reach 0.95 and should not be called pixel-equivalent.**

Per-shot side-by-side, reconstruction and difference heatmaps: `qa/visual-comparison/final/pairs/`. Raw numbers: `qa/visual-comparison/results.json`.

## What matches
- Every position, size and font size is measured from the original (text matched within about 0.1 px horizontally; vertical within 1 px). Fonts: Lora and Grandiflora One (OFL, bundled); Roxborough CF, Abramo Script and two others are used only when their files are present locally (see below).
- Original artwork (envelope, embossed pocket, wax seals, lace card, photographs), clip paths and rotated labels.
- Navigation: the original pushes real paths (`/`, `/our-story`, `/details`, `/rsvp`) and swaps page content in place (no reload, history works). The seal click navigates to `/our-story` and the home layers fade out in about 0.25 s as measured. The earlier "anchor vs URL" discrepancy: the hrefs are in-page anchors, but the runtime intercepts them and pushes the paths.
- Opening animation: not a video; image layers. Measured on the original: card and photo rise about 0.95 of the pocket height with an exponential ease-out (about 4 s), Our Story headline words fade over about 4 s, home handwriting appears letter by letter. Implemented the same way.

## Why the score is not 0.95 everywhere
1. **Canva footer bar** (35 px, fixed at the viewport bottom) is deliberately not reproduced: it is Canva's branding. It also shifts the final scroll position, so the last shot of every page is vertically offset by 35 px, which dominates the worst-shot numbers.
2. **Home, scrolled shots** compare only that footer bar region (the page scrolls 35 to 150 px). They are excluded from the headline figure.
3. **Handwriting weight**: the original's Abramo Script strokes are visibly thinner (about half the dark pixels) than my rendering of the same font at the same position. The cause was not found; it costs a few SSIM points on every home screen.
4. **Mobile Our Story and RSVP**: text wraps match, but the RSVP form and countdown are rebuilt as native components (the originals are third-party iframes), so their interiors differ by design (kept accessible, validated, development mode).
5. **Animation is not scored**: static states only. The opening was checked by sequence frames (`qa/visual-comparison/final/opening-frames.jpg`, Chromium and Playwright WebKit), not by SSIM.
6. Hover states, the exact tickcounter font rendering, and anything not visible at the sampled scroll offsets were not compared.

## Rights
See `reports/original-assets-mapping.json` and `reports/asset-rights.json`. Images: owner-confirmed. **Fonts: only Lora and Grandiflora One are free to host.** Roxborough CF, Abramo Script and the two other commercial fonts belong to third parties; the template owner is not automatically licensed to self-host them. Their files are kept in `src/assets/fonts-restricted/` (git-ignored). A local build bundles them for fidelity and the verifier prints a warning: **do not deploy that build without web licences**; without the files the site falls back to Italiana, Corinthia and Cormorant Garamond.

## Not done / limitations
- Not run in real Safari or on a phone (Playwright WebKit only).
- The original photographs are template placeholders showing identifiable people; confirm stock/model licensing before using them publicly.
- Content text comes from the original template for comparison (Sophy and Lucas, 27.11.2027). Nothing of Saumya and Animesh was added; the six couple photographs are not in the repo and the old configuration file (`src/data/wedding.ts`) still drives the countdown date and RSVP settings.
- Scene text is baked into `src/scenes/*.json` (measured layout), so changing copy means editing those files or regenerating them, not `wedding.ts`. Making the scenes data-driven from `wedding.ts` is the next step before personalisation.
- Mobile pages are scaled from the nearest measured width (320, 390, 768, 1280, 1440, 1920), so widths between samples scale rather than reflow.
- The previous independent design is recoverable at commit `a6774b4` (moved under `src/legacy/`, tests under `qa/legacy-tests/`).
- Billing is not visible from this session; no spend figure is reported.
