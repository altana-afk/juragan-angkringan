# 12 — Peta Ketergantungan & Hubungan Sistem

> Audit 2026-11-30 · versi 0.24.0. Angka di sini dihitung dari semua pernyataan `import` (data mentah per file: [12a_DEPENDENCY_DATA.md](12a_DEPENDENCY_DATA.md)). "A → B (n)" = ada n import dari file di folder A ke file di folder B.

## 1. Penjelasan sederhana

Kalau file A **meng-import** file B, A **bergantung** pada B: mengubah B bisa merusak A. Peta ini menjawab "kalau saya mengubah X, siapa yang bisa ikut rusak?". Aturan praktis: **semakin banyak panah yang menuju sebuah file, semakin hati-hati mengubahnya.**

## 2. Diagram ketergantungan antar-folder

```mermaid
flowchart LR
  main[main.ts] --> scenes & ui & core & audio & cloud & pwa & analytics & ads & config & i18n
  scenes -->|30| ui
  scenes -->|14| world
  scenes -->|8| graphics
  ui -->|82| systems
  ui -->|49| core
  ui -->|32| data
  world -->|22| graphics
  world -->|17| systems
  world -->|9| core
  world -->|9| iso
  ads -->|8| world
  graphics -->|10| world
  systems -->|48| data
  systems -->|35| core
  systems -->|32| utils
  systems -->|13| config
  core -->|5| systems
  core -->|5| data
  data -->|28| i18n
  ui -->|37| i18n
  systems -->|26| i18n
```

**Hal penting yang terlihat:**

- `ui → systems` (82) jauh lebih besar dari `ui → core` (49): UI tidak hanya memanggil `GameActions`, tetapi juga **membaca fungsi hitungan sistem langsung** (mis. harga, kapasitas, syarat upgrade) untuk ditampilkan. Mengubah tanda tangan fungsi sistem bisa merusak panel.
- Lapisan logika (`core`, `systems`, `data`, `utils`, `config`) **tidak meng-import Phaser** (VERIFIED: tidak ada `from 'phaser'`). Satu-satunya import `systems → world` di luar `systems/life/` adalah **tipe saja** (`SalesSimulation.ts` mengimpor `CustomerAnchors, SeatAnchor` dari `world/MapData`).
- `core → cloud` hanya tipe (`GameContext.cloud: import('../cloud/CloudSync').CloudSync`).

## 3. Komponen yang paling banyak dipakai (fan-in) — hati-hati mengubah

| File | Dipakai oleh (file) | Kenapa penting |
|---|---|---|
| `src/i18n/i18n.ts` | 87 | Fungsi `tr()` dipakai hampir semua teks |
| `src/core/GameState.ts` | 83 | Bentuk data permainan; mengubahnya menyentuh save |
| `src/data/catalog.ts` | 56 | Bahan & resep |
| `src/utils/random.ts` | 45 | Acak berbenih — mengubah algoritmanya mengubah hasil simulasi & test |
| `src/utils/formatting.ts` | 42 | Format Rupiah & jam |
| `src/systems/InventorySystem.ts` | 42 | Stok (fungsi `totalQty` saja dipanggil 40 tempat) |
| `src/ui/dom.ts` | 38 | Pembuat elemen UI |
| `src/world/objectTypes.ts` | 37 | Jenis objek peta |
| `src/core/GameContext.ts` | 35 | Wadah layanan |
| `src/world/MapData.ts` | 34 | Format peta |
| `src/ui/UIManager.ts` | 32 | Modal & lapisan |
| `src/iso/IsoMath.ts` | 29 | Rumus isometrik |
| `src/systems/SaveSystem.ts`, `src/config/gameConfig.ts`, `src/systems/UpgradeSystem.ts` | 24 masing-masing | |

## 4. Komponen yang memakai paling banyak (fan-out) — tanggung jawab besar

| File | Import | Catatan |
|---|---|---|
| `src/scenes/AngkringanScene.ts` | 50 | Merangkai semua: dunia, UI, router panel, debug. **Single point of failure** permainan |
| `src/systems/GameActions.ts` | 37 | Pintu semua aksi; 40+ method |
| `src/world/SalesController.ts` | 36 | Malam berjualan + online + obrolan + tantangan |
| `src/ui/GuidePanel.ts` | 27 | Panduan membaca banyak sistem untuk teks dinamis |
| `src/ui/BranchPanel.ts` | 19 | 773 baris |
| `src/main.ts`, `src/ui/DebugPanel.ts`, `src/world/WorldBuilder.ts` | 17 | |

## 5. Ketergantungan melingkar (circular)

| Lingkaran | Status |
|---|---|
| `src/systems/BranchOnlineSystem.ts` ↔ `src/systems/OnlineOrderSystem.ts` | POTENTIAL ISSUE (rendah): saling import; bekerja karena pemakaian di dalam fungsi, tetapi rawan error "belum terdefinisi" jika ada pemakaian di tingkat modul |
| `src/ui/ShopPanel.ts` ↔ `src/ui/KitchenPanel.ts` | Sama |

