import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

data = json.loads(
    (ROOT / "reference/gpu-pipeline/pipeline.json")
    .read_text()
)

shaders = {
    item["id"]: item
    for item in data["shaders"]
}

summary = []

for program in data["programs"]:

    pid = program["id"]

    uniforms = data["uniforms"].get(
        str(pid), []
    )

    uniform_samples = {}

    for name in uniforms:

        key = f"{pid}:{name}"

        sample = data.get(
            "uniformSamples", {}
        ).get(key)

        if sample:
            uniform_samples[name] = {
                "first": sample.get("first"),
                "last": sample.get("last"),
                "count": sample.get("count")
            }

    draw_groups = {
        key: value
        for key, value in data["drawCalls"].items()
        if key.split(":")[1] == str(pid)
    }

    summary.append({
        "program": pid,
        "context": program["context"],
        "active": pid in data["activePrograms"],
        "shaders": [
            {
                "stage": shaders[s]["type"],
                "file": shaders[s].get("file")
            }
            for s in program["shaders"]
            if s in shaders
        ],
        "uniforms": uniform_samples,
        "drawGroups": draw_groups
    })

report = {
    "contexts": data["contexts"],
    "programCount": len(summary),
    "textureCount": len(data["textures"]),
    "framebufferCount": len(data["framebuffers"]),
    "programs": summary
}

destination = ROOT / "reports/gpu-summary.json"

destination.write_text(
    json.dumps(report, indent=2)
)

print("Programs:", len(summary))
print("Textures:", report["textureCount"])
print("Framebuffers:", report["framebufferCount"])
print("Report size:", destination.stat().st_size, "bytes")
print("Saved:", destination)
