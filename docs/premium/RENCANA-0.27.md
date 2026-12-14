# Rencana 0.27 — Akun & Cloud Save, Booster Pass, Monthly Pass

Status: **Fase 1–10 selesai di kode, 14 Des 2026 (versi 0.27.0).** Keputusan K1–K8 di §8.
Detail: [`AKUN-CLOUD-SAVE.md`](AKUN-CLOUD-SAVE.md), [`BOOSTER-PASS.md`](BOOSTER-PASS.md), [`MONTHLY-PASS.md`](MONTHLY-PASS.md).
Yang tersisa ada di tanganmu: deploy aturan Firestore & migrasi 0003/0004 ke sandbox, lalu uji QRIS sandbox.
Catatan: rencana awal memecah dua rilis (0.27/0.28); semuanya akhirnya masuk 0.27.0, dan tabel D1 ada di dua
migrasi (`0003_account_safety.sql`, `0004_monthly_pass.sql`).
Dasar audit: proyek `juragan-angkringan` versi **0.26.1** (save v16).

---

## 1. Ringkasan singkat

Sebagian besar fondasi yang diminta **sudah ada** dan bekerja. Pekerjaan 0.27 adalah **memperluas** sistem itu,
bukan membuat sistem kedua.

| Yang diminta | Sudah ada di 0.26.1 | Yang kurang |
| --- | --- | --- |
| Akun (daftar/masuk) | ✅ Firebase Auth: Google + email, sandi di-hash Firebase, sesi & token dikelola Firebase | Menu akun hanya di Menu Utama; belum ada di Pengaturan/Menu Jeda |
| Cloud save | ✅ Firestore `saves/{uid}`, hanya pemilik yang bisa baca/tulis, unggah tiap ≥30 dtk & saat keluar | Tidak ada **nomor revisi** → dua perangkat bisa saling menimpa diam-diam. Alur tautan belum sesuai Kondisi A/B. Belum ada status "Menunggu koneksi" & antrean offline |
| Backup sebelum ditimpa | ✅ `SaveSystem.importText` menyimpan `…:cadangan` lalu memvalidasi | Belum ada pemulihan otomatis jika pemuatan gagal di tengah jalan |
| Entitlement akun & restore | ✅ Server pembayaran (Cloudflare Worker + D1): tabel `entitlements`, dompet akun, hibah diamond sekali | Produk baru (booster permanen, Monthly Pass per season) belum ada |
| Waktu server | ✅ `GET /v1/time`; hadiah harian akun memakai jam server | Belum dipakai untuk masa aktif booster |
| Anti-dobel transaksi | ✅ Kunci idempotensi per operasi (`account_ops`), `appliedOps` di save, versi baris untuk tulis bersamaan | – |
| Booster | ⚠️ Ada booster **hari game** (Pelanggan +25%, Pendapatan +15%, 1 hari game) | Booster **waktu nyata** 1/3/7 hari (Income/Customers/Storage) belum ada |
| Modifier terpusat | ✅ `src/premium/modifiers.ts` + `freeStock.ts` | Perlu digeneralisasi ke banyak sumber (Pass, booster sementara, booster permanen) |
| Monthly Pass | ❌ Belum ada | Semua |
| Penghapusan akun | ❌ Belum ada | Semua |
| Rate limiting server | ❌ Belum ada di server pembayaran | Perlu ditambah |

---

## 2. Temuan audit per area

### 2.1 Akun & cloud save (`src/cloud/*`, `firestore.rules`, `src/ui/AccountPanel.ts`)

- **Login**: Firebase Auth (paket Spark, gratis). Kata sandi tidak pernah disimpan oleh game. Konfigurasi Firebase di
  frontend adalah kunci publik (memang dirancang publik), bukan rahasia. Rahasia Midtrans hanya di Worker (`wrangler secret`). ✅
- **Cloud save**: satu dokumen per akun berisi teks save penuh + ringkasan (hari, uang, waktu simpan) + segel.
  Aturan Firestore: hanya pemilik, ukuran < 900 KB, angka masuk akal, segel cocok.
- **Celah 1 — tidak ada revisi.** Perangkat A dan B sama-sama login → yang terakhir mengunggah menang. Progres
  perangkat lain hilang tanpa peringatan. Ini yang paling penting diperbaiki.
