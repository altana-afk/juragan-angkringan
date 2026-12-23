# Progres Pengembangan

## Stage 1 — Foundation ✅

Target: *game dapat dibuka dan lingkungan isometrik tampil dengan benar.*

| Item | Status | Catatan |
| --- | --- | --- |
| Setup project | ✅ | Vite 8, TypeScript strict (+ `noUncheckedIndexedAccess`), Vitest |
| Integrasi Phaser | ✅ | Phaser 3.90, pixel art mode, skala `RESIZE` penuh layar |
| Game canvas | ✅ | Responsif, sinkron saat rotasi ponsel, cadangan renderer Canvas 2D |
| Sistem kamera | ✅ | Seret, cubit, scroll, keyboard, tombol +/−/fokus, batas peta, zoom default per ukuran layar |
| Tilemap isometrik | ✅ | Peta 24×24 dari JSON tervalidasi; 8 jenis permukaan; trotoar bertingkat; tepi diorama |
| Main menu | ✅ | Mulai bermain, layar penuh, tentang game; latar angkringan malam |
| Lingkungan angkringan | ✅ | Gerobak, tenda terpal, anglo + ceret (api & asap), penjual, bangku, tikar lesehan, rumah, ruko, pos ronda, tiang listrik + kabel, lampu jalan, pohon, motor |
| HUD dasar | ✅ | Uang, hari & tanggal, jam & fase, popularitas (tingkatan + bar), cuaca, tombol menu |
| Ekstra | ✅ | Pencahayaan sore→malam berbasis jam, notifikasi toast, menu jeda (Esc), mode debug |

### Verifikasi

- `npm run typecheck` — bersih (strict mode).
- `npm test` — 11 file, 64 test lulus.
- `npm run build` — sukses.
- Chrome headless (desktop 1280×760 & ponsel 390×844): menu utama, mulai bermain, HUD,
  seret/cubit/scroll/keyboard, tombol kamera, menu jeda via Esc & tombol, kembali ke menu lalu
  mulai lagi (tanpa UI ganda), rotasi ponsel, dan renderer Canvas — **tanpa error di console**.

### Keputusan desain

- **Tombol Belanja, Persiapan, Mulai Berjualan, Upgrade, Statistik belum ditampilkan.** Sesuai aturan
  "tidak boleh ada tombol pajangan", setiap tombol muncul bersamaan dengan sistemnya
  (Belanja & Persiapan di Stage 2, Mulai Berjualan di Stage 3–4, Statistik di Stage 4, Upgrade di Stage 5).
- **Jam permainan belum berjalan.** Waktu hanya berjalan saat mode berjualan (Stage 3–4). Untuk
  meninjau pencahayaan malam, gunakan `?debug` lalu tekan `]`.
- **Save system** dijadwalkan di awal Stage 2, saat sudah ada progres (uang & stok) yang layak disimpan;
  `GameStore` sudah memvalidasi state sehingga siap untuk serialisasi berversi.
- Hari 1 = **Senin, 6 Juli 2026** (bisa diubah di `gameConfig.calendarStart`).
- Nama "Juragan Angkringan" masih nama sementara dan mudah diganti di `gameConfig.title`.

### Batasan yang diketahui

- Semua grafis adalah placeholder prosedural (akan dipoles di Stage 6).
- Belum ada audio (Stage 6).
- Pada renderer Canvas 2D (perangkat tanpa WebGL), cahaya lampu tampil lebih sederhana (putih).

## Stage 2 — Inventory & Resep ✅

Target: *pemain dapat membeli bahan dan mengolahnya menjadi produk jualan.*

| Item | Status | Catatan |
| --- | --- | --- |
| Sistem uang | ✅ | Semua transaksi lewat `GameActions` → `GameStore` (tervalidasi, uang tidak bisa pecahan/NaN) |
| Database bahan baku | ✅ | 21 bahan di `ingredients.json`: kemasan, harga dasar, umur simpan, ikon pixel art |
| Sistem belanja | ✅ | Harga berubah bertahap per hari (▲/▼), tombol +/−, subtotal, total, sisa uang; ditolak jika uang kurang |
| Sistem resep | ✅ | 15 resep di `recipes.json`; 5 terbuka sejak awal, sisanya terbuka lewat popularitas ≥ 20 atau kas ≥ Rp1,5 jt |
| Persiapan makanan | ✅ | Pilih produk, atur porsi (+/−, ketik, Maks), kebutuhan bahan per item, bahan kurang ditandai merah, masak per item / semua |
| Stok produk matang | ✅ | Terpisah dari bahan mentah, punya modal per porsi & batas masa simpan |
| Save system | ✅ | Autosave, Simpan sekarang, Lanjutkan, Mulai Baru (konfirmasi), Hapus simpanan (konfirmasi), versi + migrasi |

### Verifikasi

- `npm run typecheck` bersih · `npm test` 15 file / 89 test lulus · `npm run build` sukses.
- Test baru: katalog data, inventaris FEFO & kedaluwarsa, harga harian, pembelian (termasuk uang kurang),
  resep & kebutuhan gabungan, memasak atomik (bahan dikurangi tepat sekali), unlock menu, save/load/migrasi/data rusak.
- Chrome headless desktop & ponsel: belanja → masak → muat ulang halaman → Lanjutkan memulihkan uang & stok;
  memasak melebihi stok ditolak dengan daftar bahan yang kurang; tanpa error console.

### Keputusan desain

- Satuan resep abstrak per bahan (porsi nasi, butir, takar, tusuk). "Bumbu" pada tabel desain dipecah
  menjadi bahan nyata (bawang, cabai, kecap); "air" untuk minuman memakai bahan **Air matang (galon)**,
  terpisah dari **Air mineral** botol yang dijual langsung.
- Produk matang kedaluwarsa di akhir hari dimasak (air mineral botol 30 hari). Pembuangan stok basi
  dijalankan saat penutupan hari (Stage 4) — fungsinya sudah ada & teruji.
- Tombol **Mulai Berjualan** belum ditampilkan (tidak boleh ada tombol pajangan); hadir di Stage 3.

## Stage 3 — Customer Simulation ✅

Target: *pelanggan dapat datang, memesan, membayar, dan pergi.*

| Item | Status | Catatan |
| --- | --- | --- |
| AI pelanggan | ✅ | 7 tipe di `customers.json` (mahasiswa, pekerja, ojol, keluarga, tetap, penasaran, royal): budget, kesabaran, rombongan, preferensi, jam ramai, warna |
| Sistem antrean | ✅ | 10 kursi (bangku depan, bangku samping, lesehan) + 3 tempat antre; pergi jika penuh / kesabaran habis |
| Sistem permintaan | ✅ | Bobot probabilitas: jam, popularitas, tipe, kategori & tag resep, larut malam, harga vs budget |
| Sistem pembelian | ✅ | Stok habis → ganti produk sekategori / batal sebagian / pergi; budget dihormati |
| Sistem kepuasan | ✅ | Skor 0–100 per rombongan (pesanan terpenuhi, pengganti, yang habis, lama menunggu); emosi di gelembung |
| Stok saat penjualan | ✅ | Produk matang berkurang FEFO, uang & buku harian bertambah, tidak pernah negatif |
| Jam & kecepatan | ✅ | 17.00–02.00 (±6 menit nyata pada 1×), jeda/1×/2×/3×, berhenti saat panel atau menu terbuka |
| Animasi | ✅ | Jalan, duduk, gelembung pesanan/emosi, "+RpX" melayang, "Habis!", "Penuh!" |

Tambahan agar siklus tidak buntu: ringkasan setelah tutup dan **Lanjut ke Hari N+1** (stok basi dibuang,
buku harian direset). Laporan keuangan lengkap, biaya operasional, dan popularitas menyusul di Stage 4.

### Verifikasi

- `npm run typecheck` bersih · `npm test` 17 file / 101 test lulus · `npm run build` sukses.
- Test baru: data pelanggan & peta, kurva keramaian, pilihan pesanan berbobot, penjualan (ganti/batal/pergi,
  budget, stok), simulasi satu hari penuh (kursi tidak pernah melebihi kapasitas, uang = modal + penjualan,
  semua pelanggan tercatat), rata-rata kedatangan, hari berikutnya.
- Chrome headless desktop & ponsel: belanja → masak → mulai berjualan → pelanggan datang & membayar →
  ringkasan → Hari 2; tanpa error console.

## Stage 4 — Day Cycle & Popularity ✅

Target: *satu siklus permainan dapat berjalan secara utuh.*

| Item | Status | Catatan |
| --- | --- | --- |
| Sistem waktu | ✅ | Jam berjalan 17.00–02.00 (Stage 3), pencahayaan sore→malam mengikuti jam |
| Penutupan hari | ✅ | Operasional Rp10.000 ditagih, popularitas & loyalitas dihitung, fase evaluasi, lanjut hari berikutnya |
| Laporan penjualan | ✅ | Pelanggan, dilayani, kecewa, penjualan, biaya bahan, promosi, operasional, laba bersih, laba kotor, terlaris, kurang diminati, kehabisan, sisa, terbuang (dengan modal), perubahan popularitas & status, kas |
| Popularitas | ✅ | Rumus berbobot dari aktivitas pelayanan, dibatasi ±6/hari, melambat di atas; membuka menu (≥ 20) |
| Pengaruh popularitas | ✅ | Kedatangan (0,6 + pop/25), pelanggan penasaran & royal, plus loyalitas → pelanggan tetap kembali |
| Promosi satu hari | ✅ | Selebaran, WhatsApp, media sosial, spanduk, influencer; perkiraan tambahan pelanggan & peringatan stok |
| Statistik | ✅ | Grafik penjualan & laba 14 hari, total sepanjang usaha, laporan terakhir |

### Verifikasi

- `npm run typecheck` bersih · `npm test` 18 file / 112 test lulus · `npm run build` sukses.
- Test baru: rumus popularitas (naik/turun, batas, tidak ekstrem per pelanggan), loyalitas, 5 iklan, efek & pembatalan,
  laporan keuangan konsisten (contoh angka dari dokumen desain), alur tutup hari membuka menu baru, migrasi save v3 → v4.
- Chrome headless desktop & ponsel: pasang iklan → berjualan → laporan → hari 2 → statistik; tanpa error console.

