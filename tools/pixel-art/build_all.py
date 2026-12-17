"""
Ekspor semua lembar sprite induk ke src/assets/art/<grup>/<nama>.png + .json.

Pakai:  python tools/pixel-art/build_all.py            (menolak menimpa PNG yang sudah disunting tangan)
        python tools/pixel-art/build_all.py --force    (timpa semuanya)

Setelah itu jalankan `npm run assets:pack` untuk menyusun atlas yang dimuat game.
"""
from __future__ import annotations

import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

from px import Canvas, export_sheet  # noqa: E402
import cats  # noqa: E402
import props  # noqa: E402
import tiles  # noqa: E402
from looks import CHALLENGE, CUSTOMERS, NAMED, PLAYER  # noqa: E402
from people import ANCHOR, person  # noqa: E402
from actions import action_anims, action_frames  # noqa: E402

FORCE = '--force' in sys.argv
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))

# Frame & animasi standar manusia (urutan kolom tiap baris).
HUMAN_FRAMES = [
    ('idle_se_0', 'se', 'stand', 0), ('idle_se_1', 'se', 'stand', 1),
    ('walk_se_0', 'se', 'walk1', 1), ('walk_se_1', 'se', 'pass', 0), ('walk_se_2', 'se', 'walk2', 1),
    ('sit_se', 'se', 'sit', 0),
    ('idle_ne_0', 'ne', 'stand', 0), ('idle_ne_1', 'ne', 'stand', 1),
    ('walk_ne_0', 'ne', 'walk1', 1), ('walk_ne_1', 'ne', 'pass', 0), ('walk_ne_2', 'ne', 'walk2', 1),
    ('sit_ne', 'ne', 'sit', 0),
]


def human_anims(prefix: str) -> dict:
    a = {}
    for d in ('se', 'ne'):
        a[f'{prefix}idle_{d}'] = {'frames': [f'{prefix}idle_{d}_0', f'{prefix}idle_{d}_1'], 'durations': [900, 700], 'loop': True}
        a[f'{prefix}walk_{d}'] = {'frames': [f'{prefix}walk_{d}_0', f'{prefix}walk_{d}_1', f'{prefix}walk_{d}_2', f'{prefix}walk_{d}_1'], 'frameMs': 140, 'loop': True}
        a[f'{prefix}sit_{d}'] = {'frames': [f'{prefix}sit_{d}'], 'frameMs': 1000, 'loop': True}
    return a


def human_rows(looks: list[tuple[str, dict]]) -> list[tuple[str, Canvas]]:
    out = []
    for row, look in looks:
        for name, facing, pose, bob in HUMAN_FRAMES:
            out.append((f'{row}/{name}', person(look, facing, pose, bob=bob)))
    return out


LEGACY_HUMAN = {0: 'idle_se_0', 1: 'walk_se_0', 2: 'walk_se_2', 3: 'sit_se'}


