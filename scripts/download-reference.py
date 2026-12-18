import json
import subprocess
from pathlib import Path
from urllib.parse import urlparse

data = json.loads(
    Path("reports/media-inventory.json").read_text()
)

root = Path("reference/assets")
results = []
errors = []

for index, item in enumerate(data["media"], 1):

    url = item["url"]
    parsed = urlparse(url)

    if parsed.hostname != "paperlovedigitalco.my.canva.site":
        continue

    name = Path(parsed.path).name
    extension = Path(name).suffix.lower()

    if extension in (
        ".woff", ".woff2", ".ttf", ".otf"
    ):
        folder = root / "fonts"
    elif extension in (
        ".png", ".jpg", ".jpeg", ".webp", ".avif"
    ):
        folder = root / "images"
    else:
        folder = root / "other"

    folder.mkdir(parents=True, exist_ok=True)

    output = folder / name
    temp = folder / (name + ".part")

    if not output.exists() or output.stat().st_size == 0:

        try:

            subprocess.run(
                [
                    "obscura",
                    "fetch",
                    url,
                    "--dump", "original",
                    "--output", str(temp)
                ],
                check=True,
                timeout=90
            )

            if not temp.exists() or temp.stat().st_size == 0:
                raise ValueError("Empty download")

            temp.replace(output)

        except Exception as e:

            temp.unlink(missing_ok=True)

            errors.append({
                "url": url,
                "error": str(e)
            })

            print("FAILED:", name)
            continue

    results.append({
        "url": url,
        "file": str(output),
        "bytes": output.stat().st_size,
        "permission": "reference-only-unverified"
    })

    print(
        f"[{index}/{len(data['media'])}]",
        name,
        round(output.stat().st_size / 1024, 2),
        "KB"
    )

Path("reference/asset-manifest.json").write_text(
    json.dumps(results, indent=2)
)

Path("reference/download-errors.json").write_text(
    json.dumps(errors, indent=2)
)

print("\n===== DOWNLOAD COMPLETE =====")
print("Downloaded:", len(results))
print("Errors:", len(errors))
