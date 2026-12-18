from PIL import Image, ImageDraw, ImageOps
from pathlib import Path

files = sorted(
    Path("reference/assets/images").glob("*.png")
)

if not files:
    raise SystemExit("No images found")

W, H = 600, 450

sheet = Image.new(
    "RGB",
    (W * 2, (H + 45) * ((len(files) + 1) // 2)),
    "#e9e5de"
)

draw = ImageDraw.Draw(sheet)

for i, file in enumerate(files):

    with Image.open(file) as original:

        image = ImageOps.contain(
            original.convert("RGBA"), (W - 20, H - 20)
        )

        x = (i % 2) * W
        y = (i // 2) * (H + 45)

        sheet.paste(
            image,
            (
                x + (W - image.width) // 2,
                y + (H - image.height) // 2
            ),
            image
        )

        draw.text(
            (x + 10, y + H),
            file.stem[:16],
            fill="black"
        )

        draw.text(
            (x + 10, y + H + 18),
            str(original.size),
            fill="black"
        )

sheet.save("reports/asset-contact.jpg", quality=95)

print("Saved: reports/asset-contact.jpg")
