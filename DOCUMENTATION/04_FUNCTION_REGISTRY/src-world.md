# Function & Class Registry — src/world — dunia isometrik

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/world/CameraController.ts`

- **Class `CameraController`** (baris 25–317) — Kamera isometrik: geser dengan seret (mouse/1 jari), zoom dengan scroll / cubit 2 jari / tombol UI, keyboard WASD/panah + Q/E, dan fokus kembali ke gerobak.

### `CameraController.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/world/CameraController.ts` baris 36–54
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |
| `options` | `CameraControllerOptions` | — |

- **Memanggil:** `attachInput`, `centerOn`, `computeDefaultZoom`, `destroy`, `emitZoom`, `on`, `once`, `setBounds`, `setRoundPixels`, `setZoom`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `Phaser.Scale.Events.RESIZE` (baris 50), once `Phaser.Scenes.Events.SHUTDOWN` (baris 52)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.zoom()`

- **Jenis:** getter
- **Lokasi:** `src/world/CameraController.ts` baris 56–58
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.attachInput()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 60–84
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `addEventListener`, `addKeys`, `focusHome`, `on`, `push`, `zoomStep`
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.constructor (≈)`
- **Event:** on `Phaser.Input.Events.POINTER_DOWN` (baris 62), on `Phaser.Input.Events.POINTER_MOVE` (baris 63), on `Phaser.Input.Events.POINTER_UP` (baris 64), on `Phaser.Input.Events.POINTER_UP_OUTSIDE` (baris 65), on `Phaser.Input.Events.POINTER_WHEEL` (baris 66), addEventListener `keydown` (baris 72), addEventListener `pointerdown` (baris 74), on `camera:zoom-in` (baris 79), on `camera:zoom-out` (baris 80), on `camera:focus-home` (baris 81)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.onCanvasPointer()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 86–89
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `blur`, `isTypingTarget`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.onKeyDown()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 91–110
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `event` | `KeyboardEvent` | — |

- **Memanggil:** `focusHome`, `isActive`, `isTypingTarget`, `preventDefault`, `toLowerCase`, `zoomStep`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.update()`

- **Jenis:** method
- **Lokasi:** `src/world/CameraController.ts` baris 113–134
- **Tujuan:** Dipanggil tiap frame oleh scene. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `deltaMs` | `number` | — |

- **Memanggil:** `closest`, `hypot`, `isTypingTarget`, `reset`, `values`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.activeTouches()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 138–141
- **Tujuan:** ---------- pointer ---------- _(dari komentar kode)_
- **Mengembalikan:** `Phaser.Input.Pointer[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `filter`
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.onPointerDown (≈)`, `src/world/CameraController.ts:CameraController.onPointerMove (≈)`, `src/world/CameraController.ts:CameraController.onPointerUp (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `CameraController.onPointerDown()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 143–151
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `pointer` | `Phaser.Input.Pointer` | — |

- **Memanggil:** `activeTouches`, `startPinch`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.onPointerMove()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 153–171
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `pointer` | `Phaser.Input.Pointer` | — |

- **Memanggil:** `activeTouches`, `hypot`, `stopZoomTween`, `updatePinch`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.onPointerUp()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 173–188
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `pointer` | `Phaser.Input.Pointer` | — |

- **Memanggil:** `activeTouches`, `animateZoom`, `emitZoom`, `snapZoom`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.isDragging()`

- **Jenis:** method
- **Lokasi:** `src/world/CameraController.ts` baris 191–193
- **Tujuan:** True jika pointer sedang/baru saja menggeser kamera (agar ketukan tidak dianggap klik). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.onPointerMove (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.onWheel()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 195–205
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `pointer` | `Phaser.Input.Pointer` | — |
| `_objects` | `unknown` | — |
| `_dx` | `number` | — |
| `dy` | `number` | — |

- **Memanggil:** `abs`, `animateZoom`, `getValue`, `nextZoomStep`, `snapZoom`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.startPinch()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 207–216
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `Phaser.Input.Pointer` | — |
| `b` | `Phaser.Input.Pointer` | — |

- **Memanggil:** `hypot`, `max`, `screenToWorld`, `stopZoomTween`
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.onPointerDown (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.updatePinch()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 218–228
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `Phaser.Input.Pointer` | — |
| `b` | `Phaser.Input.Pointer` | — |

- **Memanggil:** `clamp`, `hypot`, `max`, `placeWorldAtScreen`, `setZoom`
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.onPointerMove (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.zoomStep()`

- **Jenis:** method
- **Lokasi:** `src/world/CameraController.ts` baris 233–236
- **Tujuan:** Naik/turun satu tingkat zoom (tombol +/−, keyboard). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `direction` | `1 | -1` | — |

