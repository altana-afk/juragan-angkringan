# Toko Dinamis: penawaran & bundle (0.28.0)

Penawaran adalah paket yang kamu buat, ubah, nyalakan, dan matikan sendiri dari **halaman admin**, tanpa mengubah
kode dan tanpa deploy. Di game, penawaran yang sedang dijual muncul di **Toko Premium → tab Penawaran** (tab
paling depan; kalau tidak ada penawaran aktif, tab ini disembunyikan).

Dokumen pendamping: [`ADMIN.md`](ADMIN.md) (menyalakan halaman admin), [`QRIS.md`](QRIS.md) (pembayaran),
[`HANDOVER-TOKO-DINAMIS.md`](HANDOVER-TOKO-DINAMIS.md) (rancangan teknis).

---

## 1. Cara membuat penawaran dari admin

1. Buka `https://<alamat-worker>/admin`, masukkan token admin, pilih tab **Penawaran**.
2. Tekan **Penawaran baru**, lalu isi formulir:

   | Kolom | Isi |
   | --- | --- |
   | ID | Huruf kecil, angka, `_`, 3–40 karakter, mis. `paket_lebaran`. **Tidak bisa diganti** setelah disimpan. |
   | Nama / Deskripsi (Indonesia) | Wajib. Nama maks. 60 huruf, deskripsi maks. 300. |
   | Nama / Deskripsi (Inggris) | Boleh kosong: game memakai teks Indonesia. |
   | Jenis harga | **Rupiah (QRIS)** atau **Diamond**. |
   | Harga | Rupiah: Rp1.000 – Rp10.000.000. Diamond: 1 – 100.000. |
   | Batas per akun | Mis. `1` = sekali beli. Kosong = tanpa batas. |
   | Mulai / Berakhir (WIB) | Kosong = langsung tayang / tanpa akhir. Waktu berakhir harus setelah waktu mulai. |
   | Badge | Label kecil di samping nama, mis. "Sekali beli", "Nilai terbaik" (maks. 24 huruf). |
   | Urutan | Angka kecil tampil lebih dulu. |
   | Ikon | Gambar kartu (kado, kotak, diamond, dll.). |

3. **Isi paket**: tekan **+ Tambah isi** untuk setiap baris, pilih jenisnya, lalu isi nilainya (maks. 12 baris):

   | Jenis | Nilai | Masuk ke |
   | --- | --- | --- |
   | Diamond | jumlah (maks. 100.000) | dompet akun |
   | Uang kas | Rupiah (maks. 1.000.000.000) | **permainan yang sedang dimainkan** di perangkat itu |
   | Booster Pass | Income / Customers / Storage + jumlah hari (1–30) | akun (waktu nyata; menambah waktu bila masih aktif) |
   | Item | item yang sudah ada + jumlah (1–100) | dompet akun |
   | Tema | tema berbayar yang sudah ada di game | akun (milik selamanya) |

   Tema yang benar-benar baru tetap butuh deploy, karena gambarnya ada di kode game.

4. Lihat **Pratinjau kartu** di sebelah formulir, lalu tekan **Simpan**. Kalau ada yang salah, admin menampilkan
   daftar masalahnya (mis. "Harga Rupiah harus …") dan tidak ada yang disimpan.
5. Penawaran baru selalu **nonaktif**. Tekan **Nyalakan** di tabel supaya tampil di game.

Penawaran contoh `starter_pack` (Rp15.000) dan `mega_bonus` (Rp149.000) sudah dibuat oleh migrasi dalam keadaan
nonaktif. Periksa isinya, lalu nyalakan bila sudah siap.

## 2. Mengubah, mematikan, menghapus

- **Ubah**: tekan **Ubah** di baris penawaran, ganti isinya, lalu Simpan. Nomor versinya naik (v1 → v2). Pesanan QRIS yang sudah
  dibuat **tetap memakai isi & harga lama** (dibekukan di pesanan), jadi pemain mendapat apa yang dia bayar.
- **Matikan**: penawaran langsung hilang dari game. Pembeli lama tidak terpengaruh.
- **Hapus**: tombolnya hanya ada untuk penawaran yang **belum pernah dibeli/dipesan**. Yang sudah pernah dibeli cukup
  dimatikan, karena catatan pembeliannya adalah catatan keuangan.
