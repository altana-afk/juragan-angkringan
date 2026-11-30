# Lokasi Usaha (Pindah Gerobak) & Event Harian

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Angkringan bisa pindah ke lokasi lain (Jalan Kampung, Pasar, Kampus, Stasiun, dll.). Tiap lokasi punya peta, sewa, pola ramai per hari & jam, dan harga bahan sendiri. Setiap hari bisa ada event (mis. pesanan borongan, food vlogger) yang memengaruhi permintaan atau harga.

## 2. Cara pemain menggunakannya

Buka **Lokasi** dari menu Usaha saat persiapan, bandingkan perkiraan ramai/sepi, lalu pindah (bayar biaya pindah, maksimal sekali sehari). Ikon event muncul saat ada event hari itu.

## 3. Cara kerja di dalam kode (penjelasan teknis)

- `locations.json` berisi 8 lokasi; `LOCATIONS` (data/locations.ts:70) hanya memuat lokasi yang petanya siap dimainkan (`playable()` — punya gerobak dan jalur pelanggan).
- `moveLocation()` (LocationSystem.ts:83): hanya saat persiapan, maksimal sekali sehari, bayar biaya, loyalitas dikali `MOVE_LOYALTY_KEEP` (0,6). Setelah pindah, `world:rebuild` dipancarkan sehingga `AngkringanScene` di-restart dengan peta baru.
- `rollEvent()` (EventSystem.ts:19) deterministik dari hari & lokasi (memuat ulang tidak mengubahnya); Hari 1 tanpa event. `deliverBulkOrder()` dijalankan saat buka.

## 4. Alur dari awal sampai akhir

```mermaid
flowchart TD
  A[Pemain: Menu jeda / Usaha → Lokasi] --> B[LocationPanel: bandingkan lokasi]
  B -->|Pindah| C[actions.moveLocation]
  C --> D{LocationSystem.moveLocation:<br/>fase persiapan? belum pindah hari ini? kas cukup?}
  D -- tidak --> E[ActionResult gagal → toast alasan]
  D -- ya --> F[bayar biaya, loyalitas × 0,6, mapId baru, lastMoveDay]
  F --> G[state:changed + world:rebuild]
  G --> H[AngkringanScene.restart → buildWorld peta baru → kartu hari]
  I[startNextDay] --> J[rollEvent: event acak hari ini] --> K[HUD menampilkan ikon event]
```

## 5. Data yang dipakai & dihasilkan

`state.mapId`, `lastMoveDay`, `event`; `locations.json`, `events.json` (19 event), peta `src/data/maps/*.json`.

## 6. Hubungan dengan sistem lain

Ekonomi (harga), Permintaan, Cabang (lokasi yang ditempati), Tantangan & kenalan (lokasi asal), Dunia (peta).

## 7. UI & aset terkait

`LocationPanel`, `EventInfo`, `DayCard`.

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Pindah dua kali sehari / saat berjualan / uang kurang → `GameRuleError`.

## 9. Potensi bug & risiko perubahan

