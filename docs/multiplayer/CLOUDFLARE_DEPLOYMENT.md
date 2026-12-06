# Cloudflare: Kuota, Deployment, Monitoring, Backup

> **Ter-deploy (2 Des 2026):** lingkungan `dev` aktif di https://juragan-mp-dev.itoram004.workers.dev (D1 `juragan_mp_dev` termigrasi, `TICKET_SECRET` terpasang). Produksi belum.
> Tidak ada yang mengubah DNS, domain, atau mengaktifkan layanan berbayar.

## 1. Layanan yang dipakai

| Layanan | Dipakai? | Untuk |
| --- | --- | --- |
| Workers | ✅ | HTTP API lobby, verifikasi login, tiket |
| Durable Objects (SQLite) | ✅ | Satu objek per room: WebSocket + database room |
| D1 | ✅ | Profil, daftar room, keanggotaan, audit lobby |
| R2 | ❌ (opsional nanti) | Ekspor backup jangka panjang |
| KV | ❌ | Tidak perlu (D1 + cache memori cukup) |
| Queues | ❌ | Tidak perlu |
| Cron Triggers | ❌ | Diganti **alarm Durable Object** per room (Cron Free hanya 5 per akun) |

## 2. Batas paket Free (diperiksa 2 Des 2026 di dokumentasi resmi)

| Batas | Nilai Free |
| --- | --- |
| Workers: permintaan | 100.000 / hari (reset 00.00 UTC) |
| Workers: CPU per permintaan HTTP | 10 ms |
| Workers: memori | 128 MB per isolate |
| Workers: subrequest | 50 per permintaan |
| Cron Triggers | 5 per akun |
| Durable Objects: permintaan | 100.000 / hari (pesan WebSocket masuk dihitung 20 : 1) |
| Durable Objects: durasi | 13.000 GB-detik / hari (tidak dihitung saat hibernasi) |
| Durable Objects: baris dibaca / ditulis | 5 juta / 100.000 per hari |
| Durable Objects: penyimpanan | 5 GB total akun; hanya backend SQLite |
| Durable Objects: pesan WebSocket | maks 32 MiB per pesan masuk |
| D1: baris dibaca / ditulis | 5 juta / 100.000 per hari |
| D1: ukuran database / total | 500 MB / 5 GB; 10 database per akun |
| D1: query per pemanggilan Worker | 50 |
| D1 Time Travel | 7 hari |

Jika satu batas terlampaui, operasi jenis itu **gagal sampai reset 00.00 UTC (07.00 WIB)** — pemain akan
melihat "Terjadi kesalahan di server".

## 3. Estimasi pemakaian

### Asumsi

- Setiap pemain aktif 2 jam/hari. Heartbeat tiap 25 dtk (dianggap ikut dihitung, walau dijawab otomatis — angka aman).
- Durable Object tetap di memori ±10 detik setelah kejadian terakhir sebelum hibernasi (perkiraan; Cloudflare tidak
  menerbitkan angka pasti). Durasi ditagih 128 MB → 1 detik bangun = 0,125 GB-detik.
- **M1** (sekarang): pesan hanya heartbeat, ping 5 menit, masuk/keluar.
- **M2+** (perkiraan setelah ekonomi): 1 aksi ekonomi tiap 20 detik per pemain aktif (±4 baris tertulis per aksi),
  penjualan disimpan per hari game (±5 baris per angkringan per 15 menit nyata). Room dianggap bangun terus selama
  ada pemain aktif: ±6 jam/hari (5 pemain), ±14 jam/hari (25 pemain).

### M1 (fondasi, kondisi sekarang)

