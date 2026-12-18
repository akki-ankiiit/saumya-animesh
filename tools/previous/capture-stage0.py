"""Stage 0: live intro timeline + interaction battery (desktop/laptop/tablet/mobile). Max 3 attempts.
Live = real draw calls in last frame AND frameNo advancing. Output: reference/stage0/<vp>.json + shots."""
import sys, time, json
from playwright.sync_api import sync_playwright
from _orch import VIEWPORTS, HOOK, URL, dump, ROOT

VP = sys.argv[1] if len(sys.argv) > 1 else "desktop"
SAMPLER = r"""() => {
  const U = __rec.uniforms, o = {};
  for (const k in U) for (const n in U[k]) if (/IntroProgress|IntroFade|IntroBrightness|ContentTransition|_CameraPosition/.test(n) && !(n in o)) o[n] = U[k][n].slice(0,3);
  const pre = document.querySelector('[class*=SitePreloader]');
  const cvs = document.querySelector('canvas');
  return { t: +performance.now().toFixed(0), pre: pre ? pre.innerText.replace(/\s+/g,' ').slice(0,30) : null, preOp: pre ? +getComputedStyle(pre).opacity : null,
    f: __rec.frameNo, draws: (__rec.last||[]).length, u: o, lvl: __rec.rms && __rec.rms(), cvsVis: cvs ? getComputedStyle(cvs).visibility : null };
}"""
WATCH = r"""(ms) => new Promise(res => {
  const rows = [], t0 = performance.now();
  const pick = () => [...document.querySelectorAll('body *')].filter(e => { const c = String(e.className); if (/^Hero_|Header_|Button_/.test(c)) return false;
      const cs = getComputedStyle(e); if (cs.position !== 'fixed' && !/Overlay|Modal|Showreel|ReelPlayer|Reel[A-Z]/.test(c)) return false;
      const r = e.getBoundingClientRect(); return r.width * r.height > 0.25 * innerWidth * innerHeight; }).slice(0, 3);
  const tick = () => {
    const t = +(performance.now() - t0).toFixed(0);
    rows.push({ t, el: pick().map(e => { const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      return { c: String(e.className).split(' ')[0].slice(0, 36), op: +(+cs.opacity).toFixed(3), tf: cs.transform === 'none' ? null : cs.transform.slice(0, 60), clip: cs.clipPath === 'none' ? null : cs.clipPath.slice(0, 50), vis: cs.visibility, r: [r.x, r.y, r.width, r.height].map(Math.round) }; }),
      y: Math.round(scrollY), lvl: __rec.rms && __rec.rms().rms });
    if (t < ms) requestAnimationFrame(tick); else res(rows);
  };
  tick();
})"""
STATE = r"""() => ({ url: location.pathname + location.search + location.hash, hist: history.length, y: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight,
  stopped: window.lenis && window.lenis.isStopped, htmlCls: document.documentElement.className, bodyOv: getComputedStyle(document.body).overflow,
  active: document.activeElement && (document.activeElement.className || document.activeElement.tagName).toString().slice(0, 50),
  playing: [...document.querySelectorAll('video')].filter(v => !v.paused).map(v => ({ s: (v.currentSrc || '').split('/').pop().slice(0, 28), m: v.muted, t: +v.currentTime.toFixed(1) })),
  lvl: __rec.rms && __rec.rms() })"""


LOCAL = "--local" in sys.argv
_MAP = {}
if LOCAL:
    for a in json.load(open(ROOT / "reference/asset-manifest.json")):
        f = a.get("file")
        if f and (ROOT / f).exists() and not f.endswith(".mp4"):
            _MAP[a["url"].split("?")[0]] = ROOT / f
    _CT = {".webp": "image/webp", ".svg": "image/svg+xml", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".jpg": "image/jpeg"}


