# 10 — Alur & Siklus Hidup Game

> Audit 2026-11-30 · versi 0.24.0. Semua langkah VERIFIED dari kode kecuali diberi label lain.

## 1. Gambaran (sederhana)

```mermaid
flowchart TD
  A[Pemain membuka link / ikon aplikasi] --> B[Browser memuat index.html + kode]
  B --> C[main.ts: siapkan layanan & Phaser]
  C --> D[Layar loading: menyiapkan gambar]
  D --> E[Menu utama: kampung malam di latar]
  E -->|Lanjutkan| F{Save bisa dimuat?}
  F -- ya --> G[Permainan]
  F -- tidak --> F2[Tawarkan cadangkan & mulai baru] --> G
  E -->|Main baru| G
  G --> H[Persiapan: belanja, masak, promosi, upgrade]
  H -->|Buka| I[Berjualan: jam berjalan, pelanggan datang]
  I -->|jam 02.00| J[Evaluasi: ringkasan hari]
  J -->|Lanjut| H
  J -->|kas minus 3 hari| K[Bangkrut → main baru]
  G -->|Menu jeda → kembali| E
  G -->|tutup tab| L[Simpan otomatis]
```

## 2. Langkah demi langkah

### 1–3. Membuka game, memuat aplikasi, inisialisasi sistem
1. Browser mengunduh `index.html` → `<script type="module" src="/src/main.ts">` (di build: berkas JS ber-hash di `dist/assets/`). Jika PWA sudah terpasang, file datang dari cache service worker (`pwa/sw.js`).
2. Saat modul dimuat: `main.css` dipasang; `i18n.ts` menentukan bahasa **sekali** (`?lang=` → pilihan tersimpan → pemain lama = Indonesia → bahasa browser) — `detectLanguage()` baris 30–48.
3. `bootstrap()` (`src/main.ts`): `GRAPHICS.init()`, `MOTION.init()` → `new GameContext()` (EventBus, GameStore berisi state awal, GameActions, SaveSystem dengan `detectStorage()`) → `initPwa()` → `new UIManager(#ui-root)` → `initAnalytics()` → `new CloudSync()` → `new AudioSystem()` + `attachSoundDirector()` → `new Phaser.Game(...)` → listener global (fullscreen, resize, autosave saat tab ditutup, error global).

### 4. Pemeriksaan save
Belum dimuat di tahap ini. Menu utama hanya membaca **ringkasan** (`ctx.saves.summary()` → hari & uang) untuk tombol "Lanjutkan". `CloudSync` dapat memuat save akun bila pemain pernah login (`juragan-angkringan:akun`).

### Loading
`BootScene` → `LoadingScene`: `preload()` antre atlas & PNG objek kustom → `create()` daftarkan atlas → `update()` menjalankan 22 `ART_JOBS` (gambar prosedural) dengan anggaran ±12 ms per frame sehingga bilah progres tetap bergerak → set filter halus untuk tekstur cahaya → `registerCustomArt` → `ensureWorldAnimations` → `MainMenuScene`.

### 5. Menu utama — `MainMenuScene`
- Membangun dunia `main-street` sebagai latar, jam pratinjau 21.15, kamera melayang (`update()` memakai sinus).
- `MainMenuUI`: Lanjutkan, Main Baru (pilih lokasi), Hapus save, Layar penuh, Suara & grafis, Akun (jika Firebase), Bahasa, Changelog.
- Mendengar `cloud:save-replaced` & perubahan login untuk memperbarui tombol.

### 6. Memulai permainan — `MainMenuScene.startGame()`
- **Lanjutkan** → `ctx.continueGame()`: `SaveSystem.load()` (parse → migrasi → validasi → cek segel) → `syncBranchNames` → `store.replace(state,'load')` → `actions.syncUnlocks()` → autosave aktif. Gagal → modal "Simpanan tidak bisa dimuat" → `quarantine()` lalu main baru.
- **Main baru** → `ctx.startNewGame(lokasi)`: `store.reset()`, set lokasi, autosave aktif, `saveNow()`.
- Analytics `game_continue` / `game_new`; fade-out 380 ms → `AngkringanScene`.

### 7. Gameplay dimulai — `AngkringanScene.create()`
Membangun dunia peta `state.mapId` + varian upgrade → cahaya sesuai jam → kamera → komponen HUD (HUD, ActionBar, TutorialCoach, StockBoard, CameraControls, PauseMenu) → `SalesController` → panel (Belanja, Dapur, Promosi, Upgrade, Gudang, Bank, Lokasi) → efek cuaca → suara suasana → listener bus (router panel, pause, ringkasan, rebuild, bangkrut, kartu hari) → fade-in → kartu hari / ringkasan (jika dimuat saat evaluasi) / layar bangkrut → toast sambutan & petunjuk kontrol.

### 8. Sistem yang berjalan selama permainan

