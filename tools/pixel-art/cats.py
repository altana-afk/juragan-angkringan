"""Kucing 24x18 (density 2x, tampil 12x9). Jangkar kaki (12, 16). Pola diketik tangan."""
from px import Canvas

W, H = 24, 18
ANCHOR = (12, 16)

LOOKS = {
    'belang': {'o': 'ink', 'k': 'tarp1', 'K': 'tarp2', 'L': 'tarp3', 'w': 'whiteHi', 'W': 'grey3', 'e': 'green2', 'p': 'ink', 'n': 'pink2', 'z': 'ink2'},
    'liar': {'o': 'ink', 'k': 'grey1', 'K': 'grey2', 'L': 'grey3', 'w': 'stone3', 'W': 'stone2', 'e': 'yellow1', 'p': 'ink', 'n': 'pink1', 'z': 'ink2'},
}

SIT = [  # duduk menghadap kanan-bawah, ekor melingkar ke kanan
    '........................',
    '.......o....o...........',
    '......oLo..oLo..........',
    '......oKKooKKo..........',
    '.....oKKKKKKKKo.........',
    '.....oKepKKepKo.........',
    '.....oKKKnnKKKo.........',
    '......oKwwwwKo..........',
    '.....oKKwwwwKKo.........',
    '....oLKKwwwwKKko........',
    '....oLKKKwwKKKko........',
    '...oLKKKKKKKKKKko..ooo..',
    '...oLKKkKKKKKkKkko.okKo.',
    '...oKKKkKKKKKkKkkooKko..',
    '...oKKKKKKKKKKKkkkkko...',
    '...owwokwwokkkkkkkoo....',
    '...ooo.ooo.ooooooo......',
    '........................',
]
SIT_TAIL = [  # frame 2: ujung ekor terangkat
    '........................',
    '.......o....o...........',
    '......oLo..oLo..........',
    '......oKKooKKo..........',
    '.....oKKKKKKKKo.........',
    '.....oKepKKepKo.........',
    '.....oKKKnnKKKo.........',
    '......oKwwwwKo......o...',
    '.....oKKwwwwKKo....oKo..',
    '....oLKKwwwwKKko...oKo..',
    '....oLKKKwwKKKko...oko..',
    '...oLKKKKKKKKKKko..oko..',
    '...oLKKkKKKKKkKkko.oko..',
    '...oKKKkKKKKKkKkkoooko..',
    '...oKKKKKKKKKKKkkkkkko..',
    '...owwokwwokkkkkkkoo....',
    '...ooo.ooo.ooooooo......',
    '........................',
]
BLINK = [r.replace('Kep', 'Kzz').replace('epK', 'zzK') for r in SIT]

# Jalan, tampak samping menghadap kanan (dicerminkan untuk kiri). 4 frame.
_WALK_BODY = [
    '........................',
    '........................',
    '........................',
    '..................o..o..',
    '.................oLooLo.',
    '..oo.............oKKKKo.',
    '.oKo............oKKKepo.',
    '.oko............oKKKKKnoo',
    '..oko..oooooooooKKKKKKo.',
    '...okooLLLLLLLLKKKwwwo..',
    '....okKKKKKKKKKKKKwwo...',
    '.....oKKkKKKkKKKKKKo....',
    '.....okkkkkkkkkkkkKo....',
]
WALK_LEGS = [
    ['.....oKo.oKo..oKo.oKo...', '.....oWo..oWo.oWo..oWo..', '.....oo...oo..oo...oo...', '........................', '........................'],
    ['......oKooKo...oKooKo...', '......oWooWo...oWooWo...', '......oo.oo....oo.oo....', '........................', '........................'],
    ['.....oKo..oKo.oKo..oKo..', '....oWo....oWoWo....oWo.', '....oo......oooo.....oo.', '........................', '........................'],
    ['......oKooKo...oKooKo...', '......oWooWo...oWooWo...', '......oo.oo....oo.oo....', '........................', '........................'],
]

