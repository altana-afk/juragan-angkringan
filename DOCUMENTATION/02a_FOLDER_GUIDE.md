# 02a — Panduan Folder (bahasa awam)

> Audit 2026-11-30. Inventaris per file (449 file, lengkap dengan "Diimpor oleh") ada di [02_FOLDER_AND_FILE_STRUCTURE.md](02_FOLDER_AND_FILE_STRUCTURE.md). Dokumen ini menjelaskan **untuk apa setiap folder**.

## Peta folder

```mermaid
flowchart TD
  ROOT[juragan-angkringan/] --> SRC[src/ — kode game]
  ROOT --> PUB[public/ — file yang disalin apa adanya]
  ROOT --> PWA[pwa/ — template service worker]
  ROOT --> SRV[server/ads/ — backend iklan]
  ROOT --> TOOLS[tools/ — alat pengembang]
  ROOT --> TESTS[tests/ — pengujian]
  ROOT --> DOCS[docs/ — catatan pengembang lama]
  ROOT --> SCR[scripts/ — skrip rilis]
  ROOT --> DOCU[DOCUMENTATION/ — dokumentasi ini]
  SRC --> core & systems & data & config & ui & scenes & world & graphics & assets & ads & audio & cloud & i18n & lain[iso, utils, pwa, analytics, styles]
```

## Folder akar

| Folder / file | Jumlah file | Fungsi (sederhana) | Boleh diubah tangan? |
|---|---|---|---|
| `src/` | ±300 | **Seluruh kode & data game.** | Ya, hati-hati |
| `public/` | 14 | File yang disalin mentah ke hasil build: `manifest.webmanifest` (identitas aplikasi PWA), `icons/` (ikon aplikasi), `_headers` (aturan hosting), `ads-demo/` (iklan contoh fiktif untuk `?adsdemo`). | Ya |
| `pwa/sw.js` | 1 | Template *service worker* (pekerja latar belakang yang membuat game bisa offline). Penanda `__CACHE_VERSION__` & `__PRECACHE_MANIFEST__` diisi otomatis saat build. | Hati-hati: jangan hapus penandanya |
| `server/ads/` | 11 + dashboard | Backend iklan billboard (Node.js) dan `dashboard/` (dashboard admin, 18 file, dibangun ke `dashboard-dist/` yang diabaikan git). Belum dirilis. | Ya |
| `tools/` | 44 | Alat bantu pengembang (lihat di bawah). **Tidak** ikut ke game pemain. | Ya |
| `tests/` | 55 | Pengujian otomatis. | Ya |
| `docs/` | 8 | Catatan teknis lama (ARCHITECTURE, DEPLOY, I18N, ADS, MAP-EDITOR, PROGRESS, redesign/ASSET-GUIDE — yang terakhir dibuat otomatis). | Ya |
| `scripts/pack-itch.mjs` | 1 | Membuat ZIP untuk itch.io. | Ya |
| `index.html` | 1 | Halaman tunggal game: berisi `#app` > `#game-root` (kanvas) + `#ui-root` (panel). | Hati-hati |
| `package.json`, `package-lock.json` | 2 | Daftar paket & perintah `npm run …` | Lihat [11](11_CONFIGURATION.md) |
| `tsconfig.json`, `vite.config.ts`, `vite.editor.config.ts`, `vitest.config.ts` | 4 | Konfigurasi bahasa, build, editor, test | Lihat [11](11_CONFIGURATION.md) |
| `firestore.rules` | 1 | Aturan keamanan database Firebase (siapa boleh menulis save/leaderboard). Harus diunggah manual ke Firebase. | Hati-hati |
| `.env.example` | 1 | Contoh variabel lingkungan. Lihat temuan keamanan di [14](14_TECHNICAL_AUDIT.md). | Ya |
| `.gitignore` | 1 | Daftar file yang tidak dimasukkan ke git. | Ya |
| `node_modules/` | ribuan | Paket hasil `npm install`. **Jangan disunting**; boleh dihapus lalu `npm install` lagi. | Tidak |
| `dist/` | — | Hasil build. Dibuat ulang setiap `npm run build`. | Tidak |
| `release/` | (hanya di komputer pemilik) | ZIP rilis lama (v0.10.0–v0.24.0). | — |
| `README.md` (kosong, 2 byte), `runing.md` | | `runing.md` berisi README lama (status v0.10.0). | Ya |

## Di dalam `src/`