Di tingkat folder juga ada lingkaran (mis. `world ↔ graphics`, `ads ↔ world`, `core ↔ systems`, `world ↔ ui`), wajar untuk ukuran proyek ini namun menandakan batas lapisan tidak sepenuhnya kaku.

## 6. Pohon ketergantungan per sistem utama

```
GameStore (core/GameStore.ts)
├── GameState (bentuk + validateState)
│   ├── data/catalog.ts, data/locations.ts
│   └── config/balanceConfig.ts, economyConfig.ts, gameConfig.ts
└── EventBus ──► 21 pendengar state:changed (UI, scene, autosave, audio, analytics)

GameActions (systems/GameActions.ts)
├── EconomySystem, InventorySystem, CookingSystem, RecipeSystem, PricingSystem
├── SalesSystem, DayCloseSystem, PopularitySystem, WeatherSystem, EventSystem
├── AdvertisingSystem, UpgradeSystem, LocationSystem, BankSystem
├── OnlineOrderSystem ↔ BranchOnlineSystem, CourierSystem, OnlineEventSystem
├── Branch*System, StorySystem, ChallengeEventSystem, MinigameSystem
└── GameStore

SalesController (world/SalesController.ts)
├── SalesSimulation (systems) ── DemandSystem, SalesSystem, MapData (tipe)
├── CustomerLayer, RiderLayer, ChallengeLayer, LifeLayer (world)
├── GameActions (serveCustomer, setClock, onlineTick, finishSelling, …)
├── UIManager (isTimeHeld), DialoguePanel, ChallengePanel
└── AudioSystem

UI panel (contoh ShopPanel)
├── GameContext (store, actions, bus, catalog)
├── EconomySystem (harga), InventorySystem (stok), StorageSystem (kapasitas)
├── UIManager.openModal, dom.ts, itemIcon.ts
└── KitchenPanel (lingkaran)

SaveSystem
├── GameState (create*, validateState), saveSeal, catalog, i18n
└── dipakai GameContext, CloudSync, MainMenuScene, tests
```

## 7. Hubungan UI ↔ gameplay

```mermaid
flowchart LR
  subgraph UI
    HUD & AB[ActionBar] & SB[StockBoard] & P[Panel]
  end
  subgraph Gameplay
    GA[GameActions] --> ST[(GameStore)]
    SC[SalesController]
  end
  AB -- ui:open-panel / sales:* --> SCN[AngkringanScene router] --> P
  AB -- sales:start-request --> SC --> GA
  P -- memanggil langsung --> GA
  P -- membaca fungsi hitung --> SYS[systems/*]
  ST -- state:changed --> HUD & SB & P & AB
  SC -- sales:status --> HUD
```

## 8. Hubungan aset ↔ fitur

```mermaid
flowchart LR
  T[atlas terrain] --> MAP[Peta & lantai]
  B[atlas buildings] --> MAP
  PR[atlas props] --> CART[Gerobak & upgrade] & MAP & BB[Billboard]
  CH[atlas characters] --> CUST[Pelanggan] & LIFE[Penjual & kucing] & CHAL[Tantangan]
  V[atlas vehicles] --> ONL[Kurir online] & CHAL
  FX[atlas fx] --> CUST & LIGHT[Cahaya malam]
  JSONI[icon di ingredients/recipes.json] --> SHOP[Panel Belanja/Dapur/Papan stok]
  MP3[jangkrik.mp3] --> AUD[Suasana malam]
```

## 9. Single point of failure

| Komponen | Jika rusak |
|---|---|
| `GameStore.update` / `validateState` | Semua aksi gagal; bila validasi terlalu ketat, save tidak bisa dimuat |
| `SaveSystem.migrateSave` | Pemain lama kehilangan akses ke save |
| `AngkringanScene.create` | Permainan tidak bisa dimulai |
| `LoadingScene` / `ART_JOBS` | Game berhenti di layar loading |
| `i18n.ts` | Semua teks |
| `src/styles/main.css` | Semua tampilan UI (satu file 2.843 baris) |

## 10. Mengapa peta ini penting saat mengubah

1. Sebelum mengubah fungsi, buka registry [04](04_FUNCTION_AND_CLASS_REGISTRY.md) → kolom **Dipanggil oleh**.
2. Sebelum mengubah bentuk data, cek fan-in file tipe tersebut dan **migrasi save** ([09](09_DATA_STRUCTURE.md)).
3. Sebelum memindah/menghapus file, cari namanya di kolom "Diimpor oleh" [02](02_FOLDER_AND_FILE_STRUCTURE.md).
4. Setelah mengubah, `npm run check` akan menangkap import yang putus.
