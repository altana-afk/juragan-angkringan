# 06 — Sistem Event

> Audit 2026-11-30 · versi 0.24.0. Daftar lengkap setiap event beserta **semua** baris pengirim & pendengar ada di [06_EVENT_REGISTRY.md](06_EVENT_REGISTRY.md) (dibuat otomatis). Dokumen ini menjelaskan konsep, alur, dan risikonya.

## 1. Penjelasan sederhana

**Event** = pengumuman. Satu bagian program berteriak "uang berubah!" dan siapa pun yang sedang mendengar akan bereaksi (HUD memperbarui angka, suara "cring" diputar, autosave dijadwalkan). Yang berteriak **tidak perlu tahu** siapa yang mendengar.

Manfaatnya: kamu bisa menambah panel baru yang ikut bereaksi tanpa mengubah kode sistem uang. Risikonya: kalau pendengar lupa "berhenti mendengar" saat panelnya ditutup, ia terus bereaksi diam-diam (kebocoran).

Ada **empat jenis** event di proyek ini:

| Jenis | Contoh | Di mana |
|---|---|---|
| **Event bus game** (buatan sendiri, bertipe) | `state:changed`, `ui:open-panel`, `sales:ended` | `src/core/EventBus.ts` + `src/core/GameEvents.ts` |
| **Event DOM** (browser) | `click`, `keydown`, `pagehide`, `visibilitychange`, `online` | listener di `src/ui/*`, `main.ts`, `pwa.ts` |
| **Event Phaser** | `POINTER_MOVE`, `SHUTDOWN`, `RESIZE`, `FADE_OUT_COMPLETE`, fullscreen | scene, kamera, `main.ts` |
| **Timer** | `scene.time.delayedCall`, `setTimeout`, `setInterval` (hanya di `AudioSystem`) | 41 tempat |

## 2. Cara kerja EventBus — VERIFIED (`src/core/EventBus.ts`)

| Method | Baris | Fungsi |
|---|---|---|
| `on(event, listener)` | 13–21 | Daftarkan pendengar ke `Map<namaEvent, Set<listener>>`. **Mengembalikan fungsi pelepas** — simpan dan panggil saat selesai. |
| `once(event, listener)` | 23–29 | Dengar sekali lalu otomatis lepas. |
| `off(event, listener)` | 31–36 | Lepas pendengar; hapus nama event bila kosong. |
| `emit(event, payload)` | 38–50 | Salin daftar pendengar dulu (aman jika pendengar melepas dirinya), panggil satu per satu; **error di satu pendengar dicatat ke console** (`[EventBus] Listener untuk "…" gagal`) dan tidak menghentikan yang lain. |
| `listenerCount`, `totalListeners` | 52–61 | Hitung pendengar. Dipakai `tests/e2e/smoke.py` untuk mendeteksi kebocoran saat scene dibuat ulang. |

Nama & isi (*payload*) setiap event dikunci oleh interface `GameEvents` (`src/core/GameEvents.ts` baris 18–…). Salah ketik nama event atau isi yang salah → TypeScript menolak saat `npm run typecheck`.

Hanya ada **satu** bus: `ctx.bus` milik `GameContext` (dibuat di `main.ts`).

## 3. Registry ringkas 25 event bus

