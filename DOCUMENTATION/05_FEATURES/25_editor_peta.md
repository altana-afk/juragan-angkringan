# Editor Peta & Studio Objek (alat pengembang)

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Editor peta adalah aplikasi terpisah (bukan bagian game) untuk menggambar peta lokasi: menaruh petak tanah, objek, jalur pelanggan, kursi, billboard, dan memeriksa kesalahan. Ada juga "Studio objek" untuk menggambar objek sendiri piksel per piksel, impor PNG, atau membuat dari deskripsi (prosedural, atau AI bila kunci API diisi).

## 2. Cara pemain menggunakannya

Bukan untuk pemain. Pengembang menjalankan `npm run editor` lalu membuka alamat yang ditampilkan Vite.

## 3. Cara kerja di dalam kode (penjelasan teknis)

`vite.editor.config.ts` menjalankan editor; `tools/map-editor/server.ts` adalah plugin server Vite yang menyimpan file peta & objek kustom ke folder proyek dan meneruskan permintaan generator gambar AI (OpenAI/Gemini/tool pixel milik sendiri) memakai kunci dari `.env.local` (lihat `.env.example`). Validasi peta memakai kode yang sama dengan game (`parseMapData`, `billboardPlacementIssues`).

## 5. Data yang dipakai & dihasilkan

Menulis `src/data/maps/*.json`, `src/data/locations.json`, `src/data/customObjects.json`, `src/assets/custom-objects/*.png`.

## 6. Hubungan dengan sistem lain

World (format peta), Ads billboard (panel & validasi), Assets.

## 7. UI & aset terkait

`tools/map-editor/index.html` + `editor.css` (UI editor terpisah dari game).

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Id billboard duplikat lintas peta ditolak server editor.

## 9. Potensi bug & risiko perubahan

