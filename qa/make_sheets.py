#!/usr/bin/env python3
"""Builds the visual-comparison contact sheets from captured frames and states."""
from PIL import Image, ImageDraw
import numpy as np, os
T = os.environ.get('FRAMES', '')
ref = [f'{T}/a_{int(i):03d}.png' for i in np.linspace(86, 128, 12)]
before = [f'qa/screenshots/frame-390-{i:02d}.png' for i in (0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 16)]
idx = (0, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 16)
rows = (('REFERENCE (video frames)', ref), ('BEFORE (commit 50a7d2d)', before),
        ('AFTER (Chromium)', [f'qa/screenshots/final390-{i:02d}.png' for i in idx]),
        ('AFTER (Playwright WebKit)', [f'qa/screenshots/finalw390-{i:02d}.png' for i in idx]))
w = 150; h = int(844 * w / 390)
sh = Image.new('RGB', (12 * (w + 4), len(rows) * (h + 4)), (25, 25, 25)); d = ImageDraw.Draw(sh)
for r, (lab, fs) in enumerate(rows):
    for i, f in enumerate(fs):
        sh.paste(Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS), (i * (w + 4), r * (h + 4)))
    d.rectangle((0, r * (h + 4), 190, r * (h + 4) + 14), fill=(0, 0, 0)); d.text((3, r * (h + 4) + 2), lab, fill=(255, 255, 0))
sh.save('qa/visual-comparison/opening-frames-ref-before-after.jpg', quality=84)

def grid(prefix, vw, vh, w, out, cols=6):
    fs = [f'qa/screenshots/{prefix}-{i:02d}.png' for i in idx]; h = int(vh * w / vw); r_ = (len(fs) + cols - 1) // cols
    s = Image.new('RGB', (cols * (w + 4), r_ * (h + 4)), (25, 25, 25))
    for i, f in enumerate(fs): s.paste(Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS), ((i % cols) * (w + 4), (i // cols) * (h + 4)))
    s.save(out, quality=84)
grid('final1440', 1440, 900, 300, 'qa/visual-comparison/opening-frames-1440.jpg')
grid('final320', 320, 568, 150, 'qa/visual-comparison/opening-frames-320.jpg', cols=12)

S = 'qa/visual-comparison/after/'
st = ['1-closed', '2-opened', '3-story-top', '4-story-mid', '5-details-top', '6-details-mid', '7-rsvp-top', '8-rsvp-form']
for vp, w in (('1920x1080', 440), ('1440x900', 440), ('1280x800', 440), ('768x1024', 230), ('390x844', 230), ('320x568', 230)):
    ims = [Image.open(f'{S}{vp}-{s}.png').convert('RGB') for s in st]; h = int(ims[0].height * w / ims[0].width); cols = 4 if w > 400 else 8
    r_ = (len(ims) + cols - 1) // cols; s = Image.new('RGB', (cols * (w + 4), r_ * (h + 4)), (25, 25, 25))
    for i, im in enumerate(ims): s.paste(im.resize((w, h), Image.LANCZOS), ((i % cols) * (w + 4), (i // cols) * (h + 4)))
    s.save(f'qa/visual-comparison/responsive-{vp}.jpg', quality=82)

def ba(vp, w, out):
    sts = ['1-closed', '2-opened', '3-story-top', '5-details-top', '7-rsvp-top', '8-rsvp-form']
    im0 = Image.open(f'qa/visual-comparison/before/{vp}-1-closed.png'); h = int(im0.height * w / im0.width)
    s = Image.new('RGB', (len(sts) * (w + 4), 2 * (h + 4)), (25, 25, 25)); d = ImageDraw.Draw(s)
    for r, (lab, d_) in enumerate((('BEFORE', 'before'), ('AFTER', 'after'))):
        for i, k in enumerate(sts): s.paste(Image.open(f'qa/visual-comparison/{d_}/{vp}-{k}.png').convert('RGB').resize((w, h), Image.LANCZOS), (i * (w + 4), r * (h + 4)))
        d.rectangle((0, r * (h + 4), 60, r * (h + 4) + 14), fill=(0, 0, 0)); d.text((3, r * (h + 4) + 2), lab, fill=(255, 255, 0))
    s.save(out, quality=84)
for vp, w in (('390x844', 300), ('320x568', 300), ('768x1024', 300), ('1440x900', 480), ('1280x800', 480), ('1920x1080', 480)):
    ba(vp, w, f'qa/visual-comparison/before-after-{vp}.jpg')
print('sheets done')
