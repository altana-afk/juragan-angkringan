# Akun & Cloud Save (0.27.0 — Fase 2)

Dokumen ini menjelaskan cara kerja akun dan cloud save setelah Fase 2, dalam bahasa sederhana.
Rencana lengkap seluruh update: [`RENCANA-0.27.md`](RENCANA-0.27.md).

> **Pembaruan 0.29.0 — satu akun = satu perangkat aktif.** Lihat bagian 0 di bawah. Bagian lain yang menyebut dialog
> konflik dua perangkat sudah tidak berlaku.

---

## 0. Satu akun, satu perangkat aktif (0.29.0)

Keputusan: satu akun hanya dimainkan di **satu perangkat pada satu waktu** (D1), dan **save terakhir yang diunggah
selalu menang** (D5). Tidak ada lagi dialog "Progres berbeda di dua perangkat".

- **Kunci sesi** di Firestore: `sessions/{uid}` = `{deviceId, label, claimedAt}`. Perangkat yang memegang kunci boleh
  mengunggah save; aturan Firestore menolak unggahan dari perangkat lain (`holdsSession`: field `device` di save harus
  sama dengan `deviceId` kunci). Skor leaderboard hanya dikirim oleh pemegang kunci (diperiksa di game).
- **Mulai bermain** di menu utama: kalau akun sedang dipegang perangkat lain, muncul dialog **"Akun sedang dipakai di
  perangkat lain."** dengan nama perangkatnya, dan dua tombol: **Main di perangkat ini** (ambil alih: progres akun
  terbaru dimuat, lalu kunci pindah ke sini) atau **Keluar akun**.
- Perangkat yang kuncinya diambil perangkat lain langsung kembali ke menu dengan pesan; perubahan yang belum terunggah
  dicadangkan di perangkat (`juragan-angkringan:save:cadangan-akun`). Status di panel Akun: **Dipakai di perangkat
  lain** + tombol "Main di perangkat ini".
- Membuka game dengan login tersimpan tidak merebut kunci; kunci baru diambil saat pemain menekan Mulai bermain.
- **Keluar akun bersih** (D4): kembali ke menu, progres diunggah dulu (bila masih ada yang belum terkirim karena
  offline, pemain ditanya dulu), kunci dilepas, lalu data akun di perangkat ini dihapus (save, dompet akun, salinan
  Kotak Surat, penanda login). Pemain mulai lagi sebagai tamu.
- **Masa transisi aturan**: selama akun belum punya dokumen `sessions/{uid}`, aturan tetap menerima save tanpa
  `device` (game versi lama). Begitu perangkat dengan game 0.29.0 menekan Mulai bermain, kunci dibuat dan game versi
  lama di perangkat lain tidak bisa menimpa save akun lagi.
- Hapus akun juga menghapus `sessions/{uid}`.

## 1. Gambaran singkat

| Pemain | Progres disimpan di | Catatan |
| --- | --- | --- |
| Tanpa akun | Perangkat saja (LocalStorage) | Sama seperti sebelumnya. Tidak pernah dipaksa membuat akun |
| Dengan akun | **Akun** (sumber kebenaran) + salinan di perangkat | Salinan perangkat = cache & tempat menampung perubahan saat offline |

Login tetap memakai **Firebase** (Google atau email). Kata sandi tidak pernah disimpan oleh game; Firebase yang
meng-hash dan mengelola sesi. Konfigurasi Firebase di kode game memang kunci publik, bukan rahasia.

## 2. Saat pemain masuk akun (menautkan)

| Keadaan | Yang terjadi |
| --- | --- |
| **Kondisi A** — akun belum punya save | Muncul info "Akun belum punya data permainan…", progres perangkat diunggah sebagai revisi 1, lalu "Progres berhasil disimpan ke akun." |
| Akun belum punya save, perangkat juga kosong | Akun langsung tertaut |
| Perangkat kosong / isinya sama persis dengan akun | Save akun dipakai tanpa bertanya |
| **Kondisi B** — akun & perangkat punya progres berbeda | Dialog **"AKUN SUDAH MEMILIKI DATA PERMAINAN"** (tanggal & versi save akun, nomor revisi, ringkasan kedua save). **LANJUTKAN** = pakai save akun (save perangkat dicadangkan dulu). **BATALKAN** = batal menautkan, keluar akun, progres perangkat tidak disentuh. Menutup dialog = BATALKAN |

Save perangkat **tidak pernah** ditimpa sebelum pemain menekan LANJUTKAN.

## 3. Penggantian save yang aman

`SaveSystem.importText` (dipakai setiap kali save akun dimuat ke perangkat):

