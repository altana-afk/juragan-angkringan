# Pengujian Multiplayer

## Ringkasan hasil M10 (6 Des 2026, siang)

- Vitest 712 (baru: event admin — picu/hentikan/matikan otomatis, harga dipotong server; pemangkasan data lama).
- Browser E2E 52 pemeriksaan (baru: pelanggan NPC + penjual + kucing di angkringan; HUD ponsel tidak terpotong).
- Admin E2E 35 pemeriksaan ponsel & desktop (baru: event dunia, satu lembar saja).
- Uji beban `server/multiplayer/test/load.mjs`: 25 pemain, 9 pemeriksaan lulus (hasil di `CLOUDFLARE_DEPLOYMENT.md`).
- Belum bisa diuji lokal: pemulihan titik-waktu (hanya ada di Cloudflare) — uji di lingkungan dev sebelum rilis.

## Ringkasan hasil M9 (6 Des 2026, siang)

- Vitest 710 (baru: `tests/multiplayer/events.test.ts` — jadwal deterministik & beda per room, rentang aktif & pengumuman,
  efek festival/kelangkaan/pesanan/listrik, harga beli NPC dipotong server sesuai event).
- Browser E2E 50 pemeriksaan (baru: chip event → panel Event dunia di ponsel).

## Ringkasan hasil M8 (6 Des 2026, siang)

- Vitest 706/706 (baru: `tests/multiplayer/rivalry.test.ts` — rumus reputasi & persaingan, tampilan reputasi/pesaing, urutan peringkat,
  reputasi turun bila pelanggan pulang kecewa).
- Browser E2E 49 pemeriksaan (baru: tab Peringkat di desktop & ponsel tanpa meluber).

## Ringkasan hasil M7 (6 Des 2026, siang)

- Vitest 702/702 (baru: `tests/multiplayer/invest.test.ts` — batas 51%, jual-beli lewat ledger, bagi hasil sekali per hari,
  kelompok: setor, beli atas nama kelompok, keluar dengan bagian kas, buyback, bagikan kas, batas 5 anggota, keluarkan anggota).
- Browser E2E 47 pemeriksaan (baru: HUD 6 tombol rapi di ponsel, tawarkan saham, beli 1%, buat kelompok).

## Ringkasan hasil perbaikan bug & M6 lanjutan (6 Des 2026, pagi)

| Pengujian | Hasil |
| --- | --- |
| `npx vitest run` | ✅ 695 / 695 (regresi bug: resep terbuka tetap, saldo dikirim saat ditolak, penyegaran angkringan; lisensi & racik) |
| `wrangler deploy --dry-run --env dev` | ✅ (bundle 227 KB) |
| E2E mutu / pasar / produksi / angkringan / dunia / M1 | ✅ 10 / 16 / 17 / 10 / 19 / 36 |
| `tests/e2e/multiplayer.py` (+ racik ponsel, bagikan resep, budi memakai lisensi & alice menerima bayaran) | ✅ 43 |
| Single-player smoke & lokasi | ✅ |

## Ringkasan hasil M6 (6 Des 2026)

| Pengujian | Hasil |
| --- | --- |
| `npx vitest run` | ✅ 689 / 689 (`tests/multiplayer/quality.test.ts` 11 test baru, termasuk migrasi v6→v7) |
| Typecheck game, server & panel; `wrangler deploy --dry-run --env dev` | ✅ (bundle 217 KB) |
| `node test/e2e-quality.mjs` (server lokal) | ✅ 10 pemeriksaan |
| E2E pasar / produksi / angkringan / dunia / M1 | ✅ 16 / 17 / 10 / 19 / 36 |
| `tests/e2e/multiplayer.py` (+ resep sendiri ponsel, menu pengunjung desktop) | ✅ 39 pemeriksaan, tanpa error console |
| `tests/e2e/smoke.py` & `locations.py` (Single-player) | ✅ |

## Ringkasan hasil Kontrol Admin (6 Des 2026)

| Pengujian | Hasil |
| --- | --- |
| `npx vitest run` | ✅ 678 / 678 (`tests/multiplayer/admin.test.ts` 11 test baru) |
| Typecheck game, server & panel; `wrangler deploy --dry-run --env dev` | ✅ |
| `tests/e2e/mp_admin.py` (panel admin ponsel & desktop, server lokal) | ✅ 27 pemeriksaan |
| E2E server pasar / produksi / angkringan / dunia / M1 | ✅ 16 / 17 / 10 / 19 / 36 |
| `tests/e2e/multiplayer.py`, `smoke.py`, `locations.py` | ✅ 34, Single-player lulus |

## Ringkasan hasil M5 (2 Des 2026, malam)

