# Monthly Pass (0.27.0)

## 1. Ringkasan

- Season **30 hari** waktu server UTC, ditampilkan dalam WIB. Season 1 mulai **1 Jan 2027 00:00 WIB**
  (`MONTHLY_SEASON.epochMs`), season berikutnya langsung menyusul.
- **60 level**, dua jalur hadiah: **Free Track** (semua akun) dan **Paid Track** (Monthly Pass Rp129.000 via QRIS,
  berlaku satu season, tidak diperpanjang otomatis).
- **Wajib login** (K2): poin, klaim, dan kepemilikan disimpan dan diperiksa di server.
- Hadiah yang belum diklaim masih bisa diklaim **30 hari** setelah season berakhir, lewat **Kotak Surat** (0.29.0,
  sebelumnya 7 hari di panel ini). Lihat [`KOTAK-SURAT-REDEEM.md`](KOTAK-SURAT-REDEEM.md).
- Membeli Paid di tengah season membuka semua hadiah Paid di level yang sudah dicapai (retroaktif).

## 2. Sumber poin

Poin diberikan **sekali per hari game yang selesai** (tutup hari → laporan evaluasi) lewat ID unik
`runId:hari` (`settlementId`). `runId` dibuat baru setiap permainan baru dimulai (save v17), jadi mengulang hari yang
sama tidak memberi poin dua kali.

Rumus (`src/premium/monthly.ts`, `pointsFor`), angka di `MONTHLY_POINTS`:

```
pendapatan = min(24, round(6 × log2(1 + pendapatan / 100.000)))
laba       = min(20, round(5 × log2(1 + max(0, laba bersih) / 50.000)))
kepuasan   = round(16 × (kepuasan − 40) / 60)   (0 bila ≤ 40)
total      = min(60, pendapatan + laba + kepuasan)
```

Logaritma membuat pemain baru tetap dapat poin berarti dan pemain kaya tidak melesat jauh.

**Batas anti-farming (server):** maks. **8 hari game berpoin per hari WIB**, jeda minimum 60 detik antar penutupan
yang dihitung, save yang terdeteksi diubah (`tampered`) tercatat dengan 0 poin, dan ID yang sama dikirim ulang
dibalas `duplicate`.

## 3. Kurva level

Naik ke level L butuh `100 + 3 × (L − 1)` poin (`MONTHLY_LEVELS`). Total level 60 = **11.310 poin**.

## 4. Hasil simulasi (bot game asli, `tools/monthly-pass-sim`, 120 hari game)

| Pola dalam 30 hari | Mulai baru (gratis) | Pemain lama / premium |
| --- | --- | --- |
| Jarang (10 hari, 2 hari game) | Lv 5 | Lv 10 |
| Santai (15 hari, 3 hari game) | Lv 12 | Lv 20 |
| Rutin (22 hari, 5 hari game) | Lv 34 | Lv 40 |
| Konsisten (28 hari, 8 hari game) | Lv 56 | Lv 60 |
| Hardcore (dibatasi 8/hari) | Lv 60 | Lv 60 |

Pemain konsisten mencapai level 60 menjelang akhir season, pemain rutin level tinggi, pemain santai tetap maju.
Booster dan pembelian premium hanya sedikit mempercepat (poin cepat jenuh di batas harian), sehingga Monthly Pass tidak
menjadi "bayar untuk menang". Ulangi simulasi: `npx vitest run -c tools/monthly-pass-sim/vitest.config.ts --root .`
(data bot disimpan di `bot-data.json`; hapus untuk menjalankan bot lagi). Hasil: `tools/monthly-pass-sim/hasil.md`.

## 5. Hadiah (`src/config/monthlyPassConfig.ts`)

- **Free (60):** uang kas Rp15rb–95rb, diamond 10–30, Booster Pass 1 hari, paket bahan biasa, Lucky Box (Lv 10 & 40),
  Voucher Upgrade (Lv 20 & 50), Lucky Box Spesial di Lv 60.