def export_humans() -> None:
    # Penjual
    frames = [(name, person(PLAYER, f, p, bob=b)) for name, f, p, b in HUMAN_FRAMES] + action_frames(PLAYER)
    export_sheet('characters', 'player', frames, {
        'usage': 'Penjual (player). Arah sw/nw = cermin se/ne.',
        'anchor': list(ANCHOR), 'palette': 'cozy-night',
        'sprites': {'obj_seller_default_0': 'idle_se_0', 'obj_seller_default_1': 'idle_se_1'},
        'animations': {**human_anims(''), **action_anims('')},
    }, columns=12, force=FORCE)

    # Pelanggan 7 tipe (satu baris per varian palet)
    looks = [(f'{t}_{i}', lk) for t, lst in CUSTOMERS.items() for i, lk in enumerate(lst)]
    sprites = {f'cust_{t}_{i}_{f}': f'{t}_{i}/{n}' for t, lst in CUSTOMERS.items() for i in range(len(lst)) for f, n in LEGACY_HUMAN.items()}
    anims = {}
    for row, _ in looks:
        anims.update(human_anims(f'{row}/'))
    export_sheet('characters', 'customers', human_rows(looks), {
        'usage': 'Pelanggan acak. Baris = <tipe>_<indeks palet> (urutan sama dengan src/data/customers.json).',
        'anchor': list(ANCHOR), 'palette': 'cozy-night', 'sprites': sprites, 'animations': anims,
    }, columns=12, force=FORCE)

    # Tokoh cerita & kenalan
    looks = [(f'named_{k}', v) for k, v in NAMED.items()]
    sprites = {f'cust_named_{k}_0_{f}': f'named_{k}/{n}' for k in NAMED for f, n in LEGACY_HUMAN.items()}
    anims = {}
    for row, _ in looks:
        anims.update(human_anims(f'{row}/'))
    export_sheet('characters', 'named', human_rows(looks), {
        'usage': 'Pelanggan bernama (Kabar Kampung) dan kenalan tantangan.',
        'anchor': list(ANCHOR), 'palette': 'cozy-night', 'sprites': sprites, 'animations': anims,
    }, columns=12, force=FORCE)

    # Tokoh tantangan
    looks = [(f'{k}_{i}', lk) for k, lst in CHALLENGE.items() for i, lk in enumerate(lst)]
    sprites = {f'cust_{k}_{i}_{f}': f'{k}_{i}/{n}' for k, lst in CHALLENGE.items() for i in range(len(lst)) for f, n in list(LEGACY_HUMAN.items())[:3]}
    anims = {}
    for row, _ in looks:
        anims.update(human_anims(f'{row}/'))
    export_sheet('characters', 'challenge', human_rows(looks), {
        'usage': 'Tamu tantangan kampung: ODGJ, ormas, nakes, polisi.',
        'anchor': list(ANCHOR), 'palette': 'cozy-night', 'sprites': sprites, 'animations': anims,
    }, columns=12, force=FORCE)


def export_cats() -> None:
    frames = []
    for look in ('belang', 'liar'):
        frames += [(f'{look}/{n}', c) for n, c in cats.frames(look)]
    sprites = {}
    anims = {}
    for look in ('belang', 'liar'):
        sprites.update({f'cat_{look}_0': f'{look}/sit_0', f'cat_{look}_1': f'{look}/walk_0', f'cat_{look}_2': f'{look}/walk_2'})
        anims.update({
            f'{look}/sit': {'frames': [f'{look}/sit_0', f'{look}/sit_1', f'{look}/sit_0', f'{look}/blink'], 'durations': [1400, 600, 1800, 160], 'loop': True},
            f'{look}/walk': {'frames': [f'{look}/walk_{i}' for i in range(4)], 'frameMs': 120, 'loop': True},
            f'{look}/run': {'frames': [f'{look}/walk_{i}' for i in range(4)], 'frameMs': 70, 'loop': True},
            f'{look}/sleep': {'frames': [f'{look}/sleep_0', f'{look}/sleep_1'], 'durations': [1100, 1100], 'loop': True},
            f'{look}/hiss': {'frames': [f'{look}/hiss_0', f'{look}/hiss_1'], 'frameMs': 120, 'loop': True},
            f'{look}/stretch': {'frames': [f'{look}/sit_0', f'{look}/stretch_0', f'{look}/stretch_0', f'{look}/sit_0'], 'durations': [200, 900, 500, 300], 'loop': False},
            f'{look}/groom': {'frames': [f'{look}/groom_0', f'{look}/sit_0', f'{look}/groom_0', f'{look}/sit_0'], 'frameMs': 260, 'loop': True},
        })
    export_sheet('characters', 'cats', frames, {
        'usage': 'Si Belang (peliharaan) & kucing liar. Jalan = tampak samping menghadap kanan; kiri = cermin.',
        'anchor': list(cats.ANCHOR), 'palette': 'cozy-night', 'sprites': sprites, 'animations': anims,
    }, columns=9, force=FORCE)


