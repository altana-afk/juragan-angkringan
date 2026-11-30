"""
Penempatan awal billboard iklan di peta lokasi (objek ber-id "bb-<peta>-<n>"). Idempoten: billboard
lama dengan awalan itu diganti. Jumlah per lokasi sengaja berbeda mengikuti suasana tempatnya:
  - Jalan Kampung: papan besar di lapangan, iklan tempel di rumah warga, papan kecil di ujung jalan
  - Dekat Kampus / Dekat Stadion: lebih ramai (papan digital / papan lebar)
  - Seberang RSJ & Depan Mabes: tenang, sedikit papan

Setelah itu periksa di editor peta (tab Cek) atau `npm test` (tests/billboards.test.ts memeriksa jalur
pelanggan, urutan gambar, jalan, dan jarak dari gerobak). Posisi bisa dirapikan di editor peta.
"""
from __future__ import annotations

from place_upgrades import load, save

SLOT = {'billboard_small': 'papan-2x1', 'billboard_large': 'papan-2x1', 'billboard_wide': 'papan-3x1',
        'billboard_digital': 'layar-16x9', 'wall_ad': 'papan-2x1', 'wall_ad_long': 'papan-3x1'}

# peta → [(jenis tanpa sumbu, sumbu, x, y, varian atau None)]
PLAN = {
    'main-street': [
        ('billboard_large', 'y', 21.6, 1.4, None),
        ('wall_ad', 'y', 3.0, 8.9, 'tempel'),
        ('billboard_small', 'x', 6.6, 23.4, None),
    ],
    'kampus': [
        ('billboard_large', 'y', 22.6, 6.4, None),
        ('billboard_digital', 'y', 18.4, 13.2, None),
        ('wall_ad', 'x', 0.4, 22.0, 'tempel'),
    ],
    'pasar': [
        ('wall_ad', 'y', 4.0, 11.95, 'tempel'),
        ('billboard_large', 'x', 6.6, 23.4, None),
    ],
    'stasiun': [
        ('billboard_digital', 'y', 18.2, 1.8, None),
        ('billboard_wide', 'x', 6.0, 23.4, None),
        ('wall_ad', 'y', 4.0, 11.95, 'tempel'),
    ],
    'pasar-malam': [
        ('billboard_large', 'x', 6.8, 23.4, None),
        ('billboard_small', 'y', 23.4, 8.2, None),
    ],
    'dekat-rsj': [
        ('wall_ad', 'y', 4.0, 11.95, 'tempel'),
        ('billboard_small', 'y', 23.3, 6.6, None),
    ],
    'dekat-mabes': [
        ('billboard_small', 'x', 7.0, 23.4, None),
    ],
    'dekat-stadion-bola': [
        ('billboard_wide', 'y', 22.9, 6.2, None),
        ('billboard_digital', 'x', 8.2, 23.4, None),
        ('billboard_small', 'y', 18.5, 12.9, None),
    ],
}


def main() -> None:
    for mid, items in PLAN.items():
        m = load(mid)
        prefix = f'bb-{mid}-'
        m['objects'] = [o for o in m['objects'] if not o.get('id', '').startswith(prefix)]
        for i, (base, axis, x, y, variant) in enumerate(items, start=1):
            o = {'type': f'{base}_{axis}', 'x': x, 'y': y}
            if variant:
                o['variant'] = variant
            o['id'] = f'{prefix}{i}'
            o['ad'] = {'slot': SLOT[base], 'enabled': True, 'quality': 'auto', 'visibility': {'minRatio': 0.5}}
            m['objects'].append(o)
        save(mid, m)
        print(f'{mid}: {len(items)} billboard')


if __name__ == '__main__':
    main()