- **Paid (60):** kas Rp50rb–200rb, diamond 30–80, Booster Pass 1 hari, Paket Bahan Eksklusif, Lucky Box Premium
  (Lv 10, 20, 40), Voucher Upgrade (Lv 7, 22, 37), Voucher Ekspansi Cabang (Lv 15 & 45), **tema eksklusif** Senja Kopi
  (Lv 30) & Malam Hujan (Lv 60), **Lencana Juragan Bulanan** (Lv 50).
- Tidak ada slot kosong; test memeriksa 60 + 60 hadiah.
- Hadiah khusus tiap season (mis. tema baru) diatur di `src/config/monthlySeasons.ts`; panduan: [`HADIAH-SEASON.md`](HADIAH-SEASON.md).
- Tema eksklusif bertanda `rewardOnly`: tampil di Toko Premium sebagai "Hadiah eksklusif Monthly Pass" dan tidak bisa
  dibeli (server menolak pesanannya).

Item baru: Lucky Box Premium, Paket Bahan Eksklusif (2× paket biasa + ayam, ati ampela, usus, kopi, susu),
Voucher Upgrade (−25%, maks. Rp600rb), Voucher Ekspansi Cabang (−30%, maks. Rp1,5jt). Voucher dipakai dengan
mencentang "Pakai voucher" di menu Upgrade / saat membuka cabang.

## 6. Klaim

Status per hadiah: **terkunci** (level belum cukup / Paid belum dimiliki), **bisa diklaim**, **sudah diklaim**.
Klaim = operasi akun `{type:'mp_claim', season, level, track}` dengan kunci idempotensi. Server membaca status season
dari database, menjalankan `claimProblem` lalu memberi hadiah dan mencatat `mp_claims` (kunci utama
uid+season+level+track) dalam satu transaksi, sehingga klaim ganda mustahil. Tema masuk tabel kepemilikan.
"Klaim semua" mengirim klaim satu per satu dan berhenti di kesalahan pertama.

## 7. Server

Migrasi `server/payments/migrations/0004_monthly_pass.sql`:

| Tabel | Isi |
| --- | --- |
| `mp_seasons` | Season yang pernah aktif + versi konfigurasi |
| `mp_progress` | Total poin per akun per season |
| `mp_settlements` | Setiap penutupan hari (angka asli, poin, status), unik per uid + ID |
| `mp_claims` | Hadiah yang sudah diklaim |

API (butuh token Firebase, dibatasi rate limit):

- `GET /v1/monthly` → season berjalan, season sebelumnya (masa klaim), hitungan hari ini, lencana.
- `POST /v1/monthly/settle` `{id, day, revenue, netProfit, satisfaction, tampered}` →
  `counted | duplicate | capped | tampered | no_season` + tampilan terbaru.
- Klaim lewat `POST /v1/account/op` (operasi `mp_claim`).
- Pembelian: pesanan `monthly_pass` hanya selama season berjalan; kepemilikan disimpan sebagai
  `monthly_pass:<season>` sesuai waktu pesanan dibuat.

Game mengantre penutupan hari (`AccountCache.settlements`, maks. 20) bila offline dan mengirimnya saat terhubung.

## 8. UI

Dibuka dari tombol **Monthly Pass** di Diamond Shop (titik merah bila ada hadiah) dan dari tab Monthly Pass di Toko
Premium. Isi: season & hitung mundur (WIB), lencana level + bar progres + hitungan hari ini, banner Paid / tombol
beli, tautan "Hadiah season lalu ada di Kotak Surat" (0.29.0; panel tidak lagi menampilkan season lalu), tombol lompat level, track horizontal 60 kolom (Free di atas, Paid di bawah),
"Klaim semua". Tamu melihat ajakan masuk akun. Ponsel: kolom 96px, geser horizontal dengan snap; desktop: panel
lebih lebar, kolom 112px. Animasi klaim mati bila "kurangi gerakan" aktif.

## 9. Batasan

- Angka penjualan dihitung di browser. Server mencegah duplikasi dan membatasi poin per hari, tetapi tidak bisa
  membuktikan angka laporan asli. Save yang terdeteksi diubah tidak mendapat poin.
- Tabel `mp_settlements` tumbuh terus; pertimbangkan membersihkan data season > 3 bulan.
- Season pertama baru mulai 1 Jan 2027; sebelum itu panel menampilkan "Season pertama belum dimulai".
