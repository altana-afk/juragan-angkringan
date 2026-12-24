# Pembayaran QRIS — cara kerja & cara memasang

Status 0.26.1: **sudah diuji di sandbox Midtrans; produksi belum aktif.** Selama `VITE_PAYMENT_API_URL`
kosong, Toko Premium tetap tampil tetapi tombol beli dinonaktifkan dengan tulisan
"Pembayaran QRIS belum aktif di versi game ini." Game tidak pernah membuat QR palsu atau menganggap
pembayaran berhasil sendiri.

**0.26.1 — dompet diamond per akun.** Di 0.26.0 diamond yang dibeli "diklaim" sekali ke SATU perangkat,
jadi login di perangkat lain tidak membawa diamond itu. Sekarang server memegang **dompet akun**: saldo diamond,
item premium, hadiah harian, hadiah tutorial, dan benih Lucky Box. Saldonya sama di semua perangkat
yang login dengan akun yang sama. Rincian di bagian 8.

## 1. Alur transaksi

```
Pemain pilih produk ──► game: POST /v1/orders {productId, idempotencyKey}  (+ token login Firebase)
                         server: harga dari katalog SERVER → Midtrans /v2/charge (payment_type qris)
                         ◄── { orderId, qrString, amount, expiresAt, status: pending, mode }
Game menggambar QR dari qrString (di perangkat) & menanyakan status tiap 4 detik
Pemain bayar dari aplikasi bank/e-wallet
Midtrans ──► POST /v1/notify/midtrans (webhook)
             server: cek tanda tangan SHA-512 → cek nominal → TANYA ULANG status ke Midtrans (GET /v2/{id}/status)
                     → lunas: tandai paid + beri produk dalam SATU transaksi D1 (sekali saja)
Game: GET /v1/orders/:id → paid → GET /v1/account → dompet akun: diamond sudah masuk, Pass & tema terbaca dari server
Perangkat lain dengan akun sama: GET /v1/account (saat login / buka toko / tombol Pulihkan) → saldo yang sama
```

Pengaman:

- **Harga & isi produk** hanya dari `server/payments/src/catalog.ts`. Game cuma mengirim `productId`.
- **Server Key Midtrans** hanya di server (secret Cloudflare), tidak pernah di kode game.
- **Status dari game tidak dipercaya.** Produk diberikan hanya oleh server setelah notifikasi bertanda tangan valid **dan** status asli dari API Midtrans = `settlement`, **dan** nominal sama.
- **Idempotensi**: `(uid, idempotencyKey)` unik (klik ganda = pesanan yang sama); `order_id` unik; kepemilikan `(uid, product)` unik; hibah diamond `order_id` unik dan masuk dompet akun sekali (`account_credited_at`); setiap pemakaian diamond punya kunci unik per akun (`account_ops`).
- **Produk sekali-beli** (tema, Pass) yang QR-nya masih aktif: membuka pembelian lagi (mis. dari perangkat lain) mengembalikan QR yang sama, jadi pemain tidak membayar dua QR untuk satu produk.
- **Webhook duplikat** tidak memberi produk lagi. **Webhook palsu** (tanda tangan salah) dibalas 403 dan dicatat di `payment_events`.
- **Pembayaran terlambat** (dibayar setelah QR dianggap kedaluwarsa) tetap dihormati: jika Midtrans menyatakan `settlement`, produk diberikan.
- **Pemulihan**: pesanan `pending` disimpan di profil; saat game/toko dibuka atau pemain login, game menanyakan statusnya lagi, dan server mengecek ulang ke Midtrans (berguna jika webhook hilang).
- **Sandbox vs produksi** dipisah: database berbeda, kunci berbeda. Server menolak jalan jika kunci sandbox (`SB-…`) dipakai di produksi atau sebaliknya. Game menampilkan pita "MODE UJI (SANDBOX)" pada pesanan sandbox.

Status yang dikenal: `pending`, `paid`, `expired`, `failed` (deny/cancel/failure), `refunded` (hanya di server).

## 2. Infrastruktur minimum

