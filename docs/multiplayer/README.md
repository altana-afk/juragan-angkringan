# Multiplayer Juragan Angkringan — Panduan Utama

Dokumen ini pintu masuk semua dokumentasi Multiplayer. Ditulis untuk pemilik proyek yang bukan
programmer: setiap istilah teknis dijelaskan singkat, dan setiap dokumen bisa dibaca terpisah.

## Status saat ini (2 Des 2026)

| Milestone | Isi | Status |
| --- | --- | --- |
| **M0** Audit & desain | Audit kode, arsitektur, ERD, API, WebSocket, estimasi kuota Cloudflare | ✅ Selesai |
| **M1** Fondasi Multiplayer | Login, profil, daftar/buat/gabung room, password, kapasitas 25, WebSocket, kehadiran pemain, waktu server, penyimpanan room, sambung ulang | ✅ Selesai, diuji, ter-deploy (dev) |
| M2 Angkringan & ekonomi dasar | Angkringan pemain 24 jam, pelanggan NPC, menu, stok, penjualan | ⏳ Belum dimulai (desain di `ECONOMY.md`) |
| M3 Kualitas & resep | Kualitas bahan, kesegaran, peracikan resep sendiri | ⏳ Belum |
| M4 Industri & produksi | Lahan, peternakan, pertanian, pabrik, produksi offline | ⏳ Belum |
| M5 Pasar & distribusi | Pasar NPC, pasar antar-pemain, kontrak, pengiriman | ⏳ Belum |
| M6 Investasi & kelompok | Saham, kepemilikan bersama, bagi hasil 17.00, kelompok usaha | ⏳ Belum |
| M7 Persaingan | Alokasi pelanggan bersama, perang harga, leaderboard | ⏳ Belum |
| M8 Event dunia | Festival, kelangkaan, pesanan besar | ⏳ Belum |
| M9 Uji beban & rilis | Stress test, kuota, panduan rilis | ⏳ Belum |

**Penting:** Multiplayer belum di-deploy ke Cloudflare. Semua pengujian berjalan di server lokal
(`wrangler dev`) yang memakai mesin yang sama dengan Cloudflare (workerd). Deploy menunggu persetujuanmu —
langkahnya di `CLOUDFLARE_DEPLOYMENT.md`.

Yang bisa dilakukan pemain di M1: login, membuat room (nama, password opsional, kapasitas 5–25),
melihat daftar room, bergabung (dengan password jika ada), melihat siapa saja yang online/offline secara
langsung, melihat jam dunia bersama, keluar, dan masuk lagi tanpa kehilangan data. Angkringan dan ekonomi
bersama **belum ada** — layar room menuliskan hal ini dengan jujur.

## Single-player tidak berubah

- Single-player tetap offline, tetap memakai LocalStorage (save v15), siklus hari, dan ekonominya sendiri.
- Kode Multiplayer dimuat terpisah (file `MultiplayerScreen-*.js`, ±17 KB) **hanya** saat tombol
  Multiplayer ditekan.
- Tombol Multiplayer hanya muncul jika `VITE_MP_API_URL` diisi. Tanpa itu, game sama persis seperti sebelumnya.
- Seluruh test lama tetap dijalankan (lihat `TESTING.md`).

## Peta dokumen

| Dokumen | Isi |
| --- | --- |
| `AUDIT-M0.md` | Hasil audit kode: kondisi proyek, perbedaan dokumen vs kode, sistem yang bisa dipakai ulang, risiko |
| `ARCHITECTURE.md` | Gambaran sistem, keputusan teknis (dan alasannya), struktur folder & file, hubungan antarfile |
| `DATABASE.md` | ERD lengkap (M1–M8), tabel yang sudah dibuat, indeks, migrasi, backup |
| `API.md` | Daftar alamat HTTP server, contoh permintaan & jawaban, kode error |
| `WEBSOCKET.md` | Pesan realtime, heartbeat, sambung ulang, batas pesan |
| `ECONOMY.md` | Aturan ekonomi bersama (desain M2–M8): transaksi atomik, produksi offline, alokasi pelanggan |
| `TIME_SYSTEM.md` | Jam dunia (1 jam nyata = 4 hari game), jadwal 17.00, pemrosesan offline |
| `SECURITY.md` | Login, tiket room, validasi, pembatasan, anti-curang |
| `CLOUDFLARE_DEPLOYMENT.md` | Estimasi kuota gratis, cara deploy (manual), monitoring, backup & restore, troubleshooting |
| `TESTING.md` | Cara menjalankan semua test dan uji dua perangkat |
| `CHANGELOG.md` | Riwayat perubahan Multiplayer |

## Cara cepat mencoba di komputer sendiri (tanpa akun Cloudflare)

Butuh Node.js 22+. Buka tiga terminal di folder proyek:

```bash
# Terminal 1 — server Multiplayer lokal
cd server/multiplayer
npm install
copy .dev.vars.example .dev.vars        # Windows (Mac/Linux: cp). Lalu isi dua secret acak di dalamnya.
npm run db:migrate:local
npm run dev                              # http://localhost:8788

# Terminal 2 — game, diarahkan ke server lokal, dengan login dev
#   Windows PowerShell:
$env:VITE_MP_API_URL="http://localhost:8788"; $env:VITE_MP_DEV_AUTH="1"; npx vite --port 5173
#   Mac/Linux:
VITE_MP_API_URL=http://localhost:8788 VITE_MP_DEV_AUTH=1 npx vite --port 5173
```

Lalu buka dua jendela browser (atau satu di HP lewat alamat jaringan yang ditampilkan Vite):

- `http://localhost:5173/?mpdev=alice`
- `http://localhost:5173/?mpdev=budi`

`?mpdev=nama` adalah login khusus pengembangan (tanpa Firebase). Login ini **tidak ada** di build produksi
dan ditolak server jika `ENVIRONMENT` bukan `development`.

Untuk menguji dengan akun Firebase asli, lihat `CLOUDFLARE_DEPLOYMENT.md` bagian "Lingkungan dev di Cloudflare".

## Istilah singkat

- **Worker**: program kecil di server Cloudflare yang menjawab permintaan HTTP (daftar room, buat room, dst.).
- **Durable Object (DO)**: "otak" satu room. Satu room = satu objek, yang memegang koneksi pemain dan database room itu.
- **D1**: database SQL Cloudflare untuk data lintas room (profil, daftar room, keanggotaan).
- **WebSocket**: saluran realtime dua arah antara game dan room (untuk kabar "budi masuk", dst.).
- **Hibernasi**: room "tidur" saat sepi tanpa memutus pemain, sehingga tidak menghabiskan kuota.
- **Tiket room**: kunci sekali pakai berumur 60 detik untuk membuka koneksi ke satu room.
- **Idempotent**: proses yang aman dijalankan dua kali (hasilnya tetap sama, tidak dobel).
