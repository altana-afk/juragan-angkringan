"""
Objek dunia (density 2x) bagian 2: bangunan & wahana. Alas sama dengan aset lama.
Dinding tanpa noise acak: bidang rata dengan pita dasar, bingkai jendela, dan atap genteng berpola.
"""
from __future__ import annotations

import math

from font import text_on_x, text_on_y
from props import DARKER, sel_out, stage, trim
from px import Iso
from street import BULBS, lamp_hex, leaves

WARM = '#ffcf7a'

WALLS = {  # (terang = sisi y+ kiri, sedang = sisi x+ kanan, gelap)
    'cream': ('wall2', 'wall1', 'wall0'), 'mint': ('teal2', 'teal1', 'teal0'), 'peach': ('tarp3', 'tarp2', 'tarp1'),
    'blue': ('blue3', 'blue2', 'blue1'), 'grey': ('grey3', 'grey2', 'grey1'), 'white': ('whiteHi', 'white', 'grey3'),
}
DARKER.update({'wall2': 'wall0', 'tarp3': 'tarp1', 'blue3': 'blue1', 'whiteHi': 'grey3', 'white': 'grey2'})


class Front:
    """Bidang muka bangunan: facing 'x' (u = plane, sepanjang v) atau 'y' (v = plane, sepanjang u)."""

    def __init__(self, iso: Iso, facing: str, plane: float, span: float):
        self.iso, self.facing, self.plane, self.span = iso, facing, plane, span

    def rect(self, along, z, length, h, color, eps=0.0):
        if self.facing == 'x':
            v1 = self.span - along
            self.iso.side_x(self.plane + eps, v1 - length, v1, z, z + h, color)
        else:
            self.iso.side_y(self.plane + eps, along, along + length, z, z + h, color)

    def window(self, along, z, w, h, lit: bool):
        self.rect(along - 1, z - 1, w + 2, h + 2, 'whiteHi', 0.01)
        glass = (lambda a, b: 'warm2') if lit else (lambda a, b: 'night1')
        self.rect(along, z, w, h, glass, 0.02)
        self.rect(along, z + h - max(1, h // 3), w, max(1, h // 3), 'warm3' if lit else 'night2', 0.03)
        self.rect(along + w / 2 - 0.5, z, 1, h, 'whiteHi', 0.04)
        self.rect(along, z + h / 2 - 0.5, w, 1, 'whiteHi', 0.04)
        if lit:  # tirai di satu sisi
            self.rect(along, z, 2, h, 'warm1', 0.05)

    def light(self, along, z, w, h):
        center = along + w / 2
        base = {'z': z + h / 2 - 2, 'radius': 30, 'color': WARM, 'intensity': 0.55, 'flicker': 0.02}
        return {'x': self.plane + 3, 'y': self.span - center, **base} if self.facing == 'x' else {'x': center, 'y': self.plane + 3, **base}


def tile_roof(base: str, dark: str, line: str):
    """Pola genteng di layar: baris 3 px, sambungan bergeser tiap baris."""
    def fn(x, y):
        row = y // 3
        if y % 3 == 2:
            return line
        if (x + row * 2) % 6 == 0:
            return dark
        return base
    return fn


def zinc_roof(base: str, rib: str):
    return lambda x, y: rib if x % 4 == 0 else base


def pitched_roof(iso: Iso, w, d, H, R, o, ridge: str, roof_fn, back: str, gable: str, edge: str):
    if ridge == 'y':
        iso.quad([(-o, -o, H - 1), (w / 2, -o, H + R), (w / 2, d + o, H + R), (-o, d + o, H - 1)], back)
        iso.quad([(0, d, H), (w, d, H), (w / 2, d, H + R)], gable)
        iso.quad([(w / 2, -o, H + R), (w + o, -o, H - 1), (w + o, d + o, H - 1), (w / 2, d + o, H + R)], roof_fn)
        iso.quad([(-o, d + o, H - 1), (w / 2, d + o, H + R), (w / 2, d + o, H + R - 2), (-o, d + o, H - 3)], edge)
        iso.quad([(w / 2, d + o, H + R), (w + o, d + o, H - 1), (w + o, d + o, H - 3), (w / 2, d + o, H + R - 2)], edge)
        iso.quad([(w + o, -o, H - 1), (w + o, d + o, H - 1), (w + o, d + o, H - 3), (w + o, -o, H - 3)], edge)
        iso.line((w / 2, -o, H + R), (w / 2, d + o, H + R), 'tarp2')
    else:
        iso.quad([(-o, -o, H - 1), (w + o, -o, H - 1), (w + o, d / 2, H + R), (-o, d / 2, H + R)], back)
        iso.quad([(w, 0, H), (w, d, H), (w, d / 2, H + R)], gable)
        iso.quad([(-o, d / 2, H + R), (w + o, d / 2, H + R), (w + o, d + o, H - 1), (-o, d + o, H - 1)], roof_fn)
        iso.quad([(w + o, -o, H - 1), (w + o, d / 2, H + R), (w + o, d / 2, H + R - 2), (w + o, -o, H - 3)], edge)
        iso.quad([(w + o, d / 2, H + R), (w + o, d + o, H - 1), (w + o, d + o, H - 3), (w + o, d / 2, H + R - 2)], edge)
        iso.quad([(-o, d + o, H - 1), (w + o, d + o, H - 1), (w + o, d + o, H - 3), (-o, d + o, H - 3)], edge)
        iso.line((-o, d / 2, H + R), (w + o, d / 2, H + R), 'tarp2')


def walls(iso: Iso, w, d, H, ramp, base=('stone2', 'stone1')):
    light, mid, _ = ramp
    iso.side_x(w, 0, d, 0, H, mid)
    iso.side_y(d, 0, w, 0, H, light)
    iso.side_y(d + 0.001, 0, w, 0, 3, base[0])
    iso.side_x(w + 0.001, 0, d, 0, 3, base[1])


# ---------------- rumah ----------------

def paint_house(axis: str, variant: str):
    lit_map = {('x', 'cream'): [1, 0, 1], ('x', 'mint'): [0, 1, 1], ('x', 'peach'): [1, 1, 0], ('y', 'blue'): [1, 0, 1], ('y', 'cream'): [0, 1, 0]}
    lit = lit_map[(axis, variant)]
    w, d = (48, 64) if axis == 'x' else (64, 48)
    H, R, o = 30, 16, 4
    cv, iso = stage(w, d, H + R + 4, margin=16)
    iso.shadow(-1, -1, w + 3, d + 3)
    ramp = WALLS[variant]
    walls(iso, w, d, H, ramp)
    facing = 'x' if axis == 'x' else 'y'
    fp, fs = (w, d) if facing == 'x' else (d, w)
    f = Front(iso, facing, fp, fs)
    door_w = 10
    da = fs / 2 - door_w / 2
    f.rect(da - 1, 0, door_w + 2, 21, 'whiteHi', 0.01)
    f.rect(da, 0, door_w, 20, 'wood1', 0.02)
    f.rect(da + door_w / 2 - 0.5, 0, 1, 20, 'wood0', 0.03)
    f.rect(da + 1, 12, door_w - 2, 1, 'wood2', 0.03)
    f.rect(da + door_w - 2.5, 10, 1, 1, 'yellow1', 0.04)
    lights = []
    for i, along in enumerate((fs * 0.22 - 5, fs * 0.78 - 5)):
        f.window(along, 10, 10, 10, bool(lit[i]))
        if lit[i]:
            lights.append(f.light(along, 10, 10, 10))
    sf = Front(iso, 'y' if facing == 'x' else 'x', d if facing == 'x' else w, w if facing == 'x' else d)
    sf.window(sf.span / 2 - 4, 11, 8, 9, bool(lit[2]))
    if lit[2]:
        lights.append(sf.light(sf.span / 2 - 4, 11, 8, 9))
    # teras kecil & keset
    pitched_roof(iso, w, d, H, R, o, 'y' if axis == 'x' else 'x', tile_roof('tarp1', 'tarp0', 'red0'), 'red0', ramp[2], 'tarp0')
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy), {'lights': lights}


# ---------------- ruko ----------------

SHOPS = {
    'warung': ('WARUNG', ('red2', 'red1', 'red0'), 'cream'),
    'laundry': ('LAUNDRY', ('blue2', 'blue1', 'blue0'), 'grey'),
    'pulsa': ('PULSA', ('green2', 'green1', 'green0'), 'cream'),
    'fotokopi': ('FOTOKOPI', ('purple2', 'purple1', 'purple0'), 'peach'),
}
GOODS = ['red2', 'yellow1', 'blue2', 'green2', 'whiteHi', 'tarp2', 'pink2']


def paint_shop(variant: str):
    sign, col, wall = SHOPS[variant]
    w = d = 64
    H = 50
    cv, iso = stage(w, d, H + 8, margin=16)
    iso.shadow(-1, -1, w + 3, d + 3)
    ramp = WALLS[wall]
    walls(iso, w, d, H, ramp)
    iso.top(0, 0, w, d, H, ramp[2])
    for (u0, v0, u1, v1) in ((0, 0, w, 2), (0, 0, 2, d), (w - 2, 0, w, d), (0, d - 2, w, d)):
        iso.box(u0, v0, u1, v1, H, H + 4, ramp[0], ramp[2], ramp[1])
    iso.side_x(w + 0.01, 0, d, 33, 34.5, ramp[2])
    iso.side_y(d + 0.01, 0, w, 33, 34.5, ramp[1])
    # etalase lantai bawah (sisi x+): rak dagangan berwarna
    oy, od = 6, d - 12
    iso.side_x(w + 0.02, oy, oy + od, 0, 20, 'wood0')
    for z in (5, 10, 15):
        iso.side_x(w + 0.03, oy + 2, oy + od - 2, z, z + 1, 'wood3')
        for k, v in enumerate(range(int(oy + 3), int(oy + od - 3), 2)):
            if (k * 7 + z) % 5 != 0:
                iso.side_x(w + 0.04, v, v + 1.5, z + 1, z + 1 + (2 if (k + z) % 3 else 3), GOODS[(k * 3 + z) % len(GOODS)])
    # rolling door tergulung
    iso.side_x(w + 0.02, oy, oy + od, 20, 24, lambda v, z: 'steel1' if int(z * 2) % 3 == 0 else 'steel2')
    # papan nama menonjol
    iso.box(w, 3, w + 2, d - 3, 24, 32, col[0], col[2], col[1])
    text_on_x(iso, w + 2, d / 2, 30.5, sign, 'whiteHi')
    lights = [{'x': w + 6, 'y': d / 2, 'z': 8, 'radius': 70, 'color': '#ffd9a0', 'intensity': 0.75, 'flicker': 0.02}]
    f = Front(iso, 'x', w, d)
    pattern = {'warung': [1, 0, 1], 'laundry': [1, 1, 0], 'pulsa': [0, 1, 0], 'fotokopi': [0, 0, 1]}[variant]
    for i, t in enumerate((0.2, 0.5, 0.8)):
        f.window(d * t - 5, 38, 10, 9, bool(pattern[i]))
        if pattern[i] and i != 1:
            lights.append(f.light(d * t - 5, 38, 10, 9))
    sf = Front(iso, 'y', d, w)
    for t in (0.3, 0.7):
        sf.window(w * t - 4, 38, 8, 9, t < 0.5)
    sf.window(w * 0.5 - 4, 10, 8, 9, False)
    iso.box(w * 0.15, d, w * 0.15 + 7, d + 3, 40, 45, 'whiteHi', 'grey2', 'white')   # unit AC
    iso.side_y(d + 3.01, w * 0.15 + 1, w * 0.15 + 6, 41, 44, lambda u, z: 'grey2' if int(u * 2) % 2 else 'steel1')
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy), {'lights': lights}


