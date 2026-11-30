# Function & Class Registry — src/config — konfigurasi

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/config/gameConfig.ts`

### `isDebugMode()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/config/gameConfig.ts` baris 63–66
- **Tujuan:** Mode debug aktif jika URL berisi ?debug _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `has`
- **Dipanggil oleh:** `src/analytics/analytics.ts:analyticsAvailable`, `src/scenes/AngkringanScene.ts:AngkringanScene.create`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/config/graphicsSettings.ts`

### `resolveLowPower()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/config/graphicsSettings.ts` baris 16–22
- **Tujuan:** Tentukan apakah mode hemat aktif. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `quality` | `GraphicsQuality` | — |
| `hints` | `DeviceHints` | — |

- **Memanggil:** `Boolean`
- **Dipanggil oleh:** `src/config/graphicsSettings.ts:GRAPHICS.init`, `src/config/graphicsSettings.ts:GRAPHICS.set`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `parseQuality()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/config/graphicsSettings.ts` baris 24–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GraphicsQuality`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `string | null` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/config/graphicsSettings.ts:loadQuality`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `loadQuality()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/config/graphicsSettings.ts` baris 28–34
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GraphicsQuality`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`, `parseQuality`
- **Dipanggil oleh:** `src/config/graphicsSettings.ts:GRAPHICS.init`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `saveQuality()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/config/graphicsSettings.ts` baris 36–42
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `q` | `GraphicsQuality` | — |

- **Memanggil:** `setItem`
- **Dipanggil oleh:** `src/config/graphicsSettings.ts:GRAPHICS.set`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `deviceHints()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/config/graphicsSettings.ts` baris 44–50
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `DeviceHints`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/config/graphicsSettings.ts:GRAPHICS.init`, `src/config/graphicsSettings.ts:GRAPHICS.set`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GRAPHICS.init()`

- **Jenis:** method
- **Lokasi:** `src/config/graphicsSettings.ts` baris 56–59
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `deviceHints`, `loadQuality`, `resolveLowPower`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GRAPHICS.set()`

- **Jenis:** method
- **Lokasi:** `src/config/graphicsSettings.ts` baris 60–64
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `q` | `GraphicsQuality` | — |

- **Memanggil:** `deviceHints`, `resolveLowPower`, `saveQuality`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/config/motionSettings.ts`

### `parseMotion()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/config/motionSettings.ts` baris 29–31
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `MotionMode`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `string | null` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/config/motionSettings.ts:MOTION.init`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `resolveMotion()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/config/motionSettings.ts` baris 34–37
- **Tujuan:** Mode yang berlaku: 'auto' mengikuti pengaturan "kurangi gerak" di perangkat. _(dari komentar kode)_
- **Mengembalikan:** `Exclude<MotionMode, 'auto'>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mode` | `MotionMode` | — |
| `prefersReduced` | `boolean` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/config/motionSettings.ts:MOTION.apply`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `systemPrefersReduced()`

- **Jenis:** function
- **Lokasi:** `src/config/motionSettings.ts` baris 39–45
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `matchMedia`
- **Dipanggil oleh:** `src/config/motionSettings.ts:MOTION.apply`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `MOTION.init()`

- **Jenis:** method
- **Lokasi:** `src/config/motionSettings.ts` baris 53–60
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `apply`, `getItem`, `parseMotion`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MOTION.set()`

- **Jenis:** method
- **Lokasi:** `src/config/motionSettings.ts` baris 61–69
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mode` | `MotionMode` | — |

- **Memanggil:** `apply`, `setItem`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MOTION.apply()`

- **Jenis:** method
- **Lokasi:** `src/config/motionSettings.ts` baris 70–74
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `resolveMotion`, `systemPrefersReduced`, `toggle`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/config/uiSettings.ts`

### `load()`

- **Jenis:** function
- **Lokasi:** `src/config/uiSettings.ts` baris 8–14
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `StoredUi`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`, `parse`
- **Dipanggil oleh:** `src/config/uiSettings.ts:UI_SETTINGS.setAutoScroll`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `UI_SETTINGS.setAutoScroll()`

- **Jenis:** method
- **Lokasi:** `src/config/uiSettings.ts` baris 19–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `on` | `boolean` | — |

- **Memanggil:** `load`, `setItem`, `stringify`
- **Dipanggil oleh:** `src/ui/AudioSettingsPanel.ts:openAudioSettings (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

