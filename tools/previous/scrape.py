import json
import hashlib
import re
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
REF = ROOT / "reference"
URL = "https://orchestrated.nl/"

VIEWPORTS = {
    "desktop": (1440, 1000),
    "laptop": (1280, 800),
    "tablet": (768, 1024),
    "mobile": (390, 844),
}

for folder in [
    "assets", "screenshots", "html",
    "runtime", "shaders", "network"
]:
    (REF / folder).mkdir(
        parents=True, exist_ok=True
    )

INIT_SCRIPT = """
(() => {
    window.__capture = {
        contexts: [],
        shaders: [],
        events: [],
        shaderCount: 0
    };

    const original =
        HTMLCanvasElement.prototype.getContext;

    HTMLCanvasElement.prototype.getContext =
        function(type, ...args) {
            const context =
                original.call(this, type, ...args);

            window.__capture.contexts.push({
                type,
                width: this.width,
                height: this.height,
                success: !!context
            });

            return context;
        };

    for (const name of [
        "WebGLRenderingContext",
        "WebGL2RenderingContext"
    ]) {
        const Type = window[name];
        if (!Type) continue;

        const descriptor =
            Object.getOwnPropertyDescriptor(
                Type.prototype, "shaderSource"
            );

        if (!descriptor || !descriptor.value) continue;

        const originalShaderSource = descriptor.value;

        Type.prototype.shaderSource =
            function(shader, source) {
                window.__capture.shaderCount++;

                if (
                    window.__capture.shaders.length < 200 &&
                    source.length < 500000
                ) {
                    window.__capture.shaders.push({
                        api: name,
                        source: source
                    });
                }

                return originalShaderSource.call(
                    this, shader, source
                );
            };
    }
})();
"""

resources = {}
errors = []

def write_json(path, data):
    path.write_text(
        json.dumps(data, indent=2, ensure_ascii=False)
    )

def snapshot(page, folder, name):
    page.screenshot(
        path=str(folder / f"{name}.png"),
        timeout=30000
    )

    print("  Screenshot:", name, flush=True)

with sync_playwright() as p:

    browser = p.chromium.launch(
        channel="chrome",
        headless=False
    )

    for name, (width, height) in VIEWPORTS.items():

        print(
            f"\\n===== {name}: {width}x{height} =====",
            flush=True
        )

        folder = REF / "screenshots" / name
        folder.mkdir(parents=True, exist_ok=True)

        context = browser.new_context(
            viewport={
                "width": width,
                "height": height
            },
            device_scale_factor=1,
            is_mobile=name == "mobile",
            has_touch=name in ("mobile", "tablet")
        )

        context.add_init_script(INIT_SCRIPT)
        page = context.new_page()

        def response_received(response):
            try:
                url = response.url

                if not url.startswith(("http://", "https://")):
                    return

                kind = response.request.resource_type

                if kind not in (
                    "document", "script", "stylesheet",
                    "image", "font", "media", "fetch", "xhr"
                ):
                    return

                resources[url] = {
                    "url": url,
                    "status": response.status,
                    "type": kind,
                    "content_type": response.headers.get(
                        "content-type", ""
                    ),
                    "content_length": response.headers.get(
                        "content-length"
                    )
                }

            except Exception as exc:
                errors.append(str(exc))

        page.on("response", response_received)

        page.on(
            "pageerror",
            lambda error: errors.append({
                "viewport": name,
                "error": str(error)
            })
        )

        try:
            page.goto(
                URL,
                wait_until="domcontentloaded",
                timeout=60000
            )

            page.wait_for_timeout(6000)
            snapshot(page, folder, "00-loading")

            # Activate audio if the introductory
            # sound button is available.
            try:
                button = page.get_by_role(
                    "button",
                    name=re.compile(
                        "enable sound", re.I
                    )
                ).first

                if button.is_visible(timeout=3000):
                    button.click(timeout=5000)

            except Exception:
                pass

            page.wait_for_timeout(4000)
            snapshot(page, folder, "01-hero")

            (REF / "html" / f"{name}.html").write_text(
                page.content()
            )

            layout = page.evaluate("""
            () => ({
                title: document.title,
                url: location.href,
                width: innerWidth,
                height: innerHeight,
                scrollHeight:
                    document.documentElement.scrollHeight,

                canvases: [...document.querySelectorAll(
                    "canvas"
                )].map(c => ({
                    width: c.width,
                    height: c.height,
                    id: c.id,
                    className: c.className
                })),

                links: [...document.querySelectorAll(
                    "a[href]"
                )].map(a => ({
                    text: a.innerText,
                    href: a.href
                })),

                videos: [...document.querySelectorAll(
                    "video"
                )].map(v => ({
                    src: v.currentSrc || v.src,
                    poster: v.poster,
                    duration: Number.isFinite(v.duration)
                        ? v.duration : null,
                    autoplay: v.autoplay,
                    loop: v.loop,
                    muted: v.muted
                })),

                elements: [...document.querySelectorAll(
                    "h1,h2,h3,section,main,header,footer"
                )].map(e => {
                    const r = e.getBoundingClientRect();
                    const s = getComputedStyle(e);

                    return {
                        tag: e.tagName,
                        text: e.innerText.slice(0, 300),
                        x: r.x,
                        y: r.y + scrollY,
                        width: r.width,
                        height: r.height,
                        font: s.fontFamily,
                        fontSize: s.fontSize,
                        color: s.color,
                        background: s.backgroundColor
                    };
                })
            })
            """)

            write_json(
                REF / "runtime" / f"{name}-layout.json",
                layout
            )

            # Capture scroll-driven animation states.
            for i in range(1, 17):

                page.mouse.wheel(
                    0, int(height * 0.65)
                )

                page.wait_for_timeout(1200)

                snapshot(
                    page,
                    folder,
                    f"scroll-{i:02d}"
                )

            runtime = page.evaluate(
                "() => window.__capture"
            )

            shaders = runtime.pop("shaders", [])

            for shader in shaders:

                code = shader["source"]

                digest = hashlib.sha256(
                    code.encode()
                ).hexdigest()[:16]

                path = (
                    REF / "shaders" /
                    f"{digest}.glsl"
                )

                if not path.exists():
                    path.write_text(code)

            runtime["capturedShaders"] = len(shaders)

            write_json(
                REF / "runtime" / f"{name}-gpu.json",
                runtime
            )

            print(
                "  Shader submissions:",
                runtime.get("shaderCount", 0),
                flush=True
            )

        except Exception as exc:

            errors.append({
                "viewport": name,
                "error": str(exc)
            })

        finally:

            write_json(
                REF / "network" / "manifest.json",
                list(resources.values())
            )

            write_json(
                REF / "network" / "errors.json",
                errors
            )

            context.close()

    browser.close()

print("\\n===== CAPTURE COMPLETE =====")
print("Resources:", len(resources))
print("Errors:", len(errors))
print("Reference folder:", REF)
