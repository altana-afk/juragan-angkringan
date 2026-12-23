# Handover: Paket peninjauan Midtrans (terima beres)

> Untuk dikerjakan di Claude Code pada laptop Altana (Windows, PowerShell, `D:\Ada proyek\juragan-angkringan`).
> Branch: **`demo-midtrans`** (sudah memuat `main` 0.30.0). Baca sampai habis sebelum mulai.
> Altana bukan programmer profesional: jelaskan singkat dalam bahasa Indonesia sederhana.

## 1. Tujuan

Midtrans meminta dua hal lewat formulir "Data Tambahan / Data Susulan Onboarding" (satu kolom unggah):

1. kredensial akun yang bisa dipakai untuk mengakses platform dan melakukan **tes transaksi**;
2. dokumen **alur transaksi** dengan screenshot langkah demi langkah, dari pemesanan sampai checkout dengan Midtrans.

**Hasil akhir: satu file `midtrans-kit/Dokumen-Midtrans-Juragan-Angkringan.pdf`** yang tinggal diunggah Altana.
PDF itu sudah berisi link demo, akun uji yang berfungsi, cara membayar, dan screenshot asli.

## 2. Pembagian tugas

| Claude Code | Altana |
| --- | --- |
| Deploy demo, membuat akun uji, menguji pembayaran, screenshot, PDF, pemeriksaan akhir | Menjawab pertanyaan di bagian 3 |
| | Menekan "Allow" di browser bila Cloudflare meminta login |
| | Mengunggah PDF dan menekan Submit di formulir Midtrans |

Jangan mengunggah ke Midtrans atau menekan apa pun di formulirnya. "Batalkan Pengajuan" tidak boleh ditekan.

## 3. Tanyakan sekali di awal

1. Nama pemilik sesuai pendaftaran Midtrans.
2. Nama usaha/merchant yang didaftarkan.
3. Email dan nomor kontak yang boleh dicantumkan di PDF.

Setelah dijawab, kerjakan sampai selesai. Jangan meminta KTP, NPWP, atau nomor rekening; tidak dibutuhkan di sini.

## 4. Yang sudah ada

- Kode demo: `src/cloud/demoBackend.ts`, `.env.demo`, `server/demo/wrangler.toml`, `scripts/demo.mjs`.
  Penjelasan: `docs/premium/DEMO-MIDTRANS.md`.
- Alamat demo setelah deploy: `https://juragan-demo.itoram004.workers.dev`.
- Server sandbox: `https://juragan-payments.itoram004.workers.dev`; `/v1/time` harus memuat `"purchasesOpen":true`.
- Simulator QRIS: `https://simulator.sandbox.midtrans.com/v2/qris/index`. Untuk akun sandbox lama (sebelum
  4 Nov 2024): `https://simulator.sandbox.midtrans.com/qris/index`.
- Jendela QRIS di demo punya tombol "1. Salin URL QR" dan "2. Buka simulator QRIS Midtrans".

Sudah diuji: 1.251 tes lulus dan build demo berhasil. Alur login sampai QR pernah dicoba di ukuran ponsel dengan
server **tiruan** (sebelum 0.30.0 digabung). **Belum diuji: pembayaran nyata di sandbox.** Itu tugas langkah C.

## 5. Langkah kerja

### A. Siapkan branch

1. `git status`. Bila ada perubahan yang belum di-commit, **berhenti dan tanya Altana**; jangan stash/hapus sendiri.
2. `git fetch`, `git switch demo-midtrans`, `git pull`, `npm install`.
3. Tambahkan `midtrans-kit/` ke `.gitignore` dan commit **sebelum** membuat isinya (folder ini memuat sandi).

### B. Deploy demo (sudah diizinkan Altana lewat handover ini)

1. `cd server/payments`, lalu `npx wrangler whoami`. Bila belum login, jalankan `npx wrangler login` dan minta Altana
   menekan Allow. Kembali ke folder utama.