### Catatan

- Kas boleh negatif (ditampilkan merah). Penanganan bangkrut dirancang di Stage 5 bersama balancing ekonomi.

## Stage 5 — Economy & Progression ✅

1. **Harga jual** (`PricingSystem`): pemain mengatur harga tiap menu di panel Persiapan (±Rp500, batas 50–200% harga wajar).
   Harga dipakai di transaksi & anggaran pelanggan. Kemahalan menurunkan minat (elastisitas, pelanggan urung memesan)
   dan kepuasan (penalti per item) → popularitas turun. Murah: kadang pelanggan menambah porsi, margin menipis.
2. **Upgrade** (`upgrades.json` 17 item, `UpgradeSystem`): kategori Gerobak (standar/modern/premium), Peralatan
   (kompor tambahan, wajan besar, lemari pendingin, rak penyimpanan, peralatan minuman, lampu dekorasi),
   Kapasitas (bangku tambahan, tikar kedua, gudang besar, area makan luas), Lingkungan (meja & kursi bagus, dekorasi,
   papan nama, penerangan). Tiap upgrade punya harga, syarat (upgrade lain / popularitas / hari), deskripsi dan efek nyata:
   kedatangan, pelanggan baru, kepuasan, kesabaran, kecepatan layanan, porsi per masak (dasar 40), kapasitas gudang
   (dasar 500 satuan), umur simpan produk/bahan, kursi baru, minat minuman.
3. **Visual upgrade**: objek & kursi di peta bisa ber-`requires`; dunia dibangun ulang setelah membeli
   (kamera tetap, panel dibuka lagi). Varian gerobak standar/modern/premium, tenda berlampu warna-warni, bangku premium
   berbantal, papan nama "NASI KUCING", lampu taman, pot tanaman, tikar & bangku tambahan (kursi 10 → 20).
4. **Level usaha** = tingkat gerobak; resep baru ber-unlock `level`: nasi kucing & wedang jahe (L2), kopi joss & susu jahe
   (L3), sego bakar spesial (L4). Bahan baru: jahe, susu kental manis, arang.
5. **Cuaca** (`WeatherSystem`): deterministik per hari (cerah 45%, berawan 25%, hujan 20% dan cenderung beruntun,
   panas 10%). Hujan: pelanggan −25%, menu hangat ×1,7, es ×0,45; panas: es ×1,75, hangat ×0,7. Visual: rintik hujan,
   suasana gelap kebiruan & lampu lebih terasa; tooltip HUD menjelaskan pengaruhnya.
6. **Bangkrut**: kas minus saat tutup 3 hari berturut-turut → layar bangkrut (mulai usaha baru / ke menu).
   Laporan harian memberi peringatan hitungan utang. Investasi upgrade dicatat terpisah di laporan.
7. Save **v5** (migrasi v4→v5: upgrade, harga, debtDays, bankrupt).

### Verifikasi
- `tsc` bersih, **128 test** lulus (18 file) termasuk `progression.test.ts`: upgrade & syarat, efek nyata,
  gudang penuh, lemari pendingin, menu level, harga & elastisitas, cuaca, bangkrut, migrasi v5.
- **Simulasi bot 30 hari** (`tests/helpers/bot.ts`): pemain wajar tidak bangkrut, kas+investasi ±Rp1–5 jt,
  popularitas ±50, membeli ±14 upgrade; harga 1,8× atau belanja 2,5× berlebihan berujung rugi/bangkrut (tidak dalam seminggu).
- Uji browser (Chrome headless) desktop 1280×800 & mobile 390×844: beli semua upgrade gerobak/kapasitas/lingkungan,
  dunia berubah, malam + hujan, atur harga, layar bangkrut → mulai baru; tanpa error konsol.

## Stage 6 — Visual Polish ✅

1. **Audio prosedural** (`src/audio`, Web Audio, tanpa file aset): efek suara (klik, koin, kasir, memasak,
   upgrade, error, pelanggan kecewa, buka/tutup, iklan, menu baru, bangkrut), musik latar bernuansa gamelan
   (tangga nada slendro, bonang/gong/bas), suasana jangkrik malam & hujan. Aktif setelah sentuhan/klik pertama
   (aturan autoplay browser). `SoundDirector` memetakan perubahan state → suara.
2. **Pengaturan suara**: volume musik, efek, suasana + bisukan; dari menu utama ("Suara") dan menu jeda.
   Disimpan terpisah dari save permainan.
3. **Umpan balik visual**: koin memantul saat pelanggan bayar, angka perubahan kas melayang di HUD,
   gelembung pesanan "pop", pelanggan muncul perlahan & badan naik-turun saat melangkah,
   percikan cahaya di gerobak setelah upgrade, kartu judul "Hari N · tanggal · cuaca" di awal hari.
4. **Tutorial singkat** (5 langkah, `TutorialSystem` + `TutorialCoach`): belanja → masak → buka → layani →
   kembangkan. Maju otomatis sesuai tindakan pemain, tombol yang dituju berdenyut, bisa dilewati.
   Save v6 (save lama dianggap sudah lewat tutorial).
5. Papan nama kini menghadap pemain sehingga tulisan "NASI KUCING" terbaca lurus.
6. Menghormati `prefers-reduced-motion`.

### Verifikasi
- `tsc` bersih · **133 test** (19 file) lulus · build sukses.
- Test baru: pengaturan audio rusak, pola musik, pemetaan suara, alur tutorial, migrasi v5→v6.
- Chrome headless desktop & ponsel: panel suara, tutorial maju 1→3 lalu hilang, koin & angka kas,
  kartu Hari 2, alur upgrade; tanpa error console.

## Stage 7 — Testing & Optimization ✅

**Perbaikan bug**
- Pelanggan yang duduk di bangku terpotong/tertutup papan dudukan (urutan gambar salah pada bangku panjang).
  Kini pelanggan di bangku digambar tepat di atas bangkunya dan diangkat setinggi dudukan; gelembung ikut naik.
- Setelah membeli upgrade lalu kembali ke menu dan "Lanjutkan", panel Upgrade terbuka sendiri & kartu hari
  tidak muncul (Phaser menyimpan data restart lama). Data start kini dikosongkan.

**Optimasi**
- Depth & tekstur pelanggan/gelembung hanya diubah jika berubah (setDepth selalu memicu pengurutan ulang
  seluruh display list setiap frame).
- **Kualitas grafis** di Pengaturan: Otomatis / Tinggi / Hemat baterai. Mode hemat: 30 FPS,
  peta cahaya digambar ulang ±15×/detik saat kamera diam, hujan lebih sedikit partikel. Otomatis memilih hemat
  untuk perangkat sentuh dengan ≤4 inti CPU atau ≤3 GB RAM. Bisa diubah tanpa memuat ulang.
- Phaser dipisah ke chunk sendiri (`phaser-*.js` ±318 kB gzip) dari kode game (±68 kB gzip), sehingga
  pembaruan game tidak mengunduh ulang Phaser.

**Pengujian**
- `tests/stability.test.ts`: bot 60 hari (state selalu valid, stok tidak negatif, uang bulat, simpan-muat identik,
  ukuran save < 200 kB), determinisme, pemilihan kualitas grafis.
- `tests/e2e/smoke.py` (`npm run test:e2e`): alur penuh desktop & ponsel + cek error console, kebocoran listener,
  panel yang terbuka sendiri.
- Profil (Chrome headless, GPU perangkat lunak): JS per frame median ±0,8 ms (p95 ±3,5 ms); listener event tetap
  27 setelah 4× bangun ulang dunia & 3× bolak-balik menu; heap ±17–23 MB.

### Verifikasi
- `tsc` bersih · **136 test** (20 file) lulus · build sukses · e2e desktop & ponsel **LULUS** ·
  mode hemat + renderer Canvas tanpa error.

## Pembaruan 0.7.1 — Etalase, Gudang & Pesanan Rombongan

- **Papan "Siap Dijual"** (UI terpisah di kiri layar) saat persiapan & berjualan: makanan & minuman siap jual
  dengan jumlahnya. Menu yang habis **tetap tampil** sebagai "Nasi goreng × 0 · Habis" (dicoret), stok menipis
  (≤3) ditandai kuning. Bisa diciutkan; di layar lebar tetap terlihat di samping panel Persiapan/Belanja.
- **Panel Gudang**: kapasitas terisi (bar), nilai modal, tiap bahan dengan jumlah & satuan, umur simpan per batch
  ("10 basi besok · 6 awet"), menu yang memakainya (atau "tidak dipakai — aman dibuang"). Bahan bisa
  **dikurangi** (pilih jumlah) atau **dibuang semua** (dengan konfirmasi); yang paling cepat basi dibuang dulu,
  tanpa pengembalian uang. Dibuka dari papan Siap Dijual atau tombol Gudang di panel Belanja.
- **Pesanan rombongan**: setiap anggota rombongan kini memesan minimal 1 menu (bisa lebih), jadi rombongan
  2 orang memesan ≥2 menu, dst. Anggaran pelanggan di data kini **per orang** dan dikalikan jumlah orang.
- Test baru: papan stok (yang habis tetap tampil), buang bahan, pesanan ≥ jumlah orang (juga saat harga mahal).
  Total **140 test** lulus.

## Pembaruan 0.8.0 — Lokasi, Hari Kerja/Akhir Pekan, Event, Pencapaian & Bank

- **Lokasi baru "Dekat Kampus"** (`data/maps/kampus.json`, `data/locations.json`), dipilih saat mulai permainan baru.
  Gedung kampus memanjang (art baru: 3 lantai, lobi berpilar, papan "KAMPUS"), ruko fotokopi, taman kampus dengan
  bangku & lampu. Keunikan: mahasiswa ×3, ramai lewat jam 22.00 (×1,45), anggaran pelanggan −10%, hari kuliah ramai,
  akhir pekan sepi, sewa Rp15.000/hari. Jalan Kampung: akhir pekan paling ramai, sewa Rp10.000.
- **Hari kerja vs akhir pekan**: pengali kedatangan per hari dalam seminggu per lokasi (`LocationSystem`). HUD hari &
  kartu awal hari menunjukkan "akhir pekan · pengunjung ramai/sepi".
