#!/usr/bin/env python3
"""Renders the invitation stationery as lit raster layers (original, procedural; nothing from the reference).

Outputs to public/assets/stationery/ (full size and -sm 1200 px variants):
  paper.webp          seamless ivory laid-paper tile
  emboss.webp         seamless embossed botanical overlay (alpha), used on paper surfaces
  env-back.webp       envelope interior (champagne lining with printed foliage, shadow under the flap)
  pocket.webp         envelope front: three folded panels, thickness, cast shadow, transparent V opening
  flap-front.webp     flap exterior
  flap-back.webp      flap lining
  card.webp           invitation card: cotton paper, deckled edge, debossed gold-foil double rule
  wax-seal.webp       Blender (Cycles) render of a blank seal with real contact shadow (monogram is live text)
  sprig.webp          gold-foil botanical divider
Run:  .venv/bin/python scripts/make_stationery.py [--seal]   (--seal re-renders the wax with Blender)
"""
import math
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "assets" / "stationery"
OUT.mkdir(parents=True, exist_ok=True)
CACHE = ROOT / ".cache"
CACHE.mkdir(exist_ok=True)
rng = np.random.default_rng(2027)

import os
VARIANT = os.environ.get("ENV_VARIANT", "")   # "portrait" renders the 1.2 : 1 envelope used on phones
W, H = (1200, 1000) if VARIANT == "portrait" else (1600, 1127)   # landscape envelope is 1.42 : 1
TIP_Y = round(H * 0.50)    # where the three front panels meet
FLAP_H = round(H * 0.535)  # flap overlaps the panel seam slightly
CARD_W, CARD_H = round(W * 0.86), round(H * 0.92)


# ---------------------------------------------------------------- helpers
def gblur(a, s, wrap=True):
    """Gaussian blur through the FFT. wrap=True is periodic (right for seamless tiles)."""
    if s <= 0:
        return a
    a = np.asarray(a, np.float32)
    pad = 0 if wrap else int(s * 3) + 1
    if pad:
        a = np.pad(a, pad, mode="reflect")
    h, w = a.shape
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.rfftfreq(w)[None, :]
    g = np.exp(-2 * (math.pi ** 2) * (s ** 2) * (fx ** 2 + fy ** 2)).astype(np.float32)
    o = np.fft.irfft2(np.fft.rfft2(a) * g, s=a.shape).astype(np.float32)
    return o[pad:-pad, pad:-pad] if pad else o


def smooth_noise(w, h, cell, seed):
    """Seamless value noise with the given feature size in px."""
    r = np.random.default_rng(seed)
    gw, gh = max(2, round(w / cell)), max(2, round(h / cell))
    g = r.random((gh, gw)).astype(np.float32)
    big = np.tile(g, (3, 3))
    im = Image.fromarray(big, "F").resize((w * 3, h * 3), Image.BICUBIC)
    return np.asarray(im, np.float32)[h:2 * h, w:2 * w]


def tile_to(tile, w, h, ox=0, oy=0):
    th, tw = tile.shape[:2]
    ys = (np.arange(h) + oy) % th
    xs = (np.arange(w) + ox) % tw
    return tile[np.ix_(ys, xs)]


def grad(h, wrap=False):
    if wrap:
        gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2
        gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
    else:
        gy, gx = np.gradient(h)
    return gx, gy


def shade(h, base, k=1.0, diff=0.55, spec=0.0, spec_pow=24, wrap=False, light=(-0.62, -0.66, 0.42)):
    """Lambert (+ optional Blinn) shading of a heightfield; flat surface returns `base` exactly."""
    gx, gy = grad(h, wrap)
    nx, ny, nz = -gx * k, -gy * k, np.ones_like(h)
    ln = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2)
    nx, ny, nz = nx / ln, ny / ln, nz / ln
    L = np.array(light, np.float32); L /= np.linalg.norm(L)
    r = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1.5) / L[2]
    base = np.asarray(base, np.float32)
    col = base[None, None, :] * (1 + diff * (r[..., None] - 1))
    if spec:
        Hh = L + np.array([0, 0, 1.0], np.float32); Hh /= np.linalg.norm(Hh)
        s = np.clip(nx * Hh[0] + ny * Hh[1] + nz * Hh[2], 0, 1) ** spec_pow
        col = col + (s * spec * 255)[..., None]
    return col