2. `npm run demo:deploy`. Skrip berhenti sendiri bila konfigurasi Firebase kosong atau alamat server produksi ikut masuk.
3. Pastikan `/v1/time` sandbox menjawab `purchasesOpen: true` dan halaman demo terbuka.

Izin ini **hanya** untuk server sandbox dan situs demo. Jangan jalankan `deploy:production`, jangan ubah
`[env.production]`, dan jangan push/merge ke `main`.

### C. Skrip akun uji, uji transaksi, dan screenshot

Buat `scripts/midtrans-kit.mjs` memakai Playwright: `npm i --no-save playwright`, lalu
`chromium.launch({ channel: 'msedge' })` atau `'chrome'` supaya tidak perlu mengunduh browser. Bila WebGL bermasalah
saat headless, pakai `headless: false`.

**Akun uji**

- Email `penguji.midtrans@altana.my.id` (domain milik Altana; game tidak meminta verifikasi email). Bila sudah
  terdaftar dan sandinya tidak ada di file lokal, pakai `penguji.midtrans2@altana.my.id`.
- Sandi dibuat skrip dengan `crypto.randomBytes`: 14 karakter huruf dan angka, tanpa karakter mirip (0/O, 1/l/I).
- Simpan ke `midtrans-kit/akun.json`. Bila file sudah ada, pakai lagi. Jangan cetak sandi ke terminal, chat, commit,
  atau docs.
- Daftar lewat UI demo: ikon 👤 (`.account-btn`) → "Daftar baru" → isi `input[type=email]` dan
  `input[type=password]` → "Daftar". Tunggu Firebase selesai dimuat (±2 detik) sebelum mengisi, karena formulir
  digambar ulang dan bisa mengosongkan email. Periksa isinya sebelum submit.
- Keluar, lalu **masuk lagi** untuk membuktikan email dan sandinya berfungsi.
- Akun ini akun pemain biasa. Jangan beri akses admin.

**Uji transaksi: Starter Diamond, Rp15.000**

Bahasa Indonesia; viewport 390×844, `deviceScaleFactor: 2`; izin clipboard aktif. Tunggu notifikasi hilang supaya
tidak menutupi isi.

| File di `midtrans-kit/screenshot/` | Isi |
| --- | --- |
| `01-beranda.png` | Halaman awal demo |
| `02-login.png` | Formulir masuk: email terisi, sandi tersamar |
| `03-akun.png` | Akun uji sudah masuk |
| `04-katalog.png` | Toko Premium → Diamond, harga Rupiah terlihat |
| `05-konfirmasi.png` | Konfirmasi pembelian Starter Diamond |
| `06-qris.png` | QRIS dari Midtrans, nominal, dan ID pesanan |
| `07-simulator.png` | URL QR ditempel di simulator Midtrans |
| `08-simulator-berhasil.png` | Simulator menyatakan pembayaran berhasil |
| `09-berhasil.png` | Game menampilkan pembayaran berhasil |
| `10-diamond-masuk.png` | Saldo diamond bertambah 60 dan riwayat "Lunas" |
| `11-desktop.png` | Katalog di desktop 1280×800 |

Pembelian diamond boleh diulang, jadi skrip aman dijalankan lagi. Batasnya 6 pesanan per menit per akun.
Selektor simulator belum diketahui: buka halamannya, lihat formulirnya, lalu sesuaikan.

**Semua screenshot harus asli dari demo dan simulator.** Jangan pakai mockup, server tiruan, atau gambar yang
disunting. Jangan mengubah status pesanan langsung di database. Bila pembayaran tidak menjadi lunas, cari
penyebabnya dulu:

- `npx wrangler tail` dari `server/payments` untuk melihat log;
- webhook `NOTIFY_URL` di `wrangler.toml`; tombol "Cek status" juga menanyakan status langsung ke Midtrans;
- `gateway_unavailable`: Server Key sandbox belum terpasang. Minta Altana menjalankan sendiri
  `npx wrangler secret put MIDTRANS_SERVER_KEY`; jangan minta kuncinya di chat.