- **Celah 2 — alur saat login berbeda dari spesifikasi.** Sekarang jika save perangkat dan akun berbeda, pemain boleh
  memilih "Pakai perangkat ini" (menimpa akun). Spesifikasi Kondisi B hanya mengizinkan **LANJUTKAN** (akun menimpa
  perangkat) atau **BATALKAN** (batal menautkan, progres perangkat tetap). Lihat keputusan K6.
- **Celah 3 — status sinkron** hanya `off/idle/syncing/ok/error`. Belum ada "Menunggu koneksi", belum ada antrean
  yang bertahan setelah browser ditutup (flag "belum terunggah").
- **Jujur soal keamanan:** segel save memakai garam yang ada di kode game, jadi segel **mempersulit** pengeditan,
  tidak **mencegah**. Uang kas, stok, dan progres dihitung di browser; server tidak bisa membuktikan angkanya benar
  tanpa menjalankan simulasi sendiri. Yang benar-benar dijaga server: diamond akun, produk berbayar, klaim hadiah,
  masa aktif booster, poin & klaim Monthly Pass. Dokumentasi akhir akan menulis ini apa adanya.
- **Kuota gratis Firestore**: ±20.000 tulis/hari. Unggah tiap 30 dtk = ±120 tulis per jam bermain per pemain.
  Cukup untuk puluhan pemain aktif; perlu dipantau bila pemain bertambah.

### 2.2 Ekonomi premium (`src/premium/*`, `src/config/premiumConfig.ts`)

- Diamond, item, hadiah harian, hadiah tutorial: tamu → profil perangkat; login → **dompet akun di server**
  (aturan sama di `src/premium/ops.ts`, dipakai game & server).
- Angkringan Pass: +45% rombongan, +35% pendapatan, +50% hadiah harian, +10 porsi/menu (utama), +15 (cabang),
  +12 pesanan online. Semua lewat `modifiers.ts`/`freeStock.ts`. Status Pass di save selalu ditimpa dari akun.
- Bonus stok anti-dobel memakai `premium.passStockDay` & `branchStockDays` (per hari game per tujuan). Pola ini akan
  digeneralisasi menjadi **claim ledger per sumber**.
- Booster lama dihitung dalam **hari game** (`fromDay..untilDay`), booster sejenis tidak ditumpuk (ambil terbesar).

### 2.3 Sistem game yang terkena

| Efek baru | Titik integrasi yang sudah ada |
| --- | --- |
| +% pendapatan menu | `revenueBonusRate()` → Sales, Online, Branch, DayClose (dicatat terpisah `premiumBonus`) |
| +% rombongan | `customerGroupMultiplier()` → `DemandSystem.arrivalChancePerMinute` |
| +% hadiah harian | `dailyRewardRate()` → `recordDailyClaim` (game & server) |
| +5 porsi/menu | `grantPassDailyStock()` dipanggil di `GameActions.run` (idempoten, fase persiapan) |
| Kapasitas gudang | `storageCapacity()` = 500 + upgrade. Hanya dicek saat **membeli**; stok tidak dipotong bila kapasitas turun ✅ |
| Porsi/masak | `maxPortionsPerOrder()` = 40 + upgrade; juga menentukan batas porsi gratis (×2) |
| Kepuasan saat hujan/panas | Rumus kepuasan `SalesSystem` (skala **0–100**) sudah punya `heatComfort`/`rainComfort` dari upgrade |
| Settlement harian | `GameActions.finishSelling()` → `closeDay()` (satu-satunya titik tutup hari) ✅ |

- **Tidak ada ID permainan (run ID) di save.** Tanpa itu, "Hari 5" dari permainan lama dan baru tidak bisa dibedakan
  → perlu ditambah untuk ID settlement Monthly Pass (save v17).
- Satu hari game ≈ 6 menit nyata di kecepatan 1× (±2 menit di 3×). Pemain rajin bisa menyelesaikan puluhan hari game
  per jam → poin Monthly Pass **harus dibatasi per hari nyata**, kalau tidak level 60 tercapai dalam satu malam.
- Belum ada data telemetri pemain sungguhan (berapa hari game dimainkan per bulan). Angka poin akan diturunkan dari
  **simulasi bot** (`tests/helpers/bot.ts`) + batas harian, bukan tebakan.

### 2.4 Server pembayaran (`server/payments/*`)

- Rute lengkap: katalog, pesanan QRIS, webhook bertanda tangan, entitlement, dompet akun, operasi idempoten, refund
  operasi, impor dompet tamu. Diuji (`payments.test.ts`, `paymentsD1.test.ts`, `account.test.ts`).
