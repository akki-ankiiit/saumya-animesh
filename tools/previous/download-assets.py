import json
import hashlib
import urllib.request
import re
from pathlib import Path
from urllib.parse import urlparse, unquote
from concurrent.futures import ThreadPoolExecutor

ROOT = Path(__file__).resolve().parents[1]
REF = ROOT / "reference"
ASSETS = REF / "assets"

ASSETS.mkdir(parents=True, exist_ok=True)

manifest = json.loads(
    (REF / "network" / "manifest.json").read_text()
)

MAX_SIZE = 200 * 1024 * 1024

EXTENSIONS = {
    ".js", ".mjs", ".css",
    ".png", ".jpg", ".jpeg", ".webp",
    ".avif", ".svg", ".gif", ".ico",
    ".mp4", ".webm", ".mov",
    ".mp3", ".wav", ".ogg", ".m4a",
    ".woff", ".woff2", ".ttf", ".otf",
    ".glb", ".gltf", ".bin", ".ktx2",
    ".hdr", ".exr", ".riv", ".wasm",
    ".json", ".glsl", ".vert", ".frag"
}

BLOCKED = (
    "google-analytics",
    "googletagmanager",
    "doubleclick",
    "sentry"
)

def download(item):

    url = item["url"]
    parsed = urlparse(url)

    if any(x in parsed.netloc for x in BLOCKED):
        return None

    if item.get("status") not in (200, 206):
        return None

    basename = Path(unquote(parsed.path)).name

    basename = re.sub(
        r"[^a-zA-Z0-9._-]", "_", basename
    )

    suffix = Path(basename).suffix.lower()

    allowed = (
        suffix in EXTENSIONS
        or item.get("type") in (
            "script", "stylesheet",
            "image", "font", "media"
        )
        or "application/wasm" in
           item.get("content_type", "")
    )

    if not allowed:
        return None

    digest = hashlib.sha256(
        url.encode()
    ).hexdigest()[:12]

    name = f"{digest}-{basename or 'asset'}"

    destination = ASSETS / name
    temp = ASSETS / f"{name}.part"

    try:

        if not destination.exists() or not destination.stat().st_size:

            request = urllib.request.Request(
                url,
                headers={
                    "User-Agent": "Mozilla/5.0",
                    "Referer": "https://orchestrated.nl/"
                }
            )

            with urllib.request.urlopen(
                request, timeout=45
            ) as response:

                if response.status == 206:
                    raise ValueError(
                        "Incomplete partial response"
                    )

                total = 0

                with temp.open("wb") as f:

                    while True:

                        chunk = response.read(65536)

                        if not chunk:
                            break

                        total += len(chunk)

                        if total > MAX_SIZE:
                            raise ValueError(
                                "Asset exceeds 200 MB"
                            )

                        f.write(chunk)

            if total == 0:
                raise ValueError("Empty asset")

            temp.replace(destination)

        print(
            "OK:", name,
            destination.stat().st_size,
            flush=True
        )

        return {
            **item,
            "file": str(destination.relative_to(ROOT)),
            "bytes": destination.stat().st_size
        }

    except Exception as exc:

        temp.unlink(missing_ok=True)

        print("FAILED:", url, str(exc), flush=True)

        return {
            **item,
            "error": str(exc)
        }

print("Network resources:", len(manifest), flush=True)

with ThreadPoolExecutor(max_workers=4) as pool:

    results = [
        result
        for result in pool.map(download, manifest)
        if result is not None
    ]

success = [
    item for item in results
    if "file" in item
]

failed = [
    item for item in results
    if "error" in item
]

(REF / "asset-manifest.json").write_text(
    json.dumps(success, indent=2)
)

(REF / "download-errors.json").write_text(
    json.dumps(failed, indent=2)
)

print("\n===== DOWNLOAD COMPLETE =====")
print("Successful:", len(success))
print("Failed:", len(failed))
print(
    "Total MB:",
    round(sum(x["bytes"] for x in success) / 1048576, 2)
)
