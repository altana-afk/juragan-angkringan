"""
Karakter manusia 32x56 (density 2x, tampil 16x28 di dunia). Jangkar kaki: (16, 55).

Semua bagian tubuh di bawah ini adalah pola piksel yang diketik tangan. Satu karakter
disusun dari kepala + badan + kaki (paper doll), lalu warnanya diganti per tipe pelanggan.
Arah: 'se' (depan, menghadap kanan-bawah) dan 'ne' (belakang, menghadap kanan-atas).
Arah 'sw' dan 'nw' = cermin; desain dibuat simetris-aman (handuk melingkar di leher).
"""
from __future__ import annotations

from px import Canvas

W, H = 32, 56
ANCHOR = (16, 55)

# Legenda umum. Warna kain memakai huruf "slot" yang nanti diganti per tipe.
#   o garis  s kulit  S bayangan kulit  l sorot kulit  d kulit gelap  e mata  m mulut
#   h rambut H sorot rambut  t baju T bayangan baju U bayangan dalam  a aksen A aksen gelap
#   b bawahan B bayangan bawahan c motif bawahan  f alas kaki F alas kaki gelap
#   k topi/peci K sorot topi  w putih mata/kaca
BASE_LEGEND = {
    'o': 'ink', 's': 'skin2', 'S': 'skin1', 'l': 'skin3', 'd': 'skin0', 'e': 'ink', 'm': 'skin0',
    'h': 'ink2', 'H': 'ink3', 't': 'white', 'T': 'grey3', 'U': 'grey2', 'a': 'red1', 'A': 'red0', 'y': 'cream',
    'b': 'blue1', 'B': 'blue0', 'c': 'blue2', 'f': 'wood1', 'F': 'wood0', 'k': 'ink2', 'K': 'ink3', 'w': 'whiteHi',
    'g': 'steel2', 'G': 'steel1',
}

# ---------------- kepala (16 lebar, diletakkan di x=8) ----------------
HEAD_X = 8
FACE_Y = 14  # baris pertama wajah
HAIR_Y = 8

FACE_SE = [
    '....oooooooo....',
    '..oolllsssssoo..',
    '.olllsssssssSSo.',
    '.olssssssssssSo.',
    'odssseesssessSSo',
    'odssseesssessSSo',
    'odsssssssssssSSo',
    '.osssssssdssSSo.',
    '.ossssssssssSSo.',
    '..ossssmmmsSSo..',
    '...ooSssssSoo...',
    '.....oSSSSo.....',
]

FACE_NE = [  # belakang kepala: hanya kulit tengkuk & telinga
    '....oooooooo....',
    '..oossssssssoo..',
    '.osssssssssssSo.',
    '.osssssssssssSo.',
    'odssssssssssssSo',
    'odssssssssssssSo',
    '.osssssssssssSo.',
    '.osssssssssssSo.',
    '..osssssssssSo..',
    '...osssssssSo...',
    '....ooSSSSoo....',
    '.....oSSSSo.....',
]

