"""Ikon menu di gelembung pesanan, ikon emosi, gelembung bicara, asap & kursor ubin (Milestone 6).

Density 2: ikon menu 36x36 (tampil 18x18), emosi 22x20, gelembung 48x48, asap 12x12, kursor 64x32.
Setiap menu digambar sendiri supaya mudah dikenali walau kecil: piring, gelas, cangkir, mangkuk, tusuk sate, bungkus.
"""
from __future__ import annotations

import math

from px import Canvas

S = 36


def _outline(cv: Canvas) -> Canvas:
    cv.outline_outside('ink')
    return cv


def _plate(cv: Canvas, cy: int = 27) -> None:
    cv.ellipse(18, cy + 1, 16, 5.5, 'grey2')
    cv.ellipse(18, cy, 16, 5, 'white')
    cv.ellipse(18, cy - 0.5, 12, 3.4, 'whiteHi')


def _steam(cv: Canvas, x: int, y: int) -> None:
    for i, dx in enumerate((0, 5, 10)):
        for k in range(5):
            cv.put(x + dx + (1 if (k + i) % 3 == 1 else 0), y - k * 2 - i, 'grey3')


def _glass(cv: Canvas, liquid: tuple[str, str], top: int = 11, ice: bool = False, foam: str | None = None) -> None:
    """Gelas tinggi bening. liquid = (terang, gelap)."""
    x0, x1, y0, y1 = 10, 26, 5, 33
    for y in range(y0, y1 + 1):
        inset = (y - y0) // 10
        for x in range(x0 + inset, x1 - inset + 1):
            edge = x in (x0 + inset, x1 - inset) or y == y1
            if edge:
                cv.put(x, y, 'glass1')
            elif y >= top:
                cv.put(x, y, liquid[1] if x > x1 - inset - 4 else liquid[0])
            else:
                cv.put(x, y, 'glass2')
    if foam:
        for x in range(x0 + 1, x1):
            cv.put(x, top, foam)
            cv.put(x, top + 1, foam if x % 3 else liquid[0])
    if ice:
        for (ix, iy) in ((13, top + 2), (18, top + 5), (14, top + 10), (20, top + 13)):
            cv.rect(ix, iy, 5, 4, 'glass2')
            cv.rect(ix, iy, 5, 1, 'whiteHi')
            cv.put(ix + 4, iy + 3, 'glass1')
    for y in range(y0 + 3, y1 - 3):  # kilau
        cv.put(x0 + 2 + (y - y0) // 10, y, 'whiteHi')


def _cup(cv: Canvas, liquid: tuple[str, str], body: str = 'glass2', handle: bool = True) -> None:
    """Gelas kecil / cangkir dengan tatakan."""
    cv.ellipse(18, 31, 14, 3.5, 'grey2')
    cv.ellipse(18, 30, 14, 3, 'white')
    for y in range(12, 30):
        for x in range(9, 26):
            cv.put(x, y, body if x in (9, 25) or y == 29 else (liquid[1] if x > 21 else liquid[0]) if y > 13 else body)
    cv.rect(10, 12, 15, 2, liquid[0])
    cv.rect(10, 12, 15, 1, liquid[1])
    if handle:
        for y in range(16, 25):
            cv.put(27, y, body)
            cv.put(28, y, body if y in (16, 24) else None)
        cv.rect(26, 16, 2, 1, body)
        cv.rect(26, 24, 2, 1, body)
        for y in range(17, 24):
            cv.put(29, y, body)
    for y in range(15, 27):
        cv.put(11, y, 'whiteHi')


def _bowl(cv: Canvas, soup: tuple[str, str]) -> None:
    cv.poly([(4, 17), (32, 17), (27, 31), (9, 31)], 'white')
    cv.poly([(5, 25), (31, 25), (27, 31), (9, 31)], 'grey3')
    cv.ellipse(18, 17, 14, 4.5, soup[0])
    cv.ellipse(18, 18, 12, 3, soup[1])
    cv.rect(8, 23, 20, 1, 'blue2')  # garis biru mangkuk bakso


def _skewers(cv: Canvas, chunk, n: int = 4, sauce: str | None = None) -> None:
    """Dua tusuk diagonal dengan potongan; chunk(cv, cx, cy, i)."""
    _plate(cv, 29)
    for s, off in enumerate((-4, 5)):
        cv.line(5 + off, 25, 31 + off, 5, 'wood4')
        for i in range(n):
            t = 0.2 + i * 0.18
            chunk(cv, round(5 + off + (26 * t)), round(25 - 20 * t), i + s)
    if sauce:
        cv.ellipse(25, 28, 6, 2.2, sauce)


def _parcel(cv: Canvas, leaf: tuple[str, str], top: str | None = None) -> None:
    """Bungkus daun pisang + kertas cokelat (nasi kucing)."""
    cv.poly([(6, 18), (18, 11), (30, 18), (30, 26), (18, 33), (6, 26)], leaf[1])
    cv.poly([(6, 18), (18, 11), (30, 18), (18, 25)], leaf[0])
    cv.poly([(12, 15), (18, 11), (24, 15), (18, 19)], 'cream')
    cv.line(18, 25, 18, 33, leaf[1])
    if top:
        cv.ellipse(18, 16, 4, 2, top)
    cv.line(12, 13, 25, 21, 'wood1')  # karet/lidi


# ---------------- menu ----------------

def nasi_goreng(cv):
    _plate(cv)
    cv.ellipse(18, 21, 11, 7, 'yellow0')
    cv.ellipse(17, 20, 9, 5.5, 'wood3')
    for x, y in ((12, 19), (16, 17), (21, 20), (14, 22), (20, 23), (24, 21)):
        cv.put(x, y, 'tarp1')
    cv.ellipse(20, 15, 5, 3, 'whiteHi')
    cv.ellipse(20, 15, 2, 1.4, 'yellow1')
    cv.poly([(5, 22), (9, 18), (11, 24)], 'warm3')  # kerupuk
    cv.rect(26, 23, 4, 2, 'green1')


def mi_goreng(cv):
    _plate(cv)
    cv.ellipse(18, 21, 11, 6.5, 'yellow0')
    for k in range(7):
        y = 15 + k * 2
        for x in range(9, 28):
            if (x + k * 2) % 6 < 3 and abs(x - 18) < 11 - abs(y - 21):
                cv.put(x, y + (1 if x % 4 < 2 else 0), 'yellow1')
    cv.rect(11, 18, 3, 2, 'green1')
    cv.rect(22, 22, 3, 2, 'green2')
    cv.rect(17, 14, 2, 2, 'red1')


def bihun_goreng(cv):
    _plate(cv)
    cv.ellipse(18, 21, 11, 6.5, 'white')
    for k in range(9):
        y = 15 + k
        for x in range(9, 28):
            if (x * 3 + k) % 5 == 0 and abs(x - 18) < 11 - abs(y - 21) * 0.8:
                cv.put(x, y, 'grey3')
    for x, y in ((12, 19), (17, 16), (23, 21), (15, 24), (21, 17)):
        cv.put(x, y, 'red2')
        cv.put(x + 1, y, 'red1')
    cv.rect(24, 17, 3, 2, 'green1')


def sego_bakar(cv):
    _plate(cv)
    cv.poly([(7, 22), (18, 13), (29, 20), (18, 28)], 'olive1')
    cv.poly([(7, 22), (18, 13), (18, 20)], 'green1')
    for i in range(4):
        cv.line(10 + i * 4, 24 - i * 2, 15 + i * 4, 16 - i * 2, 'olive0')  # bekas panggangan
    cv.line(20, 9, 15, 26, 'wood4')  # lidi
    cv.rect(23, 22, 4, 3, 'red2')


def nasi_kucing(cv):
    _parcel(cv, ('green2', 'green1'))


def sego_sambal_sri(cv):
    _parcel(cv, ('green2', 'green1'), 'red2')
    cv.rect(16, 15, 4, 2, 'red1')


def _fried_pieces(cv, pieces, light, dark, spot):
    cv.rect(4, 26, 28, 5, 'white')  # kertas minyak
    cv.rect(4, 30, 28, 1, 'grey3')
    for x, y, w, h in pieces:
        cv.rect(x, y, w, h, light)
        cv.rect(x, y + h - 2, w, 2, dark)
        cv.rect(x, y, w, 1, 'warm2')
        for i in range(0, w, 3):
            cv.put(x + i + 1, y + 2 + (i % 2), spot)


def tempe_goreng(cv):
    _fried_pieces(cv, [(5, 15, 13, 9), (17, 11, 13, 9), (12, 20, 14, 8)], 'wood3', 'yellow0', 'wood2')


def tahu_goreng(cv):
    _fried_pieces(cv, [(6, 16, 10, 10), (18, 13, 11, 11), (13, 20, 10, 8)], 'yellow1', 'wood3', 'yellow0')
    cv.line(18, 13, 28, 23, 'wood3')  # potongan segitiga


def pisang_goreng(cv):
    cv.rect(4, 26, 28, 5, 'white')
    cv.rect(4, 30, 28, 1, 'grey3')
    for (cx, cy, rot) in ((13, 19, 0.5), (23, 17, -0.4), (18, 24, 0.1)):
        for t in range(-9, 10):
            for w in range(-3, 4):
                x = round(cx + t * math.cos(rot) - w * math.sin(rot))
                y = round(cy + t * math.sin(rot) * 0.6 + w)
                if abs(w) + abs(t) * 0.3 < 5:
                    cv.put(x, y, 'yellow0' if w > 1 else 'yellow1' if w > -2 else 'warm2')


def kacang_rebus(cv):
    _bowl(cv, ('wood3', 'wood2'))
    for x, y in ((10, 14), (16, 12), (22, 14), (13, 17), (19, 16), (25, 17)):
        cv.ellipse(x, y, 3.2, 1.8, 'wood4')
        cv.put(x, y, 'wood2')
        cv.put(x + 1, y + 1, 'wood3')


def mi_rebus(cv):
    _bowl(cv, ('yellow1', 'yellow0'))
    for k in range(3):
        for x in range(8, 29):
            if (x + k * 2) % 5 < 3:
                cv.put(x, 15 + k * 2 + (x % 3 == 0), 'yellow2')
    cv.ellipse(23, 15, 3, 2, 'whiteHi')
    cv.put(23, 15, 'yellow1')
    cv.rect(11, 14, 3, 2, 'green1')


def es_teh(cv):
    _glass(cv, ('tarp1', 'tarp0'), 10, ice=True)


def es_sirup(cv):
    _glass(cv, ('red2', 'red1'), 10, ice=True)


def es_jeruk(cv):
    _glass(cv, ('warm1', 'yellow0'), 10, ice=True)
    cv.ellipse(26, 8, 4, 4, 'warm1')
    cv.ellipse(26, 8, 2.4, 2.4, 'warm2')


def es_kopi_susu(cv):
    _glass(cv, ('wood3', 'wood2'), 10, ice=True)
    for y in range(10, 15):
        for x in range(11, 26):
            cv.put(x, y, 'cream')


def teh_hangat(cv):
    _glass(cv, ('tarp0', 'wood1'), 13)
    _steam(cv, 12, 10)


def teh_tarik(cv):
    _glass(cv, ('wood3', 'wood2'), 11, foam='cream')
    _steam(cv, 12, 8)


def kopi_panas(cv):
    _cup(cv, ('ink2', 'ink'))
    _steam(cv, 12, 10)


def kopi_joss(cv):
    _cup(cv, ('ink2', 'ink'))
    cv.ellipse(16, 13, 3, 1.4, 'ember')
    cv.put(16, 12, 'warm1')
    _steam(cv, 12, 10)


def kopi_susu(cv):
    _cup(cv, ('wood3', 'wood2'))
    cv.rect(10, 12, 15, 2, 'cream')
    _steam(cv, 12, 10)


def wedang_jahe(cv):
    _cup(cv, ('yellow0', 'wood2'), body='wood4')
    cv.ellipse(15, 13, 2.5, 1.2, 'yellow2')
    _steam(cv, 12, 10)


def wedang_uwuh(cv):
    """Hadiah khas Lucky Box: cangkir merah secang dengan daun & kayu rempah mengapung."""
    _cup(cv, ('red1', 'red0'), body='wood4')
    cv.rect(12, 12, 4, 1, 'green1')
    cv.rect(19, 13, 4, 1, 'wood1')
    cv.put(17, 12, 'yellow1')
    _steam(cv, 12, 10)


def bakmi_jawa(cv):
    """Hadiah khas Lucky Box: mangkuk bakmi kecokelatan, suwiran ayam, telur, daun bawang."""
    _bowl(cv, ('wood3', 'wood2'))
    for k in range(3):
        for x in range(8, 29):
            if (x + k * 2) % 5 < 3:
                cv.put(x, 15 + k * 2 + (x % 3 == 0), 'yellow1')
    cv.rect(20, 14, 4, 2, 'cream')
    cv.ellipse(13, 15, 2.5, 1.5, 'whiteHi')
    cv.put(13, 15, 'yellow1')
    cv.rect(17, 13, 2, 1, 'green1')
    cv.rect(24, 17, 2, 1, 'green2')
    _steam(cv, 15, 9)


def susu_jahe(cv):
    _cup(cv, ('cream', 'wood4'), body='white')
    _steam(cv, 12, 10)


def air_mineral(cv):
    cv.rect(12, 9, 12, 24, 'glass1')
    cv.rect(13, 10, 10, 22, 'glass2')
    cv.rect(15, 4, 6, 5, 'blue2')
    cv.rect(15, 4, 6, 1, 'blue3')
    cv.rect(12, 17, 12, 7, 'blue2')
    cv.rect(12, 19, 12, 2, 'whiteHi')
    for y in range(11, 31):
        cv.put(14, y, 'whiteHi')


def roti_bakar(cv):
    _plate(cv)
    for dy, c in ((0, 'wood3'), (-6, 'wood4')):
        cv.poly([(7, 22 + dy), (18, 16 + dy), (29, 21 + dy), (18, 27 + dy)], c)
        cv.poly([(7, 22 + dy), (18, 27 + dy), (18, 29 + dy), (7, 24 + dy)], 'wood2')
        cv.poly([(18, 27 + dy), (29, 21 + dy), (29, 23 + dy), (18, 29 + dy)], 'wood1')
    cv.line(9, 19, 27, 18, 'wood0')  # selai cokelat
    for x in range(10, 27, 4):
        cv.line(x, 12, x + 3, 14, 'wood2')


def _meat(color, dark):
    def f(cv, x, y, i):
        cv.rect(x - 2, y - 2, 5, 5, color)
        cv.rect(x - 2, y + 2, 5, 1, dark)
        cv.put(x - 1, y - 2, 'warm2')
    return f


def sate_ayam(cv):
    _skewers(cv, _meat('wood3', 'wood1'), sauce='wood2')


def sate_usus(cv):
    def f(cv, x, y, i):
        cv.ellipse(x, y, 3, 2, 'tarp2')
        cv.ellipse(x, y + 1, 2, 1, 'tarp1')
    _skewers(cv, f, 5)


def sate_ati_ampela(cv):
    _skewers(cv, _meat('red0', 'wood0'))


def bakso_bakar(cv):
    def f(cv, x, y, i):
        cv.ellipse(x, y, 2.8, 2.8, 'wood2')
        cv.put(x - 1, y - 1, 'wood3')
        cv.put(x + 1, y + 1, 'wood1')
    _skewers(cv, f, 4, sauce='red1')


def sosis_bakar(cv):
    def f(cv, x, y, i):
        cv.rect(x - 2, y - 3, 5, 6, 'red1')
        cv.rect(x - 2, y + 2, 5, 1, 'red0')
        cv.put(x, y - 1, 'red2')
    _skewers(cv, f, 3)


def jagung_bakar(cv):
    _plate(cv, 29)
    for t in range(-11, 12):
        for w in range(-6, 7):
            x = round(18 + t * 0.8 - w * 0.6)
            y = round(18 - t * 0.6 + w * 0.8)
            if abs(w) < 6 - (abs(t) > 9) * 2:
                cv.put(x, y, 'yellow1' if (t + w) % 2 else 'yellow0')
    cv.poly([(3, 30), (9, 23), (14, 27)], 'green1')  # kelobot
    cv.line(10, 24, 4, 31, 'green0')
    for (x, y) in ((16, 17), (21, 14), (24, 12)):
        cv.put(x, y, 'wood1')  # gosong


def pisang_bakar(cv):
    _plate(cv)
    for dy in (0, -5):
        cv.poly([(6, 22 + dy), (26, 15 + dy), (30, 17 + dy), (10, 25 + dy)], 'yellow1')
        cv.poly([(6, 22 + dy), (10, 25 + dy), (30, 17 + dy), (30, 18 + dy), (10, 26 + dy)], 'yellow0')
    cv.line(9, 16, 27, 10, 'wood0')  # cokelat
    for x in range(11, 27, 3):
        cv.put(x, 15 - (x - 11) // 3, 'white')  # keju


MENU_LUCKY = {'wedang_uwuh': wedang_uwuh, 'bakmi_jawa': bakmi_jawa}

MENU = {
    'nasi_goreng': nasi_goreng, 'mi_goreng': mi_goreng, 'bihun_goreng': bihun_goreng, 'sego_bakar': sego_bakar,
    'nasi_kucing': nasi_kucing, 'sego_sambal_sri': sego_sambal_sri, 'tempe_goreng': tempe_goreng, 'tahu_goreng': tahu_goreng,
    'pisang_goreng': pisang_goreng, 'kacang_rebus': kacang_rebus, 'mi_rebus': mi_rebus, 'es_teh': es_teh, 'es_sirup': es_sirup,
    'es_jeruk': es_jeruk, 'es_kopi_susu': es_kopi_susu, 'teh_hangat': teh_hangat, 'teh_tarik': teh_tarik,
    'kopi_panas': kopi_panas, 'kopi_joss': kopi_joss, 'kopi_susu': kopi_susu, 'wedang_jahe': wedang_jahe,
    'susu_jahe': susu_jahe, 'air_mineral': air_mineral, 'roti_bakar': roti_bakar, 'sate_ayam': sate_ayam,
    'sate_usus': sate_usus, 'sate_ati_ampela': sate_ati_ampela, 'bakso_bakar': bakso_bakar, 'sosis_bakar': sosis_bakar,
    'jagung_bakar': jagung_bakar, 'pisang_bakar': pisang_bakar,
}


def menu_icon(recipe_id: str) -> Canvas:
    cv = Canvas(S, S)
    (MENU.get(recipe_id) or MENU_LUCKY[recipe_id])(cv)
    return _outline(cv)


# ---------------- gelembung, emosi, efek ----------------

def bubble() -> Canvas:
    cv = Canvas(48, 48)
    cv.rect(4, 3, 40, 36, 'whiteHi')
    cv.rect(3, 4, 42, 34, 'whiteHi')
    cv.rect(3, 34, 42, 4, 'white')
    cv.poly([(19, 37), (30, 37), (24, 45)], 'whiteHi')
    cv.put(24, 44, 'white')
    cv.outline_outside('ink')
    return cv


def _emote(rows: list[str], pal: dict[str, str]) -> Canvas:
    cv = Canvas(22, 20)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.':
                cv.rect(1 + x * 2, 1 + y * 2, 2, 2, pal[ch])
    return _outline(cv)


EMOTES = {
    'wait': (['.........', '.........', '.........', '.........', 'oo.oo.oo.', 'oo.oo.oo.', '.........'], {'o': 'grey1'}),
    'talk': (['.........', '.........', 'oo.oo.oo.', 'oo.oo.oo.', 'oo.oo.oo.', '.........'], {'o': 'teal0'}),
    'happy': (['.rr...rr.', 'rRrr.rrrr', 'rRrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'], {'r': 'red2', 'R': 'pink2'}),
    'ok': (['..yyyyy..', '.yyyyyyy.', 'yyoyyyoyy', 'yyyyyyyyy', 'yoyyyyyoy', 'yyoooooyy', '.yyyyyyy.', '..yyyyy..'], {'y': 'yellow1', 'o': 'wood1'}),
    'alert': (['r..r..r..', 'r..r..r..', 'r..r..r..', 'r..r..r..', '.........', 'r..r..r..', '.........'], {'r': 'red1'}),
    'angry': (['r..r.r..r', '.r.r.r.r.', '..rrrrr..', 'rrr...rrr', '..rrrrr..', '.r.r.r.r.', 'r..r.r..r'], {'r': 'red1'}),
}


def emote(name: str) -> Canvas:
    rows, pal = EMOTES[name]
    return _emote(rows, pal)


def smoke() -> Canvas:
    cv = Canvas(12, 12)
    cv.ellipse(6, 6, 5, 5, 'grey3')
    cv.ellipse(5, 5, 3, 3, 'white')
    return cv


def tile_cursor() -> Canvas:
    cv = Canvas(64, 33)
    for i in range(32):
        y = round(i / 2)
        for x in (32 - i, 31 + i):
            cv.put(x, 16 - y, 'warm2')
            cv.put(x, 16 + y, 'warm2')
    return cv
