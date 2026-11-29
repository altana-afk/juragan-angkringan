"""
Objek baru untuk upgrade yang sebelumnya tidak punya wujud di dunia (density 2x).
Setiap entri: (id jenis objek, varian, alas w x d unit, fungsi gambar). Ukuran kecil, warna
mengikuti palet master, garis tepi selektif.
"""
from __future__ import annotations

import math

from font import text_flat, text_on_y, spans
from props import sel_out, stage, trim
from px import Iso
from street import kettle, leaves, motorbike, wheel


def _done(cv, iso):
    sel_out(cv)
    return trim(cv, iso.ox, iso.oy)


def legs4(iso: Iso, u0, v0, u1, v1, h, ramp=('wood1', 'wood0', 'wood1'), t=1.2):
    for u, v in ((u0, v0), (u1 - t, v0), (u0, v1 - t), (u1 - t, v1 - t)):
        iso.box(u, v, u + t, v + t, 0, h, *ramp)


def gas_stove():
    """Kompor gas dua tungku di meja kecil + tabung elpiji hijau 3 kg (kompor_tambahan)."""
    cv, iso = stage(12, 10, 28, margin=8)
    iso.shadow(0, 0, 12, 10)
    legs4(iso, 0.5, 0.5, 11.5, 9.5, 12)
    iso.box(0, 0, 12, 10, 12, 13.5, 'wood3', 'wood1', 'wood2')
    iso.box(1.5, 1.5, 10.5, 7.5, 13.5, 15.5, 'steel2', 'steel0', 'steel1')
    for u in (4, 8):
        iso.disc_top(u, 4.5, 15.6, 1.6, lambda a, b, u=u: 'ink' if (a - u) ** 2 + (b - 4.5) ** 2 > 0.8 else 'blue2')
    iso.side_y(7.51, 3, 9, 13.8, 15, lambda a, z: 'ink2' if int(a) in (4, 7) else None)  # kenop
    # tabung melon di bawah meja
    iso.box(4, 3.5, 8, 7.5, 0, 6, 'green2', 'green0', 'green1')
    iso.box(5.2, 4.7, 6.8, 6.3, 6, 7.5, 'steel2', 'steel0', 'steel1')
    iso.line((6, 5.5, 7.5), (9, 4, 13), 'ink2')  # selang
    return _done(cv, iso)


def wok_stand():
    """Wajan besar di atas tungku arang kecil (wajan_besar)."""
    cv, iso = stage(10, 10, 20, margin=8)
    iso.shadow(0, 0, 10, 10)
    iso.box(1.5, 1.5, 8.5, 8.5, 0, 7, 'tarp1', 'tarp0', 'tarp1')
    iso.side_y(8.5, 3.5, 6.5, 1.5, 4, 'ember')
    iso.disc_top(5, 5, 7.5, 5, lambda u, v: 'ink3' if (u - 5) ** 2 + (v - 5) ** 2 > 16 else ('steel1' if u < 4 else 'ink2'))
    iso.disc_top(5, 5, 8, 3.6, lambda u, v: 'yellow0' if (int(u * 3) + int(v * 2)) % 4 else 'wood3')  # gorengan di wajan
    iso.line((10, 5, 8), (12.5, 5, 9), 'ink2')  # gagang
    return _done(cv, iso)


def cooler():
    """Lemari pendingin kaca berisi botol (lemari_pendingin)."""
    cv, iso = stage(10, 10, 40, margin=8)
    iso.shadow(0, 0, 10, 10)
    iso.box(0, 0, 10, 10, 0, 34, 'whiteHi', 'grey2', 'white')
    iso.box(0, 0, 10, 10, 34, 38, 'red2', 'red0', 'red1')
    iso.side_y(10.01, 1, 9, 36, 37.5, 'whiteHi')
    iso.side_y(10.02, 1, 9, 4, 32, 'glass0')
    for z in (6, 13, 20, 27):
        iso.side_y(10.03, 1, 9, z, z + 0.6, 'steel2')
        for k, u in enumerate((1.6, 3.2, 4.8, 6.4, 8.0)):
            col = ['red2', 'green2', 'yellow1', 'blue2', 'tarp2'][(k + z) % 5]
            iso.side_y(10.04, u, u + 0.9, z + 0.6, z + 5, col)
    iso.side_y(10.05, 1.5, 2.5, 6, 30, 'glass2')  # kilau kaca
    iso.side_y(10.05, 8, 8.6, 14, 22, 'steel1')  # gagang
    return _done(cv, iso)