- **Event acak harian** (`data/events.json`, `EventSystem`): ±50% hari, deterministik per hari & lokasi. 12 event:
  nobar bola, hajatan & pesanan himpunan (pesanan **borongan** yang dikirim saat buka jika stok cukup, dibayar lebih
  mahal; batal & popularitas −1,5 jika kurang), acara kampus, harga cabai/gula naik, telur murah, pemadaman,
  penertiban parkir, kopdar ojol, food vlogger (ulasan +4/−3 popularitas), tanggal gajian (hanya tgl 25–2).
  Ditampilkan sebagai chip di bawah jam (ketuk untuk rincian), di kartu hari, papan Siap Dijual, Belanja (tag harga), dan laporan.
- **Pencapaian** (16, `AchievementSystem`): dari porsi pertama sampai Rp10 juta omzet, popularitas 90, 7 hari untung,
  hari tanpa pelanggan kecewa, gerobak premium, borongan, deposito jatuh tempo, lunas utang, bertahan 30 hari,
  khusus lokasi kampus. Tiap pencapaian memberi hadiah uang kecil; panel dengan progres (menu jeda & Statistik).
- **BANK** (`BankSystem`, tombol Bank atau ketuk HUD kas):
  - Deposito tempo 1/2/4 minggu, bunga **0,5% per hari** dari pokok masuk ke saldo tiap tutup hari, **bisa ditarik
    kapan saja** (pokok + bunga). Jika ditahan sampai jatuh tempo, otomatis cair ke kas + bonus (1%/3%/8%).
  - Pinjaman satu aktif, plafon naik dengan level usaha & popularitas, bunga 1%/hari dari sisa pokok, bisa dicicil;
    saat jatuh tempo sisa utang dipotong otomatis. Bunga pinjaman > bunga deposito (tidak bisa "cetak uang").
  - Kas minus saat tutup ditutup otomatis dari deposito. Bunga & pencairan tampil di laporan harian.
- Save v7 (migrasi dari v6). Ponsel: bilah aksi selebar layar dengan label pendek, kontrol kamera di atasnya.
- **153 test** (22 file) lulus, e2e desktop & ponsel LULUS (termasuk deposito & tarik).

## Pembaruan 0.9.0 — Pindah Lokasi, 4 Peta & Kulkas

- **Pindah lokasi saat persiapan** (bukan lagi dipilih di awal): ketuk chip 📍 di bawah jam atau "Pindah lokasi" di
  menu jeda. Panel membandingkan keempat lokasi (sifat, sewa, **perkiraan ramai hari ini & event di sana**).
  Aturan: hanya saat persiapan, maksimal sekali sehari, bayar biaya pindah lokasi tujuan, loyalitas ×0,6 (sebagian
  pelanggan tetap tidak ikut), event & pesanan borongan mengikuti lokasi baru. Stok, upgrade, tabungan ikut pindah.
  Biaya pindah dicatat di laporan harian. Permainan baru selalu mulai di Jalan Kampung.
- **Peta baru "Pinggir Pasar"** (`maps/pasar.json`): deretan lapak pasar beratap terpal (art baru, 4 warna).
  Bahan baku −10%, sangat ramai 17.00–21.00, tapi sepi setelah 21.30 dan banyak pesaing; keluarga & pedagang,
  kantong pas-pasan, sewa Rp14.000. Tantangan: kursi & stok untuk lonjakan sore, jangan sisakan stok malam.
- **Peta baru "Depan Stasiun"** (`maps/stasiun.json`): gedung stasiun kolonial dengan menara jam & peron, rel kereta,
  deretan ojol. Dua gelombang (pulang kerja 17.00–19.30 & kereta terakhir 23.00–01.00), sepi di tengah,
  pekerja & ojol dominan, anggaran +15%, **pelanggan kurang sabar (−3 menit)**, sewa termahal Rp20.000.
  Tantangan: layanan cepat (kompor tambahan) dan kursi cukup saat gelombang.
- Sifat lokasi kini lengkap: jam ramai/sepi per lokasi, kesabaran, harga bahan, biaya pindah (`locations.json`).
- **Upgrade Kulkas** (Peralatan, Rp275.000): minuman matang +2 hari, es batu & bahan dingin (air, susu) +3 hari,
  bahan mentah lain +1 hari sebelum basi. Bahan dingin ditandai `chilled` di `ingredients.json`.
- Save v8 (migrasi dari v7). **161 test** (23 file) lulus; bot 20 hari di keempat lokasi tidak bangkrut;
  e2e desktop & ponsel LULUS (termasuk pindah lokasi).

## Pembaruan 0.10.0 — Pasar Malam, Menu & Upgrade Baru

- **10 menu baru** (total 30): pisang goreng, kacang rebus, es jeruk, jagung bakar, kopi susu, bihun goreng,
  roti bakar cokelat, teh tarik, es kopi susu, pisang bakar keju-cokelat. 7 bahan baru (pisang, jagung, kacang,
  roti, bihun, jeruk, cokelat). Terbuka bertahap lewat popularitas, kas, dan level usaha.
- **Gudang**: rak dinding (+200), gudang sewaan (+1.000), gudang berpendingin (+1.500 & bahan lebih awet) —
  kapasitas maksimal 4.100 satuan.
- **Tempat duduk**: kursi plastik lipat (+2), tikar lesehan ketiga (+4), meja payung taman (+4) — total 30 kursi.
  Objek & kursi baru (art kursi plastik dan meja payung) ada di kelima peta.
- **Kenyamanan pelanggan** (Lingkungan): kipas angin (kepuasan +4 saat panas), terpal anti hujan (pengunjung saat
  hujan 75% → 90%, kepuasan +4 saat hujan), Wi-Fi gratis (+3 menit sabar), radio musik (+2 kepuasan), obat nyamuk,
  bangku antre teduh (+4 menit sabar), toilet & cuci tangan (+2 kepuasan, +2 menit).
- **Lokasi baru "Pasar Malam"**: bianglala bercahaya, komidi putar, lapak & untaian lampu warna-warni.
  Keunggulan: ramai 20.30–02.00 (pengali larut malam), akhir pekan +45–60%, banyak pengunjung baru, anggaran +5%.
  Tantangan: sore sepi, hari kerja −10–15%, sedikit pelanggan tetap, bising (−1 menit sabar), bahan +8%,
  sewa Rp22.000, retribusi acara. Bot 28 hari: bertahan tapi lebih berat dari Jalan Kampung kalau mulai tanpa upgrade.
- **Event baru**: konser dangdut, pesta kembang api, pesanan panitia pasar malam (borongan makanan),
  rombongan bus wisata (borongan **minuman**, juga di stasiun), retribusi kebersihan (biaya Rp20.000),
  bianglala rusak, pesanan pedagang pasar (Pinggir Pasar). Pesanan borongan kini bisa makanan atau minuman.
- **167 test** (24 file) lulus.

## Rilis web & PWA (HP + desktop)

- **PWA**: manifest + ikon (termasuk *maskable* Android & `apple-touch-icon` iOS), service worker hasil build
  (`pwa/sw.js` + plugin di `vite.config.ts`) → game bisa **di-install** ke layar utama dan **dimainkan offline**
  sejak kunjungan pertama.
- Tombol **"Pasang game"** di menu utama: memicu dialog install Chrome/Edge/Android; di iPhone/iPad menampilkan
  panduan *Bagikan → Tambah ke Layar Utama*. Disembunyikan saat sudah terpasang atau saat game di dalam iframe.
- **Update aman**: versi baru dipasang otomatis saat game dibuka & pemain masih di menu utama; kalau sedang
  berjualan cukup notifikasi (tanpa reload). Aset ber-hash (Phaser) dipakai ulang → update hemat kuota.
- Saat berjalan sebagai aplikasi terpasang, game meminta *persistent storage* agar save tidak dihapus browser.
- **Hosting**: workflow GitHub Pages (`ci/deploy-pages.yml` → `.github/workflows/`), `npm run pack:itch` (ZIP itch.io
  tanpa dependensi baru), `public/_headers` untuk Netlify/Cloudflare. Panduan: `docs/DEPLOY.md`.
- Verifikasi (Chrome): 0 error installability, offline reload & mulai bermain offline OK, hosting di subfolder
  (`/juragan-angkringan/`) OK, emulasi iPhone 13 & Pixel 7 landscape tanpa error, iframe tidak mendaftarkan SW,
  alur update di menu & saat bermain sesuai.

## Pembaruan 0.11.0 — Panduan & Info, urutan menu

- **Tombol "Panduan & Info"** di menu utama, di menu jeda (☰ / Esc), dan pintasan **H** saat bermain.
  Isinya 10 tab yang dibaca langsung dari data game (selalu sesuai aturan terbaru):
  cara main & angka penting (popularitas, loyalitas, kepuasan, stok, bangkrut), **semua event** (lokasi, tanggal,
  efek, pesanan borongan), **cuaca** (peluang, efek pengunjung & menu hangat/dingin, upgrade penangkal),
  **lokasi** (sewa, biaya pindah, jam ramai, ramai per hari), **tipe pelanggan**, **menu** (bahan, syarat buka,
  harga wajar), **upgrade** (syarat & efek), **bank & promosi**, **pencapaian**, dan **kontrol**.
  Saat dibuka di dalam permainan, panel menandai event & cuaca hari ini, lokasimu, menu yang sudah terbuka,
  upgrade yang terpasang, dan pencapaian yang sudah didapat.
- **Urutan menu di Persiapan**: menu yang sudah terbuka di atas, yang masih terkunci di bawah; di tiap kelompok
  makanan (makanan → gorengan → sate & bakaran) dulu, baru minuman. Ada judul kelompok "Makanan", "Minuman",
  dan "Masih terkunci".
- 171 test (25 file) lulus, e2e desktop & ponsel LULUS.

## Pembaruan 0.11.1 — Catatan Pembaruan

- Panel **"Apa yang baru"** muncul sendiri **sekali** di halaman awal setiap kali versi game berubah
  (versi terakhir yang dilihat disimpan di `localStorage`, terpisah dari save). Versi yang lebih baru dari
  kunjungan terakhir diberi tanda "Baru".
- Ikon **📜 di pojok kanan atas** halaman awal membuka panel itu lagi kapan saja; titik merah menandai ada
  pembaruan yang belum dilihat.