| Kebutuhan | Pilihan di proyek ini | Biaya |
| --- | --- | --- |
| Akun pemain (identitas pembeli) | Firebase Auth yang sudah dipakai game (login Google/email) | gratis (Spark) |
| Server API + webhook | Cloudflare Worker `server/payments` | paket Free cukup untuk awal |
| Database transaksi + dompet akun | Cloudflare D1 (`migrations/0001_payments.sql`, `0002_account_wallet.sql`) | paket Free |
| Payment gateway QRIS | Midtrans (Core API, QRIS) | gratis daftar; potongan per transaksi (cek tarif Midtrans terbaru) |
| Verifikasi usaha | Untuk **produksi**, Midtrans meminta data usaha/rekening (KYC) | — |

## 3. Langkah pemasangan (sandbox dulu)

> Semua perintah dijalankan dari folder `server/payments`. Deploy & biaya mengikuti persetujuanmu.

1. **Daftar Midtrans** → masuk Dashboard **Sandbox** → Settings → Access Keys → salin **Server Key** (berawalan `SB-Mid-server-`).
2. `npm install` (memasang wrangler) lalu `npx wrangler login`.
3. Buat database: `npx wrangler d1 create juragan_payments_sandbox` → salin `database_id` ke `wrangler.toml` (bagian atas).
4. Simpan kunci (rahasia): `npx wrangler secret put MIDTRANS_SERVER_KEY` → tempel Server Key sandbox. Lalu `npx wrangler secret put MIDTRANS_SIGNATURE_KEY` → tempel **Signature Secret Key** sandbox (halaman Access Keys yang sama).
5. Isi `ALLOWED_ORIGINS` di `wrangler.toml` dengan alamat game (mis. `https://altana-afk.github.io,https://altana.my.id`, plus `http://localhost:5173` untuk uji lokal) dan `FIREBASE_PROJECT_ID`.
6. Deploy: `npm run deploy:sandbox`. Catat URL worker, mis. `https://juragan-payments.<akun>.workers.dev`.
7. Isi `NOTIFY_URL` = `<URL worker>/v1/notify/midtrans` di `wrangler.toml` lalu deploy lagi (atau isi Payment Notification URL di Dashboard Midtrans → Settings → Configuration).
8. Di game: buat `.env.local` berisi `VITE_PAYMENT_API_URL=<URL worker>` lalu `npm run dev`. Untuk build GitHub Pages, tambahkan variabel repository `VITE_PAYMENT_API_URL`, lalu tambahkan baris `VITE_PAYMENT_API_URL: ${{ vars.VITE_PAYMENT_API_URL }}` di `.github/workflows/deploy-pages.yml` (di bawah `VITE_MP_API_URL`).
9. Uji: login akun di game → Toko Premium → beli → QR muncul → bayar lewat **simulator QRIS Midtrans sandbox** (Dashboard sandbox menyediakan simulator pembayaran) → status berubah "Lunas", produk aktif.
10. Cek tabel: `npx wrangler d1 execute juragan_payments_sandbox --remote --command "SELECT order_id,status,amount FROM payment_orders ORDER BY created_at DESC LIMIT 5"`.

## 4. Pindah ke produksi (uang sungguhan)

1. Aktifkan akun Midtrans **Production** (KYC selesai) → salin Server Key produksi (tanpa `SB-`).
2. `npx wrangler d1 create juragan_payments_prod` → isi `database_id` di `[env.production]`.
3. `npx wrangler secret put MIDTRANS_SERVER_KEY --env production` dan `npx wrangler secret put MIDTRANS_SIGNATURE_KEY --env production` (Signature Secret Key produksi).
4. Isi `ALLOWED_ORIGINS` & `NOTIFY_URL` produksi, lalu `npm run deploy:production`.
5. Ganti `VITE_PAYMENT_API_URL` build rilis ke URL worker produksi.
6. Lakukan satu pembelian kecil sungguhan dan periksa riwayat di Dashboard Midtrans & tabel D1.

## 5. Konfigurasi

