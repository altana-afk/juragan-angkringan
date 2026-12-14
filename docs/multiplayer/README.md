# Multiplayer Juragan Angkringan — Panduan Utama

Dokumen ini pintu masuk semua dokumentasi Multiplayer. Ditulis untuk pemilik proyek yang bukan
programmer: setiap istilah teknis dijelaskan singkat, dan setiap dokumen bisa dibaca terpisah.

## Status saat ini (2 Des 2026)

| Milestone | Isi | Status |
| --- | --- | --- |
| **M0** Audit & desain | Audit kode, arsitektur, ERD, API, WebSocket, estimasi kuota Cloudflare | ✅ Selesai |
| **M1** Fondasi Multiplayer | Login, room, password, kapasitas 25, WebSocket, kehadiran, waktu server, sambung ulang | ✅ Selesai, diuji, ter-deploy (dev) |
| **M2** Dunia produksi bersama — fondasi | Tahap A (integrasi & ADR) + Tahap B: peta 40 plot, kepemilikan, beli plot, bangun (konstruksi), dompet & ledger, sinkronisasi, info pemilik | ✅ Selesai & diuji lokal (server dev di Cloudflare perlu deploy ulang) |
| **M3** Angkringan pribadi & kunjungan | Tahap D + angkringan dasar Multiplayer: lokasi, upgrade, menu & harga, masak, penjualan server 24 jam (juga offline), laporan, kunjungan hanya-lihat | ✅ Selesai & diuji lokal (jalankan `npm run mp:deploy`) |
| **M4** Bangunan produksi & ekonomi | Tahap C: produksi per siklus (juga offline), gudang pribadi & kapasitas, cold storage, biaya operasional, pajak lahan, naik level, nyalakan/matikan, bahan gudang dipakai memasak | ✅ Selesai & diuji lokal (jalankan `npm run mp:deploy`) |
| **M5** Pasar & distribusi | Etalase antar pemain, pengiriman dengan waktu tempuh, kontrak pemasok harian dengan escrow, komisi & ongkir, pasar NPC sebagai penyangga | ✅ Selesai & diuji lokal (jalankan `npm run mp:deploy`) |
| **Admin** Kontrol admin | Panel terpisah (`npm run mp:admin`): buat/hapus/pulihkan room, kelola saldo/plot/bangunan, kick & larangan, reset progres, log admin, hapus permanen otomatis — lihat `ADMIN.md` | ✅ Selesai & diuji lokal (jalankan `npm run mp:deploy`) |
| **M6** Kualitas & resep sendiri | Mutu 0–100 per batch & porsi, kesegaran, mutu ikut barang di pasar/kiriman/kontrak, porsi bermutu lebih laku, peracik resep sendiri (profil rasa, 5 tingkat kecocokan, uji coba bahan sungguhan) | ✅ Selesai & diuji lokal (jalankan `npm run mp:deploy`) |
| M7 Investasi & kelompok usaha | 6 Des 2026 | ✅ Selesai |
| M8 Persaingan & reputasi | 6 Des 2026 | ✅ Selesai |
| M9 Event dunia | 6 Des 2026 | ✅ Selesai |
| M10 Pengalaman dunia, performa & rilis | Tahap E + uji beban, kuota, pemulihan | ✅ Selesai 6 Des 2026 — rilis menunggu keputusan pemilik (`RELEASE.md`) |
| **M11** Audit & keseimbangan aset/pegawai | Audit (`AUDIT-ASET-PEGAWAI.md`), simulasi & angka disetujui (`BALANCE-M11.md`) | ✅ Selesai 6 Des 2026 |
| **M12** Penghancuran bangunan | Hancurkan/batalkan bangunan sendiri, 40%/80% kembali, plot tetap milik pemain | ✅ Selesai & diuji lokal 6 Des 2026 |
| **M13** Pasar lahan | Investasi › Peluang: jual beli plot kosong & plot + bangunan, cari & filter, riwayat | ✅ Selesai & diuji lokal 6 Des 2026 |
| **M14** Fondasi pegawai | Menu Pegawai, kandidat, rekrut/jeda/berhentikan, gaji per hari game, perbaikan pajak offline | ✅ Selesai & diuji lokal 6 Des 2026 |
| **M15** Asisten Angkringan | Masak otomatis per menu (pemicu & jumlah), gudang saja / boleh beli dengan anggaran, riwayat | ✅ Selesai & diuji lokal 6 Des 2026 |
| **M16** Asisten Promosi | Tambahan pelanggan dibatasi sisa kursi, sakelar promosi, kontribusi hari ini & 7 hari vs biaya | ✅ Selesai & diuji lokal 6 Des 2026 |
| **M17** Asisten Produksi | Manajemen gudang, jual barang hampir basi, beli bahan input — tiga sakelar terpisah, riwayat | ✅ Selesai & diuji lokal 6 Des 2026 |
| **M18** Integrasi & keseimbangan | Lockstep Asisten Produksi, `settle` tiap jam game, tiga asisten bersamaan, offline panjang, jaringan putus, 25 pemain | ✅ Selesai & diuji lokal 6 Des 2026 |

