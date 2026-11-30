# Function & Class Registry — src/pwa

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/pwa/pwa.ts`

### `emitChange()`

- **Jenis:** function
- **Lokasi:** `src/pwa/pwa.ts` baris 25–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `fn`, `forEach`
- **Dipanggil oleh:** `src/pwa/pwa.ts:initPwa`, `src/pwa/pwa.ts:promptInstall`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `isEmbedded()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/pwa/pwa.ts` baris 28–34
- **Tujuan:** True jika game berjalan di dalam iframe (itch.io, Newgrounds, dll.). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/pwa/pwa.ts:initPwa`, `src/pwa/pwa.ts:installMode`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isInstalled()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/pwa/pwa.ts` baris 37–44
- **Tujuan:** True jika game dibuka sebagai aplikasi yang sudah di-install (bukan tab browser biasa). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `matchMedia`
- **Dipanggil oleh:** `src/pwa/pwa.ts:initPwa`, `src/pwa/pwa.ts:installMode`, `src/pwa/pwa.ts:registerServiceWorker`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `isIos()`

- **Jenis:** function
- **Lokasi:** `src/pwa/pwa.ts` baris 46–49
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `test`
- **Dipanggil oleh:** `src/pwa/pwa.ts:installMode`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `installMode()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/pwa/pwa.ts` baris 51–56
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `InstallMode`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `isEmbedded`, `isInstalled`, `isIos`
- **Dipanggil oleh:** `src/ui/MainMenuUI.ts:MainMenuUI.install`, `src/ui/MainMenuUI.ts:MainMenuUI.renderInstallButton`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `promptInstall()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/pwa/pwa.ts` baris 59–67
- **Tujuan:** Tampilkan dialog install bawaan browser. Mengembalikan true jika pemain menyetujui. _(dari komentar kode)_
- **Mengembalikan:** `Promise<boolean>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `emitChange`, `prompt`
- **Dipanggil oleh:** `src/ui/MainMenuUI.ts:MainMenuUI.install`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `onInstallModeChange()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/pwa/pwa.ts` baris 70–73
- **Tujuan:** Daftarkan callback saat status "bisa di-install" berubah. Mengembalikan fungsi untuk berhenti. _(dari komentar kode)_
- **Mengembalikan:** `() => void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `fn` | `() => void` | — |

- **Memanggil:** `add`, `delete`
- **Dipanggil oleh:** `src/ui/MainMenuUI.ts:MainMenuUI.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `initPwa()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/pwa/pwa.ts` baris 76–92
- **Tujuan:** Panggil sedini mungkin (sebelum game dibuat) agar event beforeinstallprompt tidak terlewat. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `notify` | `Notify` | — |

- **Memanggil:** `addEventListener`, `emitChange`, `isEmbedded`, `isInstalled`, `notify`, `preventDefault`, `registerServiceWorker`, `requestPersistentStorage`, `tr`
- **Dipanggil oleh:** `src/main.ts:bootstrap`
- **Event:** addEventListener `beforeinstallprompt` (baris 77), addEventListener `appinstalled` (baris 82), addEventListener `load` (baris 91)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isAtMainMenu()`

- **Jenis:** function
- **Lokasi:** `src/pwa/pwa.ts` baris 95–97
- **Tujuan:** Menu utama sedang tampil = belum ada hari berjualan yang berjalan, aman untuk memuat ulang. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `querySelector`
- **Dipanggil oleh:** `src/pwa/pwa.ts:registerServiceWorker`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `applyWaitingUpdate()`

- **Jenis:** function
- **Lokasi:** `src/pwa/pwa.ts` baris 101–112
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `worker` | `ServiceWorker` | — |
| `notify` | `Notify` | — |

- **Memanggil:** `addEventListener`, `notify`, `postMessage`, `reload`, `tr`
- **Dipanggil oleh:** `src/pwa/pwa.ts:registerServiceWorker`
- **Event:** addEventListener `controllerchange` (baris 105)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `requestPersistentStorage()`

- **Jenis:** function (async)
- **Lokasi:** `src/pwa/pwa.ts` baris 114–120
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `persist`, `persisted`
- **Dipanggil oleh:** `src/pwa/pwa.ts:initPwa`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `registerServiceWorker()`

- **Jenis:** function (async)
- **Lokasi:** `src/pwa/pwa.ts` baris 122–164
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `notify` | `Notify` | — |

- **Memanggil:** `addEventListener`, `announceUpdate`, `applyWaitingUpdate`, `catch`, `isAtMainMenu`, `isInstalled`, `notify`, `register`, `tr`, `update`, `warn`, `watchInstalling`
- **Dipanggil oleh:** `src/pwa/pwa.ts:initPwa`
- **Event:** addEventListener `statechange` (baris 136), addEventListener `updatefound` (baris 156), addEventListener `visibilitychange` (baris 161)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

