"""Tampilan semua karakter manusia: penjual, 7 tipe pelanggan (per palet di customers.json), tokoh cerita, tokoh tantangan."""
from people import make_look

PLAYER = make_look(hair='peci', torso='kaos', legs='sarung', top='putih', bottom='biru', towel=True, accent='marun')

# Urutan & jumlah varian WAJIB sama dengan `palettes` di src/data/customers.json (paletteIndex dipakai simulasi).
CUSTOMERS = {
    'mahasiswa': [
        make_look(hair='short', torso='ransel', legs='celana', top='biru', bottom='hitam', accent='gelap'),
        make_look(hair='long', torso='ransel', legs='celana', top='hijau', bottom='abu', accent='gelap', skin='terang'),
        make_look(hair='short', torso='ransel', legs='celana', top='abu', bottom='denim', accent='marun', skin='gelap'),
    ],
    'pekerja': [
        make_look(hair='short', torso='kemeja', legs='celana', top='putih', bottom='hitam', accent='biru'),
        make_look(hair='short', torso='kemeja', legs='celana', top='biru_muda', bottom='hitam', accent='gelap', skin='terang'),
        make_look(hair='jilbab', torso='kemeja', legs='celana', top='krem', bottom='hitam', hat='coklat', accent='coklat'),
    ],
    'ojol': [
        make_look(hair='helm', torso='jaket', legs='celana', top='hijau', bottom='hitam', hat='hijau', accent='zaitun'),
        make_look(hair='helm', torso='jaket', legs='celana', top='hijau', bottom='abu', hat='hijau', accent='putih', skin='gelap'),
    ],
    'keluarga': [
        make_look(hair='jilbab', torso='kaos', legs='celana', top='merah_muda', bottom='ungu', hat='merah_muda', accent='krem'),
        make_look(hair='short', torso='kemeja', legs='celana', top='emas', bottom='hitam', accent='coklat', skin='gelap'),
        make_look(hair='jilbab', torso='kaos', legs='celana', top='biru', bottom='gelap', hat='biru_muda', accent='krem', skin='terang'),
    ],
    'tetap': [
        make_look(hair='grey', torso='kemeja', legs='celana', top='coklat', bottom='denim', accent='emas'),
        make_look(hair='peci', torso='kaos', legs='sarung', top='coklat', bottom='coklat', hat='hitam', accent='emas', skin='gelap'),
    ],
    'penasaran': [
        make_look(hair='cap', torso='kaos', legs='celana', top='jingga', bottom='denim', hat='putih', accent='jingga'),
        make_look(hair='cap', torso='kaos', legs='celana', top='ungu', bottom='hitam', hat='gelap', accent='putih', skin='terang'),
    ],
    'royal': [
        make_look(hair='short', torso='batik', legs='celana', top='emas', bottom='hitam', accent='coklat'),
        make_look(hair='grey', torso='batik', legs='celana', top='marun', bottom='hitam', accent='emas', skin='terang'),
    ],
}

NAMED = {
    'gito': make_look(hair='cap', torso='jaket', legs='celana', top='hijau', bottom='hitam', hat='emas', accent='emas', skin='gelap'),
    'surti': make_look(hair='jilbab', torso='kaos', legs='sarung', top='merah_muda', bottom='ungu', hat='emas', accent='emas'),
    'bayu': make_look(hair='short', torso='jaket', legs='celana', top='gelap', bottom='denim', accent='coklat', skin='terang'),
    'hendra': make_look(hair='short', torso='kemeja', legs='celana', top='putih', bottom='hitam', accent='biru'),
    'ratna': make_look(hair='long', torso='seragam', legs='celana', top='putih', bottom='teal', accent='teal', skin='terang'),
    'bram': make_look(hair='short', torso='seragam', legs='celana', top='coklat', bottom='coklat', accent='emas', skin='gelap'),
}

CHALLENGE = {
    'odgj': [make_look(hair='long', torso='kaos', legs='celana', top='coklat', bottom='zaitun', hairc='uban', accent='coklat', skin='gelap')],
    'ormas': [
        make_look(hair='short', torso='jaket', legs='celana', top='gelap', bottom='zaitun', accent='marun'),
        make_look(hair='short', torso='kaos', legs='celana', top='zaitun', bottom='gelap', accent='gelap', skin='gelap'),
    ],
    'nakes': [make_look(hair='cap', torso='seragam', legs='celana', top='putih', bottom='putih', hat='putih', accent='marun', skin='terang')],
    'polisi': [make_look(hair='cap', torso='seragam', legs='celana', top='coklat', bottom='coklat', hat='coklat', accent='emas')],
}
