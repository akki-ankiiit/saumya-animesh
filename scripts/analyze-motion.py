import asyncio
import json
import time
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent

BASE = (
    "https://paperlovedigitalco.my.canva.site/"
    "template-work-space-digital-wendding-invatationa-love-letter/"
)

OUT = ROOT / "reference" / "motion"
OUT.mkdir(parents=True, exist_ok=True)

REPORT = ROOT / "reports" / "motion-analysis.json"

results = {}

async def inspect(page):
    return await page.evaluate("""
    () => ({
        url: location.href,
        animations: document.getAnimations().map(a => ({
            name: a.animationName || "",
            state: a.playState,
            timing: a.effect?.getTiming(),
            keyframes: a.effect?.getKeyframes()
        })),
        animatedElements: [...document.querySelectorAll('*')]
            .map(el => {
                const css = getComputedStyle(el);
                return {
                    tag: el.tagName,
                    animation: css.animationName,
                    duration: css.animationDuration,
                    transition: css.transitionProperty,
                    transitionDuration: css.transitionDuration,
                    easing: css.transitionTimingFunction,
                    transform: css.transform
                }
            })
            .filter(el =>
                el.animation !== 'none' ||
                el.transitionDuration !== '0s'
            ).slice(0, 100),
        links: [...document.querySelectorAll('a')].map(a => ({
            text: a.innerText.trim(),
            href: a.getAttribute('href')
        }))
    })
    """)

async def main():

    async with async_playwright() as p:

        browser = await p.chromium.launch(
            headless=False
        )

        page = await browser.new_page(
            viewport={
                "width": 390,
                "height": 844
            },
            device_scale_factor=1,
            is_mobile=True,
            has_touch=True
        )

        for route in ["", "our-story", "details", "rsvp"]:

            name = route or "home"

            print(f"Analyzing: {name}")

            try:
                await page.goto(
                    BASE + route,
                    wait_until="domcontentloaded",
                    timeout=45000
                )

                await page.wait_for_timeout(1500)

                results[name] = await inspect(page)

                await page.screenshot(
                    path=str(OUT / f"{name}-initial.png")
                )

            except Exception as e:
                results[name] = {
                    "error": str(e)
                }

        await page.goto(
            BASE,
            wait_until="domcontentloaded",
            timeout=45000
        )

        await page.wait_for_timeout(2000)

        await page.screenshot(
            path=str(OUT / "before-opening.png")
        )

        print("\nClick the wax seal in Chromium.")
        print("Capturing interaction for 10 seconds.")

        results["interaction"] = []

        start = time.monotonic()

        for i in range(40):

            if time.monotonic() - start > 10:
                break

            try:

                await page.screenshot(
                    path=str(OUT / f"opening-{i:02d}.png"),
                    timeout=3000
                )

                results["interaction"].append({
                    "frame": i,
                    "elapsed_ms": round(
                        (time.monotonic() - start) * 1000
                    ),
                    "url": page.url
                })

            except Exception:
                pass

            await page.wait_for_timeout(150)

        REPORT.write_text(
            json.dumps(results, indent=2, default=str)
        )

        await browser.close()

        print("\nSaved:", REPORT)

asyncio.run(main())
