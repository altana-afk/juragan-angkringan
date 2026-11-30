# Function & Class Registry — src/scenes — scene Phaser

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/scenes/AngkringanScene.ts`

- **Class `AngkringanScene`** (baris 57–443) `extends Phaser.Scene` — Scene utama permainan: dunia angkringan isometrik + HUD. Stage 2+ akan menambahkan panel belanja, dapur, simulasi pelanggan, dll. di sini.

### `AngkringanScene.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 72–74
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.create()`

- **Jenis:** method
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 76–232
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `data?` | `{ rebuilt?: { scrollX: number; scrollY: number; zoom: number }; reopen?: PanelId; moved?: boolean }` | — |

- **Memanggil:** `buildWorld`, `cleanup`, `delayedCall`, `emit`, `fadeIn`, `formatDateLong`, `get`, `getAudio`, `getContext`, `getMap`, `getUI`, `hasOpenModal`, `isDebugMode`, `isPaused`, `newGameAfterBankrupt`, `notify`, `on`, `onStoryNotice`, `once`, `open`, `openBranchPanel`, `openDeliveryPanel`, `openGuide`, `openOnlineOrderPanel`, `openStoryPanel`, `pause`, `querySelector`, `rebuildWorldInPlace`, `restart`, `resume`, `returnToMenu`, `set`, `setAmbience`, `setCursor`, `setScroll`, `setTimeOfDay`, `setWeatherDim`, `setZoom`, `setupDebug`, `showAchievements` … (+8)
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `state:changed` (baris 116), on `ui:open-pause-menu` (baris 117), on `ui:pause-menu-closed` (baris 118), on `game:return-to-menu` (baris 121), on `story:notice` (baris 122), on `ui:open-panel` (baris 123), emit `story:hint` (baris 159), on `sales:ended` (baris 168), on `world:rebuild` (baris 169), on `state:changed` (baris 179), on `Phaser.Input.Events.POINTER_MOVE` (baris 194), on `Phaser.Input.Events.GAME_OUT` (baris 195), once `Phaser.Scenes.Events.SHUTDOWN` (baris 202), once `Phaser.Scenes.Events.SHUTDOWN` (baris 231)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.update()`

- **Jenis:** method
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 234–241
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `time` | `number` | — |
| `delta` | `number` | — |

- **Memanggil:** `update`, `updateDebug`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.onPointerMove()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 243–252
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `pointer` | `Phaser.Input.Pointer` | — |

- **Memanggil:** `isDragging`, `pickTile`, `positionToCamera`, `setCursor`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.sparkleAtCart()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 255–277
- **Tujuan:** Percikan cahaya di sekitar gerobak setelah upgrade terpasang. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `add`, `destroy`, `find`, `get`, `getMap`, `image`, `random`, `round`, `setAlpha`, `setDepth`, `setScale`, `setTint`, `tileToWorld`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.newGameAfterBankrupt()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 279–283
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `fadeOut`, `once`, `restart`, `startNewGame`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`
- **Event:** once `Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE` (baris 282)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.onStoryNotice()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 286–295
- **Tujuan:** Toast untuk kabar sistem cerita. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `notice` | `StoryNotice` | — |

- **Memanggil:** `find`, `namedById`, `notify`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.showEnding()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 298–325
- **Tujuan:** Akhir cerita: dialog penutup, lalu kartu akhir. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `el`, `emit`, `endingById`, `get`, `getUI`, `hasOpenModal`, `markStoryFlag`, `namedHearts`, `openDialogue`, `openModal`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`
- **Event:** emit `ui:open-panel` (baris 319)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.returnToMenu()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 327–332
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `fadeOut`, `isPaused`, `leaveToTitle`, `once`, `resume`, `start`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`
- **Event:** once `Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE` (baris 331)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.setupDebug()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 336–343
- **Tujuan:** ---------- mode debug (?debug di URL) ---------- _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `addEventListener`, `append`, `buildDebugTools`, `el`, `getUI`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`
- **Event:** addEventListener `keydown` (baris 342)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.buildDebugTools()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 346–359
- **Tujuan:** Tombol mode debug: membuka panel untuk menguji semua fitur (stok, waktu, upgrade, cerita, tantangan…). _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `addEventListener`, `debugCallNamed`, `debugChallenge`, `el`, `getUI`, `hasOpenModal`, `openDebugPanel`, `restart`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.setupDebug (≈)`
- **Event:** addEventListener `click` (baris 348)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.rebuildWorldInPlace()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 365–375
- **Tujuan:** Ganti objek peta (varian upgrade, kursi, lampu) tanpa memuat ulang adegan: panel yang terbuka, posisi gulir, dan kamera tetap di tempatnya. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `buildWorld`, `destroy`, `get`, `getMap`, `refreshLife`, `setTimeOfDay`, `setWeatherDim`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.onDebugKey()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 377–390
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `event` | `KeyboardEvent` | — |

- **Memanggil:** `isActive`, `isTypingTarget`, `max`, `min`, `setLifeDebug`, `update`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.artCount()`