Urutan milestone yang belum dimulai disusun ulang pada 2 Des 2026 agar keputusan dunia baru masuk tanpa bentrok nomor
(alasan di `WORLD-INTEGRATION.md` §7).

**Penting:** Multiplayer belum di-deploy ke Cloudflare. Semua pengujian berjalan di server lokal
(`wrangler dev`) yang memakai mesin yang sama dengan Cloudflare (workerd). Deploy menunggu persetujuanmu —
langkahnya di `CLOUDFLARE_DEPLOYMENT.md`.

Yang bisa dilakukan pemain di M1: login, membuat room (nama, password opsional, kapasitas 5–25),
melihat daftar room, bergabung (dengan password jika ada), melihat siapa saja yang online/offline secara
langsung, melihat jam dunia bersama, keluar, dan masuk lagi tanpa kehilangan data. Angkringan dan ekonomi
bersama **belum ada** — layar room menuliskan hal ini dengan jujur.

## Deploy server dev (setiap kali server berubah)

Dari folder proyek: `npm run mp:deploy` (menjalankan migrasi D1 dev lalu `wrangler deploy --env dev`).
Lalu `npm run dev` untuk mencoba game lokal dengan server dev Cloudflare (`.env`: `VITE_MP_API_URL=https://juragan-mp-dev.itoram004.workers.dev`).

## Single-player tidak berubah

- Single-player tetap offline, tetap memakai LocalStorage (save v15), siklus hari, dan ekonominya sendiri.
- Kode Multiplayer dimuat terpisah (file `MultiplayerScreen-*.js`, ±17 KB) **hanya** saat tombol
  Multiplayer ditekan.
- Tombol Multiplayer hanya muncul jika `VITE_MP_API_URL` diisi. Tanpa itu, game sama persis seperti sebelumnya.
- Seluruh test lama tetap dijalankan (lihat `TESTING.md`).

## Peta dokumen

| Dokumen | Isi |
| --- | --- |
| `WORLD-INTEGRATION.md` | Laporan integrasi dunia produksi bersama & angkringan pribadi, konflik & solusi, roadmap baru |
| `WORLD-ARCHITECTURE.md` | ADR dunia, struktur plot & bangunan, hak akses, sinkronisasi, alur area, file M2 |
| `AUDIT-M0.md` | Hasil audit kode: kondisi proyek, perbedaan dokumen vs kode, sistem yang bisa dipakai ulang, risiko |
| `ARCHITECTURE.md` | Gambaran sistem, keputusan teknis (dan alasannya), struktur folder & file, hubungan antarfile |
| `DATABASE.md` | ERD lengkap (M1–M8), tabel yang sudah dibuat, indeks, migrasi, backup |
| `API.md` | Daftar alamat HTTP server, contoh permintaan & jawaban, kode error |
| `WEBSOCKET.md` | Pesan realtime, heartbeat, sambung ulang, batas pesan |
| `RELEASE.md` | Daftar periksa rilis Multiplayer ke pemain (langkah, yang perlu disetujui, risiko) |
| `ECONOMY.md` | Aturan ekonomi bersama (desain M2–M8): transaksi atomik, produksi offline, alokasi pelanggan |
| `TIME_SYSTEM.md` | Jam dunia (1 jam nyata = 4 hari game), jadwal 17.00, pemrosesan offline |
| `SECURITY.md` | Login, tiket room, validasi, pembatasan, anti-curang |
| `CLOUDFLARE_DEPLOYMENT.md` | Estimasi kuota gratis, cara deploy (manual), monitoring, backup & restore, troubleshooting |
| `TESTING.md` | Cara menjalankan semua test dan uji dua perangkat |
| `BOT.md` | Bot pemain multiplayer (strategi, persona, admin) |
| `SP_BOT.md` | Bot single player (runner VPS, leaderboard) |
| `BOT_ACTIVITY.md` | Global Bot Activity Manager: satu aktivitas per bot (SP / MP satu room), scheduler pusat, lock, pemulihan |
| `CHANGELOG.md` | Riwayat perubahan Multiplayer |

