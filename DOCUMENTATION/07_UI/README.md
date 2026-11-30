# 07 — UI dan Antarmuka

> Audit 2026-11-30 · versi 0.24.0. Lampiran: [07b_CSS_POSITION_MAP.md](07b_CSS_POSITION_MAP.md) (setiap aturan CSS tata letak, otomatis) · [screenshots/](screenshots/) (24 gambar: 12 layar × HP 390×844 & desktop 1280×800, diambil dari build sungguhan dengan Playwright).
>
> Catatan akurasi lampiran 07b: kolom "Dibuat oleh" dicocokkan dari **nama class** di kode. Untuk nama umum seperti `.modal` atau `.panel`, kolom itu ikut mencantumkan file yang hanya memuat kata tersebut di teks (mis. `GameState.ts`). Pegangan yang benar: `.modal*` dibuat oleh `UIManager.ts`. Status kolom itu: PARTIALLY VERIFIED.

## 1. Penjelasan sederhana

Layar game terdiri dari **dua lembar yang ditumpuk**:

1. **Lembar bawah = kanvas Phaser** (`#game-root`): kampung, gerobak, pelanggan. Digambar ulang ±60 kali per detik.
2. **Lembar atas = HTML** (`#ui-root`): semua angka, tombol, panel. Ini halaman web biasa yang diberi gaya oleh **satu file**: `src/styles/main.css`.

Lembar atas transparan dan **tidak menangkap sentuhan** kecuali di bagian yang memang tombol/panel, sehingga kamu tetap bisa menggeser kampung di sela-selanya.

Semua elemen dibuat **lewat kode TypeScript** (tidak ada file HTML terpisah per panel) memakai fungsi kecil `el()` di `src/ui/dom.ts`. Jadi:

- **mengubah teks / tombol apa yang ada** → file `src/ui/<Panel>.ts`;
- **mengubah posisi, ukuran, warna** → `src/styles/main.css` (cari nama class-nya).

## 2. Hierarki UI

```mermaid
flowchart TD
  APP["#app (fixed, inset 0)"] --> GR["#game-root (absolute, inset 0) — kanvas Phaser"]
  APP --> UR["#ui-root (absolute, inset 0, z-index 10)"]
  UR --> L1[".layer-hud — z auto"]
  UR --> L2[".layer-screen"]
  UR --> L3[".layer-modal — z 30"]
  UR --> L4[".layer-toast — z 40"]
  UR --> SB[".stock-board — z 15 (z 35 di layar ≥1200px)"]
  L1 --> HUD[".hud — HUD.ts"]
  L1 --> AB[".action-bar — ActionBar.ts"]
  L1 --> CC[".cam-controls — CameraControls.ts"]
  L1 --> TC[".tutorial-coach — TutorialCoach.ts"]
  L1 --> DLG["Dialog warga / tantangan / kuis — DialoguePanel.ts, ChallengePanel.ts, FavoriteQuiz.ts"]
  L1 --> BS[".business-sheet (menu Usaha) — BusinessSheet.ts"]
  L2 --> MM[".main-menu — MainMenuUI.ts"]
  L2 --> DC[".day-card — DayCard.ts"]
  L3 --> MB[".modal-backdrop"] --> MD[".modal / .modal.sheet — semua panel"]
  L4 --> T[".toast × maks. 3"]
```

Dibuat oleh `UIManager` (`src/ui/UIManager.ts` baris 49–63): mengosongkan `#ui-root`, lalu menambahkan 4 lapisan. `StockBoard` ditempel langsung ke `ui.root` (bukan lapisan) — `src/scenes/AngkringanScene.ts` baris 94.

## 3. Sistem posisi — konsep yang perlu dipahami

| Konsep | Di proyek ini |
|---|---|
| **Area aman HP** | Variabel `--safe-top/right/bottom/left` = `env(safe-area-inset-*)` (`main.css` baris ~29). Hampir semua posisi di tepi layar memakai `calc(var(--safe-…) + Npx)` agar tidak tertutup poni/notch. |
| **Variabel ukuran** | `--hud-gap: 8px`, `--pill-h: 46px`, `--btn-h: 44px` (tinggi tombol minimum, ramah jari), `--radius: 10px` di `:root` (baris 6–38). Ubah di sini → berubah di semua tempat. |
| **Positioning** | Elemen tepi layar: `position: absolute` di dalam lapisan yang `inset: 0`. Modal: `.modal-backdrop` grid di tengah. |
| **Responsif** | 57 blok `@media`. Yang terpenting: `max-width: 640px` (HP, 18 blok), `max-height: 480px and landscape` (HP miring), `min-width: 900px and min-height: 520px` (desktop), `min-width: 1200px` (layar lebar), `prefers-reduced-motion` (7 blok, mematikan animasi). |
| **Tumpukan (z-index)** | toast 40 > (business-sheet 40) > stock-board lebar 35 > modal 30 > stock-board 15 > ui-root 10 > kanvas. |
| **Tembus sentuh** | Lapisan & wadah memakai `pointer-events: none`; tombol/panel memakai `pointer-events: auto`. |