| Nama | Tempat | Isi |
| --- | --- | --- |
| `VITE_PAYMENT_API_URL` | build game (`.env.local` / variabel GitHub) | URL worker pembayaran. Kosong = pembelian nonaktif |
| `PAYMENT_MODE` | `wrangler.toml` | `sandbox` atau `production` |
| `MIDTRANS_SERVER_KEY` | secret wrangler | Server Key Midtrans (sandbox `SB-…` / produksi): membuat QR & menanyakan status |
| `MIDTRANS_SIGNATURE_KEY` | secret wrangler | Signature Secret Key: memeriksa tanda tangan webhook. Sejak 28 Okt 2026 Midtrans tidak lagi memakai Server Key untuk ini. Salah/kosong → webhook dibalas 403 dan Midtrans mengirim email "Error Notification" |
| `FIREBASE_PROJECT_ID` | `wrangler.toml` | proyek Firebase akun game |
| `ALLOWED_ORIGINS` | `wrangler.toml` | alamat game yang boleh memanggil API (CORS) |
| `NOTIFY_URL` | `wrangler.toml` | URL webhook (`…/v1/notify/midtrans`); kosong = pakai URL di dashboard |
| Harga & produk | `server/payments/src/catalog.ts` + `src/config/premiumConfig.ts` | harus sama (dicek test) |
| Lama QR berlaku | `expiryMinutes` di `PaymentService` (bawaan 15 menit) | |

## 6. Pengujian otomatis

`tests/payments.test.ts` (18 test, gateway tiruan): katalog game = server, pemetaan status, tanda tangan SHA-512 (valid, isi diubah, kunci salah), kunci sandbox/produksi tertukar ditolak, pembuatan transaksi & QR, idempotensi, produk tak dikenal, gateway mati, webhook valid → lunas sekali, webhook duplikat, webhook tanda tangan salah, notifikasi "settlement" palsu saat status asli pending, nominal tidak cocok, expired, failed, pembayaran terlambat, pemulihan setelah game ditutup, produk sekali-beli tidak bisa dibeli lagi, QR produk sekali-beli dipakai ulang, pesanan orang lain tidak bisa dibaca, rute klaim lama ditutup.

`tests/account.test.ts` (20 test, dua "perangkat" + server di proses yang sama): **beli di A → diamond ada di B**, pakai di A → saldo B berkurang (uang kas hanya di save A), akun lain tidak melihat, diamond masuk sekali, Pass dari akun aktif di B lalu mati saat keluar akun, kunci dikirim ulang, tulis bersamaan, saldo kurang, operasi palsu ditolak, jawaban server hilang → efek sekali, game ditutup setelah jawaban → efek sekali, efek gagal → diamond dikembalikan, Lucky Box diundi server, hadiah harian sekali per akun walau jam perangkat dimajukan, hadiah tutorial sekali per akun, hadiah tutorial saat offline, pemindahan dompet tamu (sekali, dibatasi), offline, mode tamu tanpa server.

`tests/paymentsD1.test.ts` (6 test): SQL `D1Repo` dijalankan di SQLite sungguhan (`node:sqlite`, Node 22+) dengan migrasi 0001 + 0002, termasuk penulisan bersamaan.

## 7. Rute API

| Metode | Rute | Login | Keterangan |
| --- | --- | --- | --- |
| GET | `/v1/time` | – | waktu server (hadiah harian) |
| GET | `/v1/catalog` | – | katalog & mode |
| POST | `/v1/orders` | ✓ | `{productId, idempotencyKey}` |
| GET | `/v1/orders` | ✓ | riwayat 30 terakhir |
| GET | `/v1/orders/:id` | ✓ | status (cek ulang ke Midtrans jika pending) |
| GET | `/v1/entitlements` | ✓ | produk milik akun + riwayat hibah diamond |
| GET | `/v1/account` | ✓ | dompet akun: diamond, item, hadiah harian, Pass, tema, waktu server |
| POST | `/v1/account/ops` | ✓ | `{idempotencyKey, op}` pakai diamond/item, klaim hadiah harian/tutorial |
| GET | `/v1/account/ops/:key` | ✓ | hasil operasi (pemulihan setelah koneksi putus); tidak menjalankan apa pun |
| POST | `/v1/account/ops/:key/refund` | ✓ | kembalikan operasi yang efeknya gagal di game (sekali, ≤ 30 menit, tanpa undian) |
| POST | `/v1/account/import` | ✓ | `{deviceId, diamonds, items}` pindahkan dompet tamu (sekali per perangkat, dibatasi) |
| POST | `/v1/grants/:id/claim` | ✓ | **410** sejak 0.26.1 (diganti dompet akun) |
| POST | `/v1/notify/midtrans` | – | webhook (tanda tangan wajib valid) |

