# 08 — Katalog Aset (otomatis)

> Audit 2026-11-30. Dimensi & ukuran dibaca langsung dari file (PIL). Aset asli **tidak** diubah. Penjelasan pipeline ada di [ASSET_PIPELINE.md](ASSET_PIPELINE.md). Katalog visual: [catalog.html](catalog.html).

## A. Gambar induk (src/assets/art/&lt;grup&gt;/&lt;nama&gt;.png + .json)

Setiap PNG induk adalah *sprite sheet* (lembar berisi banyak frame dalam grid). File .json pasangannya menyebut nama frame, jangkar, kunci sprite game, animasi, dan metadata (lampu, asap, area iklan).


### Grup `buildings`

| Aset | Dimensi PNG | Ukuran | Frame (ukuran × jumlah) | Kunci sprite game | Animasi | Kegunaan (field `usage`) | Dirujuk di kode |
|---|---|---|---|---|---|---|---|
| `buildings/campus.png` | 1548×409 | 31.2 KB | 516×409 × 3 | 3 (`obj_campus_default`, `obj_campus_rsj`, `obj_campus_mabes`) | 0 | Gedung kampus, RSJ, Mabes. | kunci dibentuk dinamis (awalan `obj_campus`?) — UNKNOWN per kunci |
| `buildings/houses.png` | 768×386 | 19.4 KB | 256×193 × 5 | 5 (`obj_house_x_cream`, `obj_house_x_mint`, `obj_house_x_peach`, `obj_house_y_blue`…) | 0 | Rumah warga (menghadap x / y). | kunci dibentuk dinamis (awalan `obj_house_x`?) — UNKNOWN per kunci |
| `buildings/rides.png` | 576×254 | 17.4 KB | 192×254 × 3 | 3 (`obj_ferris_wheel_default`, `obj_carousel_default`, `obj_string_lights_default`) | 0 | Bianglala, komidi putar, lampu hias pasar malam. | kunci dibentuk dinamis (awalan `obj_ferris_wheel`?) — UNKNOWN per kunci |
| `buildings/shops.png` | 816×490 | 22.4 KB | 272×245 × 5 | 5 (`obj_shop_warung`, `obj_shop_laundry`, `obj_shop_pulsa`, `obj_shop_fotokopi`…) | 0 | Ruko & pos ronda. | kunci dibentuk dinamis (awalan `obj_shop`?) — UNKNOWN per kunci |
| `buildings/stadium.png` | 496×408 | 12.0 KB | 496×408 × 1 | 1 (`obj_stadium_default`) | 0 | Tribun stadion (Dekat Stadion Bola). | kunci dibentuk dinamis (awalan `obj_stadium`?) — UNKNOWN per kunci |
| `buildings/stalls.png` | 532×123 | 11.6 KB | 133×123 × 4 | 4 (`obj_market_stall_merah`, `obj_market_stall_biru`, `obj_market_stall_hijau`, `obj_market_stall_kuning`) | 0 | Lapak pasar 4 warna terpal. | kunci dibentuk dinamis (awalan `obj_market_stall`?) — UNKNOWN per kunci |
| `buildings/station.png` | 1054×356 | 11.3 KB | 527×356 × 2 | 2 (`obj_station_default`, `obj_rail_default`) | 0 | Stasiun & rel kereta. | kunci dibentuk dinamis (awalan `obj_station`?) — UNKNOWN per kunci |

### Grup `characters`

| Aset | Dimensi PNG | Ukuran | Frame (ukuran × jumlah) | Kunci sprite game | Animasi | Kegunaan (field `usage`) | Dirujuk di kode |
|---|---|---|---|---|---|---|---|
| `characters/cats.png` | 216×54 | 8.4 KB | 24×18 × 26 | 6 (`cat_belang_0`, `cat_belang_1`, `cat_belang_2`, `cat_liar_0`…) | 14 | Si Belang (peliharaan) & kucing liar. Jalan = tampak samping menghadap kanan; kiri = cermin. | kunci dibentuk dinamis (awalan `cat`?) — UNKNOWN per kunci |
| `characters/challenge.png` | 384×280 | 15.3 KB | 32×56 × 60 | 15 (`cust_odgj_0_0`, `cust_odgj_0_1`, `cust_odgj_0_2`, `cust_ormas_0_0`…) | 30 | Tamu tantangan kampung: ODGJ, ormas, nakes, polisi. | kunci dibentuk dinamis (awalan `cust`?) — UNKNOWN per kunci |
| `characters/customers.png` | 384×952 | 38.3 KB | 32×56 × 204 | 68 (`cust_mahasiswa_0_0`, `cust_mahasiswa_0_1`, `cust_mahasiswa_0_2`, `cust_mahasiswa_0_3`…) | 102 | Pelanggan acak. Baris = <tipe>_<indeks palet> (urutan sama dengan src/data/customers.json). | kunci dibentuk dinamis (awalan `cust`?) — UNKNOWN per kunci |
| `characters/named.png` | 384×336 | 17.4 KB | 32×56 × 72 | 24 (`cust_named_gito_0_0`, `cust_named_gito_0_1`, `cust_named_gito_0_2`, `cust_named_gito_0_3`…) | 36 | Pelanggan bernama (Kabar Kampung) dan kenalan tantangan. | kunci dibentuk dinamis (awalan `cust_named`?) — UNKNOWN per kunci |
| `characters/player.png` | 384×280 | 15.5 KB | 32×56 × 50 | 2 (`obj_seller_default_0`, `obj_seller_default_1`) | 20 | Penjual (player). Arah sw/nw = cermin se/ne. | kunci dibentuk dinamis (awalan `obj_seller`?) — UNKNOWN per kunci |

