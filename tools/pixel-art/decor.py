"""
Dekorasi khas lokasi (density 2x) supaya tiap lokasi punya identitas, bukan sekadar beda warna.
"""
from __future__ import annotations

import math

from font import spans, text_flat, text_on_x, text_on_y
from props import DARKER, sel_out, stage, trim
from px import Iso
from street import leaves, wheel

PAPERS = ['whiteHi', 'yellow2', 'pink2', 'glass1', 'green2', 'tarp3']


def _done(cv, iso):
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


def notice_board():
    """Papan pengumuman kampus penuh selebaran (Dekat Kampus)."""
    cv, iso = stage(20, 3, 30, margin=8)
    iso.shadow(0, 0, 20, 3)
    for u in (1, 18):
        iso.box(u, 1, u + 1.2, 2.2, 0, 26, 'wood2', 'wood0', 'wood1')
    iso.box(0, 1, 20, 2.4, 10, 26, 'wood3', 'wood1', 'wood2')
    iso.side_y(2.41, 1, 19, 11, 25, 'wood4')
    k = 0
    for u0 in (1.6, 6.2, 10.4, 14.8):
        for z0 in (12, 18.5):
            hgt = 5 + (k % 2)
            col = PAPERS[(k * 2) % len(PAPERS)]
            iso.side_y(2.42, u0, u0 + 3.6, z0, min(25, z0 + hgt), col)
            iso.side_y(2.43, u0 + 0.6, u0 + 3, z0 + hgt - 2, z0 + hgt - 1.4, 'ink3')
            iso.put(u0 + 1.8, 2.44, min(24.6, z0 + hgt - 0.3), 'red2')  # paku pines
            k += 1
    iso.box(-0.5, 0.6, 20.5, 2.8, 26, 27.5, 'red1', 'red0', 'red1')   # atap kecil
    return _done(cv, iso)


def bicycle(iso: Iso, u, v, col):
    light, dark = col
    wheel(iso, u, v, 3)
    wheel(iso, u + 9, v, 3)
    iso.line((u, v, 3), (u + 4, v, 7), light)
    iso.line((u + 4, v, 7), (u + 9, v, 3), light)
    iso.line((u + 4, v, 7), (u + 3, v, 3), dark)
    iso.line((u + 3, v, 3), (u + 9, v, 3), dark)
    iso.line((u + 4, v, 7), (u + 8, v, 7.5), light)
    iso.box(u + 3, v - 0.6, u + 5, v + 0.6, 7.4, 8.2, 'ink2', 'ink', 'ink2')   # sadel
    iso.line((u + 8, v, 7.5), (u + 8.5, v, 9.5), 'ink2')                         # setang


def bike_rack():
    """Parkir sepeda mahasiswa (Dekat Kampus)."""
    cv, iso = stage(24, 8, 14, margin=8)
    iso.shadow(0, 0, 24, 8)
    for v in (2, 6):
        iso.line((0, v, 4), (24, v, 4), 'steel2')
        for u in (0, 8, 16, 24):
            iso.line((u, v, 0), (u, v, 4), 'steel1')
    bicycle(iso, 1.5, 2.5, ('teal2', 'teal0'))
    bicycle(iso, 12, 5.5, ('red2', 'red0'))
    return _done(cv, iso)


def produce_baskets():
    """Keranjang sayur & karung bawang di pinggir pasar (Pinggir Pasar)."""
    cv, iso = stage(16, 10, 12, margin=6)
    iso.shadow(0, 0, 16, 10)
    fills = [('green2', 'green1'), ('red2', 'red1'), ('tarp2', 'tarp1')]
    for i, (u, v) in enumerate(((0.5, 0.5), (6, 0.5), (11, 1))):
        iso.box(u, v, u + 4.5, v + 4.5, 0, 3.5, 'wood3', 'wood1', lambda a, z: 'wood1' if int(a * 2) % 2 else 'wood2')
        top, dark = fills[i]
        iso.top(u + 0.4, v + 0.4, u + 4.1, v + 4.1, 3.6, lambda a, b, top=top, dark=dark: top if (int(a * 2) + int(b * 2)) % 3 else dark)
    for u in (1.5, 7.5):
        iso.box(u, 5.8, u + 5, 9.6, 0, 4.4, 'cream', 'wall0', 'wall1')
        iso.top(u + 0.6, 6.4, u + 4.4, 9, 4.5, 'pink1' if u < 3 else 'yellow0')   # bawang merah / kentang
    return _done(cv, iso)


