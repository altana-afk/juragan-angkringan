# Belanja Bahan & Ekonomi Harga

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Pemain membeli bahan mentah (beras, telur, tempe, gula, dll.) dengan uang kas. Harga bahan berubah sedikit setiap hari: naik pelan karena inflasi dan naik-turun kecil secara acak tapi selalu sama untuk hari yang sama. Bahan yang dibeli masuk gudang dan baru bisa dijual setelah dimasak.

## 2. Cara pemain menggunakannya

Saat fase **Persiapan**, tekan tombol **Belanja** di bar bawah. Pilih jumlah kemasan tiap bahan dengan tombol −/+, lihat total belanja di bagian bawah, lalu tekan tombol beli. Panel Belanja hanya bisa dibuka saat fase persiapan (`AngkringanScene` baris 145: `if (phase === 'persiapan') shop.open()`).

## 3. Cara kerja di dalam kode (penjelasan teknis)

1. `ShopPanel` (src/ui/ShopPanel.ts) menampilkan daftar bahan dari `ctx.catalog` dan harga hari ini dari `ingredientPrice()` (src/systems/EconomySystem.ts:16). Harga dihitung deterministik dari hari + id bahan (inflasi `dailyInflation` 0,4%/hari dan ayunan `priceSwing` 8% di `src/config/economyConfig.ts`), lalu dikali faktor lokasi & event lewat `buyPriceFactor()` (src/systems/EventSystem.ts:49).
2. Saat tombol beli ditekan, panel memanggil `ctx.actions.buyIngredients(cart)` (src/systems/GameActions.ts:112).
3. `GameActions.run('beli-bahan', …)` membuka transaksi `GameStore.update()`. Di dalamnya `applyPurchase()` (EconomySystem.ts:89) menghitung total (`quotePurchase`), menolak bila uang kurang atau gudang penuh dengan melempar `GameRuleError`, lalu mengurangi `player.money`, menambah stok bahan lewat `addStock()` (InventorySystem) dengan modal per satuan, dan mencatat `ledger.purchaseTotal`.
4. Jika berhasil, store memancarkan event `state:changed` (reason `beli-bahan`) sehingga HUD (uang), StockBoard, dan autosave bereaksi. Pesan hasil dikembalikan ke panel sebagai `{ok, message}` dan ditampilkan sebagai toast.

## 4. Alur dari awal sampai akhir

```mermaid
flowchart TD
A[Pemain tekan Beli di ShopPanel] --> B[ctx.actions.buyIngredients cart]
B --> C[GameActions.run 'beli-bahan']
C --> D[GameStore.update: salin state]
D --> E[applyPurchase: quotePurchase]
E -->|uang/gudang kurang| X[GameRuleError: state tidak berubah, pesan error]
E -->|cukup| F[kurangi money, addStock bahan, catat ledger]
F --> G[validateState]
G --> H[emit state:changed]
H --> I[HUD uang, StockBoard, autosave 1,5 dtk, cek pencapaian]
```

## 5. Data yang dipakai & dihasilkan

- **Membaca:** `src/data/ingredients.json` (31 bahan: `basePrice`, `packSize`, `shelfLifeDays`, `icon`), `ECONOMY_CONFIG`, `state.calendar.day`, `state.mapId`, `state.event`, kapasitas gudang (`storageCapacity()`, dasar `BASE_STORAGE` + upgrade).
- **Mengubah:** `player.money`, `inventory.ingredients[id]` (batch `{qty, expiresDay, unitCost}`), `ledger.purchaseTotal`, `stats.totalPurchases`.

## 6. Hubungan dengan sistem lain

Inventaris (penyimpanan batch FEFO), Lokasi & Event (pengali harga), Upgrade (kapasitas gudang), Cerita (flag `story.flags.pasar` saat belanja di peta pasar — GameActions.ts:115), Tutorial (langkah 1 "Belanja bahan").

## 7. UI & aset terkait

`ShopPanel` (sheet modal), ikon bahan digambar prosedural oleh `src/ui/itemIcon.ts` → `src/graphics/art/itemIcons.ts` dari field `icon` di JSON. Bila gudang penuh, Belanja bisa membuka Gudang (`ui:open-panel {panel:"storage"}`). Saat ditutup, panel memancarkan `ui:panel-closed {panel:"shop"}`.

## 8. Kondisi normal, kondisi gagal, dan pengecualian

- Uang kurang / melebihi `maxPacksPerLine` (50 kemasan) / gudang penuh → `GameRuleError`, state tidak berubah sama sekali (transaksi atomik).
- Baris dengan 0 kemasan diabaikan oleh `quotePurchase`.
- Usaha bangkrut → semua aksi ditolak di `GameActions.run`.

## 9. Potensi bug & risiko perubahan

