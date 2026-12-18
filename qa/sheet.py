#!/usr/bin/env python3
"""Contact sheet of screenshots matching a glob. Usage: sheet.py out.jpg 'glob' [cols] [thumb_w]"""
import glob, sys
from PIL import Image
out, pat = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
tw = int(sys.argv[4]) if len(sys.argv) > 4 else 220
fs = sorted(glob.glob(pat))
ims = [Image.open(f).convert('RGB') for f in fs]
th = max(int(i.height * tw / i.width) for i in ims)
rows = (len(ims) + cols - 1) // cols
sh = Image.new('RGB', (cols * (tw + 6), rows * (th + 6)), (40, 40, 40))
for k, im in enumerate(ims):
    im = im.resize((tw, int(im.height * tw / im.width)), Image.LANCZOS)
    sh.paste(im, ((k % cols) * (tw + 6) + 3, (k // cols) * (th + 6) + 3))
sh.save(out, quality=80)
print(len(fs), 'frames ->', out, sh.size)
