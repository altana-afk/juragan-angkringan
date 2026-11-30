# 02 — Struktur Folder dan File

> Audit 2026-11-30 · versi 0.24.0. Inventaris dibuat otomatis lalu diberi penjelasan. Penjelasan folder ditulis manual di [02a_FOLDER_GUIDE.md](02a_FOLDER_GUIDE.md).

## Cara membaca tabel

- **Fungsi**: komentar pembuka file (bila ada) atau daftar isi pentingnya. Untuk file JSON/gambar, lihat dokumen data (09) dan aset (08).
- **Diimpor oleh**: file lain yang memakai file ini. Makin banyak, makin besar dampak perubahan.
- **Mengimpor**: file internal yang dipakai file ini.
- **Status**: VERIFIED = isi file sudah diurai parser; LISTED = file non-kode yang diinventarisasi (isinya dijelaskan di dokumen lain); BINARY = berkas biner, isi tidak dibaca sebagai teks.
- Folder `node_modules/` (paket hasil `npm install`) dan `dist/` (hasil build) **tidak** diinventarisasi per file; lihat bagian akhir.

**Total file yang diinventarisasi:** 471

## `(root)`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `.env.example` | .example | 1.2 KB |  |  |  | LISTED |
| `.gitignore` | tanpa ekstensi | 0.2 KB |  |  |  | LISTED |
| `billboard-iklan.md` | Markdown (dokumen) | 4.4 KB |  |  |  | LISTED |
| `firestore.rules` | .rules | 4.9 KB |  |  |  | LISTED |
| `index.html` | HTML | 1.9 KB |  |  |  | LISTED |
| `package-lock.json` | JSON (data) | 93.5 KB |  |  |  | LISTED |
| `package.json` | JSON (data) | 1.3 KB |  |  |  | LISTED |
| `qa-ads-backend.png` | Gambar PNG | 323.1 KB |  |  |  | BINARY |
| `tsconfig.json` | JSON (data) | 0.8 KB |  |  |  | LISTED |
| `vite.admin.config.ts` | TypeScript | 0.6 KB |  |  |  | LISTED |
| `vite.config.ts` | TypeScript | 4.0 KB |  (93 baris) | 0 |  | VERIFIED |
| `vite.editor.config.ts` | TypeScript | 0.6 KB |  (13 baris) | 0 | server.ts | VERIFIED |
| `vitest.config.ts` | TypeScript | 0.2 KB |  (9 baris) | 0 |  | VERIFIED |

## `docs/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `ADS.md` | Markdown (dokumen) | 17.5 KB |  |  |  | LISTED |
| `ARCHITECTURE.md` | Markdown (dokumen) | 9.6 KB |  |  |  | LISTED |
| `DEPLOY.md` | Markdown (dokumen) | 10.4 KB |  |  |  | LISTED |
| `I18N.md` | Markdown (dokumen) | 3.4 KB |  |  |  | LISTED |
| `MAP-EDITOR.md` | Markdown (dokumen) | 8.1 KB |  |  |  | LISTED |
| `PROGRESS.md` | Markdown (dokumen) | 58.1 KB |  |  |  | LISTED |

## `docs/redesign/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `ASSET-GUIDE.md` | Markdown (dokumen) | 5.6 KB |  |  |  | LISTED |

## `public/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `_headers` | tanpa ekstensi | 0.4 KB |  |  |  | LISTED |
| `manifest.webmanifest` | Manifest PWA | 0.8 KB |  |  |  | LISTED |

## `public/ads-demo/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `bengkel-pak-joko.png` | Gambar PNG | 15.1 KB |  |  |  | BINARY |
| `config.json` | JSON (data) | 3.4 KB |  |  |  | LISTED |
| `festival-kampung.webp` | Gambar WebP | 13.3 KB |  |  |  | BINARY |
| `kopi-tubruk.jpg` | Gambar JPEG | 26.3 KB |  |  |  | BINARY |
| `ojek-gang.webp` | Gambar WebP | 12.9 KB |  |  |  | BINARY |
| `radio-kampung.png` | Gambar PNG | 16.2 KB |  |  |  | BINARY |
| `sambal-mbok-darmi.jpg` | Gambar JPEG | 34.7 KB |  |  |  | BINARY |
| `teh-ndeso.png` | Gambar PNG | 12.9 KB |  |  |  | BINARY |

## `public/icons/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `apple-touch-icon.png` | Gambar PNG | 6.1 KB |  |  |  | BINARY |
| `icon-192.png` | Gambar PNG | 6.4 KB |  |  |  | BINARY |
| `icon-512.png` | Gambar PNG | 8.1 KB |  |  |  | BINARY |
| `icon-maskable-512.png` | Gambar PNG | 7.5 KB |  |  |  | BINARY |

## `pwa/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `sw.js` | JavaScript | 4.2 KB |  (100 baris) | 0 |  | VERIFIED |

## `scripts/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `pack-itch.mjs` | JavaScript (Node) | 3.5 KB | Tanpa dependensi tambahan: ZIP ditulis manual memakai zlib bawaan Node. (99 baris) | 0 |  | VERIFIED |

