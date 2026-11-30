# Inventaris, Kedaluwarsa & Gudang

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Game mencatat setiap bahan dan makanan matang dalam "kelompok stok" (batch). Setiap batch punya jumlah, tanggal basi, dan harga modal. Saat dipakai atau dijual, yang paling cepat basi diambil duluan (aturan FEFO — *First Expired, First Out*). Bahan mentah dan makanan matang disimpan terpisah, sehingga bahan mentah tidak bisa dijual langsung.

## 2. Cara pemain menggunakannya

Papan **Siap Dijual** (kiri atas) menunjukkan stok produk matang. Panel **Gudang** (dibuka dari Usaha atau dari Belanja saat penuh) menampilkan isi gudang bahan dan memungkinkan membuang bahan untuk memberi ruang.

## 3. Cara kerja di dalam kode (penjelasan teknis)

- `addStock()` (src/systems/InventorySystem.ts:27) menggabungkan batch dengan kedaluwarsa & modal sama dan menjaga urutan dari yang tercepat basi.
- `consumeStock()` (InventorySystem.ts:45) mengambil stok FEFO; bila kurang ia melempar error **tanpa** mengubah apa pun, dan mengembalikan total modal terpakai (dasar HPP).
- `removeExpired()` (InventorySystem.ts:66) dipanggil oleh `GameActions.startNextDay()` untuk membuang stok basi saat ganti hari.
- `discardIngredient()` (src/systems/StorageSystem.ts:18) membuang bahan (yang paling cepat basi dulu) tanpa pengembalian uang; dipanggil lewat `ctx.actions.discardIngredient()`.
- `StockBoard` (src/ui/StockBoard.ts) mendengarkan `state:changed` untuk menggambar ulang daftar produk; status buka/tutupnya disimpan di LocalStorage `juragan-angkringan:stockboard-collapsed`.

## 5. Data yang dipakai & dihasilkan

`state.inventory.ingredients` dan `state.inventory.products`: `Record<id, StockBatch[]>`; `StockBatch = {qty, expiresDay|null, unitCost}` (src/core/GameState.ts:34).

## 6. Hubungan dengan sistem lain

Dipakai oleh Belanja (tambah bahan), Memasak (ambil bahan, tambah produk), Penjualan (ambil produk), Pesanan online & Cabang (ambil produk), Tantangan (kucing mengambil porsi), Tutup hari (proyeksi stok basi). `InventorySystem.ts` diimpor oleh 42 file — salah satu modul paling sentral.

## 7. UI & aset terkait

`StockBoard` (anak dari `ui.root`, posisi kiri-atas: `.stock-board` di main.css baris ~1570, `top: calc(var(--safe-top) + 70px)`), `StoragePanel` (sheet modal).

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Stok tidak pernah negatif: `consumeStock` melempar error sebelum mengubah data dan `validateState` memeriksa batch (`validateBatches`, GameState.ts:662).

## 9. Potensi bug & risiko perubahan

Mengubah urutan batch/FEFO berdampak ke HPP di laporan, kedaluwarsa, dan banyak test. Ubah hanya bersama `tests/` terkait (`npm test`).

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/InventorySystem.ts` | 82 | — | BranchOnlineSystem, BranchStatusSystem, BranchSupplySystem, BranchSystem, ChallengeEventSystem, CookingSystem, DayCloseSystem, EconomySystem, EventSystem, GameActions (+31) |
| `src/systems/StorageSystem.ts` | 36 | — | GameActions, StoragePanel, stockAndParty.test |
| `src/ui/StoragePanel.ts` | 162 | — | AngkringanScene |
| `src/ui/StockBoard.ts` | 148 | — | AngkringanScene, stockAndParty.test |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `totalQty()` | `src/systems/InventorySystem.ts`:13 | — |
| `nearestExpiry()` | `src/systems/InventorySystem.ts`:18 | Hari kedaluwarsa terdekat, atau null jika stok awet / kosong. |
| `addStock()` | `src/systems/InventorySystem.ts`:27 | Tambah stok. Batch dengan kedaluwarsa & modal sama digabung; urutan dijaga dari yang tercepat kedaluwarsa. |
| `consumeStock()` | `src/systems/InventorySystem.ts`:45 | Ambil stok sebanyak qty (FEFO). Melempar error tanpa mengubah apa pun jika stok kurang. Mengembalikan total modal dari stok yang terpakai. |
| `removeExpired()` | `src/systems/InventorySystem.ts`:66 | Buang stok yang kedaluwarsa sebelum `day`. Mengembalikan jumlah & nilai modal yang terbuang per id. |
| `discardIngredient()` | `src/systems/StorageSystem.ts`:18 | Buang/kurangi stok bahan di gudang (yang paling cepat basi dibuang lebih dulu) untuk memberi ruang bahan lain. Tidak ada pengembalian uang. Tidak bisa saat evaluasi. |
| `recipesUsing()` | `src/systems/StorageSystem.ts`:33 | Resep terbuka yang memakai bahan ini (untuk info gudang). |
| `batchSummary()` | `src/ui/StoragePanel.ts`:13 | Rincian umur stok: "4 basi hari ini · 8 sampai Hari 5 · 10 awet". |
| `StoragePanel.constructor()` | `src/ui/StoragePanel.ts`:41 | — |
| `StoragePanel.isOpen()` | `src/ui/StoragePanel.ts`:43 | — |
| `StoragePanel.open()` | `src/ui/StoragePanel.ts`:47 | — |
| `boardItems()` | `src/ui/StockBoard.ts`:25 | Daftar menu siap jual hari ini: produk yang punya stok, ATAU sudah dimasak/terjual hari ini. Produk yang habis tetap tampil dengan jumlah 0 (mis. "Nasi goreng × 0"). Urut |
| `StockBoard.constructor()` | `src/ui/StockBoard.ts`:48 | — |
| `StockBoard.destroy()` | `src/ui/StockBoard.ts`:133 | — |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.startSelling()` | src/systems/GameActions.ts:125 | `mulai-jualan` |
| `ctx.actions.startNextDay()` | src/systems/GameActions.ts:230 | `hari-baru` |
| `ctx.actions.discardIngredient()` | src/systems/GameActions.ts:491 | `buang-bahan` |

### Event di file fitur

- on `state:changed` — `src/ui/StoragePanel.ts`:74
- emit `ui:open-panel` — `src/ui/StockBoard.ts`:61
- on `state:changed` — `src/ui/StockBoard.ts`:70

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