# Rambut / penutup kepala: baris mulai y=2 (di atas wajah). '_' = biarkan wajah.
HAIR = {
    'peci': {
        'se': [
            '................',
            '................',
            '....oooooooo....',
            '...okkkkkkKKo...',
            '..okkkkkkkkKKo..',
            '..okkkkkkkkkko..',
            '..oooooooooooo..',
            '.ohhh________ho.',
            '.ohh__________o.',
        ],
        'ne': [
            '................',
            '................',
            '....oooooooo....',
            '...okkkkkkkKo...',
            '..okkkkkkkkkKo..',
            '..okkkkkkkkkko..',
            '..oooooooooooo..',
            '.ohhhhhhhhhhhho.',
            '.ohhhhhhhhhhhho.',
            '.ohhhhhhhhhhhho.',
            '..ohhhhhhhhhho..',
        ],
    },
    'short': {
        'se': [
            '................',
            '................',
            '................',
            '....oooooooo....',
            '..oohhhhhHHhoo..',
            '.ohhhhhhhhhHHho.',
            '.ohhhhhhhhhhhho.',
            'ohhhhh_hhhhhhhho',
            'ohhh_________hho',
            'ohh___________ho',
        ],
        'ne': [
            '................',
            '................',
            '................',
            '....oooooooo....',
            '..oohhhhhhHhoo..',
            '.ohhhhhhhhhhHho.',
            '.ohhhhhhhhhhhho.',
            'ohhhhhhhhhhhhhho',
            'ohhhhhhhhhhhhhho',
            'ohhhhhhhhhhhhhho',
            '.ohhhhhhhhhhhho.',
            '..ohhhhhhhhhho..',
        ],
    },
    'long': {  # rambut sebahu
        'se': [
            '................',
            '................',
            '................',
            '....oooooooo....',
            '..oohhhhhHHhoo..',
            '.ohhhhhhhhhHHho.',
            'ohhhhhhhhhhhhhho',
            'ohhhh_hhhhhhhhho',
            'ohhh_________hho',
            'ohh___________ho',
            'ohh___________ho',
            'ohh___________ho',
            'ohho_________oho',
            'ohho_________oho',
            '.oo___________o.',
        ],
        'ne': [
            '................',
            '................',
            '................',
            '....oooooooo....',
            '..oohhhhhhHhoo..',
            '.ohhhhhhhhhhHho.',
            'ohhhhhhhhhhhhhho',
            'ohhhhhhhhhhhhhho',
            'ohhhhhhhhhhhhhho',
            'ohhhhhhhhhhhhhho',
            'ohhhhhhhhhhhhhho',
            'ohhhhhhhhhhhhhho',
            'ohhhhhhhhhhhhhho',
            '.ohhhhhhhhhhhho.',
            '..oooooooooooo..',
        ],
    },
    'jilbab': {
        'se': [
            '................',
            '................',
            '................',
            '....oooooooo....',
            '..ookkkkkKKkoo..',
            '.okkkkkkkkkKKko.',
            'okkkkkkkkkkkkKko',
            'okkkoooooooookko',
            'okko_________oko',
            'okko_________oko',
            'okko_________oko',
            'okko_________oko',
            'okkko_______okko',
            'okkkko_____okkko',
            'okkkkkooooookkko',
            '.okkkkkkkkkkkko.',
            '..okkkkkkkkkko..',
        ],
        'ne': [
            '................',
            '................',
            '................',
            '....oooooooo....',
            '..ookkkkkkKkoo..',
            '.okkkkkkkkkkKko.',
            'okkkkkkkkkkkkKko',
            'okkkkkkkkkkkkkko',
            'okkkkkkkkkkkkkko',
            'okkkkkkkkkkkkkko',
            'okkkkkkkkkkkkkko',
            'okkkkkkkkkkkkkko',
            'okkkkkkkkkkkkkko',
            'okkkkkkkkkkkkkko',
            'okkkkkkkkkkkkkko',
            '.okkkkkkkkkkkko.',
            '..okkkkkkkkkko..',
        ],
    },
    'helm': {
        'se': [
            '................',
            '....oooooooo....',
            '..ookkkkkkKKoo..',
            '.okkkkkkkkkKKKo.',
            '.okkkkkkkkkkKKo.',
            'okkkkkkkkkkkkKko',
            'okkkkkkkkkkkkkko',
            'oaaaaaaaaaaaaaao',
            'oAoooooooooooAAo',
            'oo___________ooo',
        ],
        'ne': [
            '................',
            '....oooooooo....',
            '..ookkkkkkkKoo..',
            '.okkkkkkkkkkKKo.',
            '.okkkkkkkkkkkKo.',
            'okkkkkkkkkkkkkko',
            'okkkkkkkkkkkkkko',
            'oaaaaaaaaaaaaaao',
            'oAAAAAAAAAAAAAAo',
            'okkkkkkkkkkkkkko',
            '.ooooooooooooo..',
        ],
    },
    'cap': {
        'se': [
            '................',
            '................',
            '....oooooooo....',
            '..ookkkkkkKKoo..',
            '.okkkkkkkkkKKko.',
            '.okkkkkkkkkkkkoooo',
            '.ooooooooooaaaaaao',
            '.ohhh________oooo.',
            '.ohh__________o.',
        ],
        'ne': [
            '................',
            '................',
            '....oooooooo....',
            '..ookkkkkkkKoo..',
            '.okkkkkkkkkkKko.',
            '.okkkkkkkkkkkko.',
            '.oooooooooooooo.',
            '.ohhhhhhhhhhhho.',
            '.ohhhhhhhhhhhho.',
            '.ohhhhhhhhhhhho.',
            '..ohhhhhhhhhho..',
        ],
    },
    'grey': {  # rambut beruban tipis (bapak tua)
        'se': [
            '................',
            '................',
            '................',
            '................',
            '...oooooooooo...',
            '..oGGGgggGGGGo..',
            '.oGGg_____ggGGo.',
            '.oGG_________Go.',
            'oGG___________o.',
        ],
        'ne': [
            '................',
            '................',
            '................',
            '................',
            '...oooooooooo...',
            '..oGGGGGGGgGGo..',
            '.oGGGGGGGGGGgGo.',
            '.oGGGGGGGGGGGGo.',
            'oGGGGGGGGGGGGGGo',
            'oGGGGGGGGGGGGGGo',
            '.oGGGGGGGGGGGGo.',
        ],
    },
}

