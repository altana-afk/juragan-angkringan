# Pengujian Multiplayer

## Ringkasan hasil (2 Des 2026)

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

1. Jalankan server lokal (di atas) dan game: `VITE_MP_API_URL=http://localhost:8788 VITE_MP_DEV_AUTH=1 npx vite --port 5173`.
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