## 4. Komponen HUD (selalu tampil saat bermain)

| UI | File (perilaku) | Class CSS & posisi default | Responsif | Data & sumber | Interaksi |
|---|---|---|---|---|---|
| **HUD atas** | `src/ui/HUD.ts` (228 baris) | `.hud` baris 199: `absolute; top/left/right = safe + 10px`; **grid 3 kolom** `1fr auto 1fr` (kiri: kas & hari, tengah: jam, kanan: popularitas, cuaca, event, kursi, menu) | dipadatkan di `max-width: 640px` (label diringkas) | `state.player.money`, `calendar`, `phase`, popularitas, `weather`, `event`; kursi dari `sales:status` | Kas → panel Bank; Event → info event; ☰ → `ui:open-pause-menu` |
| **Bilah aksi** | `src/ui/ActionBar.ts` | `.action-bar` baris 769: `absolute; left 50%; bottom safe+14px; translateX(-50%)`, flex gap 10px | baris 1224 (`≤640px`): menempel kiri `safe+8px`, kanan `safe+72px` (memberi ruang tombol kamera), tanpa transform | `state.phase`, jumlah pesanan online | lihat §7 |
| **Tombol kamera** | `src/ui/CameraControls.ts` | `.cam-controls` baris 380: `absolute; right safe+12px; bottom safe+16px`, kolom | — | `camera:zoom-changed` | +, −, fokus gerobak |
| **Papan stok** | `src/ui/StockBoard.ts` | `.stock-board` baris 1570: `left safe+10px; top safe+70px; width 230px; max-height 100%-200px`, z 15 | `≤640px`: `top safe+100px; width min(220px,60vw); max-height 45vh`; `≥1200px`: z 35 dan panel `.sheet` digeser `margin-left:250px` agar papan tetap terlihat | stok produk & bahan dari state | Lipat/buka (diingat di `juragan-angkringan:stockboard-collapsed`), tombol Gudang |
| **Pelatih tutorial** | `src/ui/TutorialCoach.ts` | `.tutorial-coach` baris 1531: `left 50%; bottom safe+112px; width min(440px, 100vw-24px)` | — | `state.tutorial`, `story:hint` | Lewati |
| **Kartu hari** | `src/ui/DayCard.ts` | `.day-card` baris 1501: `inset 0`, grid tengah, tembus sentuh, z 5 | — | hari, tanggal, cuaca, lokasi | — (hilang sendiri) |
| **Toast** | `UIManager.toast()` | `.layer-toast` baris 495: kolom di tengah atas; `.toast` lebar `min(460px, 100vw-32px)` | — | event `notify` | — (3,2 dtk; maks. 3) |

## 5. Panel (modal)

Semua panel dibuka lewat `ui.openModal({ title, body, actions, footer, className, closeButton })` (`UIManager.ts` baris 100–…). Ukuran dasar:

- **Modal kecil** `.modal` (baris 445): `width: min(420px, 100%)` — konfirmasi, menu jeda, info event.
- **Sheet** `.modal.sheet` (baris 856): `width: min(760px, 100%); height: min(88vh, 860px)` — panel besar.
  - HP `≤640px` (baris 1241–1246): sheet menjadi **lembar dari bawah** selebar layar, tinggi `100% − 4px`.
  - HP miring (baris 1278): tinggi 100%.