# ---------------- badan (32 lebar, mulai y=19) ----------------
BODY_Y = 25
# Kolom: lengan kiri 7, badan 9..22, lengan kanan 24.
TORSO = {
    'kaos': {
        'se': [
            '...........oSSSSo...............',
            '.........oottttttoo.............',
            '......ooottttttttttTTooo........',
            '.....otttttttttttttttTTTo.......',
            '.....otttttttttttttttTTTo.......',
            '.....ottottttttttttttToTo.......',
            '.....olloTttttttttttTToSo.......',
            '.....olsotttttttttttTToSo.......',
            '.....olsotttttttttttTToSo.......',
            '.....olsottttttttttTTToSo.......',
            '.....olsoTtttttttttTTUoSo.......',
            '.....olsoUTTTTTTTTTTUUoSo.......',
            '.....ossobbbbbbbbbbbbBoSo.......',
            '......oo.obbbbbbbbbbBBo.o.......',
        ],
        'ne': [
            '...........oSSSSo...............',
            '.........oottttttoo.............',
            '......ooottttttttttTTooo........',
            '.....otttttttttttttttTTTo.......',
            '.....otttttttttttttttTTTo.......',
            '.....ottottttttttttttToTo.......',
            '.....olsotttttttttttTToSo.......',
            '.....olsotttttttttttTToSo.......',
            '.....olsotttttttttttTToSo.......',
            '.....olsottttttttttTTToSo.......',
            '.....olsoTttttttttTTTUoSo.......',
            '.....olsoUTTTTTTTTTTUUoSo.......',
            '.....ossobbbbbbbbbbbbBoSo.......',
            '......oo.obbbbbbbbbbBBo.o.......',
        ],
    },
}
# Handuk melingkar di leher penjual (ditempel di atas kaos).
TOWEL_SE = [
    '..........oaaaaaao..............',
    '.........oayaaaayao.............',
    '..........oAaaaaAoo.............',
    '...........oo..oaao.............',
    '...............oayo.............',
    '...............oaao.............',
    '................oo..............',
]
TOWEL_NE = [
    '..........oaaaaaao..............',
    '.........oaaaaaaaao.............',
    '..........oAAAAAAo..............',
]

# Rambut belakang lebih panjang (menutup tengkuk sampai di atas leher).
_BACK = [
    'ohhhhhhhhhhhhhho',
    'ohhhhhhhhhhhhhho',
    '.ohhhhhhhhhhhho.',
    '..ohhhhhhhhhho..',
    '...oohhhhhhoo...',
]
for _st in ('short', 'peci', 'cap'):
    HAIR[_st]['ne'] = HAIR[_st]['ne'][:10] + _BACK
HAIR['grey']['ne'] = HAIR['grey']['ne'][:-1] + [r.replace('h', 'G') for r in _BACK]

