"""
Properti angkringan (density 2x): gerobak 4 varian, bangku, meja lesehan, tikar.
Geometri alas sama dengan aset lama (unit: 16 = 1 ubin) supaya tenda, lampu, kursi
pelanggan, dan titik asap tetap pas. Detail kecil diletakkan per piksel.
"""
from __future__ import annotations

from px import SHADOW, Canvas, Iso

# Satu tingkat lebih gelap dalam ramp yang sama (untuk garis tepi selektif / sel-out).
DARKER = {
    'wood4': 'wood2', 'wood3': 'wood1', 'wood2': 'wood0', 'wood1': 'wood0', 'wood0': 'ink',
    'tarp3': 'tarp1', 'tarp2': 'tarp0', 'tarp1': 'tarp0', 'tarp0': 'ink', 'cream': 'wall0',
    'green2': 'green0', 'green1': 'green0', 'green0': 'ink',
    'blue3': 'blue1', 'blue2': 'blue0', 'blue1': 'blue0', 'blue0': 'ink',
    'steel3': 'steel1', 'steel2': 'steel0', 'steel1': 'steel0', 'steel0': 'ink',
    'yellow2': 'yellow0', 'yellow1': 'yellow0', 'yellow0': 'wood0',
    'red2': 'red0', 'red1': 'red0', 'red0': 'ink', 'white': 'grey2', 'whiteHi': 'grey3', 'grey3': 'grey1',
    'glass2': 'glass0', 'glass1': 'glass0', 'glass0': 'ink2', 'wall1': 'wall0', 'wall0': 'wood1', 'wall2': 'wall0',
    'warm3': 'warm1', 'warm2': 'warm1', 'warm1': 'ember', 'grass3': 'grass1', 'grass2': 'grass0', 'grass1': 'grass0',
}


def sel_out(cv: Canvas) -> None:
    """Garis tepi selektif: piksel luar memakai versi gelap warna tetangganya (bukan hitam rata)."""
    add = []
    for y in range(cv.h):
        for x in range(cv.w):
            if cv.px[y][x] is not None:
                continue
            best = None
            for nx, ny in ((x, y + 1), (x - 1, y), (x + 1, y), (x, y - 1)):
                c = cv.get(nx, ny)
                if c not in (None, SHADOW):
                    best = c
                    break
            if best:
                add.append((x, y, DARKER.get(best, 'ink')))
    for x, y, c in add:
        cv.put(x, y, c)


def trim(cv: Canvas, ax: int, ay: int, pad: int = 1) -> tuple[Canvas, int, int]:
    x0, y0, x1, y1 = cv.bbox()
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(cv.w - 1, x1 + pad), min(cv.h - 1, y1 + pad)
    out = Canvas(x1 - x0 + 1, y1 - y0 + 1)
    for j in range(out.h):
        for i in range(out.w):
            out.px[j][i] = cv.px[y0 + j][x0 + i]
    return out, ax - x0, ay - y0


def stage(foot_w: float, foot_d: float, height: float, margin: int = 12) -> tuple[Canvas, Iso]:
    w = int(2 * (foot_w + foot_d) + margin * 2)
    h = int(2 * height + (foot_w + foot_d) + margin * 2)
    ox = int(2 * foot_d + margin)
    oy = int(2 * height + margin)
    cv = Canvas(w, h)
    return cv, Iso(cv, ox, oy)


from font import text_on_y as text_on_y_face  # noqa: E402


