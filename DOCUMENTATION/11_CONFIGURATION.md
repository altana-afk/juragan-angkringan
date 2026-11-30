# 11 — Konfigurasi & Dependency

> Audit 2026-11-30 · versi 0.24.0. **Tidak ada nilai rahasia yang ditulis di dokumen ini.** File `.env` dan `.env.local` di komputer pemilik sengaja tidak dibaca.

## 1. Penjelasan sederhana

"Konfigurasi" = **kenop pengatur**. Mengubahnya mengubah perilaku tanpa menulis logika baru. Ada empat kelompok:

1. **Kenop pembuatan** (cara game dibangun): `package.json`, `tsconfig.json`, `vite*.config.ts`, `vitest.config.ts`, `.env`.
2. **Kenop permainan** (angka keseimbangan): `src/config/*.ts` dan `src/data/*.json`.
3. **Kenop pemain** (pengaturan yang dipilih pemain): disimpan di LocalStorage.
4. **Saklar di alamat URL** (untuk pengujian): `?debug`, `?lang=`, `?renderer=canvas`, `?adsdemo`.

## 2. `package.json`

| Bagian | Nilai | Dampak bila diubah | Risiko |
|---|---|---|---|
| `version` | 0.24.0 | Hanya informasi; **juga harus disamakan** dengan `GAME_CONFIG.version` dan changelog | Rendah — tetapi mudah lupa (lihat [14](14_TECHNICAL_AUDIT.md) L-04) |
| `type: module` | ESM | Semua `.ts`/`.mjs` memakai `import` | Tinggi bila dihapus |
| `scripts` | 18 perintah | Lihat [01 §7](01_PROJECT_OVERVIEW.md) | Sedang |
| `dependencies` | `phaser ^3.90.0`, `firebase ^12.19.0` | Ikut ke game pemain. Tanda `^` = boleh naik versi minor saat `npm install` (dikunci oleh `package-lock.json`) | Tinggi: naik versi Phaser mayor dapat merusak render |
| `devDependencies` | `typescript ^7.0.2`, `vite ^8.3.8`, `vitest ^5.1.0`, `@types/node ^26.6.6` | Hanya untuk pengembangan | Sedang |
| `package-lock.json` | Daftar versi persis | Jangan disunting tangan; diperbarui oleh `npm install` | — |

## 3. `tsconfig.json` — pemeriksaan TypeScript

