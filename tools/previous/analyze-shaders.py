import re
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SHADERS = ROOT / "reference/shaders"
REPORTS = ROOT / "reports"

REPORTS.mkdir(exist_ok=True)

results = []

for path in sorted(SHADERS.glob("*.glsl")):

    code = path.read_text(errors="ignore")

    uniforms = re.findall(
        r"\buniform\s+(\w+)\s+(\w+)", code
    )

    features = []

    patterns = {
        "raymarching": r"raymarch|rayMarch",
        "noise": r"noise|simplex|fbm",
        "particles": r"particle",
        "lighting": r"light|diffuse|specular",
        "shadows": r"shadow",
        "terrain": r"terrain|ground|rock",
        "postprocessing": r"bloom|blur|grain",
        "camera": r"camera|projection|viewMatrix",
        "textures": r"sampler2D|samplerCube",
        "time_animation": r"\btime\b|uTime",
        "scroll_animation": r"scroll",
        "pointer": r"mouse|pointer"
    }

    for feature, pattern in patterns.items():
        if re.search(pattern, code, re.I):
            features.append(feature)

    if re.search(r"\bgl_Position\b", code):
        stage = "vertex"
    elif re.search(
        r"gl_FragColor|out\s+vec4|gl_FragDepth", code
    ):
        stage = "fragment"
    else:
        stage = "unknown"

    results.append({
        "file": path.name,
        "stage": stage,
        "bytes": path.stat().st_size,
        "lines": len(code.splitlines()),
        "uniforms": [
            {"type": t, "name": n}
            for t, n in uniforms
        ],
        "features": features
    })

    print(
        path.name,
        "|", stage,
        "|", len(code.splitlines()), "lines",
        "|", ", ".join(features)
    )

(REPORTS / "shader-inventory.json").write_text(
    json.dumps(results, indent=2)
)

print("\nUnique shaders:", len(results))
print("Saved: reports/shader-inventory.json")
