# Function & Class Registry — src/analytics

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/analytics/analytics.ts`

### `localHost()`

- **Jenis:** function
- **Lokasi:** `src/analytics/analytics.ts` baris 24–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `includes`
- **Dipanggil oleh:** `src/analytics/analytics.ts:analyticsAvailable`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `analyticsAvailable()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/analytics/analytics.ts` baris 28–30
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `isDebugMode`, `localHost`
- **Dipanggil oleh:** `src/analytics/analytics.ts:initAnalytics`, `src/analytics/analytics.ts:start`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `analyticsEnabled()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/analytics/analytics.ts` baris 32–38
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`
- **Dipanggil oleh:** `src/analytics/analytics.ts:start`, `src/analytics/analytics.ts:track`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `setAnalyticsEnabled()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/analytics/analytics.ts` baris 40–49
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `on` | `boolean` | — |

- **Memanggil:** `setItem`, `start`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `start()`

- **Jenis:** function
- **Lokasi:** `src/analytics/analytics.ts` baris 51–69
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `analyticsAvailable`, `analyticsEnabled`, `append`, `createElement`, `encodeURIComponent`, `gtag`, `push`
- **Dipanggil oleh:** `src/analytics/analytics.ts:initAnalytics`, `src/analytics/analytics.ts:setAnalyticsEnabled`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `track()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/analytics/analytics.ts` baris 72–75
- **Tujuan:** Kirim event (diabaikan bila analytics tidak aktif). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `name` | `string` | — |
| `params` | `Params` | `{}` |

- **Memanggil:** `analyticsEnabled`, `gtag`
- **Dipanggil oleh:** `src/analytics/analytics.ts:initAnalytics`, `src/scenes/MainMenuScene.ts:MainMenuScene.startGame`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `initAnalytics()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/analytics/analytics.ts` baris 78–109
- **Tujuan:** Pasang analytics & pendengar event permainan. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |

- **Memanggil:** `analyticsAvailable`, `matchMedia`, `on`, `round`, `start`, `track`
- **Dipanggil oleh:** `src/main.ts:bootstrap`
- **Event:** on `state:changed` (baris 84), on `achievement:unlocked` (baris 107), on `ui:open-panel` (baris 108)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

