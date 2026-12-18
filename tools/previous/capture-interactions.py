"""Reel, case overlays, credits: DOM/history/scroll-lock/video/audio state at each step. Usage: [desktop|mobile]"""
import sys
from playwright.sync_api import sync_playwright
from _orch import open_site, dump, ROOT

VP = sys.argv[1] if len(sys.argv) > 1 else "desktop"
STATE = r"""() => {
  const dlg = document.querySelector('[role=dialog],dialog[open],[aria-modal=true]');
  const r = dlg && dlg.getBoundingClientRect();
  const vids = [...document.querySelectorAll('video')].map(v => ({s: (v.currentSrc||v.src||'').split('/').pop().slice(0,32), paused: v.paused, muted: v.muted, t: +v.currentTime.toFixed(1), vis: v.getBoundingClientRect().height > 0})).filter(v => !v.paused);
  const ev = __rec.audio.filter(e => !/connect|filter/.test(e.ev));
  return { url: location.pathname + location.hash + location.search, hist: history.length, histState: history.state && Object.keys(history.state).slice(0,4),
    htmlCls: document.documentElement.className, bodyOv: getComputedStyle(document.body).overflow, htmlOv: getComputedStyle(document.documentElement).overflow,
    scrollY: Math.round(scrollY), lenisStopped: window.lenis && window.lenis.isStopped,
    dialog: dlg ? { tag: dlg.tagName, cls: String(dlg.className).slice(0,60), label: dlg.getAttribute('aria-label'), rect: [r.x,r.y,r.width,r.height].map(Math.round), text: dlg.innerText.replace(/\s+/g,' ').slice(0,160) } : null,
    playing: vids, lvl: __rec.rms && __rec.rms(), audioEv: ev.length, lastAudio: ev.slice(-2) };
}"""
steps = []

with sync_playwright() as p:
    b, pg, info = open_site(p, VP)
    print("open", info, "lenis", pg.evaluate("() => !!window.lenis"))
    shots = ROOT / "reference/interactions" / VP; shots.mkdir(parents=True, exist_ok=True)

    def step(name, action=None, wait=900, shot=True):
        err = None
        if action:
            try: action()
            except Exception as e: err = str(e).split("\n")[0][:100]
        pg.wait_for_timeout(wait)
        s = pg.evaluate(STATE); s["step"] = name
        if err: s["error"] = err
        steps.append(s)
        if shot: pg.screenshot(path=str(shots / f"{len(steps):02d}-{name}.jpg"), type="jpeg", quality=70)

    step("hero")
    step("reel-click", lambda: pg.click('[aria-label="Play reel"]', timeout=4000), 1800)
    step("reel+2s", None, 2000)
    step("reel-escape", lambda: pg.keyboard.press("Escape"), 1500)
    step("reel-after", None, 500, False)
    if steps[-1]["dialog"] or "reel" in str(steps[-1]["playing"]):
        step("reel-close-btn", lambda: pg.click('[class*=close],[aria-label*=lose]', timeout=3000), 1500)
    # cases
    pg.evaluate("() => { const e = document.querySelector('[class*=CasesGallery_gallery]'); (window.lenis ? window.lenis.scrollTo(e, { immediate: true, force: true }) : e.scrollIntoView()); }")
    pg.wait_for_timeout(2500)
    n = pg.locator('button[aria-label^="View case"]').count()
    steps.append({"step": "case-count", "n": n, "labels": pg.evaluate("() => [...document.querySelectorAll('button[aria-label^=\"View case\"]')].map(b => b.getAttribute('aria-label'))")})
    tgt = pg.locator('button[aria-label^="View case"]').nth(1)
    pg.evaluate("(i) => { const b = document.querySelectorAll('button[aria-label^=\"View case\"]')[i]; (window.lenis ? window.lenis.scrollTo(b, { offset: -300, immediate: true, force: true }) : (b.scrollIntoView({block:'center'}))); }", 1)
    pg.wait_for_timeout(2000)
    step("case-before")
    step("case-hover", lambda: tgt.hover(timeout=4000), 1200)
    step("case-open", lambda: tgt.click(timeout=4000), 400)
    step("case-open+1.5s", None, 1500)
    step("case-scroll-inside", lambda: pg.mouse.wheel(0, 600), 1500)
    step("case-escape", lambda: pg.keyboard.press("Escape"), 1500)
    step("case-reopen", lambda: tgt.click(timeout=4000), 1800, False)
    step("case-browser-back", lambda: pg.go_back(), 1500)
    step("case-after-back", None, 500, False)
    # video toggle
    step("video-toggle", lambda: pg.locator('[data-video-toggle]').first.click(timeout=4000), 1500)
    step("more-button", lambda: pg.locator('[class*=moreButton]').first.click(timeout=4000), 1800)
    # credits
    pg.evaluate("() => (window.lenis ? window.lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0,0))"); pg.wait_for_timeout(2000)
    step("credits-open", lambda: pg.click('[class*=creditsButton]', timeout=4000), 1500)
    step("credits-escape", lambda: pg.keyboard.press("Escape"), 1200)
    # footer
    step("footer-copy", lambda: (pg.evaluate("() => (window.lenis ? window.lenis.scrollTo(document.documentElement.scrollHeight, { immediate: true, force: true }) : scrollTo(0, 1e6))"), pg.wait_for_timeout(2500), pg.click('[class*=contactEmail]', timeout=4000)), 800)
    b.close()
dump(ROOT / f"reference/interactions/{VP}.json", steps)
for s in steps:
    print(s["step"], s.get("error", ""), "| dlg" if s.get("dialog") else "", s.get("url", ""), "hist", s.get("hist", ""), "y", s.get("scrollY", ""), "stopped", s.get("lenisStopped", ""), "rms", (s.get("lvl") or {}).get("rms", ""))
