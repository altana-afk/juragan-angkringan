# Ekonomi Multiplayer — Desain (M2–M8)

> **Status: desain, belum diimplementasikan.** M1 belum memiliki saldo, inventaris, atau transaksi.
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

## 2. Contoh transaksi pasar (M5)

```
transactionSync:
  cek action_id belum diproses
  listing = SELECT … WHERE id = ? AND status = 'open'          -- penawaran masih buka
  cek qty <= listing.qty_left, pembeli != penjual
  total = qty × listing.price; cek saldo pembeli >= total
  UPDATE players SET balance = balance − total WHERE uid = pembeli   (CHECK ≥ 0)
  UPDATE players SET balance = balance + total − fee WHERE uid = penjual
  UPDATE market_listings SET qty_left = qty_left − qty           (CHECK ≥ 0)
  pindahkan batch (pecah batch jika sebagian) ke gudang pembeli
  INSERT market_trades, ledger ×2, audit_log, processed_actions
commit → broadcast perubahan penawaran ke pemain di pasar
```

Karena room satu-thread, dua pembeli yang menekan "Beli" bersamaan diproses berurutan: yang kedua
melihat `qty_left` yang sudah berkurang → barang tidak terjual dua kali.

## 3. Angkringan & pelanggan bersama (M2, M7)

- Setiap pemain punya satu angkringan (`stalls`) di petak dunia room; menu & harga di `menu_items`.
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

## 4. Kualitas & resep sendiri (M3)

- Batch bahan: `quality (0–100)`, kesegaran turun seiring waktu game, kondisi simpan (cold storage memperlambat).
- Rasa: vektor sederhana `{gurih, manis, pedas, aroma, tekstur, kaya}`; tiap bahan punya profil.
- Kecocokan kombinasi: tabel sinergi bahan + penalti bahan yang bertabrakan; **lebih banyak bahan ≠ lebih baik**
  (batas bahan tambahan, misal 3, disetel untuk kenyamanan ponsel).
- Hasil: Sangat cocok / Cocok / Cukup cocok / Kurang cocok / Tidak dapat diproses.
- Uji coba mengonsumsi bahan sungguhan. Minigame masak opsional, bonus kecil (maks. +5 kualitas).
- Lisensi resep: privat / publik / berlisensi (biaya per porsi ke pemilik). Tidak ada paten kombinasi.

## 5. Produksi offline (M4)

- `production_jobs` dengan `started_game_ms`, `duration`, input, output, status.
- Saat diproses: `siklus = min(⌊(sekarang − mulai) ÷ durasi⌋, sisa kapasitas gudang ÷ output, bahan tersedia ÷ input)`.
- Gudang penuh → produksi **berhenti** (tidak membuang hasil); status "Gudang penuh".
- Kekurangan bahan → berhenti dengan status "Kekurangan bahan".
- Biaya operasional dipotong per hari game yang lewat (ikut catch-up), dicatat di `ledger`.

## 6. Pasar NPC (M5)

Selalu tersedia: harga dasar `ingredientPrice` (Single-player) × faktor room (penawaran/permintaan pemain,
event). Penyangga monopoli: jika penawaran pemain langka, pasar NPC tetap menjual (dengan harga sedikit lebih mahal).

## 7. Kontrak pemasok (M5)

Kontrak: pembeli, pemasok, barang, jumlah per hari, harga, durasi, jadwal (hari game), status, terpenuhi, sisa,
aturan telat (denda %), aturan gagal (batal + reputasi pemasok turun). Pengiriman tercatat di `contract_deliveries`;
animasi kendaraan hanya tampilan.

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
