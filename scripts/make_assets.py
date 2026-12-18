#!/usr/bin/env python3
"""Rebuilds every production asset and writes the manifest.

  1. scripts/make_stationery.py  paper, emboss, envelope layers, card, sprig, and a Blender-rendered wax seal
  2. scripts/make_photos.py      temporary CC0 wedding photographs, cropped and graded
  3. reports/production-assets.json   file, purpose, source, license, authorization

Run: .venv/bin/python scripts/make_assets.py [--seal]   (--seal re-renders the wax in Blender, about 1 minute)
"""
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
py = sys.executable
import os
subprocess.run([py, str(ROOT / "scripts" / "make_stationery.py"), *[a for a in sys.argv[1:] if a == "--seal"]], check=True)
subprocess.run([py, str(ROOT / "scripts" / "make_stationery.py"), "back", "pocket", "flapf", "flapb", "card"], check=True, env={**os.environ, "ENV_VARIANT": "portrait"})
subprocess.run([py, str(ROOT / "scripts" / "make_photos.py")], check=True)

STATIONERY = {
    "paper.webp": "Seamless ivory laid-paper tile (lit height-field render)",
    "emboss.webp": "Seamless embossed botanical overlay with alpha",
    "env-back.webp": "Envelope interior: champagne lining with printed foliage and shadow under the flap",
    "pocket.webp": "Envelope front: three folded panels with thickness, cast shadow and transparent V opening",
    "flap-front.webp": "Envelope flap, exterior",
    "flap-back.webp": "Envelope flap, lining",
    "card.webp": "Invitation card: cotton paper, deckled edge, debossed gold-foil double rule",
    "wax-seal.webp": "Wine wax seal rendered in Blender Cycles (blank; monogram is live text), real contact shadow",
    "sprig.webp": "Gold-foil botanical divider",
}
manifest = []
for name, purpose in STATIONERY.items():
    for variant in (name, name.replace(".webp", "-sm.webp"), name.replace(".webp", "-p.webp")):
        f = ROOT / "public" / "assets" / "stationery" / variant
        if f.exists():
            with Image.open(f) as im:
                size = list(im.size)
            manifest.append({"file": f"public/assets/stationery/{variant}", "purpose": purpose, "bytes": f.stat().st_size, "size": size,
                             "source": "original: procedural render by scripts/make_stationery.py" + (" + scripts/render_seal.py (Blender)" if "seal" in name else ""),
                             "license": "project-owned", "authorization": "authorized", "kind": "stationery"})
photos = json.loads((ROOT / "reports" / "photo-assets.json").read_text())
for slot, p in photos.items():
    manifest.append({"file": p["file"], "purpose": f"Temporary wedding photograph ({slot}); replace with the couple's own", "bytes": p["bytes"], "size": p["size"],
                     "source": f"Wikimedia Commons '{p['source_title']}' by {p['author']} ({p['page']})",
                     "license": p["license"], "authorization": "authorized", "kind": "placeholder-photo",
                     "note": "CC0 per Commons; model/personality rights not cleared, so replace before publishing"})
(ROOT / "reports" / "production-assets.json").write_text(json.dumps(manifest, indent=2))
print(len(manifest), "assets,", sum(m["bytes"] for m in manifest) // 1024, "KB")