- **Jenis:** getter (private)
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 397–403
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ atlas: number; legacy: number }`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `artSummary`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.updateDebug()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 405–419
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `atlasProblems`, `formatClock`, `get`, `join`, `lifeLine`, `terrainAt`, `toFixed`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AngkringanScene.cleanup()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 421–442
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `closeAllModals`, `destroy`, `getAudio`, `getUI`, `off`, `remove`, `removeEventListener`, `setAmbience`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`
- **Event:** removeEventListener `keydown` (baris 432), off `Phaser.Input.Events.POINTER_MOVE` (baris 433), off `Phaser.Input.Events.GAME_OUT` (baris 434)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `lifeLine()`

- **Jenis:** function
- **Lokasi:** `src/scenes/AngkringanScene.ts` baris 446–448
- **Tujuan:** Baris debug penjual & kucing (Z = tampilkan zona). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `l` | `{ vendor: { task: string; action: string; priority: number }; pet: { activity: string; action: string } | null; staffCel` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.updateDebug`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `src/scenes/BootScene.ts`

- **Class `BootScene`** (baris 8–18) `extends Phaser.Scene` — Scene pertama: pengaturan dasar sebelum memuat aset. Nantinya juga memuat aset kecil untuk layar loading (logo, font bitmap).

### `BootScene.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/scenes/BootScene.ts` baris 9–11
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BootScene.create()`

- **Jenis:** method
- **Lokasi:** `src/scenes/BootScene.ts` baris 13–17
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `disableContextMenu`, `start`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/scenes/LoadingScene.ts`

- **Class `LoadingScene`** (baris 17–89) `extends Phaser.Scene` — Membuat semua aset placeholder secara prosedural, sedikit demi sedikit per frame agar progress bar tetap bergerak. Aset PNG/audio (Stage 6) dimuat di sini juga lewat this.load.

### `LoadingScene.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/scenes/LoadingScene.ts` baris 23–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LoadingScene.preload()`

- **Jenis:** method
- **Lokasi:** `src/scenes/LoadingScene.ts` baris 28–31
- **Tujuan:** Atlas pixel art + PNG objek kustom buatan editor peta. Aset yang belum digambar ulang dibuat prosedural. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `queueAtlases`, `queueCustomImages`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LoadingScene.create()`

- **Jenis:** method
- **Lokasi:** `src/scenes/LoadingScene.ts` baris 33–45
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `graphics`, `layout`, `off`, `on`, `once`, `registerAtlases`, `setBackgroundColor`, `setOrigin`, `text`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `Phaser.Scale.Events.RESIZE` (baris 43), once `Phaser.Scenes.Events.SHUTDOWN` (baris 44), off `Phaser.Scale.Events.RESIZE` (baris 44)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LoadingScene.update()`

- **Jenis:** method
- **Lokasi:** `src/scenes/LoadingScene.ts` baris 47–62
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `ensureWorldAnimations`, `get`, `layout`, `now`, `registerCustomArt`, `runJob`, `setFilter`, `start`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LoadingScene.runJob()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/LoadingScene.ts` baris 64–73
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `index` | `number` | — |

- **Memanggil:** `build`, `ensureGroundTexture`, `getMap`, `registerArt`, `setText`, `toLowerCase`, `tr`
- **Dipanggil oleh:** `src/scenes/LoadingScene.ts:LoadingScene.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LoadingScene.onResize()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/LoadingScene.ts` baris 75–77
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `layout`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LoadingScene.layout()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/LoadingScene.ts` baris 79–88
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `progress` | `number` | — |