- Isinya riwayat lengkap 0.1.0 → sekarang (`src/data/changelog.ts`). **Saat menaikkan versi, tambahkan entri baru
  di paling atas** — test memastikan entri teratas sama dengan `GAME_CONFIG.version`.
- 172 test lulus; e2e desktop & ponsel LULUS (muncul sekali, tidak muncul lagi setelah kembali ke menu/reload,
  bisa dibuka lewat ikon).

## Pembaruan 0.12.0 — Kabar Kampung & Buku Dapur Kardi

Implementasi `claude/rencana-0.12.0.md` dengan isi cerita dari `claude/alur-cerita.md`.

- **Data** (`src/data/news.json`, `storyChapters.json`, `namedCustomers.json`, dimuat & divalidasi oleh `data/story.ts`):
  18 kabar (5 penting: tanah diukur, tawaran Pak Hendra, penggusuran 14 hari, halaman Sambal Sri, keputusan),
  4 pelanggan bernama (Pak Gito, Bu Surti, Mas Bayu, Pak Hendra) dengan menu favorit dan obrolan per tahap,
  7 bab Buku Dapur Kardi, 4 pilihan, 5 akhir. Hari di data = *hari cerita* (save lama mulai dari hari saat diperbarui).
- **`systems/StorySystem.ts`**: status kabar `belum_dibaca | dibaca | diringkas`; kabar penting menahan kabar yang
  bergantung padanya; **pengaman 5 hari** (kabar tak dibaca → ringkasan "didengar dari warga", dianggap sudah
  didengar, cerita tak pernah terkunci); jadwal kunjungan deterministik (pembicara kabar pasti mampir, satu kabar per
  pembicara per hari); **tahap hubungan 0–3** (puas +1, menu favorit +1, mengobrol +1/hari, pergi −1; tahap tidak turun);
  syarat bab (bab 4 punya pengaman Pinggir Pasar 7 hari); babak 1–4; keputusan & efeknya; akhir 3 hari setelah memilih.
- **Save v9** (`StoryState` di `GameState`, migrasi v8→v9).
- **Simulasi**: `SalesSimulation` menerima `namedVisits`; pelanggan bernama datang sendirian, sedikit lebih sabar,
  mencari menu favorit (`planNamedCustomer`). Sprite & palet khusus per tokoh.
- **UI**: gelembung "..." di atas pelanggan bernama (berkedip jika ada kabar, bisa diketuk, nama di bawah kaki);
  `ui/DialoguePanel.ts` panel bawah gaya RPG (potret kiri, nama cyan, teks putih; Enter/Spasi/ketuk lanjut) —
  **jam ditahan selama dialog** (`UIManager.holdTime`) sehingga kesabaran pelanggan berhenti;
  tombol HUD **Kabar Kampung** dengan lencana (kabar belum dibaca + bab baru + keputusan), juga di menu jeda & tombol N;
  `ui/StoryPanel.ts` (tab Kabar, Buku Dapur, Warga, Keputusan); pengingat kabar penting / keputusan di laporan harian;
  petunjuk sekali "ketuk gelembung" di `TutorialCoach`; layar akhir cerita + Bab 7, lalu mode bebas.
- Resep cerita **Sego Sambal Sri** (unlock jenis baru `story`, dari Bab 6). Ekonomi lain tidak berubah kecuali lewat pilihan akhir.
- Perbaikan sentuh: klik sintetis setelah mengetuk gelembung tidak lagi langsung menutup dialog.
- Verifikasi: 184 test (26 file) lulus termasuk `tests/story.test.ts` (status kabar, pengaman 5 hari, jadwal kunjungan,
  hubungan, alur penuh pemain rajin → akhir lengkap, pemain cuek tetap sampai keputusan, efek pilihan, migrasi, simulasi);
  e2e desktop & ponsel LULUS; uji browser gelembung → dialog → log → keputusan → akhir di desktop & ponsel mendatar.

## Pembaruan 0.13.x — Pesanan Online

- 0.13.0: pesanan online (kurir sendiri / kemitraan ojol), rating kemitraan, event online, 4 upgrade; bar bawah ringkas + lembar Usaha; info kursi di HUD.
- 0.13.1: filter Semua/Makanan/Minuman di menu dapur; kecepatan otomatis 1× saat pesanan online masuk.
- 0.13.2: pengantar bermotor terlihat di jalan samping gerobak (`world/RiderLayer.ts`).
- 0.13.3: sakelar buka/tutup pesanan online, harga menu online terpisah (dengan filter), rating berbintang; kurir sendiri tanpa batas antar.

## Pembaruan 0.14.0 — Cabang Angkringan

| Item | Status | Catatan |
| --- | --- | --- |
| Data | ✅ | `branches.json` (3 slot: Rp1,5/3/5 jt, level usaha 2/3/4, popularitas 40/55/70), `branchUpgrades.json` (5), `branchStaff.json` (harian/mingguan/bulanan) |
| State & save | ✅ | `GameState.branches`, save v12 (save lama tanpa cabang tetap bisa dimuat) |
| Sistem | ✅ | `BranchSystem` (buka, tutup, pindah, upgrade, penjualan latar belakang saat tutup hari), `BranchStatusSystem`, `BranchStaffSystem` (gaji, ikatan, telat, keluar), `BranchSupplySystem` (kirim stok FEFO, ongkir gratis bila kurir sendiri/motor cabang) |
| Aturan lokasi | ✅ | Satu lokasi untuk satu angkringan buka (termasuk toko utama); cabang ikut event harian lokasinya |
| UI | ✅ | Cabang di lembar Usaha (titik merah), `ui/BranchPanel.ts` (slot, detail, pilih lokasi, kirim stok, upgrade), bagian Cabang di laporan + rincian (kartu di < 480 px), Panduan, petunjuk sekali |
| Tes | ✅ | `tests/branches.test.ts`, `tests/branchLocation.test.ts` — 227 test lulus |

## Status akhir

Ketujuh stage dari dokumen desain selesai. Ide lanjutan: lebih banyak peta/lokasi, event acak harian
(razia, pesanan rombongan), pencapaian, dan aset sprite buatan tangan menggantikan grafis prosedural.

## Alat: Editor Peta ✅

Editor visual untuk membuat & mengubah peta, simpan langsung ke project. Panduan: `docs/MAP-EDITOR.md`.

- `npm run editor` → `http://localhost:5180/tools/map-editor/` (server khusus, hanya localhost; tidak ikut build game).
- Gambar ubin & objek memakai generator art game yang sama; urutan kedalaman sama dengan `WorldBuilder`.
- Alat: Pilih (seret, pilih area, panah, gandakan), Tanah (kuas 1–5, kotak, ember, ambil warna), Objek (28 jenis, varian, "muncul setelah upgrade"), Titik (kursi + jalur, jalur datang, antrean, pintu masuk, kamera).
- Tab Peta (nama, id, ubah ukuran dengan geser isi, daftar objek), Lokasi (daftarkan ke `locations.json`: sewa, pengali hari, tipe pelanggan, jam khusus, keunggulan), Cek (error dari `parseMapData` + peringatan, misalnya jumlah kursi upgrade).
- Simpan: validasi ulang di server, cadangan otomatis ke `tools/map-editor/backups/`, hanya entri lokasi yang berubah yang ditulis ulang, editor tidak termuat ulang sendiri setelah menyimpan. Ada Unduh JSON, urungkan/ulangi, draf cadangan di browser.
- `src/world/maps.ts` kini memakai `import.meta.glob`: peta baru di `src/data/maps/` langsung terdaftar.
- Verifikasi: 23 test baru (`tests/mapEditor.test.ts`), semua peta bawaan tetap sama setelah dibuka & disimpan ulang; uji browser semua alat + simpan + peta baru dimuat di game tanpa error.

## Alat: Studio Objek (objek buatan sendiri) ✅

Bagian dari editor peta (alat Objek → **+ Objek baru**). Panduan & cara mengaktifkan AI: `docs/MAP-EDITOR.md`.

- Editor piksel: pensil, hapus, ember, pipet, garis, kotak, geser, cermin X, kuas 1–3 px, palet game, undo/redo, impor PNG (lembar frame dipecah otomatis), unduh PNG.
- Buat dari deskripsi dengan mesin yang bisa dipilih: prosedural bawaan (offline, 16 jenis bentuk + warna/ukuran/efek dari kata kunci), OpenAI, Google Gemini, atau tool pixel asset sendiri (HTTP generik). Kunci API di `.env.local`, hanya dibaca server editor. Hasil AI otomatis dibuang latarnya, diperkecil, dan disesuaikan ke palet game; semua hasil bisa diedit.
- Animasi beberapa frame (ms per frame), alas & titik pijak, urutan gambar, menghalangi jalan, bisa jadi tempat duduk (tinggi dudukan), lampu malam (warna, jangkauan, terang, kedip, pendar).
- Game: `objectTypes.ts` kini punya registri objek kustom (`objectType(id)`, id `c_...`), PNG dimuat di LoadingScene (`src/graphics/customArt.ts`), animasi & lampu ikut WorldBuilder, pelanggan duduk di objek kustom bertanda tempat duduk (CustomerLayer).
- Verifikasi: 287 test lulus (27 baru di `tests/customObjects.test.ts`), uji klik studio di browser (termasuk mesin AI tiruan), objek kustom tampil di game tanpa error.

## Pembaruan 0.17.0: Bahasa Inggris ✅

Pilihan bahasa **Bahasa Indonesia / English** di Pengaturan (menu utama & menu jeda). Cara kerja dan cara
menambah teks baru: `docs/I18N.md`.