| Panel | File | Jenis | Dibuka dari | Syarat tampil (`AngkringanScene` router) |
|---|---|---|---|---|
| Belanja | `ShopPanel.ts` | sheet | ActionBar / tombol B | fase persiapan |
| Persiapan / Dapur | `KitchenPanel.ts` | sheet | ActionBar / P | bukan evaluasi |
| Promosi | `PromoPanel.ts` | sheet | menu Usaha / I | persiapan |
| Upgrade | `UpgradePanel.ts` | sheet | menu Usaha / U | persiapan |
| Gudang | `StoragePanel.ts` | sheet | StockBoard, Belanja | bukan evaluasi; boleh di atas modal lain |
| Bank | `BankPanel.ts` | sheet | HUD kas, menu Usaha / K | — |
| Lokasi | `LocationPanel.ts` | sheet | Menu jeda | — |
| Statistik & riwayat | `StatsPanel.ts`, `HistoryPanel.ts` | sheet | menu Usaha / T | — |
| Pencapaian | `AchievementsPanel.ts` | sheet | — | — |
| Pesanan online | `OnlineOrderPanel.ts` | sheet | ActionBar saat berjualan / O | — |
| Pengantaran | `OnlineOrderPanel.ts` (`openDeliveryPanel`) | sheet | menu Usaha | — |
| Cabang | `BranchPanel.ts` (773 baris) | sheet | menu Usaha | — |
| Kabar Kampung (cerita) | `StoryPanel.ts` | sheet | N, menu jeda, HUD | boleh di atas modal lain |
| Panduan | `GuidePanel.ts` | modal | H, menu jeda | boleh di atas modal lain |
| Info event | `EventInfo.ts` | modal | HUD | — |
| Ringkasan hari | `DaySummary.ts` | sheet | `sales:ended` | otomatis |
| Bangkrut | `Bankrupt.ts` | sheet | `state.bankrupt` | otomatis, tidak bisa ditutup |
| Menu jeda | `PauseMenu.ts` | modal | ☰ / Esc | game di-pause |
| Pengaturan suara & grafis | `AudioSettingsPanel.ts` | modal | Menu jeda / menu utama | — |
| Akun & leaderboard | `AccountPanel.ts`, `LeaderboardPanel.ts` | sheet | Menu utama | hanya jika Firebase diatur |
| Catatan rilis | `ChangelogPanel.ts` | sheet | Menu utama (otomatis sekali per versi) | — |
| Panel debug | `DebugPanel.ts` | modal | tombol debug | hanya `?debug` |

UI non-modal di lapisan HUD: `DialoguePanel.ts` (obrolan warga), `ChallengePanel.ts` (tantangan kucing/ODGJ/ormas + minigame), `FavoriteQuiz.ts`, `BusinessSheet.ts` (menu "Usaha" — `position: fixed; inset: 0; z-index: 40`, baris 2099).

## 6. Cara UI dibuat, ditampilkan, diperbarui, disembunyikan

```mermaid
sequenceDiagram
  participant S as AngkringanScene.create
  participant C as Komponen (HUD, ActionBar…)
  participant P as Panel (ShopPanel…)
  participant U as UIManager
  S->>C: new HUD(ctx, ui.layers.hud)  → el() membuat DOM, append ke lapisan
  C->>C: ctx.bus.on('state:changed', render)  — simpan pelepas
  S->>P: new ShopPanel(ctx, ui)  (belum tampil)
  Note over P: saat ui:open-panel
  P->>U: openModal({...})  → backdrop + panel ke .layer-modal, class is-visible
  P->>P: bus.on('state:changed', refresh)
  Note over P: tutup (×, Esc, klik latar, tombol aksi)
  U->>P: onClose → lepas listener
  Note over S: scene SHUTDOWN
  S->>C: destroy() → lepas listener, hapus DOM
  S->>U: closeAllModals()
```

- **Memperbarui** tanpa kedip: `setText()` di `dom.ts` hanya mengganti teks bila berubah.
- **Menyembunyikan**: atribut `hidden` (mis. `.action-bar[hidden]`, `.stock-board[hidden]` → `display:none`) atau menghapus elemen.
- **Waktu berhenti** saat modal terbuka: `UIManager.isTimeHeld()` dibaca `SalesController`.

## 7. Peta tombol → fungsi (UI Interaction Mapping) — VERIFIED

