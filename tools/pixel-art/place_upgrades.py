"""
Tempatkan objek upgrade baru di setiap peta (sekali jalan; hasilnya ditulis ke src/data/maps/*.json).
Cari tempat kosong di sekitar gerobak: tidak menutupi kursi, jalur pelanggan, antrean, jalan raya,
pintu masuk, posisi penjual, atau objek lain. Objek dapur diutamakan di belakang gerobak (lebih jauh
dari kamera) agar tidak menutupi pelanggan.

Pakai: python tools/pixel-art/place_upgrades.py [--dry]
"""
from __future__ import annotations

import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from upgrade_props import NEW_TYPES  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MAPS = ['main-street', 'kampus', 'pasar', 'stasiun', 'pasar-malam', 'dekat-rsj', 'dekat-mabes', 'dekat-stadion-bola']
ROAD = {'asphalt', 'asphaltCenter', 'zebra'}

# Ukuran alas objek lama (unit) untuk menghitung area terisi.
FOOT = {
    'cart': (32, 14), 'canopy': (52, 34), 'stove': (12, 14), 'bench_x': (32, 6), 'bench_y': (6, 32), 'mat': (28, 28), 'low_table': (14, 10),
    'street_lamp': (4, 4), 'power_pole': (3, 3), 'tree': (16, 16), 'house_x': (48, 64), 'house_y': (64, 48), 'shop': (64, 64), 'pos_ronda': (40, 24),
    'motorbike': (22, 6), 'trash_bin': (6, 6), 'plant_pot': (6, 6), 'seller': (0, 0), 'sign_board': (28, 3), 'campus': (64, 176), 'market_stall': (32, 24),
    'station': (64, 176), 'rail': (16, 64), 'plastic_chairs': (28, 10), 'umbrella_table': (24, 24), 'ferris_wheel': (48, 32), 'carousel': (48, 48),
    'string_lights': (4, 64), 'stadium': (96, 176), 'fence': (4, 64), 'guard_post': (20, 20), 'flagpole': (4, 4),
}
FLOOR_ONLY = {'mat', 'rail', 'canopy', 'string_lights'}  # tidak menghalangi (alas di lantai / tinggi di atas kepala)

# Urutan & preferensi: (id, varian, upgrade, zona, jarak ideal dari pusat gerobak (ubin))
PLAN = [
    ('gas_stove', 'default', 'kompor_tambahan', 'back', 1.6),
    ('wok_stand', 'default', 'wajan_besar', 'back', 2.0),
    ('drink_station', 'default', 'peralatan_minuman', 'back', 1.8),
    ('order_stand', 'single', 'sistem_pemesanan', 'back', 1.4),
    ('cooler', 'default', 'lemari_pendingin', 'back', 2.4),
    ('fridge', 'default', 'kulkas', 'back', 2.6),
    ('storage_shelf', 'rak', 'rak_penyimpanan', 'back', 2.8),
    ('storage_shelf', 'dinding', 'rak_dinding', 'back', 3.0),
    ('thermal_box', 'default', 'kotak_termos', 'back', 2.2),
    ('radio', 'default', 'radio_musik', 'any', 2.0),
    ('fan', 'default', 'kipas_angin', 'any', 2.4),
    ('mosquito_coil', 'default', 'obat_nyamuk', 'front', 2.4),
    ('ice_chest', 'default', 'gudang_pendingin', 'back', 3.2),
    ('storage_crates', 'default', 'gudang_besar', 'back', 3.4),
    ('supply_cart', 'default', 'gudang_sewaan', 'any', 3.8),
    ('queue_bench', 'default', 'kursi_tunggu', 'queue', 1.4),
    ('wifi_sign', 'default', 'wifi_gratis', 'entry', 1.6),
    ('courier_bike', 'default', 'motor_kurir', 'entry', 2.6),
    ('toilet', 'default', 'toilet_umum', 'any', 4.6),
]
NEW_FOOT = {t[0]: t[2] for t in NEW_TYPES}


def _js(v):
    return json.dumps(v, ensure_ascii=False)


def format_map(value, indent='', parent=None):
    """Sama dengan tools/map-editor/src/format.ts (diff git kecil)."""
    prim = lambda v: v is None or not isinstance(v, (dict, list))
    if prim(value):
        return _js(value)
    inner = indent + '  '
    if isinstance(value, list):
        if not value:
            return '[]'
        return '[\n' + ',\n'.join(inner + format_map(v, inner) for v in value) + '\n' + indent + ']'
    if not value:
        return '{}'
    if parent != 'legend' and all(prim(v) for v in value.values()):
        return '{ ' + ', '.join(f'{_js(k)}: {_js(v)}' for k, v in value.items()) + ' }'
    return '{\n' + ',\n'.join(f'{inner}{_js(k)}: {format_map(v, inner, k)}' for k, v in value.items()) + '\n' + indent + '}'


def save(mid, m):
    with open(os.path.join(ROOT, 'src', 'data', 'maps', f'{mid}.json'), 'w', encoding='utf-8') as f:
        f.write(format_map(m) + '\n')


def load(mid):
    return json.load(open(os.path.join(ROOT, 'src', 'data', 'maps', f'{mid}.json'), encoding='utf-8'))