| Item | Status | Catatan |
| --- | --- | --- |
| Sistem bahasa | ✅ | `src/i18n/i18n.ts`: `tr('teks Indonesia', { param })`, `trc('konteks', 'teks')` untuk kata bermakna ganda, bentuk tunggal/jamak Inggris, `?lang=en/id` di alamat |
| Teks UI & sistem | ✅ | 1.381 teks di `src/i18n/en/strings.ts` (semua panel, notifikasi, tutorial, panduan 10 tab, cerita, laporan, cabang, pesanan online, akun & leaderboard) |
| Data JSON | ✅ | Tumpangan teks di `src/i18n/en/data/*.json` (16 file: menu, bahan, upgrade, event, lokasi, pelanggan, cerita, kabar, dll.). Angka & aturan tetap satu sumber di `src/data/` |
| Catatan pembaruan | ✅ | `src/i18n/en/changelog.ts`, semua versi 0.1.0–0.17.0 |
| Format | ✅ | Inggris: Rp1,500 · Rp1.25M · Rp75K · 17:00 · "Mon, Jul 6" · "Monday, July 6, 2026" |
| Pilihan bahasa | ✅ | Judul dua bahasa "Bahasa · Language" paling atas di Pengaturan; konfirmasi ditulis dalam bahasa tujuan; progres disimpan lalu game dimuat ulang |
| Bahasa awal | ✅ | Pilihan tersimpan → dipakai. Belum memilih: pemain lama (sudah ada save) tetap Indonesia, pemain baru mengikuti bahasa browser |
| Nama cabang di save | ✅ | Disamakan dengan bahasa aktif saat save dimuat (`syncBranchNames`) |

### Verifikasi

- `npm run typecheck` bersih, `npm test` 322 test lulus (29 baru di `tests/i18n.test.ts`: setiap `tr()` punya
  terjemahan, tidak ada terjemahan yatim, placeholder cocok, data JSON lengkap, changelog lengkap, format & data
  dalam mode Inggris).
- `tests/e2e/smoke.py` (bahasa Indonesia, kini memakai `?lang=id`) lulus di desktop & ponsel.
- `tests/e2e/english.py` baru: ganti ke English lewat Pengaturan → 66 layar diperiksa di desktop 1280×800 &
  ponsel 360×780 (panduan semua tab, belanja, dapur, gudang, usaha, cabang, bank, lokasi, cerita, obrolan warga,
  berjualan, pesanan online, laporan, statistik, pencapaian) → tidak ada teks Indonesia tersisa, tidak ada kunci
  tanpa terjemahan, tidak ada error console → ganti balik ke Bahasa Indonesia, progres & hari tetap sama.

### Catatan

- Papan nama di dalam peta (WARUNG, ANGKRINGAN, STASIUN, dst.) sengaja tetap bahasa Indonesia: bagian dari
  suasana kampung. Panel debug (`?debug`) dan editor peta juga tetap bahasa Indonesia.
- Nama diri dipertahankan: Pak Gito, Bu Surti, Mbah Kardi, Gang Melati, nasi kucing, angkringan, Juragan, Rp.

## Pembaruan 0.18.0: Tantangan Kampung ✅

Implementasi `claude/rencana-0.18.0.md`: kucing bandit, ODGJ, dan ormas, plus dua kenalan (nakes & polisi) yang menolong saat hatinya penuh.

| Item | Status | Catatan |
| --- | --- | --- |
| Data | ✅ | `src/data/challengeEvents.json` (peluang per ketenaran, batas frekuensi, persen ormas), `src/data/allies.json` (Mbak Ratna & Pak Bram, obrolan hati 0–5), upgrade `kucing_peliharaan` (Rp90.000, efek `petCat`) |
| Lokasi baru | ✅ | `dekat-rsj` (Seberang RSJ) & `dekat-mabes` (Depan Mabes); peta dari tata letak Dekat Kampus dengan gedung varian `rsj`/`mabes` |
| Sistem | ✅ | `systems/ChallengeEventSystem.ts` (rencana harian ber-seed, kucing FEFO, ODGJ/ormas, hati kenalan, laporan), `systems/MinigameSystem.ts` (aturan 3 minigame) |
| Ketenaran | ✅ | Rendah < 35, sedang < 65, tinggi sisanya. Tanpa tantangan sampai hari 3 dan selama tutorial |
| Frekuensi | ✅ | Ormas maks. 1× per 3 hari (butuh hasil dagang kemarin), ODGJ maks. 1× per hari |
| ODGJ | ✅ | Kedatangan pelanggan ×0,5 selama ada, 50% yang mengantre kabur saat datang. Pergi sendiri jam 22.00. Tidak ada opsi kekerasan |
| Ormas | ✅ | 10–15% hasil kemarin (min. Rp2.000). Kalah gertak: 20%. Dibiarkan 30 menit atau sampai tutup: menagih sendiri. Masuk `ledger.securityCost` & laba bersih |
| Minigame | ✅ | `ui/ChallengePanel.ts`: Tawarkan yang hangat, Panggil warga, Adu gertak; tombol Lewati & Nanti saja; jam ditahan; pintasan 1–5 / Spasi |
| Kenalan | ✅ | Hati +1 per obrolan (sekali sehari). Hati < 5: hanya mampir di lokasi asal. Hati 5: mampir di mana saja (45%) dan menangani ODGJ/ormas jika sedang di angkringan |
| Visual | ✅ | `world/ChallengeLayer.ts`: kucing liar & Si Belang, tamu dengan balon "!!!", warga mengantar, ambulans & mobil patroli (alur seperti ojol). Kamera bergeser agar tamu terlihat di atas panel |
| Laporan, Panduan | ✅ | Bagian "Tantangan kampung" & baris uang keamanan di laporan hari; tab Panduan ⚠️ Tantangan |
| Save | ✅ | v13, migrasi 12 → 13 menambah `challenges` kosong |

### Verifikasi

- `npm test` 355 test lulus (31 baru di `tests/challenges.test.ts`, termasuk uji bot 40 hari tanpa pernah menjawab tantangan: tidak bangkrut, uang keamanan < 8% pendapatan).
- Uji browser 360×740 (Indonesia) dan 1280×800 (Inggris): kucing, ketiga minigame, laporan; panel tidak menutupi tamu, tombol ≥ 44 px, tanpa scroll horizontal, tanpa error konsol. Ambulans & mobil patroli diuji di Seberang RSJ & Depan Mabes.
- Catatan uji bot: tanpa menjawab sama sekali, kas hari 40 sekitar 22% lebih rendah dari bot tanpa tantangan. Angka keseimbangan masih bisa disetel di `challengeEvents.json`.

## Pembaruan 0.19.0: Pixel art baru, tahap 1 (Milestone 2) ✅

Redesign besar per `docs/redesign/AUDIT-REDESIGN-0.19.md`. Keputusan: density 2× (1 ubin = 64×32 piksel seni),
karakter 4 arah (se/ne digambar, sw/nw cermin), zoom bilangan bulat, aset disusun piksel demi piksel lalu bisa disunting di Aseprite.

| Item | Status | Catatan |
| --- | --- | --- |
| Palet master | ✅ | `src/assets/palette/cozy-night.json` + `.gpl` (79 warna). Test menolak warna di luar palet & piksel setengah transparan |
| Lembar induk | ✅ | `src/assets/art/<grup>/<nama>.png + .json` (frame, jangkar, animasi, kunci sprite). Draf disusun dengan `tools/pixel-art/` lalu PNG jadi sumber |
| Atlas | ✅ | `npm run assets:pack` → `src/assets/atlas/{characters,props,terrain}`. Panduan otomatis `docs/redesign/ASSET-GUIDE.md` |
| Pemuat & registri | ✅ | `graphics/assets/AtlasLoader.ts`, `TextureFactory` (sumber `legacy`/`atlas`, skala ½). Kunci sama menggantikan aset lama; atlas rusak/hilang → aset lama tetap jalan |
| Animasi | ✅ | `world/CharacterAnimator.ts` + `world/facing.ts`: pose idle/jalan/duduk × 4 arah, play hanya saat berubah |
| Karakter | ✅ | Penjual, 7 tipe pelanggan (17 varian), 4 tokoh bernama + 2 kenalan, ODGJ/ormas/nakes/polisi, Si Belang & kucing liar (duduk, kedip, jalan, tidur, menjilat) |
| Properti | ✅ | Gerobak dasar/standar/modern/premium, bangku x/y kayu & premium, meja lesehan, tikar |
| Tanah | ✅ | Ubin rumput, tanah, paving, trotoar, aspal + marka, zebra, beton; dipanggang per peta (`graphics/art/groundHd.ts`) |
| Zoom | ✅ | Langkah 2/4/6/8 (piksel seni ×1–×4); roda mouse per langkah; cubit dua jari dikunci ke langkah terdekat |
| Belum diganti | ➡️ | Aset dunia diganti di 0.20.0; gelembung, ikon, efek menyusul |

### Verifikasi

- `npm run typecheck` bersih; `npm test` 392 test lulus (34 baru: atlas, palet, atlas basi, cakupan semua tipe pelanggan, panggang lantai 8 peta, arah hadap, zoom).
- `npm run build` sukses (+11 kB gzip JS, +53 kB PNG).
- E2E `smoke.py` (desktop & ponsel) dan `english.py` (67 layar) lulus.
- Dicek di browser: WebGL & `?renderer=canvas`, desktop 1280×720 & ponsel 390×844, pelanggan datang/duduk/pergi, Si Belang, tanpa error konsol.

## Pembaruan 0.20.0: Pixel art baru, tahap 2: seluruh dunia (Milestone 3) ✅

| Item | Status | Catatan |
| --- | --- | --- |
| Aset dunia | ✅ | Semua bangunan, tenda, anglo (api 3 frame), lampu & tiang, pohon, motor, perabot jalan, lapak pasar, stasiun, wahana pasar malam, kendaraan, pengantar digambar ulang (`tools/pixel-art/street.py`, `buildings.py`). Atlas baru `buildings`, `vehicles` |
| Teks di dunia | ✅ | Huruf pixel `tools/pixel-art/font.py` untuk papan nama (ANGKRINGAN, WARUNG, STASIUN, RSJ, MABES, WIFI GRATIS, dst.) |
| Upgrade berwujud | ✅ | 19 jenis objek baru (`upgrade_props.py`) untuk upgrade yang dulu tak terlihat, ditempatkan `place_upgrades.py` di 8 peta (152 objek `upg-…`, muncul setelah dibeli). Sistem pesanan tingkat 2 → varian `dual` |
| Identitas lokasi | ✅ | 10 jenis dekorasi (`decor.py`): papan pengumuman, parkir sepeda, keranjang sayur, papan jadwal kereta, gerobak balon, pagar hijau/hitam, taman, pos jaga, bendera suporter, stadion |
| RSJ & Mabes | ✅ | Gedung sendiri (RSJ putih-hijau, Mabes cokelat tua) dengan papan nama, pagar & taman/pos jaga, rumah di seberang dibongkar |
| Dekat Stadion Bola | ✅ | Peta baru + data lokasi (sewa Rp16.000, ramai Sabtu/Minggu & jam 19:00–21:30). Lokasi kini bisa dipilih |
| Kabel | ✅ | Kabel makin samar di dekat angkringan (`cableAlpha`) supaya tidak memotong gerobak & pelanggan |
| Packer | ✅ | Frame statis dipangkas (atlas lebih kecil), animasi & tanah utuh, lebar maks 2048, hash tahan CRLF |
| Editor peta | ✅ | Memuat atlas pixel art (diperkecil ½) sehingga objek baru tampil; lantai editor masih pakai gambar lama |
| Belum diganti | 🚧 | 43 kunci lama: gelembung & ikon emosi (6), efek cahaya/asap/kursor (6), ikon menu makanan (31) → Milestone 6 |

