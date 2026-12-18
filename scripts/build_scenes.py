#!/usr/bin/env python3
"""Turns reference/dump2/*.json (measured leaf-level geometry of the original site) into compact scene files
src/scenes/<route>-<width>.json consumed by src/components/SceneView.tsx.

Canva's own chrome (the 'Terms & Support / Designed with Canva' bar and its modals) is dropped; hidden rows are dropped.
Fonts are mapped from Canva's family ids to local CSS family keys.
Run: .venv/bin/python scripts/build_scenes.py
"""
import json, re, glob, os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FAM = {'YACgEXvxf8Q_0': 'lora', 'YAFyMaxWnZU_0': 'grandi', 'YAGL3ik3iNM_0': 'abramo', 'YAFdJsjwyrY_0': 'rox', 'YAHNdeyTR68_0': 'body', 'YAFcfmHaXZk_0': 'msans'}
EXT = {p.stem: p.suffix for p in (ROOT / 'public/assets/original').iterdir()}
r1 = lambda v: round(v * 10) / 10 if isinstance(v, (int, float)) else v


def keep(r, sh, ch):
    if r['k'] == 'ctl' and 'canva.com' in (r.get('href') or ''):
        return False
    if r['k'] == 'ctl' and r['tag'] == 'BUTTON':
        return False
    if r.get('o', 1) < 0.02 and r['k'] != 'svg':
        return False
    if r['k'] == 'txt' and r['ff'].startswith('-apple-system'):
        return False
    if r['k'] in ('box', 'ctl', 'svg') and r['y'] >= sh - 40 and r['x'] < 400 and r['h'] <= 40 and r['k'] != 'svg':
        return False                       # Canva footer bar buttons
    if r['k'] == 'box' and r.get('bgc') == 'rgb(0, 0, 0)' and r['h'] <= 40 and r['y'] >= sh - 40:
        return False
    if r['k'] == 'svg' and r['y'] >= sh - 60 and r['w'] > 0:
        return False
    if r['k'] == 'box' and r.get('bgc') == 'rgba(14, 19, 24, 0.45)':
        return False
    return True


SCROLLER = {}


def scroller_clip(cl):
    """The capture counts the scroll container's own viewport as a clip; it is not part of the design."""
    if not cl: return None
    w, ch = SCROLLER['w'], SCROLLER['ch']
    if cl[0] <= 1 and cl[1] <= 1 and abs(cl[2] - w) <= 2 and abs(cl[3] - ch) <= 2: return None
    cl = list(cl)
    if abs(cl[3] - ch) <= 2: cl[3] = 99999    # bottom edge comes from the scroll container, not the design
    if cl[0] <= 1 and abs(cl[2] - w) <= 2 and cl[3] >= 99999: return None
    return cl


