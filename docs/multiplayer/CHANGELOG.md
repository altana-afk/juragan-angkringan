# Changelog Multiplayer

Versi game Single-player tidak dinaikkan: Multiplayer belum dirilis ke pemain (tombolnya tersembunyi
sampai `VITE_MP_API_URL` diisi). Entri changelog game (`src/data/changelog.ts`) ditambahkan saat rilis.

## 2026-12-02 — M0 Audit & desain

- Audit kode & dokumen (`AUDIT-M0.md`): baseline 560/561 test, perbedaan versi (0.25.0 vs 0.24.0, save v15 vs v14),
  sisa kode iklan yang yatim, sistem yang bisa dipakai ulang, risiko, batasan Cloudflare Free.
- Desain arsitektur (15 keputusan teknis), ERD lengkap M1–M8, API, WebSocket, sistem waktu, ekonomi, keamanan.
- Estimasi kuota Cloudflare Free untuk 4 skenario (M1 dan setelah ekonomi).

## 2026-12-02 — M1 Fondasi Multiplayer

**Server** (`server/multiplayer/`, Cloudflare Workers + Durable Objects SQLite + D1):
- Login dengan token Firebase yang diverifikasi server; username dari profil akun; login dev khusus lokal.
- Lobby HTTP: profil, daftar room, buat room (nama, password opsional, kapasitas 2–25), gabung, room terakhir.
- Password room PBKDF2 + penguncian 15 menit setelah 5 kali salah. Batas 3 room per akun, batas room server.
- Tiket WebSocket 60 detik, sekali pakai, hanya untuk satu room.
- Satu Durable Object per room: kehadiran pemain realtime, status, titik gerak, jam dunia dari server,
  data room tersimpan (bertahan saat semua offline / hibernasi / restart), satu akun satu koneksi,
  pembatas pesan, statistik pemakaian kuota.
- Migrasi D1 `0001_init.sql`, migrasi room v1.

**Game:**
- Tombol 🌐 Multiplayer di menu utama (hanya jika server diatur), dimuat terpisah.
- Lobby: daftar room (🔒, pemain, online, pemilik), Lanjutkan room terakhir, buat room (pilihan kapasitas
  berupa chip), gabung dengan password.
- Room: jam dunia bersama, jumlah online, daftar pemain online/offline, notifikasi masuk/keluar,
  status koneksi & sambung ulang otomatis, peringatan saat akun dibuka di perangkat lain.
- Dua bahasa (Indonesia/Inggris). Mobile portrait 360 px & desktop.

**Test:** 63 test Vitest baru, E2E dua klien (36 + 4 pemeriksaan), E2E browser (15), smoke Single-player lulus.

**Belum:** angkringan & ekonomi bersama (M2+), dunia visual bersama (M2), deploy ke Cloudflare (menunggu persetujuan),
peringatan kuota otomatis & endpoint pemulihan room (M9).
