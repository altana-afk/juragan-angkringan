# Tutup Hari, Laporan Keuangan, Popularitas & Bangkrut

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Setelah jam tutup, game "tutup buku": menagih biaya operasional (sewa lokasi), menghitung laba-rugi, menaikkan/menurunkan popularitas dan loyalitas pelanggan, mencatat stok yang akan basi, lalu menampilkan laporan. Jika kas minus 3 hari berturut-turut, usaha bangkrut dan permainan selesai.

## 2. Cara pemain menggunakannya

Ringkasan hari muncul otomatis setelah berjualan. Tekan lanjut untuk memulai hari berikutnya. Statistik & riwayat bisa dilihat di panel Statistik.

## 3. Cara kerja di dalam kode (penjelasan teknis)

`closeDay(draft, catalog)` (src/systems/DayCloseSystem.ts:37) dipanggil dari `GameActions.finishSelling()` dalam transaksi `tutup`. Urutannya (sesuai kode):
1. `finishOnlineDay` (selesaikan pesanan online), `odgjLeaves`, ormas menagih bila masih ada.
2. Biaya operasional = `rent` lokasi (atau `dailyOperationalCost` 10.000) + biaya event → dikurangi dari kas.
3. `popularityDelta()` (PopularitySystem.ts:40, dibatasi ±6/hari) + efek ulasan `reviewDelta()` → popularitas baru.
4. `closeOnlineDay` (gaji kurir, rating), `closeBranches` (penjualan cabang di latar belakang), `processBankAtClose` (bunga, jatuh tempo, pencairan otomatis bila kas minus).
5. `nextLoyalty()` → loyalitas baru.
6. Susun `DayReport` (arus kas: penjualan − belanja − promosi − operasional + bank − pinjaman − pindah − keamanan ± online ± cabang; laba kotor = penjualan − HPP).
7. `debtDays` bertambah bila kas < 0; `>= BANKRUPT_AFTER_DAYS` (3) → `bankrupt = true`.
8. Laporan disimpan ke `lastReport` & `history` (maks `HISTORY_LIMIT`).
Setelah itu `AngkringanScene` menampilkan `showDaySummary` (dari event `sales:ended`), dan bila `bankrupt` menjadi true, `showBankrupt`.

## 4. Alur dari awal sampai akhir

```mermaid
flowchart TD
A[Simulasi selesai] --> B[GameActions.finishSelling]
B --> C[phase=evaluasi, jam=02.00]
C --> D[closeDay]
D --> D1[selesaikan online, ODGJ, ormas]
D1 --> D2[potong operasional]
D2 --> D3[popularitas & ulasan]
D3 --> D4[online, cabang, bank]
D4 --> D5[loyalitas, DayReport]
D5 --> D6{kas < 0 ?}
D6 -->|3 hari beruntun| BK[bankrupt=true -> layar Bangkrut]
D6 -->|tidak| E[lastReport + history]
E --> F[DaySummary] --> G[startNextDay: buang basi, cuaca, event, hari+1]
```

## 5. Data yang dipakai & dihasilkan

Membaca `ledger` hari itu. Menulis `player.popularity`, `player.loyalty`, `player.money`, `debtDays`, `bankrupt`, `lastReport`, `history`, `stats.perfectDays`.

## 6. Hubungan dengan sistem lain

Hampir semua sistem ekonomi bermuara di sini: Penjualan, Pesanan online, Cabang, Bank, Tantangan, Event, Lokasi, Iklan. Pencapaian diperiksa sesudahnya oleh GameContext.

## 7. UI & aset terkait

`DaySummary` (sheet laporan, `.sheet-report`), `HistoryPanel`/`StatsPanel`, `DayCard` (kartu "Hari N" saat hari baru), `Bankrupt`.

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Jika game ditutup setelah tutup hari tetapi sebelum lanjut, fase tersimpan `evaluasi` dan ringkasan ditampilkan lagi saat dimuat (AngkringanScene.ts:~218).

## 9. Potensi bug & risiko perubahan

Rumus `netProfit` menjumlahkan banyak sumber; menambah sumber uang baru wajib ikut dicatat di `ledger` dan rumus ini agar laporan tetap cocok dengan kas.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/DayCloseSystem.ts` | 166 | — | GameActions, DaySummary, GuidePanel, branches.test, challenges.test, dayClose.test, history.test, onlineOrders.test, progression.test, saveSystem.extra.test (+2) |
| `src/systems/PopularitySystem.ts` | 57 | — | ChallengeEventSystem, DayCloseSystem, OnlineOrderSystem, DaySummary, HUD, StatsPanel, dayClose.test, popularity.test |
| `src/config/balanceConfig.ts` | 49 | — | GameState, PopularitySystem, StorySystem, GuidePanel, HUD, HistoryPanel, gameStore.test, popularity.test |
| `src/ui/DaySummary.ts` | 228 | — | AngkringanScene, StatsPanel |
| `src/ui/HistoryPanel.ts` | 458 | — | StatsPanel |
| `src/ui/StatsPanel.ts` | 107 | — | AngkringanScene |
| `src/ui/Bankrupt.ts` | 31 | — | AngkringanScene |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `closeDay()` | `src/systems/DayCloseSystem.ts`:37 | — |
| `clampPopularity()` | `src/systems/PopularitySystem.ts`:8 | Sistem popularitas. Stage 1: penentuan tingkatan untuk HUD. Stage 4 menambahkan formula naik/turun berdasarkan kepuasan pelanggan. |
| `getPopularityTier()` | `src/systems/PopularitySystem.ts`:12 | — |
| `popularityDelta()` | `src/systems/PopularitySystem.ts`:40 | Perubahan popularitas harian. - Naik: rombongan terlayani, terlayani sebagian, sangat puas (rekomendasi dari mulut ke mulut). - Turun: pergi tanpa membeli, pergi karena p |
| `nextLoyalty()` | `src/systems/PopularitySystem.ts`:52 | Loyalitas bergerak perlahan ke arah rata-rata kepuasan hari ini (dibobot proporsi pelanggan terlayani). |
| `storyReminder()` | `src/ui/DaySummary.ts`:20 | Pengingat kabar kampung di laporan harian (kabar penting yang belum dibaca / keputusan menunggu). |
| `showDaySummary()` | `src/ui/DaySummary.ts`:46 | Laporan keuangan harian setelah angkringan tutup, dengan tombol lanjut ke hari berikutnya. |
| `renderReport()` | `src/ui/DaySummary.ts`:77 | — |
| `renderHistory()` | `src/ui/HistoryPanel.ts`:50 | Riwayat penjualan 60 hari (tab di panel Statistik), tiga lapis supaya layar ponsel tidak ramai: ringkasan 3 angka → grafik batang + daftar hari (satu baris per hari) → de |
| `showStats()` | `src/ui/StatsPanel.ts`:36 | Panel Statistik: tren 14 hari terakhir, total sepanjang permainan, dan laporan hari terakhir. |
| `showBankrupt()` | `src/ui/Bankrupt.ts`:8 | Layar akhir saat usaha bangkrut (kas minus 3 hari berturut-turut). |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.finishSelling()` | src/systems/GameActions.ts:204 | `tutup` |

### Event di file fitur

- emit `ui:open-panel` — `src/ui/DaySummary.ts`:39
- addEventListener `keydown` — `src/ui/HistoryPanel.ts`:187
- removeEventListener `change` — `src/ui/HistoryPanel.ts`:206
- addEventListener `change` — `src/ui/HistoryPanel.ts`:208
- emit `game:return-to-menu` — `src/ui/Bankrupt.ts`:27

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
