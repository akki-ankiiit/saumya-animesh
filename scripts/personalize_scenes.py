#!/usr/bin/env python3
"""Rewrites the measured scene JSON (scripts/scenes-orig -> src/scenes) with the Saumya & Animesh content.

Layout, fonts, colours, artwork and animation are untouched: only text strings and photographs are swapped.
Run:  python3 scripts/personalize_scenes.py
"""
import copy, json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _units import units  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(__file__).parent / 'scenes-orig'
OUT = ROOT / 'src' / 'scenes'
WIDTHS = [320, 390, 768, 1280, 1440, 1920]
PH = '/assets/photographs/saumya-animesh/'
MAP = 'https://maps.app.goo.gl/gKgmH5heS2ksLBst8'
RSVP_HREF = '#page-PBZ59R65nn7kD4Hc'

_fh = Path(__file__).parent / 'form-heights.json'
FORM_H = json.load(open(_fh)) if _fh.exists() else {}

BY_PREFIX = {
    '435402e5': (PH + '07-envelope-couple.webp', '45% 30%', 'Saumya and Animesh walking arm in arm, smiling at each other'),
    '63ea8840': (PH + '07-envelope-couple.webp', '45% 30%', 'Saumya and Animesh walking arm in arm, smiling at each other'),
    'fb483e78': (PH + '02-save-the-date.webp', '48% 60%', 'Saumya and Animesh in traditional attire beside a railing'),
    '9fefb': (PH + '03-traditional-portrait.webp', '50% 62%', 'Saumya and Animesh standing outdoors in traditional attire'),
    '1dff0636': (PH + '04-garden-together.webp', '50% 62%', 'Saumya and Animesh together on a garden path'),
    'cc385da1': (PH + '06-romantic-evening.webp', '50% 22%', 'An intimate formal portrait of Saumya and Animesh'),
}


def photo_for(h5):
    return next((v for k, v in BY_PREFIX.items() if h5.startswith(k)), None)


def put(rows, i, text, W, allowed=None):
    r = rows[i]
    allowed = allowed or 0.88 * W
    est = r['w'] * max(len(l) for l in text.split('\n')) / max(len(r['s']), 1)
    if est > allowed:
        r['z'] = round(r['z'] * allowed / est, 3)
    r['s'] = text
    if 'r' not in r:
        r['m'] = round(r['x'] + r['w'] / 2, 2)


def collapse_letters(rows, idx, text, W, lt=False):
    first, last = rows[idx[0]], rows[idx[-1]]
    cx = ((first['x'] + first['w'] / 2) + (last['x'] + last['w'] / 2)) / 2
    cy = ((first['y'] + first['h'] / 2) + (last['y'] + last['h'] / 2)) / 2
    if 'r' in first:
        span = ((last['x'] - first['x']) ** 2 + (last['y'] - first['y']) ** 2) ** 0.5 + (first['w'] + last['w']) / 2
    else:
        span = max(rows[k]['x'] + rows[k]['w'] for k in idx) - min(rows[k]['x'] for k in idx)
    n = copy.deepcopy(first)
    est = span * len(text.replace(' ', '')) / max(len(idx), 1)
    cap = min(0.7 * W, span * 1.02)
    if est > cap:
        n['z'] = round(n['z'] * cap / est, 3)
    n['s'] = text
    n['w'] = round(span, 2)
    n['x'] = round(cx - span / 2, 2)
    if 'r' in first:
        n['y'] = round(cy - n['h'] / 2, 2)
    else:
        n['m'] = round(cx, 2)
    if lt:
        n['lt'] = 1
    return n


def para(rows, idx, text, width=None, cx=None):
    rs = [rows[k] for k in idx]
    first = min(rs, key=lambda r: (r['y'], r['x']))
    minx = min(r['x'] for r in rs)
    maxx = max(r['x'] + r['w'] for r in rs)
    ys = sorted({round(r['y'], 1) for r in rs})
    diffs = [b - a for a, b in zip(ys, ys[1:]) if b - a > 2]
    lh = min(diffs) if diffs else first['h']
    n = copy.deepcopy(first)
    w = width or (maxx - minx) * 1.12
    c = cx if cx is not None else (minx + maxx) / 2
    n.update(s=text, p=1, lh=round(lh, 2), w=round(w, 2), x=round(c - w / 2, 2), y=first['y'], a='center')
    n.pop('m', None)
    return n