- Mengubah rumus `ingredientPrice` mengubah harga **save lama** juga (harga dihitung ulang dari hari, tidak disimpan) dan dapat memengaruhi test ekonomi.
- Menghapus bahan dari `ingredients.json` yang masih ada di save akan membuat `validateState` menolak save lama — butuh migrasi di `SaveSystem.ts`.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/EconomySystem.ts` | 115 | — | GameActions, RecipeSystem, GuidePanel, ShopPanel, StockBoard, StoragePanel, UpgradePanel, cooking.test, economy.test, bot (+5) |
| `src/systems/EventSystem.ts` | 93 | — | BranchSystem, DayCloseSystem, EconomySystem, GameActions, LocationSystem, ShopPanel, branchLocation.test, v08.test, v10.test |
| `src/config/economyConfig.ts` | 18 | Konfigurasi ekonomi. Harga dasar bahan & harga jual resep ada di src/data/ingredients.json dan src/data/recipes.json. | GameState, DayCloseSystem, EconomySystem, GuidePanel, ShopPanel, gameStore.test |
| `src/ui/ShopPanel.ts` | 392 | — | AngkringanScene, KitchenPanel |
| `src/ui/ProductSearch.ts` | 96 | — | BranchPanel, KitchenPanel, OnlineOrderPanel, StockBoard |
| `src/data/ingredients.json` | — | data/aset (lihat 09/08) | — |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `ingredientPrice()` | `src/systems/EconomySystem.ts`:16 | Ekonomi belanja: harga bahan yang bergerak bertahap per hari dan transaksi pembelian. Harga deterministik (hari + id bahan) agar bisa diuji dan tidak berubah saat game di |
| `priceTrend()` | `src/systems/EconomySystem.ts`:29 | — |
| `unitCostOn()` | `src/systems/EconomySystem.ts`:37 | Modal per satuan stok (Rupiah) jika dibeli pada hari tertentu. |
| `storageCapacity()` | `src/systems/EconomySystem.ts`:63 | — |
| `storedUnits()` | `src/systems/EconomySystem.ts`:67 | — |
| `quotePurchase()` | `src/systems/EconomySystem.ts`:72 | Hitung total belanja (baris dengan 0 kemasan diabaikan). |
| `applyPurchase()` | `src/systems/EconomySystem.ts`:89 | Terapkan pembelian pada draft state: kurangi uang, tambah stok bahan, catat di buku harian. Melempar GameRuleError (tanpa mengubah state) jika keranjang kosong atau uang  |
| `eligibleEvents()` | `src/systems/EventSystem.ts`:10 | Event yang mungkin muncul di lokasi & tanggal ini. |
| `rollEvent()` | `src/systems/EventSystem.ts`:19 | Event acak hari ini — deterministik dari hari & lokasi (memuat ulang game tidak mengubahnya). Hari 1 tanpa event. Pesanan borongan memilih menu makanan yang sudah terbuka |
| `eventPriceMultipliers()` | `src/systems/EventSystem.ts`:44 | Pengali harga bahan karena event hari ini. |
| `buyPriceFactor()` | `src/systems/EventSystem.ts`:49 | Pengali harga satu bahan: lokasi (mis. dekat pasar lebih murah) × event hari ini. |
| `deliverBulkOrder()` | `src/systems/EventSystem.ts`:64 | Kirim pesanan borongan saat warung dibuka: jika stok cukup, porsi diambil & dibayar (harga khusus). Jika kurang, pesanan batal dan popularitas turun sedikit. |
| `reviewDelta()` | `src/systems/EventSystem.ts`:88 | Efek ulasan food vlogger saat tutup (perubahan popularitas). |
| `expiryText()` | `src/ui/ShopPanel.ts`:17 | Teks umur stok: "awet", "basi akhir hari ini", "sampai Hari 5". |
| `shopCategory()` | `src/ui/ShopPanel.ts`:46 | — |
| `ShopPanel.constructor()` | `src/ui/ShopPanel.ts`:108 | — |
| `ShopPanel.isOpen()` | `src/ui/ShopPanel.ts`:128 | — |
| `ShopPanel.open()` | `src/ui/ShopPanel.ts`:132 | — |
| `ShopPanel.close()` | `src/ui/ShopPanel.ts`:207 | — |
| `normalizeQuery()` | `src/ui/ProductSearch.ts`:4 | — |
| `ProductSearch.constructor()` | `src/ui/ProductSearch.ts`:26 | — |
| `ProductSearch.apply()` | `src/ui/ProductSearch.ts`:56 | Kontainer yang disaring; panggil lagi setiap kali isi kontainer di-render ulang. |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.buyIngredients()` | src/systems/GameActions.ts:112 | `beli-bahan` |
| `ctx.actions.startSelling()` | src/systems/GameActions.ts:125 | `mulai-jualan` |
| `ctx.actions.startNextDay()` | src/systems/GameActions.ts:230 | `hari-baru` |

### Event di file fitur

- addEventListener `click` — `src/ui/ShopPanel.ts`:112
- addEventListener `input` — `src/ui/ShopPanel.ts`:113
- addEventListener `keydown` — `src/ui/ShopPanel.ts`:114
- addEventListener `click` — `src/ui/ShopPanel.ts`:122
- emit `ui:open-panel` — `src/ui/ShopPanel.ts`:152
- emit `ui:panel-closed` — `src/ui/ShopPanel.ts`:190
- on `state:changed` — `src/ui/ShopPanel.ts`:193
- addEventListener `keydown` — `src/ui/ShopPanel.ts`:201
- removeEventListener `keydown` — `src/ui/ShopPanel.ts`:202
- addEventListener `input` — `src/ui/ProductSearch.ts`:45
- addEventListener `keydown` — `src/ui/ProductSearch.ts`:46

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
