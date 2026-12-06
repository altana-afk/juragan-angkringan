"""
Bangunan produksi dunia Multiplayer (sawah, kebun, peternakan, penggilingan, pabrik, gudang, cold storage) + rangka
konstruksi — pixel art density 2x memakai palet cozy-night, gaya sama dengan bangunan kampung (buildings.py).

Kunci sprite: `mp_bld_<jenis>_<ubin>` (bangunan jadi) dan `mp_bld_<jenis>_<ubin>_cons` (sedang dibangun) — sama dengan
kunci yang dicari `MpWorldScene`, jadi atlas otomatis menggantikan bentuk isometrik sementara.

Ukuran: 1 ubin = 16 unit alas. Plot s×s ubin, bangunan diberi jarak 0,25 ubin di setiap sisi → alas (s·16 − 8) unit.
Jangkar = sudut alas (u = 0, v = 0) seperti objek peta lain.

Pakai:  python tools/pixel-art/production.py [--force]   lalu   npm run assets:pack
"""
from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

from font import text_on_x, text_on_y  # noqa: E402
from props import DARKER, sel_out, stage, trim  # noqa: E402
from px import Canvas, export_sheet  # noqa: E402
from buildings import Front, WALLS, pitched_roof, tile_roof, walls, zinc_roof  # noqa: E402

FORCE = '--force' in sys.argv

# Ukuran plot yang dipakai tiap jenis (sama dengan src/multiplayer/shared/world/buildings.ts).
SIZES = {
    'sawah': (4, 3),
    'kebun_sayur': (4, 3),
    'peternakan_ayam': (3, 2),
    'penggilingan_padi': (3, 2),
    'pabrik_tahu': (3, 2),
    'pabrik_tempe': (3, 2),
    'olahan_daging': (3,),
    'gudang': (2,),
    'cold_storage': (2,),
}


def foot(tiles: int) -> int:
    return tiles * 16 - 8


# ------------------------------------------------------------------------------------------- pertanian

def paint_sawah(tiles: int):
    F = foot(tiles)
    cv, iso = stage(F, F, 30, margin=10)
    iso.shadow(-1, -1, F + 2, F + 2)
    # pematang tanah + petak air berisi padi
    iso.box(0, 0, F, F, 0, 2, 'dirt2', 'dirt0', 'dirt1')
    cells = 2 if tiles <= 3 else 3
    cw = (F - 2) / cells
    for i in range(cells):
        for j in range(cells):
            u0, v0 = 1.5 + i * cw, 1.5 + j * cw
            u1, v1 = u0 + cw - 1.5, v0 + cw - 1.5
            iso.top(u0, v0, u1, v1, 2, lambda u, v: 'teal1' if (int(u) + int(v)) % 7 else 'glass1')
            # rumpun padi: baris rapi, sesekali menguning
            u = u0 + 1.2
            while u < u1 - 0.8:
                v = v0 + 1.2
                while v < v1 - 0.8:
                    ripe = (int(u * 3) + int(v * 5) + i + j) % 9 == 0
                    tip = 'yellow1' if ripe else 'grass3'
                    iso.put(u, v, 3, 'grass0')
                    iso.put(u, v, 4, 'grass1')
                    iso.put(u, v, 5, 'grass2')
                    iso.put(u + 0.5, v, 5, 'grass2')
                    iso.put(u, v, 6, tip)
                    v += 1.8
                u += 1.8
    # gubuk kecil di sudut belakang
    gu, gv = F - 9, 1
    for pu, pv in ((gu, gv), (gu + 7, gv), (gu, gv + 6), (gu + 7, gv + 6)):
        iso.box(pu, pv, pu + 1, pv + 1, 2, 12, 'wood3', 'wood1', 'wood2')
    iso.box(gu - 0.5, gv - 0.5, gu + 8.5, gv + 7.5, 7, 8, 'wood3', 'wood1', 'wood2')
    iso.quad([(gu - 1.5, gv - 1.5, 13), (gu + 9.5, gv - 1.5, 13), (gu + 9.5, gv + 8.5, 11), (gu - 1.5, gv + 8.5, 11)], lambda x, y: 'yellow1' if (x + y) % 3 else 'yellow0')
    # orang-orangan sawah
    su, sv = 3, F - 5
    iso.box(su, sv, su + 0.8, sv + 0.8, 2, 13, 'wood2', 'wood0', 'wood1')
    iso.box(su - 3, sv, su + 3.8, sv + 0.8, 10, 11, 'wood2', 'wood0', 'wood1')
    iso.box(su - 1, sv - 0.5, su + 1.8, sv + 1.3, 6, 10, 'red2', 'red0', 'red1')
    iso.box(su - 0.6, sv - 0.2, su + 1.4, sv + 1, 13, 15, 'skin2', 'skin0', 'skin1')
    iso.quad([(su - 2, sv - 1.5, 15), (su + 2.8, sv - 1.5, 15), (su + 2.8, sv + 2.3, 15), (su - 2, sv + 2.3, 15)], 'yellow1')
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