| Pengujian | Hasil |
| --- | --- |
| `npx vitest run` | ✅ 667 / 667 (`tests/multiplayer/market.test.ts` 9 test baru, termasuk migrasi v4→v5) |
| Typecheck game & server, `wrangler deploy --dry-run --env dev` | ✅ (bundle 174 KB) |
| `node test/e2e-market.mjs` (server lokal) | ✅ 16 pemeriksaan |
| E2E produksi / angkringan / dunia / M1 | ✅ 17 / 10 / 18 / 36 |
| `tests/e2e/multiplayer.py` (+ pasar ponsel & desktop) | ✅ 34 pemeriksaan, tanpa error console |
| `tests/e2e/smoke.py` & `locations.py` (Single-player) | ✅ |

## Ringkasan hasil M4 (2 Des 2026, malam)

| Pengujian | Hasil |
| --- | --- |
| `npx vitest run` | ✅ 658 / 658 (`tests/multiplayer/production.test.ts` 10 test baru, termasuk migrasi v3→v4) |
| Typecheck game & server, `wrangler deploy --dry-run --env dev` | ✅ (bundle 155 KB) |
| `node test/e2e-production.mjs` (server lokal) | ✅ 17 pemeriksaan |
| E2E angkringan / dunia / M1 | ✅ 10 / 18 / 36 |
| `tests/e2e/multiplayer.py` (+ alur Gudang ponsel & desktop) | ✅ 31 pemeriksaan, tanpa error console |
| `tests/e2e/smoke.py` & `locations.py` (Single-player) | ✅ |

Siklus produksi penuh (menit nyata) diuji di Vitest dengan jam dimajukan; E2E server menguji migrasi, gudang, beli/jual, hak pemilik.

## Ringkasan hasil M3 (2 Des 2026, malam)

| Pengujian | Hasil |
| --- | --- |
| `npx vitest run` | ✅ 648 / 648 (`tests/multiplayer/stall.test.ts` 12 test baru) |
| Typecheck game & server, `wrangler deploy --dry-run --env dev` | ✅ (bundle 135 KB) |
| `node test/e2e-stall.mjs` / `e2e-world.mjs` / `e2e-two-clients.mjs` | ✅ 10 / 18 / 36 |
| `tests/e2e/multiplayer.py` (masak, kunjungan, kembali ke dunia) | ✅ 27 pemeriksaan, tanpa error console |
| `tests/e2e/smoke.py` & `locations.py` (Single-player) | ✅ |

## Ringkasan hasil M2 (2 Des 2026, sore)

| Pengujian | Hasil |
| --- | --- |
| `npx vitest run` | ✅ 636 / 636 (termasuk `tests/multiplayer/world.test.ts`, 12 test) |
| Typecheck game & server | ✅ |
| `node test/e2e-world.mjs` (server lokal) | ✅ 18 pemeriksaan |
| `npm run test:e2e` (M1) | ✅ 36 pemeriksaan |
| `tests/e2e/multiplayer.py` (browser ponsel + desktop + Inggris) | ✅ 21 pemeriksaan, tanpa error console |
| `tests/e2e/smoke.py` & `tests/e2e/locations.py` (Single-player, 8 lokasi) | ✅ |
| `npm run build` | ✅ chunk Multiplayer 33 KB (gzip 11 KB), tetap terpisah |

Bug yang ditemukan & diperbaiki saat uji browser: panel lobby tetap tampil di atas peta (atribut `hidden` kalah CSS) dan
menu utama yang tersembunyi masih menangkap ketukan di atas peta.

## Ringkasan hasil M1 (2 Des 2026)

| Pengujian | Hasil |
| --- | --- |
| `npx tsc --noEmit` (game + test) | ✅ |
| `cd server/multiplayer && npx tsc --noEmit` (server, tipe Cloudflare) | ✅ |
| `npx vitest run` (semua test) | ✅ 624 / 624 lulus (test Gardi disesuaikan dengan teks cerita baru) |
| `npx vitest run tests/multiplayer` | ✅ 63 test baru |
| `tests/i18n.test.ts` | ✅ (71 teks Multiplayer punya terjemahan Inggris) |
| `npm run build` | ✅ Multiplayer di chunk terpisah `MultiplayerScreen-*.js` (17 KB, gzip 6 KB) |
| `server/multiplayer/test/e2e-two-clients.mjs` (server lokal workerd) | ✅ 36 pemeriksaan |
| `… --after-restart` (setelah server dimatikan & dinyalakan lagi) | ✅ 4 pemeriksaan |
| `wrangler deploy --dry-run --env dev` (validasi konfigurasi, tanpa deploy) | ✅ bundle 57 KB |
| `tests/e2e/multiplayer.py` (Chrome, ponsel 360 px + desktop 1280 px + Inggris) | ✅ 15 pemeriksaan, tanpa error console |
| `tests/e2e/smoke.py` (Single-player penuh, desktop & ponsel) | ✅ LULUS |