def yx(w, h):
    return np.mgrid[0:h, 0:w].astype(np.float32)


def poly_sd(P, pts):
    """Signed distance inside a convex polygon (positive inside, exact near the edges)."""
    cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
    best = None
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        ex, ey = b[0] - a[0], b[1] - a[1]
        ln = math.hypot(ex, ey)
        nx, ny = -ey / ln, ex / ln
        if nx * (cx - a[0]) + ny * (cy - a[1]) < 0:
            nx, ny = -nx, -ny
        d = nx * (P[1] - a[0]) + ny * (P[0] - a[1])
        best = d if best is None else np.minimum(best, d)
    return best


def aa(d):
    return np.clip(d + 0.5, 0, 1)


def bevel(d, width, thick):
    t = np.clip(d / width, 0, 1)
    return thick * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1))


def save_webp(path, arr, q=86, alpha=None, lossless=False, alpha_q=100):
    arr = np.clip(arr, 0, 255).astype(np.uint8)
    if alpha is not None:
        im = Image.fromarray(np.dstack([arr, (np.clip(alpha, 0, 1) * 255).astype(np.uint8)]), "RGBA")
    else:
        im = Image.fromarray(arr, "RGB")
    im.save(path, "WEBP", quality=q, method=6, lossless=lossless, alpha_quality=alpha_q)
    print(f"  {path.relative_to(ROOT)}  {im.size}  {path.stat().st_size // 1024} KB")
    return im


def save_pair(name, arr, alpha=None, q=84):
    if VARIANT == "portrait":
        save_webp(OUT / name.replace(".webp", "-p.webp"), arr, q=q, alpha=alpha)
        return
    im = save_webp(OUT / name, arr, q=q, alpha=alpha)
    sm = im.resize((1200, round(1200 * im.height / im.width)), Image.LANCZOS)
    sp = OUT / name.replace(".webp", "-sm.webp")
    sm.save(sp, "WEBP", quality=q, method=6, alpha_quality=100)
    print(f"  {sp.relative_to(ROOT)}  {sm.size}  {sp.stat().st_size // 1024} KB")


# ---------------------------------------------------------------- paper grain (seamless)
GRAIN_N = 1024


def make_grain():
    n = GRAIN_N
    r = np.random.default_rng(5)
    fine = gblur(r.standard_normal((n, n)).astype(np.float32), 0.8)
    mid = gblur(r.standard_normal((n, n)).astype(np.float32), 2.6)
    fibre = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(fibre)
    for _ in range(700):
        x, y = r.uniform(0, n, 2)
        ang = r.uniform(0, math.tau); L = r.uniform(25, 110); cur = r.uniform(-0.012, 0.012)
        pts = [(x + math.cos(ang + cur * i) * i, y + math.sin(ang + cur * i) * i) for i in range(0, int(L), 3)]
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                d.line([(px + ox, py + oy) for px, py in pts], fill=int(r.uniform(60, 255)), width=1)
    fib = gblur(np.asarray(fibre, np.float32) / 255, 0.7)
    speck = (r.random((n, n)) > 0.9993).astype(np.float32)
    g = fine * 0.20 + mid * 0.26 + fib * 0.30 - gblur(speck, 1.2) * 5
    return g.astype(np.float32)


GRAIN = make_grain()


def paper_h(w, h, amp=1.0, ox=0, oy=0):
    return tile_to(GRAIN, w, h, ox, oy) * amp


# ---------------------------------------------------------------- botanical pattern (seamless)
PAT_N = 1536


def lens(draw, base, ang, length, width, bend, fill=255, rib=None):
    pts_top, pts_bot, mid = [], [], []
    for i in range(0, 21):
        u = i / 20
        cx = base[0] + math.cos(ang) * length * u - math.sin(ang) * bend * length * u * u
        cy = base[1] + math.sin(ang) * length * u + math.cos(ang) * bend * length * u * u
        w = width * math.sin(math.pi * u) ** 0.85
        nx, ny = -math.sin(ang), math.cos(ang)
        pts_top.append((cx + nx * w, cy + ny * w)); pts_bot.append((cx - nx * w, cy - ny * w)); mid.append((cx, cy))
    draw.polygon(pts_top + pts_bot[::-1], fill=fill)
    if rib is not None:
        rib.line(mid[1:-3], fill=255, width=2)


