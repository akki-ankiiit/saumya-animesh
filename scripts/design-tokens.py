import json
from pathlib import Path
from collections import Counter

data = json.loads(
    Path("reference/layout/desktop.json").read_text()
)

fonts = Counter()
font_sizes = Counter()
colors = Counter()
backgrounds = Counter()

for element in data.get("elements", []):

    style = element.get("style", {})

    if style.get("fontFamily"):
        fonts[style["fontFamily"]] += 1

    if style.get("fontSize"):
        font_sizes[style["fontSize"]] += 1

    if style.get("color"):
        colors[style["color"]] += 1

    background = style.get("background")

    if background and background not in (
        "transparent",
        "rgba(0, 0, 0, 0)"
    ):
        backgrounds[background] += 1

report = {
    "fonts": dict(fonts),
    "font_sizes": dict(font_sizes),
    "text_colors": dict(colors),
    "background_colors": dict(backgrounds)
}

Path("reports/design-tokens.json").write_text(
    json.dumps(report, indent=2)
)

print(json.dumps(report, indent=2))