Editor menulis langsung ke file sumber game; commit/backup sebelum menyunting peta besar.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `tools/map-editor/server.ts` | 311 | Plugin dev server untuk editor peta: membaca & menulis file peta langsung ke project. Hanya aktif saat `npm run editor` (vite serve), tidak ikut ke build game.  | vite.editor.config |
| `tools/map-editor/src/main.ts` | 605 | Editor peta Juragan Angkringan: titik masuk. Jalankan dengan `npm run editor`, lalu simpan langsung ke src/data/maps. |  |
| `tools/map-editor/src/model.ts` | 322 | Model data editor peta + konversi dari/ke format JSON peta game (src/data/maps/*.json). Murni (tanpa DOM) supaya bisa diuji dengan vitest. | actions, art, billboardPanel, input, main, panels, state, validate, viewport, billboards.test (+2) |
| `tools/map-editor/src/studio.ts` | 1164 | Studio objek: gambar objek sendiri piksel per piksel, impor PNG, atau buat dari deskripsi (prosedural / AI), lalu atur alas, titik pijak, perilaku, animasi, dan | main |
| `tools/map-editor/src/procedural.ts` | 690 | Generator gambar objek tanpa AI: deskripsi bahasa Indonesia diurai menjadi jenis objek, warna, ukuran, dan efek, lalu digambar dengan bentuk isometrik sederhana | studio, customObjects.test |
| `tools/map-editor/src/panels.ts` | 963 | Isi panel kanan: Sunting (opsi alat & properti pilihan), Peta, Lokasi, Cek. | main |
| `tools/map-editor/src/validate.ts` | 180 | Pemeriksaan peta: error (game akan menolak peta) dan peringatan (peta jalan, tapi kemungkinan ada yang terlewat). Memakai parseMapData asli dari game. | main, panels, billboards.test, mapEditor.test |
| `tools/map-editor/src/billboardPanel.ts` | 216 | Panel alat Billboard (I) dan kartu properti billboard terpilih: jenis, ukuran, arah, varian, Ad Slot, aktif/nonaktif, kualitas, ambang keterlihatan, pratinjau,  | panels |
| `tools/map-editor/generators.ts` | 178 | Penyedia gambar AI untuk studio objek. Berjalan di server editor (Node), jadi kunci API tidak pernah sampai ke browser. Atur lewat file .env.local di root proje | server, customObjects.test |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `HttpError.constructor()` | `tools/map-editor/server.ts`:33 | — |
| `mapEditorApi()` | `tools/map-editor/server.ts`:74 | — |
| `storage.get()` | `tools/map-editor/src/main.ts`:49 | — |
| `storage.set()` | `tools/map-editor/src/main.ts`:56 | — |
| `storage.remove()` | `tools/map-editor/src/main.ts`:63 | — |
| `looseAd()` | `tools/map-editor/src/model.ts`:35 | Baca blok `ad` dengan toleran (data rusak tetap bisa dibuka & diperbaiki; tab Cek melaporkan masalahnya). |
| `nextBillboardId()` | `tools/map-editor/src/model.ts`:47 | Id billboard berikutnya untuk peta ini (bb-<peta>-1, bb-<peta>-2, …). |
| `nextUid()` | `tools/map-editor/src/model.ts`:115 | — |
| `round()` | `tools/map-editor/src/model.ts`:125 | Bulatkan koordinat agar file JSON rapi (0.05 ubin cukup halus). |
| `blankMap()` | `tools/map-editor/src/model.ts`:127 | — |
| `fromRaw()` | `tools/map-editor/src/model.ts`:145 | JSON peta mentah → model editor. Toleran terhadap data setengah jadi; validasi sebenarnya tetap memakai parseMapData milik game (lihat validate.ts). |
| `hasCustomerData()` | `tools/map-editor/src/model.ts`:207 | True jika peta punya data pelanggan (dipakai untuk berjualan). |
| `toRaw()` | `tools/map-editor/src/model.ts`:212 | Model editor → JSON peta dengan urutan kunci yang sama seperti file yang sudah ada. |
| `shiftContent()` | `tools/map-editor/src/model.ts`:250 | Geser seluruh isi peta (objek & titik) sejauh (dx, dy) ubin. |
| `resizeMap()` | `tools/map-editor/src/model.ts`:272 | Ubah ukuran peta. offsetX/offsetY menggeser isi lama (mis. 2 = tambah 2 kolom di kiri). Ubin baru diisi `fill`; objek yang keluar batas dihapus dan jumlahnya dikembalikan |
| `floodFill()` | `tools/map-editor/src/model.ts`:287 | Isi berantai (flood fill) ubin yang terhubung & sejenis. Mengembalikan jumlah ubin berubah. |
| `uniqueId()` | `tools/map-editor/src/model.ts`:304 | Id unik berikutnya dengan awalan tertentu (kursi-1, kursi-2, …). |
| `slugify()` | `tools/map-editor/src/model.ts`:313 | Ubah nama bebas menjadi id peta (huruf kecil & tanda hubung). |
| `openStudio()` | `tools/map-editor/src/studio.ts`:147 | — |
| `parseDescription()` | `tools/map-editor/src/procedural.ts`:110 | — |
| `Iso.constructor()` | `tools/map-editor/src/procedural.ts`:150 | — |
| `Iso.p()` | `tools/map-editor/src/procedural.ts`:156 | — |
| `Iso.box()` | `tools/map-editor/src/procedural.ts`:161 | Kotak pejal; permukaan atas paling terang, sisi kanan paling gelap. |
| `Iso.cylinder()` | `tools/map-editor/src/procedural.ts`:187 | Tabung tegak (tong, pot, batang). r dalam unit. |
| `Iso.ellipse()` | `tools/map-editor/src/procedural.ts`:201 | — |
| `Iso.blob()` | `tools/map-editor/src/procedural.ts`:211 | Bola bertekstur (tajuk pohon, semak). |
| `Iso.pole()` | `tools/map-editor/src/procedural.ts`:226 | Tiang tipis. |
| `Iso.gableRoof()` | `tools/map-editor/src/procedural.ts`:234 | Atap miring dua sisi (pelana) di atas area u..u+w, v..v+d pada ketinggian z. |
| `generateFromDescription()` | `tools/map-editor/src/procedural.ts`:634 | Buat objek dari deskripsi. Selalu menghasilkan sesuatu (peti bila jenis tak dikenali). |
| `gamePalette()` | `tools/map-editor/src/procedural.ts`:683 | Warna palet game (tanpa duplikat), untuk palet studio & penyesuaian warna hasil AI. |
| `anchorHelp()` | `tools/map-editor/src/panels.ts`:74 | — |
| `renderEditPane()` | `tools/map-editor/src/panels.ts`:80 | ======================================================================= Sunting |
| `renderMapPane()` | `tools/map-editor/src/panels.ts`:670 | ======================================================================= Peta |
| `renderLocationPane()` | `tools/map-editor/src/panels.ts`:749 | ======================================================================= Lokasi |
| `renderCheckPane()` | `tools/map-editor/src/panels.ts`:941 | ======================================================================= Cek |
| `validateMap()` | `tools/map-editor/src/validate.ts`:54 | — |
| `collectBillboardIds()` | `tools/map-editor/src/validate.ts`:161 | Id billboard di peta-peta lain → id peta. |
| `collectLayoutUpgrades()` | `tools/map-editor/src/validate.ts`:171 | Kumpulkan upgrade yang menambah objek/kursi di peta-peta lain. |
| `billboardPreview()` | `tools/map-editor/src/billboardPanel.ts`:64 | Gambar billboard seperti di game (bingkai + isi area iklan), diperbesar 2× untuk pratinjau. |
| `billboardToolPanel()` | `tools/map-editor/src/billboardPanel.ts`:82 | ======================================================================= alat Billboard |
| `billboardDetails()` | `tools/map-editor/src/billboardPanel.ts`:151 | — |
| `listProviders()` | `tools/map-editor/generators.ts`:28 | — |
| `buildPrompt()` | `tools/map-editor/generators.ts`:57 | Prompt bahasa Inggris membuat model gambar lebih patuh; deskripsi asli tetap disertakan. |
| `findImage()` | `tools/map-editor/generators.ts`:101 | Cari gambar di balasan JSON yang bentuknya tidak pasti (untuk tool HTTP generik). |
| `generateImage()` | `tools/map-editor/generators.ts`:132 | — |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.startNextDay()` | src/systems/GameActions.ts:230 | `hari-baru` |
| `ctx.actions.debugAllyHeart()` | src/systems/GameActions.ts:427 | `debug-hati` |

### Event di file fitur

- addEventListener `click` — `tools/map-editor/src/main.ts`:116
- addEventListener `keydown` — `tools/map-editor/src/main.ts`:117
- emit `tool` — `tools/map-editor/src/main.ts`:144
- emit `tool` — `tools/map-editor/src/main.ts`:150
- addEventListener `change` — `tools/map-editor/src/main.ts`:205
- addEventListener `click` — `tools/map-editor/src/main.ts`:225
- addEventListener `click` — `tools/map-editor/src/main.ts`:226
- addEventListener `click` — `tools/map-editor/src/main.ts`:227
- addEventListener `click` — `tools/map-editor/src/main.ts`:228
- addEventListener `click` — `tools/map-editor/src/main.ts`:229
- addEventListener `click` — `tools/map-editor/src/main.ts`:230
- addEventListener `click` — `tools/map-editor/src/main.ts`:231
- addEventListener `click` — `tools/map-editor/src/main.ts`:232
- addEventListener `click` — `tools/map-editor/src/main.ts`:241
- addEventListener `click` — `tools/map-editor/src/main.ts`:244
- addEventListener `change` — `tools/map-editor/src/main.ts`:253
- emit `tool` — `tools/map-editor/src/main.ts`:255
- emit `tool` — `tools/map-editor/src/main.ts`:306
- addEventListener `input` — `tools/map-editor/src/main.ts`:410
- addEventListener `input` — `tools/map-editor/src/main.ts`:413
- addEventListener `change` — `tools/map-editor/src/main.ts`:419
- addEventListener `submit` — `tools/map-editor/src/main.ts`:433
- addEventListener `submit` — `tools/map-editor/src/main.ts`:472
- addEventListener `click` — `tools/map-editor/src/main.ts`:484
- emit `tool` — `tools/map-editor/src/main.ts`:498
- addEventListener `beforeunload` — `tools/map-editor/src/main.ts`:528
- addEventListener `input` — `tools/map-editor/src/studio.ts`:185
- addEventListener `input` — `tools/map-editor/src/studio.ts`:190
- addEventListener `click` — `tools/map-editor/src/studio.ts`:213
- addEventListener `contextmenu` — `tools/map-editor/src/studio.ts`:461
- addEventListener `pointerdown` — `tools/map-editor/src/studio.ts`:462
- addEventListener `pointermove` — `tools/map-editor/src/studio.ts`:522
- addEventListener `pointerup` — `tools/map-editor/src/studio.ts`:555
- addEventListener `pointercancel` — `tools/map-editor/src/studio.ts`:556
- addEventListener `pointerleave` — `tools/map-editor/src/studio.ts`:557
- addEventListener `wheel` — `tools/map-editor/src/studio.ts`:561
- addEventListener `keydown` — `tools/map-editor/src/studio.ts`:571
- addEventListener `cancel` — `tools/map-editor/src/studio.ts`:598
- addEventListener `input` — `tools/map-editor/src/studio.ts`:719
- addEventListener `change` — `tools/map-editor/src/studio.ts`:761
- emit `tool` — `tools/map-editor/src/panels.ts`:105
- emit `tool` — `tools/map-editor/src/panels.ts`:116
- emit `tool` — `tools/map-editor/src/panels.ts`:135
- emit `tool` — `tools/map-editor/src/panels.ts`:171
- addEventListener `input` — `tools/map-editor/src/panels.ts`:194
- emit `tool` — `tools/map-editor/src/panels.ts`:209
- emit `tool` — `tools/map-editor/src/panels.ts`:248
- emit `tool` — `tools/map-editor/src/panels.ts`:458
- emit `tool` — `tools/map-editor/src/panels.ts`:511
- addEventListener `input` — `tools/map-editor/src/panels.ts`:706
- emit `tool` — `tools/map-editor/src/billboardPanel.ts`:88

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
