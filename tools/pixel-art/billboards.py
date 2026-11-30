"""
Billboard iklan (density 2x): papan kecil, papan besar (standar & lebar), papan digital, dan iklan dinding.

Setiap jenis digambar langsung untuk dua arah (bukan dicerminkan, supaya arah cahaya tetap benar):
  * sumbu x  → papan memanjang di sumbu x, muka menghadap kiri-bawah layar (sw)
  * sumbu y  → papan memanjang di sumbu y, muka menghadap kanan-bawah layar (se)

Muka papan adalah bidang isometrik (miring 2:1). Area iklan ("adSurface") digambar dengan rumus geser
yang sama persis dengan src/ads/billboard/shear.ts, supaya gambar iklan / placeholder yang digeser di game
pas piksel demi piksel. Metadata adSurface relatif terhadap jangkar sprite (sudut alas objek):
  x, y  = kiri-atas kotak pembatas area iklan (piksel seni)
  w, h  = ukuran gambar iklan sebelum digeser
  skew  = 'down' (kolom j turun j>>1 piksel) atau 'up' (kolom j turun (w-1-j)>>1 piksel)

Placeholder dekoratif (iklan fiktif kampung) digambar datar per ukuran area iklan; game menggesernya saat
dipasang. Semua teks di dalam dunia game tetap bahasa Indonesia (sama seperti papan nama lain).

Pakai: python tools/pixel-art/billboards.py   lalu   npm run assets:pack
"""
from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

from font import spans, text_flat  # noqa: E402
from props import sel_out, stage, trim  # noqa: E402
from px import Canvas, Iso, export_sheet  # noqa: E402

FORCE = '--force' in sys.argv


# ---------------------------------------------------------------- geometri muka papan

def shear_top(j: int, w: int, skew: str) -> int:
    """Pergeseran kolom j (piksel ke bawah). Harus sama dengan shearOffset() di shear.ts."""
    return (j >> 1) if skew == 'down' else ((w - 1 - j) >> 1)


def shear_rect(cv: Canvas, x: int, y: int, w: int, h: int, skew: str, color) -> None:
    """Persegi panjang w×h yang digeser per kolom. color: warna atau fungsi (i, j) -> warna|None."""
    fn = color if callable(color) else (lambda i, j: color)
    for i in range(w):
        top = y + shear_top(i, w, skew)
        for j in range(h):
            c = fn(i, j)
            if c is not None:
                cv.put(x + i, top + j, c)


def stage_for(axis: str, length: float, depth: float, height: float, margin: int):
    """Kanvas cukup untuk alas length×depth di sepanjang sumbu papan."""
    return stage(length, depth, height, margin) if axis == 'x' else stage(depth, length, height, margin)


class Board:
    """
    Proyeksi koordinat lokal papan: a = sepanjang papan, b = tegak lurus (ke arah muka), z = tinggi.
    axis 'x': u = a, v = b (muka = sisi y+). axis 'y': u = b, v = a (muka = sisi x+).
    """

    def __init__(self, iso: Iso, axis: str):
        self.iso, self.axis = iso, axis
        self.skew = 'down' if axis == 'x' else 'up'

    def uv(self, a: float, b: float) -> tuple[float, float]:
        return (a, b) if self.axis == 'x' else (b, a)

    def box(self, a0, b0, a1, b1, z0, z1, top, side_lit, side_dark) -> None:
        """Kotak; side_lit = sisi kiri layar (lebih terang), side_dark = sisi kanan layar."""
        if self.axis == 'x':
            self.iso.box(a0, b0, a1, b1, z0, z1, top, side_dark, side_lit)
        else:
            self.iso.box(b0, a0, b1, a1, z0, z1, top, side_dark, side_lit)

    def shadow(self, a0, b0, a1, b1) -> None:
        u0, v0 = self.uv(a0, b0)
        u1, v1 = self.uv(a1, b1)
        self.iso.shadow(min(u0, u1), min(v0, v1), max(u0, u1), max(v0, v1))

    def quad(self, pts, color) -> None:
        self.iso.quad([(*self.uv(a, b), z) for a, b, z in pts], color)

    def line(self, p, q, color) -> None:
        self.iso.line((*self.uv(p[0], p[1]), p[2]), (*self.uv(q[0], q[1]), q[2]), color)

    def face_rect(self, a0: int, a1: int, bf: int, zt: int) -> tuple[int, int, int]:
        """Kiri-atas kotak pembatas muka di bidang b = bf (a0..a1, puncak zt) → (x, y, lebar) piksel kanvas."""
        o = self.iso
        w = 2 * (a1 - a0)
        if self.axis == 'x':
            return int(o.ox + 2 * a0 - 2 * bf), int(o.oy + a0 + bf - 2 * zt), w
        return int(o.ox + 2 * bf - 2 * a1), int(o.oy + bf + a0 - 2 * zt), w

    def front(self, a0: int, a1: int, bf: int, zb: int, zt: int, color) -> tuple[int, int, int, int]:
        x, y, w = self.face_rect(a0, a1, bf, zt)
        h = 2 * (zt - zb)
        shear_rect(self.iso.cv, x, y, w, h, self.skew, color)
        return x, y, w, h


