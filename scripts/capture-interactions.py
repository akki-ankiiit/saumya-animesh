import asyncio
import json
from pathlib import Path
from playwright.async_api import async_playwright

OUT = Path("reference/interactions")
OUT.mkdir(parents=True, exist_ok=True)

URL = (
    "https://paperlovedigitalco.my.canva.site/"
    "template-work-space-digital-wendding-invatationa-love-letter/"
)

async def main():

    async with async_playwright() as p:

        browser = await p.chromium.launch(
            channel="chrome",
            headless=False
        )

        context = await browser.new_context(
            viewport={
                "width": 390,
                "height": 844
            },
            is_mobile=True,
            has_touch=True,
            device_scale_factor=1,
            record_video_dir=str(OUT),
            record_video_size={
                "width": 390,
                "height": 844
            }
        )

        page = await context.new_page()

        await page.goto(
            URL,
            wait_until="domcontentloaded",
            timeout=60000
        )

        print("Explore the invitation in Chrome.")
        print("Do not submit real RSVP forms.")

        index = 0

        while True:

            command = await asyncio.to_thread(
                input,
                "Enter screenshot label, or 'done': "
            )

            if command.strip().lower() == "done":
                break

            index += 1

            label = "".join(
                c for c in command
                if c.isalnum() or c in "-_"
            ) or "state"

            await page.screenshot(
                path=str(
                    OUT / f"{index:02d}-{label}.png"
                )
            )

        await context.close()
        await browser.close()

asyncio.run(main())
