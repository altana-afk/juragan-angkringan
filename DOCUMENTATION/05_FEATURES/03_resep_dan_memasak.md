# Resep, Menu Terbuka & Memasak (Persiapan Dapur)

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Resep menentukan bahan apa saja untuk membuat satu porsi makanan/minuman. Pemain "memasak" sejumlah porsi di Persiapan Dapur; bahan berkurang, porsi siap jual bertambah. Menu baru terbuka otomatis ketika syaratnya terpenuhi (misalnya setelah hari tertentu atau popularitas tertentu).

## 2. Cara pemain menggunakannya

Tekan **Persiapan** di bar bawah, tambah menu ke daftar persiapan dengan **+ Tambah**, atur jumlah porsi, lalu **Masak semua**. Harga jual tiap menu juga bisa diatur di panel ini (lihat fitur Harga).

## 3. Cara kerja di dalam kode (penjelasan teknis)

- `src/data/catalog.ts` → `parseCatalog()` (baris 105) memvalidasi `ingredients.json` & `recipes.json` menjadi objek `CATALOG` bertipe saat game dimuat. Data rusak = error saat start (cepat ketahuan).
- `prepareProducts()` (src/systems/CookingSystem.ts:34) bekerja **atomik**: validasi pesanan & resep terbuka → cek total kebutuhan semua pesanan (`aggregateRequirements`, `findShortages` di RecipeSystem.ts) → bila kurang, lempar error tanpa perubahan → kurangi bahan per pesanan (`consumeStock`) → tambah produk matang dengan modal per porsi.
- Batas porsi per menu sekali masak: `maxPortionsPerOrder()` (dasar `BASE_MAX_PORTIONS` + efek upgrade wajan/kompor/gerobak).
- `refreshUnlocks()` (RecipeSystem.ts:125) dipanggil di setiap `GameActions.run` sehingga menu terbuka segera setelah syarat terpenuhi; GameContext lalu menampilkan toast "Menu baru terbuka".

## 4. Alur dari awal sampai akhir

```mermaid
flowchart TD
A[KitchenPanel: Masak semua] --> B[ctx.actions.prepare orders]
B --> C[run 'masak' -> prepareProducts]
C --> D{Semua bahan cukup?}
D -->|tidak| E[GameRuleError, tidak ada yang dimasak]
D -->|ya| F[consumeStock bahan FEFO per pesanan]
F --> G[addStock produk + unitCost modal]
G --> H[refreshUnlocks + refreshStory]
H --> I[state:changed 'masak' -> StockBoard, HUD, tutorial]
```

## 5. Data yang dipakai & dihasilkan

`recipes.json` (31 resep: `ingredients` per porsi, `salePrice`, `category`, `unlock`, `shelfLifeDays`, `tags`, `icon`). State: `unlockedRecipes`, `inventory.products`, `ledger.prepared`, `stats.totalPortionsPrepared`.

## 6. Hubungan dengan sistem lain

Inventaris, Upgrade (kapasitas masak), Harga, Permintaan (tag resep memengaruhi minat pelanggan), Cerita (bab buku dapur), Tutorial langkah 2.

## 7. UI & aset terkait

`KitchenPanel` (sheet modal; screenshot: `07_UI/screenshots/panel_dapur_*.png`). Memancarkan `ui:panel-closed {panel:"kitchen"}` saat ditutup.

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Resep terkunci / bahan kurang / melebihi batas porsi → `GameRuleError` & tidak ada perubahan. ID resep tak dikenal di save → `validateState` gagal.

## 9. Potensi bug & risiko perubahan