def draw_motifs(ld, rd, sd, r):
    cells = 6
    cs = PAT_N / cells
    order = [(i, j) for i in range(cells) for j in range(cells)]
    r.shuffle(order)
    for n, (i, j) in enumerate(order):
        cx = (i + r.uniform(0.2, 0.8)) * cs; cy = (j + r.uniform(0.2, 0.8)) * cs
        ang = r.uniform(0, math.tau)
        for ox in (-PAT_N, 0, PAT_N):
            for oy in (-PAT_N, 0, PAT_N):
                x0, y0 = cx + ox, cy + oy
                if n % 4 == 3:  # five-petal blossom with bud
                    rad = r.uniform(34, 48)
                    for k in range(5):
                        a = ang + k * math.tau / 5
                        lens(ld, (x0, y0), a, rad, rad * 0.42, 0.0, rib=rd)
                    ld.ellipse((x0 - 7, y0 - 7, x0 + 7, y0 + 7), fill=255)
                    for k in range(5):
                        a = ang + (k + 0.5) * math.tau / 5
                        lens(ld, (x0 + math.cos(a) * rad * 0.4, y0 + math.sin(a) * rad * 0.4), a, rad * 0.7, rad * 0.14, 0.0)
                else:
                    L = r.uniform(210, 280); curve = r.uniform(-0.3, 0.3); nleaf = 9
                    ca, sa = math.cos(ang), math.sin(ang)

                    def P(t):
                        lx, ly = L * t, curve * L * t * t
                        return x0 + lx * ca - ly * sa, y0 + lx * sa + ly * ca

                    stem = [P(t / 24) for t in range(25)]
                    sd.line(stem, fill=255, width=4)
                    for q in range(nleaf):
                        t = 0.16 + 0.78 * q / (nleaf - 1)
                        px, py = P(t); qx, qy = P(min(1, t + 0.02))
                        tang = math.atan2(qy - py, qx - px)
                        side = 1 if q % 2 else -1
                        ll = 66 * (1 - 0.40 * t) + r.uniform(-4, 4)
                        lens(ld, (px, py), tang + side * math.radians(52 - 14 * t), ll, ll * 0.27, side * 0.10, rib=rd)
                    px, py = P(1.0)
                    tang = math.atan2(P(1.0)[1] - P(0.98)[1], P(1.0)[0] - P(0.98)[0])
                    lens(ld, (px, py), tang, 58, 15, 0.0, rib=rd)
                    for q in range(3):  # tiny buds
                        t = r.uniform(0.3, 0.85); bx, by = P(t)
                        a = ang + r.choice([-1, 1]) * math.radians(80)
                        ld.ellipse((bx + math.cos(a) * 20 - 5, by + math.sin(a) * 20 - 5, bx + math.cos(a) * 20 + 5, by + math.sin(a) * 20 + 5), fill=255)


def make_pattern():
    r = np.random.default_rng(11)
    leaf = Image.new("L", (PAT_N, PAT_N), 0); rib = Image.new("L", (PAT_N, PAT_N), 0); stem = Image.new("L", (PAT_N, PAT_N), 0)
    draw_motifs(ImageDraw.Draw(leaf), ImageDraw.Draw(rib), ImageDraw.Draw(stem), r)
    f = lambda im: np.asarray(im, np.float32) / 255
    h = gblur(f(leaf), 3.0) * 1.0 - gblur(f(rib), 1.3) * 0.32 + gblur(f(stem), 1.8) * 0.9 + gblur(f(leaf), 0.8) * 0.25
    return h.astype(np.float32)


PATTERN = make_pattern()


def pat_h(w, h, scale=1.0, ox=0, oy=0, amp=1.0):
    """Sample the embossed pattern at an arbitrary scale (scale < 1 makes motifs smaller)."""
    sz = max(8, round(PAT_N * scale))
    t = np.asarray(Image.fromarray(PATTERN, "F").resize((sz, sz), Image.BICUBIC), np.float32) if sz != PAT_N else PATTERN
    return tile_to(t, w, h, ox, oy) * amp