def insert_space(d, at, delta):
    for r in d['rows']:
        cl = r.get('cl')
        if r['y'] >= at:
            r['y'] = round(r['y'] + delta, 2)
            if cl:
                cl[1] += delta
                cl[3] += delta
            if r.get('cp'):
                r['cp']['y'] += delta
        elif r['y'] + r['h'] > at:
            r['h'] = round(r['h'] + delta, 2)
            if cl and cl[3] > at:
                cl[3] += delta
    d['h'] = round(d['h'] + delta, 2)


HOME_B = {'SL': 'SA', 'YOU ARE INVITED': 'SAUMYA & ANIMESH'}
HOME_L = {'tocelebrateourlove': 'your RSVP, please'}

STORY_L = {'SavetheDate': 'Save the Date', '27.11.2027': '23 & 24 Jan'}
STORY_B = {
    'Sophy and Lucas': 'Saumya and Animesh', 'THIS IS WHERE': 'HI! WE ARE', 'OUR LOVE': 'SAUMYA & ANIMESH',
    'begins': 'getting married', 'SL': 'SA', 'Our Next Chapter Begins In': 'Mark Your Calendar',
    '27.11.2027': '23rd & 24th January', 'love you': 'see you', 'forever': 'there!', 'began in Central Park.': 'of celebration',
}
STORY_LINES = {'OUR / STORY': ['TWO', 'DAYS']}
STORY_PARA_START = {
    'Through laughter': 'This is not an official invitation, but to get your RSVP for our wedding in Bilaspur, on 23rd & 24th January.',
    'Every conversation': 'Kindly provide your availability for the 23rd and 24th January.',
    'Now, we want': 'Knowing your schedule will help us do all the necessary bookings for you.\n\nGrand Lotus, Bilaspur',
}
STORY_CLUSTERS = [
    '23rd January\nMorning \u00b7 Haldi & Pool Party',
    '23rd January\nEvening \u00b7 Sangeet & After Party',
    '24th January\nMorning \u00b7 Pheras',
    '24th January\nEvening \u00b7 Reception',
    'Grand Lotus, Bilaspur\n\nExact addresses and timings will follow with the official invitation.',
    'We would love to see you there!',
]

DETAILS_B = {
    'SATURDAY, 27 NOVEMBER 2027': '23rd & 24th JANUARY', 'CEREMONY': '23rd JAN', 'RECEPTION': '24th JAN',
    '5.00 - 6.00 PM': 'Day one', '6.00 - 11.00 PM': 'Day two', 'St.Thomas Church': 'Grand Lotus',
    'DRESS': 'RSVP', 'code': 'now', 'Black Tie Attire': 'Grand Lotus, Bilaspur', 'Registry': 'RSVP',
    'GIFT': 'SEE YOU', 'registry': 'there!', 'WHERE': 'THE', 'TO STAY': 'VENUE', 'Park Lane New York': 'Stay & Travel',
}
DETAILS_LINES = {
    '1 West 53rd Street / New York, NY 10019': ['Bilaspur', 'Details to follow'],
    '768 Fifth Avenue / New York, New York / 10019': ['Bilaspur', 'Details to follow', ''],
    '768 Fifth Avenue / Our celebration venue': ['Bilaspur', '23rd & 24th January'],
    '36 Central Park South / Just steps from Central Park': ['Details to follow', 'with the official invitation'],
}
DETAILS_PARA_START = {
    'We kindly invite': 'Kindly provide your availability for the 23rd and 24th January.',
    'Wear something': 'Knowing your schedule will help us do all the necessary bookings for you.',
    'Your presence is the greatest': 'Thank you for telling us when you can celebrate with us. We would love to see you there!',
    'Fifth Avenue Bank': 'Grand Lotus, Bilaspur\n23rd & 24th January\nDetails to follow',
    'For those joining': 'Both days will be celebrated at Grand Lotus in Bilaspur. The exact address and timings will follow.',
    'We\u2019ve selected these two': 'Tell us about any accommodation needs when you RSVP.',
}
SLOTS = [
    ('Haldi &\nPool Party', '23rd Jan\nMorning'), ('Sangeet &\nAfter Party', '23rd Jan\nEvening'),
    ('Pheras', '24th Jan\nMorning'), ('Reception', '24th Jan\nEvening'),
    ('Venue', 'Grand Lotus'), ('Official\ninvitation', 'To follow'),
    ('RSVP', 'Both days'), ('See you', 'there!'),
]
TL_NAMES = {'Ceremony', 'Cocktails', 'Photos', 'Dinner', 'First Dance', 'Cake cutting', 'Party', 'Farewell'}

