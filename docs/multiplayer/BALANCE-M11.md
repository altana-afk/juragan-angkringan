# M11 — Simulasi Keseimbangan & Usulan Angka

Tanggal: 6 Des 2026. Lanjutan `AUDIT-ASET-PEGAWAI.md` (Tahap A). Belum ada kode game/server yang diubah.

Skrip: `tools/mp-balance/balance_sim.py` (Python 3, tanpa paket tambahan). Membaca data asli `src/data/*.json` dan
menyalin rumus server (`productionRules.ts`, `buildings.ts`, `worldConfig.ts`, `stallRules.ts`, `StallStore.settleSales`).
Jalankan: `python tools/mp-balance/balance_sim.py src/data`.

Nilai = rata-rata harapan per **hari game** (15 menit nyata), tanpa event dunia, tanpa pesaing, stok menu selalu ada.
Jika konstanta server berubah, salin ulang ke bagian atas skrip.

## 1. Hasil

### A. Bangunan produksi (laba bersih/hari = hasil − input − biaya operasional − pajak plot)

"Dipakai sendiri" = hasil dihitung seharga beli NPC (menggantikan belanja bahan). "Dijual NPC" = 60% harga beli.

| Bangunan | Lv | Total modal | Dijual NPC | Dipakai sendiri | Balik modal (jam nyata) |
|---|---|---|---|---|---|
| Sawah | 1 | Rp650.000 | Rp11.600 | Rp26.000 | 6,2 |
| Kebun sayur | 1 | Rp580.000 | Rp12.800 | Rp28.000 | 5,2 |
| Peternakan ayam | 1 | Rp450.000 | **Rp77.200** | **Rp146.000** | **0,8** |
| Penggilingan padi | 1 | Rp500.000 | −Rp21.200 | Rp46.000 | 2,7 |
| Pabrik tahu | 1 | Rp470.000 | −Rp8.400 | Rp30.000 | 3,9 |
| Pabrik tempe | 1 | Rp470.000 | −Rp3.200 | Rp16.000 | 7,3 |
| Pengolahan daging | 1 | Rp850.000 | Rp6.400 | Rp104.000 | 2,0 |

Level 2–3 menaikkan laba ±50% per level; balik modal hampir sama (tabel lengkap di `hasil.md` keluaran skrip).

### B. Angkringan (main-street, menu awal: harga rata-rata Rp4.600, modal bahan Rp1.999)

| Popularitas | Kursi/jam | Pelanggan | Terlayani | Kecewa | Laba setelah sewa | Δ popularitas |
|---|---|---|---|---|---|---|
| 10 | 6 | 40,8 | 40,8 | 0 | Rp96.205 | +1,63 |
| 40 | 6 | 89,8 | 77,5 | 12,3 | Rp191.532 | +2,36 |
| 40 | 12 | 89,8 | 89,8 | 0 | Rp223.650 | +3,59 |
| 70 | 6 | 138,8 | 98,0 | 40,8 | Rp244.924 | +1,47 |
| 70 | 12 | 138,8 | 133,4 | 5,5 | Rp336.922 | +4,00 |
| 100 | 6 | 187,9 | 113,7 | 74,1 | Rp285.767 | +0,10 |
| 100 | 20 | 187,9 | 187,9 | 0 | Rp478.542 | +4,00 |

### C. Tambahan dari promosi (dibatasi sisa kursi)

| Popularitas | Kursi | +15% | +25% | +35% |
|---|---|---|---|---|
| 10 | 6 | Rp15.931 | Rp26.551 | Rp37.172 |
| 40 | 6 | Rp17.846 | Rp28.521 | Rp36.939 |
| 40 | 12 | Rp35.048 | Rp58.413 | Rp81.778 |
| 70 | 12 | Rp28.632 | Rp47.721 | Rp66.809 |
| 70 | 20 | Rp54.164 | Rp90.274 | Rp126.384 |

Promosi yang dibatasi sisa kursi melayani **jumlah pelanggan yang sama** dengan promosi bebas, tetapi tanpa tambahan
pelanggan kecewa. Contoh popularitas 70, 6 kursi: kenaikan popularitas +2,05/hari (dibatasi) vs +0,43 (bebas).
Koreksi audit §6: pelanggan kecewa memperlambat kenaikan popularitas (dan bisa menurunkannya bila kursi sangat kurang),
bukan selalu menurunkan.

## 2. Temuan

- **T5 — Peternakan ayam terlalu kuat.** Balik modal ±50 menit nyata dan untung besar walau hasilnya langsung dijual ke
  NPC (Rp77rb/hari, bangunan lain ≤ Rp13rb). Pemain rasional hanya membangun ini. Penyebab: telur 32 + ayam 12 per
  siklus 12 jam dengan biaya operasional Rp12rb. Perlu disetel (di luar cakupan fitur ini — menunggu keputusan).