def terrain(m, x, y):
    if not (0 <= x < m['width'] and 0 <= y < m['height']):
        return None
    return m['legend'][m['tiles'][int(y)][int(x)]]


def seg_dist(p, a, b):
    ax, ay = a['x'], a['y']
    bx, by = b['x'], b['y']
    dx, dy = bx - ax, by - ay
    L = dx * dx + dy * dy
    t = 0 if L == 0 else max(0, min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / L))
    return math.hypot(p[0] - (ax + t * dx), p[1] - (ay + t * dy))


def place(mid: str, dry: bool) -> list[str]:
    m = load(mid)
    objs = m['objects']
    if not any(o.get('id') == 'cart' for o in objs) or not m['anchors'].get('seats'):
        return [f'{mid}: dilewati (belum ada gerobak/kursi)']
    objs[:] = [o for o in objs if not o.get('id', '').startswith('upg-')]
    cart = next(o for o in objs if o.get('id') == 'cart')
    cc = (cart['x'] + 1, cart['y'] + 0.44)
    seller = next((o for o in objs if o['type'] == 'seller'), None)
    A = m['anchors']
    paths = []
    for s in A['seats']:
        pts = [A['lotEntry']] + s['approach'] + [{'x': s['x'], 'y': s['y']}]
        paths += list(zip(pts, pts[1:]))
    for sp in A['spawns']:
        paths += list(zip(sp['path'], sp['path'][1:]))
    q = [A['lotEntry']] + A['queue']
    paths += list(zip(q, q[1:]))
    rects = []
    for o in objs:
        fw, fd = FOOT.get(o['type'], NEW_FOOT.get(o['type'], (16, 16)))
        if o['type'] in FLOOR_ONLY:
            continue
        rects.append((o['x'], o['y'], o['x'] + fw / 16, o['y'] + fd / 16))
    canopy = next((o for o in objs if o['type'] == 'canopy'), None)
    notes = []

    def free(x, y, w, d):
        if x < 0.3 or y < 0.3 or x + w > m['width'] - 0.3 or y + d > m['height'] - 0.3:
            return False
        for gx in (x, x + w / 2, x + w):
            for gy in (y, y + d / 2, y + d):
                t = terrain(m, gx, gy)
                if t is None or t in ROAD or t == 'sidewalk':
                    return False
        for (a, b, c, e) in rects:
            if x < c + 0.12 and x + w > a - 0.12 and y < e + 0.12 and y + d > b - 0.12:
                return False
        corners = [(x, y), (x + w, y), (x, y + d), (x + w, y + d), (x + w / 2, y + d / 2)]
        for p in corners:
            for a, b in paths:
                if seg_dist(p, a, b) < 0.55:
                    return False
            for s in A['seats']:
                if math.hypot(p[0] - s['x'], p[1] - s['y']) < 0.75:
                    return False
            if seller and math.hypot(p[0] - seller['x'], p[1] - seller['y']) < 0.9:
                return False
        return True

    for tid, variant, upg, zone, ideal in PLAN:
        fw, fd = NEW_FOOT[tid]
        w, d = fw / 16, fd / 16
        best = None
        for ix in range(0, int(m['width'] * 4)):
            for iy in range(0, int(m['height'] * 4)):
                x, y = ix / 4, iy / 4
                cx, cy = x + w / 2, y + d / 2
                dist = math.hypot(cx - cc[0], cy - cc[1])
                if dist > ideal + 3.2:
                    continue
                if not free(x, y, w, d):
                    continue
                depth = (cx + cy) - (cc[0] + cc[1])  # negatif = di belakang gerobak
                score = abs(dist - ideal)
                if zone == 'back':
                    score += max(0, depth + 0.4) * 1.5
                elif zone == 'front':
                    score += max(0, -depth) * 0.6
                elif zone == 'queue':
                    score = min(math.hypot(cx - p['x'], cy - p['y']) for p in A['queue']) * 2 + abs(dist - ideal) * 0.3
                elif zone == 'entry':
                    score = abs(math.hypot(cx - A['lotEntry']['x'], cy - A['lotEntry']['y']) - ideal) + dist * 0.2
                if best is None or score < best[0]:
                    best = (score, x, y)
        if best is None:
            notes.append(f'{mid}: TIDAK ADA TEMPAT untuk {tid}/{variant}')
            continue
        _, x, y = best
        objs.append({'type': tid, 'x': round(x, 2), 'y': round(y, 2), **({'variant': variant} if variant != 'default' else {}), 'id': f'upg-{tid}-{variant}', 'requires': upg})
        rects.append((x, y, x + w, y + d))
        notes.append(f'{mid}: {tid}/{variant} @ {x:.2f},{y:.2f}')
    if canopy:
        objs.append({'type': 'rain_curtain', 'x': round(canopy['x'] + 52 / 16 - 0.13, 2), 'y': canopy['y'], 'id': 'upg-rain_curtain-default', 'requires': 'terpal_hujan'})
    if not dry:
        save(mid, m)
    return notes


if __name__ == '__main__':
    dry = '--dry' in sys.argv
    only = [a for a in sys.argv[1:] if not a.startswith('--')]
    for mid in only or MAPS:
        for n in place(mid, dry):
            print(n)
