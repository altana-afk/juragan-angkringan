"""Pose kerja penjual (Milestone 4): melayani, menuang, menggoreng, membakar, mengelap, meregang, mengobrol.

Setiap frame = tubuh dari `people.person` dengan lengan dilepas, lalu lengan & barang digambar ulang.
Arah 'se' (depan) dan 'ne' (belakang); sw/nw dicerminkan di game.
"""
from __future__ import annotations

from people import person
from px import Canvas

SKIN_L, SKIN_D = 'skin2', 'skin1'


def _strip_arms(cv: Canvas, facing: str, bob: int = 0) -> None:
    """Lepas lengan bawah (kulit) di kedua sisi; lengan baju pendek tetap."""
    for y in range(31, 40 + bob):
        for x in (5, 6, 7):
            cv.put(x, y, None)
        for x in (23, 24):
            cv.put(x, y, None)
    # Tutup ujung lengan baju & sisi tubuh.
    for x in (6, 7):
        cv.put(x, 31, 'ink')
    cv.put(5, 31, None)
    cv.put(23, 31, 'ink')
    for y in range(31, 38):
        cv.put(8, y, 'ink')
        cv.put(22, y, 'ink')


def _limb(pts: list[tuple[int, int]], w: int = 32, h: int = 56) -> Canvas:
    """Lengan 2 px (kulit terang di atas/kiri, gelap di bawah) dengan garis tepi tinta."""
    arm = Canvas(w, h)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        arm.line(x0 + 1, y0 + 1, x1 + 1, y1 + 1, SKIN_D)
        arm.line(x0, y0 + 1, x1, y1 + 1, SKIN_D)
        arm.line(x0 + 1, y0, x1 + 1, y1, SKIN_L)
        arm.line(x0, y0, x1, y1, SKIN_L)
    arm.outline_outside('ink')
    return arm


def _hand(cv: Canvas, x: int, y: int) -> None:
    cv.rect(x, y, 2, 2, SKIN_L)
    cv.put(x + 1, y + 1, SKIN_D)


# ---------------- barang ----------------

def plate(cv: Canvas, x: int, y: int, food: str = 'wood3') -> None:
    """Piring 8x3 dengan isi (nasi kucing / gorengan)."""
    cv.grid(x, y, [
        '..oFFFo.',
        '.oFfffFo',
        'oWWWWWWWo',
        '.oPPPPPo.',
        '..ooooo..',
    ], {'o': 'ink', 'F': food, 'f': 'wood4' if food == 'wood3' else 'cream', 'W': 'whiteHi', 'P': 'grey3'})


def glass(cv: Canvas, x: int, y: int, tea: str = 'tarp1') -> None:
    cv.grid(x, y, [
        'oooo',
        'oWWo',
        'oTTo',
        'oTTo',
        'oooo',
    ], {'o': 'ink', 'W': 'whiteHi', 'T': tea})


def kettle(cv: Canvas, x: int, y: int, tilt: int) -> None:
    """Ceret aluminium; tilt 0 tegak, 1 miring menuang."""
    rows = [
        '...oo....',
        '..oSSo...',
        '.oSSSSo.o',
        'oSsssSSoo',
        'oSsssSSo.',
        '.oooooo..',
    ] if tilt == 0 else [
        '..oo.....',
        '.oSSo....',
        'oSSSSo...',
        'oSsssSoo.',
        '.oSssSSSo',
        '..ooooooo',
    ]
    cv.grid(x, y, rows, {'o': 'ink', 'S': 'steel2', 's': 'steel3'})


def wok(cv: Canvas, x: int, y: int) -> None:
    cv.grid(x, y, [
        'oo.........oo',
        '.oYyYyYyYyo..',
        '.oSSSSSSSSSo.',
        '..oSSSSSSSo..',
        '...ooooooo...',
    ], {'o': 'ink', 'S': 'steel1', 'Y': 'yellow1', 'y': 'wood3'})