VEG = [('red2', 'red1'), ('green2', 'green1'), ('purple2', 'purple1'), ('yellow1', 'yellow0'), ('tarp2', 'tarp1')]


def paint_kebun(tiles: int):
    F = foot(tiles)
    cv, iso = stage(F, F, 24, margin=10)
    iso.shadow(-1, -1, F + 2, F + 2)
    iso.box(0, 0, F, F, 0, 1.5, 'grass2', 'grass0', 'grass1')
    beds = max(3, int((F - 4) / 6))
    bw = (F - 4) / beds
    for i in range(beds):
        u0 = 2 + i * bw
        u1 = u0 + bw - 2
        iso.box(u0, 2, u1, F - 2, 1.5, 3.5, 'dirt2', 'dirt0', 'dirt1')
        crop, dark = VEG[i % len(VEG)]
        v = 3.2
        while v < F - 3:
            cu = (u0 + u1) / 2
            iso.box(cu - 0.9, v - 0.9, cu + 0.9, v + 0.9, 3.5, 5, 'green2', 'green0', 'green1')
            iso.put(cu, v, 6, crop)
            iso.put(cu + 0.5, v - 0.5, 5.5, dark)
            v += 2.8
    # pagar bambu di depan
    u = 0
    while u <= F:
        iso.box(u, F + 0.5, u + 0.7, F + 1.2, 0, 6, 'yellow1', 'yellow0', 'yellow1')
        u += 3
    iso.box(0, F + 0.6, F + 0.7, F + 1.1, 4, 4.8, 'yellow1', 'yellow0', 'yellow1')
    # gentong air
    iso.disc_top(F - 3, 3, 6, 2.2, 'blue1')
    iso.box(F - 5, 1, F - 1, 5, 0, 6, 'tarp2', 'tarp0', 'tarp1')
    iso.top(F - 4.6, 1.4, F - 1.4, 4.6, 6, 'blue2')
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


def paint_ayam(tiles: int):
    F = foot(tiles)
    cv, iso = stage(F, F, 34, margin=10)
    iso.shadow(-1, -1, F + 2, F + 2)
    iso.box(0, 0, F, F, 0, 1, 'dirt3', 'dirt1', 'dirt2')
    # kandang panggung di belakang
    w, d = F, F * 0.5
    H = 14 if tiles <= 2 else 17
    for pu in (1, w - 2):
        for pv in (1, d - 2):
            iso.box(pu, pv, pu + 1, pv + 1, 1, 5, 'wood2', 'wood0', 'wood1')
    iso.box(0, 0, w, d, 5, 5 + H, 'wood3', 'wood1', lambda u, z: 'wood1' if int(z) % 3 == 0 else 'wood2')
    f = Front(iso, 'y', d, w)
    for k in range(2 if tiles <= 2 else 3):
        a = 3 + k * (w - 6) / (2 if tiles <= 2 else 3)
        f.rect(a, 9, 5, 5, 'ink2', 0.02)
        f.rect(a, 9, 5, 1, 'wood0', 0.03)
    pitched_roof(iso, w, d, 5 + H, 7, 2, 'x', zinc_roof('steel2', 'steel1'), 'steel0', 'wood1', 'steel1')
    # tangga ayam
    iso.quad([(w / 2 - 1.5, d, 5), (w / 2 + 1.5, d, 5), (w / 2 + 1.5, d + 4, 1), (w / 2 - 1.5, d + 4, 1)], lambda x, y: 'wood1' if y % 2 else 'wood3')
    # halaman berpagar kawat + ayam
    for u in range(0, F + 1, 4):
        iso.box(u, F - 0.6, u + 0.6, F, 1, 7, 'wood2', 'wood0', 'wood1')
    iso.side_y(F - 0.3, 0, F, 2, 6.5, lambda u, z: 'grey3' if (int(u) + int(z)) % 2 == 0 else None)
    chickens = [(4, d + 5), (F - 6, d + 4), (F / 2 + 3, F - 4), (6, F - 5), (F - 4, F - 6)]
    for i, (cu, cv_) in enumerate(chickens[: 3 if tiles <= 2 else 5]):
        body = 'whiteHi' if i % 3 else 'tarp2'
        iso.box(cu, cv_, cu + 1.6, cv_ + 1.2, 1, 3, body, 'grey3' if body == 'whiteHi' else 'tarp0', 'white' if body == 'whiteHi' else 'tarp1')
        iso.put(cu + 1.7, cv_ + 0.4, 3.6, 'red2')
        iso.put(cu + 2, cv_ + 0.4, 2.8, 'yellow1')
    # tempat pakan
    iso.box(F - 9, d + 2, F - 3, d + 3.5, 1, 2.5, 'tarp2', 'tarp0', 'tarp1')
    iso.top(F - 8.6, d + 2.3, F - 3.4, d + 3.2, 2.5, 'yellow1')
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