def paint_pos_ronda():
    w, d, H = 40, 24, 30
    cv, iso = stage(w, d, H + 12, margin=14)
    iso.shadow(-1, -1, w + 2, d + 2)

    def post(u, v, h=H):
        iso.box(u, v, u + 1.5, v + 1.5, 0, h, 'wood2', 'wood0', 'wood1')
    post(0, 0)
    post(w - 1.5, 0)
    for u, v in ((3, 3), (w - 4.5, 3), (3, d - 4.5), (w - 4.5, d - 4.5)):
        post(u, v, 6)
    iso.box(1, 1, w - 1, d - 1, 6, 8, lambda u, v: 'wood2' if int(v) % 4 == 0 else 'wood3', 'wood1', 'wood2')
    post(0, d - 1.5)
    post(w - 1.5, d - 1.5)
    iso.line((2.5, d, 26), (2.5, d, 23), 'ink')                       # tali kentongan
    iso.box(1.5, d - 0.5, 3.5, d + 1.5, 15, 23, 'wood3', 'wood1', 'wood2')
    iso.side_y(d + 1.51, 2, 3, 18, 21, 'ink')
    iso.side_y(d + 0.2, 4, w - 4, 20, 27, 'whiteHi')
    text_on_y(iso, d + 0.2, w / 2, 26, 'POS RONDA', 'wood0')
    iso.line((w / 2, d / 2, H + 4), (w / 2, d / 2, H - 2), 'ink')
    iso.box(w / 2 - 0.8, d / 2 - 0.8, w / 2 + 0.8, d / 2 + 0.8, H - 4.5, H - 2, 'warm3', 'warm1', 'warm2')
    pitched_roof(iso, w, d, H, 8, 3, 'x', zinc_roof('steel2', 'steel1'), 'steel0', 'wood2', 'steel0')
    sel_out(cv)
    meta = {'lights': [{'x': w / 2, 'y': d / 2, 'z': H - 4, 'radius': 70, 'color': '#fff0c0', 'intensity': 0.8, 'flicker': 0.04, 'glow': True, 'glowScale': 0.6}]}
    return trim(cv, iso.ox, iso.oy), meta


