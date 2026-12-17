"""
Objek dunia (density 2x) bagian 1: tenda, anglo & api, perabot jalan, kendaraan, lampu, tiang, pohon.
Alas & titik metadata (lampu, asap, kabel) sama dengan aset lama supaya peta & cahaya tetap pas.
Setiap fungsi mengembalikan (kanvas, jangkarX, jangkarY) dan, bila perlu, metadata.
"""
from __future__ import annotations

import math

from font import text_flat, text_on_y
from props import DARKER, sel_out, stage, trim
from px import SHADOW, Canvas, Iso

DARKER.update({
    'stone3': 'stone1', 'stone2': 'stone0', 'stone1': 'stone0', 'stone0': 'ink', 'grey2': 'grey1', 'grey1': 'ink3',
    'teal2': 'teal0', 'teal1': 'teal0', 'teal0': 'ink', 'purple2': 'purple0', 'purple1': 'purple0', 'pink2': 'pink0', 'pink1': 'pink0',
    'ember': 'tarp0', 'skin2': 'skin0', 'skin3': 'skin1', 'ink3': 'ink', 'ink2': 'ink', 'olive1': 'olive0', 'dirt2': 'dirt0', 'dirt3': 'dirt1',
})

BULBS = ['red2', 'yellow1', 'glass1', 'green2', 'pink2']


def lamp_hex(name: str) -> str:
    from px import PAL
    r, g, b = PAL[name]
    return f'#{r:02x}{g:02x}{b:02x}'


# ---------------- angkringan ----------------

# Gaya tenda: upgrade (orange, lights) dan kosmetik hadiah khas Lucky Box (batik, senja).
CANOPY_STYLES = {
    'orange': dict(a=('tarp1', 'tarp2', 'tarp0'), b=('cream', 'whiteHi', 'wall1'), banner=('blue1', 'blue2'), text='cream', bulbs=None, motif=None),
    'lights': dict(a=('tarp1', 'tarp2', 'tarp0'), b=('cream', 'whiteHi', 'wall1'), banner=('blue1', 'blue2'), text='cream', bulbs=BULBS, motif=None),
    'batik': dict(a=('wood1', 'wood2', 'wood0'), b=('wall2', 'cream', 'wall0'), banner=('ink2', 'ink3'), text='yellow2', bulbs=['yellow1'], motif='wood1'),
    'senja': dict(a=('tarp2', 'tarp3', 'tarp1'), b=('purple1', 'purple2', 'purple0'), banner=('night1', 'night2'), text='warm3', bulbs=['warm3', 'yellow1'], motif=None),
}