## `server/ads/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `.env.example` | .example | 0.7 KB |  |  |  | LISTED |
| `app.ts` | TypeScript | 29.7 KB | Backend iklan Juragan Angkringan (Milestone 3). Terpisah dari game: game hanya membaca /api/ads/*. Publik (dipakai game): GET  /api/ads/config            konfigurasi + materi aktif (format src/ads/AdTypes.ts) GET  /api/a (685 baris) | 3 | AdProviderAdapter.ts, registry.ts, security.ts, store.ts, types.ts, validate.ts | VERIFIED |
| `hash-password.ts` | TypeScript | 0.3 KB | Buat hash kata sandi admin: npm run ads:hash-password -- "&lt;sandi>" (10 baris) | 0 | security.ts | VERIFIED |
| `main.ts` | TypeScript | 2.6 KB | Menjalankan backend iklan: npm run ads:server Variabel lingkungan (lihat server/ads/.env.example): ADS_PORT (8787), ADS_HOST (127.0.0.1), ADS_DATA_DIR (server/ads/data) ADS_CORS_ORIGINS   daftar asal dipisah koma, mis. h (51 baris) | 0 | app.ts, types.ts | VERIFIED |
| `security.ts` | TypeScript | 4.3 KB | Keamanan backend: kata sandi admin (scrypt), token sesi bertanda tangan (HMAC), enkripsi kredensial provider (AES-256-GCM), pembatas laju, dan anti-replay. (104 baris) | 4 | types.ts | VERIFIED |
| `store.ts` | TypeScript | 5.1 KB | Penyimpanan backend iklan: satu file JSON, ditulis atomik (tulis file sementara lalu rename). Cukup untuk skala game indie; bisa diganti database tanpa mengubah routes. Daftar billboard diambil dari peta game (src/data/m (129 baris) | 1 | types.ts, validate.ts | VERIFIED |
| `types.ts` | TypeScript | 3.6 KB | Model data backend iklan. Disimpan sebagai satu file JSON (store.ts), terpisah total dari game & save pemain. (122 baris) | 7 |  | VERIFIED |
| `validate.ts` | TypeScript | 4.8 KB | Validasi input & output backend. Setiap body JSON lewat skema kecil di sini; nilai di luar batas = 400. (91 baris) | 3 | types.ts | VERIFIED |

## `server/ads/dashboard/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `index.html` | HTML | 0.6 KB |  |  |  | LISTED |

## `server/ads/dashboard/src/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `api.ts` | TypeScript | 3.2 KB | Klien API admin. Token sesi disimpan di sessionStorage (hilang saat tab ditutup) dan dikirim sebagai Bearer. Respons 401 = sesi habis → sesi dihapus dan event `admin:session-ended` dipancarkan. (117 baris) | 8 | types.ts | VERIFIED |
| `chart.ts` | TypeScript | 6.2 KB | Grafik garis harian (satu sumbu, nilai hitungan). Warna seri sudah divalidasi skrip dataviz (#2a64b0 & #c27c1e: lolos pemisahan buta warna & kontras di permukaan putih). Interaksi: garis bantu + tooltip saat mouse/jari b (155 baris) | 1 | dom.ts | VERIFIED |
| `dom.ts` | TypeScript | 1.8 KB | Pembuat elemen kecil. Teks selalu lewat textContent (tidak pernah innerHTML) supaya data dari server aman ditampilkan. (49 baris) | 9 |  | VERIFIED |
| `en.ts` | TypeScript | 15.6 KB | Kamus Inggris dashboard. Kunci = teks Indonesia persis seperti di t('…'). Diuji lengkap oleh tests/adminDashboard.test.ts. (250 baris) | 2 |  | VERIFIED |
| `format.ts` | TypeScript | 2.6 KB | Format angka, tanggal, rentang, dan CSV. Fungsi murni (diuji di tests/adminDashboard.test.ts). (62 baris) | 5 |  | VERIFIED |
| `i18n.ts` | TypeScript | 1.3 KB | Bahasa dashboard: Indonesia (bawaan) dan Inggris. Sama seperti game: teks Indonesia di dalam t('…') sekaligus menjadi kunci kamus Inggris (en.ts). Pilihan disimpan di localStorage `ja_admin_lang` (terpisah dari game). (47 baris) | 9 | en.ts | VERIFIED |
| `labels.ts` | TypeScript | 1.2 KB | Berisi: mapLabel, kindLabel, stateLabel (37 baris) | 5 | locations.json, i18n.ts, types.ts | VERIFIED |
| `main.ts` | TypeScript | 8.9 KB | Dashboard admin iklan billboard (Milestone 5). Rute berbasis hash (#/ringkasan …) supaya cukup satu index.html yang dilayani backend di /admin/. (218 baris) | 0 | styles.css, api.ts, dom.ts, i18n.ts, analytics.ts, billboards.ts, overview.ts, placement.ts | VERIFIED |
| `styles.css` | CSS (gaya) | 20.3 KB |  |  |  | LISTED |
| `types.ts` | TypeScript | 2.8 KB | Bentuk respons API admin (lihat server/ads/app.ts). Hanya field yang dipakai dashboard. (132 baris) | 9 |  | VERIFIED |
| `ui.ts` | TypeScript | 7.3 KB | Komponen kecil yang dipakai semua halaman: status memuat/kosong/gagal, kartu angka, toast, dialog konfirmasi. (172 baris) | 7 | api.ts, dom.ts, i18n.ts | VERIFIED |

## `server/ads/dashboard/src/pages/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `analytics.ts` | TypeScript | 7.4 KB | Halaman Analitik: angka per tanggal / lokasi / billboard untuk rentang pilihan, dikelompokkan menurut sumbernya, plus unduh CSV. Diagnostik game (render, terlihat) sengaja dipisah dari impresi valid dari provider. (153 baris) | 1 | api.ts, dom.ts, format.ts, i18n.ts, labels.ts, types.ts, ui.ts | VERIFIED |
| `billboards.ts` | TypeScript | 7.1 KB | Halaman Billboard: daftar semua billboard di peta game, cari & saring, nyalakan/matikan, ganti nama. Status "ikut peta" = memakai pengaturan aktif dari file peta (editor peta); dashboard bisa menimpanya. (174 baris) | 1 | api.ts, dom.ts, i18n.ts, labels.ts, types.ts, ui.ts | VERIFIED |
| `overview.ts` | TypeScript | 4.9 KB | Halaman Ringkasan: status provider, billboard aktif, angka utama, dan grafik permintaan harian. (105 baris) | 1 | api.ts, chart.ts, dom.ts, format.ts, i18n.ts, labels.ts, types.ts, ui.ts | VERIFIED |
| `placement.ts` | TypeScript | 5.9 KB | Halaman Penempatan: Ad Slot (ukuran area iklan), prioritas slot, billboard di tiap slot, dan materi yang sedang tayang dari provider aktif (dengan pratinjau). (116 baris) | 1 | api.ts, dom.ts, format.ts, i18n.ts, labels.ts, types.ts, ui.ts | VERIFIED |
| `providers.ts` | TypeScript | 9.1 KB | Halaman Jaringan Iklan: provider yang terpasang di backend, status, uji koneksi, provider aktif, eCPM dari laporan resmi, dan kredensial (hanya bisa ditulis; tidak pernah ditampilkan kembali). Saat ini hanya MockAdProvid (198 baris) | 1 | api.ts, dom.ts, format.ts, i18n.ts, labels.ts, types.ts, ui.ts | VERIFIED |
| `settings.ts` | TypeScript | 6.8 KB | Halaman Pengaturan: perilaku iklan di game (dikirim ke game lewat /api/ads/config) dan pengaturan server. Batas angka sama dengan validasi server (server/ads/validate.ts) supaya kesalahan ketahuan sebelum dikirim. (127 baris) | 1 | api.ts, dom.ts, i18n.ts, types.ts, ui.ts | VERIFIED |

## `server/ads/providers/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `AdProviderAdapter.ts` | TypeScript | 2.1 KB | AdProviderAdapter: abstraksi jaringan iklan pihak ketiga, supaya backend tidak bergantung pada satu vendor. Adapter berjalan HANYA di backend: kredensial tidak pernah sampai ke game/browser. Belum ada provider sungguhan  (57 baris) | 3 | types.ts | VERIFIED |
| `MockAdProvider.ts` | TypeScript | 3.8 KB | MockAdProvider: provider tiruan untuk pengujian. Memakai materi DEMO fiktif di public/ads-demo. - Selalu ditandai demo; dashboard memberi label "DEMO DATA". - TIDAK menghasilkan pendapatan dan TIDAK pernah mengonfirmasi  (99 baris) | 2 | types.ts, validate.ts, AdProviderAdapter.ts | VERIFIED |
| `registry.ts` | TypeScript | 0.5 KB | Daftar adapter provider yang tersedia. Milestone 4 menambah adapter nyata di sini SETELAH provider diverifikasi (dokumentasi resmi, kebijakan iklan dalam game, kredensial resmi). (15 baris) | 1 | AdProviderAdapter.ts, MockAdProvider.ts | VERIFIED |

## `src/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `main.ts` | TypeScript | 6.1 KB |  (136 baris) | 0 | main.css, adRuntime.ts, gameConfig.ts, graphicsSettings.ts, motionSettings.ts, GameContext.ts, AngkringanScene.ts, BootScene.ts | VERIFIED |

## `src/ads/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `AdAnalytics.ts` | TypeScript | 4.4 KB | AdAnalytics (sisi game): catatan DIAGNOSTIK, bukan impresi berbayar. Empat lapisan data sengaja dipisah (lihat docs/ADS.md): 1. render     — materi dipasang di billboard (dicatat di sini, sekali per penayangan) 2. visibi (123 baris) | 3 | SaveSystem.ts | VERIFIED |
| `AdCache.ts` | TypeScript | 6.5 KB | AdCache: menyimpan file materi iklan yang SUDAH divalidasi, terpisah dari save pemain. - Isi file di Cache Storage browser (atau memori bila tidak tersedia); indeks kecil di localStorage dengan kunci sendiri ("ja_ad_cach (180 baris) | 3 | SaveSystem.ts, shear.ts, AdTypes.ts | VERIFIED |
| `AdFallback.ts` | TypeScript | 1.6 KB | Placeholder dekoratif untuk area iklan bila tidak ada materi iklan yang valid (Milestone 1: selalu; Milestone 2: saat offline / iklan gagal / cache kosong). Murni. Placeholder adalah iklan fiktif kampung yang digambar di (31 baris) | 4 | random.ts, billboardTypes.ts | VERIFIED |
| `AdManager.ts` | TypeScript | 14.0 KB | AdManager: mengatur alur iklan dinamis tanpa pernah menahan permainan. 1. minta konfigurasi ke sumber iklan (latar belakang, setelah dunia game tampil) 2. validasi metadata (AdValidator)   3. unduh gambar yang dibutuhkan (335 baris) | 3 | SaveSystem.ts, AdAnalytics.ts, AdCache.ts, AdNetworkAdapter.ts, AdRotation.ts, AdTypes.ts, AdValidator.ts, shear.ts | VERIFIED |
| `AdNetworkAdapter.ts` | TypeScript | 6.0 KB | AdNetworkAdapter: cara game mengambil konfigurasi & file materi iklan lewat jaringan. Milestone 2 memakai satu sumber HTTP (`HttpAdSource`): GET konfigurasi (JSON) lalu GET tiap gambar. Sumbernya backend iklan (Milestone (153 baris) | 3 | AdTypes.ts | VERIFIED |
| `AdRotation.ts` | TypeScript | 3.7 KB | AdRotation: memilih materi untuk tiap billboard dan kapan berganti. Murni (waktu dimasukkan dari luar). - Hanya materi yang kampanyenya aktif, slotnya cocok, dan gambarnya SUDAH siap (ada di cache). - Urutan: prioritas t (76 baris) | 2 | random.ts, AdTypes.ts, AdValidator.ts | VERIFIED |
| `adRuntime.ts` | TypeScript | 2.1 KB | Satu AdManager untuk seluruh sesi game (bertahan saat peta dimuat ulang / pindah lokasi). Sumber iklan: - VITE_ADS_CONFIG_URL (variabel build) → backend iklan (Milestone 3). Kosong = sistem iklan mati. - ?adsdemo di alam (53 baris) | 2 | AdAnalytics.ts, AdCache.ts, AdManager.ts, AdNetworkAdapter.ts | VERIFIED |
| `AdTypes.ts` | TypeScript | 2.8 KB | Bentuk data iklan yang diterima game dari sumber iklan (backend Milestone 3 / sumber demo lokal). Semua data dari luar divalidasi dulu oleh AdValidator sebelum dipakai. (68 baris) | 6 | billboardTypes.ts | VERIFIED |
| `AdValidator.ts` | TypeScript | 12.7 KB | AdValidator: validasi semua data iklan dari luar. Murni (tanpa DOM), mudah dites. - Respons konfigurasi: tipe, batas angka aman (interval, TTL, ukuran, timeout), daftar materi. - Metadata materi: id, slot & rasio, URL (h (235 baris) | 4 | billboardTypes.ts, AdTypes.ts | VERIFIED |
| `AdVisibility.ts` | TypeScript | 1.0 KB | Ukuran keterlihatan billboard di layar. Murni. Milestone 1: dipakai untuk tidak menggambar area iklan yang di luar kamera. Milestone 2: dipakai untuk diagnostik keterlihatan (bukan bukti impresi berbayar). (26 baris) | 3 |  | VERIFIED |
| `imageScale.ts` | TypeScript | 1.9 KB | Perkecil gambar materi iklan ke ukuran area iklan billboard (mis. 1200×600 → 96×48). Murni. Memakai rata-rata luas (box filter): setiap piksel hasil = rata-rata piksel asli yang tertutupinya. Ini memperkecil sekali saat  (50 baris) | 2 | shear.ts | VERIFIED |

## `src/ads/billboard/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `BillboardConfig.ts` | TypeScript | 5.9 KB | Konfigurasi iklan per billboard (blok `ad` pada objek billboard di JSON peta) + katalog Ad Slot. Murni dan tervalidasi; dipakai parseMapData, editor peta, dan BillboardManager. Contoh di src/data/maps/&lt;peta>.json: { "typ (124 baris) | 7 | adSlots.json, billboardTypes.ts | VERIFIED |
| `BillboardManager.ts` | TypeScript | 3.7 KB | BillboardManager: daftar billboard pada peta yang sedang dimuat beserta status iklannya. Murni (tanpa Phaser). Sumber data = objek billboard di JSON peta (src/data/maps). Konfigurasi iklan tidak disimpan di save pemain,  (101 baris) | 3 | MapData.ts, objectTypes.ts, AdFallback.ts, AdVisibility.ts, BillboardConfig.ts, billboardTypes.ts | VERIFIED |
| `BillboardRenderer.ts` | TypeScript | 9.0 KB | BillboardRenderer: menggambar isi area iklan di atas sprite billboard (bingkai digambar WorldBuilder sebagai objek peta biasa, jadi depth sorting & alas mengikuti sistem yang sudah ada). - Gambar datar (placeholder, atau (200 baris) | 1 | graphicsSettings.ts, TextureFactory.ts, IsoMath.ts, depth.ts, objectTypes.ts, AdManager.ts, AdVisibility.ts, BillboardManager.ts | VERIFIED |
| `billboardTypes.ts` | TypeScript | 4.3 KB | Jenis billboard iklan. Murni (tanpa Phaser) supaya bisa dipakai game, editor peta, dan test. Setiap billboard adalah objek peta biasa (src/world/objectTypes.ts) dengan blok `ad` tambahan, jadi depth sorting, alas, editor (93 baris) | 16 | objectTypes.ts | VERIFIED |
| `placement.ts` | TypeScript | 5.4 KB | Pemeriksaan penempatan billboard pada peta. Murni; dipakai tab Cek editor peta dan test. Billboard adalah objek panjang & tinggi. Urutan gambar objek memakai titik tengah alas, jadi karakter yang lewat di dekat ujung bil (118 baris) | 3 | IsoMath.ts, seating.ts, MapData.ts, objectTypes.ts, billboardTypes.ts | VERIFIED |
| `shear.ts` | TypeScript | 3.0 KB | Geser (shear) gambar iklan datar agar menempel pada muka billboard isometrik 2:1. Murni (tanpa DOM/Phaser): bekerja pada buffer RGBA. Rumusnya sama persis dengan tools/pixel-art/billboards.py (shear_top) sehingga gambar  (82 baris) | 8 |  | VERIFIED |

## `src/analytics/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `analytics.ts` | TypeScript | 4.2 KB | Berisi: analyticsAvailable, analyticsEnabled, setAnalyticsEnabled, track, initAnalytics (110 baris) | 2 | gameConfig.ts, GameContext.ts | VERIFIED |

## `src/assets/art/buildings/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `campus.json` | JSON (data) | 3.3 KB |  |  |  | LISTED |
| `campus.png` | Gambar PNG | 31.2 KB |  |  |  | BINARY |
| `houses.json` | JSON (data) | 2.5 KB |  |  |  | LISTED |
| `houses.png` | Gambar PNG | 19.4 KB |  |  |  | BINARY |
| `rides.json` | JSON (data) | 4.8 KB |  |  |  | LISTED |
| `rides.png` | Gambar PNG | 17.4 KB |  |  |  | BINARY |
| `shops.json` | JSON (data) | 2.4 KB |  |  |  | LISTED |
| `shops.png` | Gambar PNG | 22.4 KB |  |  |  | BINARY |
| `stadium.json` | JSON (data) | 1.0 KB |  |  |  | LISTED |
| `stadium.png` | Gambar PNG | 12.0 KB |  |  |  | BINARY |
| `stalls.json` | JSON (data) | 1.5 KB |  |  |  | LISTED |
| `stalls.png` | Gambar PNG | 11.6 KB |  |  |  | BINARY |
| `station.json` | JSON (data) | 1.0 KB |  |  |  | LISTED |
| `station.png` | Gambar PNG | 11.3 KB |  |  |  | BINARY |

## `src/assets/art/characters/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `cats.json` | JSON (data) | 3.4 KB |  |  |  | LISTED |
| `cats.png` | Gambar PNG | 8.4 KB |  |  |  | BINARY |
| `challenge.json` | JSON (data) | 6.9 KB |  |  |  | LISTED |
| `challenge.png` | Gambar PNG | 15.3 KB |  |  |  | BINARY |
| `customers.json` | JSON (data) | 24.7 KB |  |  |  | LISTED |
| `customers.png` | Gambar PNG | 38.3 KB |  |  |  | BINARY |
| `named.json` | JSON (data) | 9.4 KB |  |  |  | LISTED |
| `named.png` | Gambar PNG | 17.4 KB |  |  |  | BINARY |
| `player.json` | JSON (data) | 4.4 KB |  |  |  | LISTED |
| `player.png` | Gambar PNG | 15.5 KB |  |  |  | BINARY |

## `src/assets/art/fx/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `icons.json` | JSON (data) | 4.4 KB |  |  |  | LISTED |
| `icons.png` | Gambar PNG | 15.2 KB |  |  |  | BINARY |

## `src/assets/art/props/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `ad_placeholders.json` | JSON (data) | 4.2 KB |  |  |  | LISTED |
| `ad_placeholders.png` | Gambar PNG | 9.8 KB |  |  |  | BINARY |
| `bench.json` | JSON (data) | 1.2 KB |  |  |  | LISTED |
| `bench.png` | Gambar PNG | 9.9 KB |  |  |  | BINARY |
| `billboards.json` | JSON (data) | 7.2 KB |  |  |  | LISTED |
| `billboards.png` | Gambar PNG | 12.9 KB |  |  |  | BINARY |
| `canopy.json` | JSON (data) | 1.3 KB |  |  |  | LISTED |
| `canopy.png` | Gambar PNG | 9.2 KB |  |  |  | BINARY |
| `cart.json` | JSON (data) | 1.6 KB |  |  |  | LISTED |
| `cart.png` | Gambar PNG | 16.6 KB |  |  |  | BINARY |
| `decor.json` | JSON (data) | 1.5 KB |  |  |  | LISTED |
| `decor.png` | Gambar PNG | 17.9 KB |  |  |  | BINARY |
| `low_table.json` | JSON (data) | 0.4 KB |  |  |  | LISTED |
| `low_table.png` | Gambar PNG | 6.4 KB |  |  |  | BINARY |
| `mat.json` | JSON (data) | 0.3 KB |  |  |  | LISTED |
| `mat.png` | Gambar PNG | 6.3 KB |  |  |  | BINARY |
| `poles.json` | JSON (data) | 1.0 KB |  |  |  | LISTED |
| `poles.png` | Gambar PNG | 1.6 KB |  |  |  | BINARY |
| `stove.json` | JSON (data) | 1.0 KB |  |  |  | LISTED |
| `stove.png` | Gambar PNG | 7.4 KB |  |  |  | BINARY |
| `street.json` | JSON (data) | 1.5 KB |  |  |  | LISTED |
| `street.png` | Gambar PNG | 11.1 KB |  |  |  | BINARY |
| `trees.json` | JSON (data) | 0.4 KB |  |  |  | LISTED |
| `trees.png` | Gambar PNG | 2.9 KB |  |  |  | BINARY |
| `upgrades.json` | JSON (data) | 2.8 KB |  |  |  | LISTED |
| `upgrades.png` | Gambar PNG | 14.8 KB |  |  |  | BINARY |

## `src/assets/art/terrain/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `tiles.json` | JSON (data) | 1.7 KB |  |  |  | LISTED |
| `tiles.png` | Gambar PNG | 8.7 KB |  |  |  | BINARY |

## `src/assets/art/vehicles/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `vehicles.json` | JSON (data) | 0.6 KB |  |  |  | LISTED |
| `vehicles.png` | Gambar PNG | 5.8 KB |  |  |  | BINARY |

## `src/assets/atlas/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `buildings.json` | JSON (data) | 9.3 KB |  |  |  | LISTED |
| `buildings.png` | Gambar PNG | 89.1 KB |  |  |  | BINARY |
| `characters.json` | JSON (data) | 54.2 KB |  |  |  | LISTED |
| `characters.png` | Gambar PNG | 40.1 KB |  |  |  | BINARY |
| `fx.json` | JSON (data) | 4.2 KB |  |  |  | LISTED |
| `fx.png` | Gambar PNG | 5.7 KB |  |  |  | BINARY |
| `props.json` | JSON (data) | 17.9 KB |  |  |  | LISTED |
| `props.png` | Gambar PNG | 62.2 KB |  |  |  | BINARY |
| `terrain.json` | JSON (data) | 1.7 KB |  |  |  | LISTED |
| `terrain.png` | Gambar PNG | 2.2 KB |  |  |  | BINARY |
| `vehicles.json` | JSON (data) | 0.5 KB |  |  |  | LISTED |
| `vehicles.png` | Gambar PNG | 3.3 KB |  |  |  | BINARY |

## `src/assets/audio/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `jangkrik.mp3` | Audio MP3 | 21.8 KB |  |  |  | BINARY |

## `src/assets/palette/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `cozy-night.gpl` | Palet GIMP | 1.6 KB |  |  |  | LISTED |
| `cozy-night.json` | JSON (data) | 6.0 KB |  |  |  | LISTED |

## `src/audio/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `AudioSettings.ts` | TypeScript | 1.3 KB | Pengaturan audio disimpan terpisah dari save permainan (berlaku juga di menu utama). (44 baris) | 3 |  | VERIFIED |
| `AudioSystem.ts` | TypeScript | 12.1 KB | Berisi: AUDIO_REGISTRY_KEY, AudioSystem (310 baris) | 6 | music.ts, jangkrik.mp3?url, AudioSettings.ts | VERIFIED |
| `music.ts` | TypeScript | 1.8 KB | Musik latar prosedural bernuansa gamelan/keroncong malam: tangga nada pelog-ish, pola bonang + gong + bas petik. Data murni (diuji). (51 baris) | 2 |  | VERIFIED |
| `SoundDirector.ts` | TypeScript | 2.1 KB | Berisi: soundsForChange, attachSoundDirector (45 baris) | 2 | GameContext.ts, GameState.ts, AudioSystem.ts | VERIFIED |

## `src/cloud/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `CloudSync.ts` | TypeScript | 14.3 KB | Berisi: scoreFromSave, usernameProblem, CloudSync (355 baris) | 6 | gameConfig.ts, GameContext.ts, SaveSystem.ts, UIManager.ts, formatting.ts, config.ts, saveSeal.ts, firebase.ts | VERIFIED |
| `config.ts` | TypeScript | 0.6 KB | Konfigurasi Firebase dari variabel build (VITE_FIREBASE_*). Kosong = fitur akun disembunyikan. (13 baris) | 2 |  | VERIFIED |
| `firebase.ts` | TypeScript | 7.4 KB | Firebase (dimuat hanya saat dibutuhkan, lewat import dinamis) — login Google / email dan penyimpanan save di Firestore: koleksi `saves`, dokumen = uid pemain. (186 baris) | 2 | config.ts, i18n.ts | VERIFIED |

## `src/config/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `balanceConfig.ts` | TypeScript | 1.7 KB | Berisi: BALANCE_CONFIG, WEATHER_LABELS (49 baris) | 8 | GameState.ts, i18n.ts | VERIFIED |
| `demandConfig.ts` | TypeScript | 1.0 KB | Balancing permintaan & penjualan (Stage 3). (31 baris) | 5 |  | VERIFIED |
| `economyConfig.ts` | TypeScript | 0.5 KB | Konfigurasi ekonomi. Harga dasar bahan & harga jual resep ada di src/data/ingredients.json dan src/data/recipes.json. (18 baris) | 6 |  | VERIFIED |
| `gameConfig.ts` | TypeScript | 2.3 KB | Konfigurasi umum game: identitas, tampilan, kalender, kamera. Semua angka yang memengaruhi gameplay ada di file config, bukan di UI/scene. (67 baris) | 24 | i18n.ts | VERIFIED |
| `graphicsSettings.ts` | TypeScript | 2.0 KB | Kualitas grafis. "hemat" untuk ponsel lemah: dibatasi 30 FPS, peta cahaya resolusi setengah & diperbarui lebih jarang, partikel hujan lebih sedikit. "auto" memilih sendiri dari kemampuan perangkat. (66 baris) | 6 |  | VERIFIED |
| `motionSettings.ts` | TypeScript | 2.7 KB | Pengaturan Animasi (0.23.0): Normal / Minimal / Kurangi gerak. Bawaan mengikuti `prefers-reduced-motion` perangkat. Disimpan per perangkat di LocalStorage (tidak masuk save). Animasi gameplay (pelanggan berjalan, melayan (76 baris) | 11 |  | VERIFIED |
| `uiSettings.ts` | TypeScript | 0.7 KB | Pengaturan tampilan per perangkat (LocalStorage), terpisah dari save permainan. (28 baris) | 2 |  | VERIFIED |

## `src/core/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `EventBus.ts` | TypeScript | 2.1 KB | Event bus bertipe (tanpa ketergantungan Phaser) untuk komunikasi antar-modul. Sistem gameplay, UI, dan scene saling bicara lewat event, bukan saling import. (67 baris) | 7 |  | VERIFIED |
| `GameContext.ts` | TypeScript | 5.4 KB | Berisi: GameContext, CONTEXT_REGISTRY_KEY (134 baris) | 35 | AchievementSystem.ts, formatting.ts, catalog.ts, GameActions.ts, BranchSystem.ts, SaveSystem.ts, EventBus.ts, GameEvents.ts | VERIFIED |
| `GameEvents.ts` | TypeScript | 2.3 KB |  (58 baris) | 10 | GameState.ts, GameActions.ts | VERIFIED |
| `GameState.ts` | TypeScript | 25.7 KB | Berisi: WEATHER_KINDS, GAME_PHASES, emptyOnlineDay, createBranchesState, createOnlineState, createStoryState (737 baris) | 83 | locations.ts, balanceConfig.ts, economyConfig.ts, gameConfig.ts, catalog.ts, story.ts, branches.ts | VERIFIED |
| `GameStore.ts` | TypeScript | 1.5 KB | Berisi: GameStore (54 baris) | 3 | EventBus.ts, GameEvents.ts, GameState.ts | VERIFIED |
| `keys.ts` | TypeScript | 0.6 KB | Fokus sedang di kotak teks: semua tombol milik kotak itu. (13 baris) | 3 |  | VERIFIED |

## `src/data/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `adSlots.json` | JSON (data) | 0.5 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `advertising.json` | JSON (data) | 1.1 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `allies.json` | JSON (data) | 4.0 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `branches.json` | JSON (data) | 0.8 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `branches.ts` | TypeScript | 2.5 KB | Berisi: BRANCH_SLOTS, BRANCH_RULES, BRANCH_UPGRADES, WAGE_PLANS, STAFF_RULES, MAX_BRANCHES (72 baris) | 9 | branches.json, branchUpgrades.json, branchStaff.json, i18n.ts | VERIFIED |
| `branchStaff.json` | JSON (data) | 0.7 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `branchUpgrades.json` | JSON (data) | 1.1 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `catalog.ts` | TypeScript | 7.7 KB | Berisi: ICON_SHAPES, parseCatalog, CATALOG (158 baris) | 56 | ingredients.json, recipes.json, i18n.ts | VERIFIED |
| `challengeEvents.json` | JSON (data) | 0.9 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `challenges.ts` | TypeScript | 3.5 KB | Berisi: FAME_TIERS, CHALLENGE_CONFIG, ALLIES, allyById, allyOfKind, isAlly (95 baris) | 12 | challengeEvents.json, allies.json, i18n.ts, story.ts, GameState.ts | VERIFIED |
| `changelog.ts` | TypeScript | 23.5 KB | Riwayat pembaruan game, terbaru di atas. Entri pertama HARUS sama dengan GAME_CONFIG.version (dicek oleh test) — panel changelog muncul otomatis sekali tiap kali versi ini berubah. (405 baris) | 3 | i18n.ts, changelog.ts | VERIFIED |
| `customers.json` | JSON (data) | 7.1 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 2 |  | LISTED |
| `customers.ts` | TypeScript | 3.9 KB | Berisi: parseCustomerTypes, CUSTOMER_TYPES (92 baris) | 14 | customers.json, catalog.ts, i18n.ts | VERIFIED |
| `customObjects.json` | JSON (data) | 0.0 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `deliveryModes.json` | JSON (data) | 1.1 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `events.json` | JSON (data) | 6.3 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `events.ts` | TypeScript | 2.2 KB | Berisi: parseEvents, EVENT_CHANCE, EVENTS, eventById (54 baris) | 17 | events.json, i18n.ts | VERIFIED |
| `ingredients.json` | JSON (data) | 9.2 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 2 |  | LISTED |
| `locations.json` | JSON (data) | 9.3 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 3 |  | LISTED |
| `locations.ts` | TypeScript | 3.3 KB | Berisi: parseLocations, ALL_LOCATIONS, LOCATIONS, DEFAULT_LOCATION, locationById (78 baris) | 18 | locations.json, maps.ts, i18n.ts | VERIFIED |
| `namedCustomers.json` | JSON (data) | 5.7 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `news.json` | JSON (data) | 15.8 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `npc.ts` | TypeScript | 3.8 KB | Berisi: PERSONALITIES, RESIDENTS, DIALOGUES, residentDef, dialogueDef (95 baris) | 3 | npcResidents.json, npcDialogue.json, i18n.ts | VERIFIED |
| `npcDialogue.json` | JSON (data) | 55.7 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `npcResidents.json` | JSON (data) | 6.0 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `online.ts` | TypeScript | 4.3 KB | Berisi: DELIVERY_MODES, ONLINE_RULES, modeById, AREAS, BUYER_NAMES, BUYER_PROFILES (118 baris) | 7 | deliveryModes.json, onlineEvents.json, onlineOrders.json, GameState.ts, catalog.ts, i18n.ts | VERIFIED |
| `onlineEvents.json` | JSON (data) | 1.1 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `onlineOrders.json` | JSON (data) | 1.7 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `recipes.json` | JSON (data) | 15.2 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 2 |  | LISTED |
| `story.ts` | TypeScript | 6.5 KB | Berisi: NAMED_CUSTOMERS, namedById, NEWS, newsById, CHOICES, ENDINGS (163 baris) | 15 | storyChapters.json, namedCustomers.json, news.json, i18n.ts, challenges.ts | VERIFIED |
| `storyChapters.json` | JSON (data) | 4.9 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 1 |  | LISTED |
| `upgrades.json` | JSON (data) | 13.1 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 4 |  | LISTED |

## `src/data/maps/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `dekat-mabes.json` | JSON (data) | 15.5 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 0 |  | LISTED |
| `dekat-rsj.json` | JSON (data) | 16.2 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 0 |  | LISTED |
| `dekat-stadion-bola.json` | JSON (data) | 16.4 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 0 |  | LISTED |
| `kampus.json` | JSON (data) | 16.3 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 0 |  | LISTED |
| `main-street.json` | JSON (data) | 16.1 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 5 |  | LISTED |
| `pasar-malam.json` | JSON (data) | 15.9 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 0 |  | LISTED |
| `pasar.json` | JSON (data) | 16.5 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 0 |  | LISTED |
| `stasiun.json` | JSON (data) | 16.2 KB | Data permainan (lihat 09_DATA_STRUCTURE.md) | 0 |  | LISTED |

## `src/graphics/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `color.ts` | TypeScript | 1.6 KB | Utilitas warna 0xRRGGBB. (46 baris) | 15 |  | VERIFIED |
| `customArt.ts` | TypeScript | 3.7 KB | Tekstur objek kustom (PNG dari editor peta). Gambar dimuat lewat loader Phaser, lalu dipotong per frame dan didaftarkan dengan kunci yang sama seperti aset prosedural: obj_&lt;id>_default      frame pertama (gambar diam) ob (88 baris) | 2 | objectTypes.ts, customObjects.ts, PixelCanvas.ts, TextureFactory.ts, types.ts | VERIFIED |
| `IsoPainter.ts` | TypeScript | 8.6 KB | Berisi: boxColors, IsoPainter, OUTLINE_COLOR, paintIsoSprite (249 baris) | 4 | color.ts, PixelCanvas.ts, pixelFont.ts, IsoMath.ts, random.ts | VERIFIED |
| `palette.ts` | TypeScript | 1.3 KB | Palet warna hangat khas angkringan malam. Semua aset prosedural memakai palet ini. (68 baris) | 6 |  | VERIFIED |
| `PixelCanvas.ts` | TypeScript | 8.8 KB | Berisi: PixelCanvas (257 baris) | 14 | color.ts, IsoMath.ts | VERIFIED |
| `pixelFont.ts` | TypeScript | 3.0 KB | Font pixel 5 piksel tinggi buatan sendiri, untuk papan nama, spanduk, dan judul. Lebar huruf bervariasi (M, N, W lebih lebar) agar mudah dibaca. (86 baris) | 4 |  | VERIFIED |
| `TextureFactory.ts` | TypeScript | 5.7 KB | Berisi: registerArt, registerAtlasSprite, registerGround, hasArt, getArtInfo, artHeightAboveAnchor (147 baris) | 11 | types.ts, ground.ts, PixelCanvas.ts | VERIFIED |

## `src/graphics/art/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `catalog.ts` | TypeScript | 2.6 KB | Berisi: ART_JOBS (53 baris) | 4 | characters.ts, customers.ts, effects.ts, props.ts, structures.ts, types.ts | VERIFIED |
| `characters.ts` | TypeScript | 1.8 KB | Berisi: paintSellerFrames (74 baris) | 1 | objectTypes.ts, color.ts, PixelCanvas.ts, palette.ts, types.ts | VERIFIED |
| `customers.ts` | TypeScript | 8.9 KB | Berisi: CUSTOMER_FRAMES, customerTextureKey, paintCustomers, CHALLENGE_LOOKS, paintChallengeFolk, challengePortrait (192 baris) | 7 | customers.ts, catalog.ts, story.ts, challenges.ts, color.ts, PixelCanvas.ts, itemIcons.ts, types.ts | VERIFIED |
| `effects.ts` | TypeScript | 2.8 KB | Berisi: FX_KEYS, LIGHT_TEXTURE_SIZE, paintEffects (82 baris) | 5 | PixelCanvas.ts, types.ts | VERIFIED |
| `ground.ts` | TypeScript | 7.8 KB | Berisi: GROUND_BASE_DEPTH, bakeGround (202 baris) | 5 | IsoMath.ts, MapData.ts, terrain.ts, random.ts, color.ts, PixelCanvas.ts, palette.ts | VERIFIED |
| `groundHd.ts` | TypeScript | 6.2 KB | Lantai peta pixel art baru (density 2). Ubin digambar tangan di src/assets/art/terrain/tiles.png; fungsi ini hanya menyusunnya sesuai data peta (pilih varian, tempel marka jalan, tutup sisi tegak). Murni (tanpa Phaser) s (148 baris) | 2 | cozy-night.json, atlas.ts, MapData.ts, terrain.ts, random.ts, PixelCanvas.ts, ground.ts | VERIFIED |
| `helpers.ts` | TypeScript | 3.2 KB | Berisi: foliageBlob, kettle, glassBox, tones (69 baris) | 2 | random.ts, color.ts, IsoPainter.ts, PixelCanvas.ts, palette.ts | VERIFIED |
| `itemIcons.ts` | TypeScript | 6.0 KB | Berisi: parseHex, drawItemIcon (179 baris) | 2 | catalog.ts, color.ts, PixelCanvas.ts | VERIFIED |
| `props.ts` | TypeScript | 21.6 KB | Berisi: CART_STYLES, paintCart, paintCanopy, paintStove, paintStoveFireFrames, paintBenches (520 baris) | 3 | pixelFont.ts, objectTypes.ts, random.ts, color.ts, IsoPainter.ts, palette.ts, helpers.ts, types.ts | VERIFIED |
| `structures.ts` | TypeScript | 27.4 KB | Berisi: paintHouses, paintShops, paintPosRonda, paintStreetLamp, paintPowerPole, paintTrees (551 baris) | 1 | objectTypes.ts, random.ts, color.ts, IsoPainter.ts, palette.ts, helpers.ts, types.ts | VERIFIED |
| `types.ts` | TypeScript | 1.3 KB |  (43 baris) | 11 | IsoPainter.ts, color.ts, shear.ts | VERIFIED |

## `src/graphics/assets/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `atlas.ts` | TypeScript | 6.4 KB | Format atlas sprite pixel art (hasil `npm run assets:pack`). Murni data, tanpa Phaser, supaya bisa divalidasi di test Node. Satu atlas = satu PNG + satu JSON per grup (characters, props, terrain). - frames:     nama fram (131 baris) | 5 | shear.ts | VERIFIED |
| `AtlasLoader.ts` | TypeScript | 5.0 KB | Memuat atlas pixel art (src/assets/atlas) ke Phaser: frame, sprite berkunci, animasi, dan lantai peta. Atlas yang belum ada atau rusak tidak menghentikan game: aset lama tetap dipakai sebagai cadangan. (117 baris) | 6 | MapData.ts, groundHd.ts, TextureFactory.ts, atlas.ts, types.ts | VERIFIED |

## `src/i18n/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `i18n.ts` | TypeScript | 7.4 KB | Bahasa permainan: Indonesia (bawaan) atau Inggris. Teks pemain ditulis dalam bahasa Indonesia dan dibungkus `tr('…')`. Teks Indonesia itu sekaligus kunci kamus: di mode Inggris `tr` mencari terjemahannya di `en/strings.t (183 baris) | 87 | strings.ts | VERIFIED |

## `src/i18n/en/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `changelog.ts` | TypeScript | 22.8 KB | Catatan pembaruan versi Inggris, per versi. Jumlah & urutan poin harus sama dengan `src/data/changelog.ts` (dicek oleh tests/i18n.test.ts). Tambah entri di sini setiap naik versi. (347 baris) | 2 |  | VERIFIED |
| `strings.ts` | TypeScript | 129.1 KB | Terjemahan bahasa Inggris untuk teks `tr('…')`. Kunci = teks Indonesia persis seperti di kode. Placeholder {nama} harus sama dengan teks aslinya (dicek oleh tests/i18n.test.ts). Entri bentuk { one, other, count } dipakai (1703 baris) | 2 |  | VERIFIED |

## `src/i18n/en/data/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `advertising.json` | JSON (data) | 0.8 KB |  |  |  | LISTED |
| `allies.json` | JSON (data) | 3.2 KB |  |  |  | LISTED |
| `branches.json` | JSON (data) | 0.1 KB |  |  |  | LISTED |
| `branchStaff.json` | JSON (data) | 0.4 KB |  |  |  | LISTED |
| `branchUpgrades.json` | JSON (data) | 0.7 KB |  |  |  | LISTED |
| `customers.json` | JSON (data) | 0.3 KB |  |  |  | LISTED |
| `deliveryModes.json` | JSON (data) | 0.5 KB |  |  |  | LISTED |
| `events.json` | JSON (data) | 2.9 KB |  |  |  | LISTED |
| `ingredients.json` | JSON (data) | 2.9 KB |  |  |  | LISTED |
| `locations.json` | JSON (data) | 4.4 KB |  |  |  | LISTED |
| `namedCustomers.json` | JSON (data) | 4.7 KB |  |  |  | LISTED |
| `news.json` | JSON (data) | 14.6 KB |  |  |  | LISTED |
| `npcDialogue.json` | JSON (data) | 38.5 KB |  |  |  | LISTED |
| `npcResidents.json` | JSON (data) | 3.0 KB |  |  |  | LISTED |
| `onlineEvents.json` | JSON (data) | 0.6 KB |  |  |  | LISTED |
| `onlineOrders.json` | JSON (data) | 0.9 KB |  |  |  | LISTED |
| `recipes.json` | JSON (data) | 1.7 KB |  |  |  | LISTED |
| `storyChapters.json` | JSON (data) | 4.7 KB |  |  |  | LISTED |
| `upgrades.json` | JSON (data) | 5.0 KB |  |  |  | LISTED |

## `src/iso/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `IsoMath.ts` | TypeScript | 2.6 KB | Matematika proyeksi isometrik 2:1. Koordinat ubin (tile): x ke kanan-bawah layar, y ke kiri-bawah layar. Ubin (i, j) menempati area [i, i+1] × [j, j+1]. Titik puncak (atas) ubin (0,0) berada di koordinat dunia (0, 0). Un (81 baris) | 29 |  | VERIFIED |

## `src/pwa/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `pwa.ts` | TypeScript | 6.3 KB | Dukungan PWA (Progressive Web App): - mendaftarkan service worker → game bisa dimainkan offline & di-install ke layar utama; - menangkap prompt "Install" Chrome/Edge/Android supaya bisa dipicu dari tombol di menu utama;  (165 baris) | 2 | i18n.ts | VERIFIED |

## `src/scenes/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `AngkringanScene.ts` | TypeScript | 20.4 KB | Berisi: AngkringanScene (449 baris) | 1 | motionSettings.ts, BranchPanel.ts, LocationPanel.ts, GameEvents.ts, BankPanel.ts, AchievementsPanel.ts, EventInfo.ts, GuidePanel.ts | VERIFIED |
| `BootScene.ts` | TypeScript | 0.5 KB | Berisi: BootScene (19 baris) | 1 | sceneKeys.ts | VERIFIED |
| `LoadingScene.ts` | TypeScript | 3.6 KB | Berisi: LoadingScene (90 baris) | 1 | gameConfig.ts, catalog.ts, effects.ts, customArt.ts, TextureFactory.ts, AtlasLoader.ts, maps.ts, WorldBuilder.ts | VERIFIED |
| `MainMenuScene.ts` | TypeScript | 4.6 KB | Berisi: MainMenuScene (121 baris) | 1 | AccountPanel.ts, analytics.ts, AudioSettingsPanel.ts, gameConfig.ts, MainMenuUI.ts, CameraController.ts, LightingSystem.ts, maps.ts | VERIFIED |
| `sceneKeys.ts` | TypeScript | 1.3 KB | Berisi: SCENES, getContext, getUI, getAudio (34 baris) | 5 | AudioSystem.ts, GameContext.ts, UIManager.ts | VERIFIED |

## `src/styles/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `main.css` | CSS (gaya) | 107.4 KB |  |  |  | LISTED |

## `src/systems/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `AchievementSystem.ts` | TypeScript | 5.0 KB | Berisi: profitStreak, ACHIEVEMENTS, unlockAchievements, hasNewAchievement (68 baris) | 6 | GameState.ts, UpgradeSystem.ts, i18n.ts | VERIFIED |
| `AdvertisingSystem.ts` | TypeScript | 3.5 KB | Berisi: parseAds, ADS, adById, activeAdEffect, buyAd, cancelAd (84 baris) | 7 | advertising.json, GameState.ts, rules.ts, i18n.ts | VERIFIED |
| `BankSystem.ts` | TypeScript | 7.2 KB | Berisi: BANK_RULES, depositBalance, loanOutstanding, maturityDay, openDeposit, withdrawDeposit (165 baris) | 5 | GameState.ts, formatting.ts, rules.ts, UpgradeSystem.ts, i18n.ts | VERIFIED |
| `BranchOnlineSystem.ts` | TypeScript | 7.4 KB | Berisi: branchReserve, branchOnlineAvailable, branchOnlineFee, branchSourcesUnlocked, branchOption, sourceOptions (152 baris) | 4 | GameState.ts, branches.ts, catalog.ts, online.ts, CourierSystem.ts, InventorySystem.ts, OnlineOrderSystem.ts, UpgradeSystem.ts | VERIFIED |
| `BranchStaffSystem.ts` | TypeScript | 4.4 KB | Berisi: staffPerformance, hireCost, hireStaff, contractFree, changeWagePlan, dismissStaff (90 baris) | 6 | GameState.ts, branches.ts, formatting.ts, random.ts, rules.ts, i18n.ts | VERIFIED |
| `BranchStatusSystem.ts` | TypeScript | 1.6 KB | Berisi: branchStockTotal, branchStatus, BRANCH_STATUS_LABEL, BRANCH_STATUS_TONE, branchNeedsAttention, anyBranchNeedsAttention (46 baris) | 5 | GameState.ts, InventorySystem.ts, i18n.ts | VERIFIED |
| `BranchSupplySystem.ts` | TypeScript | 3.2 KB | Berisi: shipFee, shelfBonus, shipToBranch (66 baris) | 4 | GameState.ts, branches.ts, catalog.ts, formatting.ts, InventorySystem.ts, BranchStaffSystem.ts, rules.ts, i18n.ts | VERIFIED |
| `BranchSystem.ts` | TypeScript | 12.6 KB | Berisi: occupiedLocations, freeLocations, canOpenBranch, openBranch, setBranchOpen, moveBranch (268 baris) | 7 | GameState.ts, branches.ts, catalog.ts, events.ts, locations.ts, formatting.ts, random.ts, BranchStatusSystem.ts | VERIFIED |
| `ChallengeEventSystem.ts` | TypeScript | 17.3 KB | Berisi: fameTier, tierOf, hasPetCat, yesterdayRevenue, ormasAmount, planChallengeDay (406 baris) | 7 | gameConfig.ts, GameState.ts, challenges.ts, catalog.ts, random.ts, PopularitySystem.ts, InventorySystem.ts, rules.ts | VERIFIED |
| `CookingSystem.ts` | TypeScript | 3.5 KB | Berisi: BASE_MAX_PORTIONS, maxPortionsPerOrder, prepareProducts (72 baris) | 8 | UpgradeSystem.ts, GameState.ts, catalog.ts, InventorySystem.ts, RecipeSystem.ts, rules.ts, i18n.ts | VERIFIED |
| `CourierSystem.ts` | TypeScript | 3.1 KB | Berisi: travelFactor, travelMinutes, hotMinutes, activeTrip, readyForCourier, shouldDispatch (64 baris) | 5 | GameState.ts, online.ts, UpgradeSystem.ts | VERIFIED |
| `DayCloseSystem.ts` | TypeScript | 7.9 KB | Berisi: BANKRUPT_AFTER_DAYS, closeDay (166 baris) | 12 | events.ts, BankSystem.ts, EventSystem.ts, LocationSystem.ts, economyConfig.ts, GameState.ts, catalog.ts, InventorySystem.ts | VERIFIED |
| `DemandSystem.ts` | TypeScript | 10.4 KB | Berisi: hourFactor, popularityFactor, NO_MODIFIERS, arrivalChancePerMinute, pickCustomerType, recipeAppeal (236 baris) | 12 | LocationSystem.ts, gameConfig.ts, demandConfig.ts, GameState.ts, PricingSystem.ts, UpgradeSystem.ts, WeatherSystem.ts, catalog.ts | VERIFIED |
| `EconomySystem.ts` | TypeScript | 5.2 KB | Berisi: ingredientPrice, priceTrend, unitCostOn, BASE_STORAGE, storageCapacity, storedUnits (115 baris) | 15 | EventSystem.ts, UpgradeSystem.ts, economyConfig.ts, GameState.ts, catalog.ts, random.ts, InventorySystem.ts, rules.ts | VERIFIED |
| `EventSystem.ts` | TypeScript | 3.9 KB | Berisi: eligibleEvents, rollEvent, eventPriceMultipliers, buyPriceFactor, deliverBulkOrder, reviewDelta (93 baris) | 9 | locations.ts, GameState.ts, catalog.ts, events.ts, calendar.ts, random.ts, InventorySystem.ts | VERIFIED |
| `GameActions.ts` | TypeScript | 24.1 KB | Berisi: GameActions (529 baris) | 3 | NpcSocialSystem.ts, LocationSystem.ts, locations.ts, BankSystem.ts, EventSystem.ts, events.ts, StorageSystem.ts, TutorialSystem.ts | VERIFIED |
| `InventorySystem.ts` | TypeScript | 3.4 KB | Berisi: totalQty, nearestExpiry, addStock, consumeStock, removeExpired (82 baris) | 42 | GameState.ts, rules.ts, i18n.ts | VERIFIED |
| `LocationSystem.ts` | TypeScript | 5.1 KB | Berisi: locationOf, weekdayOf, isWeekend, weekdayFactor, dayDemand, LATE_NIGHT_FROM (107 baris) | 15 | demandConfig.ts, GameState.ts, catalog.ts, formatting.ts, EventSystem.ts, rules.ts, locations.ts, events.ts | VERIFIED |
| `MinigameSystem.ts` | TypeScript | 7.5 KB | Berisi: HUM_PATTERNS, rhythmSetup, gradeTap, meterAfter, phoneSetup, contactOnlineChance (203 baris) | 4 | challenges.ts, random.ts | VERIFIED |
| `NpcSocialSystem.ts` | TypeScript | 7.6 KB | Berisi: NPC_RECENT_LIMIT, NPC_RESIDENT_LIMIT, residentFor, canChatState, dialogueFits, availableDialogues (150 baris) | 3 | GameState.ts, npc.ts, random.ts | VERIFIED |
| `OnlineEventSystem.ts` | TypeScript | 1.4 KB | Berisi: activeOnlineEvent, rollOnlineEvent (35 baris) | 6 | GameState.ts, online.ts, random.ts | VERIFIED |
| `OnlineOrderSystem.ts` | TypeScript | 20.7 KB | Berisi: RATING_MIN, RATING_MAX, LAST_ORDER_BEFORE_CLOSE, MAX_PENDING, dailyLimit, acceptedToday (452 baris) | 10 | BranchOnlineSystem.ts, gameConfig.ts, GameState.ts, catalog.ts, online.ts, formatting.ts, random.ts, CourierSystem.ts | VERIFIED |
| `PopularitySystem.ts` | TypeScript | 2.6 KB | Berisi: clampPopularity, getPopularityTier, popularityDelta, nextLoyalty (57 baris) | 8 | balanceConfig.ts, formatting.ts | VERIFIED |
| `PricingSystem.ts` | TypeScript | 3.9 KB | Berisi: PRICE_RULES, salePriceOf, onlinePriceOf, setOnlinePrice, priceRatio, priceAppealFactor (84 baris) | 12 | GameState.ts, catalog.ts, rules.ts, i18n.ts | VERIFIED |
| `RecipeSystem.ts` | TypeScript | 5.6 KB | Berisi: requirementsFor, aggregateRequirements, findShortages, maxPortions, estimatedPortionCost, isUnlockMet (142 baris) | 12 | UpgradeSystem.ts, GameState.ts, catalog.ts, formatting.ts, EconomySystem.ts, InventorySystem.ts, i18n.ts | VERIFIED |
| `rules.ts` | TypeScript | 0.3 KB | Kesalahan aturan permainan (bukan bug): ditampilkan ke pemain sebagai pesan. (12 baris) | 21 |  | VERIFIED |
| `SalesSimulation.ts` | TypeScript | 16.8 KB | Berisi: SIM_CONFIG, SalesSimulation, modifiersOf (458 baris) | 9 | LocationSystem.ts, UpgradeSystem.ts, demandConfig.ts, gameConfig.ts, GameState.ts, catalog.ts, customers.ts, IsoMath.ts | VERIFIED |
| `SalesSystem.ts` | TypeScript | 6.3 KB | Berisi: resolveOrder, applySale, applyWalkAway (148 baris) | 5 | demandConfig.ts, GameState.ts, catalog.ts, formatting.ts, random.ts, DemandSystem.ts, PricingSystem.ts, UpgradeSystem.ts | VERIFIED |
| `saveSeal.ts` | TypeScript | 1.3 KB | Segel save: tanda tangan sederhana supaya edit manual (LocalStorage, Firebase Console) ketahuan. Ini pengaman tanpa server — orang yang membongkar kode game masih bisa memalsukannya, tapi save yang diedit langsung akan d (29 baris) | 3 |  | VERIFIED |
| `SaveSystem.ts` | TypeScript | 11.7 KB | Berisi: SAVE_VERSION, SAVE_KEY, SaveError, migrateSave, sealIntact, SaveSystem (324 baris) | 24 | saveSeal.ts, GameState.ts, catalog.ts, i18n.ts | VERIFIED |
| `StorageSystem.ts` | TypeScript | 1.8 KB | Berisi: discardIngredient, recipesUsing (36 baris) | 3 | GameState.ts, catalog.ts, InventorySystem.ts, rules.ts, i18n.ts | VERIFIED |
| `StorySystem.ts` | TypeScript | 15.4 KB | Berisi: SUMMARY_AFTER_DAYS, STAGE_POINTS, HEART_POINTS, storyHearts, namedHearts, ENDING_AFTER_DAYS (402 baris) | 11 | GameState.ts, balanceConfig.ts, story.ts, formatting.ts, challenges.ts, random.ts, rules.ts, i18n.ts | VERIFIED |
| `TutorialSystem.ts` | TypeScript | 2.4 KB | Berisi: TUTORIAL_DONE, TUTORIAL_STEPS, advanceTutorial (58 baris) | 7 | GameState.ts, InventorySystem.ts, i18n.ts | VERIFIED |
| `UpgradeSystem.ts` | TypeScript | 9.1 KB | Berisi: UPGRADE_CATEGORIES, parseUpgrades, UPGRADES, upgradeById, totalEffects, effectsOf (173 baris) | 24 | upgrades.json, GameState.ts, formatting.ts, rules.ts, i18n.ts | VERIFIED |
| `WeatherSystem.ts` | TypeScript | 1.8 KB | Berisi: WEATHER_EFFECTS, WEATHER_WEIGHTS, RAIN_STREAK_CHANCE, weatherForDay (41 baris) | 8 | GameState.ts, random.ts, i18n.ts | VERIFIED |

## `src/systems/life/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `NavGrid.ts` | TypeScript | 16.3 KB | Berisi: NAV_CELL, NavGrid, stallPoints, occludedFraction, buildNavGrid (431 baris) | 6 | IsoMath.ts, MapData.ts, objectTypes.ts, terrain.ts, random.ts | VERIFIED |
| `PetBrain.ts` | TypeScript | 6.5 KB | Berisi: petWeights, PetBrain (188 baris) | 2 | IsoMath.ts, random.ts, NavGrid.ts | VERIFIED |
| `stations.ts` | TypeScript | 1.6 KB | Berisi: vendorStations (34 baris) | 2 | IsoMath.ts, MapData.ts, objectTypes.ts, NavGrid.ts, VendorBrain.ts | VERIFIED |
| `VendorBrain.ts` | TypeScript | 9.8 KB | Berisi: PRIORITY, VendorBrain, cookStyle (273 baris) | 4 | IsoMath.ts, facing.ts, random.ts, NavGrid.ts | VERIFIED |

## `src/ui/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `AccountPanel.ts` | TypeScript | 9.5 KB | Berisi: openAccountPanel (203 baris) | 3 | CloudSync.ts, dom.ts, UIManager.ts, i18n.ts | VERIFIED |
| `AchievementsPanel.ts` | TypeScript | 1.9 KB | Berisi: showAchievements (42 baris) | 3 | GameContext.ts, AchievementSystem.ts, formatting.ts, dom.ts, UIManager.ts, i18n.ts | VERIFIED |
| `ActionBar.ts` | TypeScript | 7.7 KB | Berisi: ActionBar (151 baris) | 1 | GameContext.ts, keys.ts, GameEvents.ts, GameState.ts, dom.ts, icons.ts, BusinessSheet.ts, OnlineOrderSystem.ts | VERIFIED |
| `AudioSettingsPanel.ts` | TypeScript | 8.6 KB | Berisi: openAudioSettings (178 baris) | 2 | graphicsSettings.ts, motionSettings.ts, AudioSystem.ts, AudioSettings.ts, dom.ts, uiSettings.ts, UIManager.ts, i18n.ts | VERIFIED |
| `BankPanel.ts` | TypeScript | 10.7 KB | Berisi: BankPanel (244 baris) | 1 | GameContext.ts, GameState.ts, BankSystem.ts, formatting.ts, dom.ts, UIManager.ts, i18n.ts | VERIFIED |
| `Bankrupt.ts` | TypeScript | 1.5 KB | Berisi: showBankrupt (31 baris) | 1 | GameContext.ts, formatting.ts, dom.ts, UIManager.ts, i18n.ts | VERIFIED |
| `BranchPanel.ts` | TypeScript | 30.4 KB | Berisi: openBranchPanel, openBranchReportDetail (774 baris) | 2 | GameContext.ts, GameState.ts, branches.ts, events.ts, locations.ts, BranchStatusSystem.ts, BranchStaffSystem.ts, BranchSupplySystem.ts | VERIFIED |
| `BusinessSheet.ts` | TypeScript | 6.1 KB | Berisi: BUSINESS_ITEMS, businessNeedsAttention, BusinessSheet (157 baris) | 1 | GameContext.ts, GameEvents.ts, GameState.ts, dom.ts, BranchStatusSystem.ts, icons.ts, i18n.ts | VERIFIED |
| `CameraControls.ts` | TypeScript | 1.7 KB | Berisi: CameraControls (46 baris) | 1 | EventBus.ts, GameEvents.ts, dom.ts, icons.ts, i18n.ts | VERIFIED |
| `ChallengePanel.ts` | TypeScript | 23.7 KB | Berisi: isChallengeOpen, closeChallenge, openChallenge (553 baris) | 1 | challenges.ts, MinigameSystem.ts, AudioSystem.ts, random.ts, formatting.ts, dom.ts, UIManager.ts, i18n.ts | VERIFIED |
| `ChangelogPanel.ts` | TypeScript | 2.6 KB | Berisi: latestVersion, lastSeenVersion, markChangelogSeen, hasUnseenChangelog, compareVersions, openChangelog (73 baris) | 2 | changelog.ts, dom.ts, UIManager.ts, i18n.ts | VERIFIED |
| `DayCard.ts` | TypeScript | 1.7 KB | Berisi: showDayCard (35 baris) | 1 | events.ts, LocationSystem.ts, GameState.ts, WeatherSystem.ts, calendar.ts, dom.ts, UIManager.ts, i18n.ts | VERIFIED |
| `DaySummary.ts` | TypeScript | 14.2 KB | Berisi: storyReminder, showDaySummary, renderReport (228 baris) | 2 | events.ts, WeatherSystem.ts, DayCloseSystem.ts, GameContext.ts, GameState.ts, AdvertisingSystem.ts, PopularitySystem.ts, formatting.ts | VERIFIED |
| `DebugPanel.ts` | TypeScript | 21.2 KB | Berisi: openDebugPanel (480 baris) | 1 | GameContext.ts, GameState.ts, challenges.ts, events.ts, locations.ts, story.ts, AchievementSystem.ts, InventorySystem.ts | VERIFIED |
| `DialoguePanel.ts` | TypeScript | 9.2 KB | Berisi: isDialogueOpen, portraitUrl, openDialogue, heartRow, closeDialogue (247 baris) | 3 | story.ts, customers.ts, dom.ts, pixelImage.ts, UIManager.ts, i18n.ts | VERIFIED |
| `dom.ts` | TypeScript | 3.3 KB | Helper kecil untuk membuat elemen DOM tanpa framework. (84 baris) | 38 |  | VERIFIED |
| `EventInfo.ts` | TypeScript | 3.0 KB | Berisi: bulkText, showEventInfo (52 baris) | 2 | GameContext.ts, events.ts, InventorySystem.ts, LocationSystem.ts, calendar.ts, formatting.ts, dom.ts, UIManager.ts | VERIFIED |
| `FavoriteQuiz.ts` | TypeScript | 3.3 KB | Berisi: openFavoriteQuiz (82 baris) | 1 | MinigameSystem.ts, dom.ts, UIManager.ts, i18n.ts | VERIFIED |
| `GuidePanel.ts` | TypeScript | 34.8 KB | Berisi: GUIDE_TABS, pct, pctOrNormal, hourText, describeEventEffects, eventWhere (665 baris) | 3 | balanceConfig.ts, demandConfig.ts, economyConfig.ts, gameConfig.ts, GameState.ts, catalog.ts, customers.ts, events.ts | VERIFIED |
| `HistoryPanel.ts` | TypeScript | 24.3 KB | Berisi: renderHistory (458 baris) | 1 | balanceConfig.ts, GameContext.ts, GameState.ts, events.ts, locations.ts, LocationSystem.ts, AdvertisingSystem.ts, BranchStatusSystem.ts | VERIFIED |
| `HUD.ts` | TypeScript | 11.4 KB | Berisi: HUD (229 baris) | 1 | events.ts, LocationSystem.ts, WeatherSystem.ts, balanceConfig.ts, GameContext.ts, GameState.ts, PopularitySystem.ts, calendar.ts | VERIFIED |
| `icons.ts` | TypeScript | 5.6 KB | Berisi: iconUrl, icon (130 baris) | 5 | color.ts, PixelCanvas.ts, pixelImage.ts | VERIFIED |
| `itemIcon.ts` | TypeScript | 2.2 KB | Berisi: itemIcon, stepper (59 baris) | 8 | catalog.ts, itemIcons.ts, pixelImage.ts, i18n.ts | VERIFIED |
| `KitchenPanel.ts` | TypeScript | 16.3 KB | Berisi: CATEGORY_LABEL, PREP_PLAN, KitchenPanel (346 baris) | 3 | GameContext.ts, GameState.ts, catalog.ts, CookingSystem.ts, PricingSystem.ts, InventorySystem.ts, RecipeSystem.ts, formatting.ts | VERIFIED |
| `LeaderboardPanel.ts` | TypeScript | 6.2 KB | Berisi: openLeaderboard (115 baris) | 1 | CloudSync.ts, firebase.ts, formatting.ts, AccountPanel.ts, dom.ts, UIManager.ts, i18n.ts | VERIFIED |
| `LocationPanel.ts` | TypeScript | 4.3 KB | Berisi: LocationPanel (101 baris) | 1 | GameContext.ts, events.ts, locations.ts, LocationSystem.ts, formatting.ts, dom.ts, UIManager.ts, i18n.ts | VERIFIED |
| `MainMenuUI.ts` | TypeScript | 12.4 KB | Berisi: MainMenuUI (301 baris) | 1 | LeaderboardPanel.ts, CloudSync.ts, AccountPanel.ts, gameConfig.ts, catalog.ts, ChangelogPanel.ts, GuidePanel.ts, SaveSystem.ts | VERIFIED |
| `OnlineOrderPanel.ts` | TypeScript | 27.1 KB | Berisi: itemsText, openOnlineOrderPanel, openDeliveryPanel (572 baris) | 1 | GameContext.ts, GameState.ts, online.ts, CourierSystem.ts, OnlineEventSystem.ts, OnlineOrderSystem.ts, formatting.ts, dom.ts | VERIFIED |
| `PauseMenu.ts` | TypeScript | 4.3 KB | Berisi: PauseMenu (131 baris) | 1 | AchievementsPanel.ts, AudioSystem.ts, AudioSettingsPanel.ts, GameContext.ts, dom.ts, UIManager.ts, i18n.ts | VERIFIED |
| `pixelImage.ts` | TypeScript | 2.0 KB | Berisi: toHtmlCanvas, pixelDataUrl, renderPixelTitle (53 baris) | 5 | color.ts, PixelCanvas.ts, pixelFont.ts | VERIFIED |
| `ProductSearch.ts` | TypeScript | 3.6 KB | Berisi: normalizeQuery, ProductSearch (96 baris) | 4 | dom.ts, i18n.ts | VERIFIED |
| `PromoPanel.ts` | TypeScript | 4.4 KB | Berisi: PromoPanel (101 baris) | 1 | GameContext.ts, AdvertisingSystem.ts, DemandSystem.ts, InventorySystem.ts, SalesSimulation.ts, gameConfig.ts, formatting.ts, dom.ts | VERIFIED |
| `ShopPanel.ts` | TypeScript | 17.6 KB | Berisi: expiryText, shopCategory, ShopPanel (392 baris) | 2 | KitchenPanel.ts, EventSystem.ts, GameContext.ts, GameState.ts, catalog.ts, EconomySystem.ts, InventorySystem.ts, RecipeSystem.ts | VERIFIED |
| `StatsPanel.ts` | TypeScript | 5.9 KB | Berisi: showStats (107 baris) | 1 | AchievementsPanel.ts, AchievementSystem.ts, GameContext.ts, PopularitySystem.ts, formatting.ts, dom.ts, DaySummary.ts, HistoryPanel.ts | VERIFIED |
| `StockBoard.ts` | TypeScript | 6.0 KB | Berisi: boardItems, StockBoard (148 baris) | 2 | EventInfo.ts, GameContext.ts, GameState.ts, catalog.ts, EconomySystem.ts, InventorySystem.ts, dom.ts, itemIcon.ts | VERIFIED |
| `StoragePanel.ts` | TypeScript | 6.9 KB | Berisi: batchSummary, StoragePanel (162 baris) | 1 | GameContext.ts, GameState.ts, EconomySystem.ts, InventorySystem.ts, StorageSystem.ts, formatting.ts, dom.ts, itemIcon.ts | VERIFIED |
| `StoryPanel.ts` | TypeScript | 13.8 KB | Berisi: storyBadgeCount, openStoryPanel (283 baris) | 2 | GameContext.ts, GameState.ts, story.ts, StorySystem.ts, DialoguePanel.ts, dom.ts, UIManager.ts, i18n.ts | VERIFIED |
| `TutorialCoach.ts` | TypeScript | 5.8 KB | Berisi: TutorialCoach (134 baris) | 1 | GameContext.ts, TutorialSystem.ts, dom.ts, i18n.ts, GameState.ts | VERIFIED |
| `UIManager.ts` | TypeScript | 6.4 KB | Berisi: UIManager, UI_REGISTRY_KEY (185 baris) | 32 | EventBus.ts, GameEvents.ts, dom.ts, i18n.ts | VERIFIED |
| `UpgradePanel.ts` | TypeScript | 4.6 KB | Berisi: UpgradePanel (104 baris) | 1 | GameContext.ts, EconomySystem.ts, CookingSystem.ts, UpgradeSystem.ts, formatting.ts, dom.ts, UIManager.ts, i18n.ts | VERIFIED |

## `src/utils/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `calendar.ts` | TypeScript | 3.1 KB | Berisi: WEEKDAY_NAMES, WEEKDAY_SHORT, MONTH_NAMES, MONTH_SHORT, getCalendarDate, formatDateShort (75 baris) | 10 | gameConfig.ts, i18n.ts | VERIFIED |
| `formatting.ts` | TypeScript | 2.5 KB | Utilitas format angka, uang, dan jam. Gaya Indonesia (1.234 · 1,5 · 17.00) atau Inggris (1,234 · 1.5 · 17:00). (58 baris) | 42 | i18n.ts | VERIFIED |
| `random.ts` | TypeScript | 2.5 KB | Hash string → bilangan 32-bit (FNV-1a). (79 baris) | 45 |  | VERIFIED |

## `src/world/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `CameraController.ts` | TypeScript | 12.8 KB | Berisi: CameraController (321 baris) | 2 | motionSettings.ts, keys.ts, gameConfig.ts, EventBus.ts, GameEvents.ts, IsoMath.ts, formatting.ts, cameraMath.ts | VERIFIED |
| `cameraMath.ts` | TypeScript | 1.5 KB | Berisi: computeDefaultZoom, snapZoom, nextZoomStep (30 baris) | 2 | gameConfig.ts, formatting.ts | VERIFIED |
| `ChallengeLayer.ts` | TypeScript | 18.0 KB | Berisi: ChallengeLayer (447 baris) | 1 | motionSettings.ts, popIn.ts, customers.ts, props.ts, TextureFactory.ts, AtlasLoader.ts, CharacterAnimator.ts, facing.ts | VERIFIED |
| `CharacterAnimator.ts` | TypeScript | 2.2 KB | Berisi: CharacterAnimator, characterPrefix (55 baris) | 3 | AtlasLoader.ts, facing.ts | VERIFIED |
| `CustomerLayer.ts` | TypeScript | 17.6 KB | Berisi: CustomerLayer (407 baris) | 1 | motionSettings.ts, popIn.ts, customers.ts, TextureFactory.ts, CharacterAnimator.ts, facing.ts, seating.ts, IsoMath.ts | VERIFIED |
| `customObjects.ts` | TypeScript | 5.8 KB | Objek kustom: gambar PNG buatan sendiri (editor peta → src/assets/custom-objects/&lt;id>.png) beserta datanya di src/data/customObjects.json. PNG berisi semua frame berjajar ke kanan, masing-masing frameWidth × frameHeight  (144 baris) | 6 | objectTypes.ts | VERIFIED |
| `depth.ts` | TypeScript | 1.1 KB | Berisi: DEPTH, objectDepth, entityDepth (35 baris) | 10 | IsoMath.ts, objectTypes.ts | VERIFIED |
| `facing.ts` | TypeScript | 1.1 KB | Arah hadap karakter isometrik (4 arah). Murni, tanpa Phaser. se = menghadap kanan-bawah layar (gambar "depan"), sw = cermin se, ne = menghadap kanan-atas (gambar "belakang"),     nw = cermin ne. (24 baris) | 7 |  | VERIFIED |
| `flicker.ts` | TypeScript | 0.5 KB | Berisi: flickerFactor (10 baris) | 2 | motionSettings.ts | VERIFIED |
| `LifeLayer.ts` | TypeScript | 8.1 KB | Berisi: LifeLayer (217 baris) | 1 | motionSettings.ts, IsoMath.ts, AtlasLoader.ts, TextureFactory.ts, objectTypes.ts, customers.ts, random.ts, NavGrid.ts | VERIFIED |
| `LightingSystem.ts` | TypeScript | 11.3 KB | Berisi: LightingSystem (271 baris) | 3 | flicker.ts, graphicsSettings.ts, effects.ts, color.ts, depth.ts, timeOfDay.ts | VERIFIED |
| `MapData.ts` | TypeScript | 11.7 KB | Berisi: parseMapData, terrainAt, maxElevation, activeObjects, activeAnchors (253 baris) | 34 | IsoMath.ts, BillboardConfig.ts, billboardTypes.ts, objectTypes.ts, terrain.ts | VERIFIED |
| `maps.ts` | TypeScript | 0.9 KB | Berisi: getMap, listMapIds (30 baris) | 14 | MapData.ts | VERIFIED |
| `objectTypes.ts` | TypeScript | 15.8 KB | Definisi jenis objek dunia (properti, bangunan, karakter statis). Ukuran alas dalam unit (16 unit = 1 ubin). Tekstur bawaan digambar oleh src/graphics/art; objek kustom (gambar PNG dari editor peta) didaftarkan dari src/ (242 baris) | 37 | customObjects.json, customObjects.ts | VERIFIED |
| `popIn.ts` | TypeScript | 0.7 KB | Berisi: popIn (20 baris) | 2 |  | VERIFIED |
| `RiderLayer.ts` | TypeScript | 6.9 KB | Berisi: RiderLayer, findRoad (179 baris) | 3 | GameState.ts, props.ts, TextureFactory.ts, IsoMath.ts, CourierSystem.ts, depth.ts, MapData.ts | VERIFIED |
| `SalesController.ts` | TypeScript | 35.9 KB | Berisi: SalesController (790 baris) | 1 | MapData.ts, keys.ts, GameContext.ts, GameEvents.ts, customers.ts, SalesSimulation.ts, UIManager.ts, RiderLayer.ts | VERIFIED |
| `seating.ts` | TypeScript | 4.0 KB | Berisi: cartCenter, benchBackSide, seatingKeys, SEATING_EXTRA_KEYS, seatFacing (93 baris) | 6 | IsoMath.ts, facing.ts, MapData.ts, objectTypes.ts | VERIFIED |
| `terrain.ts` | TypeScript | 1.5 KB | Jenis permukaan tanah. Data logika (ketinggian, bisa dilalui) dipisah dari cara menggambarnya (src/graphics/art/ground.ts). (32 baris) | 13 |  | VERIFIED |
| `timeOfDay.ts` | TypeScript | 2.0 KB | Berisi: AMBIENT_KEYFRAMES, getAmbientAt (50 baris) | 2 | color.ts | VERIFIED |
| `WeatherFx.ts` | TypeScript | 2.7 KB | Berisi: WeatherFx (83 baris) | 1 | motionSettings.ts, graphicsSettings.ts, GameState.ts | VERIFIED |
| `WorldBuilder.ts` | TypeScript | 12.5 KB | Berisi: ANIM_KEYS, cableAlpha, groundTextureKey, ensureGroundTexture, ensureWorldAnimations, buildWorld (303 baris) | 3 | motionSettings.ts, BillboardManager.ts, BillboardRenderer.ts, adRuntime.ts, MapData.ts, UpgradeSystem.ts, ground.ts, effects.ts | VERIFIED |

## `tests/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `adminDashboard.test.ts` | TypeScript | 3.3 KB | Milestone 5 — dashboard admin: kamus Inggris lengkap, format angka/tanggal, CSV aman, dan aturan teks. (Alur klik di browser diuji tests/e2e/admin_dashboard.py.) (80 baris) | 0 | en.ts, format.ts | VERIFIED |
| `ads.test.ts` | TypeScript | 22.8 KB | Milestone 2 — iklan dinamis: validasi, rotasi, cache, fallback offline, keterlihatan, analitik, error handling. (508 baris) | 0 | AdAnalytics.ts, AdCache.ts, AdManager.ts, AdNetworkAdapter.ts, AdRotation.ts, AdTypes.ts, AdValidator.ts, imageScale.ts | VERIFIED |
| `adsServer.test.ts` | TypeScript | 19.4 KB | Milestone 3 — backend iklan: API, validasi, keamanan, provider adapter, dan kontrak dengan game. (360 baris) | 0 | AdValidator.ts, app.ts, MockAdProvider.ts, security.ts | VERIFIED |
| `art.test.ts` | TypeScript | 3.4 KB |  (85 baris) | 0 | main-street.json, catalog.ts, ground.ts, types.ts, pixelFont.ts, MapData.ts, objectTypes.ts | VERIFIED |
| `assets.test.ts` | TypeScript | 9.2 KB |  (180 baris) | 0 | png.ts, atlas.ts, groundHd.ts, catalog.ts, customers.ts, story.ts, challenges.ts, maps.ts | VERIFIED |
| `billboards.test.ts` | TypeScript | 15.2 KB | Milestone 1 — Billboard Advertising: objek billboard, konfigurasi iklan, integrasi peta & editor. (293 baris) | 0 | AdFallback.ts, AdVisibility.ts, BillboardConfig.ts, BillboardManager.ts, billboardTypes.ts, placement.ts, shear.ts, atlas.ts | VERIFIED |
| `branches.test.ts` | TypeScript | 9.9 KB |  (272 baris) | 0 | GameState.ts, catalog.ts, branches.ts, DayCloseSystem.ts, InventorySystem.ts, BranchStatusSystem.ts, BranchSystem.ts, BranchStaffSystem.ts | VERIFIED |
| `branchLocation.test.ts` | TypeScript | 2.5 KB |  (70 baris) | 0 | GameState.ts, catalog.ts, BranchSystem.ts, EventSystem.ts, LocationSystem.ts, rules.ts | VERIFIED |
| `branchOnline.test.ts` | TypeScript | 6.6 KB |  (152 baris) | 0 | GameState.ts, catalog.ts, InventorySystem.ts, BranchSystem.ts, BranchStaffSystem.ts, BranchSupplySystem.ts, BranchOnlineSystem.ts, OnlineOrderSystem.ts | VERIFIED |
| `calendar.test.ts` | TypeScript | 1.1 KB |  (29 baris) | 0 | calendar.ts | VERIFIED |
| `catalog.test.ts` | TypeScript | 1.8 KB |  (37 baris) | 0 | ingredients.json, recipes.json, catalog.ts, RecipeSystem.ts | VERIFIED |
| `challenges.test.ts` | TypeScript | 16.1 KB |  (436 baris) | 0 | GameState.ts, catalog.ts, challenges.ts, story.ts, InventorySystem.ts, ChallengeEventSystem.ts, MinigameSystem.ts, DayCloseSystem.ts | VERIFIED |
| `cooking.test.ts` | TypeScript | 4.6 KB |  (93 baris) | 0 | GameState.ts, catalog.ts, CookingSystem.ts, EconomySystem.ts, InventorySystem.ts, RecipeSystem.ts | VERIFIED |
| `customObjects.test.ts` | TypeScript | 6.3 KB |  (160 baris) | 0 | IsoMath.ts, customObjects.ts, MapData.ts, objectTypes.ts, generators.ts, procedural.ts, raster.ts, model.ts | VERIFIED |
| `dayClose.test.ts` | TypeScript | 5.7 KB |  (136 baris) | 0 | GameContext.ts, GameState.ts, catalog.ts, AdvertisingSystem.ts, DayCloseSystem.ts, DemandSystem.ts, InventorySystem.ts, PopularitySystem.ts | VERIFIED |
| `economy.test.ts` | TypeScript | 3.9 KB |  (87 baris) | 0 | GameState.ts, catalog.ts, EconomySystem.ts, InventorySystem.ts, rules.ts | VERIFIED |
| `eventBus.test.ts` | TypeScript | 1.6 KB |  (57 baris) | 0 | EventBus.ts | VERIFIED |
| `facing.test.ts` | TypeScript | 1.1 KB |  (26 baris) | 0 | facing.ts | VERIFIED |
| `formatting.test.ts` | TypeScript | 2.1 KB |  (63 baris) | 0 | formatting.ts | VERIFIED |
| `gameStore.test.ts` | TypeScript | 2.9 KB |  (76 baris) | 0 | balanceConfig.ts, economyConfig.ts, gameConfig.ts, EventBus.ts, GameEvents.ts, GameState.ts, GameStore.ts | VERIFIED |
| `history.test.ts` | TypeScript | 1.0 KB |  (25 baris) | 0 | GameState.ts, catalog.ts, DayCloseSystem.ts | VERIFIED |
| `i18n.test.ts` | TypeScript | 12.1 KB |  (260 baris) | 0 | strings.ts, changelog.ts, i18n.ts, formatting.ts, calendar.ts, catalog.ts, UpgradeSystem.ts, locations.ts | VERIFIED |
| `isoMath.test.ts` | TypeScript | 1.7 KB |  (47 baris) | 0 | IsoMath.ts | VERIFIED |
| `life.test.ts` | TypeScript | 11.9 KB |  (250 baris) | 0 | NavGrid.ts, VendorBrain.ts, PetBrain.ts, stations.ts, MapData.ts, maps.ts, terrain.ts, random.ts | VERIFIED |
| `mapData.test.ts` | TypeScript | 3.3 KB |  (89 baris) | 0 | main-street.json, MapData.ts, objectTypes.ts | VERIFIED |
| `mapEditor.test.ts` | TypeScript | 7.0 KB |  (147 baris) | 0 | format.ts, locationDraft.ts, locationsFile.ts, model.ts, validate.ts, locations.ts, MapData.ts, maps.ts | VERIFIED |
| `motion.test.ts` | TypeScript | 2.5 KB |  (50 baris) | 0 | motionSettings.ts, catalog.ts, flicker.ts | VERIFIED |
| `npc.test.ts` | TypeScript | 9.5 KB |  (175 baris) | 0 | GameState.ts, customers.ts, npc.ts, NpcSocialSystem.ts, SaveSystem.ts, random.ts | VERIFIED |
| `onlineEvents.test.ts` | TypeScript | 2.0 KB |  (49 baris) | 0 | GameState.ts, online.ts, OnlineEventSystem.ts, OnlineOrderSystem.ts | VERIFIED |
| `onlineOrders.test.ts` | TypeScript | 9.7 KB |  (243 baris) | 0 | GameState.ts, catalog.ts, online.ts, InventorySystem.ts, CourierSystem.ts, DayCloseSystem.ts, OnlineOrderSystem.ts, SaveSystem.ts | VERIFIED |
| `onlinePrices.test.ts` | TypeScript | 2.7 KB |  (59 baris) | 0 | GameState.ts, catalog.ts, InventorySystem.ts, OnlineOrderSystem.ts, PricingSystem.ts, SaveSystem.ts, random.ts | VERIFIED |
| `pixelCanvas.test.ts` | TypeScript | 2.4 KB |  (73 baris) | 0 | PixelCanvas.ts | VERIFIED |
| `polish.test.ts` | TypeScript | 3.4 KB |  (84 baris) | 0 | AudioSettings.ts, music.ts, SoundDirector.ts, GameState.ts, InventorySystem.ts, SaveSystem.ts, TutorialSystem.ts | VERIFIED |
| `popularity.test.ts` | TypeScript | 1.4 KB |  (33 baris) | 0 | balanceConfig.ts, PopularitySystem.ts | VERIFIED |
| `progression.test.ts` | TypeScript | 10.9 KB |  (239 baris) | 0 | GameState.ts, catalog.ts, customers.ts, CookingSystem.ts, DayCloseSystem.ts, DemandSystem.ts, EconomySystem.ts, InventorySystem.ts | VERIFIED |
| `random.test.ts` | TypeScript | 1.9 KB |  (59 baris) | 0 | random.ts | VERIFIED |
| `riderRoad.test.ts` | TypeScript | 0.7 KB |  (19 baris) | 0 | RiderLayer.ts, maps.ts | VERIFIED |
| `sales.test.ts` | TypeScript | 8.7 KB |  (184 baris) | 0 | MapData.ts, main-street.json, gameConfig.ts, GameContext.ts, GameState.ts, catalog.ts, customers.ts, DemandSystem.ts | VERIFIED |
| `save.test.ts` | TypeScript | 3.4 KB |  (74 baris) | 0 | GameContext.ts, GameState.ts, catalog.ts, EconomySystem.ts, SaveSystem.ts | VERIFIED |
| `saveSystem.extra.test.ts` | TypeScript | 3.2 KB |  (80 baris) | 0 | GameState.ts, SaveSystem.ts, CloudSync.ts, saveSeal.ts, DayCloseSystem.ts, catalog.ts | VERIFIED |
| `seating.test.ts` | TypeScript | 3.9 KB |  (61 baris) | 0 | upgrades.json, MapData.ts, maps.ts, objectTypes.ts, seating.ts, facing.ts | VERIFIED |
| `stability.test.ts` | TypeScript | 2.3 KB |  (50 baris) | 0 | graphicsSettings.ts, GameState.ts, catalog.ts, InventorySystem.ts, SaveSystem.ts, bot.ts | VERIFIED |
| `stockAndParty.test.ts` | TypeScript | 3.4 KB |  (76 baris) | 0 | GameState.ts, catalog.ts, customers.ts, DemandSystem.ts, InventorySystem.ts, PricingSystem.ts, StorageSystem.ts, random.ts | VERIFIED |
| `story.test.ts` | TypeScript | 11.2 KB |  (270 baris) | 0 | GameState.ts, catalog.ts, story.ts, RecipeSystem.ts, SaveSystem.ts, StorySystem.ts, GameContext.ts, SalesSimulation.ts | VERIFIED |
| `v08.test.ts` | TypeScript | 9.7 KB |  (236 baris) | 0 | GameState.ts, catalog.ts, customers.ts, events.ts, locations.ts, AchievementSystem.ts, BankSystem.ts, DayCloseSystem.ts | VERIFIED |
| `v09.test.ts` | TypeScript | 7.1 KB |  (153 baris) | 0 | GameState.ts, catalog.ts, customers.ts, locations.ts, CookingSystem.ts, DemandSystem.ts, EconomySystem.ts, InventorySystem.ts | VERIFIED |
| `v10.test.ts` | TypeScript | 6.0 KB |  (121 baris) | 0 | GameState.ts, catalog.ts, events.ts, locations.ts, DayCloseSystem.ts, DemandSystem.ts, EconomySystem.ts, EventSystem.ts | VERIFIED |
| `v11.test.ts` | TypeScript | 3.7 KB |  (74 baris) | 0 | catalog.ts, events.ts, RecipeSystem.ts, WeatherSystem.ts, GuidePanel.ts, changelog.ts, gameConfig.ts, ChangelogPanel.ts | VERIFIED |
| `worldMath.test.ts` | TypeScript | 3.9 KB |  (88 baris) | 0 | gameConfig.ts, color.ts, cameraMath.ts, depth.ts, objectTypes.ts, timeOfDay.ts | VERIFIED |

## `tests/e2e/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `admin_dashboard.py` | Python | 16.2 KB | E2E dashboard admin iklan (Milestone 5), di desktop (1280×800) dan HP (390×844, sentuh).      npm run admin:build     node --experimental-strip-types tests/e2e/admin_server.ts 8799      # terminal lain     python tests/e (302 baris) |  |  | VERIFIED |
| `admin_server.ts` | TypeScript | 3.3 KB | Backend iklan untuk uji dashboard (Milestone 5). Data DEMO di folder sementara, pengguna uji, dan riwayat 14 hari yang dibuat lewat endpoint sungguhan (/api/ads/request & /api/ads/impression) dengan jam yang dimajukan pe (73 baris) | 0 | app.ts, security.ts | VERIFIED |
| `ads_backend.py` | Python | 4.0 KB | E2E game ↔ backend iklan (Milestone 3).  Butuh: backend berjalan (npm run ads:server, provider mock) dan game di-build dengan VITE_ADS_CONFIG_URL=/api/ads/config lalu `npx vite preview` (proxy /api/ads → backend).      p (75 baris) |  |  | VERIFIED |
| `ads.py` | Python | 8.3 KB | E2E iklan dinamis (Milestone 2) dengan sumber demo lokal (?adsdemo, DEMO DATA).  Memeriksa:   1. Iklan lokal berhasil dimuat & tampil di billboard (desktop & ponsel, WebGL & Canvas)   2. Iklan berganti otomatis (rotasi)  (153 baris) |  |  | VERIFIED |
| `billboards.py` | Python | 4.5 KB | E2E billboard iklan (Milestone 1): semua lokasi × desktop/ponsel × WebGL/Canvas. Memeriksa: area iklan billboard tergambar di setiap peta, disembunyikan saat di luar kamera, tidak ada error console, dan game tetap jalan. (82 baris) |  |  | VERIFIED |
| `english.py` | Python | 17.2 KB | Uji end-to-end bahasa Inggris (Chrome + Playwright).  Alur: buka game dalam bahasa Indonesia → Pengaturan → pilih English → game dimuat ulang dalam bahasa Inggris → buka semua layar (menu utama, panduan semua tab, belanj (265 baris) |  |  | VERIFIED |
| `locations.py` | Python | 3.6 KB | QA visual per lokasi (M7): semua peta × desktop/ponsel × WebGL/Canvas × siang/malam. Menyimpan tangkapan layar ke folder keluaran dan gagal bila ada error console.  Pakai:     npm run build && npx vite preview --port 417 (66 baris) |  |  | VERIFIED |
| `smoke.py` | Python | 8.5 KB | Uji asap end-to-end (Chrome + Playwright) untuk Juragan Angkringan.  Menjalankan alur nyata di desktop (1280x800) & ponsel (390x844): menu → tutorial → belanja → masak → atur harga → berjualan sampai tutup → laporan → ha (134 baris) |  |  | VERIFIED |

## `tests/helpers/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `bot.ts` | TypeScript | 7.2 KB | Berisi: runBot (156 baris) | 5 | maps.ts, gameConfig.ts, GameContext.ts, catalog.ts, customers.ts, CookingSystem.ts, DemandSystem.ts, EconomySystem.ts | VERIFIED |

## `tools/assets/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `pack.ts` | TypeScript | 8.8 KB | Susun atlas tekstur dari lembar sprite induk. src/assets/art/&lt;grup>/&lt;nama>.png + .json   (induk; boleh disunting di Aseprite) │  npm run assets:pack ▼ src/assets/atlas/&lt;grup>.png + .json         (dimuat game; jangan disu (203 baris) | 0 | png.ts | VERIFIED |
| `png.ts` | TypeScript | 5.3 KB | Codec PNG kecil (RGBA 8-bit, tanpa interlace) untuk alat aset & test di Node. Hanya mendukung format yang dipakai proyek ini: warna RGB/RGBA/indeks 8-bit, filter 0–4. (133 baris) | 2 |  | VERIFIED |

## `tools/map-editor/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `editor.css` | CSS (gaya) | 18.5 KB |  |  |  | LISTED |
| `generators.ts` | TypeScript | 7.6 KB | Penyedia gambar AI untuk studio objek. Berjalan di server editor (Node), jadi kunci API tidak pernah sampai ke browser. Atur lewat file .env.local di root project: OPENAI_API_KEY=...            (opsional) OPENAI_IMAGE_MO (178 baris) | 2 |  | VERIFIED |
| `index.html` | HTML | 9.2 KB |  |  |  | LISTED |
| `server.ts` | TypeScript | 15.3 KB | Plugin dev server untuk editor peta: membaca & menulis file peta langsung ke project. Hanya aktif saat `npm run editor` (vite serve), tidak ikut ke build game. GET  /__map-editor/maps       semua peta di src/data/maps (m (311 baris) | 1 | format.ts, generators.ts, locationsFile.ts, objectTypes.ts, customObjects.ts, MapData.ts, billboardTypes.ts, locations.ts | VERIFIED |

## `tools/map-editor/src/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `actions.ts` | TypeScript | 12.9 KB | Perubahan peta yang dipakai bersama oleh kanvas (mouse/keyboard) dan panel. Setiap fungsi membuat checkpoint riwayat sendiri. (313 baris) | 4 | IsoMath.ts, BillboardConfig.ts, billboardTypes.ts, objectTypes.ts, model.ts, state.ts | VERIFIED |
| `api.ts` | TypeScript | 2.5 KB | Klien untuk API dev server editor (tools/map-editor/server.ts). (54 baris) | 3 | locationsFile.ts | VERIFIED |
| `art.ts` | TypeScript | 11.1 KB | Aset visual editor: memakai generator pixel art yang sama dengan game (src/graphics/art), lalu disalin ke &lt;canvas> biasa. Tampilan editor = tampilan game. (262 baris) | 5 | catalog.ts, ground.ts, types.ts, PixelCanvas.ts, MapData.ts, objectTypes.ts, terrain.ts, model.ts | VERIFIED |
| `billboardPanel.ts` | TypeScript | 11.1 KB | Panel alat Billboard (I) dan kartu properti billboard terpilih: jenis, ukuran, arah, varian, Ad Slot, aktif/nonaktif, kualitas, ambang keterlihatan, pratinjau, dan hasil pemeriksaan penempatan. (216 baris) | 1 | BillboardConfig.ts, billboardTypes.ts, placement.ts, MapData.ts, objectTypes.ts, actions.ts, art.ts, dom.ts | VERIFIED |
| `customStore.ts` | TypeScript | 3.7 KB | Objek kustom di editor: daftar, gambar per frame, sinkron dengan server & registri jenis objek game. (103 baris) | 2 | customObjects.ts, objectTypes.ts, api.ts, art.ts, raster.ts | VERIFIED |
| `dom.ts` | TypeScript | 2.6 KB | Pembuat elemen DOM kecil. (59 baris) | 4 |  | VERIFIED |
| `format.ts` | TypeScript | 1.4 KB | Penulis JSON dengan gaya yang sama seperti file peta yang sudah ada: indentasi 2 spasi, objek kecil berisi nilai primitif ditulis satu baris ({ "type": "tree", "x": 1, "y": 2 }), kecuali "legend" yang tetap bertingkat. D (33 baris) | 3 |  | VERIFIED |
| `input.ts` | TypeScript | 13.3 KB | Mouse, sentuhan & keyboard pada kanvas peta. (392 baris) | 1 | IsoMath.ts, objectTypes.ts, terrain.ts, actions.ts, model.ts, state.ts, viewport.ts | VERIFIED |
| `locationDraft.ts` | TypeScript | 4.1 KB | Data lokasi usaha (src/data/locations.json) untuk peta yang sedang disunting. (102 baris) | 3 | locationsFile.ts | VERIFIED |
| `locationsFile.ts` | TypeScript | 4.1 KB | Menyunting src/data/locations.json tanpa menulis ulang seluruh file: hanya entri lokasi yang berubah yang diganti (format & angka lain tetap utuh). Murni (tanpa fs) agar bisa diuji. (113 baris) | 6 |  | VERIFIED |
| `main.ts` | TypeScript | 24.3 KB | Editor peta Juragan Angkringan: titik masuk. Jalankan dengan `npm run editor`, lalu simpan langsung ke src/data/maps. (605 baris) | 0 | objectTypes.ts, terrain.ts, api.ts, art.ts, customStore.ts, studio.ts, dom.ts, format.ts | VERIFIED |
| `model.ts` | TypeScript | 12.0 KB | Model data editor peta + konversi dari/ke format JSON peta game (src/data/maps/*.json). Murni (tanpa DOM) supaya bisa diuji dengan vitest. (322 baris) | 13 | IsoMath.ts, BillboardConfig.ts, billboardTypes.ts, objectTypes.ts, terrain.ts | VERIFIED |
| `panels.ts` | TypeScript | 35.2 KB | Isi panel kanan: Sunting (opsi alat & properti pilihan), Peta, Lokasi, Cek. (963 baris) | 1 | customers.json, upgrades.json, objectTypes.ts, terrain.ts, billboardTypes.ts, actions.ts, billboardPanel.ts, art.ts | VERIFIED |
| `procedural.ts` | TypeScript | 23.4 KB | Generator gambar objek tanpa AI: deskripsi bahasa Indonesia diurai menjadi jenis objek, warna, ukuran, dan efek, lalu digambar dengan bentuk isometrik sederhana (kotak, tabung, bola, atap). Hasilnya titik awal untuk dise (690 baris) | 2 | palette.ts, raster.ts | VERIFIED |
| `raster.ts` | TypeScript | 10.6 KB | Gambar RGBA sederhana untuk studio objek (tanpa DOM, bisa diuji di Node). (306 baris) | 4 |  | VERIFIED |
| `state.ts` | TypeScript | 5.7 KB | Status editor: peta yang disunting, pilihan, alat aktif, riwayat urungkan, tampilan kamera. (198 baris) | 7 | IsoMath.ts, BillboardConfig.ts, billboardTypes.ts, objectTypes.ts, terrain.ts, model.ts | VERIFIED |
| `studio.ts` | TypeScript | 41.2 KB | Studio objek: gambar objek sendiri piksel per piksel, impor PNG, atau buat dari deskripsi (prosedural / AI), lalu atur alas, titik pijak, perilaku, animasi, dan lampu malam. (1164 baris) | 1 | customObjects.ts, objectTypes.ts, api.ts, customStore.ts, dom.ts, procedural.ts, raster.ts | VERIFIED |
| `validate.ts` | TypeScript | 8.4 KB | Pemeriksaan peta: error (game akan menolak peta) dan peringatan (peta jalan, tapi kemungkinan ada yang terlewat). Memakai parseMapData asli dari game. (180 baris) | 4 | IsoMath.ts, placement.ts, billboardTypes.ts, MapData.ts, objectTypes.ts, model.ts | VERIFIED |
| `viewport.ts` | TypeScript | 20.0 KB | Kanvas peta: menggambar lantai, objek (urutan kedalaman sama dengan game), dan lapisan bantu editor (grid, alas objek, titik pelanggan, pilihan). (535 baris) | 3 | IsoMath.ts, depth.ts, objectTypes.ts, terrain.ts, art.ts, model.ts, NavGrid.ts, MapData.ts | VERIFIED |

## `tools/pixel-art/`

| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |
|---|---|---|---|---|---|---|
| `actions.py` | Python | 9.5 KB | Pose kerja penjual (Milestone 4): melayani, menuang, menggoreng, membakar, mengelap, meregang, mengobrol.  Setiap frame = tubuh dari `people.person` dengan lengan dilepas, lalu lengan & barang digambar ulang. Arah 'se' ( (296 baris) |  |  | VERIFIED |
| `billboards.py` | Python | 17.6 KB | Billboard iklan (density 2x): papan kecil, papan besar (standar & lebar), papan digital, dan iklan dinding.  Setiap jenis digambar langsung untuk dua arah (bukan dicerminkan, supaya arah cahaya tetap benar):   * sumbu x  (402 baris) |  |  | VERIFIED |
| `build_all.py` | Python | 17.8 KB | Ekspor semua lembar sprite induk ke src/assets/art/&lt;grup>/&lt;nama>.png + .json.  Pakai:  python tools/pixel-art/build_all.py            (menolak menimpa PNG yang sudah disunting tangan)         python tools/pixel-art/build (340 baris) |  |  | VERIFIED |
| `buildings.py` | Python | 21.9 KB | Objek dunia (density 2x) bagian 2: bangunan & wahana. Alas sama dengan aset lama. Dinding tanpa noise acak: bidang rata dengan pita dasar, bingkai jendela, dan atap genteng berpola. (456 baris) |  |  | VERIFIED |
| `cats.py` | Python | 6.7 KB | Kucing 24x18 (density 2x, tampil 12x9). Jangkar kaki (12, 16). Pola diketik tangan. (200 baris) |  |  | VERIFIED |
| `decor.py` | Python | 10.4 KB | Dekorasi khas lokasi (density 2x) supaya tiap lokasi punya identitas, bukan sekadar beda warna. (228 baris) |  |  | VERIFIED |
| `decorate_maps.py` | Python | 3.0 KB | Identitas visual per lokasi: tambah dekorasi khas, tata ulang Seberang RSJ & Depan Mabes, buat peta Dekat Stadion Bola dari tata letak lapak Dekat Kampus. Sekali jalan; idempoten (objek "dek-" diganti). Setelah ini jalan (66 baris) |  |  | VERIFIED |
| `font.py` | Python | 3.3 KB | Huruf papan nama 5 baris (lebar 3, kecuali M/N/W/V lebih lebar agar tidak tertukar dengan H). (62 baris) |  |  | VERIFIED |
| `icons.py` | Python | 14.2 KB | Ikon menu di gelembung pesanan, ikon emosi, gelembung bicara, asap & kursor ubin (Milestone 6).  Density 2: ikon menu 36x36 (tampil 18x18), emosi 22x20, gelembung 48x48, asap 12x12, kursor 64x32. Setiap menu digambar sen (436 baris) |  |  | VERIFIED |
| `looks.py` | Python | 4.1 KB | Tampilan semua karakter manusia: penjual, 7 tipe pelanggan (per palet di customers.json), tokoh cerita, tokoh tantangan. (59 baris) |  |  | VERIFIED |
| `people.py` | Python | 24.0 KB | Karakter manusia 32x56 (density 2x, tampil 16x28 di dunia). Jangkar kaki: (16, 55).  Semua bagian tubuh di bawah ini adalah pola piksel yang diketik tangan. Satu karakter disusun dari kepala + badan + kaki (paper doll),  (674 baris) |  |  | VERIFIED |
| `place_billboards.py` | Python | 2.8 KB | Penempatan awal billboard iklan di peta lokasi (objek ber-id "bb-&lt;peta>-&lt;n>"). Idempoten: billboard lama dengan awalan itu diganti. Jumlah per lokasi sengaja berbeda mengikuti suasana tempatnya:   - Jalan Kampung: papan  (76 baris) |  |  | VERIFIED |
| `place_upgrades.py` | Python | 8.8 KB | Tempatkan objek upgrade baru di setiap peta (sekali jalan; hasilnya ditulis ke src/data/maps/*.json). Cari tempat kosong di sekitar gerobak: tidak menutupi kursi, jalur pelanggan, antrean, jalan raya, pintu masuk, posisi (198 baris) |  |  | VERIFIED |
| `props.py` | Python | 12.3 KB | Properti angkringan (density 2x): gerobak 4 varian, bangku, meja lesehan, tikar. Geometri alas sama dengan aset lama (unit: 16 = 1 ubin) supaya tenda, lampu, kursi pelanggan, dan titik asap tetap pas. Detail kecil dileta (273 baris) |  |  | VERIFIED |
| `px.py` | Python | 14.8 KB | Alat bantu menggambar pixel art untuk Juragan Angkringan.  Ini BUKAN generator aset di dalam game. Skrip di folder ini dipakai sekali untuk menyusun lembar sprite (PNG) yang kemudian menjadi berkas induk di src/assets/ar (358 baris) |  |  | VERIFIED |
| `README.md` | Markdown (dokumen) | 3.1 KB |  |  |  | LISTED |
| `street.py` | Python | 17.6 KB | Objek dunia (density 2x) bagian 1: tenda, anglo & api, perabot jalan, kendaraan, lampu, tiang, pohon. Alas & titik metadata (lampu, asap, kabel) sama dengan aset lama supaya peta & cahaya tetap pas. Setiap fungsi mengemb (391 baris) |  |  | VERIFIED |
| `tiles.py` | Python | 5.6 KB | Ubin tanah 64x32 (density 2x). Setiap ubin = belah ketupat penuh; piksel di luar belah ketupat transparan. Tekstur sengaja tenang: gugus piksel kecil yang jarang, kontras rendah, jauh dari tepi supaya sambungan antar-ubi (157 baris) |  |  | VERIFIED |
| `upgrade_props.py` | Python | 15.0 KB | Objek baru untuk upgrade yang sebelumnya tidak punya wujud di dunia (density 2x). Setiap entri: (id jenis objek, varian, alas w x d unit, fungsi gambar). Ukuran kecil, warna mengikuti palet master, garis tepi selektif. (331 baris) |  |  | VERIFIED |

## Folder yang dikelompokkan

| Folder | Isi | Catatan |
|---|---|---|
| `node_modules/` | Paket pihak ketiga hasil `npm install` (Phaser, Firebase, Vite, Vitest, TypeScript, dll.) | Jangan diedit; dibuat ulang dari `package-lock.json`. |
| `dist/` | Hasil `npm run build` (HTML, JS ter-bundle, atlas, service worker) | Dibuat ulang tiap build; aman dihapus. |
| `server/ads/data/` | Data runtime backend iklan (JSON store) | Diabaikan git; dibuat saat backend berjalan. Tidak diperiksa (bisa tidak ada). |
| `server/ads/dashboard-dist/` | Hasil `npm run admin:build` (dashboard admin iklan) | Diabaikan git; dibuat ulang tiap build. |