- Produksi belum disiapkan (`database_id` produksi masih `0000…`). Sandbox sudah ada.
- **Belum ada rate limiting** dan **belum ada penghapusan akun**.

---

## 3. Keputusan arsitektur (usulan)

**Pertahankan dua backend yang sudah ada, masing-masing untuk tugasnya:**

| Data | Tempat | Alasan |
| --- | --- | --- |
| Login, sesi, sandi | Firebase Auth | Sudah jalan, gratis, hashing & sesi aman |
| Save permainan (progres, kas, stok, cabang, tutorial) | Firestore `saves/{uid}` + **revisi** | Sudah jalan; revisi bisa dijaga langsung oleh aturan Firestore tanpa server tambahan |
| Diamond, item, booster sementara (waktu server), entitlement permanen, Monthly Pass (poin, klaim, kepemilikan season), riwayat transaksi | Worker `juragan-payments` + D1 | Butuh jam server, transaksi atomik, kunci unik, dan tidak boleh bisa diedit dari browser |

Memindahkan cloud save ke D1 tidak memberi keamanan tambahan (progres tetap dihitung di browser) dan berisiko
merusak save pemain lama, jadi **tidak** disarankan.

**Satu modul efek premium (`src/premium/modifiers.ts`) membaca daftar "sumber aktif hari ini"**:

```
sumber = Angkringan Pass · Booster sementara (Income/Customers/Storage) · Booster permanen (3)
          ↓ dihitung SEKALI saat hari game dimulai (dan saat pembelian baru), disimpan di save
state.premium.dayEffects = { day, sources: [...] }
          ↓ semua sistem (penjualan, pelanggan, gudang, masak, kepuasan, hadiah harian) hanya membaca ini
```

- Booster yang habis di tengah hari game tetap berlaku sampai hari game itu selesai (laporan harian konsisten,
  tidak ada efek "mati mendadak" saat berjualan). Booster yang **dibeli** di tengah hari langsung ditambahkan.
- Mengedit `dayEffects` di save tidak berguna: daftar ini selalu dihitung ulang dari akun/profil saat dimuat
  (pola yang sama dengan `passActive` sekarang).

---

## 4. Aturan stacking (usulan, dikonfigurasi di `premiumConfig.ts`)

Semua persentase dihitung dari **nilai dasar** dan dijumlahkan (aditif). Tidak ada perkalian berantai.

| Efek | Sumber yang dijumlahkan | Contoh maksimum |
| --- | --- | --- |
| Pendapatan menu | Pass 35% + Income sementara 20% + Income permanen 20% | +75% |
| Rombongan pelanggan | Pass 45% + Customers sementara 20% + Customers permanen 20% | +85% |
| Hadiah harian | Pass 50% + Income/Customers sementara 5% + 5% + Income/Customers permanen 15% + 15% | +90% |
| Porsi gratis/menu/hari (utama) | Pass 10 + Income sem. 5 + Customers sem. 5 + Income perm. 5 + Customers perm. 5 | +30, tetap dibatasi kapasitas per menu |
| Kapasitas gudang | Storage sementara 25% + Storage permanen 150% dari kapasitas dasar | +175% |
| Porsi/masak | Storage sementara 20% + Storage permanen 20% dari porsi dasar | +40% |
| Kepuasan saat hujan/panas | Storage sementara +5 + Storage permanen +10 (tidak berlaku saat cerah/berawan) | +15 poin (skala 0–100) |

- Booster **yang sama** (mis. Income sementara dibeli dua kali) tidak menumpuk persentase; durasinya yang bertambah.
- Setiap sumber porsi gratis punya catatan "hari game terakhir diberikan" (claim ledger) → reload, buka ulang,
  atau aksi beruntun tidak memberi dua kali.
- Kapasitas turun saat booster habis → stok yang sudah ada **tidak dipotong**; hanya pembelian baru yang ditahan.

---

## 5. Monthly Pass — rancangan awal (angka final setelah simulasi Fase 6)

- **Season** = 30 × 24 jam waktu server UTC, dihitung dari tanggal awal tetap (Season N mulai `EPOCH + N × 30 hari`).
  Tidak butuh cron: server menghitung season aktif setiap kali diminta. Tampilan memakai WIB.
- **Poin per hari game yang selesai** = Poin Pendapatan + Poin Laba Bersih + Poin Kepuasan, memakai **tier/log**
  supaya pemain baru tetap maju dan pemain late-game tidak tak terbatas. Laba negatif = 0 poin laba.