def fridge():
    """Kulkas kecil dua pintu (kulkas)."""
    cv, iso = stage(8, 8, 30, margin=8)
    iso.shadow(0, 0, 8, 8)
    iso.box(0, 0, 8, 8, 0, 26, 'whiteHi', 'grey2', 'white')
    iso.side_y(8.01, 0.4, 7.6, 17.4, 18, 'grey2')
    for z0, z1 in ((19.5, 24), (6, 15)):
        iso.side_y(8.02, 6.4, 7, z0, z1, 'steel1')
    iso.side_y(8.03, 1, 3.4, 20, 23, lambda u, z: 'yellow1' if int(u * 2 + z) % 3 else 'red2')  # magnet & catatan
    iso.top(1, 1, 4, 4, 26, 'tarp2')  # kardus kecil di atas
    return _done(cv, iso)


def storage_shelf(variant: str):
    """Rak kayu bertingkat berisi toples & karung (rak_penyimpanan / rak_dinding)."""
    small = variant == 'dinding'
    w, d, h = (10, 4, 22) if small else (14, 5, 30)
    cv, iso = stage(w, d, h + 4, margin=8)
    iso.shadow(0, 0, w, d)
    for u in (0, w - 1):
        iso.box(u, 0, u + 1, d, 0, h, 'wood2', 'wood0', 'wood1')
    levels = (6, 14, 22) if small else (4, 12, 20, 28)
    for li, z in enumerate(levels):
        iso.box(0, 0, w, d, z, z + 1, 'wood3', 'wood1', 'wood2')
        u = 1.5
        k = li
        while u < w - 2:
            kind = k % 3
            if kind == 0:   # toples kerupuk
                iso.box(u, 1, u + 2.2, 3.2, z + 1, z + 4.5, 'yellow2', 'wall0', 'wall1')
                iso.top(u, 1, u + 2.2, 3.2, z + 4.6, 'red1')
            elif kind == 1:  # karung beras
                iso.box(u, 0.6, u + 3, 3.6, z + 1, z + 4, 'cream', 'wall0', 'wall1')
            else:            # botol kecap
                iso.box(u, 1.4, u + 1, 2.4, z + 1, z + 5, 'ink3', 'ink', 'ink2')
                iso.put(u + 0.4, 2.4, z + 3, 'yellow1')
            u += 3.4
            k += 1
    return _done(cv, iso)


def drink_station():
    """Meja minuman: galon dispenser, termos, gelas (peralatan_minuman)."""
    cv, iso = stage(12, 8, 30, margin=8)
    iso.shadow(0, 0, 12, 8)
    legs4(iso, 0.5, 0.5, 11.5, 7.5, 11)
    iso.box(0, 0, 12, 8, 11, 12.5, 'wood3', 'wood1', 'wood2')
    iso.box(1, 1.5, 5, 6, 12.5, 18, 'whiteHi', 'grey2', 'white')            # dispenser
    iso.side_y(6.01, 2, 3, 14, 15, 'red2')
    iso.side_y(6.01, 3.5, 4.5, 14, 15, 'blue2')
    iso.box(1.3, 2, 4.7, 5.5, 18, 25, 'glass1', 'glass0', 'glass1')         # galon
    iso.side_y(5.51, 1.8, 2.4, 19, 24, 'glass2')
    iso.box(6.5, 2, 8.5, 4, 12.5, 18, 'red2', 'red0', 'red1')                # termos
    iso.box(6.7, 2.2, 8.3, 3.8, 18, 19, 'steel2', 'steel0', 'steel1')
    for u in (9, 10.6):                                                       # gelas
        iso.box(u, 4.5, u + 1, 5.5, 12.5, 14.5, 'glass2', 'glass0', 'glass1')
    return _done(cv, iso)


def fan():
    """Kipas angin berdiri (kipas_angin)."""
    cv, iso = stage(6, 6, 30, margin=10)
    iso.shadow(0, 0, 6, 6)
    iso.disc_top(3, 3, 0.5, 3, 'steel1')
    iso.box(2.5, 2.5, 3.5, 3.5, 0.5, 18, 'steel2', 'steel0', 'steel1')
    cx, cz = 3, 22
    iso.disc_y(cx, cz, 4.2, 5, lambda u, z: 'steel2' if ((u - cx) ** 2 + (z - cz) ** 2 > 4.2 ** 2 or int((u - cx) * 2 + (z - cz) * 2) % 3 == 0) else None)
    for k in range(3):
        a = k * math.tau / 3 + 0.3
        iso.line((cx, 4.1, cz), (cx + math.cos(a) * 3.6, 4.1, cz + math.sin(a) * 3.6), 'blue2')
        iso.line((cx + 0.4, 4.1, cz), (cx + math.cos(a + 0.4) * 3.2, 4.1, cz + math.sin(a + 0.4) * 3.2), 'blue1')
    iso.disc_y(cx, cz, 4.3, 1, 'blue1')
    return _done(cv, iso)