def paint_canopy(variant: str):
    cs = CANOPY_STYLES[variant]
    w, d, zb, zf = 52, 34, 54, 48
    cv, iso = stage(w, d, 62, margin=10)
    sw = w / 8

    def tarp(px_, py_):
        return None
    # terpal bergaris miring (belakang tinggi, depan rendah)
    for i in range(8):
        u0, u1 = i * sw, (i + 1) * sw
        base, light, _ = cs['b'] if i % 2 else cs['a']
        iso.quad([(u0, 0, zb), (u1, 0, zb), (u1, d, zf), (u0, d, zf)], base)
        # sorot di tepi kiri tiap garis (cahaya dari kiri)
        iso.quad([(u0, 0, zb), (u0 + 1, 0, zb), (u0 + 1, d, zf), (u0, d, zf)], light)
        if cs['motif'] and i % 2:
            # motif parang sederhana: titik miring di garis terang
            for k in range(5):
                t = 0.1 + k * 0.18
                x, y = iso.p(u0 + 1.5 + (k % 2) * 2, d * t, zb - 6 * t)
                cv.rect(int(x), int(y), 2, 1, cs['motif'])
    # lipatan di tengah: satu garis lebih gelap
    for i in range(8):
        u0, u1 = i * sw, (i + 1) * sw
        dark = cs['b'][2] if i % 2 else cs['a'][2]
        t = 0.47
        iso.quad([(u0, d * t, zb - 6 * t), (u1, d * t, zb - 6 * t), (u1, d * (t + 0.04), zb - 6 * (t + 0.04)), (u0, d * (t + 0.04), zb - 6 * (t + 0.04))], dark)
    # ketebalan sisi kanan
    iso.quad([(w, 0, zb), (w, d, zf), (w, d, zf - 1.5), (w, 0, zb - 1.5)], cs['a'][2])
    # spanduk bergerigi
    bh = 7
    iso.side_y(d, 0, w, zf - bh, zf, cs['banner'][0])
    iso.side_y(d + 0.01, 0, w, zf - 1, zf, cs['banner'][1])
    for u in range(0, w, 4):
        iso.quad([(u, d, zf - bh), (u + 4, d, zf - bh), (u + 2, d, zf - bh - 2)], cs['banner'][0])
    text_on_y(iso, d, w / 2, zf - 1, 'ANGKRINGAN', cs['text'])
    lights = []
    bulbs = cs['bulbs']
    if bulbs:
        for k, u in enumerate(range(2, w, 4)):
            sag = math.sin(((u % 16) / 16) * math.pi) * 1.6
            nxt = math.sin((((u + 4) % 16) / 16) * math.pi) * 1.6
            iso.line((u, d + 0.2, zf - bh - 2 - sag), (u + 4, d + 0.2, zf - bh - 2 - nxt), 'ink2')
            x, y = iso.p(u, d + 0.3, zf - bh - 3 - sag)
            cv.rect(int(x), int(y), 2, 2, bulbs[(u // 4) % len(bulbs)])
            cv.put(int(x), int(y), 'warm3')
        lights = [{'x': u, 'y': d, 'z': zf - 10, 'radius': 46, 'color': lamp_hex(bulbs[i % len(bulbs)]), 'intensity': 0.55, 'flicker': 0.12, 'glow': True, 'glowScale': 0.35} for i, u in enumerate([6, 20, 34, 48])]
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy), ({'lights': lights} if lights else None)


def kettle(cv: Canvas, x: int, y: int, big: bool):
    """Ceret aluminium, diketik tangan (x, y = titik alas di layar)."""
    rows = [
        '....oooo......',
        '...oGgggo.....',
        '..oGgggggo..oo',
        '.oGWgggggGo.og',
        '.oGWggggggGog.',
        'oGWgggggggGGo.',
        'oGgggggggggGo.',
        'oGgggggggggGo.',
        '.oGGgggggGGo..',
        '..oooooooo....',
    ] if big else [
        '..ooo.....',
        '.oGggo..o.',
        'oGWgggGoo.',
        'oGgggggo..',
        'oGgggGGo..',
        '.oooooo...',
    ]
    leg = {'o': 'steel0', 'g': 'steel2', 'G': 'steel1', 'W': 'steel3'}
    cv.grid(x - len(rows[0]) // 2, y - len(rows) + 1, rows, leg)


def paint_stove():
    cv, iso = stage(12, 14, 40, margin=14)
    iso.shadow(0, 0, 12, 14)
    for u, v in ((0.5, 0.5), (10, 0.5), (0.5, 12), (10, 12)):
        iso.box(u, v, u + 1.5, v + 1.5, 0, 14, 'wood1', 'wood0', 'wood1')
    iso.box(0, 0, 12, 14, 14, 16, lambda u, v: 'wood2' if int(u * 2) % 6 == 0 else 'wood3', 'wood1', 'wood2')
    # anglo tanah liat (tungku)
    iso.box(1.5, 1.5, 10.5, 10, 16, 22, 'tarp0', 'tarp0', 'tarp1')
    iso.side_y(10, 1.5, 10.5, 16, 22, lambda u, z: 'tarp2' if int(u) == 2 else ('tarp0' if int(z * 2) == 38 else 'tarp1'))
    iso.box(1, 1, 11, 10.5, 22, 23.2, 'tarp2', 'tarp0', 'tarp1')
    iso.top(2.2, 2.2, 9.8, 9.2, 23.3, lambda u, v: 'ember' if (int(u * 2) * 7 + int(v * 2) * 3) % 11 == 0 else ('ink2' if (int(u * 2) + int(v * 2)) % 3 else 'ink'))
    iso.side_y(10.02, 4, 8, 17, 20, 'ink')                 # lubang angin
    iso.side_y(10.05, 4.8, 7.2, 17.4, 19, 'ember')
    # ceret besar di atas anglo, dua ceret kecil di meja
    for (u, v, z, big) in ((2.6, 12.3, 16, False), (8.6, 12.6, 16, False), (6, 5.5, 23.5, True)):
        x, y = iso.p(u, v, z)
        kettle(cv, int(x), int(y), big)
    sel_out(cv)
    meta = {'lights': [{'x': 6, 'y': 9, 'z': 20, 'radius': 58, 'color': '#ff8a3a', 'intensity': 0.85, 'flicker': 0.28, 'glow': True, 'glowScale': 0.55}], 'smoke': {'x': 6, 'y': 5.5, 'z': 34}}
    return trim(cv, iso.ox, iso.oy), meta


FLAMES = [  # lidah api di tepi depan anglo, 3 frame
    [(0, 0, 2), (3, 1, 3), (6, 0, 2), (9, 1, 2), (12, 0, 3), (15, 1, 2)],
    [(1, 0, 3), (4, 1, 2), (7, 0, 3), (10, 1, 3), (13, 0, 2), (16, 1, 2)],
    [(0, 1, 2), (2, 0, 2), (5, 1, 3), (8, 0, 2), (11, 1, 2), (14, 0, 3)],
]


def paint_fire_frames(stove_canvas: Canvas, ax: int, ay: int):
    """Frame api dengan ukuran & jangkar sama dengan anglo; hanya piksel api & lubang angin menyala."""
    out = []
    for fi, flames in enumerate(FLAMES):
        cv = Canvas(stove_canvas.w, stove_canvas.h)
        iso = Iso(cv, ax, ay)
        iso.side_y(10.08, 4.8, 7.2, 17.4, 19, 'warm2' if fi == 1 else 'warm1')
        x0, y0 = iso.p(2.4, 9.6, 23.4)
        for dx, dy, h in flames:
            x = int(x0 + dx)
            y = int(y0 - dx * 0.5) - dy
            for k in range(h):
                cv.put(x, y - k, 'warm3' if k == h - 1 else ('ember' if k == 0 else 'warm1'))
        out.append(cv)
    return out


# ---------------- perabot jalan ----------------

def paint_trash_bin():
    cv, iso = stage(6, 6, 14, margin=6)
    iso.shadow(0, 0, 6.5, 6.5)
    iso.box(0, 0, 6, 6, 0, 10, 'green1', 'green0', 'green1')
    iso.side_y(6, 0, 6, 0, 10, lambda u, z: 'green2' if int(u) == 1 else ('green0' if 3 <= z < 4 else 'green1'))
    iso.side_x(6, 0, 6, 3, 4, 'ink2')
    iso.box(-0.4, -0.4, 6.4, 6.4, 10, 11.2, 'green2', 'green0', 'green1')
    iso.put(3, 6.1, 7, 'whiteHi')  # stiker kecil
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


def leaves(cv: Canvas, cx: float, cy: float, blobs, ramp=('grass0', 'grass1', 'grass2', 'grass3'), seed=0):
    """Rimbun daun dari beberapa gumpal. Cahaya dari kiri-atas, 3 nada + bintik sorot jarang."""
    dark, mid, light, hi = ramp
    for (dx, dy, rx, ry) in blobs:
        cv.ellipse(cx + dx + 1, cy + dy + 1.5, rx, ry, dark)
    for bi, (dx, dy, rx, ry) in enumerate(blobs):
        bx, by = cx + dx, cy + dy

        def shade(x, y, bx=bx, by=by, rx=rx, ry=ry, bi=bi):
            lx = (x + 0.5 - (bx - rx * 0.35)) / rx
            ly = (y + 0.5 - (by - ry * 0.45)) / ry
            t = 1 - math.hypot(lx, ly) / 1.45
            if t > 0.55 and (x * 3 + y * 5 + seed + bi) % 9 == 0:
                return hi
            return light if t > 0.45 else mid if t > 0.08 else dark
        cv.ellipse(bx, by, rx, ry, shade)


def paint_plant_pot():
    cv, iso = stage(6, 6, 18, margin=8)
    iso.shadow(0, 0, 6.5, 6.5)
    iso.box(0.5, 0.5, 5.5, 5.5, 0, 4.5, 'tarp1', 'tarp0', 'tarp1')
    iso.box(0, 0, 6, 6, 4.5, 5.5, 'tarp2', 'tarp0', 'tarp1')
    x, y = iso.p(3, 3, 9)
    leaves(cv, x, y + 1, [(-4, 2, 6, 5), (4, 2, 6, 5), (0, -3, 7, 6)], seed=3)
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


def paint_sign_board():
    cv, iso = stage(28, 3, 34, margin=12)
    iso.shadow(4, 0, 24, 3)
    cx, cy = iso.p(14, 1.5, 21)
    w, h = 62, 32
    x0, y0 = int(cx - w / 2), int(cy - h / 2)
    ground = int(iso.p(14, 1.5, 0)[1])
    for px_ in (x0 + 10, x0 + w - 14):
        cv.rect(px_, y0 + h - 1, 4, ground - (y0 + h) + 2, 'wood1')
        cv.rect(px_, y0 + h - 1, 1, ground - (y0 + h) + 2, 'wood2')
    cv.rect(x0, y0, w, h, 'wood0')
    cv.rect(x0 + 2, y0 + 2, w - 4, h - 4, 'yellow0')
    cv.rect(x0 + 4, y0 + 4, w - 8, h - 8, 'green0')
    cv.rect(x0 + 4, y0 + 4, w - 8, 1, 'green1')
    tw = len(text_flat.__defaults__) if False else 0  # noqa: F841
    def centered(text, y, color):
        from font import spans
        width = len(spans(text)) * 2
        text_flat(cv, int(cx - width / 2), y, text, color, scale=2)
    centered('NASI', y0 + 6, 'warm3')
    centered('KUCING', y0 + 18, 'warm1')
    lx, ly = iso.p(14, 1.5, 30)
    cv.rect(int(lx) - 4, int(ly), 9, 3, 'steel0')
    cv.rect(int(lx), int(ly) + 3, 2, y0 - int(ly) - 3, 'steel0')
    cv.rect(int(lx) - 3, int(ly) + 3, 7, 1, 'warm3')
    sel_out(cv)
    meta = {'lights': [{'x': 14, 'y': 3.5, 'z': 28, 'radius': 48, 'color': '#ffe6bb', 'intensity': 0.7, 'flicker': 0.02, 'glow': True, 'glowScale': 0.3}]}
    return trim(cv, iso.ox, iso.oy), meta


# ---------------- kendaraan ----------------

def wheel(iso: Iso, u, v, r=4.0):
    iso.disc_y(u, r, v, r, lambda uu, z: 'ink' if (uu - u) ** 2 + (z - r) ** 2 > (r * 0.62) ** 2 else ('steel2' if (uu - u) ** 2 + (z - r) ** 2 < (r * 0.25) ** 2 else 'steel0'))


def motorbike(iso: Iso, body: tuple[str, str, str]):
    light, mid, dark = body
    wheel(iso, 4, -0.2)
    wheel(iso, 18, -0.2)
    iso.box(1.5, 1.8, 4.5, 4.2, 6, 8.5, light, dark, mid)
    iso.box(4, 1.5, 15, 4.5, 4, 8, light, dark, mid)
    iso.line((3, 6.2, 5), (10, 6.2, 3), 'steel2')        # knalpot
    iso.box(6, 1.2, 14, 4.8, 8, 9.6, 'ink3', 'ink', 'ink2')  # jok
    iso.box(14.5, 1.2, 16.5, 4.8, 4, 11.5, light, dark, mid)
    iso.line((18, 3, 4), (16.2, 3, 12), 'steel0')
    iso.box(15.2, 0, 16.4, 6, 12, 13, 'ink2', 'ink', 'ink')  # setang
    iso.box(16.6, 2.2, 18.2, 3.8, 10, 11.6, 'warm3', 'warm1', 'warm2')  # lampu depan
    wheel(iso, 4, 6.2)
    wheel(iso, 18, 6.2)


def paint_motorbike(color: str):
    ramps = {'red': ('red2', 'red1', 'red0'), 'blue': ('blue2', 'blue1', 'blue0'), 'black': ('ink3', 'ink2', 'ink')}
    cv, iso = stage(22, 6, 18, margin=6)
    iso.shadow(-1, 0, 23, 7)
    motorbike(iso, ramps[color])
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


def paint_rider(kind: str):
    bike, jacket, box = (('ink3', 'ink2', 'ink'), ('green2', 'green1', 'green0'), ('green2', 'green1', 'green0')) if kind == 'ojol' \
        else (('red2', 'red1', 'red0'), ('tarp2', 'tarp1', 'tarp0'), ('blue2', 'blue1', 'blue0'))
    cv, iso = stage(22, 6, 30, margin=6)
    iso.shadow(-1, 0, 23, 7)
    motorbike(iso, bike)
    iso.box(0.5, 0.6, 5.5, 5.8, 9.6, 15.6, box[0], box[2], box[1])           # kotak antaran
    iso.side_y(5.8, 1.5, 4.5, 11.5, 13.5, 'whiteHi')                         # logo
    iso.box(9, 1.6, 11.4, 4.8, 6, 10, 'blue1', 'blue0', 'blue1')              # celana
    iso.box(7.6, 1.4, 11, 5, 9.6, 16, jacket[0], jacket[2], jacket[1])       # jaket
    iso.box(11, 1.6, 15.6, 2.6, 13.4, 14.6, jacket[1], jacket[2], jacket[1])  # lengan
    iso.box(11, 4.4, 15.6, 5.4, 13.4, 14.6, jacket[1], jacket[2], jacket[1])
    iso.box(8, 1.7, 10.8, 4.7, 16, 18.6, 'skin3', 'skin1', 'skin2')          # leher/wajah
    iso.box(7.6, 1.4, 11.2, 5, 17.6, 20.2, jacket[0], jacket[2], jacket[1])  # helm
    iso.box(10.6, 1.8, 11.4, 4.6, 17.2, 18.4, 'glass1', 'glass0', 'glass1')  # kaca helm
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


def paint_vehicle(kind: str):
    body, stripe, siren = (('whiteHi', 'white', 'grey3'), 'red1', ('red2', 'red0')) if kind == 'ambulans' \
        else (('blue2', 'blue1', 'blue0'), 'whiteHi', ('glass1', 'blue1'))
    cv, iso = stage(34, 14, 26, margin=6)
    iso.shadow(0, 0, 34, 14)
    wheel(iso, 7, -0.2, 5)
    wheel(iso, 27, -0.2, 5)
    iso.box(1, 1, 33, 13, 3, 11, body[0], body[2], body[1])
    iso.box(1, 1, 23, 13, 11, 20, body[0], body[2], body[1])
    iso.box(23, 1.5, 29, 12.5, 11, 17, 'glass1', 'glass0', 'glass1')           # kaca depan
    iso.side_y(13.01, 3, 21, 13, 17, lambda u, z: 'glass0' if (int(u) % 6) != 0 else body[2])  # jendela samping
    iso.side_y(13.02, 1, 33, 7, 9.4, stripe)
    iso.side_x(33.02, 1, 13, 7, 9.4, stripe)
    if kind == 'ambulans':
        iso.side_y(13.03, 13, 17, 12.5, 16.5, lambda u, z: 'red1' if (abs(u - 15) < 0.6 or abs(z - 14.5) < 0.6) else None)
    iso.box(10, 4, 15, 10, 20, 22, siren[0], siren[1], siren[0])
    iso.box(15, 4, 18, 10, 20, 22, siren[1], siren[1], siren[1])
    iso.side_x(33.1, 2, 4, 5, 7, 'warm3')
    iso.side_x(33.1, 10, 12, 5, 7, 'warm3')
    wheel(iso, 7, 13.2, 5)
    wheel(iso, 27, 13.2, 5)
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


# ---------------- tempat duduk tambahan ----------------

def paint_plastic_chairs(part: str = 'all'):
    """Dua kursi plastik saling berhadapan dengan meja kecil di tengah (pelanggan menghadap meja).
    Sandaran kursi kanan ada di sisi dekat kamera, jadi diekspor terpisah (part='back') dan digambar di depan
    pelanggan yang duduk; part='main' = semua kecuali sandaran itu."""
    cv, iso = stage(28, 10, 16, margin=6)
    if part == 'back':
        iso.box(26, 2, 27, 8, 6.2, 12.2, 'red2', 'red0', 'red1')
        sel_out(cv)
        return trim(cv, iso.ox, iso.oy)
    iso.shadow(0, 1, 28, 9)

    def chair(u, back_u):
        for du, dv in ((0, 0), (5, 0), (0, 5), (5, 5)):
            iso.box(u + du, 2 + dv, u + du + 1, 3 + dv, 0, 5, 'red1', 'red0', 'red1')
        iso.box(u, 2, u + 6, 8, 5, 6.2, 'red2', 'red0', 'red1')
        if back_u is not None:
            iso.box(back_u, 2, back_u + 1, 8, 6.2, 12.2, 'red2', 'red0', 'red1')
            iso.side_x(back_u + 1.01, 3, 7, 9, 11, lambda vv, z: 'red0' if int(vv * 2) % 3 == 0 else None)  # lubang sandaran
    chair(1, 0)
    chair(20, 26 if part == 'all' else None)
    iso.box(10, 2, 11, 3, 0, 6, 'steel1', 'steel0', 'steel1')
    iso.box(10, 1, 18, 9, 6, 7, 'whiteHi', 'grey2', 'white')
    iso.box(12, 3, 13.6, 4.6, 7, 9.4, 'wood1', 'tarp0', 'ember')   # gelas teh
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


def paint_umbrella_table():
    cv, iso = stage(24, 24, 40, margin=12)
    iso.shadow(4, 4, 20, 20)
    iso.box(11, 11, 13, 13, 0, 7, 'steel1', 'steel0', 'steel1')
    iso.disc_top(12, 12, 7, 8, lambda u, v: 'wood3' if (u - 12) ** 2 + (v - 12) ** 2 < 7 ** 2 else 'wood2')
    iso.box(11.5, 11.5, 12.5, 12.5, 7, 33, 'steel2', 'steel1', 'steel2')
    r = 15
    for i in range(8):
        t0, t1 = i / 8 * math.tau, (i + 1) / 8 * math.tau
        col = ('teal1', 'teal0') if i % 2 == 0 else ('whiteHi', 'grey3')
        lit = 0 <= i <= 3  # sisi depan lebih terang
        iso.quad([(12, 12, 36), (12 + math.cos(t0) * r, 12 + math.sin(t0) * r, 29), (12 + math.cos(t1) * r, 12 + math.sin(t1) * r, 29)], col[0] if lit else col[1])
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


# ---------------- lampu, tiang, pohon ----------------

def paint_street_lamp():
    cv, iso = stage(4, 4, 72, margin=26)
    iso.box(0, 0, 4, 4, 0, 4, 'steel1', 'steel0', 'steel1')
    iso.box(1, 1, 3, 3, 4, 64, 'steel2', 'steel0', 'steel1')
    iso.side_y(3.01, 1, 3, 4, 64, lambda u, z: 'steel2' if u < 1.6 else 'steel1')
    iso.box(-14, 1.4, 1.5, 2.6, 62, 63.4, 'steel1', 'steel0', 'steel1')
    iso.box(-17, 0.5, -11, 3.5, 59, 62, 'steel1', 'steel0', 'steel1')
    iso.side_y(3.52, -16.5, -11.5, 59, 60, 'warm3')
    sel_out(cv)
    meta = {'lights': [{'x': -14, 'y': 2, 'z': 57, 'radius': 130, 'color': '#ffe6bb', 'intensity': 0.9, 'flicker': 0.01, 'glow': True, 'glowScale': 0.8}]}
    return trim(cv, iso.ox, iso.oy), meta


def paint_power_pole():
    cv, iso = stage(3, 3, 92, margin=22)
    iso.box(0, 0, 3, 3, 0, 86, 'stone3', 'stone1', 'stone2')
    iso.side_y(3, 0, 3, 0, 6, 'stone1')
    iso.side_x(3, 0, 3, 0, 6, 'stone0')
    iso.side_y(3.01, 0.3, 2.7, 28, 34, 'yellow1')   # stiker nomor tiang
    iso.side_y(3.02, 0.3, 2.7, 40, 44, 'white')
    iso.side_y(3.03, 0.8, 2.2, 41, 43, 'ink2')
    iso.box(-8, 0.9, 11, 2.1, 78, 80, 'steel1', 'steel0', 'steel1')
    for u in (-7, 9):
        iso.box(u, 1, u + 1.2, 2, 80, 82.2, 'whiteHi', 'grey2', 'white')
    sel_out(cv)
    meta = {'cableAnchors': [{'x': -6.4, 'y': 1.5, 'z': 82}, {'x': 9.6, 'y': 1.5, 'z': 82}]}
    return trim(cv, iso.ox, iso.oy), meta


def bark(iso: Iso, u, v, w, h):
    iso.box(u, v, u + w, v + w, 0, h, 'wood1', 'wood0', 'wood1')
    iso.side_y(v + w, u, u + w, 0, h, lambda uu, z: 'wood2' if uu - u < w * 0.35 else ('wood0' if int(z) % 7 == 0 else 'wood1'))


def paint_tree(kind: str):
    if kind == 'round':
        cv, iso = stage(16, 16, 70, margin=22)
        iso.shadow(2, 2, 15, 15)
        bark(iso, 6, 6, 4, 24)
        x, y = iso.p(8, 8, 30)
        leaves(cv, x, y, [(-10, -36, 15, 13), (12, -34, 15, 13), (0, -24, 21, 17), (-18, -12, 15, 12), (18, -14, 15, 12), (0, -4, 17, 11)], seed=11)
    else:
        cv, iso = stage(16, 16, 86, margin=22)
        iso.shadow(3, 3, 14, 14)
        bark(iso, 6.5, 6.5, 3, 34)
        x, y = iso.p(8, 8, 36)
        leaves(cv, x, y, [(0, -64, 9, 9), (-8, -52, 12, 10), (8, -54, 12, 10), (0, -38, 16, 13), (-10, -24, 14, 12), (10, -26, 14, 12), (0, -12, 14, 11)],
               ramp=('grass0', 'green0', 'grass1', 'grass2'), seed=4)
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)