# ---------------- kampus / RSJ / Mabes ----------------

CAMPUS = {
    'default': dict(wall='cream', band=('tarp1', 'tarp0'), sign=('blue1', 'blue0'), text='KAMPUS', lit=0.5),
    'rsj': dict(wall='white', band=('teal1', 'teal0'), sign=('teal1', 'teal0'), text='RSJ', lit=0.45),
    'mabes': dict(wall='cream', band=('wood1', 'wood0'), sign=('ink3', 'ink2'), text='MABES', lit=0.35),
}


def paint_campus(variant: str):
    c = CAMPUS[variant]
    w, d, H = 64, 176, 70
    cv, iso = stage(w + 12, d, H + 26, margin=18)
    iso.shadow(-1, -1, w + 14, d + 2)
    ramp = WALLS[c['wall']]
    walls(iso, w, d, H, ramp)
    iso.top(0, 0, w, d, H, ramp[2])
    for (u0, v0, u1, v1) in ((0, 0, w, 2), (w - 2, 0, w, d), (0, d - 2, w, d)):
        iso.box(u0, v0, u1, v1, H, H + 5, c['band'][0], c['band'][1], c['band'][0])
    iso.box(10, 30, 28, 54, H, H + 8, 'steel3', 'steel1', 'steel2')        # ruang mesin di atap
    iso.box(10, 120, 24, 134, H, H + 6, 'steel2', 'steel0', 'steel1')       # tandon air
    for z in (0, 23, 46):
        iso.side_x(w + 0.01, 0, d, z, z + 3, c['band'][1])
        iso.side_y(d + 0.01, 0, w, z, z + 3, c['band'][0])
    f = Front(iso, 'x', w, d)
    la, lb = d / 2 - 22, d / 2 + 22
    lights = []
    k = 0
    for z in (7, 30, 53):
        for v in range(6, d - 14, 15):
            if z == 7 and v + 10 > la and v < lb:
                continue
            k += 1
            lit = ((k * 37) % 100) / 100 < c['lit']
            f.window(v, z, 10, 12, lit)
            if lit and k % 3 == 0:
                lights.append(f.light(v, z, 10, 12))
    sf = Front(iso, 'y', d, w)
    for i, z in enumerate((7, 30, 53)):
        sf.window(w / 2 - 6, z, 12, 12, i != 1)
    # lobi: pintu kaca, kanopi, pilar
    iso.side_x(w + 0.02, la + 6, lb - 6, 0, 18, 'ink3')
    iso.side_x(w + 0.03, la + 8, lb - 8, 0, 16, lambda v, z: 'glass2' if int(v - z) % 9 == 0 else 'glass0')
    iso.box(w, la, w + 12, lb, 20, 23, 'whiteHi', 'grey2', 'white')
    for v in (la + 1, la + 15, lb - 17, lb - 3):
        iso.box(w + 8, v, w + 10.5, v + 2.5, 0, 20, 'whiteHi', 'grey2', 'white')
    iso.box(w + 0.5, la + 2, w + 2.5, lb - 2, 34, 43, c['sign'][0], c['sign'][1], c['sign'][0])
    text_on_x(iso, w + 2.6, d / 2, 41, c['text'], 'whiteHi')
    # jam dinding
    iso.disc_x(d / 2, 61, w + 0.4, 3.2, lambda v, z: 'ink2' if (v - d / 2) ** 2 + (z - 61) ** 2 > 2.4 ** 2 else 'whiteHi')
    iso.side_x(w + 0.5, d / 2 - 0.5, d / 2 + 0.5, 61, 63, 'ink')
    if variant == 'rsj':
        # palang hijau & taman kecil di depan lobi
        iso.side_x(w + 0.6, d / 2 + 30, d / 2 + 36, 50, 52, 'green1')
        iso.side_x(w + 0.6, d / 2 + 32, d / 2 + 34, 48, 54, 'green1')
        for v in range(int(la) - 30, int(la) - 4, 6):
            x, y = iso.p(w + 4, v, 3)
            leaves(cv, x, y, [(0, 0, 5, 4)], seed=v)
    if variant == 'mabes':
        # tiang bendera & lambang bintang
        iso.box(w + 10, lb + 8, w + 11, lb + 9, 0, 60, 'steel2', 'steel0', 'steel1')
        iso.side_y(lb + 9.01, w + 11, w + 19, 52, 56, 'red1')
        iso.side_y(lb + 9.01, w + 11, w + 19, 48, 52, 'whiteHi')
        iso.side_x(w + 0.6, d / 2 + 27, d / 2 + 37, 52, 56, lambda v, z: 'yellow1' if abs(v - (d / 2 + 32)) + abs(z - 54) < 2.5 else None)
    lights.append({'x': w + 12, 'y': d / 2, 'z': 18, 'radius': 90, 'color': '#fff1d6', 'intensity': 0.9, 'flicker': 0.01})
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy), {'lights': lights}


