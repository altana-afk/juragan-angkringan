# Halaman Admin (0.27.1)

Halaman untuk mengurus akun pemain tanpa menulis SQL. Disajikan Worker pembayaran di **`<alamat-worker>/admin`**.

## Menyalakan

1. Buat token acak panjang (minimal 32 karakter), mis. di PowerShell:
   `[Convert]::ToBase64String((1..48 | % { Get-Random -Max 256 }))`
2. Simpan sebagai rahasia Worker (tidak pernah masuk kode/GitHub):
   - sandbox: `npx wrangler secret put ADMIN_TOKEN`
   - produksi: `npx wrangler secret put ADMIN_TOKEN --env production`
3. Jalankan migrasi & deploy: `npm run deploy:sandbox` / `npm run deploy:production` (menambah tabel `admin_log`).
4. Buka `https://<worker>/admin`, masukkan token.

Tanpa `ADMIN_TOKEN`, semua rute admin menjawab 404 (admin mati). Mengganti token = jalankan `secret put` lagi;
token lama langsung tidak berlaku.

## Fitur

| Bagian | Bisa apa |
| --- | --- |
| Ringkasan | Jumlah akun, pesanan lunas & pendapatan, pesanan menunggu, season berjalan, akun terbaru, kepemilikan per produk, tindakan admin terakhir |
| Pemain | Cari UID/ID pesanan; tambah/kurangi diamond (tercatat di riwayat diamond pemain, sumber `admin`); atur jumlah setiap item; tambah/hentikan Booster Pass sementara; beri/cabut Angkringan Pass, tema, booster permanen, Monthly Pass per season; set poin Monthly Pass; reset klaim season; lihat pesanan, hibah, operasi dompet, riwayat; hapus data akun (ketik HAPUS) |
| Penawaran (0.28.0) | Buat/ubah/nyalakan/matikan penawaran Toko Dinamis, lihat terjual, pendapatan & pembeli. Panduan: [`TOKO-DINAMIS.md`](TOKO-DINAMIS.md) |
| Kotak Surat (0.29.0) | Kirim surat/pengumuman (dengan atau tanpa hadiah) ke semua akun atau daftar UID, pratinjau, jadwal & kedaluwarsa, tarik surat, lihat dibaca/diklaim & penerima. Panduan: [`KOTAK-SURAT-REDEEM.md`](KOTAK-SURAT-REDEEM.md) |
| Kode Redeem (0.29.0) | Buat kode bersama atau N kode unik (unduh CSV), isi hadiah, masa berlaku, batas, aktif/nonaktif, daftar pemakai. Panduan: [`KOTAK-SURAT-REDEEM.md`](KOTAK-SURAT-REDEEM.md) |
| Konsol SQL | Akses penuh ke D1. SELECT/PRAGMA/WITH/EXPLAIN langsung jalan (maks. 1000 baris ditampilkan); perintah yang mengubah data butuh centang "izinkan mengubah data" |
| Log admin | 100 tindakan terakhir (waktu, tindakan, UID, detail, IP) |

Perubahan dompet memakai nomor versi yang sama dengan game, jadi aman walau pemain sedang bermain. Pemain melihat
perubahan saat dompetnya dimuat ulang (buka Diamond Shop / Toko Premium, atau "Pulihkan pembelian").

## Keamanan

- Token dibandingkan lewat hash (tidak bocor lewat waktu respons). 5 token salah per menit dari satu IP → IP itu
  dikunci sampai menit berikutnya; maks. 120 permintaan admin per menit per IP.
- Halaman tidak bisa dibuka di dalam frame, tidak di-cache, tidak diindeks mesin pencari.
- "Ingat di browser ini" menyimpan token di localStorage. Jangan centang di komputer bersama.
- Konsol SQL bisa mengubah atau menghapus apa saja, termasuk catatan keuangan. Buat cadangan dulu:
  `npx wrangler d1 export juragan_payments_prod --remote --env production --output cadangan.sql`

## File

`server/payments/src/admin.ts` (aturan), `server/payments/src/adminPage.ts` (halaman), `server/payments/src/worker.ts`
(rute `/admin`, `/v1/admin/*`), `server/payments/migrations/0005_admin_log.sql`, test di `tests/paymentsD1.test.ts`,
`tests/mailAdmin.test.ts`, `tests/redeem.test.ts`.