# ------------------------------------------------------------------------------------------- industri

def factory(tiles: int, wall: str, roof: tuple[str, str, str], sign: str | None, sign_col: tuple[str, str], extra=None, H: int | None = None):
    F = foot(tiles)
    H = H or (22 if tiles <= 2 else 28)
    cv, iso = stage(F, F, H + 28, margin=12)
    iso.shadow(-1, -1, F + 3, F + 3)
    ramp = WALLS[wall]
    w, d = F, F - 3
    walls(iso, w, d, H, ramp)
    # pintu gulung di muka y+
    fy = Front(iso, 'y', d, w)
    dw = 10 if tiles <= 2 else 14
    da = w * 0.3 - dw / 2
    fy.rect(da - 1, 0, dw + 2, 15, 'steel0', 0.01)
    fy.rect(da, 0, dw, 14, lambda a, z: 'steel1' if int(z) % 2 else 'steel2', 0.02)
    # jendela kecil berjajar
    fy.window(w * 0.72 - 4, 9, 8, 6, False)
    fx = Front(iso, 'x', w, d)
    for k in range(2 if tiles <= 2 else 3):
        fx.window(4 + k * ((d - 8) / (2 if tiles <= 2 else 3)), 10, 6, 6, False)
    if sign:
        fy.rect(w * 0.3 - 13, H - 7, 26, 7, sign_col[0], 0.03)
        text_on_y(iso, d + 0.04, w * 0.3, H - 1, sign, sign_col[1])
    pitched_roof(iso, w, d, H, 9 if tiles <= 2 else 11, 3, 'y', zinc_roof(roof[0], roof[1]), roof[2], ramp[2], roof[1])
    if extra:
        extra(iso, w, d, H)
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


def chimney(iso, u, v, z0, h, color=('stone2', 'stone0', 'stone1')):
    iso.box(u, v, u + 3, v + 3, z0, z0 + h, *color)
    iso.box(u - 0.4, v - 0.4, u + 3.4, v + 3.4, z0 + h, z0 + h + 1.2, 'grey2', 'grey1', 'grey1')
    iso.top(u + 0.5, v + 0.5, u + 2.5, v + 2.5, z0 + h + 1.2, 'ink2')


def paint_penggilingan(tiles: int):
    def extra(iso, w, d, H):
        # corong gabah di samping + karung
        iso.box(w - 6, -5, w - 1, 0, 0, H + 10, 'steel2', 'steel0', 'steel1')
        iso.quad([(w - 7, -6, H + 10), (w, -6, H + 10), (w, 1, H + 10), (w - 7, 1, H + 10)], 'steel3')
        for k in range(3):
            iso.box(2 + k * 3.2, d + 1, 5 + k * 3.2, d + 4, 0, 3 + (k % 2), 'cream', 'wall0', 'wall1')
    return factory(tiles, 'cream', ('tarp1', 'tarp0', 'red0'), 'BERAS', ('green1', 'whiteHi'), extra)


def paint_tahu(tiles: int):
    def extra(iso, w, d, H):
        chimney(iso, w * 0.65, d * 0.35, H + 4, 10)
        for k in range(2):
            iso.box(w - 6 + k * 0.4, d + 1 + k * 3.5, w - 2 + k * 0.4, d + 4 + k * 3.5, 0, 4, 'blue2', 'blue0', 'blue1')
    return factory(tiles, 'white', ('steel2', 'steel1', 'steel0'), 'TAHU', ('yellow1', 'ink'), extra)