| Skenario | DO permintaan | DO GB-detik | D1 tulis | D1 baca | Worker permintaan |
| --- | --- | --- | --- | --- | --- |
| 1 room × 5 | ±100 | ±175 (1%) | ±50 | ±3.000 | ±100 |
| 1 room × 25 | ±500 | ±875 (7%) | ±250 | ±15.000 | ±500 |
| 5 room × 25 | ±2.500 | ±4.400 (34%) | ±1.250 | ±75.000 | ±2.500 |
| 10 room × 25 | ±5.000 | ±8.800 (67%) | ±2.500 | ±150.000 | ±5.000 |

**Kesimpulan M1:** semua skenario masih di dalam paket gratis. Batas `MAX_ACTIVE_ROOMS = 10` menjaga agar tidak lewat.

### M2+ (perkiraan setelah ekonomi bersama berjalan)

| Skenario | DO GB-detik | DO baris tertulis | DO permintaan | Status |
| --- | --- | --- | --- | --- |
| 1 room × 5 | ±2.700 (21%) | ±9.600 (10%) | ±300 | ✅ |
| 1 room × 25 | ±6.300 (48%) | ±48.000 (48%) | ±1.100 | ✅ |
| 5 room × 25 | ±31.500 (**242%**) | ±240.000 (**240%**) | ±5.500 | ❌ |
| 10 room × 25 | ±63.000 (**485%**) | ±480.000 (**480%**) | ±11.000 | ❌ |

**Bottleneck:** (1) durasi Durable Object (GB-detik) dan (2) baris tertulis di SQLite room. Permintaan Worker,
D1, dan penyimpanan masih jauh dari batas. Perkiraan kapasitas gratis setelah ekonomi: **±2 room penuh (25 pemain)**
atau ±8–10 room kecil (5 pemain).

### Cara menekan pemakaian (sudah / akan diterapkan)

| Teknik | Status |
| --- | --- |
| Hibernasi WebSocket + heartbeat auto-response | ✅ M1 |
| Tidak ada loop per detik; waktu dari jangkar | ✅ M1 |
| Posisi disimpan saat keluar, statistik ditulis berkelompok | ✅ M1 |
| Batas pesan per koneksi, batas ukuran pesan & body | ✅ M1 |
| Batas jumlah room server (`MAX_ACTIVE_ROOMS`) & per akun (3) | ✅ M1 |
| Penjualan & produksi disimpan sebagai agregat per hari game | 📝 M2/M4 |
| Aksi ekonomi dikelompokkan (mis. beli beberapa barang = 1 aksi) | 📝 M2 |
| Pemantauan otomatis + peringatan saat > 70% kuota | ⏳ Sebagian: penghitung pemakaian per room (`usage_daily`) + alamat admin. Peringatan otomatis belum (M9). |

### Pindah ke paket berbayar

Konfigurasi tidak perlu diubah: kode yang sama berjalan di Workers Paid. Periksa harga terbaru di
<https://developers.cloudflare.com/durable-objects/platform/pricing/> dan
<https://developers.cloudflare.com/d1/platform/pricing/> sebelum memutuskan. Saat pindah, naikkan `MAX_ACTIVE_ROOMS`.

### Hasil uji beban (M10, 6 Des 2026, server lokal)

`cd server/multiplayer && npm run test:load` — 25 pemain dalam 1 room selama 45 detik, tiap pemain memasak, beli bahan,
membuka pasar/peringkat/angkringan orang lain:

| Ukuran | Hasil |
| --- | --- |
| Aksi ekonomi | 875 · p50 5 ms · p95 14 ms · maks 33 ms |
| Pesan diterima per pemain | ±13 / detik (terutama penyegaran angkringan & pasar yang sedang dibuka) |
| Koneksi putus / error server | 0 / 0 |
| Masuk lagi setelah semua keluar | 25/25 dunia & angkringan utuh |

Pesan keluar dari server tidak ditagih Cloudflare; yang ditagih pesan masuk (20 : 1). Client game tidak mengirim posisi
avatar, jadi pesan masuk per pemain aktif ±1 aksi / 5–20 detik → perkiraan kuota di atas tetap berlaku. Uji ulang di
lingkungan dev Cloudflare (bukan produksi): `MP_BASE=https://<worker-dev> npm run test:load` sebelum rilis.

