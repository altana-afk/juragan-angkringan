# 13 — Panduan Mengubah Game

> Audit 2026-11-30 · versi 0.24.0. Semua langkah mengacu ke file nyata proyek ini. Setelah **setiap** perubahan, jalankan pemeriksaan di bagian Z.

## Aturan emas sebelum mengubah apa pun

1. **Baca dulu** dokumen fitur terkait di [05_FEATURES/](05_FEATURES/README.md).
2. **Jangan ganti `id`** yang sudah dipakai (bahan, resep, upgrade, lokasi, peta). `id` tersimpan di save pemain; mengganti/menghapusnya bisa membuat save lama **gagal dimuat** ([14](14_TECHNICAL_AUDIT.md) H-01). Mengganti `name` aman.
3. **Teks pemain** ditulis Indonesia di dalam `tr('…')` (kode) atau di JSON; terjemahan Inggris wajib ditambahkan ([§I](#i-menambahkan-teks--terjemahan)). `tests/i18n.test.ts` akan gagal jika lupa.
4. **Data permainan diubah lewat `GameActions` → `GameStore.update()`**, jangan mengubah `store.get()` langsung (hasilnya hanya-baca dan tidak memicu event/autosave).
5. Mengubah **bentuk** `GameState` = wajib **migrasi save** ([§G](#g-mengubah-struktur-data-save-migrasi)).

---

## A. Menambahkan bahan mentah (item) baru

| Langkah | File | Yang dilakukan |
|---|---|---|
| 1 | `src/data/ingredients.json` | Tambah objek ke array `ingredients` |
| 2 | `src/i18n/en/data/ingredients.json` | Tambah `{ "id": "…", "name": "…", "unit": "…", "pack": "…" }` (bahasa Inggris) |
| 3 | `src/ui/ShopPanel.ts` baris 36–43 (`SHOP_TABS`) | Masukkan id ke tab yang sesuai (lauk/sayur/karbo/bumbu/minuman). **Jika tidak**, bahan muncul di tab "Lainnya" |
| 4 | (opsional) resep | Pakai bahan di `recipes.json` (lihat B) — bahan yang tidak dipakai resep mana pun tidak berguna |

Contoh entri (format nyata):

```json
{ "id": "kerupuk", "name": "Kerupuk", "unit": "keping", "pack": "1 bungkus (20 keping)",
  "packSize": 20, "basePrice": 12000, "shelfLifeDays": 7, "chilled": false,
  "icon": { "shape": "packet", "color": "#f1d9a0", "accent": "#c98a46" } }
```

- **ID**: huruf kecil, garis bawah, unik (dicek `parseCatalog()` `src/data/catalog.ts` baris 105 — "id bahan ganda" membuat game gagal dimuat).
- `packSize`, `basePrice`: bilangan bulat > 0. `shelfLifeDays`: angka > 0 atau `null` (awet).
- **Gambar**: tidak perlu file. `icon.shape` dipilih dari 21 bentuk `ICON_SHAPES` (`catalog.ts` baris 12): `sack, egg, sausage, block, skewer, ball, packet, chili, onion, bottle, bag, jug, water, cube, plate, fried, glass, glass_ice, cup, skewer_dish, bowl`. Warna hex bebas.
- **Muncul di UI otomatis**: Belanja, Gudang, Papan stok, Panduan — semuanya membaca `CATALOG`.
- **Harga harian** dihitung `EconomySystem` dari `basePrice` × inflasi × ayunan ([11 §7](11_CONFIGURATION.md)).
- **Uji**: `npm test` (`tests/catalog.test.ts`, `tests/i18n.test.ts`), lalu `npm run dev` → Belanja.

## B. Menambahkan resep (menu) baru

| Langkah | File |
|---|---|
| 1 | `src/data/recipes.json` — tambah objek |
| 2 | `src/i18n/en/data/recipes.json` — `{ "id": "…", "name": "…" }` |
| 3 | Bila resep "hangat/mengenyangkan" untuk logika khusus: daftar keras di `src/world/SalesController.ts` baris 625 dan `src/systems/ChallengeEventSystem.ts` baris 183 (makanan hangat untuk ODGJ/minuman hangat) — opsional |

```json
{ "id": "nasi_kerupuk", "name": "Nasi kerupuk", "category": "makanan", "salePrice": 8000,
  "ingredients": { "beras": 1, "kerupuk": 2 }, "unlock": { "type": "popularity", "min": 20 },
  "shelfLifeDays": 0, "tags": ["murah", "mengenyangkan"],
  "icon": { "shape": "plate", "color": "#efe6cf", "accent": "#f1d9a0" } }
```

- **Relasi bahan mentah**: kunci di `ingredients` harus id dari `ingredients.json`, jumlah bilangan bulat > 0 per porsi.
- **Bahan matang**: tidak ada tahap setengah jadi; memasak (`CookingSystem.prepareProducts`) mengubah bahan → **produk** (`inventory.products[idResep]`) dengan `shelfLifeDays` (0 = basi akhir hari).
- **Kategori**: hanya `makanan`, `gorengan`, `sate`, `minuman` (memengaruhi selera pelanggan — `categoryWeights` di `customers.json`).
- **Tags** memengaruhi permintaan (`tagWeights` di `customers.json`, contoh `murah`, `mengenyangkan`, `hangat`).
- **Syarat terbuka** (`unlock`): `start`, `popularity {min}`, `money {min}`, `level {min}` (level usaha dari upgrade), `story {chapter}`. Minimal satu resep harus `start`.
- **Test penting**: `tests/catalog.test.ts` baris 22 mewajibkan **modal per porsi < harga jual**. Jika gagal, naikkan `salePrice`.
- **UI** (Dapur, harga jual, Belanja "dipakai") otomatis.

## C. Mengubah harga

| Ingin mengubah | File & field |
|---|---|
| Harga beli bahan | `src/data/ingredients.json` → `basePrice` (per kemasan, Hari 1) |
| Kenaikan harga harian | `src/config/economyConfig.ts` → `ingredientPrices` |
| Harga jual default menu | `src/data/recipes.json` → `salePrice` |
| Batas harga yang boleh diatur pemain | `src/systems/PricingSystem.ts` ([05/04](05_FEATURES/04_harga_jual.md)) |
| Biaya upgrade | `src/data/upgrades.json` → `cost` |
| Biaya promosi | `src/data/advertising.json` |
| Modal awal, biaya operasional | `src/config/economyConfig.ts` |

Save lama tetap aman (harga tidak tersimpan di save, kecuali harga kustom pemain di `state.prices`).

## D. Menambahkan tombol UI & mengubah posisi UI

**Menambah tombol di bilah aksi bawah** — `src/ui/ActionBar.ts`:

1. Di metode yang menyusun tombol (sekitar baris 63–90) tambahkan:
   `this.button(tr('Label'), 'namaIkon', tr('Petunjuk (huruf)'), () => this.ctx.bus.emit('ui:open-panel', { panel: 'idPanel' }))`.
   `namaIkon` dari `src/ui/icons.ts`.
2. Jika membuka panel baru: tambahkan id ke `PanelId` (`src/core/GameEvents.ts` baris 16) lalu tangani di router `AngkringanScene.ts` (`bus.on('ui:open-panel', …)` baris 121–167).
3. Shortcut keyboard: `ActionBar.onKey` baris 130–139.
4. Hasil aksi: panggil `this.ctx.actions.<method>()` dan tampilkan `result.message` via `ctx.notify()`.

**Membuat panel baru**: salin pola `src/ui/PromoPanel.ts` (100 baris): `open()` → `ui.openModal({ title, body, actions, className: 'sheet', closeButton: true, onClose })`, berlangganan `state:changed` di `open()` dan **lepas di `onClose`**.

**Mengubah posisi/ukuran** — `src/styles/main.css`:

1. Cari class elemennya di [07_UI/README.md §4–5](07_UI/README.md) atau [07b_CSS_POSITION_MAP.md](07_UI/07b_CSS_POSITION_MAP.md) (kolom baris).
2. Ubah aturan **dasar** (desktop) dan **juga** blok `@media (max-width: 640px)` untuk HP — keduanya sering ada.
3. Pertahankan `calc(var(--safe-…) + …)` di tepi layar.
4. Hati-hati dengan tetangga: bilah aksi HP menyisakan `right: safe + 72px` untuk tombol kamera; papan stok di layar ≥1200px menggeser panel `.sheet` 250px.
5. Periksa: `npm run dev`, buka DevTools (F12) → ikon HP (Toggle device toolbar) → coba 390×844, 844×390 (miring), 1280×800. Bandingkan dengan [07_UI/screenshots/](07_UI/screenshots/).

Contoh: tombol kamera lebih tinggi dari tepi bawah → `.cam-controls { bottom: calc(var(--safe-bottom) + 16px) }` (baris 383) → ubah 16px.

## E. Menambahkan / mengganti aset gambar

1. **Folder**: `src/assets/art/<grup>/` (grup: `buildings`, `characters`, `fx`, `props`, `terrain`, `vehicles`).
2. **Format**: PNG RGBA 8-bit + JSON metadata nama sama (contoh struktur: lihat file `.json` yang sudah ada di grup itu): `frameWidth`, `frameHeight`, `columns`, `density: 2`, `frames`, `sprites` (kunci game), `anchor`/`anchors`, `animations`.
3. **Ukuran**: 1 ubin 64×32; manusia 32×56; kucing 24×18 (aturan [08 §4](08_ASSETS/ASSET_PIPELINE.md)). Hanya warna palet `src/assets/palette/cozy-night.gpl`.
4. **Penamaan**: kunci sprite `obj_<jenis>_<varian>` untuk objek peta. Untuk **mengganti** gambar prosedural, pakai kunci yang sama — atlas otomatis menang.
5. `npm run assets:pack` → `npm test` → `npm run dev`.
6. Objek peta **jenis baru**: tambahkan definisinya di `src/world/objectTypes.ts` (footprint, depthMode) lalu tempatkan di peta via editor (`npm run editor`).
7. **Gambar makanan/bahan**: lihat A/B (ikon dari JSON, bukan file).

## F. Menambahkan fitur gameplay baru

| Langkah | Yang perlu dibuat/diperiksa |
|---|---|
| 1. Sistem | File baru `src/systems/NamaSystem.ts` berisi **fungsi murni** yang menerima `draft: GameState` (tanpa Phaser/DOM) — pola semua sistem lain |
| 2. Data | Angka/teks di `src/data/nama.json` (+ `src/i18n/en/data/nama.json`) atau `src/config/` |
| 3. State | Field baru di `GameState` + `createInitialState()` + `validateState()` + **migrasi** (G) |
| 4. Aksi | Method baru di `GameActions` memakai `this.run('reason-unik', draft => …, v => pesan)` |
| 5. Event | Bila UI/scene perlu tahu sesuatu selain perubahan state, tambah event di `GameEvents.ts` ([06 §9](06_EVENT_SYSTEM.md)) |
| 6. UI | Panel (D) + tombol + router |
| 7. Dunia (bila tampak) | Layer di `src/world/` yang dipanggil dari `AngkringanScene`/`SalesController`; lepaskan di `cleanup()`/`destroy()` |
| 8. Simpan | Otomatis lewat autosave jika semua perubahan lewat `GameStore` |
| 9. Test | `tests/nama.test.ts` (contoh pola: `tests/branches.test.ts`, `tests/economy.test.ts`) + migrasi di `tests/save.test.ts` |
| 10. Rilis | Versi & changelog (H), dokumentasi ([DOCUMENTATION_MAINTENANCE.md](DOCUMENTATION_MAINTENANCE.md)) |

**Risiko regresi**: perubahan di `SalesSimulation`/`DemandSystem` mengubah hasil simulasi berbenih → test angka bisa berubah; perubahan di `closeDay` menyentuh laporan, popularitas, bangkrut, cabang.

## G. Mengubah struktur data save (migrasi)

File: `src/systems/SaveSystem.ts`.

1. Naikkan `SAVE_VERSION` (baris 12), mis. 14 → 15.
2. Tambah `MIGRATIONS[14] = (s) => ({ ...s, fieldBaru: nilaiAwal })` — kunci = versi **lama**.
3. Tambah nilai awal di `createInitialState()` (`src/core/GameState.ts` baris 620) dan pemeriksaan di `validateState()` (baris 678).
4. Tambah test migrasi di `tests/save.test.ts` (save v14 → dimuat benar).
5. Jangan pernah menghapus migrasi lama.
6. Aturan Firestore (`firestore.rules`) mungkin perlu menyesuaikan jika memeriksa struktur.

## H. Merilis versi baru

1. `package.json` → `version`.
2. `src/config/gameConfig.ts` → `GAME_CONFIG.version` (dan `stage` bila perlu).
3. `src/data/changelog.ts` (Indonesia) + `src/i18n/en/changelog.ts` (Inggris).
4. `npm run check` → `npm run build && npm run preview` → `npm run test:e2e`.
5. Push ke `main` (GitHub Pages otomatis) dan/atau `npm run pack:itch`.

## I. Menambahkan teks & terjemahan

- Di kode: `tr('Teks Indonesia {nama}', { nama })`. Tambah terjemahan di `src/i18n/en/strings.ts` dengan **kunci = teks Indonesia persis**.
- Di JSON: tambah entri `{ "id": …, <field teks> }` di file kembar `src/i18n/en/data/<nama>.json` (digabung berdasarkan `id` oleh `mergeOverlay()`, `i18n.ts` baris 159).
- Cek yang belum diterjemahkan: buka game `?debug&lang=en` → console → `__i18nMissing()`.

## J. Membuat karakter / jenis pelanggan baru

1. `src/data/customers.json` → `types[]`: `id`, `name`, `weight` (seberapa sering), `budget [min,max]`, `patience`, `party [min,max]`, `categoryWeights`, `tagWeights`, `foodItems`, `drinkChance`, `peakHour`, `spread`, `names`, `palettes` (warna rambut/baju/celana).
2. Terjemahan `src/i18n/en/data/customers.json`.
3. Tampilan: pelanggan digambar dari palet (`paintCustomers` di `src/graphics/art/customers.ts`) — warna baru tidak butuh gambar baru. Bentuk tubuh baru butuh art (E).
4. Event dapat memengaruhi jenis lewat `typeWeights` (`events.json`).
5. Warga bernama (cerita): `namedCustomers.json`; warga obrolan: satu file per warga di `src/data/residents/` (panduan di `src/data/residents/README.md`).

## K. Mengubah perilaku pelanggan

| Perilaku | File |
|---|---|
| Jumlah pelanggan dasar, jam ramai, sabar, lama makan, peluang ganti menu | `src/config/demandConfig.ts` |
| Pilihan menu & rombongan | `src/systems/DemandSystem.ts` |
| Simulasi datang–duduk–pesan–pergi, kecepatan jam | `src/systems/SalesSimulation.ts` (`SIM_CONFIG`) |
| Gerak & animasi di layar | `src/world/CustomerLayer.ts`, `src/world/seating.ts` |
| Pengaruh ke popularitas | `src/config/balanceConfig.ts` → `popularityWeights` |

Test terkait: `tests/sales.test.ts`, `tests/seating.test.ts`, `tests/popularity.test.ts`.

## L. Mengubah sistem produksi (memasak)

`src/systems/CookingSystem.ts` (`prepareProducts`), kapasitas masak dari upgrade (`effects.maxCookPortions` di `upgrades.json`, dihitung `UpgradeSystem.totalEffects`), UI `src/ui/KitchenPanel.ts`. Test: `tests/cooking.test.ts`.

## M. Menambah lokasi / peta

1. Buat peta di editor: `npm run editor` → simpan ke `src/data/maps/<id>.json` ([05/25](05_FEATURES/25_editor_peta.md)).
2. Peta terdaftar **otomatis** (`import.meta.glob` di `src/world/maps.ts` baris 7; id = nama file). Agar bisa dipilih sebagai lokasi usaha, daftarkan juga di `src/data/locations.json` (+ terjemahan `src/i18n/en/data/locations.json`).
3. Test: `tests/mapData.test.ts`, `tests/e2e/locations.py`.

## N. Menghapus fitur lama

1. Cari semua pemakai di registry 04 ("Dipanggil oleh") dan [12a](12a_DEPENDENCY_DATA.md).
2. **Field save jangan dihapus begitu saja**: biarkan (tidak dipakai) atau tambahkan migrasi yang membuangnya.
3. Hapus tombol/router/event, lalu `npm run check` sampai bersih (`noUnusedLocals` akan menunjuk sisa kode).

## O. Mengoptimalkan performa

Titik panas yang teridentifikasi ([14](14_TECHNICAL_AUDIT.md) M-01): setiap `GameStore.update` menyalin seluruh state (`structuredClone`) dan memicu 21 pendengar; saat berjualan jam berubah hampir tiap frame. Alat bantu yang sudah ada: mode grafis "hemat" (30 FPS), `setText()` yang hanya menulis jika berubah. Ukur dulu dengan DevTools → Performance sebelum mengubah.

## P. Mengubah sistem penyimpanan

Semua akses ada di `SaveSystem` lewat antarmuka `StorageLike` (`getItem/setItem/removeItem`). Mengganti LocalStorage (mis. ke IndexedDB) cukup dengan implementasi `StorageLike` baru di `detectStorage()` — tetapi IndexedDB asinkron, sedangkan `SaveSystem` sinkron: perubahan besar ([09](09_DATA_STRUCTURE.md)).

---

## Z. Pemeriksaan wajib setelah perubahan

```bash
npm run check          # typecheck + 49 file unit test + build
npm run dev            # coba manual (tambahkan ?debug untuk alat bantu)
npm run build && npm run preview   # lalu di terminal lain:
npm run test:e2e       # uji browser (Python + Playwright)
```

Checklist regresi manual: [15_TESTING_AND_DEBUGGING.md §7](15_TESTING_AND_DEBUGGING.md).
