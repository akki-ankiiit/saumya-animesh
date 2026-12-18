from PIL import Image, ImageOps, ImageDraw
from pathlib import Path

files = sorted(
    Path("reference/screenshots/mobile").glob("*.png")
)

if not files:
    raise SystemExit("No mobile screenshots found")

W, H = 260, 562
COLS = 4
ROWS = (len(files) + COLS - 1) // COLS

sheet = Image.new(
    "RGB",
    (COLS * W, ROWS * (H + 28)),
    "#242424"
)

draw = ImageDraw.Draw(sheet)

for i, file in enumerate(files):

    with Image.open(file) as original:

        image = ImageOps.contain(
            original.convert("RGB"),
            (W, H)
        )

        x = (i % COLS) * W
        y = (i // COLS) * (H + 28)

        sheet.paste(image, (x, y))

        draw.text(
            (x + 8, y + H + 7),
            file.stem,
            fill="white"
        )

sheet.save("reports/mobile-contact.jpg", quality=95)

print("Saved: reports/mobile-contact.jpg")
