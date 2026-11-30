# 01 — Gambaran Proyek

> Audit 2026-11-30 · versi 0.24.0. Kembali ke [00_MASTER_DOCUMENTATION.md](00_MASTER_DOCUMENTATION.md).

## 1. Identitas proyek — VERIFIED

| Hal | Nilai | Sumber |
|---|---|---|
| Nama paket | `juragan-angkringan-simulator` | `package.json` |
| Judul di game | "Juragan Angkringan" + subjudul "Simulator" | `src/config/gameConfig.ts` baris 9–10 |
| Versi | 0.24.0 (ditulis di **dua** tempat: `package.json` dan `GAME_CONFIG.version`) | `src/config/gameConfig.ts` baris 11 |
| Lisensi | `UNLICENSED` (tidak untuk dipakai pihak lain) | `package.json` |
| Riwayat versi untuk pemain | `src/data/changelog.ts` (+ terjemahan `src/i18n/en/changelog.ts`) | |
| Catatan progres pengembang | `docs/PROGRESS.md` | |

## 2. Jenis game

Simulasi bisnis (*tycoon*) satu pemain, tampilan isometrik pixel art, siklus harian: **persiapan → berjualan → evaluasi** (`GamePhase`, `src/core/GameState.ts` baris 12). Tidak ada karakter pemain yang dikendalikan langsung; pemain mengatur usaha lewat panel, dan dunia (pelanggan, penjual, kucing, kurir) bergerak otomatis.

## 3. Platform target — VERIFIED

- **Browser modern** di HP (layar sentuh, portrait & landscape) dan desktop (mouse + keyboard).
- **PWA**: bisa dipasang ke layar utama dan dimainkan offline (`src/pwa/pwa.ts`, `pwa/sw.js`, `public/manifest.webmanifest`).
- Hosting statis: GitHub Pages (workflow `.github/workflows/deploy-pages.yml`), itch.io (`npm run pack:itch`), atau hosting statis lain (`base: './'` di `vite.config.ts`).
- Renderer: WebGL otomatis, bisa dipaksa Canvas 2D dengan `?renderer=canvas` (`src/main.ts` baris 46).

## 4. Teknologi, dijelaskan sederhana

| Teknologi | Analogi | Mengapa dipakai (sejauh terlihat di kode/dokumen) |
|---|---|---|
| **TypeScript** | JavaScript yang "dicek ejaannya" sebelum jalan | Mode `strict` + banyak pemeriksaan tambahan (`tsconfig.json`) agar salah ketik/tipe data ketahuan sebelum game dirilis. |
| **Phaser 3** | Panggung + lampu + kamera sebuah teater | Mesin game 2D untuk browser: menggambar sprite, kamera zoom/geser, animasi, input sentuh. |
| **HTML + CSS (DOM)** | Papan menu yang ditempel di depan panggung | Semua panel, tombol, HUD dibuat sebagai elemen HTML biasa (bukan digambar di kanvas) supaya teks tajam, mudah dibuat responsif, dan aksesibel. Lihat [07_UI/README.md](07_UI/README.md). |
| **Vite** | Dapur yang menyatukan semua bahan jadi satu hidangan | Menjalankan server pengembangan dengan *hot reload* dan membuat build produksi di `dist/`. |
| **Vitest** | Pencicip rasa otomatis | 49 file unit test di `tests/`. |
| **Python + Pillow** | Bengkel gambar | Skrip `tools/pixel-art/*.py` menyusun draf sprite pixel art. |
| **Python + Playwright** | Robot yang memainkan game | Uji end-to-end di `tests/e2e/*.py`. |
| **Firebase** | Lemari arsip di internet | Login, simpan di awan, leaderboard. Opsional: tombol Akun tersembunyi jika variabel `VITE_FIREBASE_*` kosong (`src/cloud/config.ts`). |
| **Web Audio API** | Alat musik yang dimainkan oleh kode | Musik gamelan, efek suara, hujan dibuat prosedural; hanya suara jangkrik yang berupa file MP3 (`src/assets/audio/jangkrik.mp3`). |
| **Google Analytics 4** | Buku tamu anonim | Opsional, lewat `VITE_GA_ID`; mati di localhost dan `?debug` (`src/analytics/analytics.ts`). Pemain bisa menolak (kunci `juragan-angkringan:analytics`). |
| **Node.js murni** | Kantor iklan kecil | Backend iklan billboard `server/ads/` (tanpa paket npm tambahan). Masih dalam pengembangan, belum dirilis. |

## 5. Dependency (paket npm) — VERIFIED (`package.json`)

| Paket | Jenis | Versi | Dipakai oleh |
|---|---|---|---|
| `phaser` | runtime | ^3.90.0 | 21 file (scene, world, graphics, ads) |
| `firebase` | runtime | ^12.19.0 | `src/cloud/firebase.ts` saja (dimuat terpisah, tidak di-precache) |
| `typescript` | pengembangan | ^7.0.2 | `npm run typecheck` |
| `vite` | pengembangan | ^8.3.8 | dev server & build |
| `vitest` | pengembangan | ^5.1.0 | unit test |
| `@types/node` | pengembangan | ^26.6.6 | tipe untuk skrip Node (server iklan, tools) |

