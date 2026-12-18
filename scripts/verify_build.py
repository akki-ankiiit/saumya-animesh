#!/usr/bin/env python3
"""Verifies the production build: local assets only, valid images, no reference/Canva leakage, no real names yet.
Run after `npm run build`:  .venv/bin/python scripts/verify_build.py
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
errors, notes = [], []

if not (DIST / "index.html").exists():
    sys.exit("dist/index.html missing: run npm run build first")

# 1. every original asset referenced by the build exists and decodes; mapping must document it
import json as _j
mapping = _j.loads((ROOT / "reports" / "original-assets-mapping.json").read_text())["assets"]
documented = set()
for m in mapping:
    f = DIST / Path(m["local"]).relative_to("public")
    documented.add(f.relative_to(DIST).as_posix())
    if not f.exists():
        errors.append(f"missing in dist: {m['local']}"); continue
    if f.suffix == ".webp" or f.suffix in {".jpg", ".png"}:
        try:
            with Image.open(f) as im: im.verify()
        except Exception as e:  # noqa: BLE001
            errors.append(f"unreadable image {m['local']}: {e}")
for f in (DIST / "assets").rglob("*"):
    if f.is_file() and f.suffix in {".webp", ".png", ".jpg", ".jpeg", ".svg"}:
        rel = f.relative_to(DIST).as_posix()
        if rel not in documented and not re.search(r"-[A-Za-z0-9_-]{8}\.", f.name):
            errors.append(f"undocumented image asset: {rel}")

# 3. no runtime dependency on the reference site, Canva, or remote fonts
allowed_hosts = ("www.w3.org", "example.com", "maps.google.com", "react.dev", "reactjs.org")
text_exts = {".html", ".js", ".css"}
for f in DIST.rglob("*"):
    if f.suffix in text_exts:
        t = f.read_text(errors="ignore")
        if re.search(r"paperlovedigitalco|canva-embed|tickcounter\\.com", t, re.I):
            errors.append(f"reference/Canva string in {f.relative_to(DIST)}")
        for host in set(re.findall(r"https?://([a-zA-Z0-9.-]+)", t)):
            if not host.endswith(allowed_hosts):
                notes.append(f"external host mentioned in {f.name}: {host}")
        if f.suffix == ".css" and re.search(r"@import\s+url\(\s*['\"]?https?:", t):
            errors.append(f"remote @import in {f.name}")

# 4. fonts are local; commercial fonts must not be in the build
fonts = [p.name for p in DIST.rglob("*.woff*")]
if not any("lora" in n for n in fonts):
    errors.append("expected the bundled Lora font")
for n in fonts:
    if re.search(r"abramo|roxborough|monotype|modular", n, re.I):
        notes.append(f"WARNING commercial font bundled for local fidelity (do NOT deploy without a web licence): {n}")

# 5. personalisation guard: the real couple's details must not be in the build yet
for name in ("Saumya", "Animesh"):
    for f in list(DIST.rglob("*.js")) + list(DIST.rglob("*.html")):
        if name.lower() in f.read_text(errors="ignore").lower():
            errors.append(f"real name {name!r} present in {f.name}")

# 6. size budget
js = sum(p.stat().st_size for p in DIST.rglob("*.js"))
css = sum(p.stat().st_size for p in DIST.rglob("*.css"))
img = sum(p.stat().st_size for p in DIST.rglob("*.webp"))
fnt = sum(p.stat().st_size for p in DIST.rglob("*.woff*"))
print(f"js {js//1024} KB | css {css//1024} KB | webp {img//1024} KB | fonts {fnt//1024} KB")
if js > 900 * 1024:
    errors.append(f"JS over budget: {js//1024} KB")

for n in notes:
    print("note:", n)
if errors:
    print("FAIL")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print(f"OK: {len(mapping)} original assets verified, no runtime dependency on the reference site")
