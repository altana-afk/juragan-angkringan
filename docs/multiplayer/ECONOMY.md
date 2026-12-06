# Ekonomi Multiplayer — Desain (M2–M8)

> **Status:** dompet, ledger, idempotensi aksi, pembelian plot, dan pembangunan **sudah berjalan (M2)**; angkringan pribadi, masak, penjualan 24 jam server, sewa, upgrade, pindah lokasi **berjalan (M3)** — lihat
> `WORLD-ARCHITECTURE.md`. Bagian lain di bawah masih desain. Nomor milestone mengikuti roadmap baru di `README.md`.
> Dokumen ini menjadi acuan agar setiap milestone berikutnya saling terhubung. Angka-angka adalah nilai awal
> yang akan disetel setelah diuji.

## 1. Prinsip yang tidak boleh dilanggar

1. **Server adalah sumber kebenaran.** Client hanya mengirim *niat* ("beli 10 telur dari penawaran X",
   aksi bernomor `action_id`). Room menghitung hasilnya.
2. **Satu otoritas per room.** Semua mutasi ekonomi room terjadi di Durable Object room itu, di dalam
   `transactionSync` → atomik: semua langkah berhasil, atau tidak ada yang berubah.
3. **Idempotent.** Setiap aksi membawa `action_id` unik dari client. `processed_actions` menyimpan hasilnya;
   aksi yang sama dikirim ulang (retry, koneksi putus) → hasil lama dikembalikan, tidak diproses lagi.
4. **Tidak ada angka negatif.** `CHECK (balance >= 0)`, `CHECK (qty >= 0)` di database, bukan hanya di kode.
5. **Semua mutasi saldo tercatat** di `ledger` dengan alasan & referensi → bisa diaudit dan dijelaskan ke pemain.
6. **Tidak ada simulasi per detik.** Penjualan, produksi, dan kedaluwarsa dihitung per periode (lazy)
   saat diperlukan atau lewat alarm room.

## 2. Pasar antar pemain (M5 — berjalan)

Server: `server/multiplayer/src/room/MarketStore.ts`; aturan: `src/multiplayer/shared/market/marketRules.ts`.

```
beli etalase (satu transaksi SQLite room):
  cek action_id belum diproses (idempotent)
  hitung etalase/kontrak yang lewat waktu, kiriman yang tiba
  etalase masih ada & belum berakhir; pembeli ≠ penjual; jumlah ≤ sisa
  ruang gudang pembeli (kapasitas − isi − kiriman di jalan) ≥ jumlah
  pembeli bayar harga + ongkir (saldo ≥ 0 dijaga CHECK)
  penjual terima harga − komisi 5%
  kurangi etalase; buat kiriman ke pembeli (tiba +2 jam game, umur simpan ikut barang asli)
  ledger: beli_pasar (pembeli), jual_pasar (penjual)
→ siarkan pasar ke yang membuka panel pasar; saldo & gudang ke pihak terkait
```

| Aturan | Nilai |
| --- | --- |
| Komisi pasar (uang keluar dari ekonomi) | 5% dari hasil penjualan |
| Ongkos kirim (dibayar pembeli) | Rp20/satuan |
| Waktu kirim | 2 jam game |
| Etalase per pemain | maks. 8, berakhir 3 hari game → barang kembali |
| Batas harga | 30%–300% harga pasar NPC (mencegah harga konyol & pindah uang antar akun) |

Barang yang dipajang **keluar dari gudang** (tidak bisa dimasak/dipakai produksi). Room satu-thread → dua pembeli
yang menekan "Beli" bersamaan diproses berurutan; barang tidak pernah terjual dua kali.

## 3. Angkringan & pelanggan bersama (M3, M8)

> Diperbarui 2 Des 2026 (keputusan dunia baru): angkringan **tidak** berdiri di dunia produksi. Setiap anggota punya
> area angkringan pribadi (lokasi dari 8 lokasi Single-player + upgrade), bisa dikunjungi pemain lain (hanya-baca).
> Lihat `WORLD-ARCHITECTURE.md`.

