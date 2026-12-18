import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOOK = (ROOT / "scripts/frame-hook.js").read_text()
VIEWPORTS = {
    "desktop": dict(viewport={"width": 1440, "height": 1000}),
    "laptop": dict(viewport={"width": 1280, "height": 800}),
    "tablet": dict(viewport={"width": 768, "height": 1024}, has_touch=True, is_mobile=True),
    "mobile": dict(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, device_scale_factor=3),
}
URL = "https://orchestrated.nl/"


def open_site(p, vp="desktop", tries=3, click_sound=True, require_live=True):
    """Launch headed Chrome, load site, enable sound, wait until world is live. Returns (browser, page, info)."""
    for attempt in range(tries):
        b = p.chromium.launch(channel="chrome", headless=False, ignore_default_args=["--mute-audio"])
        c = b.new_context(**VIEWPORTS[vp])
        c.add_init_script(HOOK)
        pg = c.new_page()
        warn = []
        pg.on("console", lambda m: warn.append(m.text) if "did not load in time" in m.text else None)
        t0 = pg.evaluate("() => performance.now()") if False else 0
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(1500)
        if click_sound:
            pg.click("[class*=soundLine]", timeout=20000)
        ok = False
        for _ in range(120):
            pg.wait_for_timeout(1000)
            if not pg.query_selector("[class*=SitePreloader]"):
                ok = True
                break
        pg.wait_for_timeout(2500)
        live = pg.evaluate("() => __rec.frameNo > 5 && (__rec.last || []).length >= 10 && (__rec.frameNo > 5)")
        if live:
            n0 = pg.evaluate("() => __rec.frameNo"); pg.wait_for_timeout(500)
            live = pg.evaluate("() => __rec.frameNo") > n0 + 5
        if ok and (live or attempt == tries - 1 or not require_live):
            return b, pg, {"attempt": attempt + 1, "slowLoadWarning": bool(warn), "worldLive": live}
        b.close()
    raise RuntimeError("site never reached live world state")


def dump(path, data):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text(json.dumps(data, separators=(",", ":")))
