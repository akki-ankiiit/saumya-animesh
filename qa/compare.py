#!/usr/bin/env python3
"""Visual fidelity: reference screenshots vs reconstruction at identical viewport and scroll offset.
Per pair: unmasked SSIM (grayscale), masked SSIM (Canva footer bar + live countdown + RSVP/embedded frames excluded),
mean colour difference (CIE76 dE over Lab), diff heatmap. Writes qa/visual-comparison/results.json and side-by-side sheets.
Usage: compare.py [vp] [route]
"""
import json, os, sys, glob
import numpy as np
from PIL import Image
from skimage.metrics import structural_similarity as ssim
from skimage.color import rgb2lab

ROOT = 'qa/visual-comparison/final'
os.makedirs(ROOT + '/pairs', exist_ok=True)
only_vp = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] != 'all' else None
only_route = sys.argv[2] if len(sys.argv) > 2 else None

def load(p): return np.asarray(Image.open(p).convert('RGB'), np.float32)

def heat(d):
    d = np.clip(d / 80.0, 0, 1)
    r = np.clip(d * 2, 0, 1); g = np.clip(d * 2 - 0.5, 0, 1) * (1 - d * 0.5); b = np.clip(1 - d * 2, 0, 1) * 0.4
    return (np.dstack([r, g, b]) * 255).astype(np.uint8)

results = []
for f in sorted(glob.glob('reference/dump2/*.json')):
    name = os.path.basename(f)[:-5]; vp, route = name.split('-', 1)
    if (only_vp and vp != only_vp) or (only_route and route != only_route): continue
    d = json.load(open(f)); w, h = map(int, vp.split('x')); sh = d['scroller']['h'] if d['scroller'] else h; ch = d['scroller']['ch'] if d['scroller'] else h
    top = d['scroller']['top'] if d['scroller'] else 0
    # live regions (scene coordinates): iframes
    frames = [r for r in d['rows'] if r['k'] == 'iframe']
    for s in d['shots']:
        y = s['y']; ref_p = s['file']; imp_p = f'{ROOT}/impl/{vp}/{route}-{y}.png'
        if not os.path.exists(imp_p) or not os.path.exists(ref_p): continue
        a, b = load(ref_p), load(imp_p)
        if a.shape != b.shape: b = np.asarray(Image.fromarray(b.astype(np.uint8)).resize((a.shape[1], a.shape[0])), np.float32)
        ga, gb = a @ [0.299, 0.587, 0.114], b @ [0.299, 0.587, 0.114]
        s_full, smap = ssim(ga, gb, data_range=255, win_size=7, full=True)
        mask = np.ones(ga.shape, bool)
        # Canva footer bar (35 px at the very end of the page): only visible in the last shot
        if y + ch >= sh - 36 and route != 'home': mask[-36:, :] = False
        for fr in frames:   # embedded frames render separate documents (countdown, RSVP form): reported separately
            y0, y1 = int(fr['y'] - y + top), int(fr['y'] + fr['h'] - y + top)
            x0, x1 = int(max(0, fr['x'])), int(min(w, fr['x'] + fr['w']))
            if y1 > 0 and y0 < h: mask[max(0, y0):min(h, y1), x0:x1] = False
        s_masked = float(smap[mask].mean())
        la, lb = rgb2lab(a / 255.0), rgb2lab(b / 255.0); de = np.sqrt(((la - lb) ** 2).sum(-1))
        rec = {'viewport': vp, 'route': route, 'scroll': y, 'ssim': round(float(s_full), 4), 'ssim_masked': round(s_masked, 4), 'mean_dE': round(float(de[mask].mean()), 2), 'masked_pixels_pct': round(100 * (1 - mask.mean()), 1)}
        results.append(rec)
        diff = np.abs(a - b).mean(-1)
        sheet = np.concatenate([a, b, heat(diff).astype(np.float32)], axis=1).astype(np.uint8)
        im = Image.fromarray(sheet); im.thumbnail((2400, 1200)); im.save(f'{ROOT}/pairs/{vp}-{route}-{y}.jpg', quality=70)
        print(f"{vp:10s} {route:9s} y={y:5d}  SSIM {s_full:.3f}  masked {s_masked:.3f}  dE {rec['mean_dE']:.2f}")
os.makedirs('qa/visual-comparison', exist_ok=True)
prev = []
if os.path.exists('qa/visual-comparison/results.json') and (only_vp or only_route):
    prev = [r for r in json.load(open('qa/visual-comparison/results.json'))['pairs'] if not ((not only_vp or r['viewport'] == only_vp) and (not only_route or r['route'] == only_route))]
allr = prev + results
summ = {}
for r in allr: summ.setdefault((r['viewport'], r['route']), []).append(r)
rows = [{'viewport': k[0], 'route': k[1], 'mean_ssim': round(float(np.mean([x['ssim'] for x in v])), 4), 'mean_ssim_masked': round(float(np.mean([x['ssim_masked'] for x in v])), 4), 'min_ssim_masked': round(float(np.min([x['ssim_masked'] for x in v])), 4), 'shots': len(v)} for k, v in sorted(summ.items())]
json.dump({'method': 'grayscale SSIM (win 7) on identical viewport + scroll offset; masked = excludes Canva footer bar and embedded iframes; dE = CIE76 over Lab', 'pairs': allr, 'summary': rows}, open('qa/visual-comparison/results.json', 'w'), indent=1)
print('overall mean SSIM %.4f  masked %.4f' % (np.mean([r['ssim'] for r in allr]), np.mean([r['ssim_masked'] for r in allr])))