- Setiap pemain punya satu angkringan (`stalls`) di area pribadinya; menu & harga di `menu_items`.
- **Alokasi pelanggan dihitung SATU kali per periode** oleh room untuk seluruh angkringan sekaligus —
  tidak per pemain — sehingga satu pelanggan tidak bisa membayar banyak pemain. Periode tersimpan bawaan
  = **1 hari game (15 menit nyata)**: dengan skala 96, periode per jam game (37,5 detik nyata) akan menulis
  ±230.000 baris/hari untuk 25 angkringan — jauh di atas kuota gratis. Tampilan "hari ini" dihitung tanpa
  ditulis; yang disimpan hanya agregat saat periode ditutup atau saat ada transaksi yang membutuhkannya.
- Langkah per periode:
  1. Jumlah pelanggan dunia = basis × `hourFactor(jam)` (dari `DemandSystem` Single-player) × event × cuaca.
  2. Bagi menjadi tipe pelanggan (7 tipe, `customers.json`) dengan anggaran & preferensi.
  3. Untuk setiap kelompok pelanggan, skor tiap angkringan:
     `skor = daya tarik menu (rating, kecocokan preferensi) × priceAppealFactor(harga) × reputasi × jarak/lokasi × ketersediaan stok × kecepatan layanan`.
  4. Pilih angkringan dengan peluang sebanding skor (bukan selalu yang tertinggi → yang kecil tetap kebagian).
  5. Kurangi stok (FEFO), tambah pendapatan, catat **agregat** di `sales_periods` (bukan baris per pelanggan).
- Harga dibatasi `priceBounds` (sama seperti Single-player) → tidak ada perang harga ekstrem. Harga terlalu
  murah mengurangi untung; terlalu mahal menurunkan peluang dipilih.
- Rating per menu: rasa (kualitas resep), kualitas bahan, kesesuaian harga, konsistensi, kecepatan, kepuasan.

## 4. Kualitas & resep sendiri (M6 — berjalan)

Aturan bersama: `src/multiplayer/shared/quality/qualityRules.ts` (server & client memakai angka yang sama).

**Mutu barang (0–100)** — melekat di setiap batch gudang, etalase, kiriman, dan porsi.

| Sumber | Mutu |
| --- | --- |
| Pasar NPC | 50 (standar) |
| Sawah / kebun / peternakan | 60 + 10 per level (level 3 = 80) |
| Penggilingan / pabrik / pengolahan | rata-rata mutu bahan masuk + 5 per level |
| Barang dari pemain lain (pasar, kontrak) | mutu barang aslinya |

- **Kesegaran**: mutu efektif turun pelan seiring umur barang, maksimal −35% di akhir umur simpan. Cold storage
  memperpanjang umur simpan, jadi turunnya lebih lambat. Barang lama (sebelum M6) tidak turun karena umur.
- **Porsi** = rata-rata mutu bahan yang dipakai (berbobot jumlah; bahan dari NPC = 50) + bonus resep sendiri.
- **Pengaruh**: pelanggan menimbang harga × mutu porsi berikutnya (faktor 0,7 pada mutu 0 → 1,3 pada mutu 100);
  popularitas harian naik lebih cepat bila porsi yang terjual bermutu.
- Label: Istimewa ≥ 85, Bagus ≥ 70, Standar ≥ 50, Kurang ≥ 30, Buruk.

**Resep sendiri** (maks. 50 per pemain)
- Resep dasar yang sudah terbuka + 1–3 bahan tambahan (bahan yang belum ada di resep dasar).
- Kecocokan dari profil rasa 6 dimensi (gurih, manis, pedas, aroma, tekstur, kaya) — kemiripan tiap bahan tambahan
  dengan rasa resep dasar, dikurangi: pasangan yang bertabrakan (mis. susu + cabai), bahan salah tempat (lauk di minuman,
  bahan minuman di makanan), dan jumlah bahan (**lebih banyak bahan ≠ lebih baik**).
- Hasil: Sangat cocok (+15 mutu), Cocok (+8), Cukup cocok (+3), Kurang cocok (−5), Tidak dapat diproses (ditolak).
- Harga dasar = harga resep dasar + 2× biaya bahan tambahan (dibulatkan Rp500); batas harga 50%–200% seperti resep biasa.
- **Uji coba** memasak 1 porsi dengan bahan sungguhan (gudang dulu, sisanya pasar NPC) dan porsinya langsung dijual.
  Saldo kurang → resep tidak tersimpan.