SLEEP = [  # meringkuk tidur
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........oooooooo........',
    '......ooLLLKKKKKoo......',
    '.....oLKKKKKKkKKKko.....',
    '....oLKKKKkKKKKKkKko....',
    '...o.oKKoKKKKKKKKKkko...',
    '..oLoKzzKKKKkKKKKKkko...',
    '..oKKKKKnKKKKKKKkKkkko..',
    '..okwwwwKKKKKKKkkkkkko..',
    '...oowwwoooooooooooo....',
    '.....ooo................',
    '........................',
]
SLEEP_B = SLEEP[:8] + [
    '......ooLLLKKKKKoo......',
    '.....oLKKKKKKkKKKko.....',
    '....oLKKKKkKKKKKkKko....',
    '...o.oKKoKKKKKKKKKkko...',
    '..oLoKzzKKKKkKKKKKkko...',
    '..oKKKKKnKKKKKKKkKkkko..',
    '..okwwwwKKKKKKKkkkkkko..',
    '...oowwwoooooooooooo....',
    '.....ooo................',
    '........................',
]
SLEEP_B[7] = '........................'
SLEEP_B[8] = '........oooooooo........'

GROOM = [  # menjilat kaki depan
    '........................',
    '........................',
    '.......o....o...........',
    '......oLo..oLo..........',
    '......oKKooKKo..........',
    '.....oKKKKKKKKo.........',
    '.....oKzzKKzzKo.........',
    '.....oKKKnnKKKo.........',
    '....owwwoKwwKo..........',
    '....owWwoKwwKKo.........',
    '.....ooKKKwwKKko........',
    '...oLKKKKKKKKKKko..ooo..',
    '...oLKKkKKKKKkKkko.okKo.',
    '...oKKKkKKKKKkKkkooKko..',
    '...oKKKKKKKKKKKkkkkko...',
    '...owwokkkkkkkkkkkoo....',
    '...ooo.ooooooooooo......',
    '........................',
]


# Mendesis (punggung melengkung, ekor tegak berbulu, mulut terbuka) — menghadap kanan.
HISS = [
    '........................',
    '...o....................',
    '..oKo....ooooo..........',
    '..oKKo..oKKKKKo.........',
    '..oKKoooKKKKKKKo..o..o..',
    '..oKKKKKKKKKKKKKooLooLo.',
    '...oKKKKkKKKKKKKKoKKKKo.',
    '...oKKkKKKKKkKKKoKeKKepo',
    '....oKKKKKKKKKKoKKKKKKKo',
    '.....oKKKKKKKKoowoonnwwo',
    '.....oKkoooooKKo.ooonoo.',
    '.....oKKo...oKKo...ooo..',
    '.....oKko...oKko........',
    '.....oKKo...oKKo........',
    '.....oKko...oKko........',
    '.....owwo...owwo........',
    '.....oooo...oooo........',
    '........................',
]
HISS_B = [r for r in HISS]
HISS_B[1] = '..o.o...................'
HISS_B[2] = '..oKKo...ooooo..........'

# Meregang: badan depan turun, bokong naik — menghadap kanan.
STRETCH = [
    '........................',
    '........................',
    '........................',
    '...o....................',
    '...oKo..................',
    '...oKKoooo..............',
    '...oKKKKKKoo............',
    '....oKKKKKKKoo..........',
    '....oKKkKKKKKKoo....o..o',
    '.....oKKKKkKKKKKoo.oLooL',
    '.....oKKKKKKKKKKKKoKKKKo',
    '.....oKkoooooKKKKoKeKKep',
    '.....oKKo....owwwwwKKnno',
    '.....oKko...owwwwwoooooo',
    '.....oKKo..oooooo.......',
    '.....owwo...............',
    '.....oooo...............',
    '........................',
]


def frame(rows, look):
    cv = Canvas(W, H)
    cv.grid(0, 0, rows, LOOKS[look])
    return cv


def walk(look, i):
    cv = Canvas(W, H)
    cv.grid(0, 0, _WALK_BODY + WALK_LEGS[i], LOOKS[look])
    return cv


def frames(look):
    out = [('sit_0', frame(SIT, look)), ('sit_1', frame(SIT_TAIL, look)), ('blink', frame(BLINK, look))]
    out += [(f'walk_{i}', walk(look, i)) for i in range(4)]
    out += [('sleep_0', frame(SLEEP, look)), ('sleep_1', frame(SLEEP_B, look)), ('groom_0', frame(GROOM, look))]
    out += [('hiss_0', frame(HISS, look)), ('hiss_1', frame(HISS_B, look)), ('stretch_0', frame(STRETCH, look))]
    return out