RSVP_LINES = {'BY OCTOBER 1st, 2027 / We\u2019d love to celebrate with you.': ['FOR 23rd & 24th JANUARY', 'We would love to see you there!']}
RSVP_L = {'SophyandLucas': 'Saumya and Animesh'}
FAQ = [
    ('CAN I BRING', 'WHAT IS THIS?', 'This is a pre-invitation to collect your availability. The official invitation will follow.'),
    ('ARE CHILDREN', 'WHEN IS THE WEDDING?', '23rd and 24th January, with four events: Haldi & Pool Party, Sangeet & After Party, Pheras and Reception.'),
    ('WHAT SHOULD', 'WHERE WILL IT BE?', 'Grand Lotus, Bilaspur. The exact address and timings will follow with the official invitation.'),
    ('WHERE WILL THE CEREMONY', 'WHY DO YOU NEED MY AVAILABILITY?', 'Knowing your schedule will help us do all the necessary bookings for you.'),
]


def apply_units(d, route, W):
    rows = d['rows']
    repl = {}

    def do(u, new_rows):
        repl[u['idx'][0]] = (set(u['idx']), new_rows)

    hotel_btn = []
    for u in units(rows):
        idx, text = u['idx'], u['text']
        if u['kind'] == 'L':
            table = {'home': HOME_L, 'our-story': STORY_L, 'rsvp': RSVP_L}.get(route, {})
            if text in table:
                n = collapse_letters(rows, idx, table[text], W, lt=(route == 'home'))
                if route == 'our-story' and text == '27.11.2027':
                    n['z'] = round(n['z'] * 0.7, 3)
                do(u, [n])
            continue
        table = {'home': HOME_B, 'our-story': STORY_B, 'details': DETAILS_B}.get(route, {})
        lines_t = {'our-story': STORY_LINES, 'details': DETAILS_LINES, 'rsvp': RSVP_LINES}.get(route, {})
        para_t = {'our-story': STORY_PARA_START, 'details': DETAILS_PARA_START}.get(route, {})
        if text in lines_t:
            new = []
            for n, k in enumerate(idx):
                r = copy.deepcopy(rows[k])
                if n < len(lines_t[text]):
                    put([r], 0, lines_t[text][n], W, 0.9 * W)
                new.append(r)
            do(u, new)
        elif text == 'View Hotel':
            hotel_btn.append(u)
        elif any(text.startswith(k) for k in para_t):
            hit = next(v for k, v in para_t.items() if text.startswith(k))
            do(u, [para(rows, idx, hit)])
        elif text in table or (route == 'details' and text == 'The Plaza Hotel'):
            r = copy.deepcopy(rows[idx[0]])
            put([r], 0, table.get(text, 'Grand Lotus'), W, 0.9 * W if route != 'details' else None)
            do(u, [r])
    hotel_btn.sort(key=lambda u: rows[u['idx'][0]]['y'])
    for u, t in zip(hotel_btn, ['View Map', 'Reply Now']):
        r = copy.deepcopy(rows[u['idx'][0]])
        put([r], 0, t, W)
        do(u, [r])
    return repl


def finish(rows, repl):
    drop = set().union(*[v[0] for v in repl.values()]) if repl else set()
    out = []
    for i, r in enumerate(rows):
        if i in repl:
            out.extend(repl[i][1])
        elif i not in drop:
            out.append(r)
    return out


def story_clusters(d, W):
    rows = d['rows']
    first = next(r for r in rows if r['k'] == 't' and r['s'].startswith('He already knew'))
    idx = [i for i, r in enumerate(rows) if r['k'] == 't' and r['f'] == 'body' and r['z'] == first['z'] and r['y'] >= first['y'] - 1 and len(r['s']) > 1]
    idx.sort(key=lambda k: (rows[k]['y'], rows[k]['x']))
    ys = [rows[k]['y'] for k in idx]
    pitch = min(b - a for a, b in zip(ys, ys[1:]) if b - a > 2)
    groups = [[idx[0]]]
    for a, b in zip(idx, idx[1:]):
        if rows[b]['y'] - rows[a]['y'] > 1.7 * pitch:
            groups.append([b])
        else:
            groups[-1].append(b)
    if len(groups) != len(STORY_CLUSTERS):
        print('WARN our-story clusters', W, len(groups))
    minx = min(rows[k]['x'] for k in idx)
    maxx = max(rows[k]['x'] + rows[k]['w'] for k in idx)
    width, cx = (maxx - minx) * 1.1, (minx + maxx) / 2
    return {min(g): (set(g), [para(rows, g, t, width, cx)]) for g, t in zip(groups, STORY_CLUSTERS)}