- **Susunan resep rahasia**: resep dasar & bahan tambahan hanya dikirim server ke pemiliknya. Pemain lain (pengunjung,
  daftar resep pemain lain, pemakai lisensi) hanya melihat nama, tingkat kecocokan, modal per porsi & harga dasar.
  Minigame racik tidak tersedia untuk resep pinjaman (urutan bahan akan membuka isinya).
- Hapus resep → keluar dari menu dan porsinya dibuang.

**Lisensi resep** (6 Des, M6 lanjutan)
- Pemilik mengatur tiap resep: **Privat** (hanya dia), **Gratis** untuk pemain lain, atau **Berlisensi** dengan bayaran
  Rp100 … 30% harga dasar resep per porsi.
- Pemain lain membuka Resep sendiri → *Resep pemain lain* → **Pakai** (maks. 5 resep pinjaman). Resep masuk menunya tanpa
  perlu resep dasar terbuka; bonus mutu resep ikut berlaku.
- Setiap memasak resep berlisensi: bahan + bayaran dicek sekaligus (saldo kurang → ditolak utuh); bayaran langsung masuk ke
  pemilik (ledger `lisensi_resep` di kedua sisi).
- Pemilik menjadikan privat / menghapus resep → semua lisensi dicabut; menu & porsi resep itu di angkringan pemakai dibuang.

**Minigame racik** (opsional) — tombol *🍳 Racik* di tiap menu: ketuk bahan sesuai urutan memasak (panaskan → bumbu →
bahan utama → nasi/mi/roti → cairan → saus & manis → dingin/segar; bahan setahap boleh bertukar). **Server yang menilai**
urutan: benar semua +5 mutu, sebagian besar benar +2, selain itu 0. Masak biasa tetap tanpa bonus.

**Resep terbuka bersifat tetap**: resep yang terbuka lewat saldo/popularitas tetap terbuka walau angka itu turun lagi
(disimpan di server, `stalls.unlocked`).

## 5. Produksi & gudang (M4 — berjalan)

Aturan di `src/multiplayer/shared/production/productionRules.ts`, katalog di `world/buildings.ts`, server di
`server/multiplayer/src/room/ProductionStore.ts`.

| Bangunan | Input → output per siklus (level 1) | Siklus | Biaya/siklus |
| --- | --- | --- | --- |
| Sawah | → 40 gabah | 24 jam game | Rp6.000 |
| Kebun sayur | → 20 cabai, 20 bawang | 12 jam | Rp3.000 |
| Peternakan ayam | → 32 telur, 12 ayam | 12 jam | Rp12.000 |
| Penggilingan padi | 20 gabah → 16 beras | 4 jam | Rp2.000 |
| Pabrik tahu | 10 kedelai → 40 tahu | 6 jam | Rp4.000 |
| Pabrik tempe | 10 kedelai → 40 tempe | 12 jam | Rp3.000 |
| Pengolahan daging | 10 daging → 20 sosis, 20 bakso | 6 jam | Rp6.000 |
| Gudang | +600 kapasitas | – | Rp2.000/hari |
| Cold storage | +300 kapasitas, barang mudah basi awet 3× | – | Rp6.000/hari |

- **Barang** = bahan Single-player (harga satuan = `basePrice ÷ packSize`) + gabah, kedelai, daging. Semua punya umur simpan.
- **Gudang pribadi** per pemain: kapasitas 200 + bangunan Gudang/Cold storage yang sudah selesai. Barang basi dibuang otomatis (tercatat "terbuang").
- **Siklus** jadi hanya jika bahan input ada, gudang muat, dan saldo cukup untuk biaya. Jika tidak → bangunan berhenti dengan alasan
  (`inputs`, `storage`, `funds`) dan jam siklus mulai ulang dari saat itu (tidak ada produksi "mundur" setelah bahan dibeli).