# ---------------- kaki (32 lebar, mulai y=39) ----------------
LEGS_Y = 39
_SARUNG_TOP = [
    '.........obbbbbbbbbbbbBo........',
    '.........obbcbbbcbbbbBBo........',
    '.........obbbbbbbbbbbBBo........',
    '.........occcccccccccBBo........',
    '.........obbcbbbcbbbbBBo........',
    '.........obbcbbbcbbbbBBo........',
    '.........obbbbbbbbbbbBBo........',
    '.........obbcbbbcbbbbBBo........',
    '.........occcccccccccBBo........',
]
LEGS = {'sarung': {
    'stand': _SARUNG_TOP + [
        '.........obbcbbbcbbbbBBo........',
        '.........obbcbbbcbbbcBBo........',
        '..........obbbbbbbbbBBo.........',
        '..........ooooooooooooo.........',
        '...........osSo...oSSo..........',
        '...........osSo...oSSo..........',
        '..........offFo..offFo..........',
        '..........ooooo..ooooo..........',
    ],
    'walk1': _SARUNG_TOP + [
        '........obbbcbbbcbbbbBBo........',
        '........obbbcbbbcbbbcBBo........',
        '........obbbbbbbbbbbBBo.........',
        '........oooooooooooooo..........',
        '........osSo......oSSo..........',
        '.......osSo.......oSSo..........',
        '......offFo.......oFFo..........',
        '......ooooo.......oooo..........',
    ],
    'pass': _SARUNG_TOP + [
        '.........obbcbbbcbbbbBBo........',
        '..........obbcbbbcbbBBo.........',
        '..........obbbbbbbbbBo..........',
        '...........oooooooooo...........',
        '.............osSSo..............',
        '.............osSSo..............',
        '............offFFo..............',
        '............oooooo..............',
    ],
    'walk2': _SARUNG_TOP + [
        '.........obbcbbbcbbbbBBBo.......',
        '.........obbcbbbcbbbcBBBo.......',
        '..........obbbbbbbbbbBBBo.......',
        '...........ooooooooooooooo......',
        '...........oSSo.......osSo......',
        '...........oSSo........osSo.....',
        '..........oFFo.........offFo....',
        '..........oooo.........ooooo....',
    ],
    'sit': [
        '.........obbbbbbbbbbbbBo........',
        '.........obbcbbbcbbbbBBo........',
        '.........obbbbbbbbbbbBBo........',
        '.........occcccccccccBBBo.......',
        '........obbbcbbbcbbbbBBBBo......',
        '.......obbbbbbbbbbbbbbbBBBo.....',
        '.......ocbbbcbbbcbbbbbcBBBo.....',
        '.......ooooooooooooooooooo......',
        '.............osSo..oSSo.........',
        '.............osSo..oSSo.........',
        '............offFo.offFo.........',
        '............ooooo.ooooo.........',
    ],
}}
_PANTS_TOP = [
    '.........obbbbbbbbbbbbBo........',
    '.........oBBBBBBBBBBBBBo........',
    '.........obbbbbbbbbbbBBo........',
    '.........obbbbbbobbbbBBo........',
    '.........obbbbbbobbbbBBo........',
    '.........obbbbbo.obbbBBo........',
]
LEGS['celana'] = {
    'stand': _PANTS_TOP + [
        '.........obbbbbo.obbbBBo........',
        '.........obbbbbo.obbbBBo........',
        '.........obbbbbo.obbbBBo........',
        '.........obbbbbo.obbbBBo........',
        '.........obbbbbo.obbbBBo........',
        '.........obbbbbo.obbbBBo........',
        '.........obbbbBo.obbBBBo........',
        '.........oBBBBBo.oBBBBBo........',
        '.........ooooooo.ooooooo........',
        '..........offFFo.offFFo.........',
        '..........oooooo.oooooo.........',
    ],
    'walk1': _PANTS_TOP + [
        '........obbbbbo...obbbBBo.......',
        '........obbbbbo...obbbBBo.......',
        '.......obbbbbo....obbbBBo.......',
        '.......obbbbbo.....obbBBo.......',
        '......obbbbbo......obbBBo.......',
        '......obbbbBo......obBBBo.......',
        '......oBBBBBo......oBBBBo.......',
        '.....oooooooo......oooooo.......',
        '.....offFFFo.......oFFFo........',
        '.....oooooo........ooooo........',
        '................................',
    ],
    'pass': _PANTS_TOP + [
        '..........obbbbo.obbbBo.........',
        '..........obbbbo.obbbBo.........',
        '...........obbbbobbbBo..........',
        '...........obbbbobbbBo..........',
        '...........obbbbobbBBo..........',
        '...........obbbBobBBBo..........',
        '...........oBBBBoBBBBo..........',
        '...........oooooooooooo.........',
        '...........offFFoffFFo..........',
        '...........ooooooooooo..........',
        '................................',
    ],
    'walk2': _PANTS_TOP + [
        '.........obbbbbo...obbbBBo......',
        '.........obbbbbo....obbbBBo.....',
        '.........obbbbbo....obbbBBo.....',
        '.........obbbbbo.....obbbBBo....',
        '.........obbbbbo......obbbBBo...',
        '.........obbbbBo......obbBBBo...',
        '.........oBBBBBo......oBBBBBo...',
        '.........oooooo.......ooooooo...',
        '..........oFFFo.......offFFFo...',
        '..........ooooo.......ooooooo...',
        '................................',
    ],
    'sit': [
        '.........obbbbbbbbbbbbBo........',
        '.........oBBBBBBBBBBBBBo........',
        '.........obbbbbbbbbbbBBBo.......',
        '........obbbbbbbobbbbBBBBo......',
        '.......obbbbbbbbobbbbbbBBBo.....',
        '.......obbbbbbbbobbbbbbBBBo.....',
        '.......ooooooooooooooooooo......',
        '.............obBo..obBo.........',
        '.............obBo..obBo.........',
        '.............oBBo..oBBo.........',
        '............offFo.offFo.........',
        '............ooooo.ooooo.........',
    ],
}