| Event | Payload | Dikirim oleh | Didengar oleh | Tujuan |
|---|---|---|---|---|
| `state:changed` | `{state, prev, reason}` | `GameStore.update/replace` (baris 39, 47) | 21 tempat: HUD, ActionBar, StockBoard, panel-panel, TutorialCoach, AngkringanScene (×2), SalesController, GameContext (autosave + pencapaian), SoundDirector, analytics | Data permainan berubah |
| `notify` | `{message, kind, durationMs?}` | `GameContext.notify()` (dipakai ratusan tempat) | `UIManager` (toast), `SoundDirector` (suara error) | Pesan singkat ke pemain |
| `camera:zoom-in` / `zoom-out` / `focus-home` | — | `CameraControls` | `CameraController` | Tombol kamera |
| `camera:zoom-changed` | `{zoom…}` | `CameraController` | `CameraControls` | Aktif/nonaktifkan tombol zoom |
| `save:completed` | `{savedAt}` | `GameContext.saveNow()` | `CloudSync` | Picu sinkron awan |
| `ui:open-pause-menu` | — | HUD, PauseMenu | AngkringanScene (pause), PauseMenu | Menu jeda |
| `ui:pause-menu-closed` | — | PauseMenu | AngkringanScene (resume) | |
| `ui:open-panel` | `{panel, tab?}` | 24 tempat (ActionBar, HUD, dll.) | AngkringanScene (membuka panel), analytics | **Router panel** — lihat §4 |
| `ui:panel-closed` | `{panel}` | ShopPanel, KitchenPanel | **tidak ada** | POTENTIAL ISSUE: event tanpa pendengar ([14](14_TECHNICAL_AUDIT.md) L-01) |
| `sales:start-request` | — | ActionBar | SalesController | Tombol "Buka" |
| `sales:set-speed` / `sales:speed-changed` | `{speed}` | ActionBar / SalesController | SalesController / ActionBar | Kecepatan 1×/2×/… |
| `sales:status` | `{seatsTaken, seatsTotal, groups}` | SalesController (tiap 250 ms) | HUD | Indikator kursi |
| `sales:ended` | — | SalesController | AngkringanScene → `showDaySummary` | Malam selesai |
| `story:hint` | `{show, kind}` | 7 tempat | TutorialCoach | Tanda petunjuk |
| `story:notice` | `StoryNotice` | GameContext (dari GameActions) | AngkringanScene | Kabar cerita |
| `world:rebuild` | `{reopen?, inPlace?}` | LocationPanel, UpgradePanel | AngkringanScene | Bangun ulang dunia |
| `achievement:unlocked` | `{id}` | GameContext | SoundDirector, analytics | |
| `settings:graphics-changed` | `{lowPower}` | MainMenuScene, PauseMenu | main.ts (`applyFpsLimit`) | Mode hemat daya |
| `game:return-to-menu` | — | PauseMenu, Bankrupt, CloudSync | AngkringanScene, CloudSync | Keluar ke menu |
| `cloud:save-replaced` | — | CloudSync | MainMenuScene | Save diganti dari akun |
| `system:toggle-fullscreen` | — | MainMenuScene, PauseMenu | main.ts | |
| `system:fullscreen-changed` | `{active}` | main.ts | PauseMenu | |

## 4. Diagram publisher → subscriber

```mermaid
flowchart LR
  subgraph Pengirim
    GS[GameStore]
    GCX[GameContext]
    AB[ActionBar]
    HUD1[HUD]
    CC[CameraControls]
    SCt[SalesController]
    PM[PauseMenu]
    LP[LocationPanel / UpgradePanel]
    CS[CloudSync]
    CamC[CameraController]
  end
  subgraph Pendengar
    UIs[HUD, panel, StockBoard, TutorialCoach]
    SCN[AngkringanScene]
    AUTO[GameContext autosave]
    SND[SoundDirector]
    TOAST[UIManager toast]
    MAIN[main.ts]
    CamC2[CameraController]
  end
  GS -- state:changed --> UIs & SCN & AUTO & SND & SCt
  GCX -- notify --> TOAST & SND
  GCX -- save:completed --> CS
  GCX -- achievement:unlocked --> SND
  AB -- ui:open-panel --> SCN
  AB -- sales:start-request / set-speed --> SCt
  SCt -- sales:status --> HUD1
  SCt -- sales:ended --> SCN
  SCt -- sales:speed-changed --> AB
  CC -- camera:* --> CamC2
  CamC -- camera:zoom-changed --> CC
  HUD1 -- ui:open-pause-menu --> SCN
  PM -- ui:pause-menu-closed / game:return-to-menu --> SCN
  PM -- settings:graphics-changed / system:toggle-fullscreen --> MAIN
  LP -- world:rebuild --> SCN
```

## 5. Contoh alur nyata

### A. Pemain membeli bahan

```mermaid
sequenceDiagram
  participant P as Pemain
  participant SP as ShopPanel
  participant GA as GameActions
  participant ST as GameStore
  participant L as Pendengar
  P->>SP: klik "Beli"
  SP->>GA: buyIngredients(cart)
  GA->>ST: update('beli-bahan', applyPurchase)
  ST->>ST: clone → ubah → validateState
  ST-->>L: emit state:changed {reason:'beli-bahan'}
  L->>L: HUD: uang baru · StockBoard: stok baru · ShopPanel.refresh()
  L->>L: SoundDirector: suara · GameContext: jadwalkan autosave 1,5 dtk · cek pencapaian
  GA-->>SP: ActionResult ok + message
  SP->>P: toast "Belanja … berhasil"
```

### B. Membuka panel lewat router

`ActionBar` mengirim `ui:open-panel {panel:'shop'}` → `AngkringanScene` (baris 121–167) memeriksa fase & modal yang terbuka → `shop.open()` hanya saat `persiapan`. Panel `story`, `storage`, `event`, `guide` boleh dibuka di atas modal lain; panel lain ditolak bila sudah ada modal.

### C. Malam berakhir

