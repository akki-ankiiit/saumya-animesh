import json
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parents[1]
REF = ROOT / "reference"
REPORTS = ROOT / "reports"

REPORTS.mkdir(exist_ok=True)

assets = json.loads(
    (REF / "asset-manifest.json").read_text()
)

extensions = Counter()
sizes = Counter()
technology = Counter()

keywords = {
    "Next.js": ["__NEXT_DATA__", "/_next/"],
    "Three.js": ["THREE.WebGLRenderer", "isObject3D"],
    "WebGL2": ["webgl2", "WebGL2RenderingContext"],
    "WebGPU": ["navigator.gpu", "createRenderPipeline"],
    "GSAP": ["gsap", "ScrollTrigger"],
    "Lenis": ["lenis"],
    "Rive": ["rive.wasm", "RiveAnimation"],
    "Raymarching": ["raymarch", "rayMarch", "ray_march"],
    "Audio": ["AudioContext", "createGain", "createBufferSource"],
    "Particles": ["particle", "ParticleSystem"],
    "Post-processing": ["bloom", "blurPass", "framebuffer"]
}

for item in assets:

    path = ROOT / item["file"]
    extension = path.suffix.lower() or "(none)"

    extensions[extension] += 1
    sizes[extension] += item["bytes"]

    if (
        extension not in (".js", ".mjs", ".glsl", ".html")
        and item.get("type") != "script"
    ):
        continue

    try:
        text = path.read_text(
            errors="ignore"
        ).lower()
    except Exception:
        continue

    for name, terms in keywords.items():

        if any(
            term.lower() in text
            for term in terms
        ):
            technology[name] += 1

runtime = {}

for file in (
    REF / "runtime"
).glob("*-gpu.json"):

    data = json.loads(file.read_text())

    runtime[file.stem] = {
        "contexts": dict(Counter(
            x["type"]
            for x in data.get("contexts", [])
            if x.get("success")
        )),
        "shaderCount": data.get(
            "shaderCount", 0
        )
    }

report = {
    "totalAssets": len(assets),
    "totalMB": round(
        sum(x["bytes"] for x in assets)
        / 1024 / 1024, 2
    ),
    "extensions": dict(extensions),
    "technologyIndicators": dict(technology),
    "uniqueShaders": len(list(
        (REF / "shaders").glob("*.glsl")
    )),
    "screenshots": len(list(
        (REF / "screenshots").rglob("*.png")
    )),
    "runtime": runtime
}

(REPORTS / "technical-analysis.json").write_text(
    json.dumps(report, indent=2)
)

print(json.dumps(report, indent=2))
