import json
from pathlib import Path
from urllib.parse import urlparse
from collections import Counter

ROOT = Path(__file__).resolve().parent.parent

resources = json.loads(
    (ROOT / "reports/additional-resources.json").read_text()
)

extensions = {
    ".png", ".jpg", ".jpeg", ".webp", ".avif",
    ".svg", ".gif", ".mp4", ".webm", ".mp3",
    ".wav", ".woff", ".woff2", ".ttf", ".otf"
}

media = []
seen = set()

for resource in resources:

    url = resource["url"]
    mime = resource.get("mime", "")
    suffix = Path(urlparse(url).path).suffix.lower()

    if url in seen:
        continue

    seen.add(url)

    if suffix in extensions or mime.startswith(
        ("image/", "video/", "audio/", "font/")
    ):
        media.append({
            "url": url,
            "extension": suffix,
            "mime": mime,
            "status": resource["status"],
            "permission": "unverified"
        })

report = {
    "total_resources": len(resources),
    "total_media": len(media),
    "extensions": dict(
        Counter(item["extension"] for item in media)
    ),
    "media": media
}

(ROOT / "reports/additional-media-inventory.json").write_text(
    json.dumps(report, indent=2)
)

print("Total resources:", len(resources))
print("Total media:", len(media))

print("\n===== MEDIA TYPES =====")

for ext, count in report["extensions"].items():
    print(ext or "unknown", count)

print("\n===== MEDIA URLS =====")

for i, item in enumerate(media, 1):
    print(f"\n[{i}] {item['mime']}")
    print(item["url"])