def spatula(cv: Canvas, x0: int, y0: int, x1: int, y1: int) -> None:
    cv.line(x0, y0, x1, y1, 'wood2')
    cv.rect(x1 - 1, y1, 3, 2, 'steel3')


def fan(cv: Canvas, x: int, y: int) -> None:
    """Kipas bambu anyam."""
    cv.grid(x, y, [
        'ooooooo',
        'oYyYyYo',
        'oyYyYyo',
        'oYyYyYo',
        '.ooooo.',
        '...o...',
        '...o...',
    ], {'o': 'ink', 'Y': 'yellow1', 'y': 'wood3'})


def cloth(cv: Canvas, x: int, y: int) -> None:
    cv.grid(x, y, ['oooooo', 'oRrRro', 'oRRRRo', '.oooo.'], {'o': 'ink', 'R': 'red1', 'r': 'red2'})


# ---------------- pose ----------------
# Koordinat bahu: kiri (6,30), kanan (23,30) untuk 'se'. 'ne' sama (punggung).

def _base(look: dict, facing: str, bob: int = 0) -> Canvas:
    cv = person(look, facing, 'stand', bob=bob)
    _strip_arms(cv, facing, bob)
    return cv


def _arms(cv: Canvas, left: list[tuple[int, int]] | None, right: list[tuple[int, int]] | None,
          behind: bool = False) -> None:
    """Gambar lengan. behind=True: lengan di belakang tubuh (pandangan punggung), hanya terlihat di luar siluet."""
    for pts in (left, right):
        if not pts:
            continue
        arm = _limb(pts)
        if behind:
            for y in range(arm.h):
                for x in range(arm.w):
                    if arm.px[y][x] is not None and cv.px[y][x] is None:
                        cv.px[y][x] = arm.px[y][x]
        else:
            cv.paste(arm, 0, 0)
            ex, ey = pts[-1]
            _hand(cv, ex - 1, ey - 1)


def _rest_left(cv: Canvas) -> None:
    _arms(cv, [(6, 31), (6, 37)], None)


def _rest_right(cv: Canvas) -> None:
    _arms(cv, None, [(23, 31), (23, 37)])


def serve(look: dict, facing: str, step: int) -> Canvas:
    """0 = ambil (tangan turun ke etalase), 1 = bawa piring di depan dada, 2 = sodorkan."""
    cv = _base(look, facing, bob=1 if step == 0 else 0)
    if facing == 'se':
        if step == 0:
            _rest_left(cv)
            _arms(cv, None, [(23, 31), (24, 36), (22, 39)])
            plate(cv, 17, 38)
        elif step == 1:
            _arms(cv, [(7, 32), (10, 36), (13, 36)], [(23, 32), (21, 36), (19, 36)])
            plate(cv, 11, 32)
        else:
            _rest_left(cv)
            _arms(cv, None, [(23, 32), (25, 35), (28, 35)])
            plate(cv, 24, 31)
    else:
        if step == 0:
            _rest_left(cv)
            _arms(cv, None, [(23, 31), (24, 35)], behind=True)
        elif step == 1:
            _arms(cv, [(6, 31), (5, 34)], [(23, 31), (25, 34)], behind=True)
            plate(cv, 19, 26)
        else:
            _rest_left(cv)
            _arms(cv, None, [(23, 31), (27, 29)], behind=True)
            plate(cv, 23, 25)
    return cv


def pour(look: dict, facing: str, step: int) -> Canvas:
    """Menuang teh dari ceret ke gelas: 0 angkat, 1 tuang, 2 tuang (aliran)."""
    cv = _base(look, facing)
    if facing == 'se':
        _arms(cv, [(7, 32), (10, 36), (12, 37)], [(23, 31), (24, 33), (25, 34)])
        glass(cv, 10, 35)
        kettle(cv, 20, 29 if step == 0 else 30, 0 if step == 0 else 1)
        if step == 2:
            cv.line(13, 33, 13, 35, 'tarp2')
    else:
        _rest_left(cv)
        _arms(cv, None, [(23, 31), (26, 30)], behind=True)
        kettle(cv, 22, 24 if step == 0 else 25, 0 if step == 0 else 1)
    return cv