CART_STYLES = {
    'basic': dict(top='wood3', left='wood2', right='wood1', groove='wood1', counter=('wood4', 'wood3', 'wood2'), pole=('yellow1', 'yellow0'), ring='wood1', trim=None, sign=None),
    'standar': dict(top='green2', left='green1', right='green0', groove='green0', counter=('wood4', 'wood3', 'wood2'), pole=('yellow1', 'yellow0'), ring='wood1', trim='cream', sign='WEDANG'),
    'modern': dict(top='blue2', left='blue1', right='blue0', groove='blue0', counter=('steel3', 'steel2', 'steel1'), pole=('steel2', 'steel1'), ring='steel0', trim='whiteHi', sign='MODERN'),
    'premium': dict(top='wood2', left='wood1', right='wood0', groove='wood0', counter=('wood3', 'wood2', 'wood1'), pole=('wood2', 'wood1'), ring='yellow1', trim='yellow1', sign='JURAGAN'),
    # Kosmetik hadiah khas Lucky Box (src/config/luckyExclusives.ts): lembar terpisah props/cart_lucky.
    'lurik': dict(top='olive1', left='green0', right='ink2', groove='ink2', counter=('wood4', 'wood3', 'wood2'), pole=('yellow1', 'yellow0'), ring='wood1', trim='yellow1', sign=None, stripes='yellow0'),
    'keraton': dict(top='ink3', left='ink2', right='ink', groove='ink', counter=('wood2', 'wood1', 'wood0'), pole=('ink3', 'ink2'), ring='yellow1', trim='yellow2', sign='NDALEM'),
}
CART_LIGHT_RADIUS = {'basic': 112, 'standar': 120, 'modern': 136, 'premium': 136, 'lurik': 124, 'keraton': 150}
CART_LAMP = {'basic': '#ffcf7a', 'standar': '#ffcf7a', 'modern': '#ffe9bf', 'premium': '#ffcf7a', 'lurik': '#ffd27a', 'keraton': '#ffe2a0'}


def pole(iso: Iso, u, v, z0, z1, col, ring):
    light, dark = col
    iso.box(u, v, u + 1.5, v + 1.5, z0, z1, light, dark, light)
    for z in range(int(z0) + 6, int(z1), 10):
        iso.side_y(v + 1.5, u, u + 1.5, z, z + 1, ring)
        iso.side_x(u + 1.5, v, v + 1.5, z, z + 1, ring)