- **Pembeli**: tombol di tabel menampilkan siapa saja yang membeli, kapan, dan isinya. Baris bertanda
  **lewat batas** berarti dua perangkat membayar hampir bersamaan saat batas 1×: pembayaran kedua tetap dicatat
  (uangnya sudah masuk) dan isinya tetap diberikan. Bila perlu, kembalikan uangnya lewat Midtrans.
- Semua tindakan tercatat di **Log admin**.

## 3. Yang dilihat pemain

- Kartu: ikon, nama, badge, deskripsi, daftar isi, harga, sisa waktu (bila ada tanggal berakhir), dan status:
  "✓ Sudah dibeli", "Sisa 2×", atau "Segera hadir" (penawaran Rupiah saat pembayaran QRIS belum dibuka).
- Membeli penawaran **wajib masuk akun**. Tamu melihat harga dan tombol **Masuk akun**.
- **Bayar diamond**: konfirmasi → server memeriksa harga, batas, dan saldo → isi langsung masuk.
- **Bayar QRIS**: konfirmasi → kode QR → setelah lunas, isi diterima **otomatis** (game memberi notifikasi
  "Isi … diterima"). Kalau pemain sedang di menu utama, isinya diterima begitu dia masuk ke permainan.
- Penawaran yang berisi uang kas selalu menampilkan catatan: uang kas masuk ke permainan yang sedang dimainkan di
  perangkat itu; diamond, item, booster, dan tema masuk ke akun.
- Daftar penawaran disimpan sebentar (30 detik) di game. Perubahan dari admin terlihat saat Toko Premium dibuka lagi.

## 4. Keamanan (ringkas)

- Game hanya mengirim **ID penawaran**. Harga, isi, batas, dan masa tayang selalu dibaca server dari database.
- Isi pesanan QRIS dibekukan saat pesanan dibuat; notifikasi Midtrans dicek tanda tangan & nominalnya.
- Batas per akun dijaga database (dalam satu transaksi), bukan oleh tombol.
- Isi QRIS masuk dompet tepat sekali (`offer_claim`, walau dipanggil dari dua perangkat); uang kas masuk save tepat
  sekali (kunci operasi dicatat di save, memuat ulang tidak menggandakan).
- `GET /v1/offers` dibatasi 30 permintaan/menit per IP; beli dengan diamond 10/menit per akun.
- Hapus akun tidak menghapus catatan pembelian penawaran (catatan keuangan).

## 5. Bagian teknis

| Bagian | File |
| --- | --- |
| Aturan bersama (validasi isi & formulir, pemberian isi, label) | `src/premium/offers.ts` |
| Operasi akun `offer_buy` & `offer_claim` | `src/premium/ops.ts`, `server/payments/src/account.ts` |
| Tabel `shop_offers`, `offer_purchases`, kolom `payment_orders.offer_snapshot` | `server/payments/migrations/0006_shop_offers.sql`, `server/payments/src/repo.ts` |
| Daftar penawaran, pesanan `offer:<id>`, pencatatan saat lunas | `server/payments/src/offers.ts`, `service.ts`, `worker.ts` |
| Admin (API & tab Penawaran) | `server/payments/src/admin.ts`, `adminPage.ts` |
| Game (daftar, beli, klaim otomatis, tab toko) | `src/premium/payments/PaymentClient.ts`, `src/premium/PremiumService.ts`, `src/ui/premium/PremiumStorePanel.ts` |
| Tes | `tests/offers.test.ts`, `offerRepo.test.ts`, `offerServer.test.ts`, `offerAdmin.test.ts`, `offerGame.test.ts` |

Rute baru: `GET /v1/offers` (login opsional), `POST /v1/orders` dengan `productId: "offer:<id>"`,
`POST /v1/account/ops` dengan op `offer_buy` / `offer_claim`, dan rute admin `/v1/admin/offers…`.

### Memasang

Dari folder `server/payments`:

- Sandbox: `npm run deploy:sandbox` (menjalankan migrasi 0006 lalu deploy Worker).
- Produksi: `npm run deploy:production`.

Lalu push `main` supaya game di GitHub Pages memakai versi 0.28.0. Urutan aman: deploy Worker dulu, baru game.
Game lama tetap jalan dengan Worker baru (rute lama tidak berubah).

### Uji lokal

`.claude/launch.json` berisi `payments-local` (Worker lokal di port 8790 dengan token admin uji) dan
`game-payments-local` (game di port 5173 yang memakai Worker lokal). Migrasi lokal:
`node server/payments/node_modules/wrangler/bin/wrangler.js d1 migrations apply juragan_payments_sandbox --local`
dari folder `server/payments`.