def timetable_board():
    """Papan jadwal kereta berdiri (Depan Stasiun)."""
    cv, iso = stage(12, 3, 34, margin=10)
    iso.shadow(0, 0, 12, 3)
    cx, cy = iso.p(6, 1.5, 22)
    w, h = 40, 30
    x0, y0 = int(cx - w / 2), int(cy - h / 2)
    gy = int(iso.p(6, 1.5, 0)[1])
    cv.rect(int(cx) - 1, y0 + h, 3, gy - (y0 + h), 'steel1')
    cv.rect(int(cx) - 1, y0 + h, 1, gy - (y0 + h), 'steel2')
    cv.rect(x0, y0, w, h, 'teal0')
    cv.rect(x0 + 1, y0 + 1, w - 2, 7, 'teal1')
    tw = len(spans('JADWAL KA'))
    text_flat(cv, int(cx - tw / 2), y0 + 2, 'JADWAL KA', 'whiteHi')
    cv.rect(x0 + 2, y0 + 9, w - 4, h - 11, 'ink')
    rows = [('19.05', 'yellow1'), ('20.40', 'yellow1'), ('22.15', 'red2')]
    for i, (t, col) in enumerate(rows):
        text_flat(cv, x0 + 4, y0 + 11 + i * 6, t, col)
        cv.rect(x0 + 24, y0 + 13 + i * 6, 12, 1, 'grey2')
    return _done(cv, iso)


def balloon_cart():
    """Gerobak penjual balon warna-warni (Pasar Malam)."""
    cv, iso = stage(10, 6, 44, margin=14)
    iso.shadow(0, 0, 10, 6)
    wheel(iso, 2.5, 6.2, 2.5)
    iso.box(0, 0, 10, 6, 3, 9, 'yellow1', 'yellow0', 'yellow1')
    iso.side_y(6.01, 1, 9, 4, 8, lambda u, z: 'red2' if int(u) % 2 else 'whiteHi')
    iso.box(4.5, 2.5, 5.5, 3.5, 9, 24, 'steel2', 'steel0', 'steel1')
    bx, by = iso.p(5, 3, 24)
    balloons = [(-10, -16, 'red2'), (-3, -22, 'yellow1'), (5, -19, 'blue2'), (11, -13, 'green2'), (-7, -8, 'pink2'), (2, -10, 'purple2'), (8, -5, 'tarp2')]
    for dx, dy, col in balloons:
        cv.line(int(bx), int(by), int(bx + dx), int(by + dy + 4), 'grey3')
    for dx, dy, col in balloons:
        cv.ellipse(bx + dx, by + dy, 3.4, 4.2, col)
        cv.put(int(bx + dx - 1), int(by + dy - 2), 'whiteHi')
        cv.put(int(bx + dx), int(by + dy + 4), DARKER.get(col, col))
    return _done(cv, iso)


def fence(variant: str):
    """Pagar besi bercat sepanjang sumbu y (RSJ hijau, Mabes hitam)."""
    col = ('teal1', 'teal0') if variant == 'hijau' else ('ink3', 'ink')
    cv, iso = stage(4, 64, 22, margin=6)
    iso.box(0, 0, 4, 64, 0, 4, 'stone3', 'stone1', 'stone2')           # dinding bawah
    for v in range(0, 64, 2):
        iso.box(1.4, v, 2.4, v + 0.6, 4, 18, col[0], col[1], col[0])
        iso.put(1.9, v + 0.3, 18.6, 'yellow1' if variant == 'hitam' else col[0])  # ujung tombak
    for z in (6, 15):
        iso.box(1.2, 0, 2.6, 64, z, z + 1, col[0], col[1], col[0])
    for v in (0, 31, 62):
        iso.box(0.4, v, 3.6, v + 2, 0, 20, 'stone3', 'stone1', 'stone2')  # pilar
    return _done(cv, iso)


def flower_bed():
    """Taman bunga berbatas bata (Seberang RSJ)."""
    cv, iso = stage(32, 12, 10, margin=6)
    iso.box(0, 0, 32, 12, 0, 2.5, 'dirt1', 'tarp0', lambda u, z: 'tarp1' if int(u) % 3 else 'tarp0')
    iso.top(0.6, 0.6, 31.4, 11.4, 2.5, 'dirt1')
    flowers = ['pink2', 'yellow1', 'whiteHi', 'red2', 'purple2']
    for k in range(18):
        u = 2 + (k * 5.3) % 28
        v = 2 + (k * 3.7) % 8
        x, y = iso.p(u, v, 2.5)
        leaves(cv, x, y - 2, [(0, 0, 3.2, 2.6)], seed=k)
        cv.put(int(x), int(y) - 4, flowers[k % len(flowers)])
        cv.put(int(x) + 1, int(y) - 3, flowers[k % len(flowers)])
    return _done(cv, iso)


def guard_post():
    """Pos jaga dengan palang pintu (Depan Mabes)."""
    cv, iso = stage(20, 20, 36, margin=10)
    iso.shadow(0, 0, 20, 20)
    iso.box(0, 0, 12, 12, 0, 22, 'wall2', 'wall0', 'wall1')
    iso.side_y(12.01, 2, 10, 8, 16, 'glass0')
    iso.side_y(12.02, 2.5, 4, 8, 16, 'glass2')
    iso.side_x(12.01, 3, 9, 0, 16, 'wood1')
    iso.box(-1, -1, 13, 13, 22, 24, 'ink3', 'ink', 'ink2')
    iso.side_y(13.01, 0, 12, 18.5, 21.5, 'ink2')
    text_on_y(iso, 13.02, 6, 21, 'POS', 'yellow1')
    iso.box(13, 4, 15, 6, 0, 8, 'stone3', 'stone1', 'stone2')            # tiang palang
    iso.box(14, 4.4, 15, 26, 7, 8, lambda u, v: 'red2' if int(v / 2) % 2 else 'whiteHi', 'red0', 'red1')  # palang
    iso.put(14.5, 5, 8.2, 'red2')
    return _done(cv, iso)


