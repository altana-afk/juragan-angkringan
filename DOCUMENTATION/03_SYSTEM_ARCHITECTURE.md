# 03 — Arsitektur Sistem

> Audit 2026-11-30 · versi 0.24.0. Semua klaim di bawah **VERIFIED** dari kode kecuali diberi label lain. Prinsip desain asli pengembang tercatat juga di `docs/ARCHITECTURE.md`.

## 1. Penjelasan sederhana

Game ini dibangun berlapis seperti **restoran**:

1. **Dapur belakang (logika)** — `src/core/`, `src/systems/`, `src/data/`, `src/config/`, `src/utils/`. Di sini semua hitungan terjadi (harga, stok, pelanggan, laporan). Lapisan ini **tidak tahu** soal gambar atau tombol, jadi bisa diuji tanpa browser.
2. **Ruang makan (tampilan dunia)** — `src/scenes/`, `src/world/`, `src/graphics/`. Phaser menggambar kampung isometrik, pelanggan berjalan, lampu menyala.
3. **Meja kasir & papan menu (UI)** — `src/ui/` + `src/styles/main.css`. Tombol dan panel HTML di atas kanvas.
4. **Pengeras suara (EventBus)** — menghubungkan ketiganya tanpa harus saling "kenal" langsung.

Aturan emasnya: **semua perubahan data lewat `GameStore.update()`**, lalu semua yang perlu tahu akan diberi kabar lewat event `state:changed`.

## 2. Lapisan & arah ketergantungan

```mermaid
flowchart TB
  subgraph Tampilan
    SC[scenes/] --> WO[world/]
    SC --> UI[ui/]
    WO --> GR[graphics/]
    GR --> AS[assets/]
    ADS[ads/] --> WO
  end
  subgraph Logika
    CO[core/<br/>EventBus, GameStore, GameContext, GameState]
    SY[systems/<br/>GameActions + aturan]
    DA[data/ JSON + validator]
    CF[config/]
    UT[utils/, iso/]
  end
  UI --> CO
  UI --> SY
  WO --> SY
  WO --> CO
  SC --> CO
  CO --> SY
  SY --> DA
  SY --> CF
  SY --> UT
  DA --> I18N[i18n/]
  MAIN[main.ts] --> SC & CO & UI & AUD[audio/] & CL[cloud/] & PWA[pwa/] & AN[analytics/]
```

Jumlah import antar-folder (data mentah di [12a_DEPENDENCY_DATA.md](12a_DEPENDENCY_DATA.md)): `scenes → ui` 30, `scenes → world` 14, `data → i18n` 28, `graphics → world` 10. Catatan: `core → systems` (5 import) berarti lapisan inti juga memakai sistem — ini menyimpang dari tabel di `docs/ARCHITECTURE.md`; lihat [12_DEPENDENCY_MAP.md](12_DEPENDENCY_MAP.md).

## 3. Entry point & inisialisasi

**File:** `src/main.ts`, function `bootstrap()` (baris 34–123), dipanggil sekali di baris 125.

```mermaid
sequenceDiagram
  participant B as Browser
  participant H as index.html
  participant M as main.ts bootstrap()
  participant P as Phaser.Game
  B->>H: buka halaman
  H->>M: <script type=module src=/src/main.ts>
  Note over M: import main.css, i18n mendeteksi bahasa saat modul dimuat
  M->>M: document.lang = lang(); GRAPHICS.init(); MOTION.init()
  M->>M: ctx = new GameContext()  (EventBus, GameStore, GameActions, SaveSystem)
  M->>M: initPwa(); ui = new UIManager(#ui-root, bus)
  M->>M: initAnalytics(ctx); ctx.cloud = new CloudSync(ctx, ui)
  M->>M: audio = new AudioSystem(); attachSoundDirector(...)
  M->>P: new Phaser.Game({ scene:[Boot,Loading,MainMenu,Angkringan], parent:'game-root' })
  P->>P: preBoot: registry.set(gameContext, uiManager, audio)
  M->>M: pasang listener: fullscreen, resize, pagehide/visibilitychange (flushSave), error global
  P->>P: BootScene.create → LoadingScene
  P->>P: LoadingScene.preload (atlas) → update (membuat gambar prosedural bertahap ≤12 ms/frame)
  P->>P: MainMenuScene (dunia latar + MainMenuUI)
  P->>P: AngkringanScene (permainan)
```

Urutan rinci tiap scene ada di [10_GAME_FLOW.md](10_GAME_FLOW.md).

**Bagaimana scene mendapat layanan:** `main.ts` menyimpan `GameContext`, `UIManager`, dan `AudioSystem` ke *registry* Phaser (kotak titipan bersama) di `preBoot`. Scene mengambilnya lewat `getContext()`, `getUI()`, `getAudio()` di `src/scenes/sceneKeys.ts` baris 14–30. Jika belum ada, dilempar error berbahasa Indonesia.

## 4. Manajemen scene