- **Offline**: dihitung saat pemilik masuk/beraksi atau siapa pun membuka dunia; maks. 7 hari game per perhitungan.
- **Pajak lahan** (per ukuran plot, `plotSizes.dailyTax`) + perawatan gudang dipotong per hari game; hari pertama gratis. Tak terbayar penuh →
  semua bangunan produksi dimatikan (alasan dana) sampai pemilik menyalakannya lagi. Saldo tidak pernah negatif.
- **Naik level** (maks. 3): biaya `buildCost × 0,6 × level`; input, output, dan biaya +50% per level.
- **Pasar NPC sementara**: beli dengan harga satuan, jual 60% (pasar antar pemain di M5).
- **Memasak** memakai bahan gudang dulu (FEFO), kekurangannya dibeli dari pasar NPC dalam transaksi yang sama.
- Ledger: `produksi`, `pajak_perawatan`, `beli_bahan`, `jual_bahan`, `upgrade_bangunan` — satu baris per perhitungan, bukan per barang.

## 6. Pasar NPC (M4–M5)

Selalu tersedia di panel Gudang: beli dengan harga dasar Single-player per satuan, jual 60%. Menjadi penyangga:
pemain tidak bisa memonopoli bahan karena NPC selalu menjual. Harga NPC masih **tetap** (belum dipengaruhi penawaran pemain).

## 7. Kontrak pemasok (M5 — berjalan)

- Pemesan membuat pesanan: barang, jumlah per hari, lama (1–14 hari game), harga per satuan. Seluruh nilai + ongkir
  **ditahan di depan** (escrow, ledger `kontrak_escrow`).
- Pemain lain mengambil pesanan → kontrak aktif, pengiriman pertama hari game berikutnya.
- Tiap hari game server mengambil barang dari gudang pemasok dan mengirimnya (tiba +2 jam). Pemasok dibayar harga − komisi.
- Hari gagal (stok pemasok kurang atau gudang pemesan penuh) → uang hari itu kembali ke pemesan.
- Pesanan yang tidak diambil 2 hari game batal otomatis; pemesan/pemasok bisa membatalkan kapan saja → sisa escrow kembali ke pemesan.
- Invarian: escrow = nilai hari yang belum diproses; saat kontrak selesai/batal escrow = 0.
- Maks. 4 kontrak aktif/terbuka per pemain.

## 8. Investasi & kepemilikan bersama (M6)

- Saham dalam basis poin (`bp`, 10000 = 100%); trigger menjaga total ≤ 100%.
- Bagi hasil setiap **17.00 waktu dunia** dari **laba bersih** (pendapatan − biaya bahan − operasional − sewa),
  bukan omzet. UNIQUE (`business_id`, `game_day`) mencegah pembagian ganda.
- Hak kelola: pemilik mayoritas / peran yang ditunjuk; jual bagian saham lewat penawaran; riwayat perubahan.

## 9. Batas anti-monopoli (M7)

| Batas | Nilai awal |
| --- | --- |
| Lahan per pemain | 3 petak; 20% petak dunia dicadangkan untuk pemain yang belum punya lahan |
| Penawaran aktif per pemain | 20 |
| Kontrak aktif sebagai pemasok | 10 |
| Harga | dalam `priceBounds` (± dari harga dasar) |
| Gudang | kapasitas per bangunan; bahan cepat basi tetap membusuk |
| Biaya perawatan | naik bertahap untuk pemilik banyak lahan |

## 10. Event dunia (M8)

Event mengubah parameter nyata: faktor permintaan (festival), harga NPC (kelangkaan), kecepatan produksi
(gangguan), pesanan besar (kontrak sementara dari NPC). Setiap event tercatat di `world_events` dengan
waktu mulai/selesai game, sehingga perhitungan periode yang lewat tetap memakai event yang berlaku saat itu.

## 11. Estimasi kuota tulis

Pendekatan agregat menjaga jumlah baris tertulis tetap kecil (lihat `CLOUDFLARE_DEPLOYMENT.md` §3):
satu periode penjualan per angkringan ≈ 3–6 baris; satu transaksi pasar ≈ 8 baris.


## 8. Investasi & kelompok usaha (M7) — sudah berjalan

