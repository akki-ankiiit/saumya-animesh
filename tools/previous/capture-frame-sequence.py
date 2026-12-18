"""Chronological draw sequence of one complete frame at three scroll states (desktop)."""
from playwright.sync_api import sync_playwright
from _orch import open_site, dump, ROOT

with sync_playwright() as p:
    b, pg, info = open_site(p, "desktop")
    mx = pg.evaluate("() => document.documentElement.scrollHeight - innerHeight")
    out = {}
    for name, lv in (("hero", 0), ("cases", 0.5), ("footer", 1.0)):
        pg.evaluate("(y) => window.lenis.scrollTo(y, { immediate: true, force: true })", lv * mx)
        pg.wait_for_timeout(3000)
        # wait for a fresh complete frame
        n0 = pg.evaluate("() => __rec.frameNo"); pg.wait_for_function(f"() => __rec.frameNo > {n0} + 1")
        fr = pg.evaluate("() => ({f: __rec.last, progs: __rec.progs})")
        out[name] = {"draws": fr["f"], "progs": fr["progs"], "scroll": lv}
    dump(ROOT / "reference/gpu-pipeline/frame-sequence.json", out)
    b.close()
for k, v in out.items():
    print(k, len(v["draws"]), "draws")