| Folder | File | Isi | Analogi |
|---|---|---|---|
| `src/main.ts` | 1 | **Titik awal**: membuat semua layanan & game Phaser. | Kunci kontak mobil |
| `core/` | 6 | `EventBus` (pengeras suara), `GameState` (bentuk buku catatan + validasi), `GameStore` (penjaga buku), `GameContext` (wadah layanan + autosave), `GameEvents` (daftar nama event), `keys.ts`. | Ruang kendali |
| `systems/` | 39 | **Aturan gameplay** murni tanpa gambar: belanja, stok, memasak, harga, permintaan pelanggan, penjualan, tutup hari, popularitas, bank, upgrade, lokasi, iklan harian, online, kurir, cabang, cerita, tantangan, obrolan warga, pencapaian, tutorial, save. Subfolder `life/` = otak penjual & kucing. `GameActions.ts` = satu pintu untuk semua aksi pemain. | Para pegawai ahli |
| `data/` | 40 | **Isi game** dalam JSON: bahan (31), resep (31), upgrade (36), lokasi, event, pelanggan, cerita, berita, dialog warga, cabang, dll. + pembaca/validatornya (`catalog.ts`, `locations.ts`, …). `maps/` = 8 peta. `changelog.ts` = catatan rilis. | Buku resep & daftar harga |
| `config/` | 7 | Angka-angka penyetel: ekonomi, keseimbangan, permintaan, kamera, pengaturan grafis/animasi/UI. | Kenop pengatur |
| `ui/` | 40 | Semua panel & tombol HTML (HUD, ActionBar, Belanja, Dapur, Bank, …), `UIManager` (pengatur lapisan & modal), `dom.ts` (pembuat elemen). | Papan menu |
| `styles/main.css` | 1 | **Seluruh** gaya tampilan & posisi UI (2.843 baris, 57 blok responsif). | Cat & tata letak |
| `scenes/` | 5 | Layar Phaser: Boot → Loading → MainMenu → Angkringan. | Babak dalam pertunjukan |
| `world/` | 22 | Dunia isometrik di layar: pembangun peta, kamera, cahaya, cuaca, lapisan pelanggan/kurir/kehidupan, `SalesController` (menjalankan malam berjualan). | Panggung & figuran |
| `graphics/` | 20 | Pembuat gambar: menggambar sprite prosedural, memuat atlas, font piksel, palet. | Pelukis |
| `assets/` | 71 | Gambar asli: `art/` (lembar sprite induk + JSON), `atlas/` (atlas jadi), `audio/` (jangkrik), `palette/`. | Gudang gambar |
| `iso/IsoMath.ts` | 1 | Rumus mengubah posisi petak ↔ piksel layar isometrik. | Penggaris miring |
| `ads/` | 17 | Sistem billboard iklan di dunia game (dalam pengembangan, mati secara bawaan). | Papan reklame |
| `audio/` | 4 | Sistem suara + "sutradara suara" yang memutar suara sesuai kejadian. | Pemain musik |
| `cloud/` | 3 | Akun, simpan di awan, leaderboard (Firebase). | Lemari arsip online |
| `i18n/` | 22 | Penerjemah: `i18n.ts` + kamus Inggris `en/strings.ts`, `en/data/*.json`, `en/changelog.ts`. | Penerjemah |
| `pwa/pwa.ts` | 1 | Pendaftaran service worker & tombol "Pasang game". | |
| `analytics/analytics.ts` | 1 | Google Analytics opsional. | |
| `utils/` | 3 | Format Rupiah/jam, kalender, angka acak yang bisa diulang (*seeded*). | Kotak perkakas |

## Di dalam `tools/`

| Folder | Isi |
|---|---|
| `tools/pixel-art/` | 19 skrip Python penyusun draf sprite (`people.py`, `props.py`, `billboards.py`, …), penempat objek ke peta (`decorate_maps.py`, `place_*.py`), `build_all.py`, README alur kerja pixel art. |
| `tools/assets/` | `pack.ts` (penggabung atlas) + `png.ts` (pembaca/penulis PNG tanpa paket tambahan). |
| `tools/map-editor/` | Editor peta berbasis web: `server.ts` (menyimpan JSON peta & gambar, juga jembatan ke mesin AI opsional), `src/*` (UI editor), `index.html`, `editor.css`, `generators.ts`. |

## Di dalam `tests/`

49 file `*.test.ts` (unit test Vitest), `helpers/`, dan `e2e/` berisi 7 skrip Playwright (`smoke.py`, `english.py`, `locations.py`, `billboards.py`, `ads.py`, `ads_backend.py`, `admin_dashboard.py`) + `admin_server.ts` (backend uji dashboard). Lihat [15](15_TESTING_AND_DEBUGGING.md).
