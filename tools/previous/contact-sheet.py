from PIL import Image, ImageOps, ImageDraw
from pathlib import Path

files = sorted(
    Path("reference/screenshots/desktop").glob("*.png")
)

if not files:
    raise SystemExit("No desktop screenshots found")

W, H = 480, 334
COLS = 3
ROWS = (len(files) + COLS - 1) // COLS

sheet = Image.new(
    "RGB",
    (COLS * W, ROWS * (H + 30)),
    "#151515"
)

draw = ImageDraw.Draw(sheet)

for i, file in enumerate(files):

    image = Image.open(file).convert("RGB")
    image = ImageOps.contain(image, (W, H))

    x = (i % COLS) * W
    y = (i // COLS) * (H + 30)

    sheet.paste(image, (x, y))

    draw.text(
        (x + 10, y + H + 7),
        file.stem,
        fill="white"
    )

output = Path("reports/desktop-contact.jpg")

sheet.save(output, quality=94)

print("Saved:", output)