### Verifikasi

- `npm run typecheck` bersih; `npm test` 401 test lulus (baru: semua objek peta punya gambar, semua aset dunia lama sudah diganti,
  kunci atlas valid, jangkar di luar frame terpangkas diizinkan; `art.test` kini menerima objek yang hanya ada di atlas).
- `npm run build` sukses. Atlas total ≈175 kB PNG.
- E2E `smoke.py` dan `english.py` (67 layar) lulus.
- Dicek di browser: 8 peta pada zoom 2 & 4 dengan semua upgrade, WebGL & `?renderer=canvas`, desktop 1280×720 & ponsel 390×844, editor peta, tanpa error konsol.

### Catatan

- Tata letak lapak (gerobak, kursi, jalur pelanggan) masih sama di semua peta; pembeda lokasi ada di bangunan, dekorasi, dan jalan sekitar.
- Mode `?renderer=canvas` tampak pucat di malam hari (lapisan gelap MULTIPLY lemah). Sudah begitu sejak 0.18.x, bukan dari redesign; dijadwalkan di Milestone 7.

## Pembaruan 0.21.0: Penjual & Si Belang hidup (Milestone 4) ✅

Semua perilaku bersifat kosmetik: membaca kejadian simulasi & state, tidak pernah mengubah uang, waktu layanan,
kursi, stok, atau save (tidak ada data AI di save).

| Item | Status | Catatan |
| --- | --- | --- |
| Navigasi | ✅ | `systems/life/NavGrid.ts`: grid 0,25 ubin, A* 8 arah tanpa potong sudut + perapian garis pandang, dua zona (`staff`, `pet`). Zona otomatis dari gerobak & penjual, atau `zones` di JSON peta. Zona staf mengecualikan kursi/antrean/jalur pelanggan/aspal dan tempat yang >45% tertutup gerobak/tenda; kucing tidak menempati dudukan kursi |
| Otak penjual | ✅ | `systems/life/VendorBrain.ts`: prioritas Mengobrol (4) > Melayani (3) > Memasak (2) > Kembali (1) > Santai (0); memasak yang disela dilanjutkan; antrean layanan maks 4; saat ada pelanggan menunggu tidak jalan santai |
| Titik kerja | ✅ | `systems/life/stations.ts`: gerobak (melayani), anglo (bakar), wajan/kompor gas (goreng, cadangan anglo), meja minuman (tuang, cadangan gerobak) |
| Otak kucing | ✅ | `systems/life/PetBrain.ts`: bobot kegiatan per jam (awal malam jalan, lewat 23.00 tidur), mendekati penjual, duduk dekat kursi kosong, menoleh ke pelanggan baru, kucing liar → lari & mendesis |
| Tampilan | ✅ | `world/LifeLayer.ts` (sprite + animasi), dipasang di `SalesController`. Penjual statis di peta tidak digambar di adegan bermain (`buildWorld(..., { liveSeller: true })`), menu utama tetap. Si Belang pindah dari `ChallengeLayer` ke `LifeLayer` (logika pencegahan pencurian tidak berubah) |
| Pemicu | ✅ | Pesanan (`order`, minuman → tuang dulu), memasak (`state:changed` alasan `masak`, gaya menurut kategori), obrolan pelanggan bernama (penjual bergeser & berbicara selama dialog), kedatangan pelanggan (kucing menoleh) |
| Aset | ✅ | Penjual: melayani, menuang, menggoreng, mengipas, mengelap, meregang, mengobrol × 2 arah gambar (`tools/pixel-art/actions.py`). Kucing: mendesis, meregang (belang & liar) |
| Editor peta | ✅ | Mode Titik → Zona penjual / Zona kucing (kotak dua klik) + arsiran zona hasil hitungan game |
| Debug | ✅ | `?debug`: baris "Vendor … · pet … · zones" di panel; tombol Z menampilkan zona di peta |

### Verifikasi

- `npm run typecheck` bersih; `npm test` 434 test lulus (33 baru di `tests/life.test.ts`: zona di 8 peta, zona staf menjauhi kursi/antrean/jalan, objek upgrade menghalangi, jalur A* valid, zona dari JSON, sel tertutup, prioritas & sela, batas antrean, tidak jalan santai saat ramai, selalu di zona, deterministik, bobot jam kucing, kucing liar → lari lalu mendesis, kucing tidak di kursi, aset pose lengkap, zona tersimpan di editor).
- `npm run build` sukses. E2E `smoke.py` dan `english.py` lulus.
- Dicek di browser: persiapan → memasak (goreng, bakar, tuang), berjualan (melayani, kembali berjaga, jalan santai, meregang), kucing liar dihadang, desktop WebGL & ponsel 390×844 `?renderer=canvas`, tanpa error konsol.

### Catatan

- Penjual bekerja dari sisi gerobak (zona staf), tidak berjalan ke kursi pelanggan; "melayani" = bergeser ke titik zona terdekat dengan pelanggan lalu menyodorkan.
- Pose kerja tampak belakang (ne/nw) sederhana karena tangan tertutup badan.
- "Kurangi gerak" untuk jalan santai/kucing menyusul di Milestone 6 bersama pengaturan Animasi.

## Pembaruan 0.22.0: Ngobrol dengan warga (Milestone 5) ✅

Pelanggan acak bisa diajak bicara. Tanpa efek ekonomi (uang, stok, popularitas tidak berubah).

| Item | Status | Catatan |
| --- | --- | --- |
| Warga | ✅ | `src/data/npcResidents.json`: 24 warga (nama, pekerjaan, tampilan, kepribadian, topik favorit) & 10 kepribadian. Warga dipetakan dari tampilan pemimpin rombongan (tipe + palet), jadi wajah & nama selalu cocok; tampilan dengan 2 warga dipilih deterministik dari hari & id rombongan |
| Database obrolan | ✅ | `src/data/npcDialogue.json`: 117 obrolan, 330 baris per bahasa (sehari-hari 30, angkringan 18, gosip 9, humor 8, konspirasi fiktif 28, cuaca/acara 13, lokasi 7, sapaan warga kembali 4). Inggris di `src/i18n/en/data/npc*.json` (per `id`, dijaga `tests/i18n.test.ts`) |
| Format entri | ✅ | `id`, `category`, `personality[]` (kosong = semua), `label` (topik singkat untuk ingatan), `cooldownDays`, `conditions` (cuaca, jam `after`/`before`, lokasi, event, akhir pekan, akhir bulan, ramai, punya kucing, upgrade, cabang, `minTalks`, `returning`), `lines[]`, `responses[]` (maks 3: `text` jawaban pemain + `lines` balasan). Placeholder `{lastTopic}`, `{place}` |
| Pemilihan | ✅ | `src/systems/NpcSocialSystem.ts` (murni): saring kepribadian & kondisi, cooldown, bukan topik terakhir warga itu; bobot topik favorit ×2, obrolan bersyarat ×2,5, khusus kepribadian ×1,5. Warga yang kembali di hari lain selalu menyapa dengan mengingat topik terakhir |
| Interaksi | ✅ | Gelembung "…" hanya untuk warga yang punya topik baru & sedang antre/makan, maks 2 tampil bersamaan; nama muncul bersama gelembung. Ketuk → panel dialog dengan potret dari sprite warga, pekerjaan sebagai label netral. Jam berhenti, penjual menghadap & berbicara |
| Pilihan jawaban | ✅ | `DialoguePanel`: `choices` + `onChoose`. Desktop: baris tombol dengan angka 1–3; ponsel/layar sentuh: bertumpuk selebar panel, tinggi ≥ 44 px. Jawaban pemain tampil sebagai "Kamu: …". Dialog cerita tidak berubah |
| Save v14 | ✅ | `npcSocial: { recent: {id, day}[] (maks 60), residents: {lastTopic, talks, lastDay} (maks 24) }`. Migrasi v13 → v14 mengisi kosong; `sanitizeNpcSocial` untuk data rusak |

### Verifikasi

- `npm run typecheck` bersih; `npm test` 451 test lulus (15 baru di `tests/npc.test.ts` + terjemahan 2 berkas data baru; test v12 lama kini memeriksa `SAVE_VERSION >= 13`).
- `npm run build` sukses. E2E `smoke.py` & `english.py` lulus.
- Dicek di browser: gelembung warga muncul saat antre, obrolan + pilihan jawaban + balasan, riwayat tersimpan; desktop 1280×720 & ponsel 390×844; bahasa Indonesia & Inggris; tanpa error konsol.

### Catatan

- Obrolan antar-pelanggan yang duduk (gelembung kosmetik) belum dibuat; diusulkan bersama polish UI di Milestone 6.
- Gelembung "…" warga bisa bersebelahan dengan gelembung pesanan pelanggan yang sama.

## Pembaruan 0.23.0: Arah tempat duduk & UI/polish (Milestone 6) ✅