- **T6 — Pabrik olahan rugi jika hasilnya dijual ke NPC** (penggilingan, tahu, tempe). Wajar sebagai rantai pasok,
  tetapi berarti Asisten Produksi yang menjual barang hampir basi dari pabrik olahan selalu menjual rugi — tetap lebih
  baik daripada basi (nilai 0). Ditampilkan apa adanya di UI asisten.
- Kursi adalah batas utama pendapatan angkringan; nilai promosi naik tajam setelah upgrade kursi.

## 3. Usulan angka (config, menunggu persetujuan)

### Penghancuran bangunan

| Kunci config | Usulan | Alasan |
|---|---|---|
| `demolishCost` | Rp0 | Biaya tambahan hanya menghukum; rugi sudah datang dari pengembalian < 100%. |
| `demolishRefund` | 40% dari biaya bangun + upgrade yang dibayar | Mengganti pabrik tahu Lv1 → rugi Rp192rb ≈ 1,5–6 jam laba nyata bangunan lain. Terasa, tidak menjebak. |
| `cancelRefund` (masih konstruksi) | 80% | Salah pilih bisa dibatalkan cepat tanpa hukuman besar. |
| Material sisa | Tidak ada | Menambah barang ke gudang yang bisa penuh; tidak perlu. |
| Bangun-bongkar berulang | Rugi 60% tiap putaran | Tidak mungkin menghasilkan uang. |

### Pasar lahan

| Kunci config | Usulan | Alasan |
|---|---|---|
| Nilai buku | harga plot + biaya bangun + upgrade yang dibayar | Bisa dihitung server tanpa tebakan. |
| `minPrice` | 50% nilai buku | Mencegah memberi aset murah ke akun kedua. |
| `maxPrice` | 300% nilai buku | Bangunan untung (lihat ayam) wajar dijual mahal; batas mencegah "suntik uang" tanpa batas. |
| `commission` | 5% dari penjual | Sama dengan pasar barang; uang keluar dari ekonomi. |
| `maxLandOffers` | 3 per pemain | = batas plot. |
| Masa penawaran | Tanpa batas waktu, bisa dibatalkan | Sederhana; penjual tetap membayar pajak selama menunggu. |

### Pegawai (per hari game)

Tingkat: **Pemula · Terampil · Ahli**. Gaji dipotong per hari game seperti pajak (juga saat offline).

| Spesialisasi | Efek Pemula / Terampil / Ahli | Gaji usulan | Rekrut (= 10× gaji) |
|---|---|---|---|
| Asisten Angkringan | masak 60 / 40 / 20 menit game per pekerjaan · 1 / 2 / 3 menu sekaligus | Rp5rb / 9rb / 15rb | Rp50rb / 90rb / 150rb |
| Asisten Promosi | +15% / +25% / +35% kedatangan (dibatasi kursi) | Rp6rb / 12rb / 20rb | Rp60rb / 120rb / 200rb |
| Asisten Produksi | memeriksa gudang tiap 4 / 2 / 1 jam game | Rp5rb / 9rb / 15rb | Rp50rb / 90rb / 150rb |

Pemeriksaan: gaji Asisten Promosi selalu < tambahan laba terendah di tabel 1C (Pemula Rp6rb vs ≥ Rp15,9rb; Ahli
Rp20rb vs ≥ Rp37rb), jadi tidak pernah rugi bila kursi cukup. Tiga Pemula sekaligus = Rp16rb/hari ≈ 17% laba angkringan
baru (Rp96rb) — terjangkau tapi terasa. Offline 8 jam nyata = 32 hari game = gaji Rp160rb–Rp640rb per pegawai.

Catatan Asisten Produksi: anggaran belanja selalu ditentukan pemain; tingkat pegawai hanya mengubah **seberapa sering**
ia memeriksa (makin jarang = makin besar risiko bangunan berhenti karena bahan habis atau barang terlambat dijual).

Kandidat: 3 per spesialisasi, berganti setiap hari game, dihitung dari (ID room, pemain, hari) → tanpa tulis database.
Peluang tingkat 60% Pemula / 30% Terampil / 10% Ahli, dengan jaminan minimal satu Pemula per spesialisasi.
Gaji tidak terbayar: pegawai berhenti bekerja (mogok) sampai saldo cukup; tertunggak 3 hari game berturut-turut → keluar.

## 4. Keputusan yang masih terbuka

1. Setuju angka di §3 sebagai nilai awal config?
2. T5 (peternakan ayam) disetel sekarang atau dicatat untuk nanti?
3. T1 (pajak offline > 7 hari tidak ditagih): diperbaiki bersama M14 (gaji memakai mekanisme yang sama) — usulan: ya,
   tagihan dikejar bertahap seperti penjualan.
4. Keputusan audit §11 no. 3–7 (konstruksi tidak dijual, kelompok tidak beli lahan, asisten masak "Gudang saja",
   1 pegawai per spesialisasi, manajemen gudang = jeda + jual kelebihan yang diizinkan + peringatan).

Setelah disetujui, **M12 (Penghancuran bangunan)** bisa dimulai.
