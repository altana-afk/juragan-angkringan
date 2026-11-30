# Function & Class Registry — Konfigurasi root (vite/vitest)

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `pwa/sw.js`

### `handleNavigation()`

- **Jenis:** function (async)
- **Lokasi:** `pwa/sw.js` baris 68–88
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `request` | _(disimpulkan)_ | — |

- **Memanggil:** `catch`, `fetch`, `match`, `open`, `race`, `redirect`, `setTimeout`, `then`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `handleAsset()`

- **Jenis:** function (async)
- **Lokasi:** `pwa/sw.js` baris 90–99
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `request` | _(disimpulkan)_ | — |

- **Memanggil:** `clone`, `fetch`, `match`, `open`, `put`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `scripts/pack-itch.mjs`

### `crc32()`

- **Jenis:** function
- **Lokasi:** `scripts/pack-itch.mjs` baris 18–22
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `buf` | _(disimpulkan)_ | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `walk()`

- **Jenis:** function
- **Lokasi:** `scripts/pack-itch.mjs` baris 24–29
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dir` | _(disimpulkan)_ | — |

- **Memanggil:** `flatMap`, `isDirectory`, `join`, `readdirSync`, `statSync`, `walk`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `vite.config.ts`

### `listPublicFiles()`

- **Jenis:** function
- **Lokasi:** `vite.config.ts` baris 11–27
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dir` | `string` | — |
| `root` | _(disimpulkan)_ | `dir` |

- **Memanggil:** `concat`, `has`, `isDirectory`, `join`, `listPublicFiles`, `push`, `readdirSync`, `relative`, `split`, `statSync`
- **Dipanggil oleh:** `vite.config.ts:pwaServiceWorker`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `pwaServiceWorker()`

- **Jenis:** function
- **Lokasi:** `vite.config.ts` baris 33–68
- **Tujuan:** Membuat dist/sw.js dari template pwa/sw.js: daftar semua file hasil build (supaya game bisa offline sejak kunjungan pertama) + versi cache yang berubah setiap isi build berubah. _(dari komentar kode)_
- **Mengembalikan:** `Plugin`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `createHash`, `digest`, `emitFile`, `endsWith`, `error`, `filter`, `includes`, `join`, `keys`, `listPublicFiles`, `readFileSync`, `replace`, `slice`, `sort`, `stringify`, `test`, `update`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