# ---------------------------------------------------------------- tiles
def make_paper_tile():
    n = 1024
    h = GRAIN * 1.15
    cloud = smooth_noise(n, n, 220, 3) - 0.5
    base = np.array([244, 237, 224], np.float32)
    col = shade(h, base, k=0.8, diff=0.40, wrap=True)
    col *= (1 + cloud[..., None] * 0.045)
    save_webp(OUT / "paper.webp", col, q=80)


def make_emboss_tile():
    h = PATTERN * 5.0
    gx, gy = grad(h, wrap=True)
    light = -(gx * 0.7 + gy * 0.7)
    hi = np.clip(light * 1.1, 0, 1); sh = np.clip(-light * 1.1, 0, 1)
    rgb = np.zeros((PAT_N, PAT_N, 3), np.float32)
    rgb[..., 0] = 255 * hi + 104 * sh * (1 - hi)
    rgb[..., 1] = 255 * hi + 78 * sh * (1 - hi)
    rgb[..., 2] = 255 * hi + 56 * sh * (1 - hi)
    alpha = np.clip(hi * 0.62 + sh * 0.34, 0, 1)
    save_webp(OUT / "emboss.webp", rgb, q=70, alpha=alpha, alpha_q=62)


# ---------------------------------------------------------------- envelope pieces
PAPER = np.array([243, 236, 222], np.float32)
LINING = np.array([224, 203, 168], np.float32)


def printed_foliage(w, h):
    """Small tone-on-tone botanical print for the lining (ink, not emboss)."""
    p = pat_h(w, h, 0.36, 40, 90)
    ink = np.clip(gblur(np.clip(p, 0, None), 0.6, wrap=False) * 2.2, 0, 1)
    return ink


def lining_color(w, h, ox=0, oy=0):
    hgt = paper_h(w, h, 0.5, ox, oy) + smooth_noise(w, h, 60, 9) * 0.6
    col = shade(hgt, LINING, k=0.6, diff=0.35, spec=0.03, spec_pow=10)
    ink = printed_foliage(w, h)
    col = col * (1 - 0.34 * ink[..., None]) + np.array([150, 108, 62], np.float32) * 0.34 * ink[..., None] * 0.9
    sheen = 1 + 0.05 * np.sin(np.linspace(0, 3.2, w))[None, :, None]  # satin banding across the width
    return col * sheen


def make_env_back():
    col = lining_color(W, H, 17, 41)
    yy, xx = yx(W, H)
    top = np.clip(1 - yy / (H * 0.52), 0, 1) ** 1.6
    side = np.clip(1 - np.minimum(xx, W - xx) / (W * 0.10), 0, 1) ** 2
    bottom = np.clip((yy - H * 0.86) / (H * 0.14), 0, 1) ** 2
    dark = np.clip(top * 0.58 + side * 0.22 + bottom * 0.15, 0, 0.8)
    col = col * (1 - dark[..., None]) + np.array([48, 22, 16], np.float32) * dark[..., None]
    save_pair("env-back.webp", col, q=82)


def front_height(w, h, mask_d, seed_off):
    return (paper_h(w, h, 1.3, seed_off, seed_off * 2) + pat_h(w, h, 0.5, seed_off, seed_off, 2.6)
            + smooth_noise(w, h, 300, seed_off) * 9) + bevel(mask_d, 5.0, 3.2)