## Test unit & integrasi (Vitest)

Lokasi `tests/multiplayer/`. Kode server diuji dengan **SQLite asli** (`node:sqlite`) memakai skema migrasi
yang sama dengan Cloudflare (`helpers/sqlite.ts`), bukan data tiruan.

| File | Cakupan |
| --- | --- |
| `shared.test.ts` | Jam dunia (06:00 hari 1, 1 jam = 4 hari, jam mundur, rescale, 17.00 tidak dobel, catch-up dibatasi), protokol (pesan valid/ilegal/terlalu besar/di luar batas, field identitas palsu diabaikan), validasi nama/password/kapasitas/ID room, jeda sambung ulang |
| `auth.test.ts` | Token Firebase RS256 (asli diterima; kedaluwarsa, project/penerbit lain, kunci lain, kid tak dikenal, `alg none`, isi diubah → ditolak; cache kunci), token dev, tiket room (room lain/kedaluwarsa/tanda tangan salah), konfigurasi (login dev ditolak di produksi), hash password |
| `lobby.test.ts` | D1: kapasitas aman saat 30 pemain bergabung bersamaan, trigger + CHECK, batas room per akun & server, penguncian password, indeks dipakai. HTTP: wajib login, buat room, password salah/benar, tiket hanya untuk room itu, identitas dari tiket (bukan header client), isolasi room, room penuh, mode Firebase (username wajib & cache), CORS, body terlalu besar, room terakhir |
| `room.test.ts` | RoomCore: init idempotent, welcome, broadcast, gerak dibatasi 4×/dtk, status, pesan ilegal, banjir pesan → diputus, pemain normal tidak terganggu, keluar → offline, masuk lagi → data & posisi tetap, data bertahan setelah objek dibuat ulang (hibernasi/restart), koneksi digantikan, tiket sekali pakai, anggota baru tercatat, jam client tidak berpengaruh, isolasi dua room, statistik berkelompok, **25 pemain** (500 gerak → 12.000 pesan keluar < 2 dtk; reconnect massal) |

Menjalankan:

```bash
npx vitest run tests/multiplayer
npx vitest run           # semua (±4 menit)
```

## Uji dua klien terhadap server lokal

```bash
cd server/multiplayer
npm install
copy .dev.vars.example .dev.vars    # isi dua secret acak
npm run db:migrate:local
npm run dev                          # biarkan berjalan
# terminal lain:
npm run test:e2e                     # 36 pemeriksaan
# matikan server (Ctrl+C), nyalakan lagi (npm run dev), lalu:
node test/e2e-two-clients.mjs --after-restart
```

Jika muncul "Server sedang penuh", batas `MAX_ACTIVE_ROOMS` lokal tercapai karena banyak uji sebelumnya:
hapus `.wrangler/state` lalu jalankan migrasi lagi.

## Uji di browser (dua perangkat)

1. Isi `.env.local` dengan `VITE_MP_API_URL=http://localhost:8788` dan `VITE_MP_DEV_AUTH=1`, lalu jalankan
   `npm run mp:dev` (server) dan `npm run dev` (game) di dua terminal. Login pakai `?mpdev=nama`, bukan Firebase
   (lihat README.md bagian "Menjalankan Multiplayer saat `npm run dev`").
2. Otomatis: `python tests/e2e/multiplayer.py http://localhost:5173 [folder_screenshot]`.
3. Manual dengan HP sungguhan:
   - Jalankan Vite dengan `--host` (sudah bawaan di `vite.config.ts`), catat alamat "Network" (mis. `http://192.168.1.5:5173`).
   - Tambahkan alamat itu ke `ALLOWED_ORIGINS` di `.dev.vars` (`ALLOWED_ORIGINS=http://localhost:5173,http://192.168.1.5:5173`)
     dan isi `VITE_MP_API_URL=http://192.168.1.5:8788` (server: `npx wrangler dev --local --ip 0.0.0.0 --port 8788`).
   - Komputer: `…/?mpdev=alice`, HP: `…/?mpdev=budi`. Buat room di satu perangkat, gabung dari perangkat lain.

## Yang belum diuji (jujur)

- Login Firebase **asli** ke Worker yang ter-deploy: Worker sudah aktif (`/api/health` OK, permintaan tanpa login ditolak 401 dengan CORS benar), tetapi login dengan akun sungguhan perlu dicoba manual dari game.
  Verifikasi RS256 diuji dengan kunci buatan; jalur pengambilan kunci Google & REST Firestore belum dijalankan ke server Google sungguhan.
- Uji beban di Cloudflare sungguhan (M9).
- Perilaku hibernasi di Cloudflare produksi (lokal workerd tidak menghibernasikan sama persis).