- Kepemilikan dihitung dalam basis poin (10.000 = 100%). Bagian pemilik tidak disimpan: 100% − saham orang lain − saham
  yang sedang ditawarkan pemilik. Pemilik wajib ≥ 51%.
- Penawaran saham "menitipkan" saham penjual sampai terjual/dibatalkan. Harga per 1%: Rp1.000–Rp50.000.000. Maks. 5 penawaran per penjual.
- Uang berpindah lewat dompet + ledger (`beli_saham`, `jual_saham`, `bagi_hasil`, `dividen`, `setor_kas`, `bagi_kas`, `kas_keluar`).
- Bagi hasil hari k dibayar setelah pukul 17.00 hari k+1, saat angkringan pemilik dihitung (settle). Laba = penjualan −
  biaya masak (bahan NPC + lisensi) − sewa. Bila saldo pemilik kurang, pembayaran diperkecil sebanding (saldo tidak pernah minus).
  Maks. 7 hari dikejar per proses. Satu baris `dividends` per hari → tidak dobel.
- Kas kelompok = dompet ber-ID `grp_…` (tanpa modal awal). Pembagian kas sesuai setoran (rata bila belum ada setoran).
  Anggota terakhir tidak bisa keluar selama kelompok masih memegang/menawarkan saham.


## 9b. Persaingan & reputasi (M8) — sudah berjalan

Aturan: `src/multiplayer/shared/rivalry/rivalryRules.ts`.

- Nilai hari = 100 × (0,40 × pelayanan + 0,35 × mutu rata-rata/100 + 0,25 × skor harga). Skor harga = 1 bila harga ≤ harga dasar,
  turun lurus sampai 0 pada 2× harga dasar. Reputasi baru = lama + 20% × (nilai hari − lama). Hari tanpa pelanggan tidak mengubah reputasi.
- Pengali pelanggan = 1/(1 + 0,15 × jumlah pesaing) × clamp(1 + (reputasiku − rata-rata pesaing)/200, 0,75–1,25).
  Pesaing = angkringan pemain lain di lokasi yang sama pada saat penjualan dihitung.
- Pindah lokasi tetap menurunkan popularitas (M3), tetapi reputasi ikut dibawa.


## 10b. Event dunia (M9) — sudah berjalan

Aturan: `src/multiplayer/shared/events/worldEvents.ts` (angka di `EVENT_DEFS`, peluang di `EVENT_CONFIG`).

- Jadwal deterministik dari `hash(ID room : hari)` → tidak ada tabel `world_events`; desain awal (tabel) diganti karena
  hasilnya sama, lebih hemat kuota, dan tidak mungkin berbeda antara server & client.
- Efek dipakai server di: kedatangan pelanggan per jam (`demandFactor`), beli/jual pasar NPC (`npcBuyUnit/npcSellUnit`),
  biaya bahan NPC saat memasak (`buyFactor`), biaya operasional tiap siklus produksi (`opCostFactor`, menurut jam selesai siklus).
- Etalase & kontrak antar-pemain tidak diubah event (harga ditentukan pemain), batas harga tetap dari harga dasar.
- Event dari admin (M10): disimpan di `admin_events`, digabung dengan jadwal otomatis lewat `EventSource`; jadwal otomatis bisa dimatikan per room.


## 12. Penghancuran bangunan (M12) — sudah berjalan

- Hanya pemilik; plot tetap miliknya. Produksi & pajak pemilik dihitung sampai saat itu dulu (dalam transaksi yang sama).
- Uang kembali = `floor((biaya bangun + semua biaya naik level yang dibayar) × r)`, r = 40% (berdiri) atau 80% (masih
  dibangun); biaya bongkar Rp0; tanpa material sisa. Pajak, biaya operasional & perawatan yang sudah dibayar tidak kembali.
- Tidak bisa dieksploitasi: tiap putaran bangun → bongkar rugi ≥ 20% biaya bangun.
- Bangunan tidak memegang barang (gudang milik pemain, bahan input diambil di akhir siklus): progres siklus yang belum selesai
  hilang, barang tidak. Gudang/Cold storage ditolak bila isi gudang + kiriman di jalan melebihi kapasitas setelah dibongkar.