## Menjalankan Multiplayer saat `npm run dev`

`npm run dev` **hanya** menyalakan game (Vite, port 5173). Server Multiplayer tidak ikut jalan. Game
menghubungi alamat di `VITE_MP_API_URL`. Vite membaca `.env`, lalu `.env.local` **menimpanya**, jadi
periksa kedua file itu.

Ada dua mode. Pilih salah satu, karena cara login-nya berbeda:

| Mode | `VITE_MP_API_URL` | Login | Server yang perlu dijalankan |
| --- | --- | --- | --- |
| **A. Firebase asli** | `https://juragan-mp-dev.<subdomain>.workers.dev` | Akun Firebase (tombol Akun) | Tidak ada: server staging di Cloudflare |
| **B. Server lokal** | `http://localhost:8788` | `?mpdev=nama` di alamat. **Akun Firebase ditolak** (server lokal memakai `AUTH_MODE=dev`) | `npm run mp:dev` di terminal kedua |

Gejala salah mode:

- Pesan "Server Multiplayer lokal (http://localhost:8788) belum jalan": mode B, tetapi `npm run mp:dev` belum dijalankan.
- Login Firebase berhasil, tetapi Multiplayer menolak atau meminta masuk lagi: mode B dipakai dengan akun Firebase. Pindah ke mode A, atau pakai `?mpdev=nama`.
- Mode A tetap gagal: buka `<URL>/api/health` di browser. Jika tidak menjawab `{"ok":true,...}`, Worker belum di-deploy (lihat `CLOUDFLARE_DEPLOYMENT.md`).

Ubah `.env`/`.env.local` lalu **matikan dan jalankan ulang** `npm run dev`, karena Vite hanya membaca env saat start.

### Mode B: server lokal (tanpa akun Cloudflare)

Butuh Node.js 22+. Persiapan sekali:

```bash
cd server/multiplayer
npm install
copy .dev.vars.example .dev.vars        # Windows (Mac/Linux: cp). Lalu isi dua secret acak di dalamnya.
```

Di `.env.local` (folder proyek):

```
VITE_MP_API_URL=http://localhost:8788
VITE_MP_DEV_AUTH=1
```

Jalankan dua terminal dari folder proyek:

```bash
npm run mp:dev     # Terminal 1: migrasi D1 lokal + server di http://localhost:8788
npm run dev        # Terminal 2: game di http://localhost:5173
```

Lalu buka dua jendela browser (atau satu di HP lewat alamat jaringan yang ditampilkan Vite):

- `http://localhost:5173/?mpdev=alice`
- `http://localhost:5173/?mpdev=budi`

`?mpdev=nama` adalah login khusus pengembangan (tanpa Firebase). Login ini **tidak ada** di build produksi
dan ditolak server jika `ENVIRONMENT` bukan `development`.

### Mode A: akun Firebase asli

Isi `VITE_MP_API_URL` dengan alamat Worker staging lalu jalankan `npm run dev` saja. Cara deploy Worker-nya
ada di `CLOUDFLARE_DEPLOYMENT.md` bagian "Lingkungan dev di Cloudflare". Catatan: staging menjalankan
kode server versi terakhir yang di-deploy. Perubahan server yang belum di-deploy hanya bisa diuji lewat mode B.

## Istilah singkat

- **Worker**: program kecil di server Cloudflare yang menjawab permintaan HTTP (daftar room, buat room, dst.).
- **Durable Object (DO)**: "otak" satu room. Satu room = satu objek, yang memegang koneksi pemain dan database room itu.
- **D1**: database SQL Cloudflare untuk data lintas room (profil, daftar room, keanggotaan).
- **WebSocket**: saluran realtime dua arah antara game dan room (untuk kabar "budi masuk", dst.).
- **Hibernasi**: room "tidur" saat sepi tanpa memutus pemain, sehingga tidak menghabiskan kuota.
- **Tiket room**: kunci sekali pakai berumur 60 detik untuk membuka koneksi ke satu room.
- **Idempotent**: proses yang aman dijalankan dua kali (hasilnya tetap sama, tidak dobel).