# ---------------- pasar ----------------

STALLS = {'merah': ('red2', 'red1', 'red0'), 'biru': ('blue2', 'blue1', 'blue0'), 'hijau': ('green2', 'green1', 'green0'), 'kuning': ('yellow2', 'yellow1', 'yellow0')}
PRODUCE = ['green2', 'red2', 'tarp2', 'yellow1', 'green1', 'red1', 'wood2']


def paint_stall(variant: str):
    w, d = 32, 24
    tarp = STALLS[variant]
    cv, iso = stage(w, d, 34, margin=12)
    iso.shadow(-1, -1, w + 2, d + 4)
    for u, v in ((0, 0), (w - 1.5, 0), (0, d - 1.5), (w - 1.5, d - 1.5)):
        iso.box(u, v, u + 1.5, v + 1.5, 0, 24, 'yellow1', 'yellow0', 'yellow1')
    iso.box(1, 2, w - 1, d - 2, 0, 10, lambda u, v: 'wood3', 'wood1', lambda u, z: 'wood1' if int(z) in (3, 7) else 'wood2')
    k = 0
    u = 2.0
    while u < w - 3:
        v = 3.0
        while v < d - 5:
            col = PRODUCE[(k * 5 + len(variant)) % len(PRODUCE)]
            hgt = 1 + (k % 3)
            iso.box(u, v, u + 2.6, v + 2.6, 10, 10 + hgt, col, DARKER.get(col, col), col)
            iso.put(u + 0.6, v + 0.6, 10 + hgt, 'whiteHi' if k % 4 == 0 else col)
            k += 1
            v += 3.2
        u += 3.2
    iso.quad([(-2, -2, 27), (w + 2, -2, 27), (w + 2, d + 3, 21), (-2, d + 3, 21)], lambda x, y: tarp[0] if (x // 8) % 2 else tarp[1])
    iso.quad([(-2, d + 3, 21), (w + 2, d + 3, 21), (w + 2, d + 3, 18.5), (-2, d + 3, 18.5)], tarp[2])
    iso.box(w - 8, d - 1, w - 2, d + 4, 0, 5, 'wood2', 'wood0', lambda u, z: 'wood1' if int(u * 2) % 2 else 'wood2')   # keranjang
    iso.box(w - 7.5, d - 0.5, w - 2.5, d + 3.5, 5, 6.5, 'red2' if variant != 'merah' else 'green2', 'red0', 'red1')
    sel_out(cv)
    meta = {'lights': [{'x': w / 2, 'y': d / 2, 'z': 20, 'radius': 40, 'color': '#ffd28a', 'intensity': 0.55, 'flicker': 0.05}]}
    return trim(cv, iso.ox, iso.oy), meta


# ---------------- stasiun & rel ----------------

def paint_rail():
    w, d = 16, 64
    cv, iso = stage(w, d, 2, margin=4)
    iso.top(0, 0, w, d, 0, lambda u, v: 'stone1' if (int(u * 2) * 3 + int(v * 2) * 7) % 5 == 0 else 'stone2')
    v = 1
    while v < d:
        iso.box(1.5, v, w - 1.5, v + 1.6, 0, 0.6, 'wood2', 'wood0', 'wood1')
        v += 4
    for u in (4, w - 5):
        iso.box(u, 0, u + 1, d, 0.6, 1.4, 'steel2', 'steel0', 'steel1')
        iso.line((u, 0, 1.4), (u, d, 1.4), 'steel3')
    return trim(cv, iso.ox, iso.oy, pad=0)


def paint_station():
    w, d, H = 64, 176, 44
    cv, iso = stage(w + 16, d, H + 32, margin=18)
    iso.shadow(-1, -1, w + 16, d + 2)
    ramp = WALLS['white']
    walls(iso, w, d, H, ramp, base=('teal1', 'teal0'))
    trim_c = ('teal2', 'teal1', 'teal0')
    iso.quad([(-3, -3, H), (w + 3, -3, H), (w / 2, -3, H + 18)], trim_c[2])
    iso.quad([(w + 3, -3, H), (w + 3, d + 3, H), (w / 2, d + 3, H + 18), (w / 2, -3, H + 18)], zinc_roof(trim_c[1], trim_c[2]))
    iso.quad([(-3, d + 3, H), (w + 3, d + 3, H), (w / 2, d + 3, H + 18)], trim_c[2])
    iso.side_x(w + 0.01, 0, d, H - 4, H, trim_c[1])
    f = Front(iso, 'x', w, d)
    lights = []
    k = 0
    for v in range(8, d - 14, 18):
        if d / 2 - 30 < v < d / 2 + 20:
            continue
        k += 1
        lit = k % 3 != 1
        f.window(v, 8, 10, 22, lit)
        if lit and k % 2 == 0:
            lights.append(f.light(v, 8, 10, 22))
    cy = d / 2
    iso.box(w - 6, cy - 24, w + 2, cy + 24, 0, H + 10, ramp[0], ramp[1], ramp[0])          # menara jam
    iso.side_x(w + 2.01, cy - 14, cy + 14, 0, 26, 'ink3')
    iso.side_x(w + 2.02, cy - 12, cy + 12, 0, 24, lambda v, z: 'warm2' if (int(v) * 3 + int(z)) % 13 == 0 else 'wood1')
    iso.box(w - 6, cy - 24, w + 2, cy + 24, H + 10, H + 13, trim_c[0], trim_c[2], trim_c[1])
    iso.box(w + 2, cy - 22, w + 3.5, cy + 22, 30, 39, trim_c[1], trim_c[2], trim_c[1])
    text_on_x(iso, w + 3.6, cy, 37.5, 'STASIUN', 'whiteHi')
    iso.disc_x(cy, 48, w + 2.2, 4.4, lambda v, z: 'ink2' if (v - cy) ** 2 + (z - 48) ** 2 > 3.6 ** 2 else 'whiteHi')
    iso.side_x(w + 2.3, cy - 0.5, cy + 0.5, 48, 51, 'ink')
    iso.side_x(w + 2.3, cy - 0.5, cy + 2.5, 48, 49, 'ink')
    iso.box(w, cy - 34, w + 14, cy + 34, 22, 24, trim_c[0], trim_c[2], trim_c[1])          # kanopi peron
    for v in (cy - 32, cy - 12, cy + 10, cy + 30):
        iso.box(w + 12, v, w + 13.5, v + 1.5, 0, 22, 'steel3', 'steel1', 'steel2')
    lights.append({'x': w + 14, 'y': cy, 'z': 18, 'radius': 110, 'color': '#fff1d6', 'intensity': 0.95, 'flicker': 0.01})
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy), {'lights': lights}


# ---------------- pasar malam ----------------

GONDOLA = ['red2', 'yellow1', 'blue2', 'green2', 'pink2', 'tarp2', 'purple2', 'teal2']


def paint_ferris_wheel():
    cv, iso = stage(48, 32, 110, margin=16)
    cx, cy, cz, R = 24, 16, 58, 46
    iso.shadow(4, 6, 44, 26)
    for dx in (-16, 16):
        iso.line((cx + dx, cy - 6, 0), (cx, cy, cz), 'steel0')
        iso.line((cx + dx, cy + 6, 0), (cx, cy, cz), 'steel1')
        iso.line((cx + dx + 1, cy + 6, 0), (cx + 1, cy, cz), 'steel2')
    iso.box(cx - 18, cy - 8, cx + 18, cy + 8, 0, 3, 'wood2', 'wood0', 'wood1')
    pt = lambda a, r: (cx + math.cos(a) * r, cy, cz + math.sin(a) * r)
    for i in range(64):
        a0, a1 = i / 64 * math.tau, (i + 1) / 64 * math.tau
        iso.line(pt(a0, R), pt(a1, R), 'steel3')
        iso.line(pt(a0, R - 3), pt(a1, R - 3), 'steel1')
    lights = []
    for i in range(8):
        a = i / 8 * math.tau + 0.2
        iso.line(pt(a, 0), pt(a, R), 'steel2')
        g = pt(a, R)
        col = GONDOLA[i]
        iso.box(g[0] - 3, cy - 3, g[0] + 3, cy + 3, g[2] - 8, g[2] - 2, col, DARKER.get(col, col), col)
        iso.box(g[0] - 3.5, cy - 3.5, g[0] + 3.5, cy + 3.5, g[2] - 2, g[2] - 0.8, DARKER.get(col, col), 'ink2', DARKER.get(col, col))
        iso.put(g[0], cy, g[2], 'warm3')
        lights.append({'x': g[0], 'y': cy, 'z': g[2], 'radius': 30, 'color': lamp_hex(col), 'intensity': 0.55, 'flicker': 0.15, 'glow': True, 'glowScale': 0.3})
    iso.disc_y(cx, cz, cy + 0.5, 4, lambda u, z: 'yellow1' if (u - cx) ** 2 + (z - cz) ** 2 > 4 else 'warm3')
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy), {'lights': lights}


