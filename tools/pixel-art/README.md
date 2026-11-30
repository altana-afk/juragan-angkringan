# Alur kerja pixel art

```
src/assets/palette/cozy-night.gpl      palet master (79 warna) — buka di Aseprite: Palette > Load Palette
src/assets/art/<grup>/<nama>.png       lembar sprite INDUK (boleh disunting tangan)
src/assets/art/<grup>/<nama>.json      metadata: ukuran frame, jangkar, nama frame, animasi, kunci sprite
src/assets/atlas/<grup>.png + .json    atlas yang dimuat game (dibuat otomatis, jangan disunting)
docs/redesign/ASSET-GUIDE.md           panduan aset (dibuat otomatis)
```

## Menyunting aset yang sudah ada

1. Buka `src/assets/art/<grup>/<nama>.png` di Aseprite / LibreSprite / Pixelorama.
2. Atur grid sesuai `frameWidth` × `frameHeight` di JSON-nya (View > Grid Settings).
3. Pakai hanya warna dari `cozy-night.gpl`. Tanpa anti-aliasing, tanpa piksel setengah transparan
   (kecuali bayangan tanah: warna `ink` dengan alpha 80).
4. Simpan sebagai PNG RGBA 8-bit, ukuran kanvas tidak diubah.
5. `npm run assets:pack` lalu `npm test` (test menolak warna di luar palet dan atlas yang basi).

## Density & ukuran

- 1 ubin = 64×32 piksel seni. Game menampilkan sprite pada skala ½ (dunia tetap 32×16 per ubin).
- Karakter manusia 32×56, jangkar kaki (16, 55). Kucing 24×18, jangkar (12, 16).
- Objek: jangkar = sudut alas (posisi ubin x, y objek di peta). 1 unit alas = 2 px ke kanan + 1 px ke bawah.

## Draf awal dengan skrip

`python tools/pixel-art/build_all.py` menyusun draf lembar induk dari pola piksel di folder ini
(`people.py`, `cats.py`, `props.py`, `tiles.py`). Skrip menolak menimpa PNG yang sudah disunting
tangan sejak ekspor terakhir; pakai `--force` hanya bila memang ingin membuang suntingan itu.
Setelah sebuah PNG disunting tangan, PNG itulah sumbernya.

## Menambah aset baru

1. Buat PNG lembar sprite + JSON metadata di `src/assets/art/<grup>/` (contoh: `props/cart.json`).
2. Isi `sprites` dengan kunci tekstur game yang diganti (mis. `obj_tree_round`) dan `anchor`/`anchors`.
3. `npm run assets:pack`. Kunci yang sama dengan aset lama otomatis menggantikannya di game.

## Penataan peta (0.20.0)

- `python tools/pixel-art/decorate_maps.py` — dekorasi khas tiap lokasi (objek ber-id `dek-…`), tata letak
  Seberang RSJ & Depan Mabes, dan peta Dekat Stadion Bola (lapak & jalur pelanggan dari Dekat Kampus).
- `python tools/pixel-art/place_upgrades.py [--dry]` — tempatkan objek upgrade (id `upg-…`, muncul setelah upgrade
  dibeli) di tempat kosong sekitar gerobak tanpa menutupi kursi, jalur pelanggan, antrean, jalan, atau penjual.
- Keduanya idempoten (objek `dek-`/`upg-` lama diganti) dan menulis JSON dengan format yang sama seperti editor peta.
  Setelah itu posisi bisa dirapikan manual di editor peta (`npm run editor`).

## Billboard iklan

- `python tools/pixel-art/billboards.py` — bingkai billboard (dua arah digambar langsung) + placeholder area iklan.
  Metadata `adSurface` = area iklan relatif jangkar; rumus geser harus sama dengan `src/ads/billboard/shear.ts`.
- `python tools/pixel-art/place_billboards.py` — penempatan awal billboard (id `bb-<peta>-<n>`), idempoten.
- Detail: `docs/ADS.md`.