def run_attempt(p, n):
    b = p.chromium.launch(channel="chrome", headless=False, ignore_default_args=["--mute-audio"])
    c = b.new_context(**VIEWPORTS[VP], permissions=["clipboard-read", "clipboard-write"]); c.add_init_script(HOOK)
    served = []
    if LOCAL:
        def handler(route):
            u = route.request.url.split("?")[0]; f = _MAP.get(u)
            if f:
                served.append(u.split("/")[-1][:30])
                route.fulfill(path=str(f), content_type=_CT.get(f.suffix, "application/octet-stream"), headers={"access-control-allow-origin": "*"})
            else:
                route.continue_()
        c.route("**/*", handler)
    pg = c.new_page()
    T0 = time.time(); warn = []
    pg.on("console", lambda m: warn.append(round(time.time() - T0, 1)) if "did not load" in m.text else None)
    pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_selector("[class*=soundLine]", state="visible", timeout=90000)
    pg.wait_for_timeout(1500)
    wall_gate = round(time.time() - T0, 1)
    rows = []
    try: pg.click("[class*=soundLine]", timeout=8000, force=True)
    except Exception:
        pg.tap("[class*=soundLine]", timeout=8000, force=True)
    tc = time.time()
    gone = None
    for _ in range(480):
        r = pg.evaluate(SAMPLER); r["wall"] = round(time.time() - tc, 2); rows.append(r)
        if r["pre"] is None and gone is None: gone = len(rows)
        if gone and len(rows) - gone > 50: break
        pg.wait_for_timeout(120)
    live = pg.evaluate("() => (__rec.last || []).length >= 10 && __rec.frameNo > 5")
    if live:
        n0 = pg.evaluate("() => __rec.frameNo"); pg.wait_for_timeout(600); live = pg.evaluate("() => __rec.frameNo") > n0 + 5
    return b, pg, {"attempt": n, "live": live, "warnAtSec": warn, "gateAtSec": wall_gate, "intro": rows, "goneRow": gone, "localMode": LOCAL, "servedLocal": len(served), "servedNames": served[:40]}


