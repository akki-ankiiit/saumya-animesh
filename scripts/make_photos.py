#!/usr/bin/env python3
"""Temporary wedding photography: fetch CC0 images from Wikimedia Commons, crop per slot, grade, write WebP.

Sources are CC0 (public-domain dedication) files on Wikimedia Commons, mirrored from Unsplash. Provenance
(title, author, license, page URL) is in reports/photo-provenance.json. These are TEMPORARY placeholders:
replace them with the couple's own photographs. Identifiable-person (model release) rights are NOT cleared
by a CC0 tag, so people are only shown from behind, veiled or in detail shots.

Run: .venv/bin/python scripts/make_photos.py   (sources are cached in .cache/photo-src, git-ignored)
"""
import json
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / ".cache" / "photo-src"
OUT = ROOT / "public" / "assets" / "photos"
SRC.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)
prov = json.loads((ROOT / "reports" / "photo-provenance.json").read_text())
UA = {"User-Agent": "wedding-invitation-asset-research/1.0 (local project)"}

# slot: (output w, h, focal x, focal y, warmth, mono)
SLOTS = {
    "card": (900, 1200, 0.5, 0.42, 1.0, False),
    "welcome": (1000, 1250, 0.5, 0.48, 1.0, False),
    "banner": (1800, 900, 0.5, 0.60, 1.0, False),
    "story-1": (1200, 1500, 0.5, 0.35, 1.0, False),
    "story-2": (1200, 900, 0.5, 0.55, 1.0, False),
    "ceremony": (1400, 933, 0.5, 0.5, 1.0, False),
    "reception": (1400, 933, 0.5, 0.5, 1.0, False),
    "gallery-1": (1200, 1500, 0.5, 0.45, 1.0, False),
    "gallery-2": (1200, 800, 0.5, 0.5, 1.0, False),
    "gallery-3": (1200, 800, 0.5, 0.5, 0.0, True),
    "gallery-4": (1200, 800, 0.5, 0.5, 1.0, False),
    "closing": (1800, 1000, 0.5, 0.5, 1.0, False),
}
ALIAS = {"closing": "gallery-5"}


def fetch(slot):
    f = SRC / f"src-{slot}.png"
    if f.exists():
        return f
    title = prov[slot]["title"]
    q = urllib.parse.urlencode(dict(action="query", format="json", titles=title, prop="imageinfo", iiprop="url", iiurlwidth=2200))
    d = json.load(urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + q, headers=UA), timeout=30))
    url = list(d["query"]["pages"].values())[0]["imageinfo"][0]["thumburl"]
    f.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read())
    return f


def grade(im, mono):
    a = np.asarray(im.convert("RGB"), np.float32) / 255
    lum = a @ np.array([0.299, 0.587, 0.114], np.float32)
    if mono:
        a = np.repeat(lum[..., None], 3, axis=2)
    else:
        a = lum[..., None] + (a - lum[..., None]) * 0.88  # restrained saturation
    a = a * np.array([1.03, 1.0, 0.95], np.float32)  # warm
    a = 0.035 + a * 0.955  # matte lift
    a = np.clip(a, 0, 1)
    a = a * a * (3 - 2 * a) * 0.35 + a * 0.65  # gentle S-curve
    if mono:
        a = a * np.array([1.0, 0.975, 0.93], np.float32)  # warm silver
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def cover(im, w, h, fx, fy):
    s = max(w / im.width, h / im.height)
    nw, nh = round(im.width * s), round(im.height * s)
    im = im.resize((nw, nh), Image.LANCZOS)
    x = min(max(round(fx * nw - w / 2), 0), nw - w)
    y = min(max(round(fy * nh - h / 2), 0), nh - h)
    return im.crop((x, y, x + w, y + h))


if __name__ == "__main__":
    report = {}
    for slot, (w, h, fx, fy, _, mono) in SLOTS.items():
        key = ALIAS.get(slot, slot)
        src = Image.open(fetch(key))
        im = grade(cover(src, w, h, fx, fy), mono)
        f = OUT / f"{slot}.webp"
        im.save(f, "WEBP", quality=80, method=6)
        p = prov[key]
        report[slot] = {"file": f"public/assets/photos/{slot}.webp", "bytes": f.stat().st_size, "size": [w, h],
                        "source_title": p["title"], "author": p["artist"], "license": p["license"], "page": p["page"]}
        print(f"{slot:10s} {w}x{h} {f.stat().st_size//1024} KB  {p['title'][5:50]}")
    (ROOT / "reports" / "photo-assets.json").write_text(json.dumps(report, indent=2))