| Tombol / kontrol | Penangan | Rantai |
|---|---|---|
| Belanja (B) | `ActionBar.ts` baris 67, 130 | `ui:open-panel{shop}` → router `AngkringanScene` → `ShopPanel.open()` |
| ShopPanel "Beli" | `ShopPanel.buy()` baris 112 | `ctx.actions.buyIngredients(cart)` → `EconomySystem.applyPurchase` → `GameStore.update('beli-bahan')` → `state:changed` → HUD/StockBoard/toast |
| Persiapan / Masak (P) | `ActionBar` baris 68, 88 | → `KitchenPanel.open()` → tombol Masak → `actions.prepare(orders)` → `CookingSystem.prepareProducts` |
| Usaha | `ActionBar` baris 70 | buka `BusinessSheet` (Upgrade, Promosi, Pengantaran, Statistik, Bank, Cabang) + `actions.markOnlineFlag('barHint')` |
| Mulai Berjualan / Buka (Enter) | `ActionBar` baris 85, 139 | `sales:start-request` → `SalesController` → `actions.startSelling()` → fase berjualan |
| Pesanan (O) | `ActionBar` baris 89 | `ui:open-panel{orders}` → `openOnlineOrderPanel` → Terima/Tolak → `actions.acceptOnline/rejectOnline` |
| ❚❚ 1× 2× 3× (Spasi, 1–3) | `ActionBar` baris 92–99 | `sales:set-speed` → `SalesController.setSpeed` → `sales:speed-changed` |
| Kas di HUD | `HUD.ts` baris 61 | `ui:open-panel{bank}` |
| Event di HUD | `HUD.ts` baris 77 | `ui:open-panel{event}` → `showEventInfo` |
| ☰ di HUD / Esc | `HUD.ts` baris 122, `PauseMenu.ts` baris 37 | `ui:open-pause-menu` → `scene.pause()` + `PauseMenu` |
| Menu jeda: Lokasi / Kabar / Panduan | `PauseMenu.ts` baris 59–74 | `ui:open-panel{location/story/guide}` |
| Menu jeda: Suara & grafis | `PauseMenu.ts` baris 87 | `openAudioSettings` → `settings:graphics-changed` → `applyFpsLimit` |
| Menu jeda: Layar penuh | `PauseMenu.ts` baris 94 | `system:toggle-fullscreen` → `main.ts` |
| Menu jeda: Kembali ke menu utama | `PauseMenu.confirmExit()` baris 96–116 | `game:return-to-menu` → `AngkringanScene.returnToMenu` → `ctx.leaveToTitle()` (simpan) → MainMenuScene |
| + / − / fokus | `CameraControls.ts` baris 16–31 | `camera:zoom-in/out/focus-home` → `CameraController` |
| Bank: Simpan/Ambil/Pinjam/Bayar | `BankPanel.ts` | `actions.depositMoney / withdrawDeposit / borrow / repayLoan` |
| Upgrade: Beli | `UpgradePanel.ts` baris 74–76 | `actions.buyUpgrade(id)` (`GameActions.ts` baris 499) → `world:rebuild{reopen:'upgrade'}` (varian gerobak berubah) |
| Lokasi: Pindah | `LocationPanel.ts` baris 89–93 | `actions.moveLocation` → `world:rebuild` → restart scene |
| Promosi: Pasang/Batal | `PromoPanel.ts` baris 69 | `actions.buyAd / cancelAd` |
| Ringkasan hari: Lanjut | `DaySummary.ts` baris 55, 69 | `actions.startNextDay()` |
| Menu utama: Lanjutkan / Main Baru | `MainMenuUI.ts` → `MainMenuScene` | `ctx.continueGame()` / `ctx.startNewGame(lokasi)` → fade → AngkringanScene |
| Shortcut lain | `ActionBar.onKey` baris 130–139 | I promosi, K bank, U upgrade, T statistik, H panduan, N kabar |

Penangan untuk tombol di panel besar (Cabang, Tantangan, Online) tercatat per method di [04_FUNCTION_REGISTRY/src-ui.md](../04_FUNCTION_REGISTRY/src-ui.md) dan dokumen fitur terkait di [05_FEATURES/](../05_FEATURES/README.md).

## 8. Main menu

`MainMenuUI.ts` ditempel di `.layer-screen`. `.main-menu` (baris 533): `absolute; inset 0`, kolom flex, panel di **kiri** (`padding-left: safe + 6vw`). HP `≤640px` (baris 706): panel di **tengah bawah**. HP miring (baris 741): tengah. Panel `.main-menu-panel` lebar `min(400px, 100%)`. Screenshot: `screenshots/main_menu_desktop.png`, `main_menu_mobile.png`.

## 9. Tampilan di kanvas (bukan HTML)

Gelembung pelanggan, koin melayang, nama warga, lampu, dan papan billboard digambar **di kanvas Phaser** (`src/world/CustomerLayer.ts`, `ChallengeLayer.ts`, `LightingSystem.ts`, `src/ads/billboard/BillboardRenderer.ts`). Posisinya mengikuti koordinat dunia isometrik (`tileToWorld`), bukan CSS. Ukurannya berubah ikut zoom kamera.

## 10. Screenshot yang tersedia

| Layar | Desktop | HP |
|---|---|---|
| Menu utama | ![](screenshots/main_menu_desktop.png) | ![](screenshots/main_menu_mobile.png) |
| HUD persiapan | `hud_persiapan_desktop.png` | `hud_persiapan_mobile.png` |
| Belanja, Dapur, Promosi, Upgrade, Bank, Lokasi, Statistik, Panduan, Menu jeda, Changelog | `panel_*_desktop.png`, `menu_jeda_desktop.png`, `changelog_desktop.png` | `*_mobile.png` |

Belum difoto (butuh kondisi permainan khusus): Ringkasan hari, Bangkrut, Pesanan online saat berjualan, Cabang, Tantangan, Kabar Kampung, Akun.