def rain_curtain():
    """Tirai plastik bening tergulung di sisi tenda + talinya (terpal_hujan)."""
    cv, iso = stage(2, 34, 50, margin=6)
    iso.box(0, 0, 1.2, 34, 44, 47, 'glass1', 'glass0', 'glass1')
    iso.side_x(1.21, 0, 34, 44.5, 45.2, 'glass2')
    for v in (3, 17, 31):
        iso.line((0.6, v, 44), (0.6, v, 38), 'ink2')
        iso.box(0.2, v - 0.4, 1, v + 0.4, 37, 38.5, 'yellow1', 'yellow0', 'yellow1')
    return _done(cv, iso)


def wifi_sign():
    """Papan kecil 'WIFI GRATIS' berdiri + router (wifi_gratis)."""
    cv, iso = stage(10, 4, 26, margin=10)
    iso.shadow(0, 0, 10, 4)
    cx, cy = iso.p(5, 2, 15)
    w, h = 34, 20
    x0, y0 = int(cx - w / 2), int(cy - h / 2)
    gy = int(iso.p(5, 2, 0)[1])
    cv.line(x0 + 6, y0 + h, x0 + 2, gy, 'wood1')
    cv.line(x0 + w - 6, y0 + h, x0 + w - 2, gy, 'wood1')
    cv.rect(x0, y0, w, h, 'ink2')
    cv.rect(x0 + 1, y0 + 1, w - 2, h - 2, 'teal1')
    for i, word in enumerate(('WIFI', 'GRATIS')):
        tw = len(spans(word))
        text_flat(cv, int(cx - tw / 2), y0 + 3 + i * 7, word, 'whiteHi')
    # router kecil di atas papan
    cv.rect(int(cx) - 4, y0 - 3, 8, 3, 'ink3')
    cv.put(int(cx) - 3, y0 - 5, 'ink2')
    cv.put(int(cx) - 3, y0 - 4, 'ink2')
    cv.put(int(cx) + 2, y0 - 5, 'ink2')
    cv.put(int(cx) + 2, y0 - 4, 'ink2')
    cv.put(int(cx), y0 - 2, 'green2')
    return _done(cv, iso)


def radio():
    """Radio tua di atas peti kayu (radio_musik)."""
    cv, iso = stage(6, 5, 16, margin=8)
    iso.shadow(0, 0, 6, 5)
    iso.box(0, 0, 6, 5, 0, 6, 'wood2', 'wood0', lambda u, z: 'wood1' if int(z) == 3 else 'wood2')
    iso.box(0.6, 0.8, 5.4, 4.2, 6, 10, 'wood3', 'wood0', 'wood1')
    iso.side_y(4.21, 1, 3, 6.8, 9.2, lambda u, z: 'ink2' if (int(u * 4) + int(z * 4)) % 2 else 'ink3')  # speaker
    iso.side_y(4.22, 3.5, 5, 8.2, 9, 'yellow1')
    iso.line((5, 2, 10), (6.5, 2, 15), 'steel2')  # antena
    return _done(cv, iso)


def mosquito_coil():
    """Obat nyamuk bakar di atas tatakan, asap tipis (obat_nyamuk)."""
    cv, iso = stage(4, 4, 10, margin=6)
    iso.disc_top(2, 2, 0.3, 2, 'steel1')
    iso.disc_top(2, 2, 0.6, 1.6, lambda u, v: 'green0' if int(math.hypot(u - 2, v - 2) * 4) % 2 else None)
    iso.put(3.4, 2, 0.8, 'ember')
    x, y = iso.p(3.4, 2, 1)
    for k, (dx, dy) in enumerate(((0, -2), (1, -4), (0, -6), (-1, -8), (0, -10))):
        cv.put(int(x) + dx, int(y) + dy, 'grey3' if k < 3 else 'grey2')
    return trim(cv, iso.ox, iso.oy, pad=0)