def timeline(d, W):
    rows = d['rows']
    names = [i for i, r in enumerate(rows) if r['k'] == 't' and r['s'] in TL_NAMES and r['y'] > 0]
    times = [i for i, r in enumerate(rows) if r['k'] == 't' and re.fullmatch(r'\d+:\d\d pm', r['s'])]
    assert len(names) == 8 and len(times) == 8, (W, len(names), len(times))
    pair, free = [], set(times)
    for n in names:
        rn = rows[n]
        t = min(free, key=lambda k: abs(rows[k]['y'] - rn['y'] - 21) + abs((rows[k]['x'] + rows[k]['w'] / 2) - (rn['x'] + rn['w'] / 2)))
        free.discard(t)
        pair.append((n, t))
    pair.sort(key=lambda p: (round(rows[p[0]]['y'] / 60), rows[p[0]]['x']))
    allowed = max(0.15 * W, 90)
    for (n, t), (name, tm) in zip(pair, SLOTS):
        rn, rt = rows[n], rows[t]
        lines = name.count('\n') + 1
        put(rows, n, name, W, allowed)
        put(rows, t, tm, W, allowed * 1.15)
        if lines > 1:
            rt['y'] = round(rt['y'] + rn['h'] * (lines - 1), 2)


def faq(d, W):
    rows = d['rows']
    start = next(i for i, r in enumerate(rows) if r['k'] == 't' and r['s'].startswith('CAN I BRING'))
    end = next(i for i, r in enumerate(rows) if r['k'] == 't' and r['s'] == 'W' and r['y'] > rows[start]['y'])
    region = [k for k in range(start, end) if rows[k]['k'] == 't']
    heads = [next(k for k in region if rows[k]['s'].startswith(f)) for f, _, _ in FAQ]
    minx = min(rows[k]['x'] for k in region)
    maxx = max(rows[k]['x'] + rows[k]['w'] for k in region)
    width, cx = (maxx - minx) * 1.1, (minx + maxx) / 2
    repl, bounds = {}, heads + [end]
    for n, (_, q, a) in enumerate(FAQ):
        grp = [k for k in region if bounds[n] <= k < bounds[n + 1]]
        qrows = []
        for k in grp:
            if rows[k]['s'] != rows[k]['s'].upper():
                break
            qrows.append(k)
        arows = grp[len(qrows):]
        repl[qrows[0]] = (set(qrows), [para(rows, qrows, q, width, cx)])
        repl[arows[0]] = (set(arows), [para(rows, arows, a, width, cx)])
    return repl


def photos(d):
    for r in d['rows']:
        if r['k'] == 'i':
            p = photo_for(r['h5'])
            if p:
                r['u'], r['op'], r['al'] = p
                r.pop('fi', None)


def links(d, route):
    if route != 'details':
        return
    for r in d['rows']:
        h = r.get('href') if r['k'] == 'c' else None
        if h and ('maps.app.goo.gl' in h or 'theplazany' in h):
            r['href'] = MAP
        elif h and 'parklane' in h:
            r['href'] = RSVP_HREF


def gallery(d, W):
    old_h = d['h']
    iw = round(min(0.3 * W, 433) if W >= 768 else 0.6 * W, 1)
    ih = round(iw * 1.5, 1)
    insert_space(d, old_h - 1, round(10 + ih + 90))
    d['rows'].append({'k': 'i', 'x': round((W - iw) / 2, 1), 'y': old_h + 10, 'w': iw, 'h': ih, 'h5': 'gallery', 'e': '', 'W': iw, 'H': ih, 'u': PH + '05-evening-portrait.webp', 'op': '50% 58%', 'al': 'Saumya and Animesh in formal attire against curtains', 'o': 1})


def build(route, W):
    d = json.load(open(SRC / f'{route}-{W}.json'))
    rows = d['rows']
    repl = apply_units(d, route, W)
    if route == 'our-story':
        repl.update(story_clusters(d, W))
    if route == 'details':
        timeline(d, W)
    if route == 'rsvp':
        repl.update(faq(d, W))
    d['rows'] = finish(rows, repl)
    photos(d)
    links(d, route)
    if route == 'our-story':
        gallery(d, W)
    if route == 'rsvp' and str(W) in FORM_H:
        fr = next(r for r in d['rows'] if r['k'] == 'f')
        delta = FORM_H[str(W)] - fr['h']
        if delta > 0:
            insert_space(d, fr['y'] + fr['h'] + 0.01, delta)
            fr['h'] = round(fr['h'] + delta, 2)
    return d


if __name__ == '__main__':
    for route in ['home', 'our-story', 'details', 'rsvp']:
        for W in WIDTHS:
            (OUT / f'{route}-{W}.json').write_text(json.dumps(build(route, W), separators=(',', ':'), ensure_ascii=False))
    print('ok')