| Item | Status | Catatan |
| --- | --- | --- |
| Bug arah duduk | ✅ | Pelanggan duduk selalu digambar menghadap depan (se/sw), jadi di bangku depan gerobak mereka membelakangi angkringan. Kini `world/seating.ts` menghitung arah: bangku panjang → tegak lurus bangku ke sisi gerobak; kursi plastik → ke meja di tengahnya; tikar/meja payung → ke meja terdekat (≤ 1,5 ubin), selain itu ke gerobak |
| Bug sandaran bangku premium | ✅ | Sandaran selalu di sisi menjauhi gerobak. Bila sisi itu dekat kamera (selatan/timur), dudukan `obj_bench_x_premium_s` / `obj_bench_y_premium_e` dan sandaran `…_front` digambar terpisah; sandaran di depth objek + 2 sehingga menutupi punggung pelanggan (depth + 1) |
| Kasus serupa | ✅ | Diperiksa semua tempat duduk di 8 peta (test `tests/seating.test.ts`): bangku kayu (tanpa sandaran, cukup arah duduk), bangku premium x/y di depan, samping, kiri, area ruko; kursi plastik (dulu kedua sandaran menghadap utara → kini saling berhadapan, sandaran kanan jadi `obj_plastic_chairs_red_front`); lesehan & meja payung |
| Ikon & gelembung | ✅ | `tools/pixel-art/icons.py`, atlas baru `fx`: 31 ikon menu digambar per menu (piring, gelas es, cangkir, mangkuk, tusuk sate, bungkus daun), 6 emosi, gelembung bicara, asap anglo, kursor ubin. Sisa aset lama hanya `fx_light`, `fx_glow` (peta gradasi cahaya) & `fx_pixel` (titik bantu) |
| Perbaikan skala gelembung | ✅ | Efek "muncul" lama men-tween skala ke 1 sehingga gambar atlas (skala ½) jadi 2× lipat. `world/popIn.ts` memakai skala gambar sebagai skala akhir |
| Pengaturan Animasi | ✅ | `config/motionSettings.ts` (LocalStorage, tidak masuk save): Ikuti perangkat / Normal / Minimal / Kurangi gerak. Kurangi gerak: asap, hujan, kilau ≤ 25%; tanpa kedip lampu (`world/flicker.ts`); gelembung diam & tanpa animasi muncul; kamera langsung pindah; penjual jarang jalan santai & tidak meregang; kucing lebih banyak duduk/tidur; transisi CSS dimatikan (`html.reduce-motion`) |
| Obrolan antar-pelanggan | ✅ | Rombongan ≥ 2 orang yang sedang makan sesekali tampak mengobrol (ikon "…" kecil bergantian, maks 1 rombongan, mati di Minimal/Kurangi gerak) |
| Gelembung bertumpuk | ✅ | Gelembung obrolan warga bergeser ke samping bila gelembung pesanan tampil |
| Panel & jendela | ✅ | Panel obrolan maks ±260 px desktop / 34% tinggi ponsel (isi bisa digulir). `.modal-content` kini bisa digulir: sebelumnya isi jendela panjang (Pengaturan di layar 720 px) tertimpa tombol Selesai |

### Verifikasi

- `npm run typecheck` bersih; `npm test` 469 test lulus (baru: `tests/seating.test.ts`, `tests/motion.test.ts`; test aset kini menuntut semua aset lama terganti kecuali 3 tekstur bantu cahaya).
- `npm run build` sukses. E2E `smoke.py` & `english.py` lulus.
- Dicek di browser: pelanggan duduk di 4 jenis tempat duduk dengan semua upgrade, ikon pesanan baru, pengaturan Animasi desktop & ponsel, mode canvas ponsel, tanpa error konsol.

### Catatan

- Ikon bahan & menu di panel UI (HTML) masih pola piksel 9×9 / 18×18 lama yang ditulis tangan; tidak termasuk aset dunia.
- ~~Editor peta masih menggambar bangku premium dengan sandaran bawaan~~ → diperbaiki di 0.24.0.

## Pembaruan 0.24.0: QA akhir redesign (Milestone 7) ✅

| Item | Status | Catatan |
| --- | --- | --- |
| Malam pucat di mode Canvas (sejak 0.18.x) | ✅ | `LightingSystem`: lapisan ambient kini blend `multiply` (tekstur kanvas 4×4 berwarna ambient). Phaser sering salah mendeteksi dukungan `multiply` saat boot, jadi diperiksa langsung ke konteks 2D (`enableCanvasMultiply`). Cahaya & pendar diredam karena Canvas tak bisa memberi tint. |
| Arah otomatis bangku di editor peta | ✅ | `tools/map-editor/src/art.ts` `spritesForObject` memakai `seatingKeys` yang sama dengan game, termasuk bagian depan sandaran/kursi. |
| QA visual semua lokasi | ✅ | `tests/e2e/locations.py`: 8 peta × desktop/ponsel × WebGL/Canvas × siang/malam (64 tangkapan), plus ponsel Hemat + Kurangi gerak. Tanpa error konsol. |
| Migrasi save v13 → v14 | ✅ | Dicakup `tests/npc.test.ts` & rantai migrasi lama di test lain. |
| Unit test, build, E2E | ✅ | Lihat bawah. |

### Catatan sisa

- Mode Canvas tidak mendukung tint, jadi cahaya lampu di sana putih (bukan kuning hangat) dan sengaja dibuat redup.
- Ikon bahan & menu di panel HTML masih pola piksel lama (tidak termasuk aset dunia).

## Billboard dekoratif (belum dirilis, versi tetap 0.24.0)

Sistem iklan billboard (Milestone 1–5: iklan dinamis, backend `server/ads`, dashboard admin) **dihapus seluruhnya**
atas keputusan pemilik. Yang dipertahankan hanya objek papan billboard di peta sebagai dekorasi:

- 12 jenis objek billboard (kecil, besar, lebar, digital, poster dinding tembok/tempel; dua arah) di `src/world/objectTypes.ts`.
- Poster fiktif kampung (sedot WC, kopi jos, les privat, servis HP, jamu, "DISEWAKAN") dipilih tetap per id
  (`src/world/billboard/posters.ts`), digambar sekali oleh `BillboardDecor` (tanpa jaringan, tanpa pembaruan per frame).
- JSON peta tidak lagi punya blok `ad`; editor peta (alat Billboard, I) hanya mengatur jenis, ukuran, arah, varian, id.
- Pemeriksaan penempatan (jalur pelanggan, urutan gambar, jalan, gerobak) tetap ada di tab Cek & test.
- Dihapus: `src/ads/`, `server/ads/` (+ dashboard), `src/data/adSlots.json`, `public/ads-demo/`, `vite.admin.config.ts`,
  skrip `ads:*`/`admin:*`, `VITE_ADS_CONFIG_URL`, proxy `/api/ads`, pengecualian iklan di service worker, `docs/ADS.md`,
  test & e2e iklan. Save tetap v14.


## Pembaruan 0.26.0: Tutorial interaktif, Diamond, Hadiah Harian, Toko Premium & QRIS ✅

Dokumentasi lengkap: `docs/premium/README.md` (fitur, file, cara kerja, penyimpanan, migrasi, konfigurasi),
`docs/premium/QRIS.md` (pembayaran & deployment), `docs/premium/SECURITY.md` (anti-exploit).

- **Tutorial interaktif** (`systems/TutorialSystem.ts`, `ui/TutorialGuide.ts`): 29 langkah dalam 8 tahap (menu, belanja, berjualan, laporan, upgrade & promosi, bank, pesanan online, cabang) + rangkuman. Pemain melakukan aksinya sendiri; tombol/elemen disorot dengan penunjuk; tombol bilah aksi lain diredupkan pada langkah tertentu (Jeda membebaskan). Lanjut, ‹ Kembali, Jeda, Lewati. Progres di `state.tutorial` (save). Ulangi dari Menu. Hadiah Rp100.000 + 30 diamond sekali per profil.
- **Diamond & Diamond Shop**: profil perangkat terpisah dari save (`premium/ProfileStore.ts`), riwayat transaksi lengkap. Tukar ke kas (3 paket), Debt Eraser (harga = utang ÷ Rp5.000), Mass Food Stock (+5 porsi/menu), Booster Pelanggan/Pendapatan, Lucky Box, inventaris item.
- **Hadiah Harian**: 7 hari, reset 00.00 WIB, streak putus jika lewat sehari, deteksi jam mundur, waktu server bila tersedia, bonus Pass +50%.
- **Angkringan Pass**: +45% rombongan, +35% pendapatan menu (dicatat terpisah), +50% hadiah harian, +10 porsi/menu utama & +15 porsi/menu tiap cabang setiap hari game (sekali, dibatasi kapasitas), +12 pesanan online. Satu modul pengubah `premium/modifiers.ts`.
- **Toko Premium**: tema (mengubah warna UI & cahaya lampu), paket diamond, Pass; QRIS via `server/payments` (Cloudflare Worker + D1 + Midtrans). Belum aktif sampai server di-deploy (`VITE_PAYMENT_API_URL`).
- **Save v16**: `premium` (status Pass, klaim bonus stok, booster); migrasi v15→v16 memetakan tutorial lama.
- Semua angka di `src/config/premiumConfig.ts`.

### Verifikasi
- `tsc` bersih; Vitest 919 test lulus (60 baru: `premium`, `tutorial`, `payments`); `vite build` sukses.
- `tests/e2e/premium.py`: desktop 31/31 & ponsel 31/31; `smoke.py`, `english.py`, `locations.py` lulus.
- `tests/e2e/gardi.py`: desktop lulus; ponsel kadang gagal karena ODGJ belum datang dalam batas waktu tunggu (juga terjadi pada build 0.25.0 di lingkungan uji yang sama).

### Catatan
- Pembayaran sungguhan belum diuji (belum ada kunci Midtrans & server). Diuji dengan gateway tiruan.
- Leaderboard belum membedakan skor dengan bantuan premium (lihat `docs/premium/SECURITY.md`).

## 0.26.1 — Diamond tersimpan di akun

Laporan Altana (13 Des 2026, setelah uji sandbox Midtrans berhasil): diamond yang dibeli di perangkat A tidak ada di
perangkat B walau login dengan akun yang sama.

**Penyebab:** saldo diamond hanya di profil perangkat, dan hibah diamond dari server diklaim sekali ke SATU perangkat.

**Perbaikan (rincian: `docs/premium/QRIS.md` bagian 8):**
- **Dompet akun di server** (`server/payments/src/account.ts`, migrasi `0002_account_wallet.sql`): diamond, item premium,
  hadiah harian (jam server, sekali per akun per hari), hadiah tutorial (sekali per akun), benih Lucky Box.
  Diamond dari pembayaran masuk dompet akun sekali. Rute `/v1/account…`; rute klaim lama dibalas 410.