# ---------------- tempelan badan (baris sama dengan TORSO) ----------------
OVERLAY = {
    'kemeja': {  # kerah + kancing
        'se': [
            '................................',
            '..........oyyo.oyyo.............',
            '...........oyyoyyo..............',
            '.............oTo................',
            '..............o.................',
            '..............T.................',
            '..............o..TTT............',
            '..............T..TTT............',
            '..............o.................',
            '..............T.................',
        ],
        'ne': [
            '................................',
            '..........oyyyyyyo..............',
            '...........oooooo...............',
        ],
    },
    'jaket': {  # lengan panjang, ritsleting, garis aksen
        'se': [
            '................................',
            '..........oTTo.oTTo.............',
            '...........oTToTTo..............',
            '..............U.................',
            '..............U.................',
            '.....ota......U.......aTo.......',
            '.....otto.....U......aTTo.......',
            '.....otTo.....U.......TTo.......',
            '.....otTo.....U.......TUo.......',
            '.....otTo.....U.......TUo.......',
            '.....oTUo.....U.......UUo.......',
            '.....oaao.....U.......aAo.......',
            '.....ossoaaaaaaaaaaaaaaoSo......',
        ],
        'ne': [
            '................................',
            '..........oTTTTTTo..............',
            '...........oooooo...............',
            '................................',
            '................................',
            '.....ota..............aTo.......',
            '.....otto............aTTo.......',
            '.....otTo.....aaaa....TTo.......',
            '.....otTo.....aAAa....TUo.......',
            '.....otTo.....aaaa....TUo.......',
            '.....oTUo.............UUo.......',
            '.....oaao.............aAo.......',
            '.....ossoaaaaaaaaaaaaaaoSo......',
        ],
    },
    'ransel': {  # tali ransel di depan, tas di belakang
        'se': [
            '................................',
            '................................',
            '.........oAo......oAo...........',
            '.........oAo......oAo...........',
            '..........Ao......oA............',
            '..........Ao......oA............',
            '..........Ao......oA............',
            '..........AA......AA............',
        ],
        'ne': [
            '................................',
            '................................',
            '.........oAo......oAo...........',
            '........ooooooooooooo...........',
            '........oaaaaaaaaaaaAo..........',
            '........oaAAAAAAAAAaAo..........',
            '........oaaaaaaaaaaaAo..........',
            '........oaaaaayaaaaaAo..........',
            '........oaaaaaaaaaaaAo..........',
            '........oaaaaaaaaaaaAo..........',
            '........oAAAAAAAAAAAAo..........',
            '.........ooooooooooo............',
        ],
    },
    'seragam': {  # seragam polisi / nakes: kerah, saku, lencana
        'se': [
            '................................',
            '..........oyyo.oyyo.............',
            '...........oyyoyyo..............',
            '.............oTo................',
            '..............o.................',
            '..........oTTo...oTTo...........',
            '..........oaTo...oTTo...........',
            '..............o.................',
            '..............T.................',
            '..............o.................',
        ],
        'ne': [
            '................................',
            '..........oyyyyyyo..............',
            '...........oooooo...............',
        ],
    },
    'kaos': {'se': [], 'ne': []},
}
OVERLAY['batik'] = {  # kemeja batik: kerah + motif titik aksen
    'se': OVERLAY['kemeja']['se'][:3] + [
        '.............oTo................',
        '.......a...a..o..a...a..........',
        '..............T.................',
        '.........a...a.o..a...a.........',
        '..............T.................',
        '.......a...a..o..a...a..........',
        '..............T.................',
    ],
    'ne': OVERLAY['kemeja']['ne'] + [
        '................................',
        '.......a...a...a...a............',
        '................................',
        '.........a...a...a...a..........',
        '................................',
        '.......a...a...a...a............',
    ],
}