def paint_tempe(tiles: int):
    def extra(iso, w, d, H):
        chimney(iso, w * 0.62, d * 0.3, H + 4, 9, ('wood2', 'wood0', 'wood1'))
        # rak daun pisang pembungkus tempe
        iso.box(w - 9, d + 1, w - 1, d + 4, 0, 7, 'wood2', 'wood0', 'wood1')
        for z in (2, 4.5, 7):
            iso.top(w - 8.6, d + 1.3, w - 1.4, d + 3.7, z, 'green1')
    return factory(tiles, 'peach', ('green1', 'green0', 'green0'), 'TEMPE', ('green1', 'whiteHi'), extra)


def paint_daging(tiles: int):
    def extra(iso, w, d, H):
        # unit pendingin di atap + bak es
        iso.box(w * 0.55, d * 0.25, w * 0.55 + 7, d * 0.25 + 5, H + 6, H + 11, 'steel3', 'steel1', 'steel2')
        iso.side_y(d * 0.25 + 5.02, w * 0.55 + 1, w * 0.55 + 6, H + 7, H + 10, lambda u, z: 'steel0' if int(u) % 2 else 'steel2')
        iso.box(w - 7, d + 1, w - 1, d + 5, 0, 4, 'whiteHi', 'grey2', 'white')
    return factory(tiles, 'blue', ('steel2', 'steel1', 'steel0'), 'DAGING', ('red2', 'whiteHi'), extra)


# ------------------------------------------------------------------------------------------- logistik

def paint_gudang(tiles: int):
    F = foot(tiles)
    H = 18
    cv, iso = stage(F, F, H + 18, margin=12)
    iso.shadow(-1, -1, F + 3, F + 3)
    w, d = F, F - 2
    walls(iso, w, d, H, ('grey3', 'grey2', 'grey1'), base=('stone1', 'stone0'))
    fy = Front(iso, 'y', d, w)
    fy.rect(w / 2 - 8, 0, 16, 14, 'steel0', 0.01)
    fy.rect(w / 2 - 7, 0, 14, 13, lambda a, z: 'yellow1' if int(z) % 3 == 0 else 'yellow0', 0.02)
    fy.rect(w / 2 - 9, H - 4, 18, 3, 'blue1', 0.03)
    text_on_y(iso, d + 0.05, w / 2, H - 1, 'GUDANG', 'whiteHi')
    # rumah palet & peti di depan
    iso.box(2, d + 1, 7, d + 5, 0, 1, 'wood2', 'wood0', 'wood1')
    iso.box(2.4, d + 1.4, 6.6, d + 4.6, 1, 5, 'wood3', 'wood1', 'wood2')
    iso.box(w - 6, d + 1, w - 2, d + 4, 0, 3.5, 'tarp2', 'tarp0', 'tarp1')
    iso.quad([(-2, -2, H + 1), (w + 2, -2, H + 1), (w + 2, d / 2, H + 8), (-2, d / 2, H + 8)], 'steel0')
    iso.quad([(-2, d / 2, H + 8), (w + 2, d / 2, H + 8), (w + 2, d + 2, H + 1), (-2, d + 2, H + 1)], zinc_roof('steel2', 'steel1'))
    iso.quad([(w, 0, H), (w, d, H), (w, d / 2, H + 7.5)], 'grey1')
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