| Scene | File | Tugas |
|---|---|---|
| `BootScene` | `src/scenes/BootScene.ts` | Matikan menu klik kanan, langsung pindah ke Loading. |
| `LoadingScene` | `src/scenes/LoadingScene.ts` | `preload()`: antre atlas PNG + gambar objek kustom. `create()`: daftarkan atlas. `update()`: jalankan `ART_JOBS` (pembuat gambar prosedural) maks. ±12 ms per frame sambil menggambar bilah progres; selesai → MainMenu. |
| `MainMenuScene` | `src/scenes/MainMenuScene.ts` | Dunia malam sebagai latar (kamera melayang, tidak interaktif) + `MainMenuUI` (Lanjutkan / Main Baru / pengaturan / akun / changelog). Fade-out → Angkringan. |
| `AngkringanScene` | `src/scenes/AngkringanScene.ts` | Permainan: membangun dunia, kamera, cahaya, cuaca, semua komponen UI & panel, `SalesController`; mendengar event untuk membuka panel, pause, pindah lokasi (restart scene), ringkasan hari, bangkrut, kembali ke menu. |

Kunci nama scene: `SCENES` di `src/scenes/sceneKeys.ts`. Pindah lokasi/upgrade tertentu memicu `world:rebuild` → `scene.restart()` dengan posisi kamera yang dipertahankan (baris 171–178).

## 5. Game loop

Phaser memanggil `update(time, delta)` setiap frame (±60 kali per detik; 30 di mode hemat daya — `applyFpsLimit()` di `main.ts`).

`AngkringanScene.update()` (baris 234–241) memanggil berurutan:

1. `weather.update()` — partikel hujan/panas.
2. `cameraController.update()` — geser kamera keyboard/inersia.
3. `sales.update(delta)` — **jantung malam berjualan** (`src/world/SalesController.ts`):
   - jam permainan maju `delta/1000 × 1,5 menit × kecepatan` (`SIM_CONFIG.minutesPerSecond = 1.5`, `src/systems/SalesSimulation.ts` baris 83), kecuali waktu sedang **ditahan** (`ui.isTimeHeld()` — ada modal/dialog terbuka);
   - jam disimpan lewat `ctx.actions.setClock()` → `GameStore.update()`;
   - pelanggan datang/duduk/pesan/pergi lewat `SalesSimulation` → `actions.serveCustomer()` / `customerWalkedAway()`;
   - pesanan online diproses per menit (`tickOnline()`);
   - status kursi dikirim tiap 250 ms (`sales:status`);
   - saat jam tutup (02.00 = menit 1560) → `actions.finishSelling()` dan event `sales:ended`.
4. `lighting.update()` — kedip lampu, gelap-terang sesuai jam.
5. `world.billboards?.update()` — billboard iklan (jika ada).

Di luar fase berjualan, jam tidak berjalan sendiri; waktu maju saat pemain memasak/berbelanja tidak ada (PARTIALLY VERIFIED: tidak ditemukan pemanggilan `setClock` di luar `SalesController` dan alat debug).

## 6. Pipeline rendering

- **Dua lapisan halaman** (`index.html`): `#game-root` (kanvas Phaser, `position:absolute; inset:0`) dan `#ui-root` di atasnya (`z-index:10`). Lihat [07_UI/README.md](07_UI/README.md).
- **Phaser**: `pixelArt: true`, `roundPixels: true`, skala `RESIZE` (kanvas = ukuran jendela), WebGL atau Canvas.
- **Dunia isometrik**: `buildWorld()` (`src/world/WorldBuilder.ts` baris 108) menaruh gambar lantai (satu tekstur besar per peta), lalu setiap objek peta di posisi `tileToWorld(x, y)` (`src/iso/IsoMath.ts`). 1 ubin = 32×16 px dunia (seni digambar 64×32, ditampilkan skala ½).
- **Urutan tumpuk (depth)**: `src/world/depth.ts` — lantai −1.000.000, decal −500.000, objek dari posisi alas (`depthKey(x+y)`×100), kabel 900.000, cahaya 1.000.000, debug 2.000.000. Benda yang lebih "depan" (x+y lebih besar) digambar belakangan.
- **Cahaya malam**: `LightingSystem` (`src/world/LightingSystem.ts`) — lapisan gelap + titik cahaya dari lampu peta, mengikuti `clockMinutes` dan redup cuaca.
- **Kamera**: `CameraController` — zoom hanya kelipatan 2 (2, 4, 6, 8) agar piksel rata (`GAME_CONFIG.camera`).

## 7. Input

| Sumber | Ditangani oleh | Contoh |
|---|---|---|
| Sentuh/mouse di dunia | Phaser input (`activePointers: 3`) → `CameraController`, `AngkringanScene.onPointerMove` | geser, cubit-zoom, hover ubin |
| Klik tombol HTML | listener `click` di komponen `src/ui/*` (dibuat lewat `el(..., { onClick })` di `src/ui/dom.ts`) | Belanja, Masak, Buka |
| Keyboard | listener `keydown` di `UIManager` (Esc menutup modal), `PauseMenu`, `ActionBar`, `CameraController`, `SalesController`, panel tertentu | Esc, panah, angka kecepatan |
| Sistem/browser | `pagehide`, `visibilitychange`, `online`, `resize`, `orientationchange` | autosave saat tab ditutup |