`target ES2022`, `module ESNext`, `moduleResolution bundler`, `strict: true` + `noUncheckedIndexedAccess`, `noImplicitOverride`, `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `resolveJsonModule` (boleh `import data from './x.json'`), `allowImportingTsExtensions` (dibutuhkan server iklan & tools yang dijalankan Node langsung), `noEmit` (TypeScript hanya memeriksa; Vite yang membangun). `include`: `src`, `tests`, `tools`, `server`, file config.

**Dampak**: melonggarkan opsi membuat lebih banyak bug lolos; mengetatkan membuat `npm run check` gagal sampai kode diperbaiki.

## 4. `vite.config.ts` — build game

| Parameter | Nilai | Fungsi |
|---|---|---|
| `base` | `'./'` | Jalur relatif → bisa dihosting di subfolder (GitHub Pages, itch.io) |
| plugin `pwaServiceWorker()` | baris 33–68 | Membuat `dist/sw.js` (precache + versi cache hash) |
| `PUBLIC_SKIP` / `PUBLIC_SKIP_DIRS` | `_headers`, `_redirects`, `.nojekyll` / `ads-demo` | Tidak di-precache |
| `server` / `preview` | port 5173 / 4173, `host: true` (bisa dibuka dari HP di jaringan yang sama), proxy `/api/ads` → `127.0.0.1:8787` | Dev & uji |
| `build.target` | `es2022` | Browser lama tanpa ES2022 tidak didukung |
| `assetsInlineLimit` | 0 | Gambar tidak pernah disisipkan sebagai data URL |
| `chunkSizeWarningLimit` | 2000 kB | Peringatan Phaser yang besar dibungkam |
| `advancedChunks` | `phaser`, `firebase` | Chunk terpisah → cache browser lebih awet |

## 5. Konfigurasi lain

| File | Isi | Catatan |
|---|---|---|
| `vite.admin.config.ts` | Dashboard admin iklan: root `server/ads/dashboard`, `base: '/admin/'`, keluaran `server/ads/dashboard-dist`, dev `localhost:5181` dengan proxy `/api` → `:8787` | Tidak ikut build game |
| `vite.editor.config.ts` | Server editor peta, `localhost:5180`, membuka `/tools/map-editor/`; membaca `.env.local` di sisi server (kunci AI tidak dikirim ke browser) | Hanya `localhost` karena editor menulis file proyek |
| `vitest.config.ts` | Test `tests/**/*.test.ts`, lingkungan `node` (tanpa browser) | Karena itu logika tidak boleh bergantung pada DOM |
| `firestore.rules` | Aturan keamanan Firestore (validasi segel SHA-256 save & leaderboard) | Harus diunggah manual ke Firebase; harus selaras dengan `cloudSeal()` di `saveSeal.ts` |
| `public/manifest.webmanifest`, `public/_headers` | Identitas PWA, header hosting | |
| `pwa/sw.js` | Template service worker; melewati `/ads-demo/` & `/api/ads/` | Jangan hapus penanda `__CACHE_VERSION__` / `__PRECACHE_MANIFEST__` |
| `.github/workflows/deploy-pages.yml` | CI: Node 22 → `npm ci` → `npm run check` → deploy Pages | Variabel `VITE_*` diambil dari GitHub *repository variables* |

## 6. Variabel lingkungan (`.env`, nama saja)

| Variabel | Dipakai di | Fungsi | Kosong berarti |
|---|---|---|---|
| `VITE_GA_ID` | `src/analytics/analytics.ts` | ID Google Analytics 4 | Analytics mati |
| `VITE_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_APP_ID` | `src/cloud/config.ts` | Akun & simpan di awan | Tombol Akun disembunyikan |
| `VITE_ADS_CONFIG_URL` | `src/ads/adRuntime.ts` | Alamat konfigurasi backend iklan | Sistem iklan mati, tanpa permintaan jaringan |
| `OPENAI_API_KEY`, `OPENAI_IMAGE_MODEL`, `GEMINI_API_KEY`, `GEMINI_IMAGE_MODEL`, `PIXEL_TOOL_URL`, `PIXEL_TOOL_TOKEN` | `tools/map-editor/generators.ts` (via `.env.local`) | Mesin AI di Studio Objek editor | Hanya generator prosedural |
| `ADS_*` (PORT, HOST, DATA_DIR, CORS_ORIGINS, SESSION_SECRET, SECRET_KEY, ADMIN_USER, ADMIN_PASSWORD_HASH, VIEWER_*, REQUIRE_HTTPS, TRUST_PROXY) | `server/ads/main.ts` via `server/ads/.env` | Backend iklan | Lihat `server/ads/.env.example` |

Variabel berawalan `VITE_` **ikut tertanam di kode game yang diunduh pemain** — jadi bukan tempat menyimpan rahasia. Kunci Firebase untuk web memang dirancang publik (keamanan diatur `firestore.rules`), tetapi `.env.example` sebaiknya tetap berisi contoh kosong. Lihat [14](14_TECHNICAL_AUDIT.md) M-04.

## 7. Konfigurasi permainan (`src/config/`) — VERIFIED

| File | Objek | Parameter penting (nilai) | Dampak bila diubah |
|---|---|---|---|
| `gameConfig.ts` | `GAME_CONFIG` | `title`, `version`, `calendarStart` 2026-07-06, `dayCycle.openMinutes` 1020 (17.00), `closeMinutes` 1560 (02.00), `world.mapId` `main-street` (latar menu), `camera` (zoom 2–8, langkah [2,4,6,8], breakpoint sempit 700 px), `mainMenuPreviewMinutes` 1275 | Jam buka/tutup memengaruhi lamanya malam, simulasi, test |
| `economyConfig.ts` | `ECONOMY_CONFIG` | modal awal **500.000**, biaya operasional harian **10.000**, inflasi harga bahan 0,4%/hari, ayunan harga ±8%, faktor harga minimum 0,85, maks. 50 kemasan per baris | Langsung terasa di kesulitan |
| `balanceConfig.ts` | `BALANCE_CONFIG` | popularitas awal 10, rentang 0–100, maks. perubahan ±6/hari, bobot popularitas, 6 tingkat popularitas, cuaca awal `cerah` | Laju perkembangan |
| `demandConfig.ts` | (konfigurasi permintaan) | `baseCustomersPerDay` 18, dorongan loyalitas 0,25, malam larut mulai 22.00 (pengali makanan mengenyangkan 1,6), peluang ganti menu 0,6, durasi makan 6 mnt/item (8–30), pesan 3 mnt, kepuasan… | Jumlah & perilaku pelanggan |
| `SIM_CONFIG` di `src/systems/SalesSimulation.ts` baris ~83 | | `minutesPerSecond` **1,5** | Kecepatan jam malam (bukan di folder config — perhatikan) |
| `graphicsSettings.ts` | `GRAPHICS` | kualitas `auto`/`tinggi`/`hemat`; `auto` memakai jumlah inti, memori, sentuh (`resolveLowPower`) | Hemat = 30 FPS, peta cahaya setengah resolusi |
| `motionSettings.ts` | `MOTION` | kurangi animasi | |
| `uiSettings.ts` | | `autoScroll` | |

## 8. Saklar URL (feature/debug flags) — VERIFIED

| Saklar | Dibaca di | Efek |
|---|---|---|
| `?debug` | `isDebugMode()` `src/config/gameConfig.ts` baris 63 | Panel debug (`DebugPanel.ts`), tombol jam, `window.__game`, `window.__i18nMissing()`, `window.__ads`; analytics dimatikan |
| `?lang=en` / `?lang=id` | `src/i18n/i18n.ts` | Paksa bahasa |
| `?renderer=canvas` | `src/main.ts` baris 46 | Paksa Canvas 2D |
| `?adsdemo` | `src/ads/adRuntime.ts`, `BillboardRenderer` | Iklan contoh dari `public/ads-demo/` |

## 9. Pengaturan pemain (runtime)

Dashboard admin menyimpan bahasanya di `ja_admin_lang` (localStorage) dan sesi di `ja_admin_session` (sessionStorage), terpisah dari game.

Disimpan di LocalStorage — daftar lengkap kunci di [09 §4](09_DATA_STRUCTURE.md). Diubah lewat panel Suara & grafis, menu bahasa, papan stok.
