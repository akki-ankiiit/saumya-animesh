#!/usr/bin/env python3
"""Prints, per timestamp, card / photo / lettering / date offsets relative to the card (should stay constant)."""
import json, sys
W = sys.argv[1] if len(sys.argv) > 1 else '1440'
d = sys.argv[2] if len(sys.argv) > 2 else 'qa/opening-track'
for which in ('orig', 'local'):
    fr = json.load(open(f'{d}/{which}-{W}.json'))
    print(f'== {which} {W}')
    print(' t(ms)  card.y  photo-card  S-card   date-card  op(card photo S)  pocket.y  clips(card)')
    for f in fr:
        c, p, s, dt = f.get('card'), f.get('photo'), f.get('saveS'), f.get('date2')
        if not c: print(f"{f['t']:5d}  (no card yet) path={f['path']}"); continue
        cy = c['box'][1]
        rel = lambda e: f"{e['box'][1]-cy:8.1f}" if e else '     n/a'
        print(f"{f['t']:5d} {cy:7.1f} {rel(p)} {rel(s)} {rel(dt)}   {c['op']:.2f} {p['op'] if p else '-'} {s['op'] if s else '-'}   {f['pocket']['box'][1] if f.get('pocket') else '-'}  {f.get('cardClips','')[:1]}")
