import asyncio
import json
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
REF = ROOT / "reference"

URL = (
    "https://paperlovedigitalco.my.canva.site/"
    "template-work-space-digital-wendding-invatationa-love-letter/"
)

VIEWPORTS = {
    "desktop": (1440, 1000),
    "laptop": (1280, 800),
    "tablet": (768, 1024),
    "mobile": (390, 844),
}

for folder in [
    "screenshots",
    "html",
    "layout",
    "network",
    "animations"
]:
    (REF / folder).mkdir(
        parents=True, exist_ok=True
    )

resources = {}
errors = []

def save_json(path, data):
    path.write_text(
        json.dumps(
            data,
            indent=2,
            ensure_ascii=False
        )
    )

async def capture_layout(page):

    return await page.evaluate("""
    () => ({
        title: document.title,
        url: location.href,
        viewport: {
            width: innerWidth,
            height: innerHeight
        },

        scrollHeight:
            document.documentElement.scrollHeight,

        elements: [...document.querySelectorAll(
            "body *"
        )].filter(el => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
        }).slice(0, 4000).map(el => {

            const r = el.getBoundingClientRect();
            const s = getComputedStyle(el);

            return {
                tag: el.tagName,
                id: el.id,
                role: el.getAttribute("role"),
                classes: el.getAttribute("class"),

                rect: {
                    x: r.x,
                    y: r.y + scrollY,
                    width: r.width,
                    height: r.height
                },

                style: {
                    fontFamily: s.fontFamily,
                    fontSize: s.fontSize,
                    fontWeight: s.fontWeight,
                    lineHeight: s.lineHeight,
                    letterSpacing: s.letterSpacing,
                    color: s.color,
                    background: s.backgroundColor,
                    backgroundImage: s.backgroundImage,
                    borderRadius: s.borderRadius,
                    transform: s.transform,
                    opacity: s.opacity,
                    display: s.display,
                    position: s.position
                }
            };
        }),

        images: Array.from(
            document.images
        ).map(i => ({
            src: i.currentSrc || i.src,
            width: i.naturalWidth,
            height: i.naturalHeight,
            alt: i.alt
        })),

        videos: [...document.querySelectorAll(
            "video"
        )].map(v => ({
            src: v.currentSrc || v.src,
            poster: v.poster,
            autoplay: v.autoplay,
            loop: v.loop,
            muted: v.muted
        })),

        audio: [...document.querySelectorAll(
            "audio"
        )].map(a => ({
            src: a.currentSrc || a.src,
            autoplay: a.autoplay,
            loop: a.loop
        })),

        links: [...document.querySelectorAll(
            "a[href]"
        )].map(a => ({
            text: a.innerText,
            href: a.href
        }))
    })
    """)

async def main():

    async with async_playwright() as p:

        browser = await p.chromium.launch(
            channel="chrome",
            headless=False
        )

        for name, (width, height) in VIEWPORTS.items():

            print(
                f"Capturing {name}: {width}x{height}",
                flush=True
            )

            folder = REF / "screenshots" / name
            folder.mkdir(exist_ok=True)

            context = await browser.new_context(
                viewport={
                    "width": width,
                    "height": height
                },
                device_scale_factor=1,
                is_mobile=name == "mobile",
                has_touch=name in ("mobile", "tablet")
            )

            page = await context.new_page()

            page.set_default_timeout(20000)
            page.set_default_navigation_timeout(60000)

            def on_response(response):

                resources[response.url] = {
                    "url": response.url,
                    "status": response.status,
                    "type": response.request.resource_type,
                    "mime": response.headers.get(
                        "content-type", ""
                    )
                }

            page.on("response", on_response)

            page.on(
                "pageerror",
                lambda e: errors.append({
                    "viewport": name,
                    "error": str(e)
                })
            )

            try:

                await page.goto(
                    URL,
                    wait_until="domcontentloaded"
                )

                await page.wait_for_timeout(4000)

                try:
                    await asyncio.wait_for(
                        page.evaluate("document.fonts.ready"),
                        timeout=10
                    )
                except asyncio.TimeoutError:
                    pass

                await page.screenshot(
                    path=str(folder / "00-initial.png"),
                    timeout=20000
                )

                (REF / "html" / f"{name}.html").write_text(
                    await page.content()
                )

                save_json(
                    REF / "layout" / f"{name}.json",
                    await capture_layout(page)
                )

                # Capture successive scroll positions.
                for i in range(1, 13):

                    await page.mouse.wheel(
                        0, int(height * 0.65)
                    )

                    await page.wait_for_timeout(900)

                    await page.screenshot(
                        path=str(
                            folder / f"scroll-{i:02d}.png"
                        ),
                        timeout=20000
                    )

                    print(
                        f"  Screenshot {i}/12",
                        flush=True
                    )

                animations = await page.evaluate("""
                () => document.getAnimations().map(a => ({
                    timing: a.effect?.getTiming(),
                    keyframes: a.effect?.getKeyframes?.()
                }))
                """)

                save_json(
                    REF / "animations" / f"{name}.json",
                    animations
                )

                try:
                    await page.screenshot(
                        path=str(folder / "full.png"),
                        full_page=True,
                        timeout=20000
                    )
                except Exception as e:
                    errors.append({
                        "viewport": name,
                        "fullScreenshot": str(e)
                    })

            except Exception as e:

                errors.append({
                    "viewport": name,
                    "error": str(e)
                })

            finally:

                save_json(
                    REF / "network" / "manifest.json",
                    list(resources.values())
                )

                save_json(
                    REF / "network" / "errors.json",
                    errors
                )

                await context.close()

        await browser.close()

    print("\nCAPTURE COMPLETE")
    print("Resources:", len(resources))
    print("Recorded errors:", len(errors))

asyncio.run(main())