| Fase | Apa yang berjalan | Dokumen fitur |
|---|---|---|
| **Persiapan** (jam berhenti di 17.00) | Pemain belanja (`buyIngredients`), masak (`prepare`), atur harga, promosi, upgrade, bank, pindah lokasi, cabang, membaca kabar | [01](05_FEATURES/01_belanja_dan_ekonomi.md), [03](05_FEATURES/03_resep_dan_memasak.md), [04](05_FEATURES/04_harga_jual.md), [09](05_FEATURES/09_promosi_iklan_harian.md), [10](05_FEATURES/10_upgrade.md), [11](05_FEATURES/11_bank.md), [13](05_FEATURES/13_cabang.md) |
| **Berjualan** (17.00 → 02.00) | `startSelling` (pesanan borongan, tantangan hari) → setiap frame `SalesController.update`: jam maju 1,5 menit/detik × kecepatan (0–3×), pelanggan datang & dilayani, pesanan online per menit, obrolan warga, tantangan; waktu berhenti saat modal terbuka | [05](05_FEATURES/05_pelanggan_dan_penjualan.md), [12](05_FEATURES/12_pesanan_online_kurir.md), [15](05_FEATURES/15_tantangan_kampung_minigame.md), [16](05_FEATURES/16_obrolan_warga.md) |
| **Evaluasi** | `finishSelling` → `closeDay`: biaya operasional, popularitas, laporan, riwayat, cek utang/bangkrut → `sales:ended` → `DaySummary` | [06](05_FEATURES/06_tutup_hari_laporan_popularitas.md) |
| **Ganti hari** | `startNextDay`: buang stok basi, cuaca baru, hari +1, jam 17.00, ledger baru, event acak, reset online → `state:changed` → kartu hari, cerita/ending | [07](05_FEATURES/07_waktu_hari_cuaca.md), [08](05_FEATURES/08_lokasi_dan_event_harian.md), [14](05_FEATURES/14_cerita_kabar_kampung.md) |

Setelah **setiap** perubahan state (selama sesi bermain) `GameContext` memeriksa pencapaian baru di microtask terpisah.

### 9–10. Interaksi pemain & pembaruan data
Lihat peta tombol di [07_UI/README.md §7](07_UI/README.md) dan alur `GameActions → GameStore → state:changed` di [03 §8](03_SYSTEM_ARCHITECTURE.md).

### 11. Autosave / manual save
- Tidak ada tombol "Simpan" manual. Penyimpanan otomatis:
  - 1,5 detik setelah perubahan (throttle — perubahan beruntun digabung), kecuali reason `load`/`title-screen`;
  - `pagehide` dan `visibilitychange → hidden` → `flushSave()`;
  - keluar ke menu → `leaveToTitle()` → `saveNow()` lalu autosave dimatikan.
- Setiap simpan sukses → `save:completed` → `CloudSync` dapat mengunggah ke akun.
- Saat berjualan, jam berubah terus → praktis tersimpan tiap ±1,5 detik.

### 12. Keluar dari game
- **Menu jeda → Kembali ke menu utama**: konfirmasi → `game:return-to-menu` → simpan → fade → `MainMenuScene`; `AngkringanScene.cleanup()` melepas semua listener & komponen.
- **Menutup tab/aplikasi**: `pagehide` menyimpan. Tidak ada konfirmasi keluar.
- **Bangkrut**: layar `Bankrupt` → main baru (`newGameAfterBankrupt`) atau ke menu.

## 3. Siklus hidup sistem penting

| Sistem | Dibuat | Hidup sampai | Dihancurkan |
|---|---|---|---|
| `GameContext`, `EventBus`, `GameStore`, `SaveSystem` | `bootstrap()` | Tab ditutup | Tidak pernah (singleton) |
| `UIManager`, `AudioSystem`, `CloudSync` | `bootstrap()` | Tab ditutup | `UIManager.destroy()` ada tetapi tidak dipanggil di `main.ts` |
| Atlas & tekstur | `LoadingScene` | Tab ditutup | — |
| Dunia menu utama | `MainMenuScene.create` | Mulai bermain | `SHUTDOWN` → `world.destroy()` |
| Dunia permainan, kamera, cahaya, cuaca, `SalesController`, komponen HUD | `AngkringanScene.create` | Keluar ke menu / pindah lokasi / upgrade varian (restart) | `SHUTDOWN` → `cleanup()` |
| Panel | `AngkringanScene.create` (objek), DOM saat `open()` | Modal ditutup | `onClose` |
| Simulasi malam (`SalesSimulation`) | `SalesController.createSim` saat buka / dimuat saat berjualan | Jam tutup | `finishSelling` |
| `AdManager` (iklan) | `getAdManager()` pertama kali | Tab ditutup | — (mati bila tidak dikonfigurasi) |

## 4. Save & load (flowchart)

```mermaid
flowchart TD
  subgraph Simpan
    A[state:changed] --> B{autosave aktif<br/>& reason bukan load/title-screen?}
    B -- ya --> C[scheduleSave 1,5 dtk]
    C --> D[saveNow]
    E[pagehide / tab disembunyikan / keluar ke menu] --> D
    D --> F[SaveSystem.serialize: version 14, savedAt, seal, state]
    F --> G{setItem berhasil?}
    G -- ya --> H[emit save:completed → CloudSync]
    G -- tidak --> I[toast error sekali]
  end
  subgraph Muat
    J[Lanjutkan] --> K[getItem save]
    K --> L{ada?}
    L -- tidak --> L2[Belum ada data simpanan]
    L -- ya --> M[JSON.parse]
    M -->|gagal| X[SaveError: rusak]
    M --> N[migrateSave: versi ≤ 14?]
    N -->|lebih baru / tak dikenal| X
    N --> O[MIGRATIONS v→v+1 sampai 14]
    O --> P[validateState]
    P -->|gagal| X
    P --> Q{segel cocok?}
    Q -- tidak --> R[tampered = true]
    Q -- ya --> S[store.replace 'load']
    R --> S
    X --> Y[modal: cadangkan ke :rusak & mulai baru]
  end
```
