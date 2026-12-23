# Update 0.26.0 — Tutorial Interaktif, Diamond, Hadiah Harian, Toko Premium & QRIS

Dokumen ini menjelaskan semua yang ditambahkan di 0.26.0 dalam bahasa sederhana. Dokumen pendamping:

- [`QRIS.md`](QRIS.md): cara kerja & cara memasang pembayaran QRIS (server, payment gateway, sandbox/produksi).
- [`SECURITY.md`](SECURITY.md): evaluasi 10 risiko exploit dan batasannya.

Mode singleplayer saja. Tidak ada perubahan pada Multiplayer.

> **Pembaruan 0.26.1 — dompet diamond per akun.** Untuk pemain yang login (dengan server pembayaran aktif),
> diamond, item premium, hadiah harian, dan hadiah tutorial kini disimpan di **server per akun**, bukan di
> perangkat, sehingga saldo sama di semua perangkat. Pemain tamu tetap memakai profil perangkat seperti di bawah.
> Penjelasan lengkap: [`QRIS.md` bagian 8](QRIS.md#8-dompet-akun-0261). Aturan transaksi satu sumber untuk
> game & server: `src/premium/ops.ts`.

---

## 1. Ringkasan fitur

| Fitur | Status | Catatan |
| --- | --- | --- |
| Tutorial interaktif 8 tahap | ✅ berfungsi | Pemain melakukan aksinya sendiri; sorotan + penunjuk; Lanjut/Kembali/Jeda/Lewati; progres tersimpan; bisa diulang dari Menu |
| Diamond (mata uang premium) | ✅ berfungsi | Saldo + riwayat transaksi lengkap; ikon di HUD kanan atas |
| Diamond Shop | ✅ berfungsi | Tukar ke kas (3 paket), Debt Eraser, Mass Food Stock, Booster Pelanggan, Booster Pendapatan, Lucky Box, inventaris item, riwayat |
| Hadiah Harian | ✅ berfungsi | 7 kartu, reset 00.00 WIB, streak, hitung mundur, bonus Pass |
| Toko Premium (Tema, Diamond, Pass) | ✅ tampilan & kepemilikan | Tema benar-benar mengubah warna UI & cahaya lampu di dunia |
| Angkringan Pass (6 efek) | ✅ berfungsi | Semua efek lewat satu modul pengubah |
| Pembayaran QRIS | ⚠️ siap dipasang | Kode server & klien selesai dan diuji dengan gateway tiruan; **belum aktif** sampai server di-deploy dan kunci Midtrans diisi. Tanpa itu tombol beli dinonaktifkan dengan penjelasan (tidak ada pembayaran palsu) |

---

## 2. File baru

| File | Isi |
| --- | --- |
| `src/config/premiumConfig.ts` | **Semua angka premium**: harga Diamond Shop, booster, isi Lucky Box, hadiah harian, efek Pass, hadiah tutorial, katalog produk Rupiah, tema |
| `src/premium/modifiers.ts` | Satu sumber perhitungan efek Pass & booster (pelanggan, pendapatan, online, hadiah harian) |
| `src/premium/freeStock.ts` | Porsi gratis (bonus stok Pass harian utama & cabang, Mass Food Stock) + batas kapasitas |
| `src/premium/effects.ts` | Efek Diamond Shop ke save: kas, Debt Eraser, Mass Food Stock, booster, paket bahan, undian Lucky Box |
| `src/premium/profile.ts` | Data profil premium (dompet diamond, item, hadiah harian WIB, kepemilikan, pembayaran) + aturan murni |
| `src/premium/ProfileStore.ts` | Penyimpanan profil di LocalStorage (terpisah dari save, bersegel) |
| `src/premium/PremiumService.ts` | Pengatur transaksi premium (satu transaksi untuk profil + save) |
| `src/premium/ThemeManager.ts` | Menerapkan tema ke variabel CSS & warna cahaya dunia |
| `src/premium/payments/PaymentClient.ts` | Klien server pembayaran + sinkron pesanan/kepemilikan |
| `src/systems/TutorialSystem.ts` | (ditulis ulang) state machine tutorial 29 langkah / 8 tahap |
| `src/ui/TutorialGuide.ts` | Kartu mentor, sorotan, penunjuk, deteksi aksi |
| `src/ui/premium/DiamondShopPanel.ts` | UI Diamond Shop |
| `src/ui/premium/DailyRewardPanel.ts` | UI Hadiah Harian |
| `src/ui/premium/PremiumStorePanel.ts` | UI Toko Premium + layar QRIS |
| `src/ui/premium/art.ts` | Ikon pixel art (SVG) diamond, hadiah, Pass, Lucky Box, dll. |
| `src/styles/premium.css` | Gaya semua UI baru (desktop & ponsel) + aturan tema |
| `src/i18n/en/premium.ts` | Terjemahan Inggris fitur baru |
| `server/payments/` | Server pembayaran QRIS (Cloudflare Worker + D1): `catalog.ts`, `midtrans.ts`, `repo.ts`, `service.ts`, `worker.ts`, `migrations/0001_payments.sql`, `wrangler.toml`, `package.json` |
| `tests/premium.test.ts` | 35 test diamond, Diamond Shop, hadiah harian, Pass, profil, migrasi |
| `tests/tutorial.test.ts` | 8 test alur tutorial, lompat/tunggu, simpan, migrasi |
| `tests/payments.test.ts` | 17 test server pembayaran (webhook valid/tidak valid/duplikat, status, idempotensi, klaim) |
| `tests/e2e/premium.py` | Uji browser: tutorial dengan klik sungguhan + semua UI baru, desktop & ponsel |

## 3. File yang diubah

| File | Perubahan |
| --- | --- |
| `src/core/GameState.ts` | `premium` (status Pass, klaim bonus stok, booster); `ledger.premiumBonus/premiumCash`; laporan `premiumBonus/premiumCash`; `bank.loansErased` |
| `src/systems/SaveSystem.ts` | Save v16 + migrasi v15→v16 |
| `src/core/GameContext.ts` | `ctx.premium` (PremiumService), `ctx.payments`, sinkron Pass saat mulai/lanjut |
| `src/core/GameEvents.ts` | Event `profile:changed`, `theme:changed`; panel `diamond`, `daily`, `store` |
| `src/systems/GameActions.ts` | Bonus stok Pass di setiap aksi (idempoten); aksi tutorial baru |
| `src/systems/DemandSystem.ts`, `SalesSimulation.ts` | Pengali rombongan (Pass/booster) |
| `src/systems/SalesSystem.ts`, `OnlineOrderSystem.ts`, `BranchSystem.ts`, `DayCloseSystem.ts` | Bonus pendapatan dicatat terpisah; +12 pesanan online |
| `src/systems/BankSystem.ts` | `eraseLoan` (Debt Eraser) |
| `src/world/LightingSystem.ts` | Warna cahaya mengikuti tema |
| `src/ui/HUD.ts` | Ikon diamond + titik merah hadiah harian |
| `src/ui/ActionBar.ts`, `BankPanel.ts`, `DaySummary.ts` | Penanda `data-tut` untuk sorotan; baris bonus di laporan |
| `src/ui/TutorialCoach.ts` | Kini hanya petunjuk sekali (cerita/online/cabang), menunggu saat tutorial berjalan |
| `src/ui/PauseMenu.ts` | "💎 Diamond & Toko", "Ulangi tutorial" |
| `src/ui/MainMenuUI.ts`, `scenes/MainMenuScene.ts` | Tombol "Toko Premium" |
| `src/ui/GuidePanel.ts` | Tab Panduan baru "💎 Diamond & hadiah" (12 tab) |
| `src/ui/DebugPanel.ts` | Tombol uji premium (hanya `npm run dev`) |
| `src/scenes/AngkringanScene.ts` | Panel baru, panduan, warna tema, hadiah harian muncul sekali per sesi |
| `src/main.ts` | Tema saat mulai, pembayaran (jika diatur) |
| `src/data/changelog.ts`, `src/i18n/en/changelog.ts`, `config/gameConfig.ts`, `package.json` | Versi 0.26.0 |
| `.github/workflows/deploy-pages.yml` | **Perlu ditambah manual** (file ini dilindungi dari alat Claude): baris `VITE_PAYMENT_API_URL: ${{ vars.VITE_PAYMENT_API_URL }}` di bawah `VITE_MP_API_URL` |
| `tsconfig.json` | Ikut memeriksa `server/payments/src` |
| `package.json` | Dependensi `qrcode-generator` (MIT) untuk menggambar QR QRIS di perangkat |
| Test lama | `polish.test.ts` (tutorial lama dipindah), versi save di `gardi`/`billboards`, e2e `smoke.py`/`english.py` menjeda panduan |

## 4. Hubungan antarmodul

```
                  premiumConfig.ts  (semua angka)
                         │
   ┌─────────────────────┼─────────────────────────────┐
   │                     │                             │
modifiers.ts       freeStock.ts / effects.ts       profile.ts (aturan murni)
(Pass+booster)     (efek ke save)                  dompet · item · harian WIB · kepemilikan
   │                     │                             │
   │  dipakai oleh       │                        ProfileStore (LocalStorage terpisah)
   ▼                     ▼                             │
Demand/Sales/Online/   PremiumService ◄────────────────┘
Branch/DayClose        (satu transaksi: profil + GameStore)
   │                     │            ▲
   ▼                     ▼            │ applyVerifiedProduct
GameStore (save v16)   UI premium     PaymentSync ── PaymentClient ──► server/payments ──► Midtrans
```

- **Save permainan** (`juragan-angkringan:save`): progres + efek yang berlaku di save itu (`premium.passActive`, klaim bonus stok per hari game, booster aktif).
- **Profil perangkat** (`juragan-angkringan:profile`): diamond, item, hadiah harian, kepemilikan tema/Pass, salinan status pembayaran, tanda hadiah tutorial. Tidak hilang saat "Mulai baru".
- **Server pembayaran**: sumber kebenaran pesanan, kepemilikan produk berbayar, dan hibah diamond yang dibeli.

## 5. Cara kerja tutorial

- **State machine linear** di `TutorialSystem.ts`: `state.tutorial` = indeks langkah aktif (0–28) atau `99` (selesai/dilewati). Status tiap langkah (selesai/aktif/terkunci) dihitung dari indeks.
- Tiap langkah punya: `id`, `stage`, `title`, `instruction`, `detail`, `target` (elemen yang disorot), `done` (kondisi selesai), `trigger` (event pemicu), `skip`, `wait`, `focus`.
- **Deteksi tindakan**: `TutorialGuide` memeriksa setiap 0,4 detik & setiap perubahan state: panel apa yang terbuka (mis. `.sheet-kitchen`), isi daftar persiapan dapur, bahan yang dibeli, porsi yang dimasak, fase hari.
- **Delapan tahap**: Menu masakan → Membeli bahan → Mulai berjualan → Laporan harian (5 penjelasan dengan angka laporan sungguhan) → Upgrade & promosi → Bank (deposito & pinjaman) → Pesanan online → Cabang → Rangkuman.
- **Pembatasan**: langkah bertanda `focus` meredupkan tombol bilah aksi lain. Tombol **Jeda** membebaskan semuanya sampai pemain menekan "📘 Lanjut panduan" (berlaku sepanjang sesi), dan **Lewati** selalu tersedia.
- **Kembali (‹)**: membaca langkah sebelumnya tanpa mengubah progres.
- **Tahap 5–8** menunggu fase persiapan hari ke-2 (kartu menulis "Lanjut saat persiapan hari berikutnya"), tidak mengunci pemain.
- **Hadiah**: Rp100.000 + 30 diamond, sekali per profil (mengulang tutorial / mulai baru tidak memberi lagi).
- Save lama yang sudah selesai tutorial tidak melihat tutorial lagi; tutorial lama yang belum selesai dipetakan ke tahap yang sesuai.

## 6. Cara kerja diamond

- Saldo & riwayat di profil. Setiap transaksi mencatat `source`, `kind` (credit/debit), `amount`, `at` (waktu), `before`, `after`, dan `ref`. Riwayat 200 terakhir; tampil di Diamond Shop → Riwayat.
- **Transaksi atomik** (`PremiumService.transact`): (1) salin profil, potong diamond/item; (2) ubah save lewat `GameStore.update`; (3) simpan profil. Jika langkah 1 atau 2 gagal, tidak ada yang berubah. Klik ganda dalam 0,7 detik ditolak.
- Uang dari diamond/hadiah masuk kas dan dicatat sebagai `premiumCash` (baris "Uang dari diamond & hadiah (di luar laba)"), tidak dihitung laba usaha.
- **Debt Eraser**: harga = sisa utang (pokok + bunga) ÷ Rp5.000, minimal 5 diamond. Sama dengan nilai dasar diamond, jadi "pinjam lalu hapus" tidak lebih untung daripada menukar diamond ke kas. Deposito tidak tersentuh; tidak menambah hitungan "pinjaman lunas" untuk pencapaian. Hanya saat persiapan (aturan bank).
- **Mass Food Stock**: +5 porsi untuk setiap menu terbuka (termasuk racikan Food Lab yang ada di menu), dibatasi kapasitas per menu (= porsi maksimum sekali masak, 40 + upgrade). Pratinjau jumlah porsi ditampilkan sebelum membeli.
- **Booster**: aktif 1 hari game; jika dibeli saat angkringan sudah tutup, mulai besok. Booster sejenis memperpanjang durasi (maks. 7 hari ke depan), persentasenya tidak bertumpuk.
- **Lucky Box**: hasil diundi dengan benih tetap dari profil; muat ulang tidak mengubah hasil.

## 7. Cara kerja Hadiah Harian

- Tanggal dihitung di **WIB (UTC+7)**; reset tepat 00.00 WIB, tidak mengikuti hari di dalam game.
- Satu klaim per tanggal WIB. Klaim tercatat di profil, jadi menutup/membuka game atau "Mulai baru" tidak memberi klaim kedua.
- **Streak**: klaim hari berikutnya → hari siklus +1; melewatkan satu hari → kembali ke Hari 1 (streak 1). Setelah Hari 7 kembali ke Hari 1.
- **Jam perangkat**: profil menyimpan waktu tertinggi yang pernah terlihat; jam yang dimundurkan lebih dari 10 menit memblokir klaim. Jika server pembayaran terpasang, game memakai **waktu server** (label "Waktu server" di panel). Lihat batasannya di SECURITY.md.
- Uang & diamond langsung masuk; item (paket bahan, booster, Lucky Box) disimpan di tab Item untuk dipakai kapan saja.
- **Bonus Pass +50%**: uang ×1,5 (dibulatkan ke Rp1.000), diamond ×1,5 (dibulatkan), item tidak dibelah: bonusnya diamond senilai 50% nilai setara item. Panel menampilkan nilai dasar dan bonus Pass terpisah.

| Hari | Dasar | Bonus Pass |
| --- | --- | --- |
| 1 | Rp50.000 | +Rp25.000 |
| 2 | Paket Bahan Baku | +6 diamond |
| 3 | 15 diamond | +8 diamond |
| 4 | Booster Pelanggan | +8 diamond |
| 5 | Rp75.000 + Paket Bahan Baku | +Rp38.000 (dibulatkan) + 6 diamond |
| 6 | 25 diamond + Booster Pendapatan | +13 + 10 diamond |
| 7 | Lucky Box Spesial | +20 diamond |

## 8. Cara kerja Angkringan Pass

Semua efek dihitung di `src/premium/modifiers.ts` dan `freeStock.ts`. Status Pass di save (`premium.passActive`) **selalu ditimpa dari profil** saat game dimulai/dilanjutkan, jadi mengedit save tidak memberi Pass.

| Efek | Implementasi |
| --- | --- |
| +45% rombongan | Pengali peluang kedatangan rombongan per menit (`groupMultiplier` di `arrivalChancePerMinute`), sebelum batas 0,9/menit. Rata-rata jumlah rombongan naik ±45%; ukuran rombongan & pesanan tetap dari undian biasa. Perkiraan di panel Promosi ikut berubah karena memakai rumus yang sama |
| +35% pendapatan | Dari **nilai penjualan menu** (pembeli di tempat, pesanan online, cabang). Tidak dari ongkir, bunga, borongan event, atau hadiah. Dicatat terpisah: `premiumBonus` (laporan: "Bonus Angkringan Pass & booster"; cabang: "+ bonus Pass"). Omzet, HPP, dan laba kotor tetap angka asli; laba bersih memasukkan bonus satu kali |
| +50% hadiah harian | Lihat bagian 7 |
| +10 porsi/menu (utama) | Setiap menu terbuka, sekali per hari game (fase persiapan), sampai batas kapasitas per menu; modal Rp0; kedaluwarsa normal |
| +15 porsi/menu (cabang) | Setiap cabang yang **buka**, sekali per hari game per slot cabang; masuk "stok awal hari" supaya laporan cabang seimbang. Cabang baru ikut aturan yang sama |
| +12 pesanan online | Ditambahkan di `dailyLimit()` yang dihitung ulang setiap saat (tidak disimpan), jadi tidak menumpuk dan tidak menimpa batas lama |

Anti-dobel bonus stok: `premium.passStockDay` & `premium.branchStockDays[slot]` menyimpan hari game terakhir bonus diberikan. Muat ulang, membuka game lagi, atau aksi beruntun pada hari yang sama tidak memberi bonus kedua (diuji).

## 9. Cara kerja QRIS (ringkas)

Game hanya meminta pesanan ke server; **server** yang menentukan harga, membuat QR lewat Midtrans, menerima notifikasi, memeriksa tanda tangan & status asli, lalu memberi produk sekali. Detail lengkap & langkah pemasangan: [`QRIS.md`](QRIS.md).

## 10. Struktur penyimpanan data

| Data | Tempat | Kunci |
| --- | --- | --- |
| Progres permainan | Save (LocalStorage + akun) | `juragan-angkringan:save` → `state` |
| Progres tutorial | Save | `state.tutorial` |
| Klaim bonus stok Pass per hari game, booster aktif, status Pass | Save | `state.premium` |
| Saldo diamond + riwayat transaksi | **Login: server** (salinan di profil) · tamu: profil | tabel `premium_accounts` · `profile.account.snapshot.wallet` · tamu: `wallet` |
| Item premium | Login: server · tamu: profil | `premium_accounts` · `items` |
| Hadiah harian (streak, riwayat klaim) | Login: server (jam server) · tamu: profil | `premium_accounts` · `daily` |
| Kepemilikan tema & Pass | Server per akun (sumber kebenaran) | tabel `entitlements` → `profile.account.snapshot.pass/themes` |
| Riwayat pembayaran | Profil (salinan) + server | `payments.records`; tabel `payment_orders` |
| Diamond dari pembayaran | Server: masuk dompet akun sekali | tabel `diamond_grants.account_credited_at` |
| Operasi dompet akun (pakai diamond/item, klaim) | Server + yang belum selesai di profil | tabel `account_ops` · `profile.account.pending` |
| Efek operasi akun yang sudah diterapkan ke save ini | Save | `state.premium.appliedOps` |
| Hadiah tutorial sudah diterima | Login: server · tamu: profil | `flags.tutorialRewarded` |
| Diamond tamu sudah dipindah ke akun | Profil + server | `flags.importedTo` · tabel `guest_imports` |

Setiap data divalidasi saat disimpan (`validateState`, `validateProfile`) dan dirapikan saat dimuat (`sanitizePremiumSave`, `sanitizeProfile`).

## 11. Migrasi save

- Save naik dari **v15 → v16**. Migrasi menambahkan `premium` kosong dan memetakan tutorial lama: selesai tetap selesai; belum selesai → mulai dari tahap Usaha (jika sudah lewat hari 1) atau dari awal.
- `state.premium` juga dirapikan setiap dimuat, jadi data setengah jadi tidak membuat save gagal dimuat.
- Tidak ada data save yang dihapus. Diamond/kepemilikan tidak pernah ada di save lama, jadi tidak ada yang hilang.
- Diuji: `tests/premium.test.ts` (migrasi v15→v16), `tests/tutorial.test.ts` (pemetaan tutorial), seluruh test migrasi lama tetap lulus.

## 12. Konfigurasi harga & hadiah

Semua di **`src/config/premiumConfig.ts`**:

| Ingin mengubah | Ubah |
| --- | --- |
| Nilai dasar diamond | `DIAMOND_CASH_VALUE` |
| Paket tukar ke kas | `CASH_PACKS` |
| Debt Eraser, Mass Food Stock, harga Lucky Box | `DIAMOND_SHOP` |
| Booster (persen, durasi, harga) | `BOOSTERS` |
| Isi Lucky Box & peluangnya | `LUCKY_BOX_TABLE` |
| Isi Paket Bahan Baku | `INGREDIENT_PACK` |
| Hadiah harian 7 hari | `DAILY_REWARDS` |
| Efek Angkringan Pass | `PASS_EFFECTS` |
| Hadiah tutorial | `TUTORIAL_REWARD` |
| Produk & harga Rupiah | `PRODUCTS` **dan** `server/payments/src/catalog.ts` (harus sama; `tests/payments.test.ts` memeriksa) |
| Warna tema | `THEMES` |

Setelah mengubah: `npm test`. Teks yang menyebut angka (deskripsi, panduan) membaca angka dari konfigurasi, jadi ikut berubah sendiri.

**Menambah item Diamond Shop baru** (mis. voucher upgrade): tambah id di `ItemId`/`ITEM_IDS`/`ITEM_DIAMOND_VALUE`, efeknya di `effects.ts` (fungsi murni yang melempar `GameRuleError` jika syarat tidak terpenuhi), cabang di `PremiumService.useItem`, kartu di `DiamondShopPanel`, deskripsi di `itemDescription`, terjemahan, dan test. Item yang belum punya efek nyata sengaja tidak ditampilkan.

## 13. Konfigurasi payment gateway & 14. Kebutuhan deployment backend

Lihat [`QRIS.md`](QRIS.md).

## 15. Hasil pengujian

| Pengujian | Hasil |
| --- | --- |
| `npm run typecheck` | bersih |
| Unit test (Vitest) | lihat angka terbaru di `claude/progres-pengembangan.md` / ringkasan rilis; semua lulus, termasuk 60 test baru (`premium`, `tutorial`, `payments`) |
| `vite build` | sukses |
| `tests/e2e/premium.py` (desktop 1280×800 & ponsel 390×844) | 31/31 & 31/31: tutorial hari 1–2 dengan klik sungguhan, sorotan & pembatasan tombol, tombol kembali, laporan & bank tersorot, hadiah tutorial sekali, HUD diamond, Hadiah Harian (klaim + tolak klaim kedua), Diamond Shop (tukar kas + riwayat), Toko Premium tanpa server (beli nonaktif + alasan), Pass (6 keuntungan, bonus stok, tetap setelah reload, tidak dobel), tema (aktif & tetap setelah reload); tanpa error console |
| Regresi e2e: `smoke.py`, `english.py`, `locations.py` | lulus |

Yang **belum** bisa diuji: pembayaran sungguhan ke Midtrans sandbox/produksi (belum ada kunci & server yang di-deploy). Alurnya diuji dengan gateway tiruan yang meniru perilaku Midtrans (charge, status, notifikasi bertanda tangan SHA-512).

## 16. Bug yang ditemukan & diperbaiki selama pengerjaan

- Kartu panduan sempat menutupi tombol × panel di ponsel → kartu kini berada di bawah judul panel saat panel terbuka.
- Sasaran sorotan bisa jatuh ke tombol bilah aksi yang tertutup panel → hanya elemen yang bisa diketuk yang disorot.
- Tombol "Lanjut" tampil pada langkah yang harus dilakukan (CSS `.btn` mengalahkan `hidden`) → diperbaiki.
- Pemilik Pass yang mulai baru akan melewati tahap memasak karena stok gratis → tutorial kini mendeteksi "sudah memasak", bukan "punya stok".
- Kartu panduan di desktop menutupi papan "Siap Dijual" → saat di atas, kartu pindah ke kanan; di samping panel, kartu lebih ramping.
- Tombol "Lanjut panduan" (saat dijeda) menutupi isi lembar Usaha di ponsel → disembunyikan saat panel/lembar terbuka; Jeda kini berlaku sepanjang sesi.

## 17. Keterbatasan yang masih ada

1. **Pembayaran QRIS belum aktif** sampai server pembayaran di-deploy dan kunci Midtrans diisi (lihat QRIS.md). Tidak ada simulasi pembayaran di game.
2. **Data di perangkat bisa diubah** oleh orang yang paham teknis (diamond hadiah harian, item, jam perangkat tanpa server). Perubahan terdeteksi lewat segel dan menandai save `tampered` (keluar dari leaderboard), tetapi tidak bisa dicegah 100% tanpa server. Detail: SECURITY.md.
3. ~~Diamond yang dibeli hanya ada di satu perangkat~~ — **diperbaiki di 0.26.1**: diamond, item, hadiah harian, Pass, dan tema mengikuti akun di semua perangkat. Memakai diamond akun butuh internet.
4. Tanpa akun (fitur akun tidak aktif), diamond & item hanya ada di perangkat (dompet tamu). Diamond tamu dipindah ke akun sekali saat pertama login, dengan batas.
   - **Save permainan** (uang kas, stok, utang) tetap per perangkat kecuali disinkron lewat fitur akun yang sudah ada. Diamond yang ditukar ke kas di perangkat A menambah kas save di perangkat A.
5. **Leaderboard**: Pass, booster, dan diamond→kas membuat angka leaderboard pemain berbayar lebih tinggi. Belum ada pemisahan; lihat rekomendasi di SECURITY.md.
6. Pengembalian dana (refund) di Midtrans dicatat server sebagai `refunded` tetapi kepemilikan tidak dicabut otomatis.