1. Save akun diperiksa penuh (migrasi versi + validasi) **sebelum** apa pun diubah. Rusak → ditolak, tidak ada yang berubah.
2. Save perangkat disalin ke `juragan-angkringan:save:cadangan`.
3. Save akun ditulis, dibaca ulang, dan dimuat untuk memastikan benar-benar bisa dipakai.
4. Jika langkah 3 gagal (mis. penyimpanan penuh), save perangkat yang lama **dikembalikan** dan pemain diberi pesan.

## 4. Sinkronisasi setelah tertaut

- Setiap kali game menyimpan, perangkat menandai **"belum terunggah"**. Tanda ini disimpan di perangkat
  (`juragan-angkringan:sinkron`), jadi tetap ada walau browser ditutup.
- Unggahan dikumpulkan: paling cepat **sekali per 30 detik** selama bermain, dan langsung saat tab disembunyikan/ditutup
  atau kembali ke menu. Tidak ada unggahan jika tidak ada perubahan.
- Unggahan berisi save lengkap (satu dokumen, < 900 KB). Memecah save menjadi bagian kecil justru menambah jumlah
  tulisan ke Firestore dan risiko data setengah jadi, jadi tidak dipakai.
- **Offline**: status "Menunggu koneksi". Perubahan tetap tersimpan di perangkat dan dikirim otomatis saat internet
  kembali (atau saat game dibuka lagi).

### Status yang terlihat pemain (panel Akun & Menu Jeda → "Akun · …")

| Status | Arti |
| --- | --- |
| Tersinkronisasi · jam | Save akun = save perangkat |
| Sedang menyinkronkan… | Sedang mengunggah/mengunduh |
| Menunggu koneksi | Offline; perubahan menunggu dikirim |
| Sinkronisasi gagal | Ada galat (pesannya ditampilkan) + tombol "Coba lagi" |
| Dipakai di perangkat lain | Akun sedang dimainkan di perangkat lain (0.29.0) + tombol "Main di perangkat ini" |

## 5. Revisi & konflik dua perangkat

> 0.29.0: dialog konflik di bawah sudah dihapus. Dengan kunci sesi, hanya satu perangkat yang menulis; bila revisi
> tetap bentrok, game memeriksa kunci lalu memuat save akun terbaru (save perangkat dicadangkan dulu).

- Setiap save di akun punya **nomor revisi** yang naik tepat 1 setiap ditulis.
- Perangkat mengingat revisi terakhir yang ia pakai. Saat mengunggah, tulisan hanya diterima jika revisi di akun masih
  sama (transaksi Firestore **dan** aturan Firestore memeriksanya). Jam perangkat tidak dipakai sama sekali.
- Jika perangkat lain menulis lebih dulu:
  - perangkat ini **tidak** punya perubahan → save akun yang lebih baru dimuat (jika sedang bermain, pemain diberi tahu dan kembali ke menu);
  - perangkat ini **juga** punya perubahan → dialog **"Progres berbeda di dua perangkat"**: "Pakai akun" (save perangkat dicadangkan) atau "Pakai perangkat ini" (save akun dicadangkan di `juragan-angkringan:save:cadangan-akun`). Tidak ada yang hilang diam-diam.
- Save akun dari game versi lama (tanpa revisi) dibaca sebagai revisi 0 dan otomatis naik ke revisi 1 pada unggahan
  pertama. Game versi lama yang masih terpasang hanya bisa menulis selama save akunnya juga belum punya revisi.

## 6. Hapus akun

Panel Akun → **Hapus akun…** → pemain mengetik **HAPUS**.

| Dihapus | Tetap disimpan |
| --- | --- |
| Save di akun, rekor leaderboard, profil & username | Catatan pembayaran (pesanan QRIS, hibah diamond, log notifikasi) — wajib disimpan |
| Dompet diamond, item, hadiah harian akun | Catatan "perangkat X sudah memindahkan diamond tamu" (supaya diamond tamu tidak bisa dipindah dua kali) |
| Kepemilikan produk berbayar (Pass, tema, booster permanen) | Save di **perangkat ini** (pemain tetap bisa bermain tanpa akun) |
| Akun login Firebase | Catatan uid + waktu penghapusan (`account_deletions`, tanpa data pribadi lain) |

Jika Firebase meminta login ulang demi keamanan, pemain diminta keluar lalu masuk lagi kemudian mengulang; data yang
sudah terhapus tidak kembali.

## 7. Keamanan server pembayaran