def paint_cart(variant: str) -> tuple[Canvas, int, int]:
    st = CART_STYLES[variant]
    cv, iso = stage(32, 14, 58, margin=14)
    top_z = 18.5
    iso.shadow(-2, -1, 34, 17)
    # kaki & pegangan dorong (di belakang)
    for u, v in ((1, 1), (29, 1)):
        iso.box(u, v, u + 2, v + 2, 0, 7, 'wood1', 'wood0', 'wood1')
    for v in (2, 10.8):
        iso.box(-9, v, 1, v + 1.2, 11, 12.2, 'wood2', 'wood0', 'wood1')
    pole(iso, 0, 0, top_z, top_z + 34, st['pole'], st['ring'])
    pole(iso, 30.5, 0, top_z, top_z + 34, st['pole'], st['ring'])
    for u, v in ((1, 11), (29, 11)):
        iso.box(u, v, u + 2, v + 2, 0, 7, 'wood1', 'wood0', 'wood1')

    # kabinet dengan papan (garis alur) & pintu laci
    def left_face(u, z):
        if int(z * 2) in (19, 26) or (int(u) in (8, 16, 24) and int(u * 2) % 2 == 0):
            return st['groove']
        if 2 <= u < 7 and 7.5 <= z < 15.5:
            return st['right'] if (u < 2.5 or u >= 6.5 or z < 8 or z >= 15) else st['left']
        if st.get('stripes') and int(u * 2) % 5 == 0:
            return st['stripes']
        return st['left']

    def right_face(v, z):
        if int(z * 2) in (19, 26):
            return 'ink2' if variant == 'premium' else DARKER.get(st['right'], 'ink')
        return st['right']
    iso.side_x(32, 0, 14, 6, 17, right_face)
    iso.side_y(14, 0, 32, 6, 17, left_face)
    iso.put(6, 14.1, 11.5, 'warm2')  # gagang laci
    if st['trim']:
        iso.side_y(14.01, 0, 32, 16.5, 17, st['trim'])
        iso.side_x(32.01, 0, 14, 16, 17, DARKER.get(st['trim'], st['trim']))
        iso.side_y(14.01, 0, 32, 6, 6.8, st['trim'])
    if st['sign']:
        text_on_y_face(iso, 14, 17, 16, st['sign'], st['trim'] or 'cream')

    # roda kayu di sisi depan
    def wheel(u, z):
        du, dz = u - 22, z - 5.5
        r2 = du * du + dz * dz
        if r2 > 5.6 ** 2:
            return None
        if r2 > 4.5 ** 2:
            return 'ink2'
        if r2 > 3.5 ** 2:
            return 'wood3'
        if r2 < 1.2 ** 2:
            return 'steel2'
        for k in range(6):
            import math
            a = k * math.pi / 3
            ca, sa = math.cos(a), math.sin(a)
            if abs(du * sa - dz * ca) < 0.55 and du * ca + dz * sa > 0:
                return 'wood3'
        return 'wood0'
    iso.side_y(14.6, 16, 28, -1, 12, wheel)

    # meja atas (sedikit menjorok)
    c_top, c_left, c_right = st['counter']
    iso.box(-1, -1, 33, 15, 17, 18.5, c_top, c_right, c_left)

    # etalase: piring sate & bacem, lalu bingkai kaca
    for i in range(6):
        u = 3.5 + i * 4.4
        iso.top(u, 1.8, u + 3.2, 5, top_z + 0.4, 'white')
        food = ('wood1', 'wood2') if i % 2 else ('tarp0', 'wood2')
        iso.box(u + 0.5, 2.3, u + 2.7, 4.5, top_z + 0.5, top_z + 2, food[1], food[0], food[1])
        iso.put(u + 1.2, 3.2, top_z + 2.2, 'wood3')
    frame = 'wood1' if variant != 'modern' else 'steel1'
    for u in (2, 30):
        iso.line((u, 6.5, top_z), (u, 6.5, top_z + 8), frame)
    iso.line((2, 6.5, top_z + 8), (30, 6.5, top_z + 8), frame)
    iso.line((30, 0.5, top_z + 8), (30, 6.5, top_z + 8), frame)
    iso.line((2, 0.5, top_z + 8), (2, 6.5, top_z + 8), frame)
    # kilau kaca: garis miring tipis
    for k in (5, 19):
        iso.line((k, 6.5, top_z + 6), (k + 2, 6.5, top_z + 3), 'glass2')

    # nasi kucing (bungkus kertas + daun)
    for i in range(4):
        for j in range(2):
            u, v = 2.5 + i * 3.5, 8 + j * 3
            iso.box(u, v, u + 2.8, v + 2.6, top_z, top_z + 1.6, 'cream', 'wall0', 'wall1')
            iso.top(u, v + 1, u + 2.8, v + 1.8, top_z + 1.6, 'green1')
    # toples kerupuk
    iso.box(17.3, 8.3, 20.1, 11.1, top_z, top_z + 3.4, 'yellow2', 'wall0', 'wall1')
    iso.top(17, 8, 20.4, 11.4, top_z + 3.6, 'steel2')
    iso.line((17.5, 11.4, top_z + 1), (17.5, 11.4, top_z + 3), 'glass2')
    # nampan gorengan
    iso.box(21.5, 8, 30.5, 13.2, top_z, top_z + 0.8, 'steel2', 'steel0', 'steel1')
    for k, (u, v) in enumerate(((22.8, 9), (25, 9.4), (27.4, 9.1), (23.6, 11), (26, 11.4), (28.6, 11), (24.4, 12.4), (27, 12.6))):
        iso.put(u, v, top_z + 1.2, 'yellow0' if k % 2 else 'wood3')
        iso.put(u + 0.6, v, top_z + 1.2, 'wood3' if k % 2 else 'yellow1')
    # gelas teh
    iso.box(13.5, 11.5, 15.1, 13.1, top_z, top_z + 2.4, 'wood1', 'tarp0', 'ember')

    pole(iso, 0, 12.5, top_z, top_z + 31, st['pole'], st['ring'])
    pole(iso, 30.5, 12.5, top_z, top_z + 31, st['pole'], st['ring'])

    # lampu gantung
    iso.line((16, 13.5, 49), (16, 13.5, 37), 'ink')
    iso.box(14.6, 12.1, 17.4, 14.9, 36, 37, 'steel1', 'steel0', 'steel1')
    iso.box(15.2, 12.7, 16.8, 14.3, 32.5, 36, 'warm3', 'warm1', 'warm2')
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