### Pemangkasan otomatis (M10)

Sekali per 24 jam (saat ada pemain masuk): `processed_actions` > 30 hari nyata, `stall_days` / `owner_days` / `dividends`
> 30 hari game dihapus. Ledger & audit_log disimpan (bukti keuangan).

## 4. Kebutuhan akun & kredensial

| Kebutuhan | Cara mendapatkan | Disimpan di |
| --- | --- | --- |
| Akun Cloudflare (gratis) | <https://dash.cloudflare.com/sign-up> | — |
| Login Wrangler | `npx wrangler login` (membuka browser, izinkan) | di komputermu (bukan di repo) |
| ID database D1 | keluar dari `npx wrangler d1 create juragan_mp_dev` | `wrangler.toml` (bukan rahasia) |
| `TICKET_SECRET` | buat acak: `node -e "console.log(crypto.randomUUID()+crypto.randomUUID())"` | `npx wrangler secret put TICKET_SECRET --env dev` |
| Project Firebase | sudah ada: `juragan-angkringan` | `FIREBASE_PROJECT_ID` di `wrangler.toml` |

**Jangan** menaruh secret di source code, commit, atau chat. `.dev.vars` sudah diabaikan git.

## 5. Langkah deploy lingkungan "dev" di Cloudflare (manual)

Dari folder `server/multiplayer`:

```bash
npm install
npx wrangler login
npx wrangler d1 create juragan_mp_dev
#   → salin "database_id" ke wrangler.toml bagian [[env.dev.d1_databases]]
npx wrangler d1 migrations apply juragan_mp_dev --remote --env dev
npx wrangler secret put TICKET_SECRET --env dev
#   → tempel teks acak ≥ 32 karakter
#   → cek ALLOWED_ORIGINS di [env.dev.vars] berisi alamat game (mis. https://altana-afk.github.io) — origin saja, tanpa path
#   → isi ADMIN_UIDS di [env.dev.vars] dengan UID Firebase-mu (lihat ADMIN.md)
npx wrangler deploy --env dev
#   → alamat: https://juragan-mp-dev.<subdomain-akunmu>.workers.dev
curl https://juragan-mp-dev.<subdomain>.workers.dev/api/health
```

Lingkungan `dev` memakai `AUTH_MODE=firebase` (akun asli) dan `ENVIRONMENT=staging`, terpisah dari produksi.
Cron harian (hapus permanen room arsip ≥ 7 hari) ikut ter-deploy dari `[env.dev.triggers]` — gratis di paket Free.
Untuk produksi nanti, salin blok `[env.dev]` menjadi `[env.production]` dengan database D1 sendiri.

### Menyambungkan game

- **Lokal:** isi `VITE_MP_API_URL=https://juragan-mp-dev.<subdomain>.workers.dev` di `.env`, jalankan `npm run dev`.
- **GitHub Pages:** (1) GitHub → Settings → Secrets and variables → Actions → **Variables** → tambah
  `VITE_MP_API_URL`. (2) Di `.github/workflows/deploy-pages.yml`, bagian `env:` langkah "Typecheck, unit test & build",
  tambahkan satu baris di bawah `VITE_FIREBASE_APP_ID`:
  `VITE_MP_API_URL: ${{ vars.VITE_MP_API_URL }}`
  (file workflow tidak bisa saya ubah dari jarak jauh). Kosong = tombol Multiplayer tersembunyi.
- **itch.io:** tambahkan alamat itch (mis. `https://html-classic.itch.zone`) ke `ALLOWED_ORIGINS`, lalu deploy ulang Worker.
- Firebase tidak perlu diubah: Worker membaca `users/{uid}` lewat REST (aturan `users` sudah `allow read: if true`).

