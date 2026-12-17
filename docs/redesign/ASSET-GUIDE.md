# Panduan Aset Pixel Art

Dibuat otomatis oleh `npm run assets:pack`. Jangan disunting tangan; ubah metadata di `src/assets/art/<grup>/<nama>.json`.

- **Density:** 2 (1 ubin = 64×32 piksel seni; tampil 32×16 di dunia game, skala ½).
- **Palet:** `src/assets/palette/cozy-night.gpl` (buka di Aseprite: Palette → Load). Warna di luar palet ditolak test.
- **Jangkar (pivot):** piksel seni dari kiri-atas frame; untuk karakter = titik kaki, untuk objek = sudut alas (ubin x, y).
- **Alur:** sunting PNG induk di Aseprite → simpan → `npm run assets:pack` → `npm test`.
- **Arah karakter:** se (depan) & ne (belakang) digambar; sw & nw = cermin.

| Aset | Grup | Kanvas frame | Frame | Jangkar | Animasi | Kunci sprite | Palet | Penggunaan | Berkas |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| campus | buildings | 516×409 | 3 | per sprite | 0 | 3 | cozy-night | Gedung kampus, RSJ, Mabes. | `src/assets/art/buildings/campus.png` |
| houses | buildings | 256×193 | 5 | per sprite | 0 | 5 | cozy-night | Rumah warga (menghadap x / y). | `src/assets/art/buildings/houses.png` |
| rides | buildings | 192×254 | 3 | per sprite | 0 | 3 | cozy-night | Bianglala, komidi putar, lampu hias pasar malam. | `src/assets/art/buildings/rides.png` |
| shops | buildings | 272×245 | 5 | per sprite | 0 | 5 | cozy-night | Ruko & pos ronda. | `src/assets/art/buildings/shops.png` |
| stadium | buildings | 496×408 | 1 | per sprite | 0 | 1 | cozy-night | Tribun stadion (Dekat Stadion Bola). | `src/assets/art/buildings/stadium.png` |
| stalls | buildings | 133×123 | 4 | per sprite | 0 | 4 | cozy-night | Lapak pasar 4 warna terpal. | `src/assets/art/buildings/stalls.png` |
| station | buildings | 527×356 | 2 | per sprite | 0 | 2 | cozy-night | Stasiun & rel kereta. | `src/assets/art/buildings/station.png` |
| cats | characters | 24×18 | 26 | 12, 16 | 14 | 6 | cozy-night | Si Belang (peliharaan) & kucing liar. Jalan = tampak samping menghadap kanan; kiri = cermin. | `src/assets/art/characters/cats.png` |
| challenge | characters | 32×56 | 60 | 16, 55 | 30 | 15 | cozy-night | Tamu tantangan kampung: ODGJ, ormas, nakes, polisi. | `src/assets/art/characters/challenge.png` |
| customers | characters | 32×56 | 204 | 16, 55 | 102 | 68 | cozy-night | Pelanggan acak. Baris = <tipe>_<indeks palet> (urutan sama dengan src/data/customers.json). | `src/assets/art/characters/customers.png` |
| named | characters | 32×56 | 72 | 16, 55 | 36 | 24 | cozy-night | Pelanggan bernama (Kabar Kampung) dan kenalan tantangan. | `src/assets/art/characters/named.png` |
| player | characters | 32×56 | 50 | 16, 55 | 20 | 2 | cozy-night | Penjual (player). Arah sw/nw = cermin se/ne. | `src/assets/art/characters/player.png` |
| icons | fx | 64×48 | 40 | per sprite | 0 | 40 | cozy-night | Ikon menu di gelembung pesanan (item_*), ikon emosi (emote_*), gelembung bicara, asap, kursor ubin. | `src/assets/art/fx/icons.png` |
| icons_lucky | fx | 36×36 | 2 | per sprite | 0 | 2 | cozy-night | Ikon gelembung pesanan untuk resep hadiah khas Lucky Box. | `src/assets/art/fx/icons_lucky.png` |
| production_farm | mpworld | 236×131 | 8 | per sprite | 0 | 8 | cozy-night | Bangunan produksi Multiplayer (farm) + rangka konstruksi per ukuran plot. | `src/assets/art/mpworld/production_farm.png` |
| production_industry | mpworld | 180×150 | 14 | per sprite | 0 | 14 | cozy-night | Bangunan produksi Multiplayer (industry) + rangka konstruksi per ukuran plot. | `src/assets/art/mpworld/production_industry.png` |
| production_livestock | mpworld | 176×137 | 4 | per sprite | 0 | 4 | cozy-night | Bangunan produksi Multiplayer (livestock) + rangka konstruksi per ukuran plot. | `src/assets/art/mpworld/production_livestock.png` |
| production_logistics | mpworld | 113×100 | 4 | per sprite | 0 | 4 | cozy-night | Bangunan produksi Multiplayer (logistics) + rangka konstruksi per ukuran plot. | `src/assets/art/mpworld/production_logistics.png` |
| ad_placeholders | props | 144×48 | 36 | per sprite | 0 | 36 | cozy-night | Placeholder dekoratif area iklan billboard (iklan fiktif kampung + DISEWAKAN). Digambar datar; game menggesernya. | `src/assets/art/props/ad_placeholders.png` |
| bench | props | 81×68 | 8 | per sprite | 0 | 8 | cozy-night | Bangku panjang (x / y), kayu & premium berbantal. Dudukan setinggi 7,8 px dunia. Premium: sandaran di sisi jauh (bawaan) atau sisi dekat kamera (_s / _e + _front di depan pelanggan). | `src/assets/art/props/bench.png` |
| billboards | props | 166×206 | 16 | per sprite | 0 | 16 | cozy-night | Billboard iklan: kecil, besar, lebar, digital, iklan dinding (tembok/tempel), dua arah. Metadata adSurface = area iklan. | `src/assets/art/props/billboards.png` |
| canopy | props | 176×126 | 2 | per sprite | 0 | 2 | cozy-night | Tenda terpal & tenda lampu warna-warni (lampu_dekorasi). | `src/assets/art/props/canopy.png` |
| canopy_lucky | props | 176×126 | 2 | per sprite | 0 | 2 | cozy-night | Tenda kosmetik hadiah khas Lucky Box (batik, senja). | `src/assets/art/props/canopy_lucky.png` |
| cart | props | 112×159 | 4 | per sprite | 0 | 4 | cozy-night | Gerobak angkringan 4 tingkat (upgrade gerobak). Alas 32x14 unit. | `src/assets/art/props/cart.png` |
| cart_lucky | props | 112×159 | 2 | per sprite | 0 | 2 | cozy-night | Gerobak kosmetik hadiah khas Lucky Box (lurik, keraton). Alas 32x14 unit, sama dengan props/cart. | `src/assets/art/props/cart_lucky.png` |
| decor | props | 140×124 | 10 | per sprite | 0 | 10 | cozy-night | Dekorasi khas lokasi (kampus, pasar, stasiun, pasar malam, RSJ, Mabes, stadion). | `src/assets/art/props/decor.png` |
| low_table | props | 52×37 | 1 | per sprite | 0 | 1 | cozy-night | Meja lesehan dengan gelas & piring. | `src/assets/art/props/low_table.png` |
| mat | props | 110×56 | 1 | per sprite | 0 | 1 | cozy-night | Tikar lesehan lurik. | `src/assets/art/props/mat.png` |
| poles | props | 48×182 | 2 | per sprite | 0 | 2 | cozy-night | Lampu jalan & tiang listrik (titik kabel di metadata). | `src/assets/art/props/poles.png` |
| stove | props | 56×74 | 4 | 30, 47 | 1 | 4 | cozy-night | Anglo & ceret + 3 frame api (diputar di atas anglo). | `src/assets/art/props/stove.png` |
| street | props | 88×98 | 8 | per sprite | 0 | 8 | cozy-night | Perabot jalan & tempat duduk tambahan. Motor, tong, pot, papan, meja payung: disunting tangan oleh Altana (0.20.x). | `src/assets/art/props/street.png` |
| trees | props | 71×160 | 2 | per sprite | 0 | 2 | cozy-night | Pohon bulat & tinggi. | `src/assets/art/props/trees.png` |
| upgrades | props | 74×100 | 21 | per sprite | 0 | 21 | cozy-night | Wujud upgrade di angkringan (kompor gas, kulkas, kipas, toilet, dll.). | `src/assets/art/props/upgrades.png` |
| tiles | terrain | 64×32 | 21 | 32, 0 | 0 | 0 | cozy-night | Ubin tanah 64x32 + tempelan marka jalan. Dipanggang menjadi lantai peta saat loading. | `src/assets/art/terrain/tiles.png` |
| vehicles | vehicles | 96×89 | 4 | per sprite | 0 | 4 | cozy-night | Pengantar pesanan online & kendaraan penolong. | `src/assets/art/vehicles/vehicles.png` |