def paint_cold(tiles: int):
    F = foot(tiles)
    H = 16
    cv, iso = stage(F, F, H + 12, margin=12)
    iso.shadow(-1, -1, F + 3, F + 3)
    w, d = F, F - 2
    iso.box(0, 0, w, d, 0, H, lambda u, v: 'whiteHi' if (int(u) // 4) % 2 else 'white', 'grey2', lambda u, z: 'white' if int(u) % 6 else 'grey3')
    iso.side_x(w + 0.01, 0, d, 0, H, lambda v, z: 'grey2' if int(v) % 6 else 'grey1')
    fy = Front(iso, 'y', d, w)
    fy.rect(w / 2 - 6, 0, 12, 13, 'blue0', 0.01)
    fy.rect(w / 2 - 5, 0, 10, 12, 'blue2', 0.02)
    fy.rect(w / 2 - 5, 5, 10, 1, 'blue3', 0.03)
    fy.rect(w / 2 + 3, 6, 1, 3, 'whiteHi', 0.04)
    # unit pendingin di atap & salju tipis
    iso.top(0, 0, w, d, H, lambda u, v: 'whiteHi' if (int(u) + int(v)) % 5 else 'glass2')
    iso.box(3, 3, 11, 9, H, H + 5, 'steel3', 'steel1', 'steel2')
    iso.disc_top(7, 6, H + 5.1, 2.4, 'steel0')
    iso.box(w - 4, d * 0.3, w - 1, d * 0.3 + 3, H, H + 2.5, 'steel2', 'steel0', 'steel1')
    iso.put(w / 2, d + 0.2, H - 2, 'blue3')
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


# ------------------------------------------------------------------------------------------- konstruksi

def paint_construction(tiles: int, tall: int):
    F = foot(tiles)
    cv, iso = stage(F, F, tall + 6, margin=10)
    iso.shadow(-1, -1, F + 2, F + 2)
    iso.box(0, 0, F, F, 0, 2.5, 'stone2', 'stone0', 'stone1')
    # tiang rangka & palang
    posts = [(0, 0), (F - 1.5, 0), (0, F - 1.5), (F - 1.5, F - 1.5)]
    if tiles >= 3:
        posts += [(F / 2 - 0.75, 0), (F / 2 - 0.75, F - 1.5), (0, F / 2 - 0.75), (F - 1.5, F / 2 - 0.75)]
    for u, v in posts:
        iso.box(u, v, u + 1.5, v + 1.5, 2.5, tall, 'wood3', 'wood1', 'wood2')
    for z in (tall * 0.5, tall - 1):
        iso.box(0, F - 1.5, F, F, z, z + 1, 'wood3', 'wood1', 'wood2')
        iso.box(F - 1.5, 0, F, F, z, z + 1, 'wood3', 'wood1', 'wood2')
    # tumpukan bata & karung semen, garis peringatan
    iso.box(2, 2, 7, 5, 2.5, 5.5, 'red1', 'red0', 'red0')
    iso.box(2.4, 2.4, 6.6, 4.6, 5.5, 7, 'red2', 'red0', 'red1')
    iso.box(F - 7, 3, F - 3, 6, 2.5, 5, 'grey3', 'grey1', 'grey2')
    iso.side_y(F + 0.05, 0, F, 0.5, 2.5, lambda u, z: 'yellow1' if (int(u) // 2) % 2 else 'ink2')
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


PAINT = {
    'sawah': paint_sawah,
    'kebun_sayur': paint_kebun,
    'peternakan_ayam': paint_ayam,
    'penggilingan_padi': paint_penggilingan,
    'pabrik_tahu': paint_tahu,
    'pabrik_tempe': paint_tempe,
    'olahan_daging': paint_daging,
    'gudang': paint_gudang,
    'cold_storage': paint_cold,
}
CONS_TALL = {'sawah': 6, 'kebun_sayur': 6}


def pad_all(items):
    w = max(c.w for _, c, _, _ in items)
    h = max(c.h for _, c, _, _ in items)
    frames, anchors = [], {}
    for name, c, ax, ay in items:
        out = Canvas(w, h)
        out.paste(c, 0, 0)
        frames.append((name, out))
        anchors[name] = [ax, ay]
    return frames, anchors


def main() -> None:
    for zone, kinds in (('farm', ('sawah', 'kebun_sayur')), ('livestock', ('peternakan_ayam',)), ('industry', ('penggilingan_padi', 'pabrik_tahu', 'pabrik_tempe', 'olahan_daging')), ('logistics', ('gudang', 'cold_storage'))):
        items, keys = [], {}
        for kind in kinds:
            for t in SIZES[kind]:
                art, ax, ay = PAINT[kind](t)
                name = f'{kind}_{t}'
                items.append((name, art, ax, ay))
                keys[f'mp_bld_{kind}_{t}'] = name
                c, cx, cy = paint_construction(t, CONS_TALL.get(kind, 10 + t * 3))
                items.append((f'{name}_cons', c, cx, cy))
                keys[f'mp_bld_{kind}_{t}_cons'] = f'{name}_cons'
        frames, anchors = pad_all(items)
        export_sheet('mpworld', f'production_{zone}', frames, {
            'usage': f'Bangunan produksi Multiplayer ({zone}) + rangka konstruksi per ukuran plot.',
            'anchors': anchors, 'palette': 'cozy-night', 'sprites': keys,
        }, columns=4, force=FORCE)
        print(f'mpworld/production_{zone}: {len(items)} frame')


if __name__ == '__main__':
    main()
