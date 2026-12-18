#!/usr/bin/env python3
"""Fetches the original images listed in reports/complete-media-inventory.json (owner-authorized).

Every response is validated: HTTP 200, an image/* content type, matching magic bytes and a decodable image
(Pillow). Anything else is rejected and logged; nothing is written for a failed validation, so an HTML error
page can never be saved as an image. Existing valid files are kept.
Writes reports/original-assets-fetch.json.
"""
import io, json, re, sys, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "reference" / "assets" / "images"
OUT.mkdir(parents=True, exist_ok=True)
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36",
      "Referer": "https://paperlovedigitalco.my.canva.site/"}
MAGIC = {b"\x89PNG": "PNG", b"\xff\xd8\xff": "JPEG"}
inv = json.loads((ROOT / "reports" / "complete-media-inventory.json").read_text())["media"]
urls = [e["url"] for e in inv if re.search(r"\.(png|jpe?g|webp)(\?|$)", e["url"], re.I)]
extra = [u for u in sys.argv[1:] if u.startswith("http")]
log = []
for url in urls + extra:
    name = url.split("?")[0].split("/")[-1]
    dest = OUT / name
    rec = {"url": url, "file": f"reference/assets/images/{name}"}
    if dest.exists():
        try:
            with Image.open(dest) as im:
                rec.update(status="kept", size=list(im.size), mode=im.mode, format=im.format, bytes=dest.stat().st_size)
            log.append(rec); continue
        except Exception:
            dest.unlink()
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60)
        body, ctype = r.read(), r.headers.get("Content-Type", "")
        fmt = next((v for k, v in MAGIC.items() if body.startswith(k)), None)
        if r.status != 200 or not ctype.startswith("image/") or not fmt:
            rec.update(status="rejected", reason=f"status={r.status} type={ctype} magic={body[:8]!r}")
        else:
            with Image.open(io.BytesIO(body)) as im:
                im.load(); rec.update(status="downloaded", size=list(im.size), mode=im.mode, format=im.format, bytes=len(body))
            dest.write_bytes(body)
    except Exception as e:  # noqa: BLE001
        rec.update(status="error", reason=str(e)[:120])
    log.append(rec)
(ROOT / "reports" / "original-assets-fetch.json").write_text(json.dumps(log, indent=2))
for r in log:
    print(f"{r['status']:10s} {r['file'].split('/')[-1][:40]:42s} {r.get('size','')} {r.get('mode','')} {r.get('bytes','')//1024 if r.get('bytes') else ''}KB {r.get('reason','')}")