def paint_carousel():
    cv, iso = stage(48, 48, 56, margin=14)
    c = 24
    iso.shadow(2, 2, 46, 46)
    iso.disc_top(c, c, 0, 23, 'wood1')
    iso.disc_top(c, c, 3, 22, lambda u, v: 'wood3' if (u - c) ** 2 + (v - c) ** 2 < 19 ** 2 else 'yellow0')
    iso.box(c - 1.5, c - 1.5, c + 1.5, c + 1.5, 3, 33, 'yellow1', 'yellow0', 'yellow1')
    horses = ['whiteHi', 'wood2', 'ink3']
    for i in range(8):
        a = i / 8 * math.tau
        x, y = c + math.cos(a) * 16, c + math.sin(a) * 16
        iso.box(x - 0.5, y - 0.5, x + 0.5, y + 0.5, 3, 31, 'yellow1', 'yellow0', 'yellow1')
        hz = 9 + (i % 2) * 3
        col = horses[i % 3]
        iso.box(x - 3, y - 1, x + 3, y + 1, hz, hz + 4, col, DARKER.get(col, 'ink'), col)
        iso.box(x + 2, y - 1, x + 3.5, y + 1, hz + 3, hz + 6, col, DARKER.get(col, 'ink'), col)   # kepala
    for i in range(16):
        t0, t1 = i / 16 * math.tau, (i + 1) / 16 * math.tau
        col = ('red2' if i % 2 else 'whiteHi') if 0 <= (i % 16) <= 7 else ('red1' if i % 2 else 'grey3')
        iso.quad([(c, c, 50), (c + math.cos(t0) * 24, c + math.sin(t0) * 24, 33), (c + math.cos(t1) * 24, c + math.sin(t1) * 24, 33)], col)
    lights = []
    for i in range(6):
        a = i / 6 * math.tau + 0.4
        x, y = c + math.cos(a) * 24, c + math.sin(a) * 24
        iso.put(x, y, 32.5, 'warm3')
        lights.append({'x': x, 'y': y, 'z': 32, 'radius': 34, 'color': '#ffd34a' if i % 2 else '#ff8ae0', 'intensity': 0.5, 'flicker': 0.1, 'glow': True, 'glowScale': 0.3})
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy), {'lights': lights}


def paint_string_lights():
    cv, iso = stage(4, 64, 34, margin=10)
    iso.box(1, 0, 2.4, 1.4, 0, 30, 'wood2', 'wood0', 'wood1')
    iso.box(1, 62, 2.4, 63.4, 0, 30, 'wood2', 'wood0', 'wood1')
    prev = (1.7, 0.7, 29)
    lights = []
    for i in range(1, 17):
        y = i / 16 * 62 + 0.7
        sag = math.sin(i / 16 * math.pi) * 7
        cur = (1.7, y, 29 - sag)
        iso.line(prev, cur, 'ink2')
        x, yy = iso.p(cur[0], cur[1], cur[2] - 1)
        col = BULBS[i % len(BULBS)]
        cv.rect(int(x) - 1, int(yy), 2, 2, col)
        cv.put(int(x) - 1, int(yy), 'warm3')
        if i % 4 == 2:
            lights.append({'x': cur[0], 'y': cur[1], 'z': cur[2], 'radius': 28, 'color': lamp_hex(col), 'intensity': 0.45, 'flicker': 0.12, 'glow': True, 'glowScale': 0.25})
        prev = cur
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy), {'lights': lights}