def queue_bench():
    """Bangku tunggu plastik biru untuk antrean (kursi_tunggu)."""
    cv, iso = stage(24, 6, 16, margin=6)
    iso.shadow(0, 0, 24, 6)
    for u in (1, 21.8):
        iso.box(u, 1, u + 1.2, 5, 0, 6, 'steel1', 'steel0', 'steel1')
    for k in range(3):
        u = 0.5 + k * 8
        iso.box(u, 0.5, u + 7, 5.5, 6, 7.2, 'blue2', 'blue0', 'blue1')
        iso.box(u, 0, u + 7, 1, 7.2, 13, 'blue2', 'blue0', 'blue1')
    return _done(cv, iso)


def toilet():
    """Toilet umum portabel dengan tulisan WC (toilet_umum)."""
    cv, iso = stage(12, 12, 40, margin=8)
    iso.shadow(0, 0, 12, 12)
    iso.box(0, 0, 12, 12, 0, 32, 'teal2', 'teal0', 'teal1')
    iso.quad([(-0.5, -0.5, 32), (12.5, -0.5, 32), (12.5, 12.5, 35), (-0.5, 12.5, 35)], 'whiteHi')
    iso.side_y(12.01, 2.5, 9.5, 0, 26, 'teal2')                     # pintu
    iso.side_y(12.02, 8, 8.8, 12, 14, 'steel1')
    iso.side_y(12.025, 1, 11, 21.5, 27.5, 'whiteHi')
    text_on_y(iso, 12.03, 6, 26, 'WC', 'teal0')
    iso.side_x(12.01, 4, 8, 26, 29, lambda v, z: 'ink2' if int(v * 2) % 2 else 'teal0')  # ventilasi
    return _done(cv, iso)


def courier_bike():
    """Motor kurir terparkir dengan kotak antaran (motor_kurir)."""
    cv, iso = stage(22, 6, 22, margin=6)
    iso.shadow(-1, 0, 23, 7)
    motorbike(iso, ('red2', 'red1', 'red0'))
    iso.box(0.5, 0.6, 5.5, 5.8, 9.6, 15.6, 'blue2', 'blue0', 'blue1')
    iso.side_y(5.81, 1.5, 4.5, 11.5, 13.5, 'whiteHi')
    return _done(cv, iso)


def thermal_box():
    """Kotak termos antaran berinsulasi (kotak_termos)."""
    cv, iso = stage(7, 6, 10, margin=6)
    iso.shadow(0, 0, 7, 6)
    iso.box(0, 0, 7, 6, 0, 6, 'tarp2', 'tarp0', 'tarp1')
    iso.box(-0.2, -0.2, 7.2, 6.2, 6, 7, 'tarp3', 'tarp0', 'tarp1')
    iso.side_y(6.01, 1.5, 5.5, 2, 4, 'whiteHi')
    iso.line((2, 3, 7), (5, 3, 7), 'ink2')  # pegangan
    return _done(cv, iso)


def storage_crates():
    """Tumpukan peti & karung beras (gudang_besar)."""
    cv, iso = stage(14, 10, 20, margin=6)
    iso.shadow(0, 0, 14, 10)
    iso.box(0, 0, 7, 6, 0, 6, 'wood3', 'wood1', lambda u, z: 'wood1' if int(z) == 3 else 'wood2')
    iso.box(7.5, 0, 14, 6, 0, 6, 'wood3', 'wood1', lambda u, z: 'wood1' if int(z) == 3 else 'wood2')
    iso.box(1.5, 0.5, 8, 5.5, 6, 12, 'wood3', 'wood1', lambda u, z: 'wood1' if int(z) == 9 else 'wood2')
    for u in (1, 6.5):
        iso.box(u, 6.5, u + 5, 10, 0, 3.6, 'cream', 'wall0', 'wall1')
        iso.side_y(10.01, u + 1.5, u + 3.5, 1, 2.5, 'red1')
    return _done(cv, iso)


def ice_chest():
    """Kotak es besar berpendingin (gudang_pendingin)."""
    cv, iso = stage(12, 8, 12, margin=6)
    iso.shadow(0, 0, 12, 8)
    iso.box(0, 0, 12, 8, 0, 7, 'blue3', 'blue1', 'blue2')
    iso.box(-0.2, -0.2, 12.2, 8.2, 7, 8.4, 'whiteHi', 'grey2', 'white')
    iso.side_y(8.01, 2, 10, 2.5, 3.5, 'whiteHi')
    iso.top(2, 2, 6, 5, 8.5, 'glass2')  # bunga es
    return _done(cv, iso)