### Grup `fx`

| Aset | Dimensi PNG | Ukuran | Frame (ukuran × jumlah) | Kunci sprite game | Animasi | Kegunaan (field `usage`) | Dirujuk di kode |
|---|---|---|---|---|---|---|---|
| `fx/icons.png` | 512×240 | 15.2 KB | 64×48 × 40 | 40 (`item_nasi_goreng`, `item_mi_goreng`, `item_bihun_goreng`, `item_sego_bakar`…) | 0 | Ikon menu di gelembung pesanan (item_*), ikon emosi (emote_*), gelembung bicara, asap, kursor ubin. | `src/graphics/art/customers.ts`, `src/graphics/art/effects.ts` |

### Grup `props`

| Aset | Dimensi PNG | Ukuran | Frame (ukuran × jumlah) | Kunci sprite game | Animasi | Kegunaan (field `usage`) | Dirujuk di kode |
|---|---|---|---|---|---|---|---|
| `props/ad_placeholders.png` | 864×288 | 9.8 KB | 144×48 × 36 | 36 (`adph_48x24_sedot_wc`, `adph_48x24_kopi_jos`, `adph_48x24_les_privat`, `adph_48x24_servis_hp`…) | 0 | Placeholder dekoratif area iklan billboard (iklan fiktif kampung + DISEWAKAN). Digambar datar; game menggesernya. | kunci dibentuk dinamis (awalan `adph_48x24_sedot`?) — UNKNOWN per kunci |
| `props/bench.png` | 324×136 | 9.9 KB | 81×68 × 8 | 8 (`obj_bench_x_wood`, `obj_bench_y_wood`, `obj_bench_x_premium`, `obj_bench_y_premium`…) | 0 | Bangku panjang (x / y), kayu & premium berbantal. Dudukan setinggi 7,8 px dunia. Premium: sandaran di sisi jauh (bawaan) atau sisi dekat kamera (_s / _e + _fron | `src/world/seating.ts` |
| `props/billboards.png` | 996×618 | 12.9 KB | 166×206 × 16 | 16 (`obj_billboard_small_x_default`, `obj_billboard_small_y_default`, `obj_billboard_large_x_default`, `obj_billboard_large_y_default`…) | 0 | Billboard iklan: kecil, besar, lebar, digital, iklan dinding (tembok/tempel), dua arah. Metadata adSurface = area iklan. | kunci dibentuk dinamis (awalan `obj_billboard_small_x`?) — UNKNOWN per kunci |
| `props/canopy.png` | 352×126 | 9.2 KB | 176×126 × 2 | 2 (`obj_canopy_orange`, `obj_canopy_lights`) | 0 | Tenda terpal & tenda lampu warna-warni (lampu_dekorasi). | kunci dibentuk dinamis (awalan `obj_canopy`?) — UNKNOWN per kunci |
| `props/cart.png` | 448×159 | 16.6 KB | 112×159 × 4 | 4 (`obj_cart_basic`, `obj_cart_standar`, `obj_cart_modern`, `obj_cart_premium`) | 0 | Gerobak angkringan 4 tingkat (upgrade gerobak). Alas 32x14 unit. | `src/graphics/TextureFactory.ts` |
| `props/decor.png` | 840×248 | 17.9 KB | 140×124 × 10 | 10 (`obj_notice_board_default`, `obj_bike_rack_default`, `obj_produce_baskets_default`, `obj_timetable_board_default`…) | 0 | Dekorasi khas lokasi (kampus, pasar, stasiun, pasar malam, RSJ, Mabes, stadion). | kunci dibentuk dinamis (awalan `obj_notice_board`?) — UNKNOWN per kunci |
| `props/low_table.png` | 52×37 | 6.4 KB | 52×37 × 1 | 1 (`obj_low_table_wood`) | 0 | Meja lesehan dengan gelas & piring. | kunci dibentuk dinamis (awalan `obj_low_table`?) — UNKNOWN per kunci |
| `props/mat.png` | 110×56 | 6.3 KB | 110×56 × 1 | 1 (`obj_mat_striped`) | 0 | Tikar lesehan lurik. | kunci dibentuk dinamis (awalan `obj_mat`?) — UNKNOWN per kunci |
| `props/poles.png` | 97×182 | 1.6 KB | 48×182 × 2 | 2 (`obj_street_lamp_default`, `obj_power_pole_concrete`) | 0 | Lampu jalan & tiang listrik (titik kabel di metadata). | kunci dibentuk dinamis (awalan `obj_street_lamp`?) — UNKNOWN per kunci |
| `props/stove.png` | 224×74 | 7.4 KB | 56×74 × 4 | 4 (`obj_stove_anglo`, `obj_stove_anglo_0`, `obj_stove_anglo_1`, `obj_stove_anglo_2`) | 1 | Anglo & ceret + 3 frame api (diputar di atas anglo). | kunci dibentuk dinamis (awalan `obj_stove`?) — UNKNOWN per kunci |
| `props/street.png` | 352×196 | 11.1 KB | 88×98 × 8 | 8 (`obj_trash_bin_green`, `obj_plant_pot_default`, `obj_sign_board_default`, `obj_motorbike_red`…) | 0 | Perabot jalan & tempat duduk tambahan. Motor, tong, pot, papan, meja payung: disunting tangan oleh Altana (0.20.x). | `src/world/seating.ts` |
| `props/trees.png` | 142×160 | 2.9 KB | 71×160 × 2 | 2 (`obj_tree_round`, `obj_tree_tall`) | 0 | Pohon bulat & tinggi. | kunci dibentuk dinamis (awalan `obj_tree`?) — UNKNOWN per kunci |
| `props/upgrades.png` | 518×300 | 14.8 KB | 74×100 × 21 | 21 (`obj_gas_stove_default`, `obj_wok_stand_default`, `obj_cooler_default`, `obj_fridge_default`…) | 0 | Wujud upgrade di angkringan (kompor gas, kulkas, kipas, toilet, dll.). | kunci dibentuk dinamis (awalan `obj_gas_stove`?) — UNKNOWN per kunci |

### Grup `terrain`

| Aset | Dimensi PNG | Ukuran | Frame (ukuran × jumlah) | Kunci sprite game | Animasi | Kegunaan (field `usage`) | Dirujuk di kode |
|---|---|---|---|---|---|---|---|
| `terrain/tiles.png` | 448×96 | 8.7 KB | 64×32 × 21 | 0 () | 0 | Ubin tanah 64x32 + tempelan marka jalan. Dipanggang menjadi lantai peta saat loading. | — |

### Grup `vehicles`

| Aset | Dimensi PNG | Ukuran | Frame (ukuran × jumlah) | Kunci sprite game | Animasi | Kegunaan (field `usage`) | Dirujuk di kode |
|---|---|---|---|---|---|---|---|
| `vehicles/vehicles.png` | 384×89 | 5.8 KB | 96×89 × 4 | 4 (`rider-ojol`, `rider-kurir`, `vehicle-ambulans`, `vehicle-polisi`) | 0 | Pengantar pesanan online & kendaraan penolong. | `src/graphics/art/props.ts` |

## B. Atlas hasil pack (src/assets/atlas) — yang benar-benar dimuat game

| Atlas | Dimensi | Ukuran | Frame | Sprite | Animasi | Density |
|---|---|---|---|---|---|---|
| `buildings.png` + `.json` | 2040×1076 | 89.1 KB | 23 | 23 | 0 | 2 |
| `characters.png` + `.json` | 2046×398 | 40.1 KB | 412 | 115 | 202 | 2 |
| `fx.png` + `.json` | 1170×44 | 5.7 KB | 40 | 40 | 0 | 2 |
| `props.png` + `.json` | 2035×453 | 62.2 KB | 115 | 115 | 1 | 2 |
| `terrain.png` + `.json` | 1365×32 | 2.2 KB | 21 | 0 | 0 | 2 |
| `vehicles.png` + `.json` | 312×87 | 3.3 KB | 4 | 4 | 0 | 2 |

## C. Aset lain

| Aset | Format | Dimensi | Ukuran | Kegunaan | Dipakai oleh |
|---|---|---|---|---|---|
| `src/assets/audio/jangkrik.mp3` | MP3 | — | 21.8 KB | Suara jangkrik (ambience malam) | `src/audio/AudioSystem.ts` baris 2 (import `?url`), diputar saat sesi berjualan |
| `src/assets/palette/cozy-night.json` | JSON | — | 6.0 KB | Palet warna resmi pixel art | `tools/pixel-art/*.py`, `tools/assets/pack.ts` (dicatat di atlas sebagai `palette`) |
| `src/assets/palette/cozy-night.gpl` | GPL (GIMP/Aseprite) | — | 1.6 KB | Palet yang sama untuk aplikasi gambar | Dipakai manual di editor gambar — PARTIALLY VERIFIED |
| `public/icons/apple-touch-icon.png` | PNG | 180×180 | 6.1 KB | Ikon aplikasi PWA (manifest.webmanifest / index.html) | `public/manifest.webmanifest`, `index.html` |
| `public/icons/icon-192.png` | PNG | 192×192 | 6.4 KB | Ikon aplikasi PWA (manifest.webmanifest / index.html) | `public/manifest.webmanifest`, `index.html` |
| `public/icons/icon-512.png` | PNG | 512×512 | 8.1 KB | Ikon aplikasi PWA (manifest.webmanifest / index.html) | `public/manifest.webmanifest`, `index.html` |
| `public/icons/icon-maskable-512.png` | PNG | 512×512 | 7.5 KB | Ikon aplikasi PWA (manifest.webmanifest / index.html) | `public/manifest.webmanifest`, `index.html` |
| `public/ads-demo/bengkel-pak-joko.png` | PNG | 900×300 | 15.1 KB | Materi iklan DEMO fiktif untuk `?adsdemo` (dimuat AdManager lewat config.json) | `src/ads/adRuntime.ts` → `public/ads-demo/config.json` |
| `public/ads-demo/config.json` | JSON | — | 3.4 KB | Materi iklan DEMO fiktif untuk `?adsdemo` (dimuat AdManager lewat config.json) | `src/ads/adRuntime.ts` → `public/ads-demo/config.json` |
| `public/ads-demo/festival-kampung.webp` | WEBP | 900×300 | 13.3 KB | Materi iklan DEMO fiktif untuk `?adsdemo` (dimuat AdManager lewat config.json) | `src/ads/adRuntime.ts` → `public/ads-demo/config.json` |
| `public/ads-demo/kopi-tubruk.jpg` | JPG | 640×360 | 26.3 KB | Materi iklan DEMO fiktif untuk `?adsdemo` (dimuat AdManager lewat config.json) | `src/ads/adRuntime.ts` → `public/ads-demo/config.json` |
| `public/ads-demo/ojek-gang.webp` | WEBP | 600×300 | 12.9 KB | Materi iklan DEMO fiktif untuk `?adsdemo` (dimuat AdManager lewat config.json) | `src/ads/adRuntime.ts` → `public/ads-demo/config.json` |
| `public/ads-demo/radio-kampung.png` | PNG | 640×360 | 16.2 KB | Materi iklan DEMO fiktif untuk `?adsdemo` (dimuat AdManager lewat config.json) | `src/ads/adRuntime.ts` → `public/ads-demo/config.json` |
| `public/ads-demo/sambal-mbok-darmi.jpg` | JPG | 800×400 | 34.7 KB | Materi iklan DEMO fiktif untuk `?adsdemo` (dimuat AdManager lewat config.json) | `src/ads/adRuntime.ts` → `public/ads-demo/config.json` |
| `public/ads-demo/teh-ndeso.png` | PNG | 600×300 | 12.9 KB | Materi iklan DEMO fiktif untuk `?adsdemo` (dimuat AdManager lewat config.json) | `src/ads/adRuntime.ts` → `public/ads-demo/config.json` |

## D. Aset prosedural (digambar oleh kode, bukan file gambar)

Sebagian grafis **tidak** punya file gambar: digambar oleh kode TypeScript saat `LoadingScene` berjalan (`src/graphics/art/*.ts`, `src/graphics/PixelCanvas.ts`, `src/graphics/IsoPainter.ts`) lalu didaftarkan sebagai tekstur lewat `src/graphics/TextureFactory.ts`. Ikon bahan & makanan di UI digambar oleh `src/graphics/art/itemIcons.ts` (bentuk ikon ditentukan field `icon` di `src/data/ingredients.json` / `recipes.json`). Musik & efek suara juga prosedural (Web Audio, `src/audio/AudioSystem.ts`, `src/audio/music.ts`) — tidak ada file musik. Atlas PNG memakai **kunci sprite yang sama** sehingga menggantikan versi prosedural bila ada (lihat ASSET_PIPELINE.md).