- Barang yang masuk saat Cold storage masih ada tetap memakai umur simpan panjangnya (umur dihitung saat masuk).


## 13. Pasar lahan (M13) — sudah berjalan

- Penawaran: **plot saja** (plot wajib kosong; tidak ada pembongkaran otomatis) atau **plot + bangunan** (bangunan sudah berdiri,
  level ikut). Bangunan tidak bisa dijual tanpa plotnya. Maks. 3 penawaran aktif per pemain, satu penawaran per plot.
- Harga 50%–300% nilai buku (harga plot + biaya bangun + naik level yang sudah dibayar). Komisi 5% dipotong dari penjual
  (uang keluar dari ekonomi). Pembeli tetap tunduk batas 3 plot. Kelompok usaha tidak membeli lahan.
- Transaksi (satu transaksi database): cek penawaran & versi → settle produksi/pajak penjual & pembeli → cek gudang penjual
  (bila Gudang/Cold storage ikut pindah) → potong saldo pembeli → saldo penjual (+harga − komisi) → pindah milik plot & bangunan
  (`WHERE owner_uid = penjual`) → hapus penawaran → `land_trades`. Ledger: `beli_lahan`, `jual_lahan`.
- Barang tidak ikut pindah (gudang milik pemain). Siklus produksi bangunan dimulai ulang untuk pemilik baru; status nyala/mati tetap.
- Selama ditawarkan, isi penawaran dikunci (bangun/bongkar/naik level ditolak `listed`).
- Catatan lama yang tetap berlaku: tagihan pajak lahan dimulai saat produksi pemilik pertama kali dihitung (biasanya langsung saat
  peta dibuka), bukan saat membeli plot.


## 14. Pegawai (M14) — fondasi berjalan, pekerjaan di M15–M17

- Spesialisasi: Asisten Angkringan (`stall`), Asisten Promosi (`promo`), Asisten Produksi (`production`); maks. 1 per spesialisasi.
- Tingkat & efek (`src/multiplayer/shared/staff/staffRules.ts`): Angkringan 60/40/20 menit game per masak, 1/2/3 menu sekaligus;
  Promosi +15/+25/+35% kedatangan (dibatasi sisa kursi); Produksi memeriksa gudang tiap 4/2/1 jam game.
- Biaya: rekrut 10× gaji harian (menutup hari rekrut), gaji per hari game. Simulasi M11: gaji Asisten Promosi selalu di bawah
  tambahan laba yang ia hasilkan.
- Gaji dihitung saat pemilik dihitung (masuk room, snapshot dunia, buka angkringan/menu Pegawai), urutan sebelum biaya produksi.
- Pajak lahan: semua hari yang lewat ditagih (perbaikan M14).


## 15. Asisten Angkringan (M15) — berjalan

- Aturan per menu: aktif, pemicu (stok ≤ 0–200), jumlah (1–100, dibatasi porsi sekali masak). Sumber bahan: gudang saja
  (bawaan) atau boleh beli kekurangan dari NPC dengan anggaran per hari game (beli bahan + lisensi resep).
- Pekerjaan per jam = menu sekaligus × ⌊60 ÷ menit masak⌋ → Pemula 1, Terampil 2, Ahli 9. Mutu & biaya sama dengan masak manual.
- Dihitung di dalam penjualan per jam (akhir jam h → siap jam h+1), deterministik & idempotent (ikut `settled_hour`).
- Batasan yang diketahui: gudang memakai keadaan saat dihitung (produksi dihitung sampai "sekarang" sebelum penjualan offline
  dikejar), dan status mogok/jeda memakai keadaan di awal perhitungan.


## 16. Asisten Promosi (M16) — berjalan

- Per jam: `tambahan = min(λ × bonus, max(0, kursi − λ))`; kedatangan = maks(kedatangan dasar, min(⌊λ + tambahan + u⌋, kursi))
  dengan angka acak `u` yang sama dengan tanpa promosi. Bonus Pemula 15% · Terampil 25% · Ahli 35%.
