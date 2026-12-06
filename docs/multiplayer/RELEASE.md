# Daftar periksa rilis Multiplayer

Semua milestone M0–M10 selesai. Multiplayer **belum terlihat pemain** sampai game produksi dibangun dengan
`VITE_MP_API_URL` yang menunjuk server Multiplayer. Langkah yang menyentuh produksi **butuh persetujuan pemilik**.

## 1. Sebelum rilis (lingkungan dev Cloudflare)

- [ ] `npm run mp:deploy` (dev) → migrasi D1 & room otomatis (room schema v12).
- [ ] `MP_BASE=https://<worker-dev> npm run test:load` di `server/multiplayer` → semua lulus.
- [ ] Main 2 perangkat (ponsel + desktop) 1 hari game penuh: produksi, pasar, investasi, peringkat, event.
- [ ] Panel Admin: picu & hentikan 1 event, coba *Pulihkan ke waktu…* di room uji (hanya di dev).
- [ ] Dasbor Cloudflare: pemakaian DO GB-detik & baris tertulis < 70% kuota harian.

## 2. Keputusan pemilik

- [ ] Versi game & entri changelog pemain (`src/data/changelog.ts` + `src/i18n/en/changelog.ts`). Catatan: saat ini
      `package.json` = 0.24.0 sedangkan changelog teratas = 0.25.0 — samakan dulu.
- [ ] Paket Cloudflare: Free cukup untuk ±2 room penuh (25 pemain) per hari; lebih dari itu perlu Workers Paid.
- [ ] Nilai `MAX_ACTIVE_ROOMS`, `ADMIN_UIDS`, `ALLOWED_ORIGINS` untuk produksi.

## 3. Rilis (dengan persetujuan)

1. Deploy Worker produksi + migrasi D1 produksi.
2. Build game dengan `VITE_MP_API_URL=<url produksi>` → tombol Multiplayer muncul di menu utama.
3. Pantau 24 jam pertama: log Worker, kuota, laporan pemain. Rencana mundur: build ulang tanpa `VITE_MP_API_URL`
   (tombol hilang, data tetap aman di server).

## 4. Batasan yang diketahui

- Pelanggan di angkringan Multiplayer adalah tampilan (penjualan sungguhan dihitung server per jam game).
- Kiriman antar-pemain belum digambar sebagai gerobak di peta; status ada di panel Pasar.
- Visual bangunan produksi masih bentuk isometrik sementara (belum aset pixel art final).
- Pemulihan titik-waktu hanya bisa diuji di Cloudflare.