def pad_all(items: list[tuple[str, Canvas, int, int]]) -> tuple[list[tuple[str, Canvas]], dict]:
    """Samakan ukuran frame dalam satu lembar; jangkar per sprite disimpan terpisah."""
    w = max(c.w for _, c, _, _ in items)
    h = max(c.h for _, c, _, _ in items)
    frames, anchors = [], {}
    for name, c, ax, ay in items:
        out = Canvas(w, h)
        out.paste(c, 0, 0)
        frames.append((name, out))
        anchors[name] = [ax, ay]
    return frames, anchors


def export_icons() -> None:
    import icons
    items = [(f'item_{k}', icons.menu_icon(k), 18, 18) for k in icons.MENU]
    items += [(f'emote_{k}', icons.emote(k), 11, 10) for k in icons.EMOTES]
    items += [('fx_bubble', icons.bubble(), 24, 46), ('fx_smoke', icons.smoke(), 6, 6), ('fx_tile_cursor', icons.tile_cursor(), 32, 16)]
    frames, anchors = pad_all(items)
    export_sheet('fx', 'icons', frames, {
        'usage': 'Ikon menu di gelembung pesanan (item_*), ikon emosi (emote_*), gelembung bicara, asap, kursor ubin.',
        'anchors': anchors, 'palette': 'cozy-night',
        'sprites': {n: n for n, *_ in items},
    }, columns=8, force=FORCE)


def export_props() -> None:
    carts = [(v, *props.paint_cart(v)) for v in ('basic', 'standar', 'modern', 'premium')]
    frames, anchors = pad_all(carts)
    meta = {f'obj_cart_{v}': {'lights': [{'x': 16, 'y': 13.5, 'z': 33, 'radius': props.CART_LIGHT_RADIUS[v], 'color': props.CART_LAMP[v], 'intensity': 1, 'flicker': 0.05, 'glow': True, 'glowScale': 1}]} for v, *_ in carts}
    export_sheet('props', 'cart', frames, {
        'usage': 'Gerobak angkringan 4 tingkat (upgrade gerobak). Alas 32x14 unit.',
        'anchors': anchors, 'palette': 'cozy-night',
        'sprites': {f'obj_cart_{v}': v for v, *_ in carts}, 'spriteMeta': meta,
    }, columns=4, force=FORCE)

    benches = []
    for variant in ('wood', 'premium'):
        for axis in ('x', 'y'):
            benches.append((f'{axis}_{variant}', *props.paint_bench(axis, variant)))
    # Premium dengan sandaran di sisi dekat kamera: dudukan + sandaran terpisah (lihat src/world/seating.ts).
    near = {'x': 's', 'y': 'e'}
    for axis in ('x', 'y'):
        benches.append((f'{axis}_premium_{near[axis]}', *props.paint_bench(axis, 'premium', 'near', 'seat')))
        benches.append((f'{axis}_premium_{near[axis]}_front', *props.paint_bench(axis, 'premium', 'near', 'back')))
    frames, anchors = pad_all(benches)
    export_sheet('props', 'bench', frames, {
        'usage': 'Bangku panjang (x / y), kayu & premium berbantal. Dudukan setinggi 7,8 px dunia. '
                 'Premium: sandaran di sisi jauh (bawaan) atau sisi dekat kamera (_s / _e + _front di depan pelanggan).',
        'anchors': anchors, 'palette': 'cozy-night',
        'sprites': {f'obj_bench_{n}': n for n, *_ in benches},
    }, columns=4, force=FORCE)

    table = [('wood', *props.paint_low_table())]
    frames, anchors = pad_all(table)
    export_sheet('props', 'low_table', frames, {'usage': 'Meja lesehan dengan gelas & piring.', 'anchors': anchors, 'palette': 'cozy-night', 'sprites': {'obj_low_table_wood': 'wood'}}, force=FORCE)
    mat = [('striped', *props.paint_mat())]
    frames, anchors = pad_all(mat)
    export_sheet('props', 'mat', frames, {'usage': 'Tikar lesehan lurik.', 'anchors': anchors, 'palette': 'cozy-night', 'sprites': {'obj_mat_striped': 'striped'}}, force=FORCE)


