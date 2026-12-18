import asyncio
import json
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent

BASE = (
    "https://paperlovedigitalco.my.canva.site/"
    "template-work-space-digital-wendding-invatationa-love-letter"
)

PAGES = ["our-story", "details", "rsvp"]

VIEWPORTS = {
    "laptop": (1280, 800),
    "tablet": (768, 1024),
    "mobile": (390, 844),
}

OUT = ROOT / "reference" / "screenshots" / "additional"
REPORTS = ROOT / "reports"

REPORTS.mkdir(exist_ok=True)

resources = {}
captures = []
errors = []

FIND_SCROLL = """
() => {
    const elements = [
        document.scrollingElement,
        ...document.querySelectorAll('*')
    ].filter(el => {
        if (!el || el.clientHeight < 100) return false;
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();

        return rect.width > 100 &&
            rect.height > 100 &&
            el.scrollHeight > el.clientHeight + 20 &&
            (
                el === document.scrollingElement ||
                ['auto', 'scroll'].includes(style.overflowY)
            );
    });

    return elements.sort((a, b) =>
        (b.scrollHeight - b.clientHeight) -
        (a.scrollHeight - a.clientHeight)
    )[0] || document.scrollingElement;
}
"""

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=False
        )

        for device, (width, height) in VIEWPORTS.items():

            print(f"\n===== {device.upper()} =====")

            context = await browser.new_context(
                viewport={
                    "width": width,
                    "height": height
                },
                device_scale_factor=1,
                is_mobile=device == "mobile",
                has_touch=device in ["mobile", "tablet"]
            )

            page = await context.new_page()

            def record(response):
                resources[response.url] = {
                    "url": response.url,
                    "status": response.status,
                    "type": response.request.resource_type,
                    "mime": response.headers.get(
                        "content-type", ""
                    )
                }

            page.on("response", record)

            for route in PAGES:

                folder = OUT / device / route
                folder.mkdir(parents=True, exist_ok=True)

                url = f"{BASE}/{route}"

                print(f"\nOpening: {route}")

                try:
                    await page.goto(
                        url,
                        wait_until="domcontentloaded",
                        timeout=45000
                    )

                    await page.wait_for_timeout(2500)

                    await page.evaluate(
                        f"() => ({FIND_SCROLL})().scrollTop = 0"
                    )

                    for i in range(40):

                        await page.wait_for_timeout(800)

                        info = await page.evaluate(
                            f"""() => {{
                                const el = ({FIND_SCROLL})();
                                return {{
                                    top: el.scrollTop,
                                    height: el.clientHeight,
                                    total: el.scrollHeight
                                }};
                            }}"""
                        )

                        filename = folder / f"{i:02d}.png"

                        await page.screenshot(
                            path=str(filename),
                            timeout=15000
                        )

                        captures.append({
                            "device": device,
                            "route": route,
                            "file": str(
                                filename.relative_to(ROOT)
                            ),
                            **info
                        })

                        print(
                            f"Captured: {device}/{route}/{i:02d}"
                        )

                        if (
                            info["top"] + info["height"]
                            >= info["total"] - 5
                        ):
                            break

                        next_position = (
                            info["top"] +
                            info["height"] * 0.8
                        )

                        await page.evaluate(
                            f"""() => {{
                                const el = ({FIND_SCROLL})();
                                el.scrollTop = {next_position};
                            }}"""
                        )

                        new_position = await page.evaluate(
                            f"() => ({FIND_SCROLL})().scrollTop"
                        )

                        if new_position <= info["top"]:
                            print("Scroll stopped.")
                            break

                except Exception as exc:
                    errors.append({
                        "device": device,
                        "route": route,
                        "error": str(exc)
                    })

                    print(f"ERROR: {exc}")

            await context.close()

            # Save progress after every viewport.
            (REPORTS / "responsive-captures.json").write_text(
                json.dumps(captures, indent=2)
            )

            (REPORTS / "additional-resources.json").write_text(
                json.dumps(
                    list(resources.values()),
                    indent=2
                )
            )

            (REPORTS / "capture-errors.json").write_text(
                json.dumps(errors, indent=2)
            )

        await browser.close()

    print("\n===== CAPTURE COMPLETE =====")
    print("Screenshots:", len(captures))
    print("Resources:", len(resources))
    print("Errors:", len(errors))

asyncio.run(main())
