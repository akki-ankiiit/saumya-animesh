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

programs = []

for program in data["programs"]:

    pid = program["id"]

    mapped = {
        "id": pid,
        "context": program["context"],
        "active": pid in data["activePrograms"],
        "shaders": [
            shaders[s]
            for s in program["shaders"]
            if s in shaders
        ],
        "uniforms": data["uniforms"].get(
            str(pid), []
        ),
        "drawGroups": [
            key for key in data["drawCalls"]
            if key.split(":")[1] == str(pid)
        ]
    }

    programs.append(mapped)

    print(
        "\nPROGRAM", pid,
        "| Context:", program["context"],
        "| Active:", mapped["active"]
    )

    for shader in mapped["shaders"]:
        print(
            " ",
            shader["type"],
            shader.get("file")
        )

    print("  Uniforms:", len(mapped["uniforms"]))
    print("  Draw groups:", len(mapped["drawGroups"]))

report = {
    "programCount": len(programs),
    "activePrograms": len(data["activePrograms"]),
    "framebufferCount": len(data["framebuffers"]),
    "textureCount": len(data["textures"]),
    "programs": programs
}

(ROOT / "reports/pipeline-map.json").write_text(
    json.dumps(report, indent=2)
)

print("\nSaved: reports/pipeline-map.json")
