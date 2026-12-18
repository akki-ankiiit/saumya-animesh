import json
from pathlib import Path
from collections import Counter
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
REF = ROOT / "reference"

resources = json.loads(
    (REF / "network/manifest.json").read_text()
)

groups = Counter()
media = []

extensions = {
    ".png", ".jpg", ".jpeg", ".webp",
    ".avif", ".svg", ".gif",
    ".mp4", ".webm", ".mov",
    ".mp3", ".wav", ".ogg", ".m4a",
    ".woff", ".woff2", ".ttf", ".otf"
}

for resource in resources:

    url = resource["url"]
    suffix = Path(urlparse(url).path).suffix.lower()
    mime = resource.get("mime", "")

    groups[resource.get("type", "other")] += 1

    if suffix in extensions or mime.startswith(
        ("image/", "video/", "audio/", "font/")
    ):
        media.append({
            "url": url,
            "extension": suffix,
            "mime": mime,
            "permission": "unverified"
        })

report = {
    "total_resources": len(resources),
    "resource_types": dict(groups),
    "media_count": len(media),
    "screenshots": len(list(
        (REF / "screenshots").rglob("*.png")
    )),
    "media": media
}

(ROOT / "reports").mkdir(exist_ok=True)

(ROOT / "reports/media-inventory.json").write_text(
    json.dumps(report, indent=2)
)

print("Total resources:", len(resources))
print("Media references:", len(media))
print("Resource types:", dict(groups))
print("Screenshots:", report["screenshots"])