def make_pocket():
    P = yx(W, H)
    T = (W / 2, TIP_Y)
    pts_l = [(0, 0), T, (W / 2, H), (0, H)]       # extends beneath the bottom panel
    pts_r = [(W, 0), T, (W / 2, H), (W, H)]
    pts_b = [(0, H), T, (W, H)]
    dl, dr, db = poly_sd(P, pts_l), poly_sd(P, pts_r), poly_sd(P, pts_b)
    da = np.maximum(dl, dr)

    ha = front_height(W, H, da, 3)
    hb = front_height(W, H, db, 8) + 4.0
    ca = shade(ha, PAPER * np.array([0.985, 0.98, 0.97]), k=1.0, diff=0.62, spec=0.02)
    cb = shade(hb, PAPER, k=1.0, diff=0.62, spec=0.03)
    # large-scale paper bow and light falloff (left panel in shade, bottom panel lit from above)
    yy, xx = yx(W, H)
    ca *= (1 - 0.10 * np.clip(1 - xx / (W * 0.5), 0, 1) * (xx < W * 0.5))[..., None] * (1 - 0.10 * np.clip((xx - W * 0.5) / (W * 0.5), 0, 1) * (xx > W * 0.5))[..., None]
    cb *= (1.045 - 0.07 * np.clip((yy - TIP_Y) / (H - TIP_Y), 0, 1))[..., None]
    # shadow cast by the bottom panel onto the side panels, and ambient occlusion in the fold
    m_b = aa(db)
    sh = gblur(np.roll(np.roll(m_b, 12, 0), -3, 1), 9, wrap=False)
    sh = np.clip(sh - m_b, 0, 1)
    ca *= (1 - 0.42 * sh)[..., None]
    crease = np.exp(-(np.abs(db - 1.0) / 6.0) ** 2) * (db > 0)
    ca *= (1 - 0.10 * gblur(crease, 4, wrap=False)[..., None])
    col = ca * (1 - m_b[..., None]) + cb * m_b[..., None]
    alpha = np.maximum(aa(da), m_b)
    save_pair("pocket.webp", col, alpha=alpha, q=84)


def flap_pts():
    return [(0, 0), (W, 0), (W / 2, FLAP_H)]


def make_flap_front():
    P = yx(W, FLAP_H)
    d = poly_sd(P, flap_pts())
    d_edge = d.copy()
    h = front_height(W, FLAP_H, np.where(P[0] < 6, 6.0, d), 21)  # no bevel along the hinge edge
    col = shade(h, PAPER, k=1.0, diff=0.62, spec=0.035)
    yy, xx = P
    hinge = np.exp(-(yy / 7.0) ** 2) * 0.16 + np.exp(-((yy - 14) / 9.0) ** 2) * -0.05  # fold crease at the top
    col *= (1 - hinge[..., None])
    col *= (1.05 - 0.09 * (yy / FLAP_H))[..., None]
    alpha = aa(d_edge)
    save_pair("flap-front.webp", col, alpha=alpha, q=84)


def make_flap_back():
    P = yx(W, FLAP_H)
    d = poly_sd(P, flap_pts())
    col = lining_color(W, FLAP_H, 90, 30)
    yy, xx = P
    hinge = np.clip(1 - yy / (FLAP_H * 0.5), 0, 1) ** 2
    col = col * (1 - 0.35 * hinge[..., None])
    edge = bevel(d, 5.0, 1.0)
    gx, gy = grad(edge)
    col *= (1 + (-(gx + gy) * 0.5))[..., None].clip(0.85, 1.2)
    save_pair("flap-back.webp", col, alpha=aa(d), q=84)


# ---------------------------------------------------------------- card
def make_card():
    w, h = CARD_W, CARD_H
    P = yx(w, h)
    d = np.minimum(np.minimum(P[1], w - 1 - P[1]), np.minimum(P[0], h - 1 - P[0]))
    deckle = (smooth_noise(w, h, 7, 4) - 0.5) * 3.2 + (smooth_noise(w, h, 2, 6) - 0.5) * 1.2
    de = d + deckle * (d < 8)
    base = np.array([250, 246, 238], np.float32)
    hgt = paper_h(w, h, 1.1, 301, 77) + bevel(de, 4.0, 2.4) + smooth_noise(w, h, 260, 12) * 5
    # debossed foil rules: outer (thicker) and inner (hairline) with corner arcs
    m = round(min(w, h) * 0.036)
    def rule(off, width, r=22):
        cx_, cy_ = (w - 1) / 2, (h - 1) / 2
        qx = np.abs(P[1] - cx_) - ((w - 1) / 2 - off - r)
        qy = np.abs(P[0] - cy_) - ((h - 1) / 2 - off - r)
        sdf = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
        return np.abs(sdf) - width / 2
    r1, r2 = rule(m, 4.2), rule(m + 14, 2.0)
    foil_mask = np.maximum(np.clip(0.5 - r1, 0, 1), np.clip(0.5 - r2, 0, 1))
    hgt = hgt - gblur(foil_mask, 1.2, wrap=False) * 2.2
    col = shade(hgt, base, k=1.0, diff=0.55, spec=0.02)
    # gold foil: diagonal light/dark banding + fine glitter
    gold_lo, gold_hi = np.array([150, 112, 58], np.float32), np.array([236, 208, 140], np.float32)
    band = 0.5 + 0.5 * np.sin((P[1] * 0.9 + P[0] * 0.55) / 55 + smooth_noise(w, h, 90, 7) * 4)
    foil = gold_lo[None, None, :] * (1 - band[..., None]) + gold_hi[None, None, :] * band[..., None]
    foil *= (0.92 + 0.16 * smooth_noise(w, h, 2, 8))[..., None]
    col = col * (1 - foil_mask[..., None]) + foil * foil_mask[..., None]
    alpha = aa(de)
    save_pair("card.webp", col, alpha=alpha, q=86)