def _head(cv: Canvas, style: str, facing: str, legend: dict, dy: int = 0) -> None:
    face = FACE_SE if facing == 'se' else FACE_NE
    cv.grid(HEAD_X, FACE_Y + dy, face, legend, width=16)
    cv.grid(HEAD_X, HAIR_Y + dy, HAIR[style][facing], legend)


POSES = ('stand', 'walk1', 'pass', 'walk2', 'sit')


def person(look: dict, facing: str, pose: str, bob: int = 0) -> Canvas:
    """Susun satu frame. look = dict hasil `make_look`."""
    legend = look['legend']
    cv = Canvas(W, H)
    shift = 5 if pose == 'sit' else 0
    cv.grid(0, LEGS_Y + shift, LEGS[look['legs']][pose], legend, width=32)
    cv.grid(0, BODY_Y + shift + bob, TORSO['kaos'][facing], legend, width=32)
    cv.grid(0, BODY_Y + shift + bob, OVERLAY[look['torso']][facing], legend, width=32)
    if look.get('towel'):
        cv.grid(0, BODY_Y + shift + bob, TOWEL_SE if facing == 'se' else TOWEL_NE, legend, width=32)
    _head(cv, look['hair'], facing, legend, dy=shift + bob)
    return cv


# ---------------- warna per tampilan ----------------
SKIN = {
    'sawo': {'l': 'skin3', 's': 'skin2', 'S': 'skin1', 'd': 'skin0', 'm': 'skin0'},
    'gelap': {'l': 'skin2', 's': 'skin1', 'S': 'skin0', 'd': 'wood0', 'm': 'wood0'},
    'terang': {'l': 'warm3', 's': 'skin3', 'S': 'skin2', 'd': 'skin1', 'm': 'skin1'},
}
CLOTH = {  # ramp (terang, sedang, gelap)
    'putih': ('white', 'grey3', 'grey2'),
    'biru': ('blue2', 'blue1', 'blue0'),
    'biru_muda': ('blue3', 'blue2', 'blue1'),
    'hijau': ('green2', 'green1', 'green0'),
    'krem': ('cream', 'wall1', 'wall0'),
    'abu': ('grey3', 'grey2', 'grey1'),
    'gelap': ('ink3', 'ink2', 'ink'),
    'jingga': ('tarp2', 'tarp1', 'tarp0'),
    'ungu': ('purple2', 'purple1', 'purple0'),
    'merah_muda': ('pink2', 'pink1', 'pink0'),
    'coklat': ('wood3', 'wood2', 'wood1'),
    'emas': ('yellow1', 'yellow0', 'wood1'),
    'marun': ('red1', 'red0', 'wood0'),
    'teal': ('teal2', 'teal1', 'teal0'),
    'zaitun': ('olive1', 'olive0', 'ink2'),
    'denim': ('blue2', 'blue1', 'blue0'),
    'hitam': ('grey1', 'ink3', 'ink2'),
}
HAIRC = {'hitam': ('ink2', 'ink3'), 'coklat': ('wood1', 'wood2'), 'uban': ('grey2', 'grey3')}


def make_look(*, hair: str, torso: str, legs: str, top: str, bottom: str, skin: str = 'sawo', hairc: str = 'hitam',
              hat: str = 'hitam', accent: str = 'marun', towel: bool = False) -> dict:
    t = CLOTH[top]
    b = CLOTH[bottom]
    hat_c = CLOTH[hat] if hat in CLOTH else (HAIRC[hat][0], HAIRC[hat][1], HAIRC[hat][0])
    a = CLOTH[accent]
    legend = dict(BASE_LEGEND)
    legend.update(SKIN[skin])
    legend.update({'t': t[0], 'T': t[1], 'U': t[2], 'b': b[1], 'B': b[2], 'c': b[0]})
    legend.update({'h': HAIRC[hairc][0], 'H': HAIRC[hairc][1], 'G': 'grey1', 'g': 'grey2'})
    legend.update({'k': hat_c[1], 'K': hat_c[0], 'a': a[1], 'A': a[2], 'y': 'cream' if top != 'krem' else 'whiteHi'})
    if torso in ('kemeja', 'seragam', 'batik'):
        legend['y'] = t[0] if top not in ('putih', 'krem') else 'whiteHi'
    return {'hair': hair, 'torso': torso, 'legs': legs, 'legend': legend, 'towel': towel}