def framed(border: int, frame: str, inner: str, hi: str | None = None, lo: str | None = None):
    """Warna muka papan: bingkai + isi. hi/lo = garis terang (atas) & gelap (bawah) bingkai."""
    def fn(w: int, h: int):
        def color(i, j):
            if i < border or j < border or i >= w - border or j >= h - border:
                if hi and j == 0:
                    return hi
                if lo and j == h - 1:
                    return lo
                return frame
            return inner
        return color
    return fn


def board_slab(bd: Board, a0, a1, bf, t, zb, zt, top, side, face_w, face_h, face_color) -> dict:
    """Papan tebal t: tepi atas & ujung yang terlihat lewat iso, muka lewat geser persis. Kembalikan surface."""
    bd.box(a0, bf - t, a1, bf, zb, zt, top, side, side)
    x, y, w, h = bd.front(a0, a1, bf, zb, zt, face_color(2 * (a1 - a0), 2 * (zt - zb)))
    return {'x': x, 'y': y, 'w': w, 'h': h}


def surface_meta(bd: Board, frame_rect: dict, border: int) -> dict:
    """adSurface (piksel kanvas, belum relatif jangkar) untuk area di dalam bingkai."""
    w = frame_rect['w'] - 2 * border
    h = frame_rect['h'] - 2 * border
    x = frame_rect['x'] + border
    if bd.skew == 'down':
        # kolom frame (border + j) turun (border + j) >> 1 = j >> 1 + border >> 1 (+1 jika border ganjil & j ganjil)
        assert border % 2 == 0, 'bingkai harus genap agar geser area iklan sejajar bingkai'
        y = frame_rect['y'] + border + (border >> 1)
    else:
        assert border % 2 == 0, 'bingkai harus genap agar geser area iklan sejajar bingkai'
        y = frame_rect['y'] + border + (border >> 1)
    return {'x': x, 'y': y, 'w': w, 'h': h, 'skew': bd.skew}


def finish(cv: Canvas, iso: Iso, surface: dict, lights=None, keep_inner=None):
    sel_out(cv)
    (art, ax, ay) = trim(cv, iso.ox, iso.oy)
    meta = {'adSurface': {**surface, 'x': surface['x'] - iso.ox, 'y': surface['y'] - iso.oy}}
    if lights:
        meta['lights'] = lights
    return (art, ax, ay), meta


def check_surface(cv: Canvas, s: dict, backing: str) -> None:
    """Pastikan area iklan benar-benar terisi warna latar (rumus geser = gambar) dan ukurannya baku."""
    assert (s['w'], s['h']) in SURFACE_SIZES, f"ukuran area iklan {s['w']}x{s['h']} bukan ukuran baku"
    for i in range(s['w']):
        top = s['y'] + shear_top(i, s['w'], s['skew'])
        for j in range(s['h']):
            assert cv.get(s['x'] + i, top + j) == backing, f'area iklan tidak cocok di kolom {i} baris {j}'


# ---------------------------------------------------------------- jenis billboard

BORDER = 2


def paint_small(axis: str):
    """Papan iklan kecil di dua kaki besi (area iklan 48×24)."""
    cv, iso = stage_for(axis, 28, 6, 34, margin=10)
    bd = Board(iso, axis)
    bd.shadow(2, 1, 26, 4)
    for a in (5, 21):
        bd.box(a, 1.5, a + 2, 2.5, 0, 14, 'steel2', 'steel1', 'steel0')
    face = framed(BORDER, 'steel1', 'ink2', hi='steel3', lo='steel0')
    rect = board_slab(bd, 1, 27, 3, 1, 12, 26, 'steel2', 'steel0', 0, 0, face)
    s = surface_meta(bd, rect, BORDER)
    check_surface(cv, s, 'ink2')
    return finish(cv, iso, s)


