# Upgrade Usaha

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Upgrade adalah barang/perbaikan permanen (kursi tambahan, kompor, gudang lebih besar, kucing peliharaan, dll.) yang dibeli dengan uang. Banyak upgrade juga memunculkan objek baru di peta.

## 2. Cara pemain menggunakannya

Buka **Upgrade** saat persiapan, beli upgrade yang syaratnya terpenuhi.

## 3. Cara kerja di dalam kode (penjelasan teknis)

`upgrades.json` (36 upgrade) divalidasi `parseUpgrades()`. `buyUpgrade()` (UpgradeSystem.ts:136) memeriksa `upgradeBlockers()` lalu menambah id ke `state.upgrades`. `totalEffects()` (baris 106) menjumlahkan efek semua upgrade (dipakai kapasitas gudang, porsi masak, kursi, pesanan online, dll.). Setelah membeli, `world:rebuild {inPlace:true}` membangun ulang objek peta tanpa memuat ulang scene (`AngkringanScene.rebuildWorldInPlace`). Objek peta bisa diberi syarat upgrade (`activeObjects()` di MapData.ts).

## 5. Data yang dipakai & dihasilkan

`state.upgrades: string[]` (urutan pembelian menentukan varian yang menang).

## 6. Hubungan dengan sistem lain

Ekonomi, Memasak, Penjualan (kursi/antrean `activeAnchors`), Pesanan online, Tantangan (kucing peliharaan), Dunia (objek & varian).

## 7. UI & aset terkait

`UpgradePanel` (screenshot `panel_upgrade_*.png`).

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Uang kurang / syarat belum terpenuhi / sudah dimiliki → pesan penolakan.

## 9. Potensi bug & risiko perubahan

Menghapus id upgrade yang sudah ada di save → save lama gagal validasi.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/UpgradeSystem.ts` | 173 | — | AchievementSystem, BankSystem, BranchOnlineSystem, BranchSystem, ChallengeEventSystem, CookingSystem, CourierSystem, DemandSystem, EconomySystem, GameActions (+13) |
| `src/ui/UpgradePanel.ts` | 104 | — | AngkringanScene |
| `src/data/upgrades.json` | — | data/aset (lihat 09/08) | — |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `parseUpgrades()` | `src/systems/UpgradeSystem.ts`:78 | — |
| `upgradeById()` | `src/systems/UpgradeSystem.ts`:95 | — |
| `totalEffects()` | `src/systems/UpgradeSystem.ts`:106 | Jumlahkan efek semua upgrade yang dimiliki (urutan pembelian menentukan varian yang menang). |
| `effectsOf()` | `src/systems/UpgradeSystem.ts`:123 | — |
| `upgradeBlockers()` | `src/systems/UpgradeSystem.ts`:126 | Alasan upgrade belum bisa dibeli (kosong = bisa). |
| `buyUpgrade()` | `src/systems/UpgradeSystem.ts`:136 | — |
| `describeEffects()` | `src/systems/UpgradeSystem.ts`:148 | Ringkas efek upgrade untuk ditampilkan. |
| `UpgradePanel.constructor()` | `src/ui/UpgradePanel.ts`:19 | — |
| `UpgradePanel.open()` | `src/ui/UpgradePanel.ts`:21 | — |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.buyUpgrade()` | src/systems/GameActions.ts:499 | `beli-upgrade` |

### Event di file fitur

- on `state:changed` — `src/ui/UpgradePanel.ts`:42
- emit `world:rebuild` — `src/ui/UpgradePanel.ts`:76

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