- **Rate limiting**: semua rute yang butuh login dibatasi **60 permintaan per akun per menit**, membuat pesanan QRIS
  **6 per menit**, hapus akun **3 per menit** (`RATE_LIMITS` di `server/payments/src/worker.ts`). Lewat batas → `429 rate_limited`.
- Akses data akun hanya lewat token login Firebase yang diverifikasi server; satu akun tidak bisa membaca/mengubah akun lain.

## 8. Yang jujur perlu diketahui

- Progres permainan (kas, stok, cabang) **dihitung di browser**. Aturan Firestore memastikan hanya pemilik yang bisa
  menulis, revisinya benar, dan segelnya cocok. Tetapi garam segel ada di kode game, jadi segel **mempersulit**
  pengeditan, tidak **mencegah**. Yang benar-benar dijaga server: diamond akun, produk berbayar, klaim hadiah, dan
  (di fase berikutnya) masa aktif booster serta poin & klaim Monthly Pass.
- Kuota gratis Firestore ±20.000 tulis/hari. Dengan unggahan paling cepat 30 detik sekali, itu cukup untuk puluhan
  pemain aktif per hari. Perlu dipantau bila pemain bertambah banyak.

## 9. File yang berubah di Fase 2

| File | Perubahan |
| --- | --- |
| `src/cloud/syncState.ts` (baru) | Aturan sinkron murni: meta perangkat, `planLogin` (Kondisi A/B, push/pull/konflik), status |
| `src/cloud/CloudSync.ts` | Ditulis ulang: revisi, tautan A/B, antrean offline, konflik, `retry`, `deleteAccount` |
| `src/cloud/firebase.ts` | `commitSave` (transaksi + revisi), `downloadSave` dari server, `deleteUserData`, `deleteAuthUser` |
| `firestore.rules` | Revisi wajib +1, kompatibel dokumen lama, pemilik boleh menghapus datanya |
| `src/systems/SaveSystem.ts` | Save **v17** (`runId`), `importText` atomik dengan pemulihan, `backupText` |
| `src/core/GameState.ts` | `runId` (ID permainan) + validasi |
| `src/ui/AccountPanel.ts`, `src/ui/PauseMenu.ts`, `src/styles/main.css` | Status sinkron, Coba lagi/Pilih progres, Hapus akun; menu "Akun" di Menu Jeda |
| `src/i18n/en/account.ts` (baru), `src/i18n/en/strings.ts` | Terjemahan Inggris |
| `src/premium/payments/PaymentClient.ts`, `src/main.ts` | Hapus data akun di server pembayaran |
| `server/payments/src/{worker,repo}.ts`, `migrations/0003_account_safety.sql` (baru) | Rate limiting, `DELETE /v1/account`, tabel `rate_limits` & `account_deletions` |
| `tests/cloudSync.test.ts` (baru), `tests/paymentsD1.test.ts`, `tests/gameStore.test.ts`, `tests/billboards.test.ts` | Test baru & penyesuaian |
| `tools/firestore-rules/` (baru) | Test aturan Firestore di emulator |

## 10. Hasil pengujian (13 Des 2026)

| Pengujian | Hasil |
| --- | --- |
| Typecheck (`src`, `tests`, `server/payments`) | bersih |
| Seluruh unit test (31 file) | **384 lulus**, 0 gagal (sebelum Fase 2: 363) |
| Test baru `cloudSync.test.ts` | 19 lulus: semua cabang `planLogin`, meta rusak, revisi lama, penggantian save atomik + pemulihan, `runId` & migrasi v16→v17 |
| D1 (SQLite sungguhan) | rate limit per kunci/jendela; hapus akun menghapus dompet & kepemilikan, catatan pembayaran tetap |

**Belum bisa diuji dari sini (perlu kamu jalankan):**

1. **Aturan Firestore di emulator**: `cd tools/firestore-rules && npm install && npm test` (butuh Java). Lingkungan
   Claude tidak bisa mengunduh emulatornya.
2. **Uji browser dengan akun sungguhan** (butuh kunci Firebase di `.env.local`): login di dua browser/perangkat dengan
   akun yang sama, mainkan di keduanya, pastikan dialog konflik muncul dan tidak ada progres yang hilang.
3. `npm run check` (typecheck + test + `vite build`) di komputermu.

## 11. Langkah deploy

1. Aturan Firestore (wajib, sebelum game 0.27 dirilis):
   `npx firebase deploy --only firestore:rules` (dari folder proyek, akun Firebase yang punya proyek ini).
2. Migrasi server pembayaran sandbox: `cd server/payments && npm run deploy:sandbox`
   (menjalankan migrasi `0003_account_safety.sql` lalu deploy Worker).
3. Produksi menunggu izinmu (database produksi belum disiapkan).
