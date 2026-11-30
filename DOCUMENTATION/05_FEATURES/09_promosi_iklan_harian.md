# Promosi (Iklan Harian dalam Game)

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Pemain bisa membayar promosi satu hari (5 pilihan) untuk menarik lebih banyak pelanggan. Ini **berbeda** dari sistem billboard iklan sungguhan (fitur 23). Beberapa promosi sekaligus hasilnya makin berkurang.

## 2. Cara pemain menggunakannya

Buka **Promosi** saat persiapan, pilih iklan, bisa dibatalkan sebelum buka (uang kembali penuh).

## 3. Cara kerja di dalam kode (penjelasan teknis)

`buyAd()`/`cancelAd()` (AdvertisingSystem.ts:63/75) mencatat id di `ledger.ads` dan biaya di `ledger.promotionCost`. `activeAdEffect()` (baris 51) menjumlahkan efek dengan penurunan bertingkat (×0,7). Efek dibaca oleh `modifiersOf()` di SalesSimulation.

## 5. Data yang dipakai & dihasilkan

`advertising.json` (5 iklan), `ledger.ads`, `ledger.promotionCost`.

## 6. Hubungan dengan sistem lain

Permintaan/Simulasi penjualan, Laporan hari.

## 7. UI & aset terkait

`PromoPanel` (screenshot `panel_promosi_*.png`).

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Membeli saat bukan persiapan / uang kurang → ditolak.

## 9. Potensi bug & risiko perubahan

Rendah; data-driven.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/AdvertisingSystem.ts` | 84 | — | GameActions, SalesSimulation, DaySummary, GuidePanel, HistoryPanel, PromoPanel, dayClose.test |
| `src/ui/PromoPanel.ts` | 101 | — | AngkringanScene |
| `src/data/advertising.json` | — | data/aset (lihat 09/08) | — |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `parseAds()` | `src/systems/AdvertisingSystem.ts`:26 | — |
| `adById()` | `src/systems/AdvertisingSystem.ts`:41 | — |
| `activeAdEffect()` | `src/systems/AdvertisingSystem.ts`:51 | Total efek iklan aktif. Beberapa iklan sekaligus memberi hasil yang makin berkurang (iklan ke-2 70%, ke-3 49%, …) agar tidak bisa menumpuk tanpa batas. |
| `buyAd()` | `src/systems/AdvertisingSystem.ts`:63 | — |
| `cancelAd()` | `src/systems/AdvertisingSystem.ts`:75 | Batalkan iklan sebelum buka (uang kembali penuh). |
| `PromoPanel.constructor()` | `src/ui/PromoPanel.ts`:29 | — |
| `PromoPanel.open()` | `src/ui/PromoPanel.ts`:31 | — |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.buyAd()` | src/systems/GameActions.ts:218 | `pasang-iklan` |
| `ctx.actions.cancelAd()` | src/systems/GameActions.ts:222 | `batal-iklan` |

### Event di file fitur

- on `state:changed` — `src/ui/PromoPanel.ts`:51

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