# ---------------------------------------------------------------- gold sprig divider
def make_sprig():
    S = 3
    w, h = 960 * S, 120 * S
    leaf = Image.new("L", (w, h), 0); stem = Image.new("L", (w, h), 0)
    ld, sd = ImageDraw.Draw(leaf), ImageDraw.Draw(stem)
    cx, cy = w / 2, h / 2
    sd.line([(40 * S, cy), (w - 40 * S, cy)], fill=255, width=2 * S)
    r = np.random.default_rng(3)
    for side in (-1, 1):
        for i in range(11):
            t = 40 + i * 38
            x = cx + side * (30 + t) * S
            ll = (44 - i * 1.7) * S
            for sgn in (-1, 1):
                ang = (0 if side > 0 else math.pi) + sgn * math.radians(48 - i * 1.2)
                lens(ld, (x - side * 6 * S, cy), ang, ll, ll * 0.25, sgn * side * 0.10)
        lens(ld, (cx + side * 470 * S, cy), 0 if side > 0 else math.pi, 36 * S, 9 * S, 0.0)
    ld.ellipse((cx - 8 * S, cy - 8 * S, cx + 8 * S, cy + 8 * S), fill=255)
    m = np.maximum(np.asarray(leaf, np.float32), np.asarray(stem, np.float32)) / 255
    m = np.asarray(Image.fromarray(m, "F").resize((960, 120), Image.LANCZOS), np.float32).clip(0, 1)
    hh = gblur(m, 1.4, wrap=False) * 4
    gx, gy = grad(hh)
    light = np.clip(0.5 + (-gx - gy) * 1.4, 0, 1.4)
    gold_lo, gold_hi = np.array([158, 120, 62], np.float32), np.array([240, 214, 150], np.float32)
    t = np.clip(light * (0.75 + 0.35 * smooth_noise(960, 120, 40, 2)), 0, 1)
    rgb = gold_lo * (1 - t[..., None]) + gold_hi * t[..., None]
    save_webp(OUT / "sprig.webp", rgb, q=88, alpha=m)


# ---------------------------------------------------------------- wax seal (Blender)
def make_seal(force=False):
    src = CACHE / "seal-render.png"
    if force or not src.exists():
        blender = "/Applications/Blender.app/Contents/MacOS/Blender"
        subprocess.run([blender, "-b", "-P", str(ROOT / "scripts" / "render_seal.py"), "--", str(src), "160"], check=True,
                       stdout=subprocess.DEVNULL)
    im = Image.open(src).convert("RGBA")
    if im.mode == "I;16" or im.getextrema()[0][1] > 255:
        pass
    im = im.resize((800, 800), Image.LANCZOS)
    p = OUT / "wax-seal.webp"
    im.save(p, "WEBP", quality=90, method=6, alpha_quality=100)
    sm = im.resize((420, 420), Image.LANCZOS); sm.save(OUT / "wax-seal-sm.webp", "WEBP", quality=88, method=6, alpha_quality=100)
    print(f"  {p.relative_to(ROOT)}  {im.size}  {p.stat().st_size // 1024} KB")


if __name__ == "__main__":
    force_seal = "--seal" in sys.argv
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    steps = {"paper": make_paper_tile, "emboss": make_emboss_tile, "back": make_env_back, "pocket": make_pocket,
             "flapf": make_flap_front, "flapb": make_flap_back, "card": make_card, "sprig": make_sprig,
             "seal": lambda: make_seal(force_seal)}
    for name, fn in steps.items():
        if only and name not in only:
            continue
        print(name)
        fn()