## 6. Monitoring kuota

| Di mana | Apa yang dilihat |
| --- | --- |
| Dashboard Cloudflare → Workers & Pages → `juragan-mp-dev` → Metrics | permintaan, error, CPU |
| Dashboard → Durable Objects → `RoomDO` | permintaan, durasi (GB-detik), penyimpanan |
| Dashboard → D1 → `juragan_mp_dev` → Metrics | baris dibaca/ditulis, ukuran |
| `GET /api/admin/rooms/{id}/usage` (uid kamu di `ADMIN_UIDS`) | per room: pesan masuk/keluar, koneksi, ditolak per hari (14 hari) |
| `npx wrangler tail --env dev` | log langsung (error `lobby_error`, `online_update_failed`, `config_error`) |

Saran: cek Metrics seminggu sekali saat uji coba; jika GB-detik harian > 9.000 atau baris tertulis > 70.000,
batasi room baru (`MAX_ACTIVE_ROOMS`) atau pertimbangkan paket berbayar.

## 7. Backup & restore

**D1 (Time Travel, 7 hari di Free):**

```bash
npx wrangler d1 time-travel info juragan_mp_dev --env dev                       # bookmark sekarang
npx wrangler d1 time-travel info juragan_mp_dev --env dev --timestamp=2026-12-05T10:00:00+07:00
npx wrangler d1 time-travel restore juragan_mp_dev --env dev --timestamp=<UNIX>  # MENIMPA database
```

Restore mengembalikan bookmark kondisi sebelumnya — simpan, untuk membatalkan restore jika keliru.

**Ekspor manual (disarankan sebelum migrasi):**

```bash
npx wrangler d1 export juragan_mp_dev --remote --env dev --output backup-YYYYMMDD.sql
```

**Database room (Durable Object):** point-in-time recovery 30 hari lewat panel Admin → room → *Pulihkan ke waktu…*
(memakai `getBookmarkForTime` / `onNextSessionRestoreBookmark`). Prosedur: catat waktu kejadian → pulihkan ke beberapa
menit sebelumnya → periksa → bila salah, pulihkan lagi ke waktu sebelum pemulihan (tercatat di log admin).

## 8. Troubleshooting

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| Tombol Multiplayer tidak muncul | `VITE_MP_API_URL` kosong saat build | Isi variabel, build ulang |
| "Server Multiplayer lokal (...) belum jalan" | `VITE_MP_API_URL` menunjuk `localhost:8788` (sering dari `.env.local`), tetapi server lokal mati | Jalankan `npm run mp:dev`, atau arahkan ke Worker staging untuk login Firebase (README.md) |
| "Tidak bisa terhubung ke server Multiplayer" | Alamat salah / Worker belum deploy / CORS | Buka `/api/health`; cek `ALLOWED_ORIGINS` berisi alamat game persis (tanpa `/` di akhir) |
| "Konfigurasi server belum lengkap" (500) | `TICKET_SECRET` belum diisi, atau `AUTH_MODE=dev` di luar development | `wrangler secret put …`; cek `[env.dev.vars]` |
| "Buat username di menu Akun dulu" | Akun belum punya username | Menu utama → 👤 Akun → pilih username |
| Sesi login berakhir terus | Jam komputer server/klien sangat meleset, atau project Firebase salah | Cek `FIREBASE_PROJECT_ID` = `juragan-angkringan` |
| Koneksi terputus terus | Jaringan HP / batas pesan | Lihat `wrangler tail`; client otomatis sambung ulang |
| Semua permintaan error setelah jam tertentu | Kuota harian habis | Tunggu 07.00 WIB, kurangi room, atau paket berbayar |
| Lokal: `npm run dev` error database | Migrasi lokal belum jalan | `npm run db:migrate:local` |
| Lokal: ingin mulai dari nol | — | Hapus folder `server/multiplayer/.wrangler/state`, jalankan migrasi lagi |
