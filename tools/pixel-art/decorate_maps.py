"""
Identitas visual per lokasi: tambah dekorasi khas, tata ulang Seberang RSJ & Depan Mabes, buat peta
Dekat Stadion Bola dari tata letak lapak Dekat Kampus. Sekali jalan; idempoten (objek "dek-" diganti).
Setelah ini jalankan place_upgrades.py agar objek upgrade menghindari dekorasi baru.
"""
from __future__ import annotations

import copy

from place_upgrades import load, save


def deco(mid, items, remove=lambda o: False):
    m = load(mid)
    m['objects'] = [o for o in m['objects'] if not o.get('id', '').startswith('dek-') and not remove(o)]
    for i, (t, x, y, *v) in enumerate(items):
        o = {'type': t, 'x': x, 'y': y, **({'variant': v[0]} if v else {}), 'id': f'dek-{t}-{i}'}
        m['objects'].append(o)
    save(mid, m)


def main():
    deco('kampus', [('notice_board', 7.0, 4.35), ('bike_rack', 19.4, 8.2), ('bike_rack', 0.5, 11.25)])
    deco('pasar', [('produce_baskets', 7.0, 4.4), ('produce_baskets', 18.3, 11.25), ('produce_baskets', 18.3, 5.2)])
    deco('stasiun', [('timetable_board', 7.2, 4.6), ('timetable_board', 5.2, 4.9)])
    deco('pasar-malam', [('balloon_cart', 7.3, 4.45), ('balloon_cart', 19.4, 13.6)])
    # Seberang RSJ: rumah kiri-bawah jadi taman, pagar hijau di depan gedung & seberang jalan.
    deco('dekat-rsj', [
        ('fence', 4.3, 0.0, 'hijau'), ('fence', 18.25, 0.2, 'hijau'), ('fence', 18.25, 18.4, 'hijau'),
        ('flower_bed', 0.3, 18.2), ('flower_bed', 0.3, 19.6), ('flower_bed', 0.3, 21.0), ('flower_bed', 6.3, 4.3),
        ('tree', 2.4, 22.2, 'round'),
    ], remove=lambda o: o['type'] in ('house_x', 'house_y') and o['y'] >= 17)
    # Depan Mabes: pos jaga di depan gedung, pagar hitam di seberang jalan.
    deco('dekat-mabes', [
        ('guard_post', 4.5, 1.2), ('fence', 18.25, 0.2, 'hitam'), ('fence', 18.25, 18.4, 'hitam'), ('fence', 18.25, 4.4, 'hitam'),
    ], remove=lambda o: o['type'] == 'bench_x' and o['x'] > 17)

    # Dekat Stadion Bola: lapak & jalur pelanggan dari Dekat Kampus, gedung kampus → tribun stadion.
    src = load('kampus')
    m = copy.deepcopy(src)
    m['id'] = 'dekat-stadion-bola'
    m['name'] = 'Dekat stadion bola'
    objs = []
    for o in m['objects']:
        oid = o.get('id', '')
        if oid.startswith('dek-') or oid.startswith('upg-'):
            continue
        if o['type'] == 'campus':
            o = {'type': 'stadium', 'x': o['x'], 'y': o['y'], 'id': 'stadium'}
        objs.append(o)
    extra = [
        ('team_flags', 17.35, 2.2), ('team_flags', 17.35, 9.4), ('team_flags', 4.4, 0.3),
        ('motorbike', 19.2, 9.0, 'red'), ('motorbike', 19.2, 9.7, 'blue'), ('motorbike', 19.2, 10.4, 'red'),
        ('motorbike', 20.9, 9.35, 'blue'), ('motorbike', 20.9, 10.05, 'red'),
        ('balloon_cart', 7.3, 4.45),
    ]
    for i, (t, x, y, *v) in enumerate(extra):
        o = {'type': t, 'x': x, 'y': y, **({'variant': v[0]} if v else {}), 'id': f'dek-{t}-{i}'}
        objs.append(o)
    m['objects'] = objs
    save('dekat-stadion-bola', m)


if __name__ == '__main__':
    main()