### D. PDF

Buat HTML A4 lalu cetak dengan `page.pdf({ format: 'A4', printBackground: true })`. Bahasa Indonesia, desain bersih:
latar putih, satu warna aksen, teks isi minimal 11 pt, dua screenshot ponsel berdampingan per halaman dengan nomor
dan keterangan singkat. Jangan pakai logo Midtrans atau membuatnya seolah dokumen resmi Midtrans.

1. **Ringkasan**: nama usaha, pemilik, kontak, link game utama `https://altana.my.id` (pastikan link langsung ke
   halaman gamenya), link demo, jenis usaha: game web yang menjual item digital.
2. **Akun uji**: link demo, email, sandi. Catatan: lingkungan sandbox, tidak ada uang sungguhan.
3. **Cara tes transaksi**: langkah singkat dari masuk sampai diamond masuk, termasuk dua tombol simulator.
4. **Alur transaksi**: screenshot 01–11 berurutan.
5. **Produk dan harga**: ambil dari `server/payments/src/catalog.ts` (jangan ketik dari ingatan).
6. **Keterangan**:
   - Pembelian di game utama masih ditutup dan akan dibuka setelah akun produksi aktif.
   - Item dikirim otomatis ke akun setelah server memverifikasi pembayaran.
   - Diamond dan item hanya dipakai di dalam game dan tidak bisa diuangkan. Lucky Box berisi item game acak yang
     dibuka dengan item/diamond. Cocokkan kalimat ini dengan kode sebelum ditulis.
   - Kebijakan refund: tulis hanya bila Altana sudah punya. Bila belum, tanyakan; jangan mengarang janji.

### E. Pemeriksaan akhir

- [ ] Email dan sandi **disalin dari PDF** berhasil masuk di browser bersih (konteks baru).
- [ ] Semua link di PDF terbuka.
- [ ] Setiap halaman PDF dilihat sebagai gambar: tidak terpotong, tidak tertutup notifikasi, QR dan harga terbaca.
- [ ] Harga di PDF sama dengan katalog server.
- [ ] Tidak ada Server Key, `ADMIN_TOKEN`, token Firebase, atau data pribadi lain di PDF/screenshot.
- [ ] `git status` tidak menampilkan `midtrans-kit/`; `npm run check` lulus.
- [ ] Ukuran PDF di bawah 10 MB (batas unggah Midtrans tidak diketahui).

Commit skripnya di `demo-midtrans` dan push branch itu saja. Lalu `git switch main`.

### F. Laporan ke Altana

Singkat: lokasi PDF, hasil uji transaksi (ID pesanan dan status), dan hal yang belum beres bila ada. Lalu langkahnya:
buka formulir dari email Midtrans → Upload → pilih PDF → Submit.

## 6. Aturan keamanan

- Jangan membaca, mencetak, atau commit `.env`/`.env.local`. Vite membacanya sendiri saat build.
- Akun uji hanya untuk demo. Jangan pakai akun pribadi Altana.
- Biarkan demo online selama peninjauan. Setelah disetujui, ikuti bagian terakhir `DEMO-MIDTRANS.md`: hapus demo dan
  ganti sandi akun uji.

## 7. Prompt pembuka

```
Jalankan git fetch lalu git switch demo-midtrans (kalau ada perubahan yang belum di-commit, tanya aku dulu).
Baca docs/premium/HANDOVER-MIDTRANS.md sampai habis, lalu kerjakan langkah A–F sampai PDF siap diunggah.
Tanyakan hal di bagian 3 sekali di awal, setelah itu lanjutkan sendiri. Kamu boleh deploy server sandbox dan
situs demo, tetapi jangan sentuh produksi atau branch main. Jelaskan dengan bahasa Indonesia yang sederhana.
```
