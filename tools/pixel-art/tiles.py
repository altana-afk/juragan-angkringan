"""
Ubin tanah 64x32 (density 2x). Setiap ubin = belah ketupat penuh; piksel di luar belah ketupat transparan.
Tekstur sengaja tenang: gugus piksel kecil yang jarang, kontras rendah, jauh dari tepi supaya
sambungan antar-ubin tidak terlihat. Tempelan (overlay) marka jalan digambar terpisah.
"""
from __future__ import annotations

from px import Canvas, Iso

TW, TH = 64, 32


def tile() -> tuple[Canvas, Iso]:
    cv = Canvas(TW, TH)
    return cv, Iso(cv, 32, 0)


def fill(base: str, marks: list[tuple[float, float, list[str], dict]] | None = None, grid=None) -> Canvas:
    cv, iso = tile()
    iso.top(0, 0, 16, 16, 0, grid if grid else base)
    for (u, v, rows, legend) in marks or []:
        x, y = iso.p(u, v)
        cv.grid(int(x), int(y), rows, legend)
    # buang piksel tanda yang keluar dari belah ketupat
    mask, miso = tile()
    miso.top(0, 0, 16, 16, 0, 'ink')
    for yy in range(TH):
        for xx in range(TW):
            if mask.px[yy][xx] is None:
                cv.px[yy][xx] = None
    return cv


TUFT = ['.x.x', 'xx.x', '.xx.']        # rumput kecil
TUFT2 = ['x..', 'xx.', '.xx']
PEBBLE = ['.x', 'xX']
FLOWER = ['.f.', 'fyf', '.g.']


def grass(variant: int) -> Canvas:
    L = {'x': 'grass1', 'X': 'grass3'}
    spots = [
        [(4, 5, TUFT, L), (10, 3, TUFT2, L), (7, 11, TUFT, L), (12, 9, ['X.', '.X'], {'X': 'grass3'})],
        [(3, 9, TUFT2, L), (9, 6, TUFT, L), (12, 12, TUFT2, L), (5, 3, ['X.', '.X'], {'X': 'grass3'})],
        [(6, 6, TUFT, L), (11, 4, ['X.', '.X'], {'X': 'grass3'}), (4, 12, TUFT2, L), (10, 11, FLOWER, {'f': 'whiteHi', 'y': 'yellow1', 'g': 'grass1'})],
    ][variant]
    return fill('grass2', spots)


def dirt(variant: int) -> Canvas:
    L = {'x': 'dirt1', 'X': 'dirt3'}
    spots = [
        [(5, 4, PEBBLE, L), (11, 8, ['xx'], {'x': 'dirt1'}), (6, 11, ['.X', 'x.'], L)],
        [(9, 4, ['xx', '.x'], L), (4, 10, PEBBLE, L), (12, 12, ['X'], L)],
        [(4, 5, ['x.x'], L), (10, 10, PEBBLE, L), (12, 4, ['.X', 'xx'], L)],
    ][variant]
    return fill('dirt2', spots)


def blocks(size: float, mortar: str, face: str, hi: str, lo: str, offset_rows: bool = False, wear: list[tuple[int, int]] | None = None):
    """Pola blok di sepanjang sumbu isometrik. Nat tipis berwarna dekat dengan blok; sorot hanya di tepi atas."""
    wear = set(wear or [])

    def fn(u, v):
        bu = (u + (size / 2 if offset_rows and int(v // size) % 2 else 0)) % size
        bv = v % size
        if bu < 0.5 or bv < 0.5:
            return mortar
        if bv < 1.0 and 1.5 < bu < size - 1.5:
            return hi
        if (int(u), int(v)) in wear:
            return lo
        return face
    return fn


def paving(variant: int) -> Canvas:
    wear = [[(5, 4), (12, 13)], [(3, 11), (13, 6)]][variant]
    return fill('stone2', grid=blocks(8, 'stone1', 'stone2', 'grey2', 'stone1', offset_rows=True, wear=wear))


def sidewalk(variant: int) -> Canvas:
    wear = [[(4, 12)], [(11, 3), (6, 7)]][variant]
    return fill('stone3', grid=blocks(16, 'stone2', 'stone3', 'grey3', 'stone2', wear=wear))


def asphalt(variant: int) -> Canvas:
    L = {'x': 'asph0', 'X': 'asph2'}
    spots = [
        [(4, 6, ['X'], L), (11, 4, ['x.', '.x'], L), (8, 12, ['X'], L)],
        [(6, 3, ['x'], L), (12, 10, ['X'], L), (4, 11, ['.X', 'x.'], L)],
        [(9, 7, ['xx'], L), (3, 4, ['X'], L), (13, 13, ['x'], L)],
    ][variant]
    return fill('asph1', spots)


def concrete(variant: int) -> Canvas:
    def fn(u, v):
        if u < 0.5 or v < 0.5:
            return 'stone1'
        if u < 1.0 or v < 1.0:
            return 'grey3'
        if variant == 1 and (int(u * 2), int(v * 2)) in ((9, 13), (10, 13), (21, 6)):
            return 'stone2'  # gompal kecil
        return 'stone3'
    return fill('stone3', grid=fn)


def zebra() -> Canvas:
    def fn(u, v):
        stripe = (2 <= u < 6) or (10 <= u < 14)
        if stripe and 1 <= v < 15:
            if (int(u * 2), int(v * 2)) in ((5, 9), (21, 22), (11, 25)):
                return 'grey3'  # cat aus
            return 'white'
        return 'asph1'
    return fill('asph1', grid=fn)


def overlay(test) -> Canvas:
    cv, iso = tile()
    iso.top(0, 0, 16, 16, 0, lambda u, v: test(u, v))
    return cv


def edge_lines():
    paint = 'white'
    return {
        'edge_u0': overlay(lambda u, v: paint if 1.5 <= u < 2.5 else None),
        'edge_u1': overlay(lambda u, v: paint if 13.5 <= u < 14.5 else None),
        'edge_v0': overlay(lambda u, v: paint if 1.5 <= v < 2.5 else None),
        'edge_v1': overlay(lambda u, v: paint if 13.5 <= v < 14.5 else None),
        'center': overlay(lambda u, v: paint if (14.5 <= u < 15.5 and 3 <= v < 11) else None),
    }


def all_tiles() -> list[tuple[str, Canvas]]:
    out = []
    out += [(f'grass_{i}', grass(i)) for i in range(3)]
    out += [(f'dirt_{i}', dirt(i)) for i in range(3)]
    out += [(f'paving_{i}', paving(i)) for i in range(2)]
    out += [(f'sidewalk_{i}', sidewalk(i)) for i in range(2)]
    out += [(f'asphalt_{i}', asphalt(i)) for i in range(3)]
    out += [(f'concrete_{i}', concrete(i)) for i in range(2)]
    out += [('zebra_0', zebra())]
    out += list(edge_lines().items())
    return out


# Warna sisi tegak (trotoar & tepi diorama): [pinggir atas, isi], lalu lapisan tanah.
SIDES = {
    'grass': ['grass1', 'grass0'], 'dirt': ['dirt2', 'dirt1'], 'paving': ['stone2', 'stone1'],
    'sidewalk': ['grey3', 'stone2'], 'asphalt': ['asph2', 'asph0'], 'asphaltCenter': ['asph2', 'asph0'],
    'zebra': ['asph2', 'asph0'], 'concrete': ['stone3', 'stone1'],
}
SOIL = ['dirt1', 'dirt0', 'wood0']