`SalesController` melihat jam ≥ tutup → `actions.finishSelling()` (state berubah, fase `evaluasi`) → `sales:ended` → `AngkringanScene` menunggu 600 ms → `showDaySummary()`.

## 6. Event DOM, Phaser & timer

Tabel per baris: [06_EVENT_REGISTRY.md §B dan §C](06_EVENT_REGISTRY.md). Ringkasan pola:

- **Listener global yang hidup selama aplikasi** (sengaja tidak dilepas): `main.ts` (`pagehide`, `visibilitychange`, `error`, `unhandledrejection`, `orientationchange`), `pwa.ts` (`beforeinstallprompt`, `appinstalled`, `load`, `visibilitychange`), `SoundDirector` (`pointerdown`, `keydown`, klik `#ui-root`), `CloudSync` (`visibilitychange`), `adRuntime` (`online`), `UIManager` (`keydown`).
- **Listener per scene/komponen** — dilepas di `destroy()`/`cleanup()`: `PauseMenu`, `ActionBar`, `CameraController`, `SalesController`, `BusinessSheet`, debug key di `AngkringanScene`.
- **Listener per panel** — dipasang saat `open()`, dilepas di `onClose` modal: ShopPanel, KitchenPanel, PromoPanel, UpgradePanel, StoragePanel, BankPanel (VERIFIED).
- **Phaser**: `this.events.once(SHUTDOWN, cleanup)` pada setiap scene; listener `scale RESIZE` LoadingScene dilepas saat SHUTDOWN.

## 7. Siklus hidup listener di AngkringanScene

`create()` menyimpan semua pelepas di `this.unsubscribers` (baris 115–191). `cleanup()` (baris 421–…) yang dipicu `SHUTDOWN`: panggil semua pelepas → `sales.destroy()` → `destroy()` setiap komponen UI → lepas debug key & input Phaser → `closeAllModals()` (yang juga melepas listener panel) → matikan suara suasana → hancurkan cuaca & cahaya. Karena `scene.restart()` dipakai saat pindah lokasi, urutan ini penting agar listener tidak berlipat.

## 8. Analisis risiko

| Risiko | Status | Bukti |
|---|---|---|
| Listener ganda saat scene di-restart | Terlindungi | `cleanup()` lengkap; `smoke.py` membandingkan `totalListeners()` |
| Event tanpa pendengar | POTENTIAL ISSUE (rendah) | `ui:panel-closed` |
| Listener global tidak pernah dilepas | Disengaja | lihat §6; aman karena aplikasi hanya punya satu instance (hot-reload Vite menghancurkan game lama di `main.ts` baris 131–133, tetapi listener `window` dari `bootstrap()`/`SoundDirector` **tidak** ikut dilepas → listener ganda hanya saat pengembangan dengan hot reload; POTENTIAL ISSUE, hanya dev) |
| `state:changed` sangat ramai | Perhatian performa | dipancarkan setiap perubahan, termasuk tiap kemajuan jam saat berjualan; 21 pendengar; setiap `update()` menyalin seluruh state (`structuredClone`). Lihat [14](14_TECHNICAL_AUDIT.md) M-01 |
| Rantai UI berantai | Terkendali | pendengar `state:changed` memanggil `render()` panel; tidak ditemukan pendengar yang memanggil `store.update` sinkron di dalam `state:changed` kecuali pemeriksaan pencapaian yang sengaja ditunda `queueMicrotask` (`GameContext.ts` baris 52) dan tidak dijalankan untuk reason `pencapaian` (mencegah lingkaran) |
| Handler suara di setiap input | Rendah, idempoten | `SoundDirector` memanggil `audio.setMusic(true)` di setiap `pointerdown`/`keydown` (baris 25–30) — lihat [14](14_TECHNICAL_AUDIT.md) L-07 |
| Ketergantungan antar-event | Ada, sengaja | `sales:start-request` → `state:changed` → `sales:status`; `world:rebuild` → restart scene → semua listener dibuat ulang |

## 9. Menambah event baru (ringkas)

1. Tambahkan nama + tipe payload di `interface GameEvents` (`src/core/GameEvents.ts`).
2. Kirim: `ctx.bus.emit('nama:event', payload)`.
3. Dengar: `const off = ctx.bus.on('nama:event', handler)` dan **simpan `off`**; panggil di `destroy()`/`cleanup()`/`onClose`.
4. Perbarui [06_EVENT_REGISTRY.md](06_EVENT_REGISTRY.md) (jalankan ulang generator, lihat [DOCUMENTATION_MAINTENANCE.md](DOCUMENTATION_MAINTENANCE.md)).