- **Anti-dobel:** ID settlement = `runId:hari`. Server menolak ID yang sama (kunci unik). Snapshot (pendapatan, laba,
  kepuasan, poin, season) disimpan dan tidak dihitung ulang.
- **Batas harian nyata:** hanya N hari game pertama per hari WIB yang memberi poin (usulan awal N ≈ 6–10, final dari
  simulasi). Ini yang membuat level 60 butuh ±3–4 minggu bermain konsisten, bukan satu malam.
- **Batas wajar:** poin per settlement dibatasi; jeda minimum antar settlement dari satu akun (≥ waktu tercepat
  menyelesaikan satu hari game); save bertanda `tampered` tidak mendapat poin.
- **60 level**, kebutuhan poin naik bertahap (rumus `a + b × (level−1)` di config).
- **Klaim**: status Locked/Available/Claimed per (season, level, jalur). Klaim = operasi akun idempoten + efek ke
  save dengan `appliedOps` (pola yang sudah terbukti untuk diamond). Klik ganda/reload tidak menggandakan.
- **Paid Track**: entitlement per **Season ID** (tabel baru). Beli di level 25 → hadiah Paid level 1–25 langsung terbuka.
- **Hadiah baru yang harus benar-benar dibuat** (bukan placeholder): Voucher Upgrade (diskon biaya upgrade),
  Voucher Ekspansi Cabang, Paket Bahan Eksklusif, Lucky Box Premium, tema eksklusif. "Item kosmetik" belum punya
  sistem di singleplayer (lihat K5).

### Tabel D1 baru (migrasi `0003_boosters_monthly.sql`)

| Tabel | Isi | Kunci unik |
| --- | --- | --- |
| (kolom di `premium_accounts.state`) | booster sementara `{ jenis: berlakuSampai }` | atomik bersama potong diamond |
| `entitlements` (sudah ada) | + `perm_booster_income/customers/storage` | `(uid, product_id)` |
| `mp_passes` | kepemilikan Paid Track per season | `(uid, season_id)`, `order_id` |
| `mp_progress` | total poin per akun per season | `(uid, season_id)` |
| `mp_settlements` | snapshot harian + poin | `(uid, settlement_id)` |
| `mp_claims` | klaim hadiah | `(uid, season_id, level, track)` |
| `rate_limits` | penghitung permintaan per akun/IP | `(key, window)` |
| `account_deletions` | catatan penghapusan (tanpa data pribadi) | `uid` |

`payment_orders` **tidak pernah dihapus** (catatan keuangan); saat akun dihapus, data permainan dihapus dan
pesanan dianonimkan sebatas yang diizinkan.

---

## 6. Rencana fase

| Fase | Isi | Versi | Butuh dari kamu |
| --- | --- | --- | --- |
| 2 ✅ | Cloud save dengan revisi + aturan Firestore baru; alur tautan Kondisi A/B; backup & pemulihan atomik; status 4 kondisi + antrean offline; konflik dua perangkat; menu Akun di Pengaturan/Menu Jeda; penghapusan akun; rate limiting Worker; save v17 (`runId`; `dayEffects` dipindah ke Fase 3) | 0.27.0 | Deploy aturan Firestore (perintah disiapkan) |
| 3 ✅ | Booster Pass sementara (Diamond Shop), waktu server, perpanjangan, daftar booster aktif, modifier multi-sumber + claim ledger | 0.27.0 | – |
| 4 ✅ | Booster Pass permanen di Toko Premium > Angkringan Pass, entitlement + restore | 0.27.0 | – (harga sudah diputuskan, K1) |
| 5 ✅ | Backend Monthly Pass: season, tabel, API poin & klaim | 0.27.0 | – |
| 6 ✅ | Simulasi ekonomi (bot: baru/menengah/late, jarang/rajin, dengan/tanpa booster, semua premium) → rumus poin, kurva level, 60+60 hadiah | 0.27.0 | Setujui angka |
| 7 ✅ | UI: Monthly Pass (track horizontal, ponsel & desktop), booster aktif, status sinkron, dialog akun | 0.27.0 | – |
| 8 ✅ | Pembelian Monthly Pass (QRIS) + entitlement season | 0.27.0 | – (harga sudah diputuskan, K1) |
| 9 ✅ | Test unit, D1, e2e browser (desktop 1280×800 & ponsel 390×844), regresi semua fitur lama, review keamanan | tiap rilis | – |
| 10 ✅ | Dokumentasi 19 bagian + deploy sandbox | tiap rilis | Deploy produksi menunggu izinmu |