- **Satu sumber aturan** untuk game & server: `src/premium/ops.ts` (+ `src/premium/lucky.ts`).
- **Game** (`PremiumService`): mode tamu (profil perangkat) atau mode akun. Mode akun: cek cepat di salinan, kirim
  operasi dengan kunci idempotensi, efek ke save tepat sekali (`state.premium.appliedOps`), operasi tertunda saat
  koneksi putus dicek ulang (tidak dikirim ulang), efek gagal → diamond dikembalikan. Pass & tema dari akun.
  Diamond tamu dipindah sekali ke akun saat pertama login (dibatasi `ACCOUNT_RULES`). Offline: saldo tampil, pemakaian
  menunggu koneksi; hadiah tutorial yang selesai offline dibayar saat terhubung.
- **Audit lain:** produk sekali-beli yang QR-nya masih aktif mengembalikan QR yang sama (tidak bayar dua kali);
  selisih jam server kini dihitung dengan jam yang dipakai dompet; typo `ALLOWED_ORIGINS` (`192.1668…`) di
  `wrangler.toml` diperbaiki; Diamond Shop menampilkan di mana diamond disimpan (akun / tamu / offline).
- Angka dari Altana (paket tukar kas 6 pilihan, `diamond_ultimate_v2`, Pass Rp249.000, kapasitas stok gratis ×2,
  Lucky Box baru, `fetch.bind` di `midtrans.ts`) dipertahankan; test disesuaikan.

### Verifikasi
- `tsc` bersih; Vitest 946 test lulus (baru: `tests/account.test.ts` 20 test termasuk "beli di A → ada di B",
  `tests/paymentsD1.test.ts` 6 test SQL di SQLite sungguhan); `vite build` sukses; bundel Worker berjalan tanpa browser.
- `tests/e2e/premium.py` desktop 31/31 & ponsel 31/31; `smoke.py` & `english.py` lulus.

### Langkah pemasangan
- `server/payments`: `npm run deploy:sandbox` (menjalankan migrasi 0002 lalu deploy).
- Belum diuji dengan Midtrans sandbox sungguhan setelah perubahan ini: perlu dicoba ulang (beli di A → login di B).

## 0.27.0 — Cloud save, Booster Pass & Monthly Pass ✅ (14 Des 2026)

Rincian: `docs/premium/RENCANA-0.27.md`, `AKUN-CLOUD-SAVE.md`, `BOOSTER-PASS.md`, `MONTHLY-PASS.md`.

- **Akun & cloud save:** revisi + transaksi Firestore, Kondisi A/B saat menautkan, cadangan & impor atomik, status
  sinkron 4 kondisi + antrean offline, konflik dua perangkat, hapus akun (catatan pembayaran tetap), rate limit Worker,
  save v17 (`runId`).
- **Booster Pass sementara** (Diamond Shop, 1/3/7 hari nyata, 50/145/320 diamond) dan **permanen** (QRIS Rp49rb/49rb/79rb),
  efek dijumlahkan dari nilai dasar, catatan klaim stok per sumber, booster lama → Booster Pass 1 hari.
- **Monthly Pass:** season 30 hari (mulai 1 Jan 2027 WIB), 60 level, Free & Paid Track (Rp129.000), poin dari tutup hari
  (ID unik, maks. 8/hari WIB), klaim atomik di server, masa klaim 7 hari, tema & lencana eksklusif, voucher.
- Angka poin & level disetel dari simulasi bot (`tools/monthly-pass-sim/hasil.md`).

### Verifikasi
- `tsc` bersih; Vitest 32 file / 399 test lulus (baru: `tests/cloudSync.test.ts`, `tests/monthlyPass.test.ts`).
- Belum dijalankan di sini: `vite build`, e2e browser, emulator aturan Firestore (`tools/firestore-rules`).

### Langkah pemasangan
1. `firebase deploy --only firestore:rules`
2. `server/payments`: `npm run deploy:sandbox` (migrasi 0003 & 0004 lalu deploy Worker).
3. Uji: beli Booster Pass, beli Monthly Pass sandbox, tutup beberapa hari game, klaim.

## 0.28.0 — Toko Dinamis: penawaran & bundle ✅ (14 Des 2026)

Rincian & panduan admin: `docs/premium/TOKO-DINAMIS.md` (rancangan: `HANDOVER-TOKO-DINAMIS.md`).

- **Penawaran dari admin tanpa deploy:** tabel `shop_offers` & `offer_purchases` (migrasi 0006, contoh `starter_pack`
  & `mega_bonus` nonaktif). Isi paket: diamond, uang kas, Booster Pass, item, tema yang sudah ada. Harga Rupiah (QRIS)
  atau diamond, batas per akun, masa tayang WIB, badge, urutan, ikon.
- **Server:** `GET /v1/offers` (login opsional, 30/menit per IP); pesanan `offer:<id>` dengan isi & harga dibekukan di
  pesanan; saat lunas dicatat sekali (balapan batas 1× tetap dicatat + log `offer_over_limit`); op akun `offer_buy`
  (diamond, 10/menit per akun) & `offer_claim` (isi QRIS masuk dompet sekali). Hapus akun tidak menghapus catatan pembelian.
- **Admin:** tab Penawaran (tabel terjual & pendapatan, formulir + editor isi + pratinjau, nyalakan/matikan, pembeli,
  hapus hanya yang belum pernah dipesan), semua tindakan masuk `admin_log`.
- **Game:** tab Penawaran paling depan di Toko Premium (disembunyikan bila kosong/gagal dimuat), beli diamond atau QRIS,
  isi QRIS diterima otomatis saat dompet dimuat/dipulihkan/permainan dimulai; uang kas masuk save sekali
  (`appliedOps`), booster isi paket langsung aktif. Wajib akun.

### Verifikasi
- `npm run check` lulus di setiap langkah (akhir: 98 file / 1128 test sebelum langkah dokumentasi). Tes baru:
  `tests/offers.test.ts`, `offerRepo.test.ts` & `offerServer.test.ts` (Memory + D1/SQLite), `offerAdmin.test.ts`,
  `offerGame.test.ts`.
- Browser (Worker & D1 lokal): admin buat/validasi/nyalakan penawaran; Toko Premium tab Penawaran di ponsel 390×844 &
  desktop 1280×800 tanpa overflow/error console. Pembelian saat login hanya diuji lewat tes (tidak ada akun uji di browser).

### Langkah pemasangan
1. `server/payments`: `npm run deploy:sandbox` / `npm run deploy:production` (migrasi 0006 lalu Worker).
2. Push `main` (game 0.28.0). Nyalakan penawaran dari admin setelah isinya diperiksa.

## 0.29.0 — Kotak Surat, Kode Redeem & satu perangkat aktif ✅ (14 Des 2026)

Rincian: `docs/premium/KOTAK-SURAT-REDEEM.md` & `docs/premium/AKUN-CLOUD-SAVE.md` bagian 0
(rancangan: `HANDOVER-SURAT-REDEEM-AKUN.md`).

- **Akun (A1–A3):** kunci sesi Firestore `sessions/{uid}` (satu akun = satu perangkat aktif, save terakhir menang);
  aturan `holdsSession` di `saves/{uid}`; dialog "Main di perangkat ini" saat Mulai bermain; perangkat yang kuncinya
  diambil kembali ke menu (perubahan dicadangkan); dialog konflik dua perangkat dihapus; keluar akun mengunggah dulu
  lalu menghapus data akun dari perangkat (`clearAccountData`).
- **Kotak Surat (B1–B4):** migrasi 0007; surat admin `M-`, surat kode `R-`, surat sistem season (`S-end`, `S-start`,
  `S-rewards`); klaim lewat op akun `mail_claim` (sekali per akun); hadiah season lalu pindah ke Kotak Surat 30 hari
  (D2, `claimGraceDays` 7 → 30); tab admin Kotak Surat; panel game + ikon HUD dengan lencana + Menu Jeda.
- **Kode Redeem (C1–C2):** `POST /v1/redeem` (pemakaian + surat pribadi dalam satu transaksi, batas `max_uses`
  atomik), anti tebak (5 gagal/akun & 20/IP per 10 menit, pesan seragam); tab admin Kode Redeem (kode bersama, N kode
  unik + CSV, aktif/nonaktif, pemakai); kolom "Masukkan kode" di panel Akun & Kotak Surat. Hapus akun menganonimkan
  pemakaian kode.

### Verifikasi
- `npm run check` lulus di setiap langkah (akhir: 104 file / 1186 test). Tes baru: `sessionLock`, `mailRepo`,
  `mailServer`, `mailAdmin`, `mailGame`, `redeem` (repo diuji di Memory + SQLite sungguhan), 3 tes aturan Firestore.
- Browser (ponsel 375×812): ikon surat di HUD tidak meluber, panel Kotak Surat untuk tamu tampil rapi. Daftar surat,
  klaim, dan tukar kode saat login hanya diuji lewat tes (tidak ada akun uji di browser).
- **Belum dijalankan:** tes emulator aturan Firestore (`tools/firestore-rules`, emulator gagal jalan di mesin ini).

### Langkah pemasangan (minta izin Altana)
1. Jalankan tes aturan: `cd tools/firestore-rules` lalu `npm test` (butuh emulator Firebase).
2. `firebase deploy --only firestore:rules` bersamaan dengan game baru. Akun tanpa `sessions/{uid}` tetap menerima
   save dari game lama, jadi aman dideploy sebelum game 0.29.0 tersebar.
3. `server/payments`: `npm run deploy:sandbox` / `npm run deploy:production` (migrasi 0007 lalu Worker).
4. Push `main` (game 0.29.0).

## 0.30.0 — Food Lab: resep racikan pemain ✅ (23 Des 2026)

Rincian, rumus, dan skema: `docs/FOOD-LAB.md`. Save v17 → v18 (`foodLab`). Tidak ada server yang perlu di-deploy ulang.
Ikut rilis: buka Lucky Box ×10 dan layar buka hadiah (commit be46506, dulu tertahan karena CI gagal).

- Tes `npc` (`dimas.png`): 15 warna disesuaikan ke palet `cozy-night` terdekat.
- Tes balapan antarproses bot: proses mulai setelah semuanya siap dan memberi jeda antarklaim, jadi satu proses tidak
  lagi kadang memenangkan semua bot.