Menambah lokasi butuh peta di `src/data/maps/` (buat dengan editor peta) + entri `locations.json` + teks Inggris.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/LocationSystem.ts` | 107 | — | BranchSystem, DayCloseSystem, DemandSystem, GameActions, SalesSimulation, DayCard, EventInfo, GuidePanel, HUD, HistoryPanel (+4) |
| `src/systems/EventSystem.ts` | 93 | — | BranchSystem, DayCloseSystem, EconomySystem, GameActions, LocationSystem, ShopPanel, branchLocation.test, v08.test, v10.test |
| `src/data/locations.ts` | 78 | — | GameState, BranchSystem, EventSystem, GameActions, LocationSystem, BranchPanel, DaySummary, DebugPanel, GuidePanel, HistoryPanel (+6) |
| `src/data/events.ts` | 54 | — | BranchSystem, DayCloseSystem, EventSystem, GameActions, LocationSystem, BranchPanel, DayCard, DaySummary, DebugPanel, EventInfo (+7) |
| `src/ui/LocationPanel.ts` | 101 | — | AngkringanScene |
| `src/ui/EventInfo.ts` | 52 | — | AngkringanScene, StockBoard |
| `src/world/maps.ts` | 30 | — | locations, AngkringanScene, LoadingScene, MainMenuScene, assets.test, billboards.test, bot, life.test, mapEditor.test, riderRoad.test (+4) |
| `src/data/locations.json` | — | data/aset (lihat 09/08) | — |
| `src/data/events.json` | — | data/aset (lihat 09/08) | — |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `locationOf()` | `src/systems/LocationSystem.ts`:12 | — |
| `weekdayOf()` | `src/systems/LocationSystem.ts`:15 | 0 = Minggu … 6 = Sabtu |
| `isWeekend()` | `src/systems/LocationSystem.ts`:19 | — |
| `weekdayFactor()` | `src/systems/LocationSystem.ts`:25 | Pengali kedatangan dari hari dalam seminggu di lokasi ini. |
| `dayDemand()` | `src/systems/LocationSystem.ts`:43 | Gabungan pengaruh lokasi, hari dalam seminggu, dan event hari ini terhadap permintaan. |
| `crowdLabel()` | `src/systems/LocationSystem.ts`:61 | Label ramai/sepi hari ini untuk UI. |
| `hourBoost()` | `src/systems/LocationSystem.ts`:70 | Pengali kedatangan dari jam ramai/sepi lokasi pada menit tertentu (menit ≥ 1440 = lewat tengah malam). |
| `moveLocation()` | `src/systems/LocationSystem.ts`:83 | Pindahkan gerobak ke lokasi lain saat persiapan (maksimal sekali sehari). Bayar biaya pindah lokasi tujuan; sebagian pelanggan tetap tertinggal; event hari ini disesuaika |
| `previewDemand()` | `src/systems/LocationSystem.ts`:102 | Perkiraan ramai/sepi hari ini di lokasi lain (untuk membandingkan sebelum pindah). |
| `eligibleEvents()` | `src/systems/EventSystem.ts`:10 | Event yang mungkin muncul di lokasi & tanggal ini. |
| `rollEvent()` | `src/systems/EventSystem.ts`:19 | Event acak hari ini — deterministik dari hari & lokasi (memuat ulang game tidak mengubahnya). Hari 1 tanpa event. Pesanan borongan memilih menu makanan yang sudah terbuka |
| `eventPriceMultipliers()` | `src/systems/EventSystem.ts`:44 | Pengali harga bahan karena event hari ini. |
| `buyPriceFactor()` | `src/systems/EventSystem.ts`:49 | Pengali harga satu bahan: lokasi (mis. dekat pasar lebih murah) × event hari ini. |
| `deliverBulkOrder()` | `src/systems/EventSystem.ts`:64 | Kirim pesanan borongan saat warung dibuka: jika stok cukup, porsi diambil & dibayar (harga khusus). Jika kurang, pesanan batal dan popularitas turun sedikit. |
| `reviewDelta()` | `src/systems/EventSystem.ts`:88 | Efek ulasan food vlogger saat tutup (perubahan popularitas). |
| `parseLocations()` | `src/data/locations.ts`:36 | — |
| `locationById()` | `src/data/locations.ts`:73 | — |
| `parseEvents()` | `src/data/events.ts`:31 | — |
| `eventById()` | `src/data/events.ts`:49 | — |
| `LocationPanel.constructor()` | `src/ui/LocationPanel.ts`:17 | — |
| `LocationPanel.open()` | `src/ui/LocationPanel.ts`:19 | — |
| `bulkText()` | `src/ui/EventInfo.ts`:13 | Teks pesanan borongan untuk UI. |
| `showEventInfo()` | `src/ui/EventInfo.ts`:28 | Rincian hari ini: lokasi, ramai/sepi hari dalam seminggu, dan event acak. |
| `getMap()` | `src/world/maps.ts`:17 | — |
| `listMapIds()` | `src/world/maps.ts`:27 | — |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.startSelling()` | src/systems/GameActions.ts:125 | `mulai-jualan` |
| `ctx.actions.moveLocation()` | src/systems/GameActions.ts:148 | `pindah-lokasi` |
| `ctx.actions.startNextDay()` | src/systems/GameActions.ts:230 | `hari-baru` |
| `ctx.actions.openBranch()` | src/systems/GameActions.ts:300 | `cabang-buka` |
| `ctx.actions.moveBranch()` | src/systems/GameActions.ts:308 | `cabang-pindah` |

### Event di file fitur

- emit `world:rebuild` — `src/ui/LocationPanel.ts`:93

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