Rincian semua listener: [06_EVENT_SYSTEM.md](06_EVENT_SYSTEM.md).

## 8. Manajemen state

```mermaid
flowchart LR
  A[Tombol / dunia] -->|memanggil| GA[GameActions.method]
  GA -->|run reason, apply| ST[GameStore.update]
  ST -->|structuredClone + mutate| D[draft]
  D -->|validateState| V{valid?}
  V -- tidak --> E[error dilempar, state lama utuh<br/>GameActions mengubahnya jadi ActionResult ok:false]
  V -- ya --> N[state baru]
  N -->|emit state:changed state, prev, reason| L[21 listener: HUD, panel, autosave, audio, scene...]
```

- **Satu sumber kebenaran:** `GameStore` (`src/core/GameStore.ts`). `get()` memberi state hanya-baca; `update(reason, mutate)` (baris 33–40) menyalin seluruh state, menjalankan perubahan, **memvalidasi**, lalu mengganti & mengumumkan.
- **Pintu aksi:** `GameActions` (`src/systems/GameActions.ts`) — 40+ method (`buyIngredients`, `prepare`, `startSelling`, `finishSelling`, `startNextDay`, bank, online, cabang, tantangan…). Semua lewat helper `run()` (baris 91) yang mengembalikan `ActionResult` = `{ok:true, value, message}` atau `{ok:false, code, message}`. Aturan yang dilanggar dilempar sebagai `GameRuleError` lalu ditangkap di sini, jadi UI cukup menampilkan `message`.
- **Reason** (alasan perubahan, mis. `'beli-bahan'`, `'masak'`, `'load'`) dipakai pendengar untuk memutuskan reaksi (mis. `load` tidak memicu autosave; suara "unlock" tidak diputar saat load).

## 9. Event

`EventBus<GameEvents>` (`src/core/EventBus.ts`) — 25 event bertipe di `src/core/GameEvents.ts`. `on()` mengembalikan fungsi pelepas. Kesalahan di satu listener ditangkap dan dicatat, tidak menghentikan listener lain. Lengkap: [06_EVENT_SYSTEM.md](06_EVENT_SYSTEM.md).

## 10. Aset

Atlas pixel art dari `src/assets/atlas/*.png|json` dimuat Phaser; gambar yang belum digambar ulang dibuat **prosedural** oleh kode (`src/graphics/`) saat loading; ikon bahan/menu dibuat dari bentuk + warna di JSON. Lengkap: [08_ASSETS/ASSET_PIPELINE.md](08_ASSETS/ASSET_PIPELINE.md).

## 11. Audio

`AudioSystem` (Web Audio, prosedural) dibuat di `main.ts`; `attachSoundDirector()` (`src/audio/SoundDirector.ts`) menerjemahkan event (`state:changed`, `achievement:unlocked`, `notify` error, klik tombol) menjadi suara. Konteks audio baru dibuat setelah gestur pertama pengguna. Lihat [05_FEATURES/20_audio.md](05_FEATURES/20_audio.md).

## 12. Penyimpanan data

`GameContext` menjadwalkan autosave 1,5 detik setelah perubahan (`AUTOSAVE_DELAY_MS`, baris 12) hanya saat sesi bermain; `SaveSystem` menulis JSON bersegel ke LocalStorage. Rincian & migrasi: [09_DATA_STRUCTURE.md](09_DATA_STRUCTURE.md), [05_FEATURES/18_save_dan_load.md](05_FEATURES/18_save_dan_load.md).

## 13. UI

`UIManager` (`src/ui/UIManager.ts`) membuat 4 lapisan di `#ui-root`: `hud`, `screen`, `modal` (z-index 30), `toast` (z-index 40); mengelola modal (Esc/klik latar menutup), toast (maks. 3), dan "penahan waktu". Lengkap: [07_UI/README.md](07_UI/README.md).

## 14. Sistem gameplay & utilitas

Daftar 25 fitur: [05_FEATURES/README.md](05_FEATURES/README.md). Utilitas: `src/utils/formatting.ts` (Rupiah, jam), `calendar.ts` (tanggal dari nomor hari; Hari 1 = Senin 6 Juli 2026), `random.ts` (`SeededRandom`, acak yang bisa diulang dengan benih sama — penting agar simulasi bisa diuji).

## 15. Komponen sampingan

- **Backend iklan** `server/ads/` — server HTTP Node terpisah; tidak dipakai game kecuali `VITE_ADS_CONFIG_URL` diisi.
- **Editor peta** `tools/map-editor/` — aplikasi web kedua (`vite.editor.config.ts`) dengan server penyimpan file. Tidak ikut build game.