def fry(look: dict, facing: str, step: int) -> Canvas:
    """Mengaduk wajan dengan sutil (3 langkah)."""
    cv = _base(look, facing)
    dx = (-2, 0, 2)[step]
    if facing == 'se':
        _arms(cv, [(7, 32), (10, 37), (12, 39)], [(23, 32), (22 + dx // 2, 36), (20 + dx, 36)])
        wok(cv, 9, 39)
        spatula(cv, 20 + dx, 35, 17 + dx, 40)
    else:
        _arms(cv, [(6, 31), (4, 35)], [(23, 31), (26 + dx // 2, 34)], behind=True)
    return cv


def grill(look: dict, facing: str, step: int) -> Canvas:
    """Mengipas anglo: kipas naik-turun."""
    cv = _base(look, facing)
    up = (0, 2, 4)[step]
    if facing == 'se':
        _rest_left(cv)
        _arms(cv, None, [(23, 32), (25, 35 - up // 2), (26, 38 - up)])
        fan(cv, 24, 35 - up)
    else:
        _rest_left(cv)
        _arms(cv, None, [(23, 31), (26, 33 - up // 2)], behind=True)
        fan(cv, 25, 26 - up)
    return cv


def wipe(look: dict, facing: str, step: int) -> Canvas:
    """Mengelap meja gerobak dengan lap."""
    cv = _base(look, facing, bob=1)
    dx = (0, 3, 6)[step]
    if facing == 'se':
        _rest_left(cv)
        _arms(cv, None, [(23, 32), (20, 37), (14 + dx, 40)])
        cloth(cv, 12 + dx, 40)
    else:
        _rest_left(cv)
        _arms(cv, None, [(23, 31), (24 + dx // 3, 35)], behind=True)
    return cv


def stretch(look: dict, facing: str, step: int) -> Canvas:
    """Meregangkan badan: 0 tangan naik setengah, 1 penuh ke atas."""
    cv = _base(look, facing, bob=0 if step else 1)
    top = 15 if step else 21
    _arms(cv, [(6, 30), (4, top + 5), (6, top)], [(23, 30), (25, top + 5), (23, top)])
    return cv


def talk(look: dict, facing: str, step: int) -> Canvas:
    """Mengobrol: satu tangan bergerak menjelaskan."""
    cv = _base(look, facing)
    if facing == 'se':
        _rest_left(cv)
        _arms(cv, None, [(23, 32), (26, 34), (27, 31 if step else 33)])
    else:
        _rest_left(cv)
        _arms(cv, None, [(23, 31), (26, 31 if step else 33)], behind=True)
    return cv


ACTIONS = {
    'serve': (serve, 3, [140, 120, 220, 160]),
    'pour': (pour, 3, [220, 180, 180]),
    'fry': (fry, 3, [120, 120, 120]),
    'grill': (grill, 3, [110, 110, 110]),
    'wipe': (wipe, 3, [160, 160, 160]),
    'stretch': (stretch, 2, [300, 700]),
    'talk': (talk, 2, [260, 260]),
}


def action_frames(look: dict) -> list[tuple[str, Canvas]]:
    out = []
    for name, (fn, n, _) in ACTIONS.items():
        for facing in ('se', 'ne'):
            for i in range(n):
                out.append((f'{name}_{facing}_{i}', fn(look, facing, i)))
    return out


def action_anims(prefix: str = '') -> dict:
    a = {}
    for name, (_, n, durations) in ACTIONS.items():
        for facing in ('se', 'ne'):
            frames = [f'{prefix}{name}_{facing}_{i}' for i in range(n)]
            if name == 'serve':
                frames = frames + [frames[1]]
            elif name in ('fry', 'grill', 'wipe'):
                frames = frames + [frames[1]]
            a[f'{prefix}{name}_{facing}'] = {'frames': frames, 'durations': durations[: len(frames)] + [durations[-1]] * (len(frames) - len(durations)), 'loop': name not in ('serve', 'stretch')}
    return a