Server pembayaran berdiri sendiri; tidak memakai atau mengubah server/database Multiplayer (hanya memakai ulang kode verifikasi token Firebase `server/multiplayer/src/auth/identity.ts`).

## 8. Dompet akun (0.26.1)

**Masalah yang diperbaiki.** Pemain membeli diamond di perangkat A, lalu login di perangkat B dengan akun
yang sama, dan diamond tidak ada di B. Penyebabnya: saldo diamond hanya tersimpan di LocalStorage perangkat,
dan hibah diamond dari server diklaim sekali ke satu perangkat (supaya tidak dobel). Perangkat B melihat
hibahnya "sudah diklaim" dan tidak menambah apa pun.

**Cara kerja sekarang.**

| Bagian | Pemain login (server aktif) | Pemain tamu / server tidak aktif |
| --- | --- | --- |
| Saldo diamond & riwayat | server (`premium_accounts`) | profil perangkat |
| Item premium (booster, Lucky Box, paket bahan) | server | profil perangkat |
| Hadiah harian & streak | server, jam server, sekali per akun per hari | profil perangkat, jam perangkat |
| Hadiah tutorial | sekali per akun | sekali per profil perangkat |
| Angkringan Pass & tema | kepemilikan akun di server | hanya uji pengembang |
| Efek ke permainan (uang kas, hapus utang, stok, booster) | save di perangkat yang memakai | sama |

- Game mengirim **operasi** (`cash_pack`, `debt_eraser`, `mass_stock`, `booster`, `lucky_box`, `use_item`,
  `daily`, `tutorial`), bukan jumlah diamond. Server menjalankan aturan yang sama dengan game
  (`src/premium/ops.ts`, satu sumber), dengan harga dari `premiumConfig`, jam server, dan Pass dari database.
- Setiap operasi punya **kunci idempotensi** per akun. Jawaban hilang lalu game bertanya lagi
  (`GET /v1/account/ops/:key`): operasi tidak dijalankan dua kali.
- Efek ke save diterapkan **tepat sekali**: kuncinya dicatat di save (`premium.appliedOps`). Operasi yang belum
  selesai disimpan di profil (`account.pending`) dan diselesaikan saat game terhubung lagi.
- Efek gagal di game (mis. utang berubah sebelum Debt Eraser diterapkan, gudang penuh) → diamond/item
  **dikembalikan** lewat server.
- Dua perangkat menulis bersamaan: penulisan memakai nomor versi; yang kalah membaca ulang lalu mengulang.
- **Diamond tamu** (dikumpulkan sebelum login) dipindah **sekali** per perangkat ke akun saat pertama login,
  maks. 300 diamond & 5 per item, maks. 3 perangkat per akun (`ACCOUNT_RULES` di `premiumConfig.ts`).
  Dompet tamu tidak bisa diverifikasi server, jadi jumlahnya dibatasi.
- **Offline**: saldo akun terakhir tetap tampil, tetapi diamond akun & hadiah harian akun baru bisa dipakai
  setelah terhubung. Tutorial yang selesai saat offline: hadiahnya masuk otomatis saat terhubung.
- **Keluar akun**: game kembali ke dompet tamu; salinan dompet akun dihapus dari perangkat itu.

**Memasang pembaruan ini (sandbox yang sudah berjalan).**

1. Dari folder `server/payments`: `npm run deploy:sandbox`. Perintah ini menjalankan migrasi
   `0002_account_wallet.sql` (tabel `premium_accounts`, `account_ops`, `guest_imports`, kolom
   `diamond_grants.account_credited_at`) lalu deploy worker baru.
2. Jalankan game (`npm run dev`), login di perangkat A, beli diamond, lalu login akun yang sama di
   perangkat/browser B: saldo sama.
3. Data uji sandbox dari 0.26.0: semua diamond yang pernah dibeli akun (termasuk yang dulu sudah diklaim ke
   perangkat) masuk sekali ke dompet akun. Diamond perangkat dari klaim lama tidak ikut dipindah sebagai diamond
   tamu, jadi tidak dobel. Kalau ingin mulai bersih, kosongkan tabel sandbox sebelum menguji.

Periksa isi dompet akun:
`npx wrangler d1 execute juragan_payments_sandbox --remote --command "SELECT uid, version, json_extract(state,'$.wallet.diamonds') AS diamonds FROM premium_accounts"`.