with sync_playwright() as p:
    out = {"vp": VP, "attempts": []}
    pg = b = None
    for n in range(1, 4):
        b, pg, a = run_attempt(p, n)
        out["attempts"].append({k: v for k, v in a.items() if k not in ("intro", "servedNames")})
        if a["live"]:
            out["intro"] = a["intro"]; break
        b.close(); b = None
    if not b:
        dump(ROOT / f"reference/stage0/{VP}.json", out); print("NOT LIVE after 3 attempts", VP); sys.exit(0)
    shots = ROOT / f"reference/stage0/shots/{VP}"; shots.mkdir(parents=True, exist_ok=True)
    out["steps"] = steps = []
    mobile = VP in ("mobile", "tablet")

    def step(name, fn=None, watch=0, wait=700, shot=True):
        err = None; w = None
        if watch and fn is None: w = pg.evaluate(WATCH, watch)
        try:
            if fn:
                if watch:
                    pg.evaluate("(ms) => { window.__w = null; window.__wp = (" + WATCH + ")(ms).then(r => window.__w = r); }", watch)
                fn()
                if watch:
                    pg.wait_for_function("() => window.__w", timeout=watch + 4000); w = pg.evaluate("() => window.__w")
        except Exception as e:
            err = str(e).split("\n")[0][:110]
        pg.wait_for_timeout(wait)
        s = pg.evaluate(STATE); s["step"] = name
        if err: s["error"] = err
        if w: s["watch"] = w
        steps.append(s)
        if shot: pg.screenshot(path=str(shots / f"{len(steps):02d}-{name}.jpg"), type="jpeg", quality=70)

    def goto(sel_or_y, offset=0):
        pg.evaluate("([s, o]) => { const e = typeof s === 'string' ? document.querySelector(s) : null; const L = window.lenis; if (e) { L ? L.scrollTo(e, { offset: o, immediate: true, force: true }) : e.scrollIntoView(); } else { L ? L.scrollTo(s, { immediate: true, force: true }) : scrollTo(0, s); } }", [sel_or_y, offset])
        pg.wait_for_timeout(2200)

    step("hero-live")
    step("reel-open", lambda: pg.click('[aria-label="Play reel"]', timeout=6000), watch=2500, wait=500)
    step("reel-playing", None, wait=2500)
    step("reel-escape", lambda: pg.keyboard.press("Escape"), watch=1800, wait=500)
    if steps[-1].get("playing") and any("reel" in v["s"] for v in steps[-1]["playing"]) and False: pass
    goto('[class*=CasesGallery_gallery]')
    tgt = pg.locator('button[aria-label^="View case"]').nth(1)
    goto('button[aria-label^="View case"]:nth-of-type(1)', -250) if False else pg.evaluate("() => { const b = document.querySelectorAll('button[aria-label^=\"View case\"]')[1]; const L = window.lenis; L ? L.scrollTo(b, { offset: -300, immediate: true, force: true }) : b.scrollIntoView({block:'center'}); }")
    pg.wait_for_timeout(2000)
    y_before = pg.evaluate("() => scrollY")
    step("case-open", lambda: tgt.click(timeout=6000), watch=2200, wait=600)
    step("case-close-escape", lambda: pg.keyboard.press("Escape"), watch=2000, wait=600)
    steps[-1]["scrollRestored"] = {"before": y_before, "after": steps[-1]["y"]}
    step("case-reopen", lambda: tgt.click(timeout=6000), wait=1500, shot=False)
    step("case-close-button", lambda: pg.click('[class*=CaseOverlay] button:has-text("Close"), [class*=CaseOverlay] [class*=close]', timeout=4000), watch=2000, wait=600)
    step("video-toggle", lambda: pg.locator('[data-video-toggle]').first.click(timeout=5000), wait=1200)
    nb = pg.evaluate("() => [document.querySelectorAll('[class*=CasesGallery_gallery] video').length, document.documentElement.scrollHeight]")
    step("more-button", lambda: pg.locator('[class*=moreButton]').first.click(timeout=5000), watch=1800, wait=800)
    steps[-1]["galleryVideosAndHeightBefore"] = nb
    steps[-1]["afterCountHeight"] = pg.evaluate("() => [document.querySelectorAll('[class*=CasesGallery_gallery] video').length, document.documentElement.scrollHeight, document.querySelector('[class*=moreButton]') ? document.querySelector('[class*=moreButton]').innerText : null]")
    goto(0)
    step("credits-open", lambda: pg.click('[class*=creditsButton]', timeout=5000), watch=2000, wait=700)
    step("credits-escape", lambda: pg.keyboard.press("Escape"), watch=1500, wait=600)
    goto(10 ** 6)
    step("footer", None, wait=300)
    def copy():
        pg.click('[class*=contactEmail]', timeout=5000)
    step("copy-email", copy, watch=1800, wait=300)
    steps[-1]["clipboard"] = pg.evaluate("() => navigator.clipboard.readText().catch(e => 'ERR ' + e.message)")
    steps[-1]["emailText"] = pg.evaluate("() => document.querySelector('[class*=contactEmail]')?.innerText.slice(0, 60)")
    steps[-1]["copyBtnText"] = pg.evaluate("() => document.querySelector('[class*=CopyEmailButton]')?.innerText.slice(0, 40)")
    dump(ROOT / f"reference/stage0/{VP}.json", out)
    b.close()
print("done", VP, [(a["attempt"], a["live"]) for a in out["attempts"]], "steps", len(out.get("steps", [])))
for s in out.get("steps", []):
    print(s["step"][:18], "ERR " + s["error"][:60] if s.get("error") else "", "stopped", s.get("stopped"), "y", s["y"], "url", s["url"], "lvl", (s.get("lvl") or {}).get("rms"))
