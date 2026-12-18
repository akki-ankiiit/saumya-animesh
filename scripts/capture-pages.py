import asyncio
import json
from pathlib import Path
from playwright.async_api import async_playwright

URL = (
    "https://paperlovedigitalco.my.canva.site/"
    "template-work-space-digital-wendding-invatationa-love-letter/"
)

OUT = Path("reference/opened-invitation")
OUT.mkdir(parents=True, exist_ok=True)

resources = {}
states = []

def save_manifest():
    (OUT / "network.json").write_text(
        json.dumps(
            list(resources.values()),
            indent=2
        )
    )

    (OUT / "states.json").write_text(
        json.dumps(states, indent=2)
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
            device_scale_factor=1,
            is_mobile=True,
            has_touch=True,
            record_video_dir=str(OUT),
            record_video_size={
                "width": 390,
                "height": 844
            }
        )

        def on_response(response):

            resources[response.url] = {
                "url": response.url,
                "status": response.status,
                "type": response.request.resource_type,
                "mime": response.headers.get(
                    "content-type", ""
                )
            }

        context.on("response", on_response)

        page = await context.new_page()

        await page.goto(
            URL,
            wait_until="domcontentloaded",
            timeout=60000
        )

        await page.wait_for_timeout(3000)

        print("\nBrowser is ready.")
        print("Click through the invitation manually.")
        print("Enter a name to capture each state.")
        print("Type done to finish.\n")

        index = 0

        while True:

            command = await asyncio.to_thread(
                input,
                "Capture name: "
            )

            if command.strip().lower() == "done":
                break

            index += 1

            active = context.pages[-1]

            label = "".join(
                c for c in command
                if c.isalnum() or c in "-_"
            ) or "state"

            prefix = f"{index:02d}-{label}"

            try:

                await active.screenshot(
                    path=str(OUT / f"{prefix}.png"),
                    timeout=20000
                )

                (OUT / f"{prefix}.html").write_text(
                    await active.content()
                )

                data = await active.evaluate("""
                () => ({
                    url: location.href,
                    title: document.title,
                    scrollHeight:
                        document.documentElement.scrollHeight,
                    scrollY: scrollY,
                    viewport: {
                        width: innerWidth,
                        height: innerHeight
                    },
                    images: [...document.images].map(i => ({
                        src: i.currentSrc || i.src,
                        width: i.naturalWidth,
                        height: i.naturalHeight
                    })),
                    videos: [...document.querySelectorAll(
                        'video'
                    )].map(v => ({
                        src: v.currentSrc || v.src,
                        poster: v.poster
                    })),
                    audio: [...document.querySelectorAll(
                        'audio'
                    )].map(a => ({
                        src: a.currentSrc || a.src
                    })),
                    links: [...document.querySelectorAll(
                        'a[href]'
                    )].map(a => ({
                        text: a.innerText,
                        href: a.href
                    })),
                    animations: document.getAnimations()
                        .map(a => ({
                            timing: a.effect?.getTiming(),
                            keyframes: a.effect?.getKeyframes?.()
                        }))
                })
                """)

                data["capture"] = prefix

                states.append(data)

                (OUT / f"{prefix}.json").write_text(
                    json.dumps(data, indent=2)
                )

                save_manifest()

                print("Captured:", prefix)

            except Exception as e:
                print("Capture failed:", str(e))

        save_manifest()

        await context.close()
        await browser.close()

    print("\nCAPTURE COMPLETE")
    print("States:", len(states))
    print("Network resources:", len(resources))
    print("Saved:", OUT)

asyncio.run(main())