- **Memanggil:** `animateZoom`, `getValue`, `nextZoomStep`
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.attachInput (≈)`, `src/world/CameraController.ts:CameraController.onKeyDown (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.animateZoom()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 238–256
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `target` | `number` | — |
| `screenAnchor` | `Point` | — |

- **Memanggil:** `addCounter`, `clamp`, `emitZoom`, `getValue`, `placeWorldAtScreen`, `screenToWorld`, `setZoom`, `stopZoomTween`
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.onPointerUp (≈)`, `src/world/CameraController.ts:CameraController.onWheel (≈)`, `src/world/CameraController.ts:CameraController.zoomStep (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `CameraController.stopZoomTween()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 258–263
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `stop`
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.animateZoom (≈)`, `src/world/CameraController.ts:CameraController.destroy (≈)`, `src/world/CameraController.ts:CameraController.focusHome (≈)`, `src/world/CameraController.ts:CameraController.onPointerMove (≈)`, `src/world/CameraController.ts:CameraController.startPinch (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `CameraController.screenToWorld()`

- **Jenis:** method
- **Lokasi:** `src/world/CameraController.ts` baris 266–270
- **Tujuan:** Konversi titik layar → dunia untuk zoom tertentu (kamera Phaser zoom di sekitar titik tengahnya). _(dari komentar kode)_
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `screen` | `Point` | — |
| `zoom` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.placeWorldAtScreen()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 272–275
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `world` | `Point` | — |
| `screen` | `Point` | — |
| `zoom` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.animateZoom (≈)`, `src/world/CameraController.ts:CameraController.updatePinch (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.focusHome()`

- **Jenis:** method
- **Lokasi:** `src/world/CameraController.ts` baris 277–291
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `animate` | _(disimpulkan)_ | `true` |

- **Memanggil:** `abs`, `centerOn`, `computeDefaultZoom`, `emitZoom`, `pan`, `stopZoomTween`, `zoomTo`
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.attachInput (≈)`, `src/world/CameraController.ts:CameraController.onKeyDown (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.onResize()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 293–297
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `centerOn`, `emitZoom`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraController.emitZoom()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CameraController.ts` baris 299–301
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `emit`
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.animateZoom (≈)`, `src/world/CameraController.ts:CameraController.constructor (≈)`, `src/world/CameraController.ts:CameraController.focusHome (≈)`, `src/world/CameraController.ts:CameraController.onPointerUp (≈)`, `src/world/CameraController.ts:CameraController.onResize (≈)`
- **Event:** emit `camera:zoom-changed` (baris 300)
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `CameraController.destroy()`

- **Jenis:** method
- **Lokasi:** `src/world/CameraController.ts` baris 303–316
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `off`, `removeEventListener`, `stopZoomTween`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** off `Phaser.Scale.Events.RESIZE` (baris 305), off `Phaser.Input.Events.POINTER_DOWN` (baris 307), off `Phaser.Input.Events.POINTER_MOVE` (baris 308), off `Phaser.Input.Events.POINTER_UP` (baris 309), off `Phaser.Input.Events.POINTER_UP_OUTSIDE` (baris 310), off `Phaser.Input.Events.POINTER_WHEEL` (baris 311), removeEventListener `keydown` (baris 312), removeEventListener `pointerdown` (baris 313)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/world/ChallengeLayer.ts`

- **Class `ChallengeLayer`** (baris 66–444)

### `human()`

- **Jenis:** function
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 59–59
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Look`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `palette` | _(disimpulkan)_ | `0` |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.dismiss`, `src/world/ChallengeLayer.ts:ChallengeLayer.guest`, `src/world/ChallengeLayer.ts:ChallengeLayer.rescue`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `textureOf()`

- **Jenis:** function
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 60–64
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `look` | `Look` | — |
| `frame` | `number` | — |

- **Memanggil:** `Number`, `catKey`, `customerTextureKey`, `slice`, `split`, `startsWith`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.place`, `src/world/ChallengeLayer.ts:ChallengeLayer.spawnActor`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `ChallengeLayer.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 75–84
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |
| `map` | `MapData` | — |
| `hooks` | `ChallengeHooks` | — |

- **Memanggil:** `find`, `map`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.worldPos()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 86–90
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ x: number; y: number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |

- **Memanggil:** `floor`, `round`, `terrainAt`, `tileToWorld`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.routeIn()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 93–96
- **Tujuan:** Jalur masuk acak dari tepi peta ke pintu masuk lapak. _(dari komentar kode)_
- **Mengembalikan:** `Point[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `seed` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.cat (≈)`, `src/world/ChallengeLayer.ts:ChallengeLayer.dismiss (≈)`, `src/world/ChallengeLayer.ts:ChallengeLayer.guest (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `ChallengeLayer.spawnActor()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 98–107
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Actor`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `look` | `Look` | — |
| `at` | `Point` | — |
| `path` | `Point[]` | — |
| `speed` | `number` | — |
| `done` | `(() => void) | null` | `null` |

- **Memanggil:** `add`, `addArtSprite`, `animatorFor`, `place`, `setAlpha`, `textureOf`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.cat (≈)`, `src/world/ChallengeLayer.ts:ChallengeLayer.dismiss (≈)`, `src/world/ChallengeLayer.ts:ChallengeLayer.guest (≈)`, `src/world/ChallengeLayer.ts:ChallengeLayer.rescue (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `ChallengeLayer.animatorFor()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 109–114
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `CharacterAnimator | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `sprite` | `Phaser.GameObjects.Sprite` | — |
| `look` | `Look` | — |

- **Memanggil:** `Number`, `characterPrefix`, `floor`, `random`, `split`, `startsWith`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.spawnActor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.place()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 116–141
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `Actor` | — |
| `moving` | `boolean` | — |
| `dx` | _(disimpulkan)_ | `0` |
| `dy` | _(disimpulkan)_ | `0` |

- **Memanggil:** `animKey`, `entityDepth`, `exists`, `facingFromDelta`, `floor`, `play`, `set`, `setArt`, `setDepth`, `setFlipX`, `setPosition`, `slice`, `startsWith`, `textureOf`, `worldPos`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.step()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 143–172
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `Actor` | — |
| `dt` | `number` | — |

- **Memanggil:** `abs`, `done`, `hypot`, `place`, `shift`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.removeActor()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 174–177
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `Actor` | — |

- **Memanggil:** `add`, `delete`, `destroy`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.cat (≈)`, `src/world/ChallengeLayer.ts:ChallengeLayer.dismiss (≈)`, `src/world/ChallengeLayer.ts:ChallengeLayer.rescue (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `ChallengeLayer.cat()`

- **Jenis:** method
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 182–198
- **Tujuan:** Kucing liar berlari ke gerobak. `onReach` dipanggil saat sampai; `blocked` = kucing peliharaan mengusir. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `seed` | `number` | — |
| `onReach` | `() => { blocked: boolean; taken: number }` | — |

- **Memanggil:** `float`, `onReach`, `petAlert`, `removeActor`, `reverse`, `routeIn`, `slice`, `spawnActor`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.hasGuest()`

- **Jenis:** method
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 202–204
- **Tujuan:** ---------- tamu tantangan (ODGJ & ormas) ---------- _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `'odgj' | 'ormas'` | — |

- **Memanggil:** `has`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.debugChallenge (≈)`, `src/world/SalesController.ts:SalesController.tickChallenges (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.guest()`

- **Jenis:** method
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 207–241
- **Tujuan:** Tamu datang dan berdiri di dekat lapak dengan balon "!!!" yang bisa diketuk. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `'odgj' | 'ormas'` | — |
| `seed` | `number` | — |
| `onArrive` | `() => void` | — |
| `immediate` | _(disimpulkan)_ | `false` |

- **Memanggil:** `addArtImage`, `arrive`, `emoteKey`, `forEach`, `getDistance`, `has`, `human`, `on`, `onArrive`, `onTapGuest`, `popIn`, `push`, `routeIn`, `set`, `setInteractive`, `setVisible`, `slice`, `spawnActor`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.restoreGuests (≈)`, `src/world/SalesController.ts:SalesController.tickChallenges (≈)`
- **Event:** on `Phaser.Input.Events.GAMEOBJECT_POINTER_UP` (baris 216), on `Phaser.Input.Events.GAMEOBJECT_POINTER_UP` (baris 227)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.dismiss()`

- **Jenis:** method
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 244–275
- **Tujuan:** Tamu pergi lewat jalan masuk (tenang/diantar warga/selesai). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `'odgj' | 'ormas'` | — |
| `withNeighbors` | _(disimpulkan)_ | `false` |

- **Memanggil:** `delayedCall`, `dropGuest`, `forEach`, `get`, `hideBubble`, `human`, `removeActor`, `reverse`, `routeIn`, `slice`, `spawnActor`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.rescue (≈)`, `src/world/SalesController.ts:SalesController.ormasCollects (≈)`, `src/world/SalesController.ts:SalesController.resolveChallenge (≈)`, `src/world/SalesController.ts:SalesController.tickChallenges (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `ChallengeLayer.rescue()`

- **Jenis:** method
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 281–336
- **Tujuan:** Kenalan menolong: ambulans (nakes) atau mobil patroli (polisi) berhenti di samping gerobak, dua orang turun, membawa tamu ke kendaraan, lalu pergi. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `'odgj' | 'ormas'` | — |
| `onDone` | `() => void` | — |

- **Memanggil:** `addArtImage`, `back`, `delayedCall`, `dismiss`, `doorAt`, `dropGuest`, `filter`, `findRoad`, `forEach`, `get`, `hideBubble`, `human`, `min`, `onDone`, `push`, `removeActor`, `spawnActor`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.checkRescue (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.hideBubble()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 338–342
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `g` | `Guest` | — |

- **Memanggil:** `setVisible`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.dismiss (≈)`, `src/world/ChallengeLayer.ts:ChallengeLayer.rescue (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.dropGuest()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 344–351
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `'odgj' | 'ormas'` | — |

- **Memanggil:** `delete`, `destroy`, `get`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.clear (≈)`, `src/world/ChallengeLayer.ts:ChallengeLayer.dismiss (≈)`, `src/world/ChallengeLayer.ts:ChallengeLayer.rescue (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `ChallengeLayer.focusGuest()`

- **Jenis:** method
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 357–369
- **Tujuan:** Geser kamera supaya tamu & petunjuk di atas kepalanya terlihat di atas panel (layar sempit). `panelTop` = tepi atas panel dalam piksel layar. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `'odgj' | 'ormas'` | — |
| `panelTop` | `number` | — |

- **Memanggil:** `get`, `max`, `pan`, `worldPos`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.openChallengePanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.guestScreenPositions()`

- **Jenis:** method
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 372–377
- **Tujuan:** Posisi layar balon "!!!" (untuk uji & petunjuk). _(dari komentar kode)_
- **Mengembalikan:** `{ kind: string; x: number; y: number }[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `entries`, `filter`, `map`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.float()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 379–386
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `at` | `Point` | — |
| `text` | `string` | — |
| `color` | `string` | — |

- **Memanggil:** `add`, `destroy`, `setDepth`, `setOrigin`, `text`, `worldPos`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.cat (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.update()`

- **Jenis:** method
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 389–431
- **Tujuan:** Dipanggil tiap frame. `deltaMs` = waktu terlihat (0 saat jeda). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `deltaMs` | `number` | — |

- **Memanggil:** `destroy`, `entityDepth`, `findRoad`, `floor`, `get`, `indexOf`, `min`, `onPark`, `round`, `set`, `setDepth`, `setFlipX`, `setPosition`, `sign`, `sin`, `splice`, `step`, `terrainAt`, `tileToWorld`, `values`, `worldPos`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.clear()`

- **Jenis:** method
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 433–439
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `clear`, `destroy`, `dropGuest`, `keys`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ChallengeLayer.destroy()`

- **Jenis:** method
- **Lokasi:** `src/world/ChallengeLayer.ts` baris 441–443
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `clear`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/world/CharacterAnimator.ts`

- **Class `CharacterAnimator`** (baris 12–48) — Memutar animasi atlas untuk satu sprite karakter: pose × 4 arah (se/ne digambar, sw/nw dicerminkan). Hanya memanggil play() saat pose atau arah berubah, supaya tidak ada kerja per frame yang tidak perlu.

### `CharacterAnimator.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/world/CharacterAnimator.ts` baris 16–21
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `sprite` | `Phaser.GameObjects.Sprite` | — |
| `prefix` | `string` | — |
| `seed` | _(disimpulkan)_ | `0` |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CharacterAnimator.dir()`

- **Jenis:** getter
- **Lokasi:** `src/world/CharacterAnimator.ts` baris 23–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Facing`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CharacterAnimator.set()`

- **Jenis:** method
- **Lokasi:** `src/world/CharacterAnimator.ts` baris 27–42
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `pose` | `CharacterPose` | — |
| `facing` | `Facing` | `this.facing` |

- **Memanggil:** `animKey`, `get`, `play`, `set`, `setFlipX`, `sheetFacing`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CharacterAnimator.setTimeScale()`

- **Jenis:** method
- **Lokasi:** `src/world/CharacterAnimator.ts` baris 45–47
- **Tujuan:** Kecepatan animasi mengikuti kecepatan permainan (jalan 2× terlihat lebih cepat). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scale` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/LifeLayer.ts:LifeLayer.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `characterPrefix()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/CharacterAnimator.ts` baris 51–54
- **Tujuan:** Awalan animasi untuk tipe pelanggan / tokoh, atau null jika belum ada pixel art barunya. _(dari komentar kode)_
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `anims` | `Phaser.Animations.AnimationManager` | — |
| `typeId` | `string` | — |
| `palette` | `number` | — |

- **Memanggil:** `animKey`, `exists`, `find`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.animatorFor`, `src/world/CustomerLayer.ts:CustomerLayer.syncMember`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/world/CustomerLayer.ts`

- **Class `CustomerLayer`** (baris 57–393) — Menampilkan rombongan pelanggan dari SalesSimulation: sprite, animasi, gelembung, efek.

### `CustomerLayer.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/world/CustomerLayer.ts` baris 63–69
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |
| `map` | `MapData` | — |
| `talkHooks` | `TalkHooks | null` | `null` |
| `owned` | `() => readonly string[]` | `() => []` |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CustomerLayer.sitFacing()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CustomerLayer.ts` baris 74–83
- **Tujuan:** Arah duduk: menghadap angkringan / meja di depannya (lihat world/seating.ts). _(dari komentar kode)_
- **Mengembalikan:** `Facing`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `seat` | `SeatAnchor` | — |

- **Memanggil:** `activeObjects`, `cartCenter`, `get`, `owned`, `seatFacing`, `set`
- **Dipanggil oleh:** `src/world/CustomerLayer.ts:CustomerLayer.syncMember (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CustomerLayer.worldPos()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CustomerLayer.ts` baris 85–89
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ x: number; y: number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |

- **Memanggil:** `floor`, `round`, `terrainAt`, `tileToWorld`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CustomerLayer.sync()`

- **Jenis:** method
- **Lokasi:** `src/world/CustomerLayer.ts` baris 92–123
- **Tujuan:** Samakan tampilan dengan state simulasi (dipanggil tiap frame). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `groups` | `readonly Group[]` | — |
| `deltaMs` | `number` | — |

- **Memanggil:** `add`, `delete`, `destroy`, `destroyTalk`, `has`, `syncBubble`, `syncChatter`, `syncMember`, `syncTalk`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CustomerLayer.syncChatter()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CustomerLayer.ts` baris 134–163
- **Tujuan:** Sesekali rombongan yang sedang makan (≥ 2 orang) terlihat mengobrol: ikon "…" kecil bergantian di atas kepala anggotanya. Hanya satu rombongan sekaligus; mati di pengaturan "Kurangi gerak". Tanpa efek permainan. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `groups` | `readonly Group[]` | — |
| `deltaMs` | `number` | — |

- **Memanggil:** `addArtImage`, `destroy`, `emoteKey`, `filter`, `find`, `floor`, `get`, `max`, `random`, `seatSupport`, `setDepth`, `setPosition`, `setScale`, `worldPos`
- **Dipanggil oleh:** `src/world/CustomerLayer.ts:CustomerLayer.sync (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CustomerLayer.syncTalk()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CustomerLayer.ts` baris 166–210
- **Tujuan:** Gelembung "..." + label nama di atas pelanggan bernama; bisa diketuk. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |

- **Memanggil:** `abs`, `addArtImage`, `emoteKey`, `find`, `get`, `getDistance`, `label`, `mark`, `on`, `onTap`, `popIn`, `round`, `seatSupport`, `set`, `setAlpha`, `setDepth`, `setInteractive`, `setOrigin`, `setPosition`, `setVisible`, `sin`, `text`, `worldPos`
- **Dipanggil oleh:** `src/world/CustomerLayer.ts:CustomerLayer.sync (≈)`
- **Event:** on `Phaser.Input.Events.GAMEOBJECT_POINTER_UP` (baris 182)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CustomerLayer.destroyTalk()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CustomerLayer.ts` baris 212–217
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `number` | — |
| `view` | `TalkView` | — |

- **Memanggil:** `delete`, `destroy`
- **Dipanggil oleh:** `src/world/CustomerLayer.ts:CustomerLayer.clear (≈)`, `src/world/CustomerLayer.ts:CustomerLayer.sync (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CustomerLayer.talkScreenPositions()`

- **Jenis:** method
- **Lokasi:** `src/world/CustomerLayer.ts` baris 220–225
- **Tujuan:** Posisi layar (piksel kanvas) gelembung obrolan, untuk uji & petunjuk. _(dari komentar kode)_
- **Mengembalikan:** `{ groupId: number; x: number; y: number }[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `entries`, `filter`, `map`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CustomerLayer.syncMember()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CustomerLayer.ts` baris 227–265
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |
| `m` | `Member` | — |

- **Memanggil:** `add`, `addArtSprite`, `characterPrefix`, `customerTextureKey`, `entityDepth`, `facingFromDelta`, `floor`, `get`, `seatSupport`, `set`, `setAlpha`, `setArt`, `setDepth`, `setFlipX`, `setPosition`, `sitFacing`, `worldPos`
- **Dipanggil oleh:** `src/world/CustomerLayer.ts:CustomerLayer.sync (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CustomerLayer.syncBubble()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CustomerLayer.ts` baris 267–302
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |

- **Memanggil:** `addArtImage`, `emoteKey`, `find`, `get`, `popIn`, `productIconKey`, `round`, `seatSupport`, `set`, `setArt`, `setData`, `setDepth`, `setPosition`, `setVisible`, `sin`, `worldPos`
- **Dipanggil oleh:** `src/world/CustomerLayer.ts:CustomerLayer.sync (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CustomerLayer.handleEvents()`

- **Jenis:** method
- **Lokasi:** `src/world/CustomerLayer.ts` baris 305–316
- **Tujuan:** Efek sesaat untuk event simulasi (uang masuk, stok habis, tempat penuh). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `events` | `readonly SimEvent[]` | — |

- **Memanggil:** `coinBurst`, `floatText`, `floor`, `formatRupiah`, `min`, `tr`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.resolveChallenge (≈)`, `src/world/SalesController.ts:SalesController.tickChallenges (≈)`, `src/world/SalesController.ts:SalesController.update (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `CustomerLayer.floatText()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CustomerLayer.ts` baris 318–335
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |
| `text` | `string` | — |
| `color` | `string` | — |

- **Memanggil:** `add`, `destroy`, `setDepth`, `setOrigin`, `text`, `worldPos`
- **Dipanggil oleh:** `src/world/CustomerLayer.ts:CustomerLayer.handleEvents (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CustomerLayer.seatSupport()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CustomerLayer.ts` baris 338–355
- **Tujuan:** Tempat duduk di bawah kursi (jika ada): tinggi dudukan & depth tepat di atasnya. Lesehan → null. _(dari komentar kode)_
- **Mengembalikan:** `{ lift: number; depth: number } | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `seat` | `SeatAnchor` | — |

- **Memanggil:** `get`, `has`, `objectDepth`, `objectType`, `set`
- **Dipanggil oleh:** `src/world/CustomerLayer.ts:CustomerLayer.syncBubble (≈)`, `src/world/CustomerLayer.ts:CustomerLayer.syncChatter (≈)`, `src/world/CustomerLayer.ts:CustomerLayer.syncMember (≈)`, `src/world/CustomerLayer.ts:CustomerLayer.syncTalk (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `CustomerLayer.coinBurst()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/CustomerLayer.ts` baris 360–379
- **Tujuan:** Koin kecil memantul ke atas lalu hilang saat pelanggan membayar. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |
| `count` | `number` | — |

- **Memanggil:** `add`, `destroy`, `ensureCoinTexture`, `image`, `random`, `setDepth`, `worldPos`
- **Dipanggil oleh:** `src/world/CustomerLayer.ts:CustomerLayer.handleEvents (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CustomerLayer.clear()`

- **Jenis:** method
- **Lokasi:** `src/world/CustomerLayer.ts` baris 381–392
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `clear`, `destroy`, `destroyTalk`, `values`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ensureCoinTexture()`

- **Jenis:** function
- **Lokasi:** `src/world/CustomerLayer.ts` baris 398–406
- **Tujuan:** Tekstur koin 5×5 piksel (dibuat sekali). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |

- **Memanggil:** `destroy`, `exists`, `fillRect`, `fillStyle`, `generateTexture`, `graphics`
- **Dipanggil oleh:** `src/world/CustomerLayer.ts:CustomerLayer.coinBurst`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `src/world/LifeLayer.ts`

- **Class `LifeLayer`** (baris 28–186) — Penjual & Si Belang yang hidup (Milestone 4). Tampilan saja: otak murni di `systems/life/`, lapisan ini hanya menaruh sprite & memutar animasi. Tidak menyentuh state permainan.

### `LifeLayer.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/world/LifeLayer.ts` baris 39–55
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |
| `map` | `MapData` | — |
| `owned` | `readonly string[]` | — |
| `variants` | `Readonly<Record<string, string>>` | — |
| `seed` | `string` | — |

- **Memanggil:** `activeObjects`, `addArtSprite`, `animKey`, `buildNavGrid`, `exists`, `hasArt`, `objectTextureKey`, `occludersOf`, `place`, `vendorStations`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.refresh()`

- **Jenis:** method
- **Lokasi:** `src/world/LifeLayer.ts` baris 58–64
- **Tujuan:** Upgrade baru (objek baru menghalangi / meja minuman muncul): bangun ulang navigasi, posisi tetap. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `owned` | `readonly string[]` | — |
| `variants` | `Readonly<Record<string, string>>` | — |

- **Memanggil:** `activeObjects`, `buildNavGrid`, `drawDebug`, `occludersOf`, `vendorStations`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.navGrid()`

- **Jenis:** getter
- **Lokasi:** `src/world/LifeLayer.ts` baris 66–68
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `NavGrid`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.vendorView()`

- **Jenis:** getter
- **Lokasi:** `src/world/LifeLayer.ts` baris 71–73
- **Tujuan:** Posisi penjual (ubin) — untuk test & debug. _(dari komentar kode)_
- **Mengembalikan:** `ReturnType<VendorBrain['update']>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.petView()`

- **Jenis:** getter
- **Lokasi:** `src/world/LifeLayer.ts` baris 75–77
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ReturnType<PetBrain['update']> | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.onOrder()`

- **Jenis:** method
- **Lokasi:** `src/world/LifeLayer.ts` baris 79–81
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `at` | `Point` | — |
| `drink` | `boolean` | — |

- **Memanggil:** `notifyOrder`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.lifeEvent (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.onCook()`

- **Jenis:** method
- **Lokasi:** `src/world/LifeLayer.ts` baris 83–85
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `styles` | `readonly CookStyle[]` | — |
| `portions` | `number` | — |

- **Memanggil:** `notifyCook`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.talk()`

- **Jenis:** method
- **Lokasi:** `src/world/LifeLayer.ts` baris 88–90
- **Tujuan:** Pemain membuka obrolan dengan pelanggan di `at`: penjual menghadap & berbicara. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `at` | `Point` | — |

- **Memanggil:** `notifyTalk`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.endTalk()`

- **Jenis:** method
- **Lokasi:** `src/world/LifeLayer.ts` baris 92–94
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `endTalk`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.onArrival()`

- **Jenis:** method
- **Lokasi:** `src/world/LifeLayer.ts` baris 96–98
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `at` | `Point` | — |

- **Memanggil:** `noticeArrival`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.lifeEvent (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.petAlert()`

- **Jenis:** method
- **Lokasi:** `src/world/LifeLayer.ts` baris 101–105
- **Tujuan:** Kucing liar datang ke `at`: Si Belang berlari menghadang. Mengembalikan false jika tidak punya kucing. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `at` | `Point` | — |

- **Memanggil:** `alert`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.cat (≈)`, `src/world/SalesController.ts:SalesController.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.syncPet()`

- **Jenis:** method
- **Lokasi:** `src/world/LifeLayer.ts` baris 107–117
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `owned` | `boolean` | — |

- **Memanggil:** `addArtSprite`, `catKey`, `destroy`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.constructor (≈)`, `src/world/SalesController.ts:SalesController.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.update()`

- **Jenis:** method
- **Lokasi:** `src/world/LifeLayer.ts` baris 120–128
- **Tujuan:** `deltaMs` = waktu terlihat (0 saat jeda). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `deltaMs` | `number` | — |
| `ctx` | `LifeContext` | — |
| `timeScale` | _(disimpulkan)_ | `1` |

- **Memanggil:** `min`, `place`, `setTimeScale`, `update`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.worldPos()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/LifeLayer.ts` baris 130–134
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ x: number; y: number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |

- **Memanggil:** `floor`, `round`, `terrainAt`, `tileToWorld`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.place()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/LifeLayer.ts` baris 136–153
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `animKey`, `entityDepth`, `exists`, `petAnimOf`, `play`, `poseOf`, `set`, `setDepth`, `setFlipX`, `setPosition`, `worldPos`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.setDebug()`

- **Jenis:** method
- **Lokasi:** `src/world/LifeLayer.ts` baris 156–164
- **Tujuan:** Gambar zona (debug): hijau = area penjual, biru = area kucing. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `on` | `boolean` | — |

- **Memanggil:** `destroy`, `drawDebug`, `graphics`, `setDepth`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.setLifeDebug (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.drawDebug()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/LifeLayer.ts` baris 166–179
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `center`, `clear`, `fillPoints`, `fillStyle`, `map`, `tileToWorld`, `zoneCells`
- **Dipanggil oleh:** `src/world/LifeLayer.ts:LifeLayer.refresh (≈)`, `src/world/LifeLayer.ts:LifeLayer.setDebug (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LifeLayer.destroy()`

- **Jenis:** method
- **Lokasi:** `src/world/LifeLayer.ts` baris 181–185
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `destroy`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `poseOf()`

- **Jenis:** function
- **Lokasi:** `src/world/LifeLayer.ts` baris 188–190
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Parameters<CharacterAnimator['set']>[0]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `action` | `VendorAction` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/LifeLayer.ts:LifeLayer.place`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `petAnimOf()`

- **Jenis:** function
- **Lokasi:** `src/world/LifeLayer.ts` baris 192–194
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `action` | `PetAction` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/LifeLayer.ts:LifeLayer.place`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `occludersOf()`

- **Jenis:** function
- **Lokasi:** `src/world/LifeLayer.ts` baris 197–216
- **Tujuan:** Kotak gambar objek di sekitar lapak (dari ukuran aset sungguhan) untuk menghindari posisi tertutup. _(dari komentar kode)_
- **Mengembalikan:** `Occluder[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `MapData` | — |
| `owned` | `readonly string[]` | — |
| `variants` | `Readonly<Record<string, string>>` | — |

- **Memanggil:** `activeObjects`, `getArtInfo`, `hasArt`, `objectTextureKey`, `objectType`, `push`, `tileToWorld`
- **Dipanggil oleh:** `src/world/LifeLayer.ts:LifeLayer.constructor`, `src/world/LifeLayer.ts:LifeLayer.refresh`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `src/world/LightingSystem.ts`

- **Class `LightingSystem`** (baris 52–268)

### `enableCanvasMultiply()`

- **Jenis:** function
- **Lokasi:** `src/world/LightingSystem.ts` baris 41–50
- **Tujuan:** Phaser mendeteksi dukungan blend 'multiply' Canvas 2D lewat uji gambar asinkron yang sering belum selesai saat game dibuat, lalu jatuh ke 'source-over'. Periksa langsung ke konteks 2D. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `renderer` | `Phaser.Renderer.Canvas.CanvasRenderer | Phaser.Renderer.WebGL.WebGLRenderer` | — |

- **Memanggil:** `createElement`, `getContext`
- **Dipanggil oleh:** `src/world/LightingSystem.ts:LightingSystem.constructor`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `LightingSystem.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/world/LightingSystem.ts` baris 68–108
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |
| `lights` | `readonly WorldLight[]` | — |
| `options` | `{ minZoom: number }` | — |

- **Memanggil:** `createOverlay`, `createRenderTexture`, `enableCanvasMultiply`, `image`, `max`, `on`, `push`, `setBlendMode`, `setDepth`, `setOrigin`, `setScale`, `setTint`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `Phaser.Scale.Events.RESIZE` (baris 107)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LightingSystem.coverSize()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/LightingSystem.ts` baris 111–114
- **Tujuan:** Ukuran lapisan yang cukup untuk menutup layar pada zoom terkecil. _(dari komentar kode)_
- **Mengembalikan:** `{ width: number; height: number }`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `ceil`
- **Dipanggil oleh:** `src/world/LightingSystem.ts:LightingSystem.createOverlay (≈)`, `src/world/LightingSystem.ts:LightingSystem.createRenderTexture (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LightingSystem.createRenderTexture()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/LightingSystem.ts` baris 116–124
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Phaser.GameObjects.RenderTexture`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `coverSize`, `renderTexture`, `setBlendMode`, `setDepth`, `setOrigin`, `setScrollFactor`
- **Dipanggil oleh:** `src/world/LightingSystem.ts:LightingSystem.constructor (≈)`, `src/world/LightingSystem.ts:LightingSystem.onResize (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LightingSystem.createOverlay()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/LightingSystem.ts` baris 126–140
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Phaser.GameObjects.Image`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `coverSize`, `createCanvas`, `exists`, `get`, `image`, `setBlendMode`, `setDepth`, `setDisplaySize`, `setOrigin`, `setScrollFactor`
- **Dipanggil oleh:** `src/world/LightingSystem.ts:LightingSystem.constructor (≈)`, `src/world/LightingSystem.ts:LightingSystem.onResize (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LightingSystem.onResize()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/LightingSystem.ts` baris 142–152
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `applyOverlayStyle`, `createOverlay`, `createRenderTexture`, `destroy`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LightingSystem.setTimeOfDay()`

- **Jenis:** method
- **Lokasi:** `src/world/LightingSystem.ts` baris 155–170
- **Tujuan:** Atur suasana berdasarkan jam permainan (menit sejak 00.00). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `minutes` | `number` | — |

- **Memanggil:** `applyOverlayStyle`, `divide`, `getAmbientAt`, `min`, `mix`, `setBackgroundColor`, `shade`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`, `src/scenes/AngkringanScene.ts:AngkringanScene.rebuildWorldInPlace (≈)`, `src/scenes/MainMenuScene.ts:MainMenuScene.create (≈)`, `src/world/LightingSystem.ts:LightingSystem.setWeatherDim (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `LightingSystem.applyOverlayStyle()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/LightingSystem.ts` baris 172–179
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `fillRect`, `getContext`, `padStart`, `refresh`, `toString`
- **Dipanggil oleh:** `src/world/LightingSystem.ts:LightingSystem.onResize (≈)`, `src/world/LightingSystem.ts:LightingSystem.setTimeOfDay (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LightingSystem.setWeatherDim()`

- **Jenis:** method
- **Lokasi:** `src/world/LightingSystem.ts` baris 182–186
- **Tujuan:** Redupkan suasana karena cuaca (1 = cerah, 0,7 = hujan). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `factor` | `number` | — |

- **Memanggil:** `abs`, `setTimeOfDay`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`, `src/scenes/AngkringanScene.ts:AngkringanScene.rebuildWorldInPlace (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LightingSystem.getAmbient()`

- **Jenis:** method
- **Lokasi:** `src/world/LightingSystem.ts` baris 188–190
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AmbientState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LightingSystem.update()`

- **Jenis:** method
- **Lokasi:** `src/world/LightingSystem.ts` baris 192–244
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `timeMs` | `number` | — |

- **Memanggil:** `batchDraw`, `beginDraw`, `endDraw`, `flickerFactor`, `min`, `setAlpha`, `setDisplaySize`, `setPosition`, `setScale`, `setTint`, `setVisible`, `toFixed`, `updateGlows`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LightingSystem.updateGlows()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/LightingSystem.ts` baris 249–255
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `lampFactor` | `number` | — |
| `timeMs` | `number` | — |

- **Memanggil:** `flickerFactor`, `min`, `setAlpha`, `setVisible`
- **Dipanggil oleh:** `src/world/LightingSystem.ts:LightingSystem.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LightingSystem.destroy()`

- **Jenis:** method
- **Lokasi:** `src/world/LightingSystem.ts` baris 257–267
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `destroy`, `off`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** off `Phaser.Scale.Events.RESIZE` (baris 258)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/world/MapData.ts`

- **Class `MapDataError`** (baris 70–75) `extends Error`

### `MapDataError.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/world/MapData.ts` baris 71–74
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mapId` | `string` | — |
| `message` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isRecord()`

- **Jenis:** function
- **Lokasi:** `src/world/MapData.ts` baris 77–79
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `value is Record<string, unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `unknown` | — |

- **Memanggil:** `isArray`
- **Dipanggil oleh:** `src/world/MapData.ts:parseCustomerAnchors`, `src/world/MapData.ts:parseMapData`, `src/world/MapData.ts:parseZones`, `src/world/MapData.ts:readPoint`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `readNumber()`

- **Jenis:** function
- **Lokasi:** `src/world/MapData.ts` baris 81–87
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `source` | `Record<string, unknown>` | — |
| `key` | `string` | — |
| `mapId` | `string` | — |
| `context` | `string` | — |

- **Memanggil:** `isFinite`
- **Dipanggil oleh:** `src/world/MapData.ts:parseMapData`, `src/world/MapData.ts:parseZones`, `src/world/MapData.ts:readPoint`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `parseMapData()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/MapData.ts` baris 93–176
- **Tujuan:** Validasi & ubah JSON peta mentah menjadi MapData bertipe. Melempar error deskriptif agar kesalahan data cepat ketahuan. _(dari komentar kode)_
- **Mengembalikan:** `MapData`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** `String`, `add`, `billboardInfo`, `entries`, `get`, `has`, `includes`, `isArray`, `isBillboardType`, `isInteger`, `isObjectTypeId`, `isRecord`, `isTerrainId`, `map`, `objectType`, `parseBillboardAd`, `parseCustomerAnchors`, `parseZones`, `readNumber`, `set`, `test`
- **Dipanggil oleh:** `src/world/maps.ts:getMap`, `tools/map-editor/src/billboardPanel.ts:issuesFor`, `tools/map-editor/src/validate.ts:validateMap`, `tools/map-editor/src/viewport.ts:Viewport.zonePreview`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `readPoint()`

- **Jenis:** function
- **Lokasi:** `src/world/MapData.ts` baris 178–181
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |
| `mapId` | `string` | — |
| `where` | `string` | — |

- **Memanggil:** `isRecord`, `readNumber`
- **Dipanggil oleh:** `src/world/MapData.ts:parseCustomerAnchors`, `src/world/MapData.ts:readPath`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `readPath()`

- **Jenis:** function
- **Lokasi:** `src/world/MapData.ts` baris 183–186
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Point[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |
| `mapId` | `string` | — |
| `where` | `string` | — |

- **Memanggil:** `isArray`, `map`, `readPoint`
- **Dipanggil oleh:** `src/world/MapData.ts:parseCustomerAnchors`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `parseZones()`

- **Jenis:** function
- **Lokasi:** `src/world/MapData.ts` baris 188–204
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `MapData['zones'] | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |
| `mapId` | `string` | — |

- **Memanggil:** `isArray`, `isRecord`, `map`, `readNumber`
- **Dipanggil oleh:** `src/world/MapData.ts:parseMapData`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `parseCustomerAnchors()`

- **Jenis:** function
- **Lokasi:** `src/world/MapData.ts` baris 206–222
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `CustomerAnchors | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `anchors` | `Record<string, unknown>` | — |
| `mapId` | `string` | — |

- **Memanggil:** `isArray`, `isRecord`, `map`, `readPath`, `readPoint`
- **Dipanggil oleh:** `src/world/MapData.ts:parseMapData`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `terrainAt()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/MapData.ts` baris 224–227
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `TerrainDef | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `MapData` | — |
| `x` | `number` | — |
| `y` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/billboard/placement.ts:billboardPlacementIssues`, `src/graphics/art/ground.ts:bakeGround`, `src/graphics/art/ground.ts:isRoad`, `src/graphics/art/groundHd.ts:bakeGroundHd`, `src/scenes/AngkringanScene.ts:AngkringanScene.updateDebug`, `src/world/ChallengeLayer.ts:ChallengeLayer.update`, `src/world/ChallengeLayer.ts:ChallengeLayer.worldPos`, `src/world/CustomerLayer.ts:CustomerLayer.worldPos`, `src/world/LifeLayer.ts:LifeLayer.worldPos`, `src/world/RiderLayer.ts:RiderLayer.place`, `src/world/RiderLayer.ts:findRoad`, `src/world/WorldBuilder.ts:buildWorld`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `maxElevation()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/MapData.ts` baris 229–233
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `MapData` | — |

- **Memanggil:** `max`
- **Dipanggil oleh:** `src/graphics/art/ground.ts:bakeGround`, `src/graphics/art/groundHd.ts:bakeGroundHd`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `activeObjects()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/MapData.ts` baris 236–247
- **Tujuan:** Objek peta yang tampil untuk upgrade yang dimiliki, dengan varian tampilan dari upgrade. _(dari komentar kode)_
- **Mengembalikan:** `MapObjectData[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `objects` | `readonly MapObjectData[]` | — |
| `owned` | `readonly string[]` | — |
| `variants` | `Readonly<Record<string, string>>` | `{}` |

- **Memanggil:** `filter`, `includes`, `map`, `objectType`
- **Dipanggil oleh:** `src/ads/billboard/BillboardManager.ts:collectBillboards`, `src/systems/life/NavGrid.ts:buildNavGrid`, `src/world/CustomerLayer.ts:CustomerLayer.sitFacing`, `src/world/LifeLayer.ts:LifeLayer.constructor`, `src/world/LifeLayer.ts:LifeLayer.refresh`, `src/world/LifeLayer.ts:occludersOf`, `src/world/WorldBuilder.ts:buildWorld`, `tests/life.test.ts:setup`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `activeAnchors()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/MapData.ts` baris 250–252
- **Tujuan:** Jangkar pelanggan dengan kursi yang tersedia sesuai upgrade. _(dari komentar kode)_
- **Mengembalikan:** `CustomerAnchors`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `anchors` | `CustomerAnchors` | — |
| `owned` | `readonly string[]` | — |

- **Memanggil:** `filter`, `includes`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.createSim`, `src/world/SalesController.ts:SalesController.updateLife`, `tests/helpers/bot.ts:runBot`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/world/RiderLayer.ts`

- **Class `RiderLayer`** (baris 49–145) — Motor pengantar pesanan online: driver ojol datang ke samping gerobak, menunggu pesanan lalu berangkat; kurir sendiri berangkat saat mengantar dan kembali siaga di samping gerobak. Murni tampilan — dibaca dari state tiap frame.

### `RiderLayer.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/world/RiderLayer.ts` baris 53–58
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |
| `map` | `MapData` | — |

- **Memanggil:** `findRoad`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `RiderLayer.sync()`

- **Jenis:** method
- **Lokasi:** `src/world/RiderLayer.ts` baris 60–111
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `deltaMs` | `number` | — |

- **Memanggil:** `activeTrip`, `delete`, `destroy`, `get`, `has`, `place`, `set`, `sign`, `some`, `spawn`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `RiderLayer.clear()`

- **Jenis:** method
- **Lokasi:** `src/world/RiderLayer.ts` baris 113–116
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `clear`, `destroy`, `values`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `RiderLayer.spawn()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/RiderLayer.ts` baris 118–130
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Rider`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `road` | `RoadLine` | — |

- **Memanggil:** `addArtImage`, `filter`, `has`, `map`, `set`, `values`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `RiderLayer.place()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/RiderLayer.ts` baris 132–144
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Rider` | — |
| `road` | `RoadLine` | — |

- **Memanggil:** `entityDepth`, `floor`, `round`, `setDepth`, `setFlipX`, `setPosition`, `terrainAt`, `tileToWorld`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `findRoad()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/RiderLayer.ts` baris 148–178
- **Tujuan:** Cari jalan raya terdekat dari pintu masuk lapak dan bentangannya. _(dari komentar kode)_
- **Mengembalikan:** `RoadLine | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `MapData` | — |

- **Memanggil:** `hypot`, `isRoad`, `max`, `min`, `run`, `terrainAt`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.rescue`, `src/world/ChallengeLayer.ts:ChallengeLayer.update`, `src/world/RiderLayer.ts:RiderLayer.constructor`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/world/SalesController.ts`

- **Class `SalesController`** (baris 58–788) — Menghubungkan simulasi berjualan dengan scene: menjalankan jam sesuai kecepatan, berhenti saat ada panel/menu terbuka (waktu tidak berjalan di menu), dan menggambar pelanggan.

### `SalesController.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/world/SalesController.ts` baris 76–112
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |
| `map` | `MapData` | — |

- **Memanggil:** `addEventListener`, `cookStyle`, `createSim`, `entries`, `get`, `hasPetCat`, `hasRecipe`, `on`, `onCook`, `openChallengePanel`, `petAlert`, `push`, `recipe`, `requestStart`, `residentOf`, `setSpeed`, `syncPet`, `talk`, `talkMark`, `totalEffects`, `totalQty`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `sales:set-speed` (baris 93), on `state:changed` (baris 94), on `sales:start-request` (baris 107), addEventListener `keydown` (baris 109)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.running()`

- **Jenis:** getter
- **Lokasi:** `src/world/SalesController.ts` baris 114–116
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.requestStart()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 118–140
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `createSim`, `emit`, `get`, `notify`, `openModal`, `reduce`, `start`, `startSelling`, `tr`, `values`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.constructor (≈)`
- **Event:** emit `ui:open-panel` (baris 135)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.createSim()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 142–169
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `startMinutes` | `number` | — |

- **Memanggil:** `activeAnchors`, `challengeStart`, `clear`, `customerWalkedAway`, `floor`, `get`, `notify`, `planAllyVisits`, `planVisits`, `restoreGuests`, `serveCustomer`, `setClock`, `setSpeed`, `sort`, `tr`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.constructor (≈)`, `src/world/SalesController.ts:SalesController.requestStart (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.setSpeed()`

- **Jenis:** method
- **Lokasi:** `src/world/SalesController.ts` baris 171–174
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `speed` | `SimSpeed` | — |

- **Memanggil:** `emit`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.alert (≈)`, `src/world/SalesController.ts:SalesController.constructor (≈)`, `src/world/SalesController.ts:SalesController.createSim (≈)`, `src/world/SalesController.ts:SalesController.onKey (≈)`, `src/world/SalesController.ts:SalesController.ormasCollects (≈)`, `src/world/SalesController.ts:SalesController.tickOnline (≈)`
- **Event:** emit `sales:speed-changed` (baris 173)
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `SalesController.onKey()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 176–184
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `event` | `KeyboardEvent` | — |

- **Memanggil:** `Number`, `closest`, `isActive`, `overlayActive`, `preventDefault`, `setSpeed`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.update()`

- **Jenis:** method
- **Lokasi:** `src/world/SalesController.ts` baris 186–224
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `deltaMs` | `number` | — |

- **Memanggil:** `advance`, `checkRescue`, `emit`, `end`, `get`, `handleEvents`, `hasPetCat`, `isTimeHeld`, `lifeEvent`, `min`, `namedArrived`, `notify`, `sync`, `syncPet`, `tickChallenges`, `tickOnline`, `tr`, `update`, `updateLife`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `sales:status` (baris 222)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.tickOnline()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 228–247
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `emit`, `get`, `getAudio`, `notify`, `onlineTick`, `play`, `setSpeed`, `tr`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.update (≈)`
- **Event:** emit `story:hint` (baris 239)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.residentOf()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 257–263
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ResidentDef | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |

- **Memanggil:** `get`, `has`, `residentFor`, `set`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.constructor (≈)`, `src/world/SalesController.ts:SalesController.residentMark (≈)`, `src/world/SalesController.ts:SalesController.talkResident (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `SalesController.npcContext()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 265–281
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `NpcContext`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `get`, `getCalendarDate`, `hasPetCat`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.residentHasTopic (≈)`, `src/world/SalesController.ts:SalesController.talkResident (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.residentMark()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 283–295
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `TalkMark`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |

- **Memanggil:** `add`, `canChatState`, `delete`, `has`, `isDialogueOpen`, `residentHasTopic`, `residentOf`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talkMark (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.residentHasTopic()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 298–306
- **Tujuan:** Hasil dihitung ulang hanya saat jam (per 10 menit) atau riwayat obrolan berubah. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |
| `resident` | `ResidentDef` | — |

- **Memanggil:** `floor`, `get`, `hasNewTopic`, `npcContext`, `set`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.residentMark (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.residentPortrait()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 309–318
- **Tujuan:** Potret warga dari frame sprite-nya (tampilan sama dengan di dunia). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |

- **Memanggil:** `getArtInfo`, `getBase64`, `hasArt`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talkResident (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.talkResident()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 320–345
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |

- **Memanggil:** `canChatState`, `delete`, `dialogueDef`, `fillLines`, `get`, `getAudio`, `locationById`, `map`, `npcContext`, `npcTalk`, `openDialogue`, `pickDialogue`, `play`, `residentOf`, `residentPortrait`, `talk`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talk (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.talkMark()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 347–354
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `TalkMark`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |

- **Memanggil:** `allyById`, `canTalkAlly`, `canTalkToday`, `get`, `isDialogueOpen`, `residentMark`, `talkContent`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.namedArrived()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 356–359
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `visit` | `NonNullable<Group['named']>` | — |

- **Memanggil:** `emit`, `get`, `storyArrive`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.update (≈)`
- **Event:** emit `story:hint` (baris 358)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.talk()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 362–423
- **Tujuan:** Pemain mengetuk gelembung "...": buka panel dialog, lalu catat obrolannya. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |

- **Memanggil:** `allyById`, `allyTalk`, `allyTalkLines`, `canTalkAlly`, `emit`, `favoriteRound`, `get`, `getAudio`, `hasOpenModal`, `isChallengeOpen`, `isDialogueOpen`, `namedHearts`, `notify`, `openDialogue`, `openFavoriteQuiz`, `play`, `recipe`, `reward`, `storyTalk`, `talk`, `talkContent`, `talkResident`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `story:hint` (baris 409)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.restoreGuests()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 428–435
- **Tujuan:** Game dimuat saat ODGJ/ormas sudah berdiri di dekat gerobak: tampilkan langsung. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `get`, `guest`, `odgjPresent`, `ormasPresent`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.createSim (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.tickChallenges()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 437–482
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `alert`, `challengeArrive`, `dismiss`, `floor`, `forEach`, `get`, `guest`, `handleEvents`, `has`, `hasGuest`, `hasOpenModal`, `isChallengeOpen`, `isDialogueOpen`, `logText`, `notify`, `odgjLeaves`, `odgjPresent`, `ormasCollects`, `ormasPresent`, `scare`, `spawnCat`, `tr`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.spawnCat()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 484–495
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `i` | `number` | — |

- **Memanggil:** `at`, `cat`, `challengeCat`, `firstHint`, `get`, `hasPetCat`, `logText`, `notify`, `reduce`, `tr`, `values`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.debugChallenge (≈)`, `src/world/SalesController.ts:SalesController.tickChallenges (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.debugChallenge()`

- **Jenis:** method
- **Lokasi:** `src/world/SalesController.ts` baris 501–521
- **Tujuan:** Mode debug (?debug): munculkan tantangan atau kenalan sekarang juga, tanpa menunggu jadwal. Mengembalikan pesan untuk ditampilkan. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `'kucing' | 'odgj' | 'ormas' | 'ratna' | 'bram'` | — |

- **Memanggil:** `addNamedVisit`, `allyById`, `challengeStart`, `debugChallengeAt`, `floor`, `get`, `hasGuest`, `hasNamedGroup`, `odgjPresent`, `ormasPresent`, `random`, `spawnCat`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.buildDebugTools (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.debugCallNamed()`

- **Jenis:** method
- **Lokasi:** `src/world/SalesController.ts` baris 524–531
- **Tujuan:** Mode debug: panggil pelanggan bernama cerita sekarang juga. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `who` | `string` | — |

- **Memanggil:** `addNamedVisit`, `floor`, `get`, `hasNamedGroup`, `namedById`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.buildDebugTools (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.ormasCollects()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 534–576
- **Tujuan:** Panel obrolan ketua ormas yang mengambil uang sendiri (15–20% hasil kemarin). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `challengePortrait`, `dismiss`, `el`, `formatRupiah`, `get`, `getAudio`, `openDialogue`, `ormasAmount`, `ormasCollect`, `ormasLateRate`, `pixelDataUrl`, `play`, `round`, `setSpeed`, `take`, `tr`, `yesterdayRevenue`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.tickChallenges (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.checkRescue()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 579–603
- **Tujuan:** Kenalan berhati penuh yang sedang makan menangani tamu (minigame dilewati). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `add`, `allyHandles`, `allyOfKind`, `allyReady`, `delete`, `get`, `has`, `isChallengeOpen`, `logText`, `notify`, `odgjPresent`, `ormasPresent`, `rescue`, `seatedNamed`, `tr`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.alert()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 605–610
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `message` | `string` | — |

- **Memanggil:** `getAudio`, `notify`, `play`, `setSpeed`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.firstHint()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 612–616
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `message` | `string` | — |

- **Memanggil:** `challengeHintSeen`, `get`, `notify`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.spawnCat (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.logText()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 618–620
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `entry` | `ChallengeLogEntry` | — |

- **Memanggil:** `describeLog`, `recipe`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.checkRescue (≈)`, `src/world/SalesController.ts:SalesController.resolveChallenge (≈)`, `src/world/SalesController.ts:SalesController.spawnCat (≈)`, `src/world/SalesController.ts:SalesController.tickChallenges (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `SalesController.giftFor()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 623–630
- **Tujuan:** Porsi yang bisa diberikan, memperhitungkan yang sudah dipilih di minigame. _(dari komentar kode)_
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `'minum' | 'makan'` | — |
| `exclude` | `readonly string[]` | — |

- **Memanggil:** `filter`, `find`, `get`, `keys`, `left`, `recipe`, `totalQty`
- **Dipanggil oleh:** `src/ui/ChallengePanel.ts:openChallenge (≈)`, `src/world/SalesController.ts:SalesController.openChallengePanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.openChallengePanel()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 632–658
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `'odgj' | 'ormas'` | — |

- **Memanggil:** `crowdHere`, `focusGuest`, `get`, `getAudio`, `getBoundingClientRect`, `giftFor`, `has`, `hasOpenModal`, `isChallengeOpen`, `isDialogueOpen`, `odgjPresent`, `openChallenge`, `ormasPresent`, `phoneContacts`, `play`, `querySelector`, `recipe`, `requestAnimationFrame`, `resolveChallenge`, `round`, `tierOf`, `yesterdayRevenue`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.phoneContacts()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 661–670
- **Tujuan:** Kontak untuk Telepon berantai: tokoh kampung (peluang online naik dengan tahap hubungan) + RT & puskesmas. _(dari komentar kode)_
- **Mengembalikan:** `PhoneContact[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `allyOfKind`, `contactOnlineChance`, `filter`, `get`, `map`, `push`, `slice`, `stage`, `tr`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.openChallengePanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.crowdHere()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 673–685
- **Tujuan:** Pelanggan bernama (cerita) yang sedang ada di angkringan, dengan tahap hubungannya. _(dari komentar kode)_
- **Mengembalikan:** `{ name: string; stage: number }[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `add`, `get`, `has`, `hasNamedGroup`, `push`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.openChallengePanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.resolveChallenge()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 687–716
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `result` | `ChallengeResult` | — |

- **Memanggil:** `dismiss`, `formatRupiah`, `handleEvents`, `logText`, `odgjCalm`, `odgjNeighbors`, `ormasDuel`, `ormasPay`, `scare`, `tr`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.openChallengePanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.end()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 718–728
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `clear`, `closeChallenge`, `emit`, `finishSelling`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `sales:ended` (baris 727)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.updateLife()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 731–747
- **Tujuan:** Penjual & kucing tetap hidup saat persiapan; saat berjualan ikut jeda & kecepatan permainan. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `deltaMs` | `number` | — |
| `visibleDelta` | `number` | — |

- **Memanggil:** `activeAnchors`, `endTalk`, `filter`, `flatMap`, `get`, `has`, `isDialogueOpen`, `map`, `min`, `some`, `update`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.lifeEvent()`

- **Jenis:** method (private)
- **Lokasi:** `src/world/SalesController.ts` baris 749–760
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `e` | `import('../systems/SalesSimulation').SimEvent` | — |

- **Memanggil:** `hasRecipe`, `onArrival`, `onOrder`, `recipe`, `some`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.refreshLife()`

- **Jenis:** method
- **Lokasi:** `src/world/SalesController.ts` baris 763–766
- **Tujuan:** Dipanggil setelah dunia dibangun ulang di tempat (upgrade baru). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `get`, `refresh`, `totalEffects`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.rebuildWorldInPlace (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.setLifeDebug()`

- **Jenis:** method
- **Lokasi:** `src/world/SalesController.ts` baris 769–771
- **Tujuan:** Debug: tampilkan zona penjual & kucing. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `on` | `boolean` | — |

- **Memanggil:** `setDebug`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.onDebugKey (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.lifeState()`

- **Jenis:** getter
- **Lokasi:** `src/world/SalesController.ts` baris 773–775
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ vendor: LifeLayer['vendorView']; pet: LifeLayer['petView']; staffCells: number; petCells: number }`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `zoneSize`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesController.destroy()`

- **Jenis:** method
- **Lokasi:** `src/world/SalesController.ts` baris 777–787
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `clear`, `closeChallenge`, `closeDialogue`, `destroy`, `off`, `removeEventListener`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** removeEventListener `keydown` (baris 780)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/world/WeatherFx.ts`

- **Class `WeatherFx`** (baris 19–82) — Efek cuaca di layar: rintik hujan (garis miring) dan percikan, plus kabut panas tipis. Digambar di ruang layar (tidak ikut geser kamera) di atas peta cahaya.

### `WeatherFx.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/world/WeatherFx.ts` baris 25–31
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |
| `kind` | `WeatherKind` | — |
| `onDim` | `(factor: number) => void` | — |

- **Memanggil:** `graphics`, `onDim`, `push`, `random`, `setDepth`, `setScrollFactor`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `WeatherFx.set()`

- **Jenis:** method
- **Lokasi:** `src/world/WeatherFx.ts` baris 33–38
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `WeatherKind` | — |

- **Memanggil:** `clear`, `onDim`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `WeatherFx.update()`

- **Jenis:** method
- **Lokasi:** `src/world/WeatherFx.ts` baris 40–77
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `deltaMs` | `number` | — |
| `cam` | `Phaser.Cameras.Scene2D.Camera` | — |

- **Memanggil:** `beginPath`, `clear`, `fillRect`, `fillStyle`, `lineStyle`, `lineTo`, `max`, `min`, `moveTo`, `random`, `round`, `strokePath`, `toX`, `toY`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `WeatherFx.destroy()`

- **Jenis:** method
- **Lokasi:** `src/world/WeatherFx.ts` baris 79–81
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `destroy`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/world/WorldBuilder.ts`

### `cableAlpha()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/WorldBuilder.ts` baris 46–51
- **Tujuan:** Kekuatan garis kabel menurut jarak (px dunia) dari angkringan: samar di dekat lapak, tegas di kejauhan. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `distance` | `number` | — |

- **Memanggil:** `max`, `min`
- **Dipanggil oleh:** `src/world/WorldBuilder.ts:buildWorld`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `groundTextureKey()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/WorldBuilder.ts` baris 53–55
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mapId` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/WorldBuilder.ts:buildWorld`, `src/world/WorldBuilder.ts:ensureGroundTexture`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ensureGroundTexture()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/WorldBuilder.ts` baris 58–63
- **Tujuan:** Pastikan tekstur lantai peta sudah dipanggang (dipanggil oleh LoadingScene). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `textures` | `Phaser.Textures.TextureManager` | — |
| `map` | `MapData` | — |

- **Memanggil:** `bakeAtlasGround`, `bakeGround`, `groundTextureKey`, `hasArt`, `registerGround`
- **Dipanggil oleh:** `src/scenes/LoadingScene.ts:LoadingScene.runJob`, `src/world/WorldBuilder.ts:buildWorld`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ensureWorldAnimations()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/WorldBuilder.ts` baris 66–97
- **Tujuan:** Buat animasi global (dipanggil sekali setelah semua tekstur siap). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `anims` | `Phaser.Animations.AnimationManager` | — |

- **Memanggil:** `artFrame`, `create`, `customAnimKey`, `customObjectDefs`, `exists`, `from`, `map`, `objectTextureKey`, `remove`
- **Dipanggil oleh:** `src/scenes/LoadingScene.ts:LoadingScene.update`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `buildWorld()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/WorldBuilder.ts` baris 108–302
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `WorldView`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |
| `map` | `MapData` | — |
| `upgrades` | `readonly string[]` | `[]` |
| `options` | `BuildWorldOptions` | `{}` |

- **Memanggil:** `activeObjects`, `addArtImage`, `addArtSprite`, `animKey`, `cableAlpha`, `cartCenter`, `customAnimKey`, `destroy`, `ensureGroundTexture`, `entityDepth`, `entries`, `exists`, `floor`, `getAdManager`, `getArtInfo`, `getPoints`, `graphics`, `groundTextureKey`, `hasArt`, `hashString`, `hypot`, `image`, `includes`, `isInsideMap`, `lineBetween`, `lineStyle`, `list`, `map`, `mapWorldBounds`, `min`, `objectDepth`, `objectTextureKey`, `objectType`, `particles`, `play`, `push`, `seatingKeys`, `setAlpha`, `setDepth`, `setOrigin` … (+9)
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`, `src/scenes/AngkringanScene.ts:AngkringanScene.rebuildWorldInPlace`, `src/scenes/MainMenuScene.ts:MainMenuScene.create`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/world/cameraMath.ts`

### `computeDefaultZoom()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/cameraMath.ts` baris 7–15
- **Tujuan:** Zoom default berdasarkan ukuran layar: ponsel menampilkan area lebih sempit agar tidak terlalu kecil. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `viewWidth` | `number` | — |
| `viewHeight` | `number` | — |

- **Memanggil:** `filter`, `min`, `snapZoom`
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.constructor`, `src/world/CameraController.ts:CameraController.focusHome`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `snapZoom()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/cameraMath.ts` baris 18–23
- **Tujuan:** Tingkat zoom terdekat (skala logaritmik) dari daftar langkah. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `zoom` | `number` | — |
| `steps` | `readonly number[]` | `CFG.zoomSteps` |

- **Memanggil:** `abs`, `clamp`, `log`
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.onPointerUp`, `src/world/CameraController.ts:CameraController.onWheel`, `src/world/cameraMath.ts:computeDefaultZoom`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `nextZoomStep()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/cameraMath.ts` baris 26–29
- **Tujuan:** Tingkat zoom berikutnya dari daftar zoomSteps (untuk tombol +/− dan keyboard). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `current` | `number` | — |
| `direction` | `1 | -1` | — |
| `steps` | `readonly number[]` | `CFG.zoomSteps` |

- **Memanggil:** `find`, `reverse`
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.onWheel`, `src/world/CameraController.ts:CameraController.zoomStep`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/world/customObjects.ts`

### `isRecord()`

- **Jenis:** function
- **Lokasi:** `src/world/customObjects.ts` baris 50–50
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `v is Record<string, unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |

- **Memanggil:** `isArray`
- **Dipanggil oleh:** `src/world/customObjects.ts:parseCustomObjects`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `num()`

- **Jenis:** function
- **Lokasi:** `src/world/customObjects.ts` baris 52–58
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `Record<string, unknown>` | — |
| `key` | `string` | — |
| `where` | `string` | — |
| `min` | `number` | — |
| `max` | `number` | — |
| `integer` | _(disimpulkan)_ | `false` |

- **Memanggil:** `isFinite`, `isInteger`
- **Dipanggil oleh:** `src/world/customObjects.ts:parseCustomObjects`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `parseCustomObjects()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/customObjects.ts` baris 61–107
- **Tujuan:** Validasi isi customObjects.json. Melempar Error berbahasa Indonesia bila ada yang salah. _(dari komentar kode)_
- **Mengembalikan:** `CustomObjectDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** `add`, `has`, `includes`, `isArray`, `isRecord`, `map`, `max`, `min`, `num`, `round`, `test`, `toLowerCase`, `trim`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:loadCustomObjects`, `tools/map-editor/src/customStore.ts:persistCustom`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `lightOffsetUnits()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/customObjects.ts` baris 113–120
- **Tujuan:** Posisi lampu (piksel frame) → titik relatif alas dalam unit (16 = 1 ubin) pada ketinggian 0, sehingga tileToWorld(obj.x + x/16, obj.y + y/16) tepat jatuh di piksel bohlam. _(dari komentar kode)_
- **Mengembalikan:** `{ x: number; y: number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `def` | `Pick<CustomObjectDef, 'anchorX' | 'anchorY'>` | — |
| `px` | `number` | — |
| `py` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/customArt.ts:customLights`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `hexToColor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/customObjects.ts` baris 122–124
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `hex` | `string` | — |

- **Memanggil:** `parseInt`, `slice`
- **Dipanggil oleh:** `src/graphics/customArt.ts:customLights`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `sliceFrames()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/customObjects.ts` baris 127–143
- **Tujuan:** Potong lembar PNG (RGBA) menjadi data per frame. _(dari komentar kode)_
- **Mengembalikan:** `Uint8ClampedArray[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rgba` | `Uint8ClampedArray` | — |
| `sheetWidth` | `number` | — |
| `def` | `Pick<CustomObjectDef, 'frameWidth' | 'frameHeight' | 'frames'>` | — |

- **Memanggil:** `push`, `set`, `subarray`
- **Dipanggil oleh:** `src/graphics/customArt.ts:registerCustomArt`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/world/depth.ts`

### `objectDepth()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/depth.ts` baris 18–29
- **Tujuan:** Depth untuk objek berdasarkan posisi alas (ubin) & mode depth-nya. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `def` | `ObjectTypeDef` | — |
| `tileX` | `number` | — |
| `tileY` | `number` | — |
| `bias` | _(disimpulkan)_ | `0` |

- **Memanggil:** `depthKey`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.place`, `src/world/CustomerLayer.ts:CustomerLayer.seatSupport`, `src/world/WorldBuilder.ts:buildWorld`, `tools/map-editor/src/viewport.ts:depthOf`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `entityDepth()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/depth.ts` baris 32–34
- **Tujuan:** Depth untuk karakter / entitas bergerak berdasarkan posisi kaki (ubin). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tileX` | `number` | — |
| `tileY` | `number` | — |

- **Memanggil:** `depthKey`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.place`, `src/world/ChallengeLayer.ts:ChallengeLayer.update`, `src/world/CustomerLayer.ts:CustomerLayer.syncMember`, `src/world/LifeLayer.ts:LifeLayer.place`, `src/world/RiderLayer.ts:RiderLayer.place`, `src/world/WorldBuilder.ts:buildWorld`, `tools/map-editor/src/viewport.ts:depthOf`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/world/facing.ts`

### `facingFromDelta()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/facing.ts` baris 9–18
- **Tujuan:** Arah dari perpindahan dalam koordinat ubin. Perpindahan nol mempertahankan arah sebelumnya. _(dari komentar kode)_
- **Mengembalikan:** `Facing`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dx` | `number` | — |
| `dy` | `number` | — |
| `prev` | `Facing` | `'se'` |

- **Memanggil:** `abs`
- **Dipanggil oleh:** `src/systems/life/VendorBrain.ts:VendorBrain.constructor`, `src/systems/life/VendorBrain.ts:VendorBrain.idle`, `src/systems/life/VendorBrain.ts:VendorBrain.update`, `src/systems/life/VendorBrain.ts:VendorBrain.walk`, `src/world/ChallengeLayer.ts:ChallengeLayer.place`, `src/world/CustomerLayer.ts:CustomerLayer.syncMember`, `src/world/seating.ts:seatFacing`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `sheetFacing()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/facing.ts` baris 21–23
- **Tujuan:** Arah gambar di lembar sprite + apakah perlu dicerminkan. _(dari komentar kode)_
- **Mengembalikan:** `{ dir: 'se' | 'ne'; flip: boolean }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `f` | `Facing` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/CharacterAnimator.ts:CharacterAnimator.set`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/world/flicker.ts`

### `flickerFactor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/flicker.ts` baris 4–9
- **Tujuan:** Kedip lampu yang halus (gabungan dua gelombang sinus dengan fase acak per lampu). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `light` | `{ readonly flicker: number; readonly seed: number }` | — |
| `timeMs` | `number` | — |

- **Memanggil:** `sin`
- **Dipanggil oleh:** `src/world/LightingSystem.ts:LightingSystem.update`, `src/world/LightingSystem.ts:LightingSystem.updateGlows`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/world/maps.ts`

### `getMap()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/maps.ts` baris 17–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `MapData`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `get`, `parseMapData`, `set`
- **Dipanggil oleh:** `src/data/locations.ts:playable`, `src/scenes/AngkringanScene.ts:AngkringanScene.create`, `src/scenes/AngkringanScene.ts:AngkringanScene.rebuildWorldInPlace`, `src/scenes/AngkringanScene.ts:AngkringanScene.sparkleAtCart`, `src/scenes/LoadingScene.ts:LoadingScene.runJob`, `src/scenes/MainMenuScene.ts:MainMenuScene.create`, `tests/helpers/bot.ts:runBot`, `tests/life.test.ts:setup`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `listMapIds()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/maps.ts` baris 27–29
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `keys`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/world/objectTypes.ts`

### `def()`

- **Jenis:** function
- **Lokasi:** `src/world/objectTypes.ts` baris 114–114
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ObjectTypeDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `d` | `ObjectTypeDef` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `customObjectTypeDef()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/objectTypes.ts` baris 191–202
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ObjectTypeDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | `CustomObjectDef` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/objectTypes.ts:registerCustomObjectType`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `objectType()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/objectTypes.ts` baris 211–215
- **Tujuan:** Definisi jenis objek (bawaan atau kustom). Id harus sudah dicek dengan isObjectTypeId. _(dari komentar kode)_
- **Mengembalikan:** `ObjectTypeDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `ObjectTypeId` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/billboard/BillboardManager.ts:toRecord`, `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.place`, `src/ads/billboard/placement.ts:billboardPlacementIssues`, `src/ads/billboard/placement.ts:footOf`, `src/graphics/customArt.ts:customObjectDefs`, `src/systems/life/NavGrid.ts:buildNavGrid`, `src/systems/life/NavGrid.ts:stallPoints`, `src/systems/life/stations.ts:centerOf`, `src/world/CustomerLayer.ts:CustomerLayer.seatSupport`, `src/world/LifeLayer.ts:occludersOf`, `src/world/MapData.ts:activeObjects`, `src/world/MapData.ts:parseMapData`, `src/world/WorldBuilder.ts:buildWorld`, `src/world/seating.ts:center`, `src/world/seating.ts:inside`, `src/world/seating.ts:seatFacing`, `tools/map-editor/src/actions.ts:currentBillboardVariant`, `tools/map-editor/src/actions.ts:fitsInMap`, `tools/map-editor/src/actions.ts:moveSelection`, `tools/map-editor/src/actions.ts:placeBillboard`, `tools/map-editor/src/actions.ts:placementFor`, `tools/map-editor/src/actions.ts:reshapeBillboard`, `tools/map-editor/src/art.ts:objectThumb`, `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/billboardPanel.ts:billboardPreview` … (+15)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `isObjectTypeId()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/objectTypes.ts` baris 217–219
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `value is ObjectTypeId`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `string` | — |

- **Memanggil:** `call`
- **Dipanggil oleh:** `src/world/MapData.ts:parseMapData`, `tools/map-editor/src/model.ts:fromRaw`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `isCustomObjectTypeId()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/objectTypes.ts` baris 221–223
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `value is CustomObjectTypeId`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `string` | — |

- **Memanggil:** `startsWith`
- **Dipanggil oleh:** `src/world/objectTypes.ts:unregisterCustomObjectType`, `tools/map-editor/src/panels.ts:objectPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `listObjectTypeIds()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/objectTypes.ts` baris 225–227
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ObjectTypeId[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `keys`
- **Dipanggil oleh:** `src/graphics/customArt.ts:customObjectDefs`, `tools/map-editor/src/panels.ts:objectPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `registerCustomObjectType()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/objectTypes.ts` baris 230–232
- **Tujuan:** Daftarkan / perbarui objek kustom saat aplikasi berjalan (dipakai editor peta). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | `CustomObjectDef` | — |

- **Memanggil:** `customObjectTypeDef`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:install`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `unregisterCustomObjectType()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/objectTypes.ts` baris 234–236
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `isCustomObjectTypeId`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:removeCustom`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `objectTextureKey()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/objectTypes.ts` baris 239–241
- **Tujuan:** Kunci tekstur Phaser untuk sebuah objek & varian. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `type` | `ObjectTypeId` | — |
| `variant` | `string` | — |
| `frame?` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.place`, `src/graphics/art/characters.ts:paintSellerFrames`, `src/graphics/art/props.ts:paintBenches`, `src/graphics/art/props.ts:paintCanopy`, `src/graphics/art/props.ts:paintCart`, `src/graphics/art/props.ts:paintLowTable`, `src/graphics/art/props.ts:paintMat`, `src/graphics/art/props.ts:paintMotorbikes`, `src/graphics/art/props.ts:paintPlantPot`, `src/graphics/art/props.ts:paintPlasticChairs`, `src/graphics/art/props.ts:paintSignBoard`, `src/graphics/art/props.ts:paintStove`, `src/graphics/art/props.ts:paintStoveFireFrames`, `src/graphics/art/props.ts:paintTrashBin`, `src/graphics/art/props.ts:paintUmbrellaTable`, `src/graphics/art/structures.ts:paintCampus`, `src/graphics/art/structures.ts:paintCarousel`, `src/graphics/art/structures.ts:paintFerrisWheel`, `src/graphics/art/structures.ts:paintHouses`, `src/graphics/art/structures.ts:paintMarketStalls`, `src/graphics/art/structures.ts:paintPosRonda`, `src/graphics/art/structures.ts:paintPowerPole`, `src/graphics/art/structures.ts:paintRail`, `src/graphics/art/structures.ts:paintShops`, `src/graphics/art/structures.ts:paintStation` … (+14)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

## `src/world/popIn.ts`

### `popIn()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/popIn.ts` baris 7–19
- **Tujuan:** Efek "muncul" untuk gelembung & ikon. Skala akhir = skala gambar saat ini (pixel art atlas tampil ½), jadi gelembung tidak membesar dua kali lipat. Tanpa animasi di pengaturan "Kurangi gerak". _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |
| `targets` | `readonly Phaser.GameObjects.Image[]` | — |
| `duration` | `number` | — |
| `animate` | _(disimpulkan)_ | `true` |

- **Memanggil:** `add`, `getData`, `killTweensOf`, `setData`, `setScale`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.guest`, `src/world/CustomerLayer.ts:CustomerLayer.syncBubble`, `src/world/CustomerLayer.ts:CustomerLayer.syncTalk`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/world/seating.ts`

### `center()`

- **Jenis:** function
- **Lokasi:** `src/world/seating.ts` baris 18–21
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `MapObjectData` | — |

- **Memanggil:** `objectType`
- **Dipanggil oleh:** `src/world/seating.ts:benchBackSide`, `src/world/seating.ts:cartCenter`, `src/world/seating.ts:seatFacing`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `cartCenter()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/seating.ts` baris 23–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Point | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `objects` | `readonly MapObjectData[]` | — |

- **Memanggil:** `center`, `find`
- **Dipanggil oleh:** `src/ads/billboard/placement.ts:billboardPlacementIssues`, `src/world/CustomerLayer.ts:CustomerLayer.sitFacing`, `src/world/WorldBuilder.ts:buildWorld`, `tools/map-editor/src/art.ts:spritesForObject`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `benchBackSide()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/seating.ts` baris 29–34
- **Tujuan:** Sandaran bangku premium: 'near' = sisi dekat kamera (selatan untuk bangku x, timur untuk bangku y). _(dari komentar kode)_
- **Mengembalikan:** `'far' | 'near'`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `obj` | `MapObjectData` | — |
| `cart` | `Point` | — |

- **Memanggil:** `center`
- **Dipanggil oleh:** `src/world/seating.ts:seatingKeys`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `seatingKeys()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/seating.ts` baris 40–48
- **Tujuan:** Kunci tekstur dudukan & (opsional) bagian depan yang digambar di atas pelanggan. _(dari komentar kode)_
- **Mengembalikan:** `{ main: string; front: string | null }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `obj` | `MapObjectData` | — |
| `cart` | `Point | null` | — |

- **Memanggil:** `benchBackSide`, `objectTextureKey`
- **Dipanggil oleh:** `src/world/WorldBuilder.ts:buildWorld`, `tools/map-editor/src/art.ts:spritesForObject`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `inside()`

- **Jenis:** function
- **Lokasi:** `src/world/seating.ts` baris 59–62
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `Point` | — |
| `o` | `MapObjectData` | — |
| `pad` | `number` | — |

- **Memanggil:** `objectType`
- **Dipanggil oleh:** `src/world/seating.ts:seatFacing`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `seatFacing()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/seating.ts` baris 70–92
- **Tujuan:** Arah hadap pelanggan yang duduk di `seat`. - Bangku panjang: tegak lurus bangku, ke sisi gerobak. - Kursi plastik: ke meja di tengahnya. - Tempat lain (tikar, sekitar meja payung): ke meja terdekat, kalau tidak ada ke gerobak. _(dari komentar kode)_
- **Mengembalikan:** `Facing`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `seat` | `Point` | — |
| `objects` | `readonly MapObjectData[]` | — |
| `cart` | `Point | null` | — |

- **Memanggil:** `center`, `facingFromDelta`, `has`, `hypot`, `inside`, `objectType`
- **Dipanggil oleh:** `src/world/CustomerLayer.ts:CustomerLayer.sitFacing`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/world/terrain.ts`

### `isTerrainId()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/terrain.ts` baris 29–31
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `value is TerrainId`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `string` | — |

- **Memanggil:** `call`
- **Dipanggil oleh:** `src/world/MapData.ts:parseMapData`, `tools/map-editor/src/model.ts:fromRaw`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/world/timeOfDay.ts`

### `getAmbientAt()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/world/timeOfDay.ts` baris 30–49
- **Tujuan:** Interpolasi suasana untuk jam tertentu; di luar rentang memakai keyframe terdekat. _(dari komentar kode)_
- **Mengembalikan:** `AmbientState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `minutes` | `number` | — |

- **Memanggil:** `isFinite`, `mix`
- **Dipanggil oleh:** `src/world/LightingSystem.ts:LightingSystem.setTimeOfDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