def conv(r):
    r = {**r, 'clip': scroller_clip(r.get('clip'))}
    k = r['k']
    o = round(r.get('o', 1), 3)
    if k == 'txt':
        sc = r['sc']
        d = {'k': 't', 'x': r1(r['x']), 'y': r1(r['y']), 'w': r1(r['w']), 'h': r1(r['h']), 's': r['text'], 'f': FAM.get(r['ff'], 'lora'), 'z': round(r['fs'] * sc, 3), 'c': r['col'], 'o': o}
        if r['fw'] != '400': d['b'] = r['fw']
        if r['fst'] == 'italic': d['i'] = 1
        if r['ls']: d['l'] = round(r['ls'] * sc, 3)
        if abs(r['ang']) > 0.05: d['r'] = r['ang']
        if r.get('td'): d['u'] = 1
        if r.get('ts'): d['ts'] = r['ts']
        if r['ta'] in ('center', 'right'): d['a'] = r['ta']
        return d
    if k == 'img':
        h = r['src'].split('.')[0]
        d = {'k': 'i', 'x': r1(r['x']), 'y': r1(r['y']), 'w': r1(r['w']), 'h': r1(r['h']), 'h5': h, 'e': EXT.get(h, '.webp'), 'W': r1(r['ow'] * r['sc']), 'H': r1(r['oh'] * r['sc']), 'o': o}
        if abs(r['ang']) > 0.05: d['r'] = r['ang']
        if r.get('clip'): d['cl'] = r['clip']
        if r.get('cp'): d['cp'] = {**r['cp']}
        if r.get('mask'): d['m'] = r['mask']
        if r.get('rad'): d['d'] = r['rad']
        if r.get('filter'): d['fi'] = r['filter']
        return d
    if k == 'box':
        d = {'k': 'b', 'x': r1(r['x']), 'y': r1(r['y']), 'w': r1(r['w']), 'h': r1(r['h']), 'o': o}
        if r['bgc'] != 'rgba(0, 0, 0, 0)': d['bg'] = r['bgc']
        if r.get('bgi'): d['bi'] = r['bgi']
        if r['rad'] != '0px': d['d'] = r['rad']
        if r.get('bd'): d['bd'] = r['bd']
        if r.get('bs'): d['bs'] = r['bs']
        if r.get('clip'): d['cl'] = r['clip']
        if r.get('cp'): d['cp'] = r['cp']
        return d
    if k == 'svg':
        d = {'k': 's', 'x': r1(r['x']), 'y': r1(r['y']), 'w': r1(r['w']), 'h': r1(r['h']), 'html': r['html'], 'c': r['col'], 'fl': r['fill'], 'o': o}
        if r.get('clip'): d['cl'] = r['clip']
        return d
    if k == 'iframe':
        return {'k': 'f', 'x': r1(r['x']), 'y': r1(r['y']), 'w': r1(r['w']), 'h': r1(r['h']), 'src': 'tickcounter' if 'tickcounter' in r['src'] else 'form'}
    if k == 'ctl':
        d = {'k': 'c', 'x': r1(r['x']), 'y': r1(r['y']), 'w': r1(r['w']), 'h': r1(r['h']), 'tag': r['tag']}
        for a, b in (('href', 'href'), ('type', 'type'), ('ph', 'ph'), ('name', 'name'), ('id', 'id'), ('aria', 'aria')):
            if r.get(a): d[b] = r[a]
        return d


def main():
    index = {}
    for f in sorted(glob.glob(str(ROOT / 'reference/dump2/*.json'))):
        name = os.path.basename(f)[:-5]
        vp, route = name.split('-', 1)
        w, h = map(int, vp.split('x'))
        d = json.load(open(f))
        sc = d['scroller'] or {'h': h, 'ch': h, 'top': 0}
        sh = sc['h']
        SCROLLER.update(w=w, ch=sc['ch'])
        rows = [conv(r) for r in d['rows'] if keep(r, sh, sc['ch'])]
        rows = [r for r in rows if r]
        # content height excludes Canva's 35px footer bar
        scene = {'w': w, 'vh': h, 'h': sh if route == 'home' else sh - 35, 'top': sc['top'], 'ch': sc['ch'], 'rows': rows}
        out = ROOT / 'src' / 'scenes' / f'{route}-{w}.json'
        out.write_text(json.dumps(scene, separators=(',', ':')))
        index.setdefault(route, []).append(w)
        print(f'{route:9s} {w:5d}  rows {len(rows):4d}  {out.stat().st_size // 1024:4d} KB  h={scene["h"]}')
    lines = ['// generated by scripts/build_scenes.py', 'export const SAMPLE_WIDTHS = [320, 390, 768, 1280, 1440, 1920] as const', 'export type Route = \'home\' | \'our-story\' | \'details\' | \'rsvp\'', 'export const loaders: Record<string, () => Promise<{ default: any }>> = {']
    for route, ws in sorted(index.items()):
        for w in sorted(ws): lines.append(f"  '{route}-{w}': () => import('./{route}-{w}.json'),")
    lines.append('}')
    (ROOT / 'src' / 'scenes' / 'index.ts').write_text('\n'.join(lines) + '\n')


if __name__ == '__main__':
    main()
