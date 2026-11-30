# Function & Class Registry — tools/map-editor — editor peta

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `tools/map-editor/generators.ts`

- **Class `ProviderError`** (baris 67–67) `extends Error`

### `listProviders()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/generators.ts` baris 28–54
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ProviderInfo[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `env` | `Env` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/server.ts:mapEditorApi`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `buildPrompt()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/generators.ts` baris 57–65
- **Tujuan:** Prompt bahasa Inggris membuat model gambar lebih patuh; deskripsi asli tetap disertakan. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `description` | `string` | — |

- **Memanggil:** `join`
- **Dipanggil oleh:** `tools/map-editor/generators.ts:generateImage`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fetchJson()`

- **Jenis:** function (async)
- **Lokasi:** `tools/map-editor/generators.ts` baris 69–98
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `url` | `string` | — |
| `init` | `RequestInit` | — |
| `timeoutMs` | _(disimpulkan)_ | `120_000` |

- **Memanggil:** `String`, `abort`, `arrayBuffer`, `clearTimeout`, `fetch`, `from`, `get`, `parse`, `setTimeout`, `slice`, `split`, `startsWith`, `text`, `toString`
- **Dipanggil oleh:** `tools/map-editor/generators.ts:generateImage`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `findImage()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/generators.ts` baris 101–130
- **Tujuan:** Cari gambar di balasan JSON yang bentuknya tidak pasti (untuk tool HTTP generik). _(dari komentar kode)_
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `body` | `unknown` | — |
| `depth` | _(disimpulkan)_ | `0` |

- **Memanggil:** `findImage`, `isArray`, `replace`, `startsWith`, `test`, `values`
- **Dipanggil oleh:** `tools/map-editor/generators.ts:generateImage`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `generateImage()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `tools/map-editor/generators.ts` baris 132–175
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<string>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `provider` | `ProviderId` | — |
| `description` | `string` | — |
| `env` | `Env` | — |
| `size` | `{ width: number; height: number }` | — |

- **Memanggil:** `buildPrompt`, `encodeURIComponent`, `fetchJson`, `findImage`, `stringify`
- **Dipanggil oleh:** `tools/map-editor/server.ts:mapEditorApi`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/server.ts`

- **Class `HttpError`** (baris 32–39) `extends Error`

### `HttpError.constructor()`

- **Jenis:** constructor
- **Lokasi:** `tools/map-editor/server.ts` baris 33–38
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `status` | `number` | — |
| `message` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `send()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/server.ts` baris 41–46
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `res` | `ServerResponse` | — |
| `status` | `number` | — |
| `body` | `unknown` | — |

- **Memanggil:** `end`, `setHeader`, `stringify`
- **Dipanggil oleh:** `tools/map-editor/server.ts:mapEditorApi`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `readBody()`

- **Jenis:** function (async)
- **Lokasi:** `tools/map-editor/server.ts` baris 48–61
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `req` | `IncomingMessage` | — |

- **Memanggil:** `concat`, `parse`, `push`, `toString`
- **Dipanggil oleh:** `tools/map-editor/server.ts:mapEditorApi`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `assertSameOrigin()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/server.ts` baris 64–70
- **Tujuan:** Tolak permintaan dari situs lain: hanya halaman editor di server ini yang boleh menulis file. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `req` | `IncomingMessage` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/server.ts:mapEditorApi`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `stamp()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/server.ts` baris 72–72
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `replace`, `slice`, `toISOString`
- **Dipanggil oleh:** `tools/map-editor/server.ts:mapEditorApi`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `mapEditorApi()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/server.ts` baris 74–310
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Plugin`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `options` | `{ env?: Env }` | `{}` |

- **Memanggil:** `Number`, `String`, `all`, `assertSameOrigin`, `backup`, `copyFile`, `cwd`, `deleteCustom`, `endsWith`, `existsSync`, `filter`, `find`, `findIndex`, `formatMapJson`, `from`, `generateImage`, `get`, `has`, `info`, `invalidateModule`, `isBillboardType`, `isCustomObjectTypeId`, `join`, `listCustom`, `listMaps`, `listObjectTypeIds`, `listProviders`, `loadCustoms`, `loadTypes`, `map`, `markWrite`, `mkdir`, `next`, `normalizePath`, `now`, `parse`, `parseCustomObjects`, `parseLocations`, `parseMapData`, `push` … (+29)
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/actions.ts`

### `snapTo()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 21–21
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `number` | — |
| `step` | `number` | — |

- **Memanggil:** `round`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:anchorClick`, `tools/map-editor/src/actions.ts:placementFor`, `tools/map-editor/src/actions.ts:reshapeBillboard`, `tools/map-editor/src/input.ts:attachInput`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `fitsInMap()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 23–27
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `type` | `ObjectTypeId` | — |
| `x` | `number` | — |
| `y` | `number` | — |

- **Memanggil:** `objectType`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:duplicateSelection`, `tools/map-editor/src/actions.ts:placeBillboard`, `tools/map-editor/src/actions.ts:placeObject`, `tools/map-editor/src/input.ts:attachInput`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `placementFor()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 30–33
- **Tujuan:** Posisi alas objek supaya titik tengah alasnya berada di bawah kursor. _(dari komentar kode)_
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `type` | `ObjectTypeId` | — |
| `tile` | `Point` | — |

- **Memanggil:** `objectType`, `snapTo`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:placeBillboard`, `tools/map-editor/src/actions.ts:placeObject`, `tools/map-editor/src/input.ts:attachInput`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `placeObject()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 35–47
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `EObject | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `tile` | `Point` | — |

- **Memanggil:** `checkpoint`, `fitsInMap`, `includes`, `nextUid`, `placementFor`, `push`, `some`, `touched`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `currentBillboardType()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 50–54
- **Tujuan:** Jenis objek billboard dari pengaturan alat Billboard (ukuran tak tersedia → ukuran pertama jenis itu). _(dari komentar kode)_
- **Mengembalikan:** `ObjectTypeId`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |

- **Memanggil:** `axisForFacing`, `billboardTypeId`, `includes`, `sizesFor`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:placeBillboard`, `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`, `tools/map-editor/src/input.ts:attachInput`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `currentBillboardVariant()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 57–60
- **Tujuan:** Varian alat Billboard yang berlaku untuk jenis itu (iklan dinding: tembok / tempel). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `type` | `ObjectTypeId` | — |

- **Memanggil:** `includes`, `objectType`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:placeBillboard`, `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`, `tools/map-editor/src/input.ts:attachInput`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `placeBillboard()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 63–84
- **Tujuan:** Pasang billboard baru (id unik + konfigurasi iklan dari panel). _(dari komentar kode)_
- **Mengembalikan:** `EObject | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `tile` | `Point` | — |

- **Memanggil:** `adSlot`, `billboardInfo`, `checkpoint`, `currentBillboardType`, `currentBillboardVariant`, `defaultSlotFor`, `fitsInMap`, `nextBillboardId`, `nextUid`, `objectType`, `placementFor`, `push`, `touched`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `reshapeBillboard()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 90–117
- **Tujuan:** Ganti jenis / ukuran / arah billboard yang sudah terpasang. Titik tengah alas dipertahankan; slot diganti ke slot bawaan bila rasionya tidak cocok lagi. Mengembalikan pesan status. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `o` | `EObject` | — |
| `change` | `{ kind?: BillboardKind; size?: BillboardSize; facing?: BillboardFacing }` | — |

- **Memanggil:** `adSlot`, `axisForFacing`, `billboardInfo`, `billboardTypeId`, `checkpoint`, `defaultSlotFor`, `includes`, `max`, `min`, `objectType`, `sizesFor`, `snapTo`, `touched`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardDetails`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `deleteSelection()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 120–144
- **Tujuan:** Hapus pilihan. Titik kamera & pintu masuk tidak bisa dihapus (hanya dipindah). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |

- **Memanggil:** `checkpoint`, `filter`, `flatMap`, `has`, `splice`, `touched`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/input.ts:attachInput`, `tools/map-editor/src/panels.ts:anchorPanel`, `tools/map-editor/src/panels.ts:seatCard`, `tools/map-editor/src/panels.ts:selectionPanel`, `tools/map-editor/src/panels.ts:spawnCard`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `duplicateSelection()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 147–172
- **Tujuan:** Gandakan objek terpilih, sedikit bergeser. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |

- **Memanggil:** `checkpoint`, `filter`, `find`, `fitsInMap`, `flatMap`, `isBillboardType`, `map`, `nextBillboardId`, `nextUid`, `push`, `round`, `structuredClone`, `touched`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/input.ts:attachInput`, `tools/map-editor/src/panels.ts:selectionPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `moveSelection()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 175–190
- **Tujuan:** Pindahkan pilihan sejauh (dx, dy) dari posisi awal `start`. Objek tidak boleh keluar peta. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `start` | `Map<Sel, Point>` | — |
| `dx` | `number` | — |
| `dy` | `number` | — |

- **Memanggil:** `max`, `min`, `objectType`, `round`, `selPoint`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:nudgeSelection`, `tools/map-editor/src/input.ts:attachInput`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `startPositions()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 192–199
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Map<Sel, Point>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |

- **Memanggil:** `selPoint`, `set`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:nudgeSelection`, `tools/map-editor/src/input.ts:attachInput`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `nudgeSelection()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 201–206
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `dx` | `number` | — |
| `dy` | `number` | — |

- **Memanggil:** `checkpoint`, `moveSelection`, `startPositions`, `touched`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `anchorClick()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 209–298
- **Tujuan:** Klik alat Titik: pasang/tambah titik sesuai mode. Mengembalikan pesan status. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `raw` | `Point` | — |

- **Memanggil:** `abs`, `checkpoint`, `map`, `min`, `push`, `snapTo`, `touched`, `uniqueId`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `finishDraft()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/actions.ts` baris 300–312
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |

- **Memanggil:** `emit`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput`, `tools/map-editor/src/panels.ts:anchorPanel`
- **Event:** emit `selection` (baris 303)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/api.ts`

- **Class `ApiError`** (baris 6–13) `extends Error`

### `ApiError.constructor()`

- **Jenis:** constructor
- **Lokasi:** `tools/map-editor/src/api.ts` baris 7–12
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `status` | `number` | — |
| `message` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `call()`

- **Jenis:** function (async)
- **Lokasi:** `tools/map-editor/src/api.ts` baris 15–28
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<T>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `path` | `string` | — |
| `init?` | `RequestInit` | — |

- **Memanggil:** `catch`, `fetch`, `json`
- **Dipanggil oleh:** `tools/map-editor/src/api.ts:deleteCustom`, `tools/map-editor/src/api.ts:fetchCustom`, `tools/map-editor/src/api.ts:fetchLocations`, `tools/map-editor/src/api.ts:fetchMaps`, `tools/map-editor/src/api.ts:fetchProviders`, `tools/map-editor/src/api.ts:generateRemote`, `tools/map-editor/src/api.ts:saveCustom`, `tools/map-editor/src/api.ts:saveMap`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `fetchMaps()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/api.ts` baris 30–30
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<{ maps: unknown[] }>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `call`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:refreshDisk`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fetchLocations()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/api.ts` baris 31–31
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<{ locations: LocationEntry[] }>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `call`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:refreshDisk`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `saveMap()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/api.ts` baris 35–36
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<{ ok: true; file: string; location: string }>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `unknown` | — |
| `overwrite` | `boolean` | — |
| `location` | `LocationAction` | — |

- **Memanggil:** `call`, `stringify`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fetchCustom()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/api.ts` baris 47–47
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<{ objects: unknown[]; images: Record<string, string> }>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `call`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:loadCustomObjects`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `saveCustom()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/api.ts` baris 48–49
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<{ ok: true; id: string }>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `def` | `unknown` | — |
| `png` | `string` | — |

- **Memanggil:** `call`, `stringify`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:persistCustom`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `deleteCustom()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/api.ts` baris 50–50
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<{ ok: true }>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `call`, `stringify`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:removeCustom`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fetchProviders()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/api.ts` baris 51–51
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<{ providers: ProviderInfo[] }>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `call`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `generateRemote()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/api.ts` baris 52–53
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<{ image: string }>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `provider` | `string` | — |
| `prompt` | `string` | — |
| `width` | `number` | — |
| `height` | `number` | — |

- **Memanggil:** `call`, `stringify`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/art.ts`

### `loadImage()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/art.ts` baris 22–29
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<HTMLImageElement>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `url` | `string` | — |

- **Memanggil:** `reject`, `resolve`
- **Dipanggil oleh:** `tools/map-editor/src/art.ts:loadAtlasSprites`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `loadAtlasSprites()`

- **Jenis:** function (async)
- **Lokasi:** `tools/map-editor/src/art.ts` baris 35–86
- **Tujuan:** Sprite pixel art baru (atlas density 2) diperkecil ½ ke skala editor (1 ubin = 32x16), menggantikan gambar prosedural lama dengan kunci yang sama — sama seperti di game. _(dari komentar kode)_
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `onProgress` | `(label: string) => void` | — |

- **Memanggil:** `ceil`, `copyRect`, `createElement`, `drawImage`, `endsWith`, `entries`, `find`, `getContext`, `getImageData`, `loadImage`, `map`, `onProgress`, `parseInt`, `replace`, `set`, `startsWith`, `toCanvas`, `validateAtlas`, `values`
- **Dipanggil oleh:** `tools/map-editor/src/art.ts:loadSprites`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `copyRect()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/art.ts` baris 102–106
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Uint8ClampedArray`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `data` | `Uint8ClampedArray` | — |
| `stride` | `number` | — |
| `x` | `number` | — |
| `y` | `number` | — |
| `w` | `number` | — |
| `h` | `number` | — |

- **Memanggil:** `set`, `subarray`
- **Dipanggil oleh:** `tools/map-editor/src/art.ts:loadAtlasSprites`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `billboardSurface()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/art.ts` baris 112–130
- **Tujuan:** Isi area iklan billboard untuk pratinjau editor (placeholder yang sama dengan game, digeser sama persis). Koordinat di skala editor (1 ubin = 32×16), relatif posisi alas objek. null jika bukan billboard / atlas belum ada. _(dari komentar kode)_
- **Mengembalikan:** `{ canvas: HTMLCanvasElement; dx: number; dy: number; w: number; h: number } | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `EObject` | — |

- **Memanggil:** `billboardInfo`, `createElement`, `get`, `getContext`, `isBillboardType`, `objectTextureKey`, `placeholderFor`, `putImageData`, `set`, `shearRgba`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardPreview`, `tools/map-editor/src/viewport.ts:Viewport.drawObject`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `toCanvas()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/art.ts` baris 132–140
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLCanvasElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `pc` | `PixelCanvas` | — |

- **Memanggil:** `createElement`, `getContext`, `putImageData`
- **Dipanggil oleh:** `tools/map-editor/src/art.ts:bakeGroundImage`, `tools/map-editor/src/art.ts:loadAtlasSprites`, `tools/map-editor/src/art.ts:loadSprites`, `tools/map-editor/src/art.ts:registerCustomSprite`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `loadSprites()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `tools/map-editor/src/art.ts` baris 143–163
- **Tujuan:** Bangun semua sprite objek. Dipanggil sekali saat editor dibuka (±0,2 detik). _(dari komentar kode)_
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `onProgress` | `(label: string) => void` | — |

- **Memanggil:** `build`, `loadAtlasSprites`, `onProgress`, `set`, `setTimeout`, `startsWith`, `toCanvas`, `warn`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `spriteFor()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/art.ts` baris 166–169
- **Tujuan:** Sprite yang dipakai game untuk objek ini (penjual memakai frame 0). _(dari komentar kode)_
- **Mengembalikan:** `Sprite | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `type` | `ObjectTypeId` | — |
| `variant` | `string` | — |

- **Memanggil:** `get`, `objectTextureKey`
- **Dipanggil oleh:** `tools/map-editor/src/art.ts:objectThumb`, `tools/map-editor/src/art.ts:spritesForObject`, `tools/map-editor/src/billboardPanel.ts:billboardPreview`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `spritesForObject()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/art.ts` baris 175–179
- **Tujuan:** Sprite objek di peta, termasuk arah otomatis bangku premium (sandaran di belakang pelanggan yang menghadap gerobak) dan bagian depan kursi — sama persis dengan WorldBuilder di game. _(dari komentar kode)_
- **Mengembalikan:** `{ main: Sprite | null; front: Sprite | null }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `EObject` | — |
| `objects` | `readonly EObject[]` | — |

- **Memanggil:** `cartCenter`, `get`, `seatingKeys`, `spriteFor`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.drawObject`, `tools/map-editor/src/viewport.ts:Viewport.hitObject`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fireSprite()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/art.ts` baris 182–184
- **Tujuan:** Api anglo (frame 0) digambar di atas anglo, sama seperti di game. _(dari komentar kode)_
- **Mengembalikan:** `Sprite | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `get`, `objectTextureKey`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.drawObject`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `asMapData()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/art.ts` baris 193–204
- **Tujuan:** MapData minimal untuk generator lantai (objek tidak dipakai). _(dari komentar kode)_
- **Mengembalikan:** `MapData`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/art.ts:bakeGroundImage`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `bakeGroundImage()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/art.ts` baris 206–209
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GroundImage`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |

- **Memanggil:** `asMapData`, `bakeGround`, `toCanvas`
- **Dipanggil oleh:** `tools/map-editor/src/art.ts:terrainSwatch`, `tools/map-editor/src/viewport.ts:Viewport.draw`, `tools/map-editor/src/viewport.ts:Viewport.rebakeGround`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `terrainSwatch()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/art.ts` baris 214–231
- **Tujuan:** Contoh satu ubin terrain (untuk palet & pratinjau cepat saat mengecat). _(dari komentar kode)_
- **Mengembalikan:** `HTMLCanvasElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `t` | `TerrainId` | — |

- **Memanggil:** `bakeGroundImage`, `get`, `set`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:terrainPanel`, `tools/map-editor/src/viewport.ts:Viewport.drawPendingTile`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `objectThumb()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/art.ts` baris 234–247
- **Tujuan:** Gambar kecil objek untuk palet. _(dari komentar kode)_
- **Mengembalikan:** `HTMLCanvasElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `type` | `ObjectTypeId` | — |
| `variant` | `string` | — |
| `size` | `number` | — |

- **Memanggil:** `createElement`, `drawImage`, `floor`, `getContext`, `min`, `objectType`, `round`, `spriteFor`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`, `tools/map-editor/src/panels.ts:objectPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `registerCustomSprite()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/art.ts` baris 250–257
- **Tujuan:** Daftarkan / ganti sprite objek kustom (frame pertama dipakai di kanvas peta). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `def` | `{ id: string; anchorX: number; anchorY: number; frameWidth: number; frameHeight: number }` | — |
| `frame0` | `Uint8ClampedArray` | — |

- **Memanggil:** `objectTextureKey`, `set`, `toCanvas`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:install`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `removeCustomSprite()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/art.ts` baris 259–261
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `delete`, `objectTextureKey`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:removeCustom`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/billboardPanel.ts`

### `seg()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/billboardPanel.ts` baris 50–55
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `label` | `string` | — |
| `items` | `readonly T[]` | — |
| `value` | `T` | — |
| `labelOf` | `(v: T) => string` | — |
| `onPick` | `(v: T) => void` | — |

- **Memanggil:** `String`, `h`, `labelOf`, `map`, `onPick`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `slotOptions()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/billboardPanel.ts` baris 57–61
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ value: string; label: string }[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `aspect` | `string` | — |
| `current` | `string` | — |

- **Memanggil:** `filter`, `map`, `push`, `some`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `billboardPreview()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/billboardPanel.ts` baris 64–78
- **Tujuan:** Gambar billboard seperti di game (bingkai + isi area iklan), diperbesar 2× untuk pratinjau. _(dari komentar kode)_
- **Mengembalikan:** `HTMLCanvasElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `EObject` | — |
| `size` | _(disimpulkan)_ | `2` |

- **Memanggil:** `billboardSurface`, `drawImage`, `getContext`, `h`, `objectType`, `scale`, `spriteFor`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `billboardToolPanel()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/billboardPanel.ts` baris 82–135
- **Tujuan:** ======================================================================= alat Billboard _(dari komentar kode)_
- **Mengembalikan:** `Out`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |

- **Memanggil:** `String`, `adSlot`, `axisForFacing`, `billboardInfo`, `billboardPreview`, `billboardTypeId`, `changed`, `currentBillboardType`, `currentBillboardVariant`, `emit`, `field`, `h`, `includes`, `map`, `objectThumb`, `objectType`, `seg`, `select`, `sizesFor`, `slotOptions`, `slotsFor`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:renderEditPane`
- **Event:** emit `tool` (baris 88)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `issuesFor()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/billboardPanel.ts` baris 140–149
- **Tujuan:** Masalah penempatan untuk satu billboard (kosong jika peta belum valid; tab Cek melaporkan error peta). _(dari komentar kode)_
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `id` | `string | undefined` | — |

- **Memanggil:** `billboardPlacementIssues`, `filter`, `map`, `parseMapData`, `toRaw`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardDetails`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `billboardDetails()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/billboardPanel.ts` baris 151–215
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Out`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `o` | `EObject` | — |
| `hooks` | `Hooks` | — |
| `common` | `{ coords: HTMLElement }` | — |

- **Memanggil:** `billboardInfo`, `billboardPreview`, `checkpoint`, `deleteSelection`, `duplicateSelection`, `edit`, `field`, `fmt`, `fn`, `h`, `issuesFor`, `map`, `numberInput`, `objectType`, `reshape`, `reshapeBillboard`, `round`, `seg`, `select`, `sizesFor`, `slotOptions`, `some`, `status`, `test`, `textInput`, `touched`, `trim`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:selectionPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/customStore.ts`

### `onCustomChange()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/customStore.ts` baris 19–19
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `fn` | `() => void` | — |

- **Memanggil:** `add`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `emit()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/customStore.ts` baris 20–20
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `fn`, `forEach`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:loadCustomObjects`, `tools/map-editor/src/customStore.ts:persistCustom`, `tools/map-editor/src/customStore.ts:removeCustom`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `customEntries()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/customStore.ts` baris 22–22
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `CustomEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `values`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `customEntry()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/customStore.ts` baris 23–23
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `CustomEntry | undefined`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:docFromEntry`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `install()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/customStore.ts` baris 25–29
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `def` | `CustomObjectDef` | — |
| `frames` | `Raster[]` | — |

- **Memanggil:** `registerCustomObjectType`, `registerCustomSprite`, `set`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:loadCustomObjects`, `tools/map-editor/src/customStore.ts:persistCustom`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `loadCustomObjects()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `tools/map-editor/src/customStore.ts` baris 32–41
- **Tujuan:** Muat dari server. Gagal (server mati) → pakai apa yang sudah terdaftar dari bundel tanpa gambar. _(dari komentar kode)_
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `decodeFrames`, `emit`, `fetchCustom`, `install`, `parseCustomObjects`, `placeholder`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `placeholder()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/customStore.ts` baris 43–47
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Raster`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `def` | `CustomObjectDef` | — |

- **Memanggil:** `makeRaster`, `set`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:loadCustomObjects`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `decodeImage()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `tools/map-editor/src/customStore.ts` baris 49–60
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<Raster>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `url` | `string` | — |

- **Memanggil:** `createElement`, `decode`, `drawImage`, `getContext`, `getImageData`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:decodeFrames`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `decodeFrames()`

- **Jenis:** function (async)
- **Lokasi:** `tools/map-editor/src/customStore.ts` baris 62–74
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<Raster[]>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `url` | `string` | — |
| `def` | `CustomObjectDef` | — |

- **Memanggil:** `decodeImage`, `makeRaster`, `push`, `set`, `subarray`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:loadCustomObjects`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `rasterToDataUrl()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/customStore.ts` baris 76–84
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |

- **Memanggil:** `createElement`, `getContext`, `putImageData`, `toDataURL`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:persistCustom`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `persistCustom()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `tools/map-editor/src/customStore.ts` baris 87–92
- **Tujuan:** Simpan ke project lalu daftarkan langsung di editor. _(dari komentar kode)_
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `def` | `CustomObjectDef` | — |
| `frames` | `Raster[]` | — |

- **Memanggil:** `emit`, `install`, `joinFrames`, `parseCustomObjects`, `rasterToDataUrl`, `saveCustom`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `removeCustom()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `tools/map-editor/src/customStore.ts` baris 94–100
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `delete`, `deleteCustom`, `emit`, `removeCustomSprite`, `unregisterCustomObjectType`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/dom.ts`

### `h()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/dom.ts` baris 5–21
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElementTagNameMap[K]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tag` | `K` | — |
| `attrs` | `Attrs` | `{}` |
| `children` | `(Child | Child[])[]` | — |

- **Memanggil:** `Boolean`, `String`, `addEventListener`, `append`, `createElement`, `createTextNode`, `entries`, `flat`, `replace`, `setAttribute`, `toLowerCase`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/billboardPanel.ts:billboardPreview`, `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`, `tools/map-editor/src/billboardPanel.ts:seg`, `tools/map-editor/src/dom.ts:field`, `tools/map-editor/src/dom.ts:numberInput`, `tools/map-editor/src/dom.ts:select`, `tools/map-editor/src/dom.ts:textInput`, `tools/map-editor/src/main.ts:boot`, `tools/map-editor/src/panels.ts:anchorPanel`, `tools/map-editor/src/panels.ts:objectPanel`, `tools/map-editor/src/panels.ts:renderCheckPane`, `tools/map-editor/src/panels.ts:renderLocationPane`, `tools/map-editor/src/panels.ts:renderMapPane`, `tools/map-editor/src/panels.ts:seatCard`, `tools/map-editor/src/panels.ts:selectionPanel`, `tools/map-editor/src/panels.ts:spawnCard`, `tools/map-editor/src/panels.ts:terrainPanel`, `tools/map-editor/src/panels.ts:zoneSection`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `uid()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/dom.ts` baris 24–24
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `prefix` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/dom.ts:field`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `field()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/dom.ts` baris 27–30
- **Tujuan:** Label + input dalam satu .field (label selalu terlihat). _(dari komentar kode)_
- **Mengembalikan:** `HTMLDivElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `label` | `string` | — |
| `input` | `HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement` | — |
| `help?` | `string` | — |

- **Memanggil:** `h`, `uid`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`, `tools/map-editor/src/panels.ts:objectPanel`, `tools/map-editor/src/panels.ts:renderLocationPane`, `tools/map-editor/src/panels.ts:renderMapPane`, `tools/map-editor/src/panels.ts:seatCard`, `tools/map-editor/src/panels.ts:selectionPanel`, `tools/map-editor/src/panels.ts:spawnCard`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `select()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/dom.ts` baris 32–40
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLSelectElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `options` | `{ value: string; label: string }[]` | — |
| `value` | `string` | — |
| `onChange` | `(v: string) => void` | — |

- **Memanggil:** `h`, `map`, `onChange`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`, `tools/map-editor/src/panels.ts:anchorPanel`, `tools/map-editor/src/panels.ts:objectPanel`, `tools/map-editor/src/panels.ts:renderMapPane`, `tools/map-editor/src/panels.ts:seatCard`, `tools/map-editor/src/panels.ts:selectionPanel`, `tools/map-editor/src/panels.ts:spawnCard`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `numberInput()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/dom.ts` baris 42–52
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLInputElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `number` | — |
| `onChange` | `(v: number) => void` | — |
| `attrs` | `Attrs` | `{}` |

- **Memanggil:** `Number`, `String`, `h`, `isFinite`, `onChange`, `replace`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/panels.ts:renderLocationPane`, `tools/map-editor/src/panels.ts:selectionPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `textInput()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/dom.ts` baris 54–56
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLInputElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `string` | — |
| `onChange` | `(v: string) => void` | — |
| `attrs` | `Attrs` | `{}` |

- **Memanggil:** `h`, `onChange`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/panels.ts:clockInput`, `tools/map-editor/src/panels.ts:renderLocationPane`, `tools/map-editor/src/panels.ts:renderMapPane`, `tools/map-editor/src/panels.ts:seatCard`, `tools/map-editor/src/panels.ts:selectionPanel`, `tools/map-editor/src/panels.ts:spawnCard`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `fmt()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/dom.ts` baris 58–58
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `n` | `number` | — |

- **Memanggil:** `String`, `replace`, `round`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/panels.ts:anchorPanel`, `tools/map-editor/src/panels.ts:objectPanel`, `tools/map-editor/src/panels.ts:renderMapPane`, `tools/map-editor/src/panels.ts:seatCard`, `tools/map-editor/src/panels.ts:selectionPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `tools/map-editor/src/format.ts`

### `isPrimitive()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/format.ts` baris 10–10
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `v is null | boolean | number | string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `Json` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/format.ts:write`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `inlineObject()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/format.ts` baris 12–15
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `obj` | `Record<string, Json>` | — |

- **Memanggil:** `entries`, `join`, `map`, `stringify`
- **Dipanggil oleh:** `tools/map-editor/src/format.ts:write`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `write()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/format.ts` baris 17–28
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `Json` | — |
| `indent` | `string` | — |
| `parentKey` | `string | null` | — |

- **Memanggil:** `entries`, `every`, `inlineObject`, `isArray`, `isPrimitive`, `join`, `map`, `stringify`, `write`
- **Dipanggil oleh:** `tools/map-editor/src/format.ts:formatMapJson`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `formatMapJson()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/format.ts` baris 30–32
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** `write`
- **Dipanggil oleh:** `tools/map-editor/server.ts:mapEditorApi`, `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/input.ts`

### `attachInput()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/input.ts` baris 43–389
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `canvas` | `HTMLCanvasElement` | — |
| `state` | `EditorState` | — |
| `view` | `Viewport` | — |
| `hooks` | `InputHooks` | — |

- **Memanggil:** `abs`, `addEventListener`, `anchorClick`, `brushTilesAt`, `checkpoint`, `coords`, `currentBillboardType`, `currentBillboardVariant`, `deleteSelection`, `dropCheckpoint`, `duplicateSelection`, `emit`, `filter`, `find`, `finishDraft`, `fit`, `fitsInMap`, `floodFill`, `floor`, `focus`, `get`, `getBoundingClientRect`, `has`, `hitObject`, `hitPoint`, `inRect`, `isSelected`, `local`, `map`, `max`, `min`, `moveSelection`, `nudgeSelection`, `objectType`, `paint`, `pickTile`, `pickedTerrain`, `placeBillboard`, `placeObject`, `placementFor` … (+22)
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Event:** addEventListener `pointerdown` (baris 114), addEventListener `pointermove` (baris 207), emit `selection` (baris 244), emit `selection` (baris 282), addEventListener `pointerup` (baris 290), addEventListener `pointercancel` (baris 291), addEventListener `pointerleave` (baris 292), addEventListener `contextmenu` (baris 300), addEventListener `dblclick` (baris 301), addEventListener `wheel` (baris 305), addEventListener `keydown` (baris 326), addEventListener `keyup` (baris 386)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `toSel()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/input.ts` baris 391–391
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Sel | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `uid` | `number | undefined` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tools/map-editor/src/locationDraft.ts`

### `n()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/locationDraft.ts` baris 35–35
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |
| `fallback` | `number` | — |

- **Memanggil:** `isFinite`
- **Dipanggil oleh:** `tools/map-editor/src/locationDraft.ts:draftFor`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `draftFor()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/locationDraft.ts` baris 37–57
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `LocationDraft`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mapName` | `string` | — |
| `entry` | `LocationEntry | null` | — |

- **Memanggil:** `filter`, `isArray`, `map`, `n`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `locationProblems()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/locationDraft.ts` baris 60–73
- **Tujuan:** Masalah isian lokasi (kosong = siap disimpan). _(dari komentar kode)_
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `d` | `LocationDraft` | — |

- **Memanggil:** `forEach`, `isInteger`, `push`, `some`, `trim`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `buildEntry()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/locationDraft.ts` baris 76–101
- **Tujuan:** Bentuk entri locations.json. Kunci lama dipertahankan urutannya agar diff git kecil. _(dari komentar kode)_
- **Mengembalikan:** `LocationEntry`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `d` | `LocationDraft` | — |
| `mapId` | `string` | — |

- **Memanggil:** `entries`, `filter`, `isFinite`, `map`, `structuredClone`, `trim`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/locationsFile.ts`

### `locationSpans()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/locationsFile.ts` baris 19–46
- **Tujuan:** Cari rentang teks setiap elemen array "locations" (kurung kurawal pembuka s.d. penutup). _(dari komentar kode)_
- **Mengembalikan:** `{ spans: Span[]; arrayEnd: number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |

- **Memanggil:** `indexOf`, `push`
- **Dipanggil oleh:** `tools/map-editor/src/locationsFile.ts:removeLocationText`, `tools/map-editor/src/locationsFile.ts:upsertLocationText`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `indentBlock()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/locationsFile.ts` baris 48–48
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `json` | `string` | — |
| `indent` | `string` | — |

- **Memanggil:** `join`, `split`
- **Dipanggil oleh:** `tools/map-editor/src/locationsFile.ts:upsertLocationText`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `upsertLocationText()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/locationsFile.ts` baris 51–69
- **Tujuan:** Tambah atau ganti entri lokasi (berdasarkan id). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |
| `entry` | `LocationEntry` | — |

- **Memanggil:** `find`, `findIndex`, `indentBlock`, `locationSpans`, `parse`, `slice`, `stringify`
- **Dipanggil oleh:** `tools/map-editor/server.ts:mapEditorApi`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `removeLocationText()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/locationsFile.ts` baris 72–96
- **Tujuan:** Hapus entri lokasi (berdasarkan id). Teks tidak berubah jika id tidak ada. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |
| `id` | `string` | — |

- **Memanggil:** `findIndex`, `locationSpans`, `parse`, `slice`, `some`
- **Dipanggil oleh:** `tools/map-editor/server.ts:mapEditorApi`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `parseClock()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/locationsFile.ts` baris 99–106
- **Tujuan:** "17:30" → 1050 menit. Jam lewat tengah malam ditulis 25:00, 26:00, … _(dari komentar kode)_
- **Mengembalikan:** `number | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |

- **Memanggil:** `Number`, `exec`, `trim`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:clockInput`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `formatClock()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/locationsFile.ts` baris 108–112
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `minutes` | `number` | — |

- **Memanggil:** `String`, `floor`, `padStart`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:clockInput`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/main.ts`

### `$()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/main.ts` baris 22–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `T`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `getElementById`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `storage.get()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/main.ts` baris 49–55
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |

- **Memanggil:** `getItem`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `storage.set()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/main.ts` baris 56–62
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |
| `value` | `string` | — |

- **Memanggil:** `setItem`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `storage.remove()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/main.ts` baris 63–69
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |

- **Memanggil:** `removeItem`
- **Dipanggil oleh:** `server/ads/dashboard/src/chart.ts:lineChart (≈)`, `server/ads/dashboard/src/main.ts:toast (≈)`, `server/ads/dashboard/src/ui.ts:confirmDialog (≈)`, `server/ads/dashboard/src/ui.ts:download (≈)`, `src/ads/billboard/BillboardRenderer.ts:release (≈)`, `src/graphics/TextureFactory.ts:putCanvas (≈)`, `src/graphics/TextureFactory.ts:registerAtlasSprite (≈)`, `src/scenes/AngkringanScene.ts:AngkringanScene.cleanup (≈)`, `src/ui/ActionBar.ts:ActionBar.destroy (≈)`, `src/ui/BusinessSheet.ts:BusinessSheet.close (≈)`, `src/ui/BusinessSheet.ts:BusinessSheet.destroy (≈)`, `src/ui/CameraControls.ts:CameraControls.destroy (≈)`, `src/ui/ChallengePanel.ts:openChallenge (≈)`, `src/ui/DayCard.ts:showDayCard (≈)`, `src/ui/DialoguePanel.ts:openDialogue (≈)`, `src/ui/FavoriteQuiz.ts:openFavoriteQuiz (≈)`, `src/ui/HUD.ts:HUD.destroy (≈)`, `src/ui/HUD.ts:HUD.showMoneyDelta (≈)`, `src/ui/HistoryPanel.ts:renderHistory (≈)`, `src/ui/MainMenuUI.ts:MainMenuUI.destroy (≈)`, `src/ui/MainMenuUI.ts:MainMenuUI.hide (≈)`, `src/ui/MainMenuUI.ts:MainMenuUI.renderInstallButton (≈)`, `src/ui/MainMenuUI.ts:MainMenuUI.showChangelog (≈)`, `src/ui/PauseMenu.ts:PauseMenu.destroy (≈)`, `src/ui/ProductSearch.ts:ProductSearch.apply (≈)` … (+10)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `boot()`

- **Jenis:** function (async)
- **Lokasi:** `tools/map-editor/src/main.ts` baris 72–566
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `$`, `Number`, `String`, `addEventListener`, `anchorHelp`, `append`, `attachInput`, `blankMap`, `buildEntry`, `canRedo`, `canUndo`, `catch`, `centerOn`, `checkpoint`, `clampInt`, `clearTimeout`, `click`, `close`, `closest`, `collectBillboardIds`, `collectLayoutUpgrades`, `confirm`, `confirmDiscard`, `contains`, `createObjectURL`, `draftFor`, `emit`, `entries`, `fail`, `fillPicker`, `filter`, `find`, `fit`, `focus`, `forEach`, `formatMapJson`, `fromRaw`, `get`, `h`, `layoutUpgrades` … (+64)
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** addEventListener `click` (baris 116), addEventListener `keydown` (baris 117), emit `tool` (baris 144), emit `tool` (baris 150), addEventListener `change` (baris 205), addEventListener `click` (baris 225), addEventListener `click` (baris 226), addEventListener `click` (baris 227), addEventListener `click` (baris 228), addEventListener `click` (baris 229), addEventListener `click` (baris 230), addEventListener `click` (baris 231), addEventListener `click` (baris 232), addEventListener `click` (baris 241), addEventListener `click` (baris 244), addEventListener `change` (baris 253), emit `tool` (baris 255), emit `tool` (baris 306), addEventListener `input` (baris 410), addEventListener `input` (baris 413), addEventListener `change` (baris 419), addEventListener `submit` (baris 433), addEventListener `submit` (baris 472), addEventListener `click` (baris 484), emit `tool` (baris 498), addEventListener `beforeunload` (baris 528)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `refreshDisk()`

- **Jenis:** function (async)
- **Lokasi:** `tools/map-editor/src/main.ts` baris 568–582
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `all`, `fetchLocations`, `fetchMaps`, `filter`, `map`, `toDisk`, `values`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `toDisk()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/main.ts` baris 584–587
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `DiskMap | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:refreshDisk`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `clampInt()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/main.ts` baris 589–592
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `string` | — |
| `min` | `number` | — |
| `max` | `number` | — |
| `fallback` | `number` | — |

- **Memanggil:** `Number`, `isFinite`, `max`, `min`, `round`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `location_search()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/main.ts` baris 594–594
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tools/map-editor/src/model.ts`

### `looseAd()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/model.ts` baris 35–44
- **Tujuan:** Baca blok `ad` dengan toleran (data rusak tetap bisa dibuka & diperbaiki; tab Cek melaporkan masalahnya). _(dari komentar kode)_
- **Mengembalikan:** `EAd`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |
| `type` | `ObjectTypeId` | — |

- **Memanggil:** `billboardInfo`, `defaultSlotFor`, `includes`, `isRecord`
- **Dipanggil oleh:** `tools/map-editor/src/model.ts:fromRaw`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `nextBillboardId()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/model.ts` baris 47–52
- **Tujuan:** Id billboard berikutnya untuk peta ini (bb-&lt;peta>-1, bb-&lt;peta>-2, …). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |

- **Memanggil:** `flatMap`, `uniqueId`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:duplicateSelection`, `tools/map-editor/src/actions.ts:placeBillboard`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `nextUid()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/model.ts` baris 115–115
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:duplicateSelection`, `tools/map-editor/src/actions.ts:placeBillboard`, `tools/map-editor/src/actions.ts:placeObject`, `tools/map-editor/src/model.ts:fromRaw`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `isRecord()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/model.ts` baris 119–119
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `v is Record<string, unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |

- **Memanggil:** `isArray`
- **Dipanggil oleh:** `tools/map-editor/src/model.ts:fromRaw`, `tools/map-editor/src/model.ts:looseAd`, `tools/map-editor/src/model.ts:point`, `tools/map-editor/src/model.ts:zoneRects`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `num()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/model.ts` baris 120–120
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |
| `fallback` | _(disimpulkan)_ | `0` |

- **Memanggil:** `isFinite`
- **Dipanggil oleh:** `tools/map-editor/src/model.ts:fromRaw`, `tools/map-editor/src/model.ts:point`, `tools/map-editor/src/model.ts:zoneRects`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `point()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/model.ts` baris 121–121
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |

- **Memanggil:** `isRecord`, `num`
- **Dipanggil oleh:** `tools/map-editor/src/model.ts:fromRaw`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `points()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/model.ts` baris 122–122
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Point[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |

- **Memanggil:** `isArray`, `map`
- **Dipanggil oleh:** `tools/map-editor/src/model.ts:fromRaw`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `round()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/model.ts` baris 125–125
- **Tujuan:** Bulatkan koordinat agar file JSON rapi (0.05 ubin cukup halus). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `n` | `number` | — |

- **Memanggil:** `round`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:duplicateSelection`, `tools/map-editor/src/actions.ts:moveSelection`, `tools/map-editor/src/actions.ts:snapTo`, `tools/map-editor/src/model.ts:pt`, `tools/map-editor/src/model.ts:shiftContent`, `tools/map-editor/src/model.ts:toRaw`, `tools/map-editor/src/panels.ts:renderLocationPane`, `tools/map-editor/src/panels.ts:setCoord`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `blankMap()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/model.ts` baris 127–139
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `EditorMap`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `name` | `string` | — |
| `width` | `number` | — |
| `height` | `number` | — |
| `base` | `TerrainId` | — |

- **Memanggil:** `from`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fromRaw()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/model.ts` baris 145–197
- **Tujuan:** JSON peta mentah → model editor. Toleran terhadap data setengah jadi; validasi sebenarnya tetap memakai parseMapData milik game (lihat validate.ts). _(dari komentar kode)_
- **Mengembalikan:** `EditorMap`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** `entries`, `filter`, `from`, `get`, `includes`, `isArray`, `isBillboardType`, `isObjectTypeId`, `isRecord`, `isTerrainId`, `looseAd`, `map`, `nextUid`, `num`, `objectType`, `point`, `points`, `push`, `set`, `zoneRects`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `pt()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/model.ts` baris 199–199
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `Point` | — |

- **Memanggil:** `round`
- **Dipanggil oleh:** `tools/map-editor/src/model.ts:toRaw`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `zoneRects()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/model.ts` baris 201–204
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `EZoneRect[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |
| `key` | `'staff' | 'pet'` | — |

- **Memanggil:** `filter`, `isArray`, `isRecord`, `map`, `num`
- **Dipanggil oleh:** `tools/map-editor/src/model.ts:fromRaw`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `hasCustomerData()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/model.ts` baris 207–209
- **Tujuan:** True jika peta punya data pelanggan (dipakai untuk berjualan). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | `ECustomers` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/model.ts:toRaw`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `toRaw()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/model.ts` baris 212–247
- **Tujuan:** Model editor → JSON peta dengan urutan kunci yang sama seperti file yang sudah ada. _(dari komentar kode)_
- **Mengembalikan:** `Record<string, unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |

- **Memanggil:** `hasCustomerData`, `join`, `keys`, `map`, `objectType`, `pt`, `round`, `serializeAd`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:issuesFor`, `tools/map-editor/src/main.ts:boot`, `tools/map-editor/src/validate.ts:validateMap`, `tools/map-editor/src/viewport.ts:Viewport.zonePreview`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `shiftContent()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/model.ts` baris 250–266
- **Tujuan:** Geser seluruh isi peta (objek & titik) sejauh (dx, dy) ubin. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |
| `dx` | `number` | — |
| `dy` | `number` | — |

- **Memanggil:** `forEach`, `mv`, `round`
- **Dipanggil oleh:** `tools/map-editor/src/model.ts:resizeMap`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `resizeMap()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/model.ts` baris 272–284
- **Tujuan:** Ubah ukuran peta. offsetX/offsetY menggeser isi lama (mis. 2 = tambah 2 kolom di kiri). Ubin baru diisi `fill`; objek yang keluar batas dihapus dan jumlahnya dikembalikan. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |
| `width` | `number` | — |
| `height` | `number` | — |
| `offsetX` | `number` | — |
| `offsetY` | `number` | — |
| `fill` | `TerrainId` | — |

- **Memanggil:** `filter`, `from`, `objectType`, `shiftContent`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `floodFill()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/model.ts` baris 287–301
- **Tujuan:** Isi berantai (flood fill) ubin yang terhubung & sejenis. Mengembalikan jumlah ubin berubah. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |
| `sx` | `number` | — |
| `sy` | `number` | — |
| `to` | `TerrainId` | — |

- **Memanggil:** `pop`, `push`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `uniqueId()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/model.ts` baris 304–310
- **Tujuan:** Id unik berikutnya dengan awalan tertentu (kursi-1, kursi-2, …). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `prefix` | `string` | — |
| `taken` | `Iterable<string>` | — |

- **Memanggil:** `has`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:anchorClick`, `tools/map-editor/src/model.ts:nextBillboardId`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `slugify()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/model.ts` baris 313–321
- **Tujuan:** Ubah nama bebas menjadi id peta (huruf kecil & tanda hubung). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `name` | `string` | — |

- **Memanggil:** `normalize`, `replace`, `toLowerCase`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/panels.ts`

### `clean()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 31–31
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Node[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `list` | `Out` | — |

- **Memanggil:** `filter`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:renderCheckPane`, `tools/map-editor/src/panels.ts:renderEditPane`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `requiresOptions()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 43–47
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ value: string; label: string }[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `string | undefined` | — |

- **Memanggil:** `map`, `push`, `some`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:objectPanel`, `tools/map-editor/src/panels.ts:seatCard`, `tools/map-editor/src/panels.ts:selectionPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `anchorHelp()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 74–76
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mode` | `AnchorMode` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`, `tools/map-editor/src/panels.ts:anchorPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `renderEditPane()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 80–92
- **Tujuan:** ======================================================================= Sunting _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `pane` | `HTMLElement` | — |
| `state` | `EditorState` | — |
| `hooks` | `PanelHooks` | — |

- **Memanggil:** `anchorPanel`, `billboardToolPanel`, `clean`, `objectPanel`, `replaceChildren`, `selectionPanel`, `terrainPanel`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `terrainPanel()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 94–152
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Out`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |

- **Memanggil:** `String`, `drawImage`, `emit`, `getContext`, `h`, `map`, `min`, `terrainSwatch`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:renderEditPane`
- **Event:** emit `tool` (baris 105), emit `tool` (baris 116), emit `tool` (baris 135)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `objectPanel()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 154–232
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Out`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `hooks` | `PanelHooks` | — |

- **Memanggil:** `String`, `addEventListener`, `append`, `emit`, `field`, `fill`, `filter`, `fmt`, `h`, `includes`, `isBillboardType`, `isCustomObjectTypeId`, `listObjectTypeIds`, `map`, `match`, `objectThumb`, `objectType`, `openStudio`, `replaceChildren`, `requiresOptions`, `select`, `toLowerCase`, `trim`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:renderEditPane`
- **Event:** emit `tool` (baris 171), addEventListener `input` (baris 194), emit `tool` (baris 209)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `anchorPanel()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 234–368
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Out`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `hooks` | `PanelHooks` | — |

- **Memanggil:** `String`, `anchorHelp`, `centerOn`, `deleteSelection`, `emit`, `filter`, `finishDraft`, `fmt`, `h`, `isSelected`, `map`, `row`, `seatCard`, `select`, `spawnCard`, `status`, `zoneSection`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:renderEditPane`
- **Event:** emit `tool` (baris 248)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `zoneSection()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 370–393
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `hooks` | `PanelHooks` | — |

- **Memanggil:** `checkpoint`, `clear`, `h`, `line`, `status`, `touched`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:anchorPanel`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `seatCard()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 395–429
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `i` | `number` | — |
| `hooks` | `PanelHooks` | — |

- **Memanggil:** `deleteSelection`, `editSeat`, `field`, `fmt`, `h`, `redrawApproach`, `renameSeat`, `requiresOptions`, `select`, `status`, `textInput`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:anchorPanel`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `spawnCard()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 431–478
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `i` | `number` | — |
| `hooks` | `PanelHooks` | — |

- **Memanggil:** `deleteSelection`, `emit`, `field`, `h`, `map`, `renameSpawn`, `select`, `status`, `textInput`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:anchorPanel`
- **Event:** emit `tool` (baris 458)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `editSeat()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 480–486
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `i` | `number` | — |
| `fn` | `(seat: EditorState['map']['customers']['seats'][number]) => void` | — |

- **Memanggil:** `checkpoint`, `fn`, `touched`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:redrawApproach`, `tools/map-editor/src/panels.ts:renameSeat`, `tools/map-editor/src/panels.ts:seatCard`, `tools/map-editor/src/panels.ts:selectionPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `renameSeat()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 488–493
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `i` | `number` | — |
| `v` | `string` | — |
| `hooks` | `PanelHooks` | — |

- **Memanggil:** `editSeat`, `some`, `status`, `trim`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:seatCard`, `tools/map-editor/src/panels.ts:selectionPanel`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `renameSpawn()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 495–503
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `i` | `number` | — |
| `v` | `string` | — |
| `hooks` | `PanelHooks` | — |

- **Memanggil:** `checkpoint`, `status`, `touched`, `trim`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:spawnCard`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `redrawApproach()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 505–513
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `i` | `number` | — |
| `hooks` | `PanelHooks` | — |

- **Memanggil:** `editSeat`, `emit`, `status`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:seatCard`, `tools/map-editor/src/panels.ts:selectionPanel`
- **Event:** emit `tool` (baris 511)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `selectionPanel()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 515–652
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Out`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `hooks` | `PanelHooks` | — |

- **Memanggil:** `billboardDetails`, `deleteSelection`, `duplicateSelection`, `editObject`, `editSeat`, `field`, `filter`, `fmt`, `h`, `isBillboardType`, `map`, `numberInput`, `objectType`, `openStudio`, `push`, `redrawApproach`, `renameSeat`, `requiresOptions`, `selPoint`, `select`, `setCoord`, `some`, `status`, `textInput`, `trim`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:renderEditPane`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `setCoord()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 654–660
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `s` | `Sel` | — |
| `axis` | `'x' | 'y'` | — |
| `v` | `number` | — |

- **Memanggil:** `checkpoint`, `round`, `selPoint`, `touched`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:selectionPanel`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `editObject()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 662–666
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `EditorState` | — |
| `o` | `EObject` | — |
| `fn` | `(o: EObject) => void` | — |

- **Memanggil:** `checkpoint`, `fn`, `touched`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:selectionPanel`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `renderMapPane()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 670–745
- **Tujuan:** ======================================================================= Peta _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `pane` | `HTMLElement` | — |
| `state` | `EditorState` | — |
| `hooks` | `PanelHooks` | — |
| `filter` | `{ q: string }` | — |

- **Memanggil:** `String`, `addEventListener`, `append`, `centerOn`, `checkpoint`, `field`, `fillList`, `filter`, `fmt`, `h`, `includes`, `isSelected`, `locationChanged`, `map`, `objectType`, `replaceChildren`, `select`, `textInput`, `toLowerCase`, `touched`, `trim`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Event:** addEventListener `input` (baris 706)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `renderLocationPane()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 749–925
- **Tujuan:** ======================================================================= Lokasi _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `pane` | `HTMLElement` | — |
| `state` | `EditorState` | — |
| `draft` | `LocationDraft` | — |
| `hooks` | `PanelHooks` | — |

- **Memanggil:** `changed`, `clockInput`, `field`, `h`, `join`, `locationChanged`, `map`, `numberInput`, `push`, `renderLocationPane`, `replaceChildren`, `round`, `set`, `splice`, `split`, `textInput`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `clockInput()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 927–937
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLInputElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `minutes` | `number` | — |
| `onChange` | `(v: number) => void` | — |
| `hooks` | `PanelHooks` | — |

- **Memanggil:** `formatClock`, `onChange`, `parseClock`, `status`, `textInput`
- **Dipanggil oleh:** `tools/map-editor/src/panels.ts:renderLocationPane`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `renderCheckPane()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/panels.ts` baris 941–962
- **Tujuan:** ======================================================================= Cek _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `pane` | `HTMLElement` | — |
| `issues` | `Issue[]` | — |
| `locationIssues` | `string[]` | — |
| `hooks` | `PanelHooks` | — |

- **Memanggil:** `clean`, `filter`, `h`, `item`, `map`, `replaceChildren`, `selectIssue`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/procedural.ts`

- **Class `Iso`** (baris 149–255) — --------------------------------------------------------------------------- menggambar

### `hex()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 36–36
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `n` | `number` | — |

- **Memanggil:** `padStart`, `toString`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:gamePalette`, `tools/map-editor/src/procedural.ts:plan`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `hasWord()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 93–96
- **Tujuan:** Cari kata utuh (bukan bagian kata lain). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |
| `w` | `string` | — |

- **Memanggil:** `exec`, `replace`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:parseDescription`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `parseDescription()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 110–145
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ParsedDescription`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `desc` | `string` | — |

- **Memanggil:** `entries`, `hasWord`, `includes`, `map`, `push`, `some`, `sort`, `toLowerCase`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:generateFromDescription`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Iso.constructor()`

- **Jenis:** constructor
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 150–154
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |
| `ax` | `number` | — |
| `ay` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Iso.p()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 156–158
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `[number, number]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `u` | `number` | — |
| `v` | `number` | — |
| `z` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Iso.box()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 161–184
- **Tujuan:** Kotak pejal; permukaan atas paling terang, sisi kanan paling gelap. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `u` | `number` | — |
| `v` | `number` | — |
| `w` | `number` | — |
| `d` | `number` | — |
| `z` | `number` | — |
| `h` | `number` | — |
| `color` | `string` | — |
| `outline` | _(disimpulkan)_ | `true` |

- **Memanggil:** `P`, `bind`, `fillPolygon`, `line`, `seg`, `setPixel`, `shadeHex`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Iso.cylinder()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 187–199
- **Tujuan:** Tabung tegak (tong, pot, batang). r dalam unit. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cu` | `number` | — |
| `cv` | `number` | — |
| `rad` | `number` | — |
| `z` | `number` | — |
| `h` | `number` | — |
| `color` | `string` | — |

- **Memanggil:** `ellipse`, `max`, `p`, `round`, `setPixel`, `shadeHex`, `sqrt`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:plan (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Iso.ellipse()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 201–208
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cx` | `number` | — |
| `cy` | `number` | — |
| `rx` | `number` | — |
| `ry` | `number` | — |
| `fill` | `string` | — |
| `edge?` | `string` | — |

- **Memanggil:** `ceil`, `setPixel`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:Iso.cylinder (≈)`, `tools/map-editor/src/procedural.ts:plan (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Iso.blob()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 211–223
- **Tujuan:** Bola bertekstur (tajuk pohon, semak). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cx` | `number` | — |
| `cy` | `number` | — |
| `rad` | `number` | — |
| `color` | `string` | — |
| `seed` | `number` | — |

- **Memanggil:** `hypot`, `noise`, `setPixel`, `shadeHex`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:plan (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Iso.pole()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 226–231
- **Tujuan:** Tiang tipis. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `u` | `number` | — |
| `v` | `number` | — |
| `z` | `number` | — |
| `h` | `number` | — |
| `color` | `string` | — |
| `thick` | _(disimpulkan)_ | `1` |

- **Memanggil:** `p`, `round`, `setPixel`, `shadeHex`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:plan (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Iso.gableRoof()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 234–254
- **Tujuan:** Atap miring dua sisi (pelana) di atas area u..u+w, v..v+d pada ketinggian z. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `u` | `number` | — |
| `v` | `number` | — |
| `w` | `number` | — |
| `d` | `number` | — |
| `z` | `number` | — |
| `rise` | `number` | — |
| `color` | `string` | — |
| `stripes` | `string | null` | — |

- **Memanggil:** `P`, `bind`, `fillPolygon`, `line`, `max`, `round`, `setPixel`, `shadeHex`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:plan (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `noise()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 257–261
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |
| `seed` | `number` | — |

- **Memanggil:** `imul`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:Iso.blob`, `tools/map-editor/src/procedural.ts:plan`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `hashText()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 263–267
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `string` | — |

- **Memanggil:** `charCodeAt`, `imul`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:generateFromDescription`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `plan()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 282–631
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Plan`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `ParsedDescription` | — |
| `seed` | `number` | — |

- **Memanggil:** `abs`, `blob`, `box`, `cylinder`, `ellipse`, `flame`, `floor`, `gableRoof`, `hex`, `line`, `max`, `noise`, `p`, `pole`, `r`, `round`, `setPixel`, `shadeHex`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:generateFromDescription`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `generateFromDescription()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 634–680
- **Tujuan:** Buat objek dari deskripsi. Selalu menghasilkan sesuatu (peti bila jenis tak dikenali). _(dari komentar kode)_
- **Mengembalikan:** `GeneratedObject`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `desc` | `string` | — |

- **Memanggil:** `ceil`, `charAt`, `draw`, `hashText`, `makeRaster`, `p`, `parseDescription`, `plan`, `push`, `round`, `slice`, `toUpperCase`, `trim`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `gamePalette()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/procedural.ts` baris 683–687
- **Tujuan:** Warna palet game (tanpa duplikat), untuk palet studio & penyesuaian warna hasil AI. _(dari komentar kode)_
- **Mengembalikan:** `string[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `add`, `hex`, `map`, `values`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/raster.ts`

### `makeRaster()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 11–11
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Raster`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `width` | `number` | — |
| `height` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:decodeFrames`, `tools/map-editor/src/customStore.ts:placeholder`, `tools/map-editor/src/procedural.ts:generateFromDescription`, `tools/map-editor/src/raster.ts:downscale`, `tools/map-editor/src/raster.ts:fitIntoFrame`, `tools/map-editor/src/raster.ts:floodFillRaster`, `tools/map-editor/src/raster.ts:joinFrames`, `tools/map-editor/src/raster.ts:resizeCanvas`, `tools/map-editor/src/raster.ts:shiftRaster`, `tools/map-editor/src/studio.ts:blankDoc`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `cloneRaster()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 13–13
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Raster`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/raster.ts:quantize`, `tools/map-editor/src/raster.ts:removeBackground`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `hexToRgb()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 15–18
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `[number, number, number]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `hex` | `string` | — |

- **Memanggil:** `parseInt`, `replace`
- **Dipanggil oleh:** `tools/map-editor/src/raster.ts:setPixel`, `tools/map-editor/src/raster.ts:shadeHex`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `rgbToHex()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 20–20
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `number` | — |
| `g` | `number` | — |
| `b` | `number` | — |

- **Memanggil:** `join`, `map`, `padStart`, `round`, `toString`
- **Dipanggil oleh:** `tools/map-editor/src/raster.ts:shadeHex`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `shadeHex()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 22–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `hex` | `string` | — |
| `f` | `number` | — |

- **Memanggil:** `hexToRgb`, `min`, `rgbToHex`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:Iso.blob`, `tools/map-editor/src/procedural.ts:Iso.box`, `tools/map-editor/src/procedural.ts:Iso.cylinder`, `tools/map-editor/src/procedural.ts:Iso.gableRoof`, `tools/map-editor/src/procedural.ts:Iso.pole`, `tools/map-editor/src/procedural.ts:plan`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `getPixel()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 27–31
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `[number, number, number, number]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |
| `x` | `number` | — |
| `y` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/raster.ts:downscale`, `tools/map-editor/src/raster.ts:floodFillRaster`, `tools/map-editor/src/raster.ts:removeBackground`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `setPixel()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 34–49
- **Tujuan:** color = null → hapus (transparan). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |
| `x` | `number` | — |
| `y` | `number` | — |
| `color` | `string | null` | — |

- **Memanggil:** `floor`, `hexToRgb`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:Iso.blob`, `tools/map-editor/src/procedural.ts:Iso.box`, `tools/map-editor/src/procedural.ts:Iso.cylinder`, `tools/map-editor/src/procedural.ts:Iso.ellipse`, `tools/map-editor/src/procedural.ts:Iso.gableRoof`, `tools/map-editor/src/procedural.ts:Iso.pole`, `tools/map-editor/src/procedural.ts:plan`, `tools/map-editor/src/raster.ts:fillPolygon`, `tools/map-editor/src/raster.ts:floodFillRaster`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `line()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 52–76
- **Tujuan:** Garis Bresenham. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |
| `x0` | `number` | — |
| `y0` | `number` | — |
| `x1` | `number` | — |
| `y1` | `number` | — |
| `plot` | `(x: number, y: number) => void` | — |

- **Memanggil:** `abs`, `plot`, `round`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:Iso.box`, `tools/map-editor/src/procedural.ts:Iso.gableRoof`, `tools/map-editor/src/procedural.ts:plan`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `sameColor()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 78–78
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `number[]` | — |
| `b` | `number[]` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/raster.ts:floodFillRaster`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `floodFillRaster()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 81–101
- **Tujuan:** Isi ember (4 arah). Mengembalikan jumlah piksel yang berubah. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |
| `sx` | `number` | — |
| `sy` | `number` | — |
| `color` | `string | null` | — |

- **Memanggil:** `getPixel`, `makeRaster`, `pop`, `push`, `sameColor`, `setPixel`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fillPolygon()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 104–122
- **Tujuan:** Isi poligon (aturan genap-ganjil) pada pusat piksel. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |
| `pts` | `readonly [number, number][]` | — |
| `color` | `string` | — |

- **Memanggil:** `ceil`, `floor`, `map`, `max`, `min`, `push`, `setPixel`, `sort`
- **Dipanggil oleh:** `tools/map-editor/src/procedural.ts:Iso.box`, `tools/map-editor/src/procedural.ts:Iso.gableRoof`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `shiftRaster()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 125–137
- **Tujuan:** Geser seluruh isi (piksel yang keluar hilang). _(dari komentar kode)_
- **Mengembalikan:** `Raster`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |
| `dx` | `number` | — |
| `dy` | `number` | — |

- **Memanggil:** `makeRaster`, `set`, `subarray`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `resizeCanvas()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 140–152
- **Tujuan:** Ubah ukuran kanvas; isi lama ditaruh dengan pergeseran (ox, oy). _(dari komentar kode)_
- **Mengembalikan:** `Raster`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |
| `width` | `number` | — |
| `height` | `number` | — |
| `ox` | `number` | — |
| `oy` | `number` | — |

- **Memanggil:** `makeRaster`, `set`, `subarray`
- **Dipanggil oleh:** `tools/map-editor/src/raster.ts:crop`, `tools/map-editor/src/raster.ts:fitIntoFrame`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `contentBounds()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 155–170
- **Tujuan:** Kotak pembatas piksel tidak transparan, atau null bila kosong. _(dari komentar kode)_
- **Mengembalikan:** `{ x: number; y: number; w: number; h: number } | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |
| `alphaMin` | _(disimpulkan)_ | `1` |

- **Memanggil:** `max`, `min`
- **Dipanggil oleh:** `tools/map-editor/src/raster.ts:fitIntoFrame`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `crop()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 172–174
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Raster`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |
| `x` | `number` | — |
| `y` | `number` | — |
| `w` | `number` | — |
| `h` | `number` | — |

- **Memanggil:** `resizeCanvas`
- **Dipanggil oleh:** `tools/map-editor/src/raster.ts:fitIntoFrame`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `removeBackground()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 180–207
- **Tujuan:** Hapus latar: piksel yang tersambung dengan tepi gambar dan warnanya mirip warna tepi (atau magenta #ff00ff) dijadikan transparan. _(dari komentar kode)_
- **Mengembalikan:** `Raster`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |
| `tolerance` | _(disimpulkan)_ | `48` |

- **Memanggil:** `abs`, `cloneRaster`, `filter`, `getPixel`, `isBg`, `map`, `pop`, `push`, `slice`, `some`
- **Dipanggil oleh:** `tools/map-editor/src/raster.ts:fitIntoFrame`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `downscale()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 213–248
- **Tujuan:** Perkecil dengan rata-rata area (hasil lebih rapi daripada nearest untuk gambar AI). Alpha dibulatkan jadi 0/255 agar tetap pixel art. _(dari komentar kode)_
- **Mengembalikan:** `Raster`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |
| `width` | `number` | — |
| `height` | `number` | — |

- **Memanggil:** `floor`, `getPixel`, `makeRaster`, `max`
- **Dipanggil oleh:** `tools/map-editor/src/raster.ts:fitIntoFrame`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `quantize()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 251–270
- **Tujuan:** Ganti setiap warna dengan warna terdekat di palet. _(dari komentar kode)_
- **Mengembalikan:** `Raster`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `Raster` | — |
| `palette` | `readonly string[]` | — |

- **Memanggil:** `cloneRaster`, `map`, `set`
- **Dipanggil oleh:** `tools/map-editor/src/raster.ts:fitIntoFrame`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fitIntoFrame()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 276–295
- **Tujuan:** Tempatkan gambar ke frame target: buang latar, potong ke isi, perkecil agar muat (menjaga rasio), lalu taruh rata tengah-bawah. _(dari komentar kode)_
- **Mengembalikan:** `Raster`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `src` | `Raster` | — |
| `frameW` | `number` | — |
| `frameH` | `number` | — |
| `opts` | `{ removeBg: boolean; palette: readonly string[] | null; margin?: number }` | — |

- **Memanggil:** `contentBounds`, `crop`, `downscale`, `floor`, `makeRaster`, `max`, `min`, `quantize`, `removeBackground`, `resizeCanvas`, `round`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `joinFrames()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/raster.ts` baris 298–305
- **Tujuan:** Gabungkan frame berjajar ke kanan (lembar PNG). _(dari komentar kode)_
- **Mengembalikan:** `Raster`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `frames` | `readonly Raster[]` | — |

- **Memanggil:** `forEach`, `makeRaster`, `set`, `subarray`
- **Dipanggil oleh:** `tools/map-editor/src/customStore.ts:persistCustom`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/state.ts`

- **Class `EditorState`** (baris 70–195)

### `selKey()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/state.ts` baris 26–40
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Sel` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput`, `tools/map-editor/src/state.ts:EditorState.isSelected`, `tools/map-editor/src/viewport.ts:Viewport.drawAnchors`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `selPoint()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/state.ts` baris 43–61
- **Tujuan:** Titik (bisa diubah) yang ditunjuk oleh pilihan, atau null jika sudah tidak ada. _(dari komentar kode)_
- **Mengembalikan:** `Point | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |
| `s` | `Sel` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:moveSelection`, `tools/map-editor/src/actions.ts:startPositions`, `tools/map-editor/src/panels.ts:selectionPanel`, `tools/map-editor/src/panels.ts:setCoord`, `tools/map-editor/src/state.ts:EditorState.restore`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `EditorState.constructor()`

- **Jenis:** constructor
- **Lokasi:** `tools/map-editor/src/state.ts` baris 103–106
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |
| `fileId` | `string | null` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EditorState.on()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/state.ts` baris 108–111
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `() => void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `fn` | `(what: ChangeKind) => void` | — |

- **Memanggil:** `add`, `delete`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EditorState.emit()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/state.ts` baris 114–116
- **Tujuan:** Beri tahu UI. 'map' = isi peta berubah, 'terrain' = lantai perlu dipanggang ulang. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `what` | `ChangeKind` | — |

- **Memanggil:** `fn`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EditorState.checkpoint()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/state.ts` baris 119–123
- **Tujuan:** Simpan keadaan sekarang ke riwayat, sebelum perubahan dibuat. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `push`, `shift`, `structuredClone`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:anchorClick (≈)`, `tools/map-editor/src/actions.ts:deleteSelection (≈)`, `tools/map-editor/src/actions.ts:duplicateSelection (≈)`, `tools/map-editor/src/actions.ts:nudgeSelection (≈)`, `tools/map-editor/src/actions.ts:placeBillboard (≈)`, `tools/map-editor/src/actions.ts:placeObject (≈)`, `tools/map-editor/src/actions.ts:reshapeBillboard (≈)`, `tools/map-editor/src/billboardPanel.ts:billboardDetails (≈)`, `tools/map-editor/src/input.ts:attachInput (≈)`, `tools/map-editor/src/main.ts:boot (≈)`, `tools/map-editor/src/panels.ts:editObject (≈)`, `tools/map-editor/src/panels.ts:editSeat (≈)`, `tools/map-editor/src/panels.ts:renameSpawn (≈)`, `tools/map-editor/src/panels.ts:renderMapPane (≈)`, `tools/map-editor/src/panels.ts:setCoord (≈)`, `tools/map-editor/src/panels.ts:zoneSection (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `EditorState.dropCheckpoint()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/state.ts` baris 126–128
- **Tujuan:** Batalkan checkpoint terakhir (perubahan ternyata tidak terjadi). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `pop`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EditorState.canUndo()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/state.ts` baris 130–132
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EditorState.canRedo()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/state.ts` baris 134–136
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EditorState.undo()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/state.ts` baris 138–144
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `pop`, `push`, `restore`, `structuredClone`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput (≈)`, `tools/map-editor/src/main.ts:boot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EditorState.redo()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/state.ts` baris 146–152
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `pop`, `push`, `restore`, `structuredClone`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput (≈)`, `tools/map-editor/src/main.ts:boot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EditorState.restore()`

- **Jenis:** method (private)
- **Lokasi:** `tools/map-editor/src/state.ts` baris 154–160
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |

- **Memanggil:** `emit`, `filter`, `selPoint`
- **Dipanggil oleh:** `tools/map-editor/src/state.ts:EditorState.redo (≈)`, `tools/map-editor/src/state.ts:EditorState.undo (≈)`, `tools/map-editor/src/viewport.ts:Viewport.drawPendingTile (≈)`
- **Event:** emit `terrain` (baris 159)
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `EditorState.load()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/state.ts` baris 163–172
- **Tujuan:** Ganti seluruh peta (buka file / peta baru). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |
| `fileId` | `string | null` | — |

- **Memanggil:** `emit`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `load` (baris 171)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EditorState.touched()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/state.ts` baris 175–178
- **Tujuan:** Tandai perubahan isi peta. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `ChangeKind` | `'map'` |

- **Memanggil:** `emit`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:anchorClick (≈)`, `tools/map-editor/src/actions.ts:deleteSelection (≈)`, `tools/map-editor/src/actions.ts:duplicateSelection (≈)`, `tools/map-editor/src/actions.ts:nudgeSelection (≈)`, `tools/map-editor/src/actions.ts:placeBillboard (≈)`, `tools/map-editor/src/actions.ts:placeObject (≈)`, `tools/map-editor/src/actions.ts:reshapeBillboard (≈)`, `tools/map-editor/src/billboardPanel.ts:billboardDetails (≈)`, `tools/map-editor/src/input.ts:attachInput (≈)`, `tools/map-editor/src/main.ts:boot (≈)`, `tools/map-editor/src/panels.ts:editObject (≈)`, `tools/map-editor/src/panels.ts:editSeat (≈)`, `tools/map-editor/src/panels.ts:renameSpawn (≈)`, `tools/map-editor/src/panels.ts:renderMapPane (≈)`, `tools/map-editor/src/panels.ts:setCoord (≈)`, `tools/map-editor/src/panels.ts:zoneSection (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `EditorState.isSelected()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/state.ts` baris 180–183
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Sel` | — |

- **Memanggil:** `selKey`, `some`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput (≈)`, `tools/map-editor/src/panels.ts:anchorPanel (≈)`, `tools/map-editor/src/panels.ts:renderMapPane (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `EditorState.select()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/state.ts` baris 185–188
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `list` | `Sel[]` | — |

- **Memanggil:** `emit`
- **Dipanggil oleh:** `src/ui/DebugPanel.ts:openDebugPanel (≈)`, `src/ui/itemIcon.ts:stepper (≈)`, `tools/map-editor/src/input.ts:attachInput (≈)`, `tools/map-editor/src/main.ts:boot (≈)`
- **Event:** emit `selection` (baris 187)
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `EditorState.setTool()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/state.ts` baris 190–194
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tool` | `Tool` | — |

- **Memanggil:** `emit`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput (≈)`, `tools/map-editor/src/main.ts:boot (≈)`, `tools/map-editor/src/studio.ts:openStudio (≈)`
- **Event:** emit `tool` (baris 193)
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `tools/map-editor/src/studio.ts`

### `slugId()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/studio.ts` baris 80–89
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `label` | `string` | — |

- **Memanggil:** `normalize`, `replace`, `slice`, `toLowerCase`, `trim`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `autoAnchor()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/studio.ts` baris 91–94
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ x: number; y: number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `d` | `Pick<Doc, 'width' | 'height' | 'fw' | 'fd'>` | — |

- **Memanggil:** `max`, `round`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:blankDoc`, `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `blankDoc()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/studio.ts` baris 96–119
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Doc`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `autoAnchor`, `makeRaster`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `docFromEntry()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/studio.ts` baris 121–143
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Doc | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `customEntry`, `map`
- **Dipanggil oleh:** `tools/map-editor/src/studio.ts:openStudio`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `openStudio()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/studio.ts` baris 147–1163
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `opts` | `StudioOptions` | — |

- **Memanggil:** `Number`, `P`, `String`, `abs`, `addEventListener`, `addFrame`, `append`, `applyShape`, `arc`, `autoAnchor`, `beginPath`, `blankDoc`, `check`, `clearInterval`, `click`, `cloneRaster`, `close`, `closePath`, `confirm`, `contentBounds`, `createElement`, `createObjectURL`, `cur`, `decodeImage`, `doDelete`, `doGenerate`, `doRedo`, `doSave`, `doUndo`, `docFromEntry`, `draw`, `drawImage`, `edit`, `fetchProviders`, `fieldOf`, `fill`, `fillPolygon`, `fillProviders`, `fillRect`, `find` … (+88)
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Event:** addEventListener `input` (baris 185), addEventListener `input` (baris 190), addEventListener `click` (baris 213), addEventListener `contextmenu` (baris 461), addEventListener `pointerdown` (baris 462), addEventListener `pointermove` (baris 522), addEventListener `pointerup` (baris 555), addEventListener `pointercancel` (baris 556), addEventListener `pointerleave` (baris 557), addEventListener `wheel` (baris 561), addEventListener `keydown` (baris 571), addEventListener `cancel` (baris 598), addEventListener `input` (baris 719), addEventListener `change` (baris 761)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/validate.ts`

### `inside()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/validate.ts` baris 38–38
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |
| `p` | `Point` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/validate.ts:validateMap`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `blockingAt()`

- **Jenis:** function
- **Lokasi:** `tools/map-editor/src/validate.ts` baris 43–52
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |
| `p` | `Point` | — |
| `forSeat` | _(disimpulkan)_ | `false` |

- **Memanggil:** `has`, `objectType`
- **Dipanggil oleh:** `tools/map-editor/src/validate.ts:validateMap`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `validateMap()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/validate.ts` baris 54–158
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Issue[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `EditorMap` | — |
| `ctx` | `ValidationContext` | — |

- **Memanggil:** `String`, `add`, `billboardPlacementIssues`, `blockingAt`, `err`, `filter`, `find`, `flatMap`, `forEach`, `get`, `has`, `hypot`, `inside`, `isBillboardType`, `map`, `min`, `objectType`, `parseMapData`, `push`, `some`, `test`, `toRaw`, `trim`, `warn`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `collectBillboardIds()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/validate.ts` baris 161–168
- **Tujuan:** Id billboard di peta-peta lain → id peta. _(dari komentar kode)_
- **Mengembalikan:** `Map<string, string>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `maps` | `readonly { id: string; raw: unknown }[]` | — |

- **Memanggil:** `isBillboardType`, `set`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `collectLayoutUpgrades()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/validate.ts` baris 171–179
- **Tujuan:** Kumpulkan upgrade yang menambah objek/kursi di peta-peta lain. _(dari komentar kode)_
- **Mengembalikan:** `Set<string>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raws` | `readonly unknown[]` | — |

- **Memanggil:** `add`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `tools/map-editor/src/viewport.ts`

- **Class `Viewport`** (baris 50–529)

### `Viewport.constructor()`

- **Jenis:** constructor
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 66–75
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `canvas` | `HTMLCanvasElement` | — |
| `state` | `EditorState` | — |

- **Memanggil:** `getContext`, `observe`, `resize`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.resize()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 77–85
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getBoundingClientRect`, `max`, `requestDraw`, `round`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.rebakeGround()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 87–91
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `bakeGroundImage`, `clear`, `requestDraw`
- **Dipanggil oleh:** `tools/map-editor/src/main.ts:boot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.fit()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 94–103
- **Tujuan:** Muat ulang tampilan untuk peta baru dan pas-kan ke layar. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `find`, `mapWorldBounds`, `min`, `requestDraw`, `reverse`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.centerOn()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 105–111
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tile` | `Point` | — |

- **Memanggil:** `requestDraw`, `tileToWorld`
- **Dipanggil oleh:** `src/scenes/MainMenuScene.ts:MainMenuScene.update (≈)`, `src/world/CameraController.ts:CameraController.constructor (≈)`, `src/world/CameraController.ts:CameraController.focusHome (≈)`, `src/world/CameraController.ts:CameraController.onResize (≈)`, `tools/map-editor/src/main.ts:boot (≈)`, `tools/map-editor/src/panels.ts:anchorPanel (≈)`, `tools/map-editor/src/panels.ts:renderMapPane (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `Viewport.zoomAt()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 113–122
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `screenX` | `number` | — |
| `screenY` | `number` | — |
| `zoom` | `number` | — |

- **Memanggil:** `emit`, `requestDraw`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.stepZoom (≈)`
- **Event:** emit `view` (baris 120)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.stepZoom()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 124–128
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dir` | `1 | -1` | — |
| `screenX` | _(disimpulkan)_ | `this.width / 2` |
| `screenY` | _(disimpulkan)_ | `this.height / 2` |

- **Memanggil:** `find`, `reverse`, `zoomAt`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput (≈)`, `tools/map-editor/src/main.ts:boot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.screenToWorld()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 130–133
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `sx` | `number` | — |
| `sy` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.worldToScreen()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 135–138
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `w` | `Point` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.hitPoint (≈)`, `tools/map-editor/src/viewport.ts:Viewport.inRect (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.screenToTile()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 141–144
- **Tujuan:** Posisi ubin (pecahan) di bawah kursor, pada permukaan tanah. _(dari komentar kode)_
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `sx` | `number` | — |
| `sy` | `number` | — |

- **Memanggil:** `screenToWorld`, `worldToTile`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.pickTile()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 147–160
- **Tujuan:** Ubin bulat di bawah kursor, memperhitungkan trotoar yang lebih tinggi. _(dari komentar kode)_
- **Mengembalikan:** `Point | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `sx` | `number` | — |
| `sy` | `number` | — |

- **Memanggil:** `floor`, `screenToWorld`, `worldToTile`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.onPointerMove (≈)`, `tools/map-editor/src/input.ts:attachInput (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.visibleObjects()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 164–168
- **Tujuan:** ------------------------------------------------------------------ hit test _(dari komentar kode)_
- **Mengembalikan:** `EObject[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `depthOf`, `filter`, `sort`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.draw (≈)`, `tools/map-editor/src/viewport.ts:Viewport.hitObject (≈)`, `tools/map-editor/src/viewport.ts:Viewport.inRect (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `Viewport.hitObject()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 170–183
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `EObject | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `sx` | `number` | — |
| `sy` | `number` | — |

- **Memanggil:** `floor`, `getAlpha`, `screenToWorld`, `spritesForObject`, `tileToWorld`, `visibleObjects`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.pointHandles()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 185–197
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `PointHandle[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `String`, `forEach`, `push`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.drawAnchors (≈)`, `tools/map-editor/src/viewport.ts:Viewport.hitPoint (≈)`, `tools/map-editor/src/viewport.ts:Viewport.inRect (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `Viewport.hitPoint()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 199–208
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Sel | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `sx` | `number` | — |
| `sy` | `number` | — |
| `radius` | _(disimpulkan)_ | `8` |

- **Memanggil:** `hypot`, `pointHandles`, `tileToWorld`, `worldToScreen`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.inRect()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 211–225
- **Tujuan:** Semua pilihan yang titiknya ada di dalam kotak layar. _(dari komentar kode)_
- **Mengembalikan:** `Sel[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x0` | `number` | — |
| `y0` | `number` | — |
| `x1` | `number` | — |
| `y1` | `number` | — |

- **Memanggil:** `hit`, `max`, `min`, `objectType`, `pointHandles`, `push`, `tileToWorld`, `visibleObjects`, `worldToScreen`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.requestDraw()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 229–236
- **Tujuan:** ------------------------------------------------------------------ drawing _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `draw`, `requestAnimationFrame`
- **Dipanggil oleh:** `tools/map-editor/src/input.ts:attachInput (≈)`, `tools/map-editor/src/main.ts:boot (≈)`, `tools/map-editor/src/viewport.ts:Viewport.centerOn (≈)`, `tools/map-editor/src/viewport.ts:Viewport.fit (≈)`, `tools/map-editor/src/viewport.ts:Viewport.rebakeGround (≈)`, `tools/map-editor/src/viewport.ts:Viewport.resize (≈)`, `tools/map-editor/src/viewport.ts:Viewport.zoomAt (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `Viewport.draw()`

- **Jenis:** method (private)
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 238–294
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `abs`, `bakeGroundImage`, `diamond`, `drawAnchors`, `drawFootprint`, `drawGrid`, `drawImage`, `drawObject`, `drawPendingTile`, `drawZones`, `elev`, `fillRect`, `has`, `map`, `min`, `objectType`, `setLineDash`, `setTransform`, `strokeRect`, `values`, `visibleObjects`
- **Dipanggil oleh:** `server/ads/dashboard/src/chart.ts:lineChart (≈)`, `server/ads/dashboard/src/pages/billboards.ts:view (≈)`, `src/graphics/IsoPainter.ts:paintIsoSprite (≈)`, `src/ui/pixelImage.ts:renderPixelTitle (≈)`, `tools/map-editor/src/procedural.ts:generateFromDescription (≈)`, `tools/map-editor/src/studio.ts:openStudio (≈)`, `tools/map-editor/src/viewport.ts:Viewport.requestDraw (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `Viewport.elev()`

- **Jenis:** method (private)
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 296–299
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.draw (≈)`, `tools/map-editor/src/viewport.ts:Viewport.drawGrid (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.diamond()`

- **Jenis:** method (private)
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 302–319
- **Tujuan:** Jalur garis belah ketupat untuk area ubin (x, y, w, d) pada ketinggian z. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |
| `w` | `number` | — |
| `d` | `number` | — |
| `z` | _(disimpulkan)_ | `0` |
| `fill?` | `string` | — |

- **Memanggil:** `beginPath`, `closePath`, `fill`, `lineTo`, `moveTo`, `stroke`, `tileToWorld`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.draw (≈)`, `tools/map-editor/src/viewport.ts:Viewport.drawFootprint (≈)`, `tools/map-editor/src/viewport.ts:Viewport.drawGrid (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `Viewport.drawPendingTile()`

- **Jenis:** method (private)
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 321–335
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |
| `t` | `TerrainId` | — |

- **Memanggil:** `beginPath`, `clip`, `closePath`, `drawImage`, `lineTo`, `moveTo`, `restore`, `save`, `terrainSwatch`, `tileToWorld`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.draw (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.drawGrid()`

- **Jenis:** method (private)
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 337–343
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `px` | `number` | — |

- **Memanggil:** `diamond`, `elev`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.draw (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.drawObject()`

- **Jenis:** method (private)
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 345–360
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `EObject` | — |
| `alpha` | `number` | — |

- **Memanggil:** `billboardSurface`, `drawImage`, `fireSprite`, `round`, `spritesForObject`, `tileToWorld`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.draw (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.drawFootprint()`

- **Jenis:** method (private)
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 362–378
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `EObject` | — |
| `color` | `string` | — |
| `width` | `number` | — |

- **Memanggil:** `beginPath`, `diamond`, `lineTo`, `moveTo`, `objectType`, `stroke`, `tileToWorld`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.draw (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.zonePreview()`

- **Jenis:** method
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 383–394
- **Tujuan:** Zona hasil hitungan game (semua upgrade dimiliki) + kotak zona dari peta. _(dari komentar kode)_
- **Mengembalikan:** `{ nav: NavGrid | null; error: string | null }`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `String`, `buildNavGrid`, `parseMapData`, `stringify`, `toRaw`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.drawZones (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.drawZones()`

- **Jenis:** method (private)
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 396–433
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `px` | `number` | — |

- **Memanggil:** `beginPath`, `center`, `closePath`, `fill`, `fillRect`, `forEach`, `lineTo`, `moveTo`, `quad`, `setLineDash`, `stroke`, `tileToWorld`, `zoneCells`, `zonePreview`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.draw (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.drawAnchors()`

- **Jenis:** method (private)
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 435–507
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `px` | `number` | — |
| `selected` | `Set<string>` | — |

- **Memanggil:** `arc`, `arrow`, `beginPath`, `closePath`, `fill`, `fillText`, `focusSeat`, `forEach`, `has`, `line`, `lineTo`, `max`, `moveTo`, `pointHandles`, `rect`, `selKey`, `setLineDash`, `some`, `stroke`, `tileToWorld`, `w`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.draw (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.focusSeat()`

- **Jenis:** method (private)
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 510–515
- **Tujuan:** Kursi yang jalurnya ditebalkan (dipilih, salah satu titik jalurnya dipilih, atau sedang digambar). _(dari komentar kode)_
- **Mengembalikan:** `number | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.drawAnchors (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Viewport.arrow()`

- **Jenis:** method (private)
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 517–528
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `from` | `Point` | — |
| `to` | `Point` | — |
| `color` | `string` | — |
| `px` | `number` | — |

- **Memanggil:** `atan2`, `beginPath`, `closePath`, `cos`, `fill`, `lineTo`, `max`, `moveTo`, `sin`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.drawAnchors (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `depthOf()`

- **Jenis:** function · diekspor
- **Lokasi:** `tools/map-editor/src/viewport.ts` baris 532–534
- **Tujuan:** Urutan gambar sama dengan WorldBuilder di game. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `{ type: ObjectTypeId; x: number; y: number }` | — |

- **Memanggil:** `entityDepth`, `objectDepth`, `objectType`
- **Dipanggil oleh:** `tools/map-editor/src/viewport.ts:Viewport.visibleObjects`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