def paint_bench(axis: str, variant: str, back: str = 'far', part: str = 'all') -> tuple[Canvas, int, int]:
    """Bangku panjang. Premium punya sandaran di satu sisi panjang:
    back='far'  = sandaran di sisi jauh dari kamera (utara untuk x, barat untuk y), digambar bersama dudukan;
    back='near' = sandaran di sisi dekat kamera (selatan / timur). Untuk 'near', dudukan (part='seat') dan
    sandaran (part='back') diekspor terpisah supaya sandaran bisa digambar DI DEPAN pelanggan yang duduk
    menghadap angkringan (punggung ke kamera)."""
    premium = variant == 'premium'
    top, left, right = ('wood2', 'wood1', 'wood0') if premium else ('wood3', 'wood2', 'wood1')
    fw, fd = (32, 6) if axis == 'x' else (6, 32)
    cv, iso = stage(fw, fd, 14, margin=6)

    def backrest():
        if axis == 'x':
            v0 = -0.5 if back == 'far' else fd - 0.5
            iso.box(0, v0, fw, v0 + 1, 7.8, 13.8, top, right, left)
        else:
            u0 = -0.5 if back == 'far' else fw - 0.5
            iso.box(u0, 0, u0 + 1, fd, 7.8, 13.8, top, right, left)

    if part == 'back':
        backrest()
        sel_out(cv)
        return trim(cv, iso.ox, iso.oy)
    iso.shadow(0.5, 0.5, fw - 0.5, fd - 0.5)
    legs = [(2, 0.5, 3.5, 5.5), (28.5, 0.5, 30, 5.5)] if axis == 'x' else [(0.5, 2, 5.5, 3.5), (0.5, 28.5, 5.5, 30)]
    for u0, v0, u1, v1 in legs:
        iso.box(u0, v0, u1, v1, 0, 6, 'wood1', 'wood0', 'wood1')

    def plank(a, b):
        # dua papan dengan celah di tengah + serat kayu jarang
        mid = (fd if axis == 'x' else fw) / 2
        across = b if axis == 'x' else a
        along = a if axis == 'x' else b
        if abs(across - mid) < 0.5:
            return left
        if int(along * 1.7) % 9 == 0 and across < mid:
            return left
        return top
    iso.top(0, 0, fw, fd, 7.8, plank)
    iso.side_x(fw, 0, fd, 6, 7.8, right)
    iso.side_y(fd, 0, fw, 6, 7.8, left)
    if premium:
        cush = ('red2', 'red1', 'red0')
        spots = [(1.5, 0.8, 9.5, 5.2), (12, 0.8, 20, 5.2), (22.5, 0.8, 30.5, 5.2)] if axis == 'x' else [(0.8, 1.5, 5.2, 9.5), (0.8, 12, 5.2, 20), (0.8, 22.5, 5.2, 30.5)]
        for u0, v0, u1, v1 in spots:
            iso.box(u0, v0, u1, v1, 7.8, 9, cush[0], cush[2], cush[1])
            iso.put((u0 + u1) / 2, (v0 + v1) / 2, 9, 'red0')
        if back == 'far' and part == 'all':
            backrest()
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


def paint_low_table() -> tuple[Canvas, int, int]:
    cv, iso = stage(14, 10, 12, margin=6)
    iso.shadow(0.5, 0.5, 13.5, 9.5)
    for u, v in ((1, 1), (11.5, 1), (1, 7.5), (11.5, 7.5)):
        iso.box(u, v, u + 1.5, v + 1.5, 0, 4, 'wood1', 'wood0', 'wood1')
    iso.box(0, 0, 14, 10, 4, 5.4, lambda u, v: 'wood2' if int(u * 2) % 7 == 0 else 'wood3', 'wood1', 'wood2')
    iso.box(2, 2, 3.6, 3.6, 5.4, 7.8, 'wood1', 'tarp0', 'ember')       # gelas teh
    iso.box(4.5, 6, 6.1, 7.6, 5.4, 7.8, 'ink2', 'ink', 'wood0')        # gelas kopi
    iso.top(7.5, 2.5, 12.5, 6.5, 5.6, 'white')                           # piring
    iso.box(8.5, 3.2, 11.5, 5.6, 5.6, 6.6, 'yellow1', 'wood2', 'yellow0')  # gorengan
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


def paint_mat() -> tuple[Canvas, int, int]:
    cv, iso = stage(28, 28, 2, margin=4)
    stripes = ['red1', 'cream', 'green1', 'cream', 'red1', 'yellow1', 'red1', 'cream']

    def fn(u, v):
        if u < 1.2 or v < 1.2 or u > 26.8 or v > 26.8:
            return 'red0'
        c = stripes[int(u / 2) % len(stripes)]
        # anyaman: piksel gelap tiap beberapa baris
        if int(v * 2) % 6 == 0 and int(u) % 2 == 0:
            return DARKER.get(c, c) if c != 'cream' else 'wall1'
        return c
    iso.top(0, 0, 28, 28, 0.5, fn)
    return trim(cv, iso.ox, iso.oy, pad=0)