def stadium():
    """Tribun stadion: dinding beton berlengkung, papan nama, menara lampu sorot (Dekat Stadion Bola)."""
    w, d, H = 64, 176, 46
    cv, iso = stage(w + 6, d, H + 60, margin=18)
    iso.shadow(-1, -1, w + 4, d + 2)
    # tribun bertingkat (dari belakang ke depan menurun)
    for i, (u0, z) in enumerate(((0, H + 14), (14, H + 6), (30, H))):
        iso.box(u0, 0, w, d, 0, z, 'stone3', 'stone1', 'stone2')
        iso.top(u0, 0, w, d, z, lambda u, v, i=i: ('red1' if (int(v / 2) % 2) else 'whiteHi') if i == 0 else ('stone2' if int(u) % 2 else 'stone3'))
    # lengkung masuk di muka x+
    for v in range(8, d - 8, 16):
        iso.side_x(w + 0.01, v, v + 10, 0, 16, 'ink2')
        iso.disc_x(v + 5, 16, w + 0.01, 5, 'ink2')
        iso.side_x(w + 0.02, v + 1, v + 9, 0, 3, 'stone1')
    iso.side_x(w + 0.02, 0, d, 26, 29, 'red1')
    iso.side_x(w + 0.02, 0, d, 29, 30, 'whiteHi')
    iso.box(w, d / 2 - 30, w + 2, d / 2 + 30, 32, 42, 'green1', 'green0', 'green1')
    text_on_x(iso, w + 2.02, d / 2, 39.5, 'STADION KAMPUNG', 'whiteHi')
    lights = []
    for v in (6, d - 10):
        iso.box(w - 10, v, w - 7, v + 3, H + 14, H + 54, 'steel2', 'steel0', 'steel1')
        iso.box(w - 14, v - 3, w - 3, v + 6, H + 54, H + 60, 'steel1', 'steel0', 'steel1')
        iso.side_x(w - 2.99, v - 2, v + 5, H + 55, H + 59, lambda vv, z: 'warm3' if int(vv) % 2 else 'warm2')
        lights.append({'x': w, 'y': v + 1.5, 'z': H + 50, 'radius': 160, 'color': '#fff1d6', 'intensity': 0.85, 'flicker': 0.01, 'glow': True, 'glowScale': 1})
    lights.append({'x': w + 8, 'y': d / 2, 'z': 14, 'radius': 90, 'color': '#ffd9a0', 'intensity': 0.7, 'flicker': 0.02})
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy), {'lights': lights}


def team_flags():
    """Umbul-umbul suporter merah-putih & hijau di tiang bambu, sepanjang sumbu y."""
    cv, iso = stage(4, 48, 44, margin=10)
    cols = [('red2', 'whiteHi'), ('green1', 'yellow1'), ('red2', 'whiteHi'), ('green1', 'yellow1')]
    for i, v in enumerate((2, 15, 28, 41)):
        iso.box(1.5, v, 2.5, v + 1, 0, 40, 'yellow1', 'yellow0', 'yellow1')
        a, b = cols[i]
        for k in range(14):
            z = 38 - k * 1.6
            wave = math.sin(k * 0.7 + i) * 0.6
            iso.side_x(2.6, v + 1 + wave, v + 4 + wave, z - 1.6, z, a if (k // 2) % 2 == 0 else b)
    return _done(cv, iso)


DECOR_TYPES = [
    # id, label, alas (w, d), depthMode, varian -> fungsi, blocking
    ('notice_board', 'Papan pengumuman', (20, 3), 'center', {'default': notice_board}, True),
    ('bike_rack', 'Parkir sepeda', (24, 8), 'center', {'default': bike_rack}, True),
    ('produce_baskets', 'Keranjang sayur', (16, 10), 'center', {'default': produce_baskets}, True),
    ('timetable_board', 'Papan jadwal kereta', (12, 3), 'center', {'default': timetable_board}, True),
    ('balloon_cart', 'Penjual balon', (10, 6), 'center', {'default': balloon_cart}, True),
    ('fence', 'Pagar besi', (4, 64), 'center', {'hijau': lambda: fence('hijau'), 'hitam': lambda: fence('hitam')}, True),
    ('flower_bed', 'Taman bunga', (32, 12), 'ground', {'default': flower_bed}, False),
    ('guard_post', 'Pos jaga', (20, 20), 'center', {'default': guard_post}, True),
    ('stadium', 'Stadion', (64, 176), 'center', {'default': stadium}, True),
    ('team_flags', 'Umbul-umbul suporter', (4, 48), 'center', {'default': team_flags}, True),
]
