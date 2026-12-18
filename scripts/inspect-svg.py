import re
import json
from pathlib import Path

html = Path("reference/html/desktop.html").read_text()

output = Path("reference/svg")
output.mkdir(parents=True, exist_ok=True)

svgs = re.findall(
    r"<svg\b[^>]*>.*?</svg>",
    html,
    flags=re.DOTALL | re.IGNORECASE
)

report = []

for index, svg in enumerate(svgs, 1):

    file = output / f"reference-{index:02d}.svg"
    file.write_text(svg)

    viewbox = re.search(
        r'viewBox=["\']([^"\']+)["\']',
        svg,
        flags=re.I
    )

    item = {
        "file": str(file),
        "bytes": file.stat().st_size,
        "viewBox": viewbox.group(1) if viewbox else None,
        "paths": len(re.findall(r"<path\b", svg)),
        "circles": len(re.findall(r"<circle\b", svg)),
        "rectangles": len(re.findall(r"<rect\b", svg)),
        "permission": "reference-only-unverified"
    }

    report.append(item)

    print(json.dumps(item, indent=2))

Path("reports/svg-inventory.json").write_text(
    json.dumps(report, indent=2)
)

print("\nSVGs identified:", len(svgs))