def export_tiles() -> None:
    export_sheet('terrain', 'tiles', tiles.all_tiles(), {
        'usage': 'Ubin tanah 64x32 + tempelan marka jalan. Dipanggang menjadi lantai peta saat loading.',
        'anchor': [32, 0], 'palette': 'cozy-night',
        'terrain': {
            'grass': ['grass_0', 'grass_1', 'grass_2'], 'dirt': ['dirt_0', 'dirt_1', 'dirt_2'],
            'paving': ['paving_0', 'paving_1'], 'sidewalk': ['sidewalk_0', 'sidewalk_1'],
            'asphalt': ['asphalt_0', 'asphalt_1', 'asphalt_2'], 'asphaltCenter': ['asphalt_0', 'asphalt_1', 'asphalt_2'],
            'zebra': ['zebra_0'], 'concrete': ['concrete_0', 'concrete_1'],
        },
        'overlays': {'edgeU0': 'edge_u0', 'edgeU1': 'edge_u1', 'edgeV0': 'edge_v0', 'edgeV1': 'edge_v1', 'center': 'center'},
        'sides': tiles.SIDES, 'soil': tiles.SOIL,
    }, columns=7, force=FORCE)


def _sheet(group, name, items, usage, keys, metas=None, columns=4):
    """items: [(nama frame, (kanvas, ax, ay))]; keys: {kunci sprite: nama frame}."""
    frames, anchors = pad_all([(n, c, ax, ay) for n, (c, ax, ay) in items])
    export_sheet(group, name, frames, {
        'usage': usage, 'anchors': anchors, 'palette': 'cozy-night', 'sprites': keys,
        **({'spriteMeta': metas} if metas else {}),
    }, columns=columns, force=FORCE)