def paint_large(axis: str, wide: bool):
    """Baliho besar di kaki baja + jalan servis + dua lampu sorot (area iklan 96×48 / 144×48)."""
    length = 80 if wide else 56
    a0 = 2
    a1 = a0 + (144 if wide else 96) // 2 + 4      # area iklan + bingkai 4 px di kiri & kanan
    zb = 34
    zt = zb + (48 + 8) // 2
    cv, iso = stage_for(axis, length, 6, zt + 8, margin=12)
    bd = Board(iso, axis)
    bd.shadow(a0, 0.5, a1, 6)
    legs = (10, 37, 64) if wide else (10, 42)
    for a in legs:
        bd.box(a, 1, a + 3, 3, 0, zb, 'steel2', 'steel1', 'steel0')
        bd.box(a - 1, 0.5, a + 4, 3.5, 0, 2, 'stone2', 'stone1', 'stone0')   # pondasi
        bd.line((a + 0.5, 3.1, 4), (a + 2.5, 3.1, zb - 4), 'steel0')          # pengaku silang
        bd.line((a + 2.5, 3.1, 4), (a + 0.5, 3.1, zb - 4), 'steel0')
    # jalan servis (catwalk) + pagar rendah: di bawah area iklan, tidak menutupinya
    bd.box(a0, 3, a1, 6, zb - 3, zb - 2, 'steel1', 'steel0', 'steel0')
    for a in range(a0, a1 + 1, 6):
        bd.box(a, 5.4, a + 0.6, 6, zb - 2, zb, 'steel2', 'steel1', 'steel1')
    bd.box(a0, 5.4, a1, 6, zb - 0.6, zb, 'steel2', 'steel1', 'steel1')
    face = framed(BORDER + 2, 'steel1', 'ink2', hi='steel3', lo='steel0')
    rect = board_slab(bd, a0, a1, 4, 1, zb, zt, 'steel2', 'steel0', 0, 0, face)
    s = surface_meta(bd, rect, BORDER + 2)
    # lampu sorot di atas bingkai, menyorot ke muka papan (lengan hanya di atas bingkai)
    lights = []
    spots = (a0 + 14, a1 - 16) if not wide else (a0 + 14, (a0 + a1) // 2, a1 - 16)
    for a in spots:
        bd.box(a, 3.2, a + 1, 4, zt, zt + 4, 'steel2', 'steel1', 'steel0')
        bd.box(a - 1, 4, a + 2, 6.5, zt + 3, zt + 5, 'steel3', 'steel1', 'steel2')
        u, v = bd.uv(a + 0.5, 6)
        lights.append({'x': u, 'y': v, 'z': zt - 6, 'radius': 64, 'color': '#ffe6bb', 'intensity': 0.55, 'flicker': 0, 'glow': True, 'glowScale': 0.35})
    check_surface(cv, s, 'ink2')
    return finish(cv, iso, s, lights)


def paint_digital(axis: str):
    """Layar LED di satu tiang (area iklan 64×36, 16:9)."""
    a0, a1 = 2, 2 + 64 // 2 + 4
    zb, zt = 30, 30 + (36 + 8) // 2
    cv, iso = stage_for(axis, 40, 6, zt + 6, margin=12)
    bd = Board(iso, axis)
    bd.shadow(12, 0, 28, 6)
    bd.box(14, 0.5, 26, 5.5, 0, 3, 'stone3', 'stone2', 'stone1')            # alas beton
    bd.box(18, 1.5, 22, 4, 3, zb, 'steel2', 'steel1', 'steel0')            # tiang
    bd.box(12, 2, 28, 3, zb - 2, zb, 'steel1', 'steel0', 'steel0')          # dudukan
    face = framed(BORDER + 2, 'ink', 'night0', hi='ink3', lo='ink')
    rect = board_slab(bd, a0, a1, 4, 1, zb, zt, 'ink3', 'ink', 0, 0, face)
    s = surface_meta(bd, rect, BORDER + 2)
    check_surface(cv, s, 'night0')
    # lampu status kecil di bingkai bawah
    x, y, w = bd.face_rect(a0, a1, 4, zt)
    led_col = w - 6 if axis == 'x' else 5
    cv.put(x + led_col, y + shear_top(led_col, w, bd.skew) + 2 * (zt - zb) - 2, 'teal2')
    u, v = bd.uv((a0 + a1) / 2, 7)
    lights = [{'x': u, 'y': v, 'z': (zb + zt) / 2, 'radius': 72, 'color': '#cfe4ff', 'intensity': 0.6, 'flicker': 0, 'glow': True, 'glowScale': 0.6}]
    return finish(cv, iso, s, lights)


def paint_wall(axis: str, long: bool, style: str):
    """
    Iklan dinding. tembok = tembok bata berplester dengan iklan dicat (bisa berdiri sendiri);
    tempel = pelat iklan berbaut untuk ditempel rapat ke dinding bangunan (letakkan tepat di depan dinding).
    Area iklan 56×28 (standar) / 96×32 (panjang).
    """
    length = 52 if long else 32
    a0, a1 = 1, (51 if long else 31)
    zb, zt = (4, 22) if long else (5, 21)
    wall_top = 27 if long else 26
    cv, iso = stage_for(axis, length, 6, wall_top + 4, margin=10)
    bd = Board(iso, axis)
    if style == 'tembok':
        bd.shadow(0, 1, length, 6)
        bf = 5
        bd.box(0, 1, length, bf, 0, wall_top, 'wall2', 'wall1', 'wall0')
        bd.box(-0.5, 0.6, length + 0.5, bf + 0.4, wall_top, wall_top + 2, 'stone3', 'stone2', 'stone1')   # kepala tembok
        x, y, w = bd.face_rect(0, length, bf, wall_top)
        # bata yang plesterannya mengelupas di sudut-sudut
        for (i0, j0, n) in ((2, 6, 5), (w - 12, 10, 4), (6, 2 * wall_top - 10, 6)):
            for k in range(n):
                for r in range(2):
                    col = i0 + k
                    if 0 <= col < w:
                        cv.put(x + col, y + shear_top(col, w, bd.skew) + j0 + r, 'tarp1' if (k + r) % 3 else 'wood1')
        face = framed(BORDER, 'whiteHi', 'ink2')
        rect = bd.front(a0, a1, bf, zb, zt, face(2 * (a1 - a0), 2 * (zt - zb)))
        rect = {'x': rect[0], 'y': rect[1], 'w': rect[2], 'h': rect[3]}
    else:
        bf = 2
        face = framed(BORDER, 'steel2', 'ink2', hi='steel3', lo='steel0')
        rect = board_slab(bd, a0, a1, bf, 1, zb, zt, 'steel3', 'steel1', 0, 0, face)
        x, y, w = bd.face_rect(a0, a1, bf, zt)
        h = 2 * (zt - zb)
        for (i, j) in ((1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2)):   # baut
            cv.put(x + i, y + shear_top(i, w, bd.skew) + j, 'steel0')
    s = surface_meta(bd, rect, BORDER)
    check_surface(cv, s, 'ink2')
    return finish(cv, iso, s)


# ---------------------------------------------------------------- placeholder (iklan fiktif kampung)

# (id, latar, garis tepi, warna judul, warna sub, judul, sub)
DESIGNS = [
    ('sedot_wc', 'yellow1', 'ink', 'ink', 'red0', 'SEDOT WC', '24 JAM'),
    ('kopi_jos', 'wood0', 'warm1', 'warm2', 'cream', 'KOPI JOS', 'ANGET TERUS'),
    ('les_privat', 'blue1', 'blue3', 'whiteHi', 'yellow2', 'LES PRIVAT', 'SD SMP SMA'),
    ('servis_hp', 'red1', 'red2', 'whiteHi', 'yellow2', 'SERVIS HP', 'CEPAT BERES'),
    ('jamu', 'green1', 'green2', 'cream', 'yellow2', 'JAMU SEGAR', 'BU SUMI'),
]
VACANT = ('disewakan', 'whiteHi', 'red1', 'red1', 'ink2', 'DISEWAKAN', 'HUB PAK RT')

# Ukuran area iklan yang dipakai jenis billboard (lebar, tinggi).
SURFACE_SIZES = [(48, 24), (96, 48), (144, 48), (64, 36), (56, 28), (96, 32)]


def text_w(text: str, scale: int) -> int:
    return len(spans(text)) * scale


def poster(w: int, h: int, design) -> Canvas:
    _id, bg, edge, title_c, sub_c, title, sub = design
    cv = Canvas(w, h)
    cv.rect(0, 0, w, h, bg)
    e = 1 if h <= 28 else 2
    cv.rect(0, 0, w, e, edge)
    cv.rect(0, h - e, w, e, edge)
    if h > 28:
        cv.rect(0, 0, e, h, edge)
        cv.rect(w - e, 0, e, h, edge)
    inner_w = w - 2 * e - 4
    # skala terbesar yang muat: judul (s) + jarak + sub (max(1, s-1))
    best = 1
    for s in (1, 2, 3, 4, 5):
        ss = max(1, s - 1)
        block_h = 5 * s + max(2, s) + 5 * ss
        if text_w(title, s) <= inner_w and text_w(sub, ss) <= inner_w and block_h <= h - 2 * e - 4:
            best = s
    s, ss = best, max(1, best - 1)
    block_h = 5 * s + max(2, s) + 5 * ss
    top = (h - block_h) // 2
    text_flat(cv, (w - text_w(title, s)) // 2, top, title, title_c, scale=s)
    text_flat(cv, (w - text_w(sub, ss)) // 2, top + 5 * s + max(2, s), sub, sub_c, scale=ss)
    return cv


# ---------------------------------------------------------------- ekspor

TYPES = [
    # (id jenis objek, fungsi(axis) → ((kanvas, ax, ay), meta), varian)
    ('billboard_small', lambda ax, v: paint_small(ax), ['default']),
    ('billboard_large', lambda ax, v: paint_large(ax, False), ['default']),
    ('billboard_wide', lambda ax, v: paint_large(ax, True), ['default']),
    ('billboard_digital', lambda ax, v: paint_digital(ax), ['default']),
    ('wall_ad', lambda ax, v: paint_wall(ax, False, v), ['tembok', 'tempel']),
    ('wall_ad_long', lambda ax, v: paint_wall(ax, True, v), ['tembok', 'tempel']),
]


def pad(items):
    w = max(c.w for _, c, _, _ in items)
    h = max(c.h for _, c, _, _ in items)
    frames, anchors = [], {}
    for name, c, ax, ay in items:
        out = Canvas(w, h)
        out.paste(c, 0, 0)
        frames.append((name, out))
        anchors[name] = [ax, ay]
    return frames, anchors


def export() -> None:
    items, keys, metas = [], {}, {}
    for tid, fn, variants in TYPES:
        for axis in ('x', 'y'):
            for v in variants:
                (art, ax, ay), meta = fn(axis, v)
                name = f'{tid}_{axis}_{v}'
                items.append((name, art, ax, ay))
                keys[f'obj_{tid}_{axis}_{v}'] = name
                metas[f'obj_{tid}_{axis}_{v}'] = meta
    frames, anchors = pad(items)
    export_sheet('props', 'billboards', frames, {
        'usage': 'Billboard iklan: kecil, besar, lebar, digital, iklan dinding (tembok/tempel), dua arah. Metadata adSurface = area iklan.',
        'anchors': anchors, 'palette': 'cozy-night', 'sprites': keys, 'spriteMeta': metas,
    }, columns=6, force=FORCE)

    # Placeholder: satu frame per (ukuran, desain). Jangkar (0, 0) = kiri-atas, tidak dipakai di dunia.
    ph = []
    for (w, h) in SURFACE_SIZES:
        for d in DESIGNS + [VACANT]:
            ph.append((f'{w}x{h}_{d[0]}', poster(w, h, d), 0, 0))
    frames, anchors = pad(ph)
    export_sheet('props', 'ad_placeholders', frames, {
        'usage': 'Placeholder dekoratif area iklan billboard (iklan fiktif kampung + DISEWAKAN). Digambar datar; game menggesernya.',
        'anchors': anchors, 'palette': 'cozy-night',
        'sprites': {f'adph_{n}': n for n, *_ in ph},
    }, columns=6, force=FORCE)


def previews(path: str) -> None:
    """Pratinjau diperbesar (pemeriksaan visual saja)."""
    from px import preview
    arts = []
    for tid, fn, variants in TYPES:
        for axis in ('x', 'y'):
            for v in variants:
                (art, _ax, _ay), _m = fn(axis, v)
                arts.append(art)
    w = max(a.w for a in arts)
    h = max(a.h for a in arts)
    padded = []
    for a in arts:
        c = Canvas(w, h)
        c.paste(a, 0, 0)
        padded.append(c)
    preview(padded, path, scale=3, cols=4)


if __name__ == '__main__':
    if '--preview' in sys.argv:
        previews(sys.argv[sys.argv.index('--preview') + 1])
    else:
        export()
        print('Selesai: src/assets/art/props/billboards.* dan ad_placeholders.*')
