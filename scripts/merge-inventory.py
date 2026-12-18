import json
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parent.parent

files = [
    ROOT / "reports/media-inventory.json",
    ROOT / "reports/additional-media-inventory.json"
]

assets = {}

for file in files:

    report = json.loads(file.read_text())

    for item in report["media"]:

        assets[item["url"]] = {
            **item,
            "permission": "unverified"
        }

merged = list(assets.values())

report = {
    "total_unique_media": len(merged),
    "extensions": dict(
        Counter(
            item.get("extension", "")
            for item in merged
        )
    ),
    "media": merged
}

output = ROOT / "reports/complete-media-inventory.json"

output.write_text(
    json.dumps(report, indent=2)
)

print("Unique media:", len(merged))

for ext, count in report["extensions"].items():
    print(ext, count)

print("Saved:", output)