def export_world() -> None:
    import buildings as b
    import street as s
    import upgrade_props as up
    from px import Canvas as _C

    # --- angkringan ---
    items, metas = [], {}
    for v in ('orange', 'lights'):
        art, meta = s.paint_canopy(v)
        items.append((v, art))
        if meta:
            metas[f'obj_canopy_{v}'] = meta
    _sheet('props', 'canopy', items, 'Tenda terpal & tenda lampu warna-warni (lampu_dekorasi).', {f'obj_canopy_{v}': v for v in ('orange', 'lights')}, metas, 2)
    (sc, sax, say), meta = s.paint_stove()
    fires = s.paint_fire_frames(sc, sax, say)
    export_sheet('props', 'stove', [('anglo', sc)] + [(f'fire_{i}', f) for i, f in enumerate(fires)], {
        'usage': 'Anglo & ceret + 3 frame api (diputar di atas anglo).', 'anchor': [sax, say], 'palette': 'cozy-night',
        'sprites': {'obj_stove_anglo': 'anglo', **{f'obj_stove_anglo_{i}': f'fire_{i}' for i in range(3)}},
        'spriteMeta': {'obj_stove_anglo': meta},
        'animations': {'fire': {'frames': ['fire_0', 'fire_1', 'fire_2', 'fire_1'], 'frameMs': 143, 'loop': True}},
    }, columns=4, force=FORCE)

    # --- perabot jalan ---
    sign, sign_meta = s.paint_sign_board()
    _sheet('props', 'street', [('trash_bin', s.paint_trash_bin()), ('plant_pot', s.paint_plant_pot()), ('sign_board', sign),
                               ('motor_red', s.paint_motorbike('red')), ('motor_blue', s.paint_motorbike('blue')),
                               ('plastic_chairs', s.paint_plastic_chairs('main')), ('plastic_chairs_front', s.paint_plastic_chairs('back')),
                               ('umbrella_table', s.paint_umbrella_table())],
           'Perabot jalan & tempat duduk tambahan.',
           {'obj_trash_bin_green': 'trash_bin', 'obj_plant_pot_default': 'plant_pot', 'obj_sign_board_default': 'sign_board',
            'obj_motorbike_red': 'motor_red', 'obj_motorbike_blue': 'motor_blue', 'obj_plastic_chairs_red': 'plastic_chairs', 'obj_plastic_chairs_red_front': 'plastic_chairs_front',
            'obj_umbrella_table_green': 'umbrella_table'}, {'obj_sign_board_default': sign_meta}, 4)
    lamp, lamp_meta = s.paint_street_lamp()
    pole, pole_meta = s.paint_power_pole()
    _sheet('props', 'poles', [('street_lamp', lamp), ('power_pole', pole)], 'Lampu jalan & tiang listrik (titik kabel di metadata).',
           {'obj_street_lamp_default': 'street_lamp', 'obj_power_pole_concrete': 'power_pole'},
           {'obj_street_lamp_default': lamp_meta, 'obj_power_pole_concrete': pole_meta}, 2)
    _sheet('props', 'trees', [('round', s.paint_tree('round')), ('tall', s.paint_tree('tall'))], 'Pohon bulat & tinggi.',
           {'obj_tree_round': 'round', 'obj_tree_tall': 'tall'}, None, 2)

    # --- kendaraan ---
    _sheet('vehicles', 'vehicles', [('ojol', s.paint_rider('ojol')), ('kurir', s.paint_rider('kurir')),
                                    ('ambulans', s.paint_vehicle('ambulans')), ('polisi', s.paint_vehicle('polisi'))],
           'Pengantar pesanan online & kendaraan penolong.',
           {'rider-ojol': 'ojol', 'rider-kurir': 'kurir', 'vehicle-ambulans': 'ambulans', 'vehicle-polisi': 'polisi'}, None, 4)

    # --- bangunan ---
    items, keys, metas = [], {}, {}
    for axis, variants in (('x', ('cream', 'mint', 'peach')), ('y', ('blue', 'cream'))):
        for v in variants:
            art, meta = b.paint_house(axis, v)
            items.append((f'house_{axis}_{v}', art))
            keys[f'obj_house_{axis}_{v}'] = f'house_{axis}_{v}'
            metas[f'obj_house_{axis}_{v}'] = meta
    _sheet('buildings', 'houses', items, 'Rumah warga (menghadap x / y).', keys, metas, 3)
    items, keys, metas = [], {}, {}
    for v in ('warung', 'laundry', 'pulsa', 'fotokopi'):
        art, meta = b.paint_shop(v)
        items.append((v, art))
        keys[f'obj_shop_{v}'] = v
        metas[f'obj_shop_{v}'] = meta
    art, meta = b.paint_pos_ronda()
    items.append(('pos_ronda', art))
    keys['obj_pos_ronda_default'] = 'pos_ronda'
    metas['obj_pos_ronda_default'] = meta
    _sheet('buildings', 'shops', items, 'Ruko & pos ronda.', keys, metas, 3)
    items, keys, metas = [], {}, {}
    for v in ('default', 'rsj', 'mabes'):
        art, meta = b.paint_campus(v)
        items.append((v, art))
        keys[f'obj_campus_{v}'] = v
        metas[f'obj_campus_{v}'] = meta
    _sheet('buildings', 'campus', items, 'Gedung kampus, RSJ, Mabes.', keys, metas, 3)
    art, meta = b.paint_station()
    _sheet('buildings', 'station', [('station', art), ('rail', b.paint_rail())], 'Stasiun & rel kereta.',
           {'obj_station_default': 'station', 'obj_rail_default': 'rail'}, {'obj_station_default': meta}, 2)
    items, keys, metas = [], {}, {}
    for v in ('merah', 'biru', 'hijau', 'kuning'):
        art, meta = b.paint_stall(v)
        items.append((v, art))
        keys[f'obj_market_stall_{v}'] = v
        metas[f'obj_market_stall_{v}'] = meta
    _sheet('buildings', 'stalls', items, 'Lapak pasar 4 warna terpal.', keys, metas, 4)
    items, keys, metas = [], {}, {}
    for name, fn in (('ferris_wheel', b.paint_ferris_wheel), ('carousel', b.paint_carousel), ('string_lights', b.paint_string_lights)):
        art, meta = fn()
        items.append((name, art))
        keys[f'obj_{name}_default'] = name
        metas[f'obj_{name}_default'] = meta
    _sheet('buildings', 'rides', items, 'Bianglala, komidi putar, lampu hias pasar malam.', keys, metas, 3)

    # --- objek upgrade baru ---
    items, keys = [], {}
    for tid, _label, _foot, _dm, variants, _bl, _upg in up.NEW_TYPES:
        for v, fn in variants.items():
            items.append((f'{tid}_{v}', fn()))
            keys[f'obj_{tid}_{v}'] = f'{tid}_{v}'
    _sheet('props', 'upgrades', items, 'Wujud upgrade di angkringan (kompor gas, kulkas, kipas, toilet, dll.).', keys, None, 7)


