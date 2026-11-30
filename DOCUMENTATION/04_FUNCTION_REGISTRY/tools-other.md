# Function & Class Registry — tools/assets & scripts

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `tools/assets/pack.ts`

### `trimImage()`

- **Jenis:** function
- **Lokasi:** `tools/assets/pack.ts` baris 55–71
- **Tujuan:** Potong area transparan di sekeliling frame. Frame kosong menyisakan 1×1. _(dari komentar kode)_
- **Mengembalikan:** `{ img: RgbaImage; x: number; y: number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `img` | `RgbaImage` | — |

- **Memanggil:** `crop`, `max`, `min`
- **Dipanggil oleh:** `tools/assets/pack.ts:main`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `crop()`

- **Jenis:** function
- **Lokasi:** `tools/assets/pack.ts` baris 73–77
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `RgbaImage`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `src` | `RgbaImage` | — |
| `x` | `number` | — |
| `y` | `number` | — |
| `w` | `number` | — |
| `h` | `number` | — |

- **Memanggil:** `set`, `subarray`
- **Dipanggil oleh:** `tools/assets/pack.ts:main`, `tools/assets/pack.ts:trimImage`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `pack()`

- **Jenis:** function
- **Lokasi:** `tools/assets/pack.ts` baris 80–99
- **Tujuan:** Shelf packing: urutkan dari yang tertinggi, isi baris demi baris. _(dari komentar kode)_
- **Mengembalikan:** `{ width: number; height: number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `pieces` | `Piece[]` | — |

- **Memanggil:** `localeCompare`, `max`, `sort`
- **Dipanggil oleh:** `tools/assets/pack.ts:main`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `main()`

- **Jenis:** function
- **Lokasi:** `tools/assets/pack.ts` baris 101–179
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `createHash`, `crop`, `decodePng`, `digest`, `encodePng`, `endsWith`, `entries`, `filter`, `flatMap`, `floor`, `forEach`, `fromEntries`, `get`, `has`, `isDirectory`, `join`, `keepWhole`, `keys`, `local`, `localeCompare`, `log`, `map`, `mkdirSync`, `pack`, `parse`, `push`, `readFileSync`, `readdirSync`, `relative`, `replace`, `replaceAll`, `set`, `slice`, `sort`, `stringify`, `subarray`, `toString`, `trimImage`, `update`, `values` … (+2)
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `writeGuide()`

- **Jenis:** function
- **Lokasi:** `tools/assets/pack.ts` baris 181–200
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rows` | `string[]` | — |

- **Memanggil:** `join`, `mkdirSync`, `writeFileSync`
- **Dipanggil oleh:** `tools/assets/pack.ts:main`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tools/assets/png.ts`

### `crc32()`

- **Jenis:** function
- **Lokasi:** `tools/assets/png.ts` baris 26–30
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `bytes` | `Uint8Array` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/assets/png.ts:chunk`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `paeth()`

- **Jenis:** function
- **Lokasi:** `tools/assets/png.ts` baris 32–38
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `number` | — |
| `b` | `number` | — |
| `c` | `number` | — |

- **Memanggil:** `abs`
- **Dipanggil oleh:** `tools/assets/png.ts:decodePng`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `decodePng()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/assets/png.ts` baris 40–100
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `RgbaImage`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `file` | `Uint8Array` | — |

- **Memanggil:** `concat`, `from`, `fromCharCode`, `getUint32`, `inflateSync`, `map`, `paeth`, `push`, `set`, `subarray`
- **Dipanggil oleh:** `tests/assets.test.ts:image`, `tools/assets/pack.ts:main`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `chunk()`

- **Jenis:** function
- **Lokasi:** `tools/assets/png.ts` baris 102–110
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Uint8Array`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `type` | `string` | — |
| `body` | `Uint8Array` | — |

- **Memanggil:** `charCodeAt`, `crc32`, `set`, `setUint32`, `subarray`
- **Dipanggil oleh:** `tools/assets/png.ts:encodePng`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `encodePng()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/assets/png.ts` baris 112–132
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Uint8Array`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `img` | `RgbaImage` | — |

- **Memanggil:** `chunk`, `deflateSync`, `reduce`, `set`, `setUint32`, `subarray`
- **Dipanggil oleh:** `tools/assets/pack.ts:main`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