Menambah resep cukup lewat JSON (lihat 13_DEVELOPMENT_GUIDE). Mengubah id resep yang sudah ada merusak save lama (stok, `unlockedRecipes`, `prices`).

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/RecipeSystem.ts` | 142 | — | CookingSystem, GameActions, BranchPanel, GuidePanel, KitchenPanel, OnlineOrderPanel, ShopPanel, catalog.test, cooking.test, progression.test (+2) |
| `src/systems/CookingSystem.ts` | 72 | — | GameActions, GuidePanel, KitchenPanel, UpgradePanel, cooking.test, bot, progression.test, v09.test |
| `src/ui/KitchenPanel.ts` | 346 | — | AngkringanScene, BranchPanel, ShopPanel |
| `src/data/catalog.ts` | 158 | — | GameContext, GameState, customers, online, customers, itemIcons, BranchOnlineSystem, BranchSupplySystem, BranchSystem, ChallengeEventSystem (+45) |
| `src/data/recipes.json` | — | data/aset (lihat 09/08) | — |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `requirementsFor()` | `src/systems/RecipeSystem.ts`:23 | Kebutuhan bahan untuk sejumlah porsi satu resep. |
| `aggregateRequirements()` | `src/systems/RecipeSystem.ts`:30 | Gabungkan kebutuhan beberapa pesanan sekaligus (bahan yang sama dijumlahkan). |
| `findShortages()` | `src/systems/RecipeSystem.ts`:41 | Bahan yang kurang untuk memenuhi kebutuhan. |
| `maxPortions()` | `src/systems/RecipeSystem.ts`:51 | Porsi maksimum yang bisa dimasak dari stok saat ini. |
| `estimatedPortionCost()` | `src/systems/RecipeSystem.ts`:60 | Perkiraan modal per porsi berdasarkan harga bahan hari ini. |
| `isUnlockMet()` | `src/systems/RecipeSystem.ts`:66 | — |
| `describeUnlock()` | `src/systems/RecipeSystem.ts`:81 | — |
| `isDrink()` | `src/systems/RecipeSystem.ts`:99 | — |
| `sortRecipesForMenu()` | `src/systems/RecipeSystem.ts`:105 | Urutan daftar menu untuk UI: yang sudah terbuka di atas, yang masih terkunci di bawah. Di dalam tiap kelompok: makanan dulu baru minuman (lalu urutan katalog, supaya stab |
| `isRecipeUnlocked()` | `src/systems/RecipeSystem.ts`:120 | — |
| `refreshUnlocks()` | `src/systems/RecipeSystem.ts`:125 | Buka resep yang syaratnya sudah terpenuhi. Sekali terbuka, resep tidak terkunci lagi. |
| `ingredientsInUse()` | `src/systems/RecipeSystem.ts`:137 | Bahan yang dipakai oleh minimal satu resep yang sudah terbuka. |
| `maxPortionsPerOrder()` | `src/systems/CookingSystem.ts`:24 | — |
| `prepareProducts()` | `src/systems/CookingSystem.ts`:34 | Masak produk dari bahan mentah (atomik): 1. validasi pesanan & resep terbuka, 2. cek total kebutuhan semua pesanan sekaligus — jika ada yang kurang, tolak tanpa mengubah  |
| `KitchenPanel.constructor()` | `src/ui/KitchenPanel.ts`:47 | — |
| `KitchenPanel.isOpen()` | `src/ui/KitchenPanel.ts`:58 | — |
| `KitchenPanel.open()` | `src/ui/KitchenPanel.ts`:62 | — |
| `KitchenPanel.close()` | `src/ui/KitchenPanel.ts`:97 | — |
| `parseCatalog()` | `src/data/catalog.ts`:105 | Validasi data mentah bahan & resep menjadi katalog bertipe. |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.run()` | src/systems/GameActions.ts:91 | — |
| `ctx.actions.prepare()` | src/systems/GameActions.ts:120 | `masak` |
| `ctx.actions.syncUnlocks()` | src/systems/GameActions.ts:523 | `buka-resep` |

### Event di file fitur

- addEventListener `click` — `src/ui/KitchenPanel.ts`:51
- addEventListener `click` — `src/ui/KitchenPanel.ts`:52
- emit `ui:panel-closed` — `src/ui/KitchenPanel.ts`:90
- on `state:changed` — `src/ui/KitchenPanel.ts`:93

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