- **Memanggil:** `clear`, `fillRoundedRect`, `fillStyle`, `max`, `min`, `setPosition`
- **Dipanggil oleh:** `src/scenes/LoadingScene.ts:LoadingScene.create (≈)`, `src/scenes/LoadingScene.ts:LoadingScene.onResize (≈)`, `src/scenes/LoadingScene.ts:LoadingScene.update (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/scenes/MainMenuScene.ts`

- **Class `MainMenuScene`** (baris 15–120) `extends Phaser.Scene` — Menu utama dengan latar angkringan pada malam hari dan kamera yang bergerak pelan.

### `MainMenuScene.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/scenes/MainMenuScene.ts` baris 21–23
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MainMenuScene.create()`

- **Jenis:** method
- **Lokasi:** `src/scenes/MainMenuScene.ts` baris 25–75
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `Boolean`, `buildWorld`, `clear`, `destroy`, `emit`, `fadeIn`, `flushSave`, `getAudio`, `getContext`, `getMap`, `getUI`, `hasOpenModal`, `notify`, `offCloud`, `offUser`, `on`, `onChange`, `once`, `openAccountPanel`, `openAudioSettings`, `renderSaveButtons`, `setAmbience`, `setSignedIn`, `setTimeOfDay`, `setZoom`, `startGame`, `summary`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `system:toggle-fullscreen` (baris 44), emit `settings:graphics-changed` (baris 47), on `cloud:save-replaced` (baris 56), once `Phaser.Scenes.Events.SHUTDOWN` (baris 68)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MainMenuScene.update()`

- **Jenis:** method
- **Lokasi:** `src/scenes/MainMenuScene.ts` baris 77–83
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `time` | `number` | — |

- **Memanggil:** `centerOn`, `cos`, `sin`, `update`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MainMenuScene.startGame()`

- **Jenis:** method (private)
- **Lokasi:** `src/scenes/MainMenuScene.ts` baris 85–119
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mode` | `'new' | 'continue'` | — |

- **Memanggil:** `continueGame`, `fadeOut`, `get`, `getContext`, `getUI`, `hide`, `once`, `openModal`, `quarantine`, `renderSaveButtons`, `setBusy`, `start`, `startGame`, `startNewGame`, `tr`, `track`
- **Dipanggil oleh:** `src/scenes/MainMenuScene.ts:MainMenuScene.create (≈)`
- **Event:** once `Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE` (baris 118)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/scenes/sceneKeys.ts`

### `getContext()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/scenes/sceneKeys.ts` baris 14–20
- **Tujuan:** Ambil GameContext bersama dari registry Phaser. _(dari komentar kode)_
- **Mengembalikan:** `GameContext`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`, `src/scenes/MainMenuScene.ts:MainMenuScene.create`, `src/scenes/MainMenuScene.ts:MainMenuScene.startGame`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `getUI()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/scenes/sceneKeys.ts` baris 23–27
- **Tujuan:** Ambil UIManager (lapisan DOM) dari registry Phaser. _(dari komentar kode)_
- **Mengembalikan:** `UIManager`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.buildDebugTools`, `src/scenes/AngkringanScene.ts:AngkringanScene.cleanup`, `src/scenes/AngkringanScene.ts:AngkringanScene.create`, `src/scenes/AngkringanScene.ts:AngkringanScene.setupDebug`, `src/scenes/AngkringanScene.ts:AngkringanScene.showEnding`, `src/scenes/MainMenuScene.ts:MainMenuScene.create`, `src/scenes/MainMenuScene.ts:MainMenuScene.startGame`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `getAudio()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/scenes/sceneKeys.ts` baris 30–33
- **Tujuan:** Ambil AudioSystem dari registry Phaser (bisa null di lingkungan tanpa audio). _(dari komentar kode)_
- **Mengembalikan:** `AudioSystem | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.cleanup`, `src/scenes/AngkringanScene.ts:AngkringanScene.create`, `src/scenes/MainMenuScene.ts:MainMenuScene.create`, `src/world/SalesController.ts:SalesController.alert`, `src/world/SalesController.ts:SalesController.openChallengePanel`, `src/world/SalesController.ts:SalesController.ormasCollects`, `src/world/SalesController.ts:SalesController.talk`, `src/world/SalesController.ts:SalesController.talkResident`, `src/world/SalesController.ts:SalesController.tickOnline`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