- Kontribusi dicatat per hari (`promo_customers`, `promo_sold`, `promo_revenue`). Simulasi M11: gaji promosi selalu di bawah omzet
  tambahan terendah bila kursi cukup; dengan kursi 6/jam dan popularitas tinggi tambahan kecil (tidak ada kursi kosong).

## 17. Asisten Produksi (M17) — berjalan

- Memeriksa tiap 4 / 2 / 1 jam game (Pemula / Terampil / Ahli), juga saat pemilik offline (dikejar saat settle, maks. 168 waktu periksa).
- Tiga aktivitas, masing-masing bersakelar dan mati sampai dinyalakan pemain:
  - **Manajemen gudang:** batas atas per barang. Kelebihan dijual ke NPC hanya bila "Jual kelebihan" diizinkan; bila tidak, dicatat
    (`over_cap`). Opsi jeda bangunan yang semua hasilnya ≥ batas (`halt = 'assist'`), jalan lagi saat salah satu hasil turun di
    bawah batas, atau saat aktivitas/pegawai dimatikan, dijeda, mogok, atau keluar. Peringatan sekali per hari bila gudang ≥ N% (bawaan 90%).
  - **Jual barang hampir basi:** batch dengan sisa umur ≤ N jam game (bawaan 12) dijual dengan harga jual NPC saat waktu periksa itu,
    dijalankan sebelum barang basi dibuang. Barang yang sudah basi tidak pernah dijual.
  - **Beli bahan input:** saat bahan satu siklus kurang, beli sampai "Beli sampai" (min. kebutuhan siklus) dengan harga NPC,
    sekali per bahan per waktu periksa. Batas: anggaran & jumlah per hari game (bawaan Rp50.000 / 200), harga ≤ N% harga normal
    (bawaan 120%, menghindari kelangkaan), ruang gudang, saldo. Pembelian sebagian yang tetap tidak cukup satu siklus tidak dilakukan.
- Stok cadangan tidak pernah dijual: bahan satu siklus bangunan yang menyala, jatah harian kontrak pemasok aktif, bahan satu kali
  masak tiap menu aktif Asisten Angkringan.
- Uang tercatat di ledger: `asisten_jual`, `asisten_beli`. Riwayat: `sell_expiring`, `sell_excess`, `buy_input`, `prod_pause`,
  `prod_resume`, `storage_warn`, `prod_fail` (sekali per barang+alasan per hari game).
- **Lockstep (M18):** waktu yang lewat dijalani per waktu periksa: produksi sampai titik itu → jual hampir basi → buang
  yang basi → beli bahan → atur gudang → jalankan lagi bangunan yang penyebab berhentinya hilang. Hasilnya sama dengan pemilik
  online terus. Waktu periksa dimulai saat pengaturan disimpan / pegawai kembali aktif (masa dijeda/mogok tidak dikejar mundur).
- **Bahan tanpa aturan = diizinkan** (sampai kebutuhan satu siklus); bahan hanya dilarang bila "Boleh beli" dimatikan tegas.
- Bahan dibeli begitu kurang untuk siklus berikutnya (tidak menunggu bangunan berhenti).

## 18. Integrasi & keseimbangan (M18)

- Sebelum aksi pegawai (rekrut, jeda, berhentikan, pengaturan), produksi & angkringan pemilik dihitung dulu sampai sekarang,
  sehingga perubahan hanya berlaku mulai saat itu.
- Client mengirim `settle` tiap jam game saat tab terlihat (dibatasi 1×/10 detik nyata di server), jadi asisten tetap terlihat
  bekerja walau pemain hanya melihat peta.
- Uji keseimbangan (pabrik tempe, Asisten Produksi Pemula, kedelai Rp1.200, tempe dijual ke NPC Rp360/buah, 7 hari game offline):
  tanpa asisten pabrik berhenti setelah 2 siklus; dengan asisten 14 siklus penuh. Catatan: satu siklus tempe (10 kedelai Rp12.000 +
  operasional Rp3.000) menghasilkan 40 tempe senilai Rp14.400 bila dijual ke NPC — **menjual hasil olahan ke NPC sedikit rugi**;
  tempe paling menguntungkan dipakai untuk menu angkringan atau dijual ke pemain lain. Angka tidak diubah (menunggu keputusan pemilik).
