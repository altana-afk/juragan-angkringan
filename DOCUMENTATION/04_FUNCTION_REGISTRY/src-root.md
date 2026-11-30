# Function & Class Registry — src/ (entry point)

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/main.ts`

### `requireElement()`

- **Jenis:** function
- **Lokasi:** `src/main.ts` baris 20–24
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `getElementById`
- **Dipanggil oleh:** `src/main.ts:bootstrap`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `applyFpsLimit()`

- **Jenis:** function
- **Lokasi:** `src/main.ts` baris 27–32
- **Tujuan:** Batasi FPS saat mode hemat (bisa diubah tanpa memuat ulang). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `game` | `Phaser.Game` | — |
| `lowPower` | `boolean` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/main.ts:bootstrap`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `bootstrap()`

- **Jenis:** function
- **Lokasi:** `src/main.ts` baris 34–124
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Phaser.Game`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `addEventListener`, `applyFpsLimit`, `attachSoundDirector`, `emit`, `error`, `flushSave`, `get`, `getParentBounds`, `init`, `initAnalytics`, `initPwa`, `lang`, `notify`, `observe`, `on`, `refresh`, `requestAnimationFrame`, `requireElement`, `round`, `set`, `setTimeout`, `toggleFullscreen`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `settings:graphics-changed` (baris 75), on `system:toggle-fullscreen` (baris 78), emit `system:fullscreen-changed` (baris 85), on `Phaser.Scale.Events.ENTER_FULLSCREEN` (baris 86), on `Phaser.Scale.Events.LEAVE_FULLSCREEN` (baris 87), on `Phaser.Scale.Events.FULLSCREEN_FAILED` (baris 88), on `Phaser.Scale.Events.FULLSCREEN_UNSUPPORTED` (baris 89), addEventListener `orientationchange` (baris 105), addEventListener `pagehide` (baris 108), addEventListener `visibilitychange` (baris 109), addEventListener `error` (baris 114), addEventListener `unhandledrejection` (baris 118)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

