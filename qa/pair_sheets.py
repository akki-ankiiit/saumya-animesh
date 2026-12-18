#!/usr/bin/env python3
"""Pairs reference captures (top row) with our captures (bottom row) per viewport.
Usage: pair_sheets.py <ours_dir> <out_dir> [tag]"""
import sys, os, glob
from PIL import Image, ImageDraw
ours, out = sys.argv[1], sys.argv[2]
tag = sys.argv[3] if len(sys.argv) > 3 else 'pair'
R = 'reference/screenshots'
FR = os.environ.get('FRAMES', '')
def first(*c):
    for p in c:
        if p and os.path.exists(p): return p
def ref_set(dev):
    a = f'{R}/additional/{dev}'
    def pick(d, *names):
        for n in names:
            for ext in ('jpg', 'png'):
                p = f'{a}/{d}/{n}.{ext}'
                if os.path.exists(p): return p
    opened = first(f'{FR}/a_108.png') if dev == 'mobile' else first(f'{R}/{dev}/scroll-01.png')
    return [f'{R}/{dev}/00-initial.png', opened, pick('our-story', '00'), pick('our-story', '03', '02'), pick('details', '00'),
            pick('details', '03', '02'), pick('rsvp', '00'), pick('rsvp', '02', '01')]
VPS = {'1920x1080': 'desktop', '1440x900': 'desktop', '1280x800': 'laptop', '768x1024': 'tablet', '390x844': 'mobile', '320x568': 'mobile'}
STATES = ['1-closed', '2-opened', '3-story-top', '4-story-mid', '5-details-top', '6-details-mid', '7-rsvp-top', '8-rsvp-form']
os.makedirs(out, exist_ok=True)
for vp, dev in VPS.items():
    refs = ref_set(dev)
    mine = [f'{ours}/{vp}-{s}.png' for s in STATES]
    cell_h = 520
    row = []
    for rp, mp in zip(refs, mine):
        pair = []
        for p in (rp, mp):
            im = Image.open(p).convert('RGB') if p and os.path.exists(p) else Image.new('RGB', (300, 300), (60, 60, 60))
            pair.append(im.resize((int(im.width * cell_h / im.height), cell_h)))
        row.append(pair)
    W = [max(a.width, b.width) for a, b in row]
    sheet = Image.new('RGB', (sum(W) + 6 * len(W), 2 * cell_h + 14), (30, 30, 30))
    x = 3
    for (a, b), w in zip(row, W):
        sheet.paste(a, (x, 3)); sheet.paste(b, (x, cell_h + 9)); x += w + 6
    d = ImageDraw.Draw(sheet); d.text((8, 6), f'REFERENCE ({dev})', fill=(255, 255, 0)); d.text((8, cell_h + 12), f'OURS {vp}', fill=(0, 255, 255))
    sheet.save(f'{out}/{tag}-{vp}.jpg', quality=78)
    print(vp, sheet.size)
