import json
import hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "reference/gpu-pipeline"

OUT.mkdir(parents=True, exist_ok=True)

hook = (ROOT / "scripts/webgl-hook.js").read_text()

with sync_playwright() as p:

    browser = p.chromium.launch(
        channel="chrome",
        headless=False
    )

    context = browser.new_context(
        viewport={"width": 1440, "height": 1000},
        device_scale_factor=1
    )

    context.add_init_script(hook)

    page = context.new_page()

    page.goto(
        "https://orchestrated.nl/",
        wait_until="domcontentloaded",
        timeout=60000
    )

    page.wait_for_timeout(5000)

    print("\nChrome is ready.")
    print("Complete the intro and activate sound.")
    print("Scroll through the entire website.")
    print("Open and close available project details.")
    print("Return to this terminal and press Enter.")

    input("\nPress Enter after exploration: ")

    page.screenshot(
        path=str(OUT / "final-state.png")
    )

    trace = page.evaluate(
        "() => window.__gpuTrace"
    )

    for shader in trace["shaders"]:

        source = shader.pop("source", "")

        if source:

            digest = hashlib.sha256(
                source.encode()
            ).hexdigest()[:16]

            shader["file"] = f"{digest}.glsl"

            (OUT / shader["file"]).write_text(source)

    (OUT / "pipeline.json").write_text(
        json.dumps(trace, indent=2)
    )

    print("\n===== GPU PIPELINE CAPTURE =====")
    print("Contexts:", len(trace["contexts"]))
    print("Shaders:", len(trace["shaders"]))
    print("Programs:", len(trace["programs"]))
    print("Active programs:", len(trace["activePrograms"]))
    print("Textures:", len(trace["textures"]))
    print("Framebuffers:", len(trace["framebuffers"]))
    print("Draw-call groups:", len(trace["drawCalls"]))
    print("Instrumentation errors:", len(trace["errors"]))

    browser.close()

print("Saved:", OUT)
