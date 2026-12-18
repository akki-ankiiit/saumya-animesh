"""Scroll-sampled capture of the original site's camera/scene state.
Usage: capture-camera.py [desktop|laptop|tablet|mobile]
Static samples every ~0.02 progress (forward then reverse, after settling) + continuous
traces of a smooth scroll in each direction + the intro. Output: reference/camera/<vp>.json
"""
import sys, time
from playwright.sync_api import sync_playwright
from _orch import open_site, dump, ROOT

VP = sys.argv[1] if len(sys.argv) > 1 else "desktop"
STEP = float(sys.argv[2]) if len(sys.argv) > 2 else 0.02

SNAP = r"""() => {
  const R = __rec, U = {};
  for (const k in R.uniforms) { const p = R.progs[k]; U[(p ? p.vs.slice(0,6)+'/'+p.fs.slice(0,6) : k)] = R.uniforms[k]; }
  const sels = ['header','nav','main','[class*=Hero_]','[class*=AboutSection_aboutSection]','[class*=CollaborationsSection_collaborations]','[class*=CasesGallery_gallery]','[data-case-header]','[class*=CasesGallery_ground]','[class*=BottomSpacer_bottomSpacer]','[class*=ScrollIndicator_wave]','[class*=CasesGallery_canvas]'];
  const dom = {};
  for (const s of sels) { const e = document.querySelector(s); if (!e) continue; const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    dom[s] = { tf: cs.transform === 'none' ? null : cs.transform, op: +cs.opacity, vis: cs.visibility, top: Math.round(r.top), h: Math.round(r.height) }; }
  const mid = innerHeight / 2; let active = null;
  for (const e of document.querySelectorAll('main section, footer')) { const r = e.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) active = (e.className || e.tagName).toString().split(' ')[0]; }
  const max = document.documentElement.scrollHeight - innerHeight;
  return { y: scrollY, max, p: max ? +(scrollY / max).toFixed(4) : 0, vw: innerWidth, vh: innerHeight, dpr: devicePixelRatio,
    active, dom, uniforms: U, frameNo: R.frameNo, t: performance.now() };
}"""

TRACER = r"""(opts) => {
  const keys = /ViewProjection|CameraPosition|IntroProgress|IntroFade|IntroBrightness|ContentScroll|ContentTransition|OffsetY|LogoPosition|_World|LightPosition|MouseAttractor|FloorCarry|Rush|Time|Frame/;
  const out = []; window.__trace = out;
  const id = setInterval(() => {
    const row = { t: +performance.now().toFixed(0), y: +scrollY.toFixed(1), u: {} };
    for (const k in __rec.uniforms) { const p = __rec.progs[k]; const nm = p ? p.vs.slice(0,6) : k;
      for (const n in __rec.uniforms[k]) if (keys.test(n)) (row.u[nm] = row.u[nm] || {})[n] = __rec.uniforms[k][n]; }
    out.push(row);
  }, opts.every);
  window.__traceStop = () => clearInterval(id);
}"""


def settle(pg, y, wait=1800):
    pg.evaluate("(y) => window.lenis.scrollTo(y, { immediate: true, force: true })", y)
    last = None
    for _ in range(20):
        pg.wait_for_timeout(250)
        cur = pg.evaluate("() => scrollY")
        if cur == last:
            break
        last = cur
    pg.wait_for_timeout(wait)


def smooth(pg, y, dur):
    pg.evaluate("([y, d]) => window.lenis.scrollTo(y, { duration: d, force: true })", [y, dur])
    pg.wait_for_timeout(int(dur * 1000) + 1200)


with sync_playwright() as p:
    t0 = time.time()
    b = pg = None
    # intro trace needs the tracer armed before the click, so open manually here
    b, pg, info = open_site(p, VP)
    out = {"viewport": VP, "open": info, "note": "uniform values are last-set values per program (key = vs/fs hash prefix)"}
    max_y = pg.evaluate("() => document.documentElement.scrollHeight - innerHeight")
    out["maxScroll"] = max_y
    out["lenisKeys"] = pg.evaluate("() => Object.keys(window.lenis).filter(k => !k.startsWith('_')).slice(0, 25)")
    out["lenisOptions"] = pg.evaluate("() => { const o = window.lenis.options || {}; const r = {}; for (const k in o) if (typeof o[k] !== 'function' && typeof o[k] !== 'object') r[k] = o[k]; return r; }")
    n = int(round(1 / STEP))
    levels = [i / n for i in range(n + 1)]
    settle(pg, 0)
    out["static"] = {"forward": [], "reverse": []}
    shots = ROOT / "reference/camera/shots" / VP
    shots.mkdir(parents=True, exist_ok=True)
    for dirn, seq in (("forward", levels), ("reverse", levels[::-1])):
        for lv in seq:
            settle(pg, lv * max_y)
            s = pg.evaluate(SNAP)
            s["target"] = lv
            out["static"][dirn].append(s)
            if round(lv * 100) % 10 == 0 and dirn == "forward":
                pg.screenshot(path=str(shots / f"p{int(round(lv*100)):03d}.jpg"), type="jpeg", quality=70)
    # continuous traces (smooth scroll, 8s) in each direction
    out["trace"] = {}
    for dirn, a, bb in (("forward", 0, max_y), ("reverse", max_y, 0)):
        settle(pg, a)
        pg.evaluate(TRACER, {"every": 100})
        smooth(pg, bb, 8)
        pg.evaluate("() => window.__traceStop()")
        out["trace"][dirn] = pg.evaluate("() => window.__trace")
    out["elapsedSec"] = round(time.time() - t0)
    dump(ROOT / f"reference/camera/{VP}.json", out)
    b.close()
print("saved", VP, out["elapsedSec"], "s;", len(out["static"]["forward"]), "static samples/dir")