Dipecah dua rilis supaya perubahan save/akun (berisiko ke data pemain) diuji dan dirilis lebih dulu, terpisah dari
Monthly Pass.

---

## 7. Risiko & batasan yang harus diketahui

1. **Progres dihitung di browser.** Server bisa mencegah duplikasi (ID unik, batas harian, batas poin), tetapi tidak
   bisa membuktikan pendapatan/laba di laporan itu asli. Orang yang membongkar kode tetap bisa memalsukan laporan
   sampai batas poin harian. Batas itulah yang membatasi kerugiannya.
2. **Tamu (tanpa akun)**: booster sementara memakai jam server bila internet ada; tanpa internet, jam perangkat
   dengan penjaga mundur-jam (pola hadiah harian sekarang). Lihat K2 untuk Monthly Pass.
3. **Pemain lama yang sudah login di dua perangkat**: setelah update, unggahan pertama menetapkan revisi 1.
   Perangkat kedua akan melihat dialog konflik sekali (bukan kehilangan progres diam-diam).
4. **Kuota gratis** Firestore (tulis) dan Cloudflare (D1 & Worker) perlu dipantau bila pemain bertambah.
5. File `.github/workflows/deploy-pages.yml` dilindungi dari alat Claude; perubahan variabel build (jika ada) perlu
   kamu tambahkan manual seperti di 0.26.0.

---

## 8. Keputusan

### Sudah diputuskan (13 Des 2026)

| # | Keputusan |
| --- | --- |
| K1 | Harga QRIS: **Booster Income Permanent Rp49.000**, **Booster Customers Permanent Rp49.000**, **Booster Storage Permanent Rp79.000**, **Monthly Pass Rp129.000 per season**. Ditulis di `PRODUCTS` (game) dan `SERVER_PRODUCTS` (server); test memeriksa keduanya sama |
| K2 | Monthly Pass (Free & Paid) **wajib login**. Game tetap bisa dimainkan tanpa akun; menu Monthly Pass mengajak masuk akun |
| K3 | Booster hari-game lama **diganti menjadi Booster Pass waktu nyata 1 hari**: Booster Pelanggan → Booster Customers Pass 1 hari, Booster Pendapatan → Booster Income Pass 1 hari (lihat catatan migrasi di bawah) |
| K4 | Hadiah yang belum diklaim: **masa klaim 7 hari** setelah season berakhir, lalu hangus; riwayat tetap tersimpan |

**Catatan migrasi K3**

- Item lama di dompet (akun di server & profil tamu) dipetakan saat dimuat: `booster_customer` → Booster Customers
  Pass 1 hari, `booster_revenue` → Booster Income Pass 1 hari. Jumlah item tetap sama, tidak ada yang hilang.
- Efek baru sedikit lebih menguntungkan pemain: Pelanggan +25% (1 hari game) → +20% rombongan + 5% hadiah harian
  + 5 porsi/menu selama 24 jam nyata; Pendapatan +15% → +20% pendapatan + bonus yang sama.
- Booster lama yang **sedang aktif** di save dibiarkan selesai sesuai hari game-nya, lalu tidak dipakai lagi.
- Hadiah Harian hari 4 & 6 dan isi Lucky Box ikut memberi Booster Pass 1 hari. Pembelian booster lama di Diamond Shop
  diganti tiga produk Booster Pass (50/145/320 diamond).
- Nilai setara diamond untuk bonus Pass di hadiah harian disesuaikan ke harga baru (50 diamond).

### Masih memakai rekomendasi (bisa diubah kapan saja)

| # | Pertanyaan | Rekomendasi yang dipakai |
| --- | --- | --- |
| K5 | "Item kosmetik eksklusif" di Paid Track | Versi pertama: tema eksklusif + bingkai/lencana profil saja; kosmetik dunia (gerobak, lampion) menyusul karena butuh aset pixel art baru |
| K6 | Login di perangkat yang punya progres, akun juga punya progres | Ikuti spesifikasi: LANJUTKAN (pakai akun, backup perangkat disimpan) atau BATALKAN. Pilihan "pakai perangkat ini" dihapus dari alur tautan |
| K7 | "Kapasitas dasar" gudang untuk +25%/+150% | Kapasitas tanpa bonus premium = 500 + upgrade gudang |
| K8 | Booster habis di tengah hari game | Tetap berlaku sampai hari game itu selesai (lihat §3) |