Modul bawaan Node yang dipakai tools/server: `node:fs`, `node:path`, `node:http`, `node:crypto`, `node:zlib`, `node:net`, `node:os` (data: [12a_DEPENDENCY_DATA.md](12a_DEPENDENCY_DATA.md)).

## 6. Sistem-sistem utama (ringkas)

| Sistem | Cara kerja singkat | Dokumen |
|---|---|---|
| Rendering | Phaser menggambar dunia di `#game-root`; UI HTML di `#ui-root` di atasnya | [03](03_SYSTEM_ARCHITECTURE.md) |
| Penyimpanan | LocalStorage kunci `juragan-angkringan:save`, versi 14, autosave 1,5 detik setelah perubahan | [09](09_DATA_STRUCTURE.md), [05/18](05_FEATURES/18_save_dan_load.md) |
| Audio | Web Audio prosedural, dibuka setelah klik pertama | [05/20](05_FEATURES/20_audio.md) |
| Input | Phaser (geser/zoom/klik dunia, maks. 3 jari) + DOM (klik tombol, keyboard) | [07_UI](07_UI/README.md), [06](06_EVENT_SYSTEM.md) |
| Aset | Atlas PNG pixel art + gambar prosedural yang dibuat saat loading | [08](08_ASSETS/ASSET_PIPELINE.md) |
| Bahasa | Indonesia (bawaan) & Inggris; teks Indonesia sekaligus kunci terjemahan | [05/21](05_FEATURES/21_pengaturan_bahasa_grafis.md) |

## 7. Cara menjalankan (untuk pengembang)

Prasyarat: **Node.js 20+** (workflow GitHub memakai Node 22). Untuk aset & uji e2e: **Python 3** (+ Pillow, Playwright).

```bash
npm install          # sekali, mengunduh paket ke node_modules/
npm run dev          # buka http://localhost:5173  (?debug untuk panel debug)
```

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan, berubah otomatis saat file disimpan |
| `npm run build` | Cek TypeScript lalu buat versi rilis di `dist/` |
| `npm run preview` | Menjalankan isi `dist/` di http://localhost:4173 |
| `npm run check` | Typecheck + semua unit test + build (wajib sebelum rilis) |
| `npm test` | Unit test saja |
| `npm run test:e2e` | Uji browser `tests/e2e/smoke.py` (butuh preview berjalan) |
| `npm run editor` | Editor peta & studio objek (`tools/map-editor/`) |
| `npm run assets:art` | Menyusun draf sprite dari skrip Python |
| `npm run assets:pack` | Menggabungkan sprite menjadi atlas di `src/assets/atlas/` |
| `npm run pack:itch` | Build + ZIP untuk itch.io ke `release/` |
| `npm run ads:server` | Backend iklan lokal (port 8787), juga melayani dashboard di `/admin/` — dalam pengembangan |
| `npm run admin:build` / `admin:dev` | Membangun / mengembangkan dashboard admin iklan (`server/ads/dashboard/`) |

## 8. Build & deployment — VERIFIED

1. `npm run build` → `tsc --noEmit` lalu `vite build` → folder `dist/`.
2. Plugin `pwaServiceWorker()` di `vite.config.ts` membuat `dist/sw.js` dari `pwa/sw.js`: daftar semua file (precache) + nomor versi cache dari hash isi build. Modul Firebase dan folder `public/ads-demo/` sengaja tidak di-precache.
3. Phaser dan Firebase dipisah ke *chunk* sendiri agar pembaruan game hanya mengunduh kode game (±200 kB).
4. **GitHub Pages**: setiap push ke `main` → `npm ci` → `npm run check` (dengan variabel `VITE_*` dari GitHub *vars*) → unggah `dist/`.
5. **itch.io**: `npm run pack:itch` (`scripts/pack-itch.mjs`).
6. Panduan lengkap pemilik: `docs/DEPLOY.md`.

## 9. Lingkungan pengembangan

- Windows (komputer pemilik) — skrip memakai `python` (bukan `python3`) di `assets:art`, tetapi `python3` di `test:e2e`. Lihat [14_TECHNICAL_AUDIT.md](14_TECHNICAL_AUDIT.md) temuan L-03.
- Editor: VS Code (folder `.vscode/` ada; isinya tidak diaudit).
- Pixel art bisa disunting di Aseprite / LibreSprite / Pixelorama dengan palet `src/assets/palette/cozy-night.gpl` (sumber: `tools/pixel-art/README.md`).
- Perangkat pemain: browser dengan JavaScript; WebGL disarankan; LocalStorage diperlukan agar progres tersimpan (jika diblokir, game tetap jalan dengan penyimpanan sementara di memori — `detectStorage()`, `src/systems/SaveSystem.ts`).