def supply_cart():
    """Gerobak dorong berisi karung belanjaan dari gudang sewaan (gudang_sewaan)."""
    cv, iso = stage(16, 8, 16, margin=8)
    iso.shadow(0, 0, 16, 8)
    wheel(iso, 4, -0.2, 3)
    iso.box(1, 0.5, 13, 7.5, 3, 7, 'wood3', 'wood1', 'wood2')
    iso.line((13, 2, 6), (17, 2, 9), 'wood1')
    iso.line((13, 6, 6), (17, 6, 9), 'wood1')
    for u in (2, 6.5):
        iso.box(u, 1.5, u + 4.2, 6.5, 7, 10.5, 'cream', 'wall0', 'wall1')
    iso.box(10.5, 2, 12.5, 6, 7, 11, 'green1', 'green0', 'green1')  # sayur
    wheel(iso, 4, 7.6, 3)
    return _done(cv, iso)


def order_stand(variant: str):
    """Ponsel pesanan online di dudukan + kode QR (sistem_pemesanan / _2)."""
    cv, iso = stage(6, 4, 16, margin=8)
    iso.box(0, 0, 6, 4, 0, 1, 'ink3', 'ink', 'ink2')
    phones = [2.6] if variant == 'single' else [1.2, 4.0]
    for u in phones:
        iso.line((u + 0.8, 2, 1), (u + 0.8, 2, 4), 'steel1')
        iso.side_y(2.2, u, u + 1.6, 4, 7.4, 'ink')
        iso.side_y(2.21, u + 0.2, u + 1.4, 4.4, 7, 'teal2')
        iso.put(u + 0.8, 2.22, 6.6, 'whiteHi')
    iso.side_y(4.01, 0.5, 2.2, 0.1, 0.9, lambda u, z: 'whiteHi' if int(u * 4) % 2 else 'ink')  # stiker QR
    return _done(cv, iso)


NEW_TYPES = [
    # id, label, alas (w, d), depthMode, varian -> fungsi, blocking, upgrade
    ('gas_stove', 'Kompor gas tambahan', (12, 10), 'center', {'default': gas_stove}, True, 'kompor_tambahan'),
    ('wok_stand', 'Wajan besar', (10, 10), 'center', {'default': wok_stand}, True, 'wajan_besar'),
    ('cooler', 'Lemari pendingin', (10, 10), 'center', {'default': cooler}, True, 'lemari_pendingin'),
    ('fridge', 'Kulkas', (8, 8), 'center', {'default': fridge}, True, 'kulkas'),
    ('storage_shelf', 'Rak penyimpanan', (14, 5), 'center', {'rak': lambda: storage_shelf('rak'), 'dinding': lambda: storage_shelf('dinding')}, True, None),
    ('drink_station', 'Meja minuman', (12, 8), 'center', {'default': drink_station}, True, 'peralatan_minuman'),
    ('fan', 'Kipas angin', (6, 6), 'center', {'default': fan}, True, 'kipas_angin'),
    ('rain_curtain', 'Tirai hujan', (2, 34), 'front', {'default': rain_curtain}, False, 'terpal_hujan'),
    ('wifi_sign', 'Papan Wi-Fi', (10, 4), 'center', {'default': wifi_sign}, True, 'wifi_gratis'),
    ('radio', 'Radio', (6, 5), 'center', {'default': radio}, True, 'radio_musik'),
    ('mosquito_coil', 'Obat nyamuk', (4, 4), 'ground', {'default': mosquito_coil}, False, 'obat_nyamuk'),
    ('queue_bench', 'Kursi tunggu', (24, 6), 'center', {'default': queue_bench}, False, 'kursi_tunggu'),
    ('toilet', 'Toilet umum', (12, 12), 'center', {'default': toilet}, True, 'toilet_umum'),
    ('courier_bike', 'Motor kurir', (22, 6), 'center', {'default': courier_bike}, True, 'motor_kurir'),
    ('thermal_box', 'Kotak termos', (7, 6), 'center', {'default': thermal_box}, True, 'kotak_termos'),
    ('storage_crates', 'Peti & karung', (14, 10), 'center', {'default': storage_crates}, True, 'gudang_besar'),
    ('ice_chest', 'Kotak es', (12, 8), 'center', {'default': ice_chest}, True, 'gudang_pendingin'),
    ('supply_cart', 'Gerobak barang', (16, 8), 'center', {'default': supply_cart}, True, 'gudang_sewaan'),
    ('order_stand', 'Ponsel pesanan', (6, 4), 'center', {'single': lambda: order_stand('single'), 'dual': lambda: order_stand('dual')}, True, 'sistem_pemesanan'),
]