def export_decor() -> None:
    import decor as dc
    small, big, keys_s, keys_b, metas = [], [], {}, {}, {}
    for tid, _label, _foot, _dm, variants, _bl in dc.DECOR_TYPES:
        for v, fn in variants.items():
            r = fn()
            art, meta = (r if isinstance(r[0], tuple) else (r, None))
            key = f'obj_{tid}_{v}'
            if meta:
                metas[key] = meta
            (big if tid == 'stadium' else small).append((f'{tid}_{v}', art))
            (keys_b if tid == 'stadium' else keys_s)[key] = f'{tid}_{v}'
    _sheet('props', 'decor', small, 'Dekorasi khas lokasi (kampus, pasar, stasiun, pasar malam, RSJ, Mabes, stadion).', keys_s, {k: v for k, v in metas.items() if k in keys_s}, 6)
    _sheet('buildings', 'stadium', big, 'Tribun stadion (Dekat Stadion Bola).', keys_b, {k: v for k, v in metas.items() if k in keys_b}, 1)


def export_lucky_cosmetics() -> None:
    """Kosmetik hadiah khas Lucky Box: lembar sendiri supaya lembar gerobak & tenda lama tidak tersentuh."""
    import street as s
    carts = [(v, *props.paint_cart(v)) for v in ('lurik', 'keraton')]
    frames, anchors = pad_all(carts)
    meta = {f'obj_cart_{v}': {'lights': [{'x': 16, 'y': 13.5, 'z': 33, 'radius': props.CART_LIGHT_RADIUS[v], 'color': props.CART_LAMP[v], 'intensity': 1, 'flicker': 0.05, 'glow': True, 'glowScale': 1}]} for v, *_ in carts}
    export_sheet('props', 'cart_lucky', frames, {
        'usage': 'Gerobak kosmetik hadiah khas Lucky Box (lurik, keraton). Alas 32x14 unit, sama dengan props/cart.',
        'anchors': anchors, 'palette': 'cozy-night',
        'sprites': {f'obj_cart_{v}': v for v, *_ in carts}, 'spriteMeta': meta,
    }, columns=2, force=FORCE)
    items, metas = [], {}
    for v in ('batik', 'senja'):
        art, m = s.paint_canopy(v)
        items.append((v, art))
        if m:
            metas[f'obj_canopy_{v}'] = m
    import icons
    menu = [(f'item_{k}', icons.menu_icon(k), 18, 18) for k in icons.MENU_LUCKY]
    frames, anchors = pad_all(menu)
    export_sheet('fx', 'icons_lucky', frames, {
        'usage': 'Ikon gelembung pesanan untuk resep hadiah khas Lucky Box.',
        'anchors': anchors, 'palette': 'cozy-night',
        'sprites': {n: n for n, *_ in menu},
    }, columns=2, force=FORCE)
    _sheet('props', 'canopy_lucky', items, 'Tenda kosmetik hadiah khas Lucky Box (batik, senja).', {f'obj_canopy_{v}': v for v in ('batik', 'senja')}, metas, 2)


if __name__ == '__main__':
    if '--lucky' in sys.argv:
        export_lucky_cosmetics()
        sys.exit(0)
    export_lucky_cosmetics()
    export_world()
    export_decor()
    export_humans()
    export_cats()
    export_props()
    export_tiles()
    export_icons()
    import billboards
    billboards.export()
    n = sum(len(fs) for _, _, fs in os.walk(os.path.join(ROOT, 'src', 'assets', 'art')))
    print(f'Selesai: {n} berkas di src/assets/art/')
