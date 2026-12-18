"""Intro timeline (loader progress, intro uniforms) + Web Audio behaviour + output level. Desktop."""
import time
from playwright.sync_api import sync_playwright
from _orch import VIEWPORTS, HOOK, URL, dump, ROOT

PROBE = """() => { const U = __rec.uniforms, o = {};
  for (const k in U) for (const n in U[k]) if (/IntroProgress|IntroFade|IntroBrightness|ContentTransition/.test(n)) o[n] = U[k][n][0];
  const pre = document.querySelector('[class*=SitePreloader]');
  return { t: +performance.now().toFixed(0), pre: pre ? pre.innerText.replace(/\\s+/g,' ').slice(0,40) : null, preOp: pre ? +getComputedStyle(pre).opacity : null, u: o, lvl: __rec.rms && __rec.rms(), nA: __rec.audio.length }; }"""

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=False, ignore_default_args=["--mute-audio"])
    c = b.new_context(**VIEWPORTS["desktop"]); c.add_init_script(HOOK)
    pg = c.new_page()
    warn = []; pg.on("console", lambda m: warn.append(round(time.time() - T0, 1)) if "did not load" in m.text else None)
    T0 = time.time()
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_selector("[class*=soundLine]", state="visible", timeout=60000)
    pg.wait_for_timeout(2000)
    rows = []
    t_click = pg.evaluate("() => performance.now()")
    pg.click("[class*=soundLine]")
    gone_at = None
    for _ in range(400):  # up to 100 s
        r = pg.evaluate(PROBE); rows.append(r)
        if r["pre"] is None and gone_at is None: gone_at = len(rows)
        if gone_at and len(rows) - gone_at > 40: break
        pg.wait_for_timeout(250)
    out = {"tClick": t_click, "intro": rows, "warnAtSec": warn, "preloaderGoneRow": gone_at}
    # scroll modulation: log audio events + level during a smooth scroll
    mark = pg.evaluate("() => __rec.audio.length")
    mx = pg.evaluate("() => document.documentElement.scrollHeight - innerHeight")
    lv = []
    pg.evaluate("(y) => window.lenis.scrollTo(y, { duration: 6, force: true })", mx)
    for _ in range(35):
        lv.append([pg.evaluate("() => scrollY"), pg.evaluate("() => __rec.rms && __rec.rms()")]); pg.wait_for_timeout(200)
    out["scrollLevels"] = lv
    out["audioIntro"] = pg.evaluate("(m) => __rec.audio.slice(0, 400)", 0)
    out["audioScrollStart"] = mark
    out["ctxStates"] = pg.evaluate("() => [...(__rec.actx||[])].map(c => ({state: c.state, sr: c.sampleRate, t: +c.currentTime.toFixed(2)}))")
    out["levelAfter"] = [pg.evaluate("() => __rec.rms && __rec.rms()") for _ in range(5) if not pg.wait_for_timeout(300)]
    out["mediaElements"] = pg.evaluate("() => [...document.querySelectorAll('audio,video')].map(e => ({tag: e.tagName, src: (e.currentSrc||'').split('/').pop(), muted: e.muted, loop: e.loop, paused: e.paused, vol: e.volume}))")
    dump(ROOT / "reference/audio/intro-audio.json", out)
    b.close()
print("intro rows", len(rows), "audio events", len(out["audioIntro"]))
