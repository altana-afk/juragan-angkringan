# Function & Class Registry — src/ads — sistem iklan billboard

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/ads/AdAnalytics.ts`

- **Class `AdAnalytics`** (baris 42–122)

### `AdAnalytics.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ads/AdAnalytics.ts` baris 46–54
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `storage` | `StorageLike | null` | — |

- **Memanggil:** `getItem`, `isArray`, `parse`, `slice`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdAnalytics.push()`

- **Jenis:** method (private)
- **Lokasi:** `src/ads/AdAnalytics.ts` baris 56–64
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `e` | `AdDiagEvent` | — |

- **Memanggil:** `push`, `setItem`, `slice`, `stringify`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdAnalytics.rendered()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdAnalytics.ts` baris 67–74
- **Tujuan:** Materi baru dipasang di billboard. creativeId null = kembali ke placeholder (tidak dicatat). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `billboardId` | `string` | — |
| `mapId` | `string` | — |
| `creativeId` | `string | null` | — |
| `now` | `number` | — |
| `flags` | `{ offline: boolean; demo: boolean }` | — |

- **Memanggil:** `delete`, `push`, `set`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.syncCreative (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdAnalytics.visibility()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdAnalytics.ts` baris 80–88
- **Tujuan:** Laporkan keterlihatan selama dt ms. `visible` = memenuhi ambang minRatio & tab browser aktif. Dicatat sekali per penayangan setelah terlihat terus-menerus VISIBLE_DWELL_MS. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `billboardId` | `string` | — |
| `visible` | `boolean` | — |
| `dtMs` | `number` | — |
| `now` | `number` | — |
| `flags` | `{ offline: boolean; demo: boolean }` | — |

- **Memanggil:** `get`, `push`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdAnalytics.list()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdAnalytics.ts` baris 90–92
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `readonly AdDiagEvent[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdAnalytics.summary()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdAnalytics.ts` baris 95–99
- **Tujuan:** Ringkasan per jenis (untuk debug & dashboard nanti). _(dari komentar kode)_
- **Mengembalikan:** `Record<AdDiagKind, number>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdAnalytics.requeue()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdAnalytics.ts` baris 102–109
- **Tujuan:** Kembalikan event yang gagal dikirim ke depan antrean (tetap dibatasi AD_DIAG_MAX). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `events` | `readonly AdDiagEvent[]` | — |

- **Memanggil:** `setItem`, `slice`, `stringify`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.flushDiagnostics (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdAnalytics.drain()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdAnalytics.ts` baris 112–121
- **Tujuan:** Ambil & hapus antrean (dipakai pengirim diagnostik). _(dari komentar kode)_
- **Mengembalikan:** `AdDiagEvent[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `removeItem`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.flushDiagnostics (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/AdCache.ts`

- **Class `MemoryBlobStore`** (baris 33–44) `implements AdBlobStore`
- **Class `CacheStorageBlobStore`** (baris 47–63) `implements AdBlobStore` — Cache Storage browser. Kunci = URL palsu di asal yang sama (tidak pernah diminta ke jaringan).
- **Class `AdCache`** (baris 74–179)

### `MemoryBlobStore.get()`

- **Jenis:** method (async)
- **Lokasi:** `src/ads/AdCache.ts` baris 35–37
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<Uint8Array | null>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MemoryBlobStore.put()`

- **Jenis:** method (async)
- **Lokasi:** `src/ads/AdCache.ts` baris 38–40
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `bytes` | `Uint8Array` | — |

- **Memanggil:** `set`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MemoryBlobStore.delete()`

- **Jenis:** method (async)
- **Lokasi:** `src/ads/AdCache.ts` baris 41–43
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `delete`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CacheStorageBlobStore.key()`

- **Jenis:** method (private)
- **Lokasi:** `src/ads/AdCache.ts` baris 49–51
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `encodeURIComponent`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CacheStorageBlobStore.get()`

- **Jenis:** method (async)
- **Lokasi:** `src/ads/AdCache.ts` baris 52–55
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<Uint8Array | null>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `arrayBuffer`, `key`, `match`, `open`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CacheStorageBlobStore.put()`

- **Jenis:** method (async)
- **Lokasi:** `src/ads/AdCache.ts` baris 56–59
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `bytes` | `Uint8Array` | — |
| `mime` | `string` | — |

- **Memanggil:** `key`, `open`, `put`, `slice`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CacheStorageBlobStore.delete()`

- **Jenis:** method (async)
- **Lokasi:** `src/ads/AdCache.ts` baris 60–62
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `delete`, `key`, `open`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `defaultBlobStore()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdCache.ts` baris 65–72
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AdBlobStore`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/adRuntime.ts:getAdManager`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdCache.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ads/AdCache.ts` baris 78–85
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `blobs` | `AdBlobStore` | — |
| `index` | `StorageLike | null` | — |
| `maxEntries` | _(disimpulkan)_ | `AD_CACHE_MAX_ENTRIES` |
| `maxBytes` | _(disimpulkan)_ | `AD_CACHE_MAX_BYTES` |

- **Memanggil:** `load`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdCache.load()`

- **Jenis:** method (private)
- **Lokasi:** `src/ads/AdCache.ts` baris 87–95
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `clear`, `getItem`, `isArray`, `parse`, `set`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdCache.persist()`

- **Jenis:** method (private)
- **Lokasi:** `src/ads/AdCache.ts` baris 97–103
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `setItem`, `stringify`, `values`
- **Dipanggil oleh:** `src/ads/AdCache.ts:AdCache.prune (≈)`, `src/ads/AdCache.ts:AdCache.put (≈)`, `src/ads/AdCache.ts:AdCache.read (≈)`, `src/pwa/pwa.ts:requestPersistentStorage (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `AdCache.valid()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdCache.ts` baris 106–108
- **Tujuan:** Entri yang masih berlaku (belum kedaluwarsa & kampanye belum berakhir). _(dari komentar kode)_
- **Mengembalikan:** `AdCacheEntry[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `now` | `number` | — |

- **Memanggil:** `filter`, `values`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.available (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdCache.has()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdCache.ts` baris 110–113
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `now` | `number` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdCache.put()`

- **Jenis:** method (async)
- **Lokasi:** `src/ads/AdCache.ts` baris 115–126
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `creative` | `AdCreative` | — |
| `bytes` | `Uint8Array` | — |
| `now` | `number` | — |
| `ttlSeconds` | `number` | — |

- **Memanggil:** `min`, `persist`, `prune`, `put`, `set`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdCache.read()`

- **Jenis:** method (async)
- **Lokasi:** `src/ads/AdCache.ts` baris 128–137
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<Uint8Array | null>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `now` | `number` | — |

- **Memanggil:** `delete`, `get`, `has`, `persist`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.prepare (≈)`, `src/ads/AdNetworkAdapter.ts:readLimited (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdCache.image()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdCache.ts` baris 140–142
- **Tujuan:** Gambar siap pakai (sudah dibuka & diperkecil) di memori. _(dari komentar kode)_
- **Mengembalikan:** `RgbaImage | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.pick (≈)`, `src/ads/AdManager.ts:AdManager.prepare (≈)`, `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.place (≈)`, `src/graphics/TextureFactory.ts:addArtImage (≈)`, `src/graphics/assets/AtlasLoader.ts:queueAtlases (≈)`, `src/graphics/customArt.ts:queueCustomImages (≈)`, `src/scenes/AngkringanScene.ts:AngkringanScene.sparkleAtCart (≈)`, `src/world/CustomerLayer.ts:CustomerLayer.coinBurst (≈)`, `src/world/LightingSystem.ts:LightingSystem.constructor (≈)`, `src/world/LightingSystem.ts:LightingSystem.createOverlay (≈)`, `src/world/WorldBuilder.ts:buildWorld (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `AdCache.setImage()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdCache.ts` baris 144–146
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |
| `img` | `RgbaImage` | — |

- **Memanggil:** `set`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.prepare (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdCache.touch()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdCache.ts` baris 148–151
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `now` | `number` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.pick (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdCache.prune()`

- **Jenis:** method (async)
- **Lokasi:** `src/ads/AdCache.ts` baris 154–172
- **Tujuan:** Buang yang kedaluwarsa, lalu yang paling lama tidak dipakai sampai di bawah batas. _(dari komentar kode)_
- **Mengembalikan:** `Promise<string[]>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `now` | `number` | — |

- **Memanggil:** `catch`, `delete`, `drop`, `keys`, `persist`, `push`, `reduce`, `shift`, `sort`, `startsWith`, `values`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdCache.size()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdCache.ts` baris 174–178
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ entries: number; bytes: number }`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `values`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/AdFallback.ts`

### `placeholderKey()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdFallback.ts` baris 16–18
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `w` | `number` | — |
| `h` | `number` | — |
| `design` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/AdFallback.ts:placeholderFor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `placeholderFor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdFallback.ts` baris 21–25
- **Tujuan:** Placeholder untuk sebuah billboard: tetap sama untuk id yang sama (tidak berkedip saat peta dimuat ulang). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `billboardId` | `string` | — |
| `surface` | `{ w: number; h: number }` | — |
| `enabled` | `boolean` | — |

- **Memanggil:** `hashString`, `placeholderKey`
- **Dipanggil oleh:** `src/ads/billboard/BillboardManager.ts:toRecord`, `tools/map-editor/src/art.ts:billboardSurface`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/AdManager.ts`

- **Class `AdManager`** (baris 59–306)

### `imageKey()`

- **Jenis:** function
- **Lokasi:** `src/ads/AdManager.ts` baris 57–57
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `w` | `number` | — |
| `h` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.pick`, `src/ads/AdManager.ts:AdManager.prepare`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `AdManager.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ads/AdManager.ts` baris 86–92
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `deps` | `AdManagerDeps` | — |

- **Memanggil:** `info`, `now`, `setTimeout`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.start()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdManager.ts` baris 95–102
- **Tujuan:** Mulai di latar belakang. Aman dipanggil berkali-kali. Tidak pernah melempar. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `catch`, `flushDiagnostics`, `now`, `prune`, `refresh`, `schedule`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.flushDiagnostics()`

- **Jenis:** method (private)
- **Lokasi:** `src/ads/AdManager.ts` baris 105–114
- **Tujuan:** Kirim diagnostik ke backend tiap menit (gagal → dikembalikan ke antrean). Tidak pernah melempar. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `catch`, `drain`, `floor`, `flushDiagnostics`, `from`, `join`, `list`, `now`, `random`, `report`, `requeue`, `schedule`, `slice`, `take`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.start (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.reportPlacements()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdManager.ts` baris 119–125
- **Tujuan:** Peta dimuat: laporkan permintaan slot billboard aktif ke backend (dasar fill rate). Sekali per peta per sesi. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mapId` | `string` | — |
| `billboardIds` | `readonly string[]` | — |

- **Memanggil:** `add`, `catch`, `delete`, `has`, `isOnline`, `now`, `report`, `slice`, `take`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.notifyOnline()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdManager.ts` baris 128–133
- **Tujuan:** Dipanggil saat koneksi kembali (event "online"): coba lagi setelah jeda acak 2–10 detik. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `floor`, `random`, `refresh`, `schedule`
- **Dipanggil oleh:** `src/ads/adRuntime.ts:getAdManager (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.setNeededSlots()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdManager.ts` baris 136–140
- **Tujuan:** Slot yang dipakai billboard di peta aktif (hanya materinya yang diunduh). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `slots` | `Iterable<string>` | — |

- **Memanggil:** `add`, `clear`, `downloadMissing`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.getStatus()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdManager.ts` baris 142–144
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AdSystemStatus`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.isDemo()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdManager.ts` baris 146–148
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.syncCreative (≈)`, `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.isOffline()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdManager.ts` baris 151–153
- **Tujuan:** true = materi sedang ditayangkan dari cache tanpa koneksi ke sumber iklan. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.syncCreative (≈)`, `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.info()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdManager.ts` baris 155–157
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ status: AdSystemStatus; demo: boolean; creatives: number; cache: { entries: number; bytes: number }; lastError: string }`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `available`, `now`, `size`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.constructor (≈)`, `tools/map-editor/server.ts:mapEditorApi (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.analytics()`

- **Jenis:** getter
- **Lokasi:** `src/ads/AdManager.ts` baris 159–161
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AdAnalytics`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.refresh()`

- **Jenis:** method (private) (async)
- **Lokasi:** `src/ads/AdManager.ts` baris 163–198
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `clear`, `downloadMissing`, `fetchConfig`, `isOnline`, `log`, `now`, `refresh`, `retryLater`, `schedule`, `take`, `validateConfigResponse`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.retryLater()`

- **Jenis:** method (private)
- **Lokasi:** `src/ads/AdManager.ts` baris 200–208
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `reason` | `string` | — |

- **Memanggil:** `log`, `refresh`, `retryDelayMs`, `schedule`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.refresh (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.available()`

- **Jenis:** method (private)
- **Lokasi:** `src/ads/AdManager.ts` baris 211–219
- **Tujuan:** Materi yang boleh dipakai sekarang: dari sumber bila online, dari cache bila offline. _(dari komentar kode)_
- **Mengembalikan:** `AdCreative[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `now` | `number` | — |

- **Memanggil:** `filter`, `isCreativeLive`, `map`, `valid`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.downloadMissing()`

- **Jenis:** method (private)
- **Lokasi:** `src/ads/AdManager.ts` baris 221–229
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `add`, `has`, `isCreativeLive`, `now`, `pump`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.refresh (≈)`, `src/ads/AdManager.ts:AdManager.setNeededSlots (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.pump()`

- **Jenis:** method (private)
- **Lokasi:** `src/ads/AdManager.ts` baris 232–250
- **Tujuan:** Unduh maks 2 sekaligus. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `add`, `delete`, `download`, `finally`, `find`, `has`, `pump`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.downloadMissing (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.download()`

- **Jenis:** method (private) (async)
- **Lokasi:** `src/ads/AdManager.ts` baris 252–264
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | `AdCreative` | — |

- **Memanggil:** `add`, `fetchCreative`, `log`, `min`, `now`, `put`, `take`, `validateCreativeBytes`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.pump (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.prepare()`

- **Jenis:** method (private)
- **Lokasi:** `src/ads/AdManager.ts` baris 267–285
- **Tujuan:** Siapkan gambar (buka file cache → cek ukuran → perkecil ke area iklan) di latar belakang. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | `AdCreative` | — |
| `w` | `number` | — |
| `h` | `number` | — |

- **Memanggil:** `add`, `decode`, `delete`, `downsampleArea`, `has`, `image`, `imageKey`, `log`, `now`, `read`, `setImage`, `validateDecodedSize`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AdManager.pick()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdManager.ts` baris 291–305
- **Tujuan:** Materi yang harus tampil di billboard sekarang, atau null = placeholder. Murah; dipanggil BillboardRenderer beberapa kali per detik. _(dari komentar kode)_
- **Mengembalikan:** `AdPick | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `b` | `BillboardAdRequest` | — |

- **Memanggil:** `available`, `get`, `has`, `image`, `imageKey`, `initialRotation`, `now`, `prepare`, `rotationIntervalMs`, `rotationQueue`, `set`, `stepRotation`, `touch`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `browserDecoder()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdManager.ts` baris 309–323
- **Tujuan:** Dekoder browser: hanya gambar raster; SVG/HTML tidak pernah lolos (sudah ditolak dari tanda tangan file). _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `bytes` | _(disimpulkan)_ | — |
| `mime` | _(disimpulkan)_ | — |

- **Memanggil:** `close`, `createElement`, `createImageBitmap`, `drawImage`, `getContext`, `getImageData`, `slice`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `localStorageOrNull()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdManager.ts` baris 326–334
- **Tujuan:** Bungkus StorageLike dari localStorage (null jika tidak bisa dipakai). _(dari komentar kode)_
- **Mengembalikan:** `StorageLike | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`
- **Dipanggil oleh:** `src/ads/adRuntime.ts:getAdManager`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/AdNetworkAdapter.ts`

- **Class `AdNetworkError`** (baris 25–33) `extends Error`
- **Class `RequestBudget`** (baris 42–54) — Penjatah permintaan: maksimal `limit` per jendela waktu bergeser.
- **Class `HttpAdSource`** (baris 102–152) `implements AdSource`

### `AdNetworkError.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ads/AdNetworkAdapter.ts` baris 26–32
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `message` | `string` | — |
| `retryable` | `boolean` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `retryDelayMs()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdNetworkAdapter.ts` baris 36–39
- **Tujuan:** Jeda coba ulang konfigurasi setelah gagal ke-n (ms). null = berhenti sampai jaringan kembali. _(dari komentar kode)_
- **Mengembalikan:** `number | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `attempt` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.retryLater`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `RequestBudget.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ads/AdNetworkAdapter.ts` baris 44–47
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `limit` | _(disimpulkan)_ | `40` |
| `windowMs` | _(disimpulkan)_ | `3_600_000` |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `RequestBudget.take()`

- **Jenis:** method
- **Lokasi:** `src/ads/AdNetworkAdapter.ts` baris 48–53
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `now` | `number` | — |

- **Memanggil:** `filter`, `push`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fetchWithTimeout()`

- **Jenis:** function (async)
- **Lokasi:** `src/ads/AdNetworkAdapter.ts` baris 56–69
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<Response>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `url` | `string` | — |
| `timeoutMs` | `number` | — |
| `accept` | `string` | — |

- **Memanggil:** `abort`, `clearTimeout`, `fetch`, `setTimeout`
- **Dipanggil oleh:** `src/ads/AdNetworkAdapter.ts:HttpAdSource.fetchConfig`, `src/ads/AdNetworkAdapter.ts:HttpAdSource.fetchCreative`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `readLimited()`

- **Jenis:** function (async)
- **Lokasi:** `src/ads/AdNetworkAdapter.ts` baris 72–100
- **Tujuan:** Baca isi respons dengan batas ukuran (berhenti segera bila melebihi). _(dari komentar kode)_
- **Mengembalikan:** `Promise<Uint8Array>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `res` | `Response` | — |
| `maxBytes` | `number` | — |

- **Memanggil:** `Number`, `arrayBuffer`, `cancel`, `get`, `getReader`, `isFinite`, `push`, `read`, `set`
- **Dipanggil oleh:** `src/ads/AdNetworkAdapter.ts:HttpAdSource.fetchConfig`, `src/ads/AdNetworkAdapter.ts:HttpAdSource.fetchCreative`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `HttpAdSource.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ads/AdNetworkAdapter.ts` baris 110–114
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `configUrl` | `string` | — |
| `apiBase` | `string | null` | `null` |

- **Memanggil:** `post`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `HttpAdSource.post()`

- **Jenis:** method (private) (async)
- **Lokasi:** `src/ads/AdNetworkAdapter.ts` baris 116–136
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `endpoint` | `'request' | 'impression'` | — |
| `body` | `unknown` | — |
| `timeoutMs` | `number` | — |

- **Memanggil:** `abort`, `clearTimeout`, `fetch`, `setTimeout`, `stringify`
- **Dipanggil oleh:** `src/ads/AdNetworkAdapter.ts:HttpAdSource.constructor (≈)`, `src/graphics/art/structures.ts:paintPosRonda (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `HttpAdSource.fetchConfig()`

- **Jenis:** method (async)
- **Lokasi:** `src/ads/AdNetworkAdapter.ts` baris 138–146
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `timeoutMs` | `number` | — |

- **Memanggil:** `decode`, `fetchWithTimeout`, `parse`, `readLimited`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `HttpAdSource.fetchCreative()`

- **Jenis:** method (async)
- **Lokasi:** `src/ads/AdNetworkAdapter.ts` baris 148–151
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<{ bytes: Uint8Array; contentType: string | null }>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `creative` | `AdCreative` | — |
| `timeoutMs` | `number` | — |
| `maxBytes` | `number` | — |

- **Memanggil:** `fetchWithTimeout`, `get`, `readLimited`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/AdRotation.ts`

### `rotationIntervalMs()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdRotation.ts` baris 26–28
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rotationSeconds` | `number` | — |
| `minRotationSeconds` | `number` | — |

- **Memanggil:** `max`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.pick`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `rotationQueue()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdRotation.ts` baris 31–41
- **Tujuan:** Daftar giliran: prioritas tertinggi saja, tiap materi diulang sebanyak bobotnya (urutan stabil). _(dari komentar kode)_
- **Mengembalikan:** `AdCreative[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `creatives` | `readonly AdCreative[]` | — |
| `slot` | `string` | — |
| `now` | `number` | — |

- **Memanggil:** `filter`, `isCreativeLive`, `map`, `max`, `push`, `sort`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.pick`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `initialRotation()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdRotation.ts` baris 43–45
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `RotationState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `billboardId` | `string` | — |

- **Memanggil:** `hashString`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.pick`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `stepRotation()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdRotation.ts` baris 51–75
- **Tujuan:** Satu langkah rotasi. Mengembalikan state baru (objek baru; input tidak diubah). `isReady(id)` = gambar materi sudah ada di cache & bisa langsung dipasang. _(dari komentar kode)_
- **Mengembalikan:** `RotationState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `RotationState` | — |
| `queue` | `readonly AdCreative[]` | — |
| `now` | `number` | — |
| `intervalMs` | `number` | — |
| `isReady` | `(creativeId: string) => boolean` | — |

- **Memanggil:** `isReady`, `some`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.pick`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/AdValidator.ts`

- **Class `AdValidationError`** (baris 48–48) `extends Error`

### `isRecord()`

- **Jenis:** function
- **Lokasi:** `src/ads/AdValidator.ts` baris 50–50
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `v is Record<string, unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |

- **Memanggil:** `isArray`
- **Dipanggil oleh:** `src/ads/AdValidator.ts:validateClientConfig`, `src/ads/AdValidator.ts:validateConfigResponse`, `src/ads/AdValidator.ts:validateCreative`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `fail()`

- **Jenis:** function
- **Lokasi:** `src/ads/AdValidator.ts` baris 51–53
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `never`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `msg` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/AdValidator.ts:bool`, `src/ads/AdValidator.ts:hostname`, `src/ads/AdValidator.ts:num`, `src/ads/AdValidator.ts:validateClientConfig`, `src/ads/AdValidator.ts:validateConfigResponse`, `src/ads/AdValidator.ts:validateCreative`, `src/ads/AdValidator.ts:validateCreativeBytes`, `src/ads/AdValidator.ts:validateCreativeUrl`, `src/ads/AdValidator.ts:validateDecodedSize`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `num()`

- **Jenis:** function
- **Lokasi:** `src/ads/AdValidator.ts` baris 55–60
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |
| `name` | `string` | — |
| `min` | `number` | — |
| `max` | `number` | — |
| `fallback` | `number` | — |

- **Memanggil:** `fail`, `isFinite`
- **Dipanggil oleh:** `src/ads/AdValidator.ts:validateClientConfig`, `src/ads/AdValidator.ts:validateCreative`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `bool()`

- **Jenis:** function
- **Lokasi:** `src/ads/AdValidator.ts` baris 62–66
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |
| `name` | `string` | — |
| `fallback` | `boolean` | — |

- **Memanggil:** `fail`
- **Dipanggil oleh:** `src/ads/AdValidator.ts:validateClientConfig`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `hostname()`

- **Jenis:** function
- **Lokasi:** `src/ads/AdValidator.ts` baris 68–71
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `h` | `unknown` | — |

- **Memanggil:** `endsWith`, `fail`, `startsWith`, `test`, `toLowerCase`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `validateClientConfig()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdValidator.ts` baris 73–100
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AdClientConfig`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** `String`, `bool`, `fail`, `includes`, `isArray`, `isRecord`, `map`, `max`, `num`
- **Dipanggil oleh:** `src/ads/AdValidator.ts:validateConfigResponse`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isPrivateHost()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdValidator.ts` baris 103–111
- **Tujuan:** Alamat yang tidak boleh dihubungi (lokal / jaringan privat / metadata cloud). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `host` | `string` | — |

- **Memanggil:** `Number`, `endsWith`, `exec`, `includes`, `replace`, `startsWith`, `toLowerCase`
- **Dipanggil oleh:** `src/ads/AdValidator.ts:validateCreativeUrl`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `validateCreativeUrl()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdValidator.ts` baris 117–134
- **Tujuan:** Periksa URL gambar. `origin` = asal halaman game; `base` = alamat konfigurasi (path relatif diselesaikan terhadapnya dan hanya boleh berakhir di asal yang sama). Mengembalikan URL absolut yang aman dipakai fetch. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `url` | `unknown` | — |
| `config` | `AdClientConfig` | — |
| `origin` | `string` | — |
| `base` | `string` | `origin` |

- **Memanggil:** `fail`, `includes`, `isPrivateHost`, `toLowerCase`
- **Dipanggil oleh:** `src/ads/AdValidator.ts:validateCreative`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `aspectMatches()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdValidator.ts` baris 136–138
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `width` | `number` | — |
| `height` | `number` | — |
| `aspect` | `AdAspect` | — |

- **Memanggil:** `abs`
- **Dipanggil oleh:** `src/ads/AdValidator.ts:validateCreative`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `validateCreative()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdValidator.ts` baris 140–172
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AdCreative`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |
| `config` | `AdClientConfig` | — |
| `origin` | `string` | — |
| `base` | `string` | `origin` |

- **Memanggil:** `String`, `aspectMatches`, `f`, `fail`, `includes`, `isFinite`, `isInteger`, `isRecord`, `num`, `parse`, `round`, `test`, `time`, `validateCreativeUrl`, `where`, `wrap`
- **Dipanggil oleh:** `src/ads/AdValidator.ts:validateConfigResponse`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `validateConfigResponse()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdValidator.ts` baris 178–203
- **Tujuan:** Validasi respons konfigurasi. Materi yang tidak valid dibuang satu per satu (dilaporkan di `rejected`) supaya satu materi rusak tidak mematikan semua iklan; struktur respons yang rusak = error. _(dari komentar kode)_
- **Mengembalikan:** `{ response: AdConfigResponse; rejected: string[] }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |
| `origin` | `string` | — |
| `base` | `string` | `origin` |

- **Memanggil:** `add`, `fail`, `filter`, `has`, `isArray`, `isRecord`, `push`, `test`, `validateClientConfig`, `validateCreative`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.refresh`, `tests/ads.test.ts:valid`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isCreativeLive()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdValidator.ts` baris 206–208
- **Tujuan:** Materi boleh tampil sekarang (kampanye aktif & dalam periode). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | `AdCreative` | — |
| `now` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.available`, `src/ads/AdManager.ts:AdManager.downloadMissing`, `src/ads/AdRotation.ts:rotationQueue`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `sniffMime()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdValidator.ts` baris 211–217
- **Tujuan:** MIME dari tanda tangan file (magic bytes), atau null bila bukan PNG/JPEG/WebP. _(dari komentar kode)_
- **Mengembalikan:** `AdMime | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `bytes` | `Uint8Array` | — |

- **Memanggil:** `b`
- **Dipanggil oleh:** `src/ads/AdValidator.ts:validateCreativeBytes`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `validateCreativeBytes()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdValidator.ts` baris 220–229
- **Tujuan:** Validasi isi file hasil unduhan terhadap metadata materi & batas konfigurasi. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `bytes` | `Uint8Array` | — |
| `creative` | `AdCreative` | — |
| `config` | `AdClientConfig` | — |
| `contentType?` | `string | null` | — |

- **Memanggil:** `fail`, `min`, `sniffMime`, `split`, `toLowerCase`, `trim`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.download`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `validateDecodedSize()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdValidator.ts` baris 232–234
- **Tujuan:** Ukuran gambar setelah dibuka harus sama dengan metadata. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `width` | `number` | — |
| `height` | `number` | — |
| `creative` | `AdCreative` | — |

- **Memanggil:** `fail`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.prepare`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/AdVisibility.ts`

### `visibleRatio()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdVisibility.ts` baris 14–20
- **Tujuan:** Porsi luas `rect` yang berada di dalam `view` (0–1). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rect` | `Box` | — |
| `view` | `Box` | — |

- **Memanggil:** `max`, `min`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.update`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `meetsVisibility()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/AdVisibility.ts` baris 23–25
- **Tujuan:** Terlihat menurut ambang billboard (minRatio dari konfigurasi). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ratio` | `number` | — |
| `minRatio` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/billboard/BillboardManager.ts:BillboardManager.isVisible`, `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.update`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/adRuntime.ts`

### `adsConfigUrl()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/adRuntime.ts` baris 16–24
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `has`, `trim`
- **Dipanggil oleh:** `src/ads/adRuntime.ts:getAdManager`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `getAdManager()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/adRuntime.ts` baris 27–52
- **Tujuan:** AdManager sesi ini (dibuat & dimulai saat pertama diminta), atau null bila sistem iklan mati. _(dari komentar kode)_
- **Mengembalikan:** `AdManager | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `addEventListener`, `adsConfigUrl`, `defaultBlobStore`, `has`, `localStorageOrNull`, `notifyOnline`, `start`, `warn`
- **Dipanggil oleh:** `src/world/WorldBuilder.ts:buildWorld`
- **Event:** addEventListener `online` (baris 45)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/billboard/BillboardConfig.ts`

### `isRecord()`

- **Jenis:** function
- **Lokasi:** `src/ads/billboard/BillboardConfig.ts` baris 49–49
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `v is Record<string, unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |

- **Memanggil:** `isArray`
- **Dipanggil oleh:** `src/ads/billboard/BillboardConfig.ts:parseAdSlots`, `src/ads/billboard/BillboardConfig.ts:parseBillboardAd`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `parseAdSlots()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/BillboardConfig.ts` baris 52–65
- **Tujuan:** Validasi katalog slot; melempar error deskriptif. _(dari komentar kode)_
- **Mengembalikan:** `AdSlotDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** `add`, `has`, `includes`, `isArray`, `isRecord`, `join`, `map`, `test`, `trim`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `adSlot()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/BillboardConfig.ts` baris 69–71
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AdSlotDef | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `src/ads/billboard/BillboardConfig.ts:parseBillboardAd`, `tools/map-editor/src/actions.ts:placeBillboard`, `tools/map-editor/src/actions.ts:reshapeBillboard`, `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `defaultSlotFor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/BillboardConfig.ts` baris 74–78
- **Tujuan:** Slot bawaan untuk sebuah rasio (slot pertama dengan rasio itu). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `aspect` | `AdAspect` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `src/ads/billboard/BillboardConfig.ts:defaultAdConfig`, `tools/map-editor/src/actions.ts:placeBillboard`, `tools/map-editor/src/actions.ts:reshapeBillboard`, `tools/map-editor/src/model.ts:looseAd`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `slotsFor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/BillboardConfig.ts` baris 80–82
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AdSlotDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `aspect` | `AdAspect` | — |

- **Memanggil:** `filter`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `defaultAdConfig()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/BillboardConfig.ts` baris 84–86
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `BillboardAdConfig`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `aspect` | `AdAspect` | — |

- **Memanggil:** `defaultSlotFor`
- **Dipanggil oleh:** `src/ads/billboard/BillboardConfig.ts:parseBillboardAd`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `parseBillboardAd()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/BillboardConfig.ts` baris 92–118
- **Tujuan:** Baca blok `ad` mentah. `raw` undefined → konfigurasi bawaan. Melempar Error dengan pesan Indonesia (diawali `where`) bila data tidak valid: slot tak dikenal, rasio slot tidak cocok, nilai di luar batas. _(dari komentar kode)_
- **Mengembalikan:** `BillboardAdConfig`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |
| `aspect` | `AdAspect` | — |
| `where` | `string` | — |

- **Memanggil:** `adSlot`, `defaultAdConfig`, `includes`, `isFinite`, `isRecord`, `keys`, `test`
- **Dipanggil oleh:** `src/world/MapData.ts:parseMapData`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `serializeAd()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/BillboardConfig.ts` baris 121–123
- **Tujuan:** Bentuk JSON lengkap (urutan kunci tetap) untuk disimpan editor. _(dari komentar kode)_
- **Mengembalikan:** `Record<string, unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | `BillboardAdConfig` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/model.ts:toRaw`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/billboard/BillboardManager.ts`

- **Class `BillboardManager`** (baris 62–100)

### `toRecord()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/BillboardManager.ts` baris 36–53
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `BillboardRecord`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mapId` | `string` | — |
| `o` | `MapObjectData` | — |

- **Memanggil:** `billboardInfo`, `objectType`, `placeholderFor`
- **Dipanggil oleh:** `src/ads/billboard/BillboardManager.ts:collectBillboards`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `collectBillboards()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/BillboardManager.ts` baris 56–60
- **Tujuan:** Billboard yang tampil di peta (memperhitungkan objek yang hanya muncul setelah upgrade). _(dari komentar kode)_
- **Mengembalikan:** `BillboardRecord[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `MapData` | — |
| `owned` | `readonly string[]` | `[]` |

- **Memanggil:** `activeObjects`, `filter`, `isBillboardType`, `map`, `toRecord`
- **Dipanggil oleh:** `src/ads/billboard/BillboardManager.ts:BillboardManager.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BillboardManager.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ads/billboard/BillboardManager.ts` baris 67–70
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `MapData` | — |
| `owned` | `readonly string[]` | `[]` |

- **Memanggil:** `collectBillboards`, `set`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BillboardManager.list()`

- **Jenis:** method
- **Lokasi:** `src/ads/billboard/BillboardManager.ts` baris 72–74
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `readonly BillboardRecord[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BillboardManager.get()`

- **Jenis:** method
- **Lokasi:** `src/ads/billboard/BillboardManager.ts` baris 76–78
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `BillboardRecord | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BillboardManager.effectiveQuality()`

- **Jenis:** method
- **Lokasi:** `src/ads/billboard/BillboardManager.ts` baris 81–84
- **Tujuan:** Resolusi tekstur area iklan yang dipakai: auto mengikuti mode hemat baterai. _(dari komentar kode)_
- **Mengembalikan:** `'full' | 'low'`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `lowPower` | `boolean` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.place (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BillboardManager.setVisibleRatio()`

- **Jenis:** method
- **Lokasi:** `src/ads/billboard/BillboardManager.ts` baris 87–89
- **Tujuan:** Catat porsi area iklan yang terlihat (dari BillboardRenderer). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `ratio` | `number` | — |

- **Memanggil:** `set`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BillboardManager.visibleRatio()`

- **Jenis:** method
- **Lokasi:** `src/ads/billboard/BillboardManager.ts` baris 91–93
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** `src/ads/billboard/BillboardManager.ts:BillboardManager.isVisible (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BillboardManager.isVisible()`

- **Jenis:** method
- **Lokasi:** `src/ads/billboard/BillboardManager.ts` baris 96–99
- **Tujuan:** Terlihat menurut ambang visibility.minRatio billboard itu. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `get`, `meetsVisibility`, `visibleRatio`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/billboard/BillboardRenderer.ts`

- **Class `BillboardRenderer`** (baris 100–199)

### `acquire()`

- **Jenis:** function
- **Lokasi:** `src/ads/billboard/BillboardRenderer.ts` baris 44–46
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |

- **Memanggil:** `get`, `set`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.place`, `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.syncCreative`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `release()`

- **Jenis:** function
- **Lokasi:** `src/ads/billboard/BillboardRenderer.ts` baris 48–56
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `textures` | `Phaser.Textures.TextureManager` | — |
| `key` | `string` | — |

- **Memanggil:** `delete`, `exists`, `get`, `remove`, `set`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.destroy`, `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.syncCreative`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `readArtPixels()`

- **Jenis:** function
- **Lokasi:** `src/ads/billboard/BillboardRenderer.ts` baris 59–71
- **Tujuan:** Baca piksel sumber (frame atlas) ke buffer RGBA. _(dari komentar kode)_
- **Mengembalikan:** `RgbaImage | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `textures` | `Phaser.Textures.TextureManager` | — |
| `artKey` | `string` | — |

- **Memanggil:** `createElement`, `drawImage`, `getArtInfo`, `getContext`, `getFrame`, `getImageData`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:surfaceTexture`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `surfaceTexture()`

- **Jenis:** function
- **Lokasi:** `src/ads/billboard/BillboardRenderer.ts` baris 74–79
- **Tujuan:** Buat (atau pakai ulang) tekstur area iklan dari placeholder atlas. _(dari komentar kode)_
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `textures` | `Phaser.Textures.TextureManager` | — |
| `sourceKey` | `string` | — |
| `surface` | `AdSurface` | — |
| `quality` | `'full' | 'low'` | — |

- **Memanggil:** `exists`, `imageTexture`, `readArtPixels`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.place`, `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.syncCreative`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `imageTexture()`

- **Jenis:** function
- **Lokasi:** `src/ads/billboard/BillboardRenderer.ts` baris 82–98
- **Tujuan:** Tekstur dari gambar RGBA ukuran area iklan (placeholder atau materi iklan yang sudah diperkecil). _(dari komentar kode)_
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `textures` | `Phaser.Textures.TextureManager` | — |
| `key` | `string` | — |
| `src` | `RgbaImage` | — |
| `surface` | `AdSurface` | — |
| `quality` | `'full' | 'low'` | — |

- **Memanggil:** `createCanvas`, `createImageData`, `exists`, `getContext`, `halveNearest`, `putImageData`, `refresh`, `set`, `shearRgba`, `warn`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.syncCreative`, `src/ads/billboard/BillboardRenderer.ts:surfaceTexture`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `BillboardRenderer.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ads/billboard/BillboardRenderer.ts` baris 105–114
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |
| `manager` | `BillboardManager` | — |
| `ads` | `AdManager | null` | `null` |

- **Memanggil:** `filter`, `list`, `map`, `place`, `reportPlacements`, `setNeededSlots`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BillboardRenderer.place()`

- **Jenis:** method (private)
- **Lokasi:** `src/ads/billboard/BillboardRenderer.ts` baris 116–136
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rec` | `BillboardRecord` | — |

- **Memanggil:** `acquire`, `effectiveQuality`, `getArtInfo`, `hasArt`, `image`, `objectDepth`, `objectTextureKey`, `objectType`, `push`, `setDepth`, `setOrigin`, `setScale`, `surfaceTexture`, `tileToWorld`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BillboardRenderer.update()`

- **Jenis:** method
- **Lokasi:** `src/ads/billboard/BillboardRenderer.ts` baris 139–160
- **Tujuan:** Panggil dari update() scene. Ringan: pemeriksaan kamera & rotasi dibatasi 5× per detik. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `camera` | `Phaser.Cameras.Scene2D.Camera` | — |
| `time` | `number` | — |

- **Memanggil:** `isDemo`, `isOffline`, `meetsVisibility`, `min`, `now`, `setVisible`, `setVisibleRatio`, `syncCreative`, `visibility`, `visibleRatio`, `warn`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BillboardRenderer.syncCreative()`

- **Jenis:** method (private)
- **Lokasi:** `src/ads/billboard/BillboardRenderer.ts` baris 163–180
- **Tujuan:** Tukar isi area iklan ke materi pilihan AdRotation (hanya bila gambarnya sudah siap). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `Placed` | — |
| `_time` | `number` | — |

- **Memanggil:** `acquire`, `imageTexture`, `isDemo`, `isOffline`, `now`, `pick`, `release`, `rendered`, `setTexture`, `surfaceTexture`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BillboardRenderer.states()`

- **Jenis:** method
- **Lokasi:** `src/ads/billboard/BillboardRenderer.ts` baris 183–185
- **Tujuan:** Isi tiap billboard saat ini (debug & test): materi iklan atau null = placeholder. _(dari komentar kode)_
- **Mengembalikan:** `{ id: string; creativeId: string | null; visible: boolean }[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `map`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BillboardRenderer.count()`

- **Jenis:** method
- **Lokasi:** `src/ads/billboard/BillboardRenderer.ts` baris 188–190
- **Tujuan:** Jumlah area iklan yang sedang digambar (untuk panel debug & test). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BillboardRenderer.destroy()`

- **Jenis:** method
- **Lokasi:** `src/ads/billboard/BillboardRenderer.ts` baris 192–198
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `destroy`, `release`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/billboard/billboardTypes.ts`

### `isBillboardType()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/billboardTypes.ts` baris 62–64
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `type` | `string` | — |

- **Memanggil:** `has`
- **Dipanggil oleh:** `src/ads/billboard/BillboardManager.ts:collectBillboards`, `src/ads/billboard/placement.ts:billboardPlacementIssues`, `src/world/MapData.ts:parseMapData`, `tests/billboards.test.ts:billboardsOf`, `tools/map-editor/src/actions.ts:duplicateSelection`, `tools/map-editor/src/art.ts:billboardSurface`, `tools/map-editor/src/model.ts:fromRaw`, `tools/map-editor/src/panels.ts:objectPanel`, `tools/map-editor/src/panels.ts:selectionPanel`, `tools/map-editor/src/validate.ts:collectBillboardIds`, `tools/map-editor/src/validate.ts:validateMap`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `billboardInfo()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/billboardTypes.ts` baris 66–70
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `BillboardTypeInfo`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `type` | `string` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** `src/ads/billboard/BillboardManager.ts:toRecord`, `src/ads/billboard/placement.ts:depthOrderOk`, `src/world/MapData.ts:parseMapData`, `tools/map-editor/src/actions.ts:placeBillboard`, `tools/map-editor/src/actions.ts:reshapeBillboard`, `tools/map-editor/src/art.ts:billboardSurface`, `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`, `tools/map-editor/src/model.ts:looseAd`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `sizesFor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/billboardTypes.ts` baris 73–75
- **Tujuan:** Ukuran yang tersedia untuk sebuah jenis (urutan = urutan tampil di editor). _(dari komentar kode)_
- **Mengembalikan:** `BillboardSize[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `BillboardKind` | — |

- **Memanggil:** `filter`, `map`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:currentBillboardType`, `tools/map-editor/src/actions.ts:reshapeBillboard`, `tools/map-editor/src/billboardPanel.ts:billboardDetails`, `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `billboardTypeId()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/billboardTypes.ts` baris 78–81
- **Tujuan:** Id jenis objek dari kombinasi jenis + ukuran + arah, atau null jika kombinasinya tidak ada. _(dari komentar kode)_
- **Mengembalikan:** `ObjectTypeId | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `BillboardKind` | — |
| `size` | `BillboardSize` | — |
| `axis` | `BillboardAxis` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:currentBillboardType`, `tools/map-editor/src/actions.ts:reshapeBillboard`, `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `axisForFacing()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/billboardTypes.ts` baris 83–85
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `BillboardAxis`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `facing` | `BillboardFacing` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `tools/map-editor/src/actions.ts:currentBillboardType`, `tools/map-editor/src/actions.ts:reshapeBillboard`, `tools/map-editor/src/billboardPanel.ts:billboardToolPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `surfaceSizes()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/billboardTypes.ts` baris 88–92
- **Tujuan:** Semua ukuran area iklan yang dipakai (untuk placeholder & test). _(dari komentar kode)_
- **Mengembalikan:** `{ w: number; h: number }[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `set`, `values`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/billboard/placement.ts`

### `footOf()`

- **Jenis:** function
- **Lokasi:** `src/ads/billboard/placement.ts` baris 36–39
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Foot`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `MapObjectData` | — |

- **Memanggil:** `objectType`
- **Dipanggil oleh:** `src/ads/billboard/placement.ts:billboardPlacementIssues`, `src/ads/billboard/placement.ts:depthOrderOk`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `overlap()`

- **Jenis:** function
- **Lokasi:** `src/ads/billboard/placement.ts` baris 41–41
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `Foot` | — |
| `b` | `Foot` | — |
| `pad` | _(disimpulkan)_ | `0` |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/billboard/placement.ts:billboardPlacementIssues`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `inside()`

- **Jenis:** function
- **Lokasi:** `src/ads/billboard/placement.ts` baris 42–42
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `f` | `Foot` | — |
| `p` | `Point` | — |
| `pad` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/billboard/placement.ts:billboardPlacementIssues`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `customerSamples()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/placement.ts` baris 45–64
- **Tujuan:** Titik-titik di sepanjang semua jalur pelanggan (jalur datang, jalur kursi, kursi, antrean, pintu masuk). _(dari komentar kode)_
- **Mengembalikan:** `Point[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `MapData` | — |

- **Memanggil:** `ceil`, `hypot`, `push`, `walk`
- **Dipanggil oleh:** `src/ads/billboard/placement.ts:billboardPlacementIssues`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `depthOrderOk()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/placement.ts` baris 70–87
- **Tujuan:** Urutan gambar karakter di titik p terhadap billboard benar? null = tidak tumpang-tindih di layar (urutan tidak berpengaruh). Karakter memakai depth (x + y); billboard memakai titik tengah alasnya. _(dari komentar kode)_
- **Mengembalikan:** `boolean | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `MapObjectData` | — |
| `p` | `Point` | — |

- **Memanggil:** `billboardInfo`, `footOf`
- **Dipanggil oleh:** `src/ads/billboard/placement.ts:billboardPlacementIssues`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `billboardPlacementIssues()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/placement.ts` baris 89–117
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `PlacementIssue[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `MapData` | — |

- **Memanggil:** `add`, `cartCenter`, `ceil`, `customerSamples`, `depthOrderOk`, `filter`, `floor`, `footOf`, `hypot`, `inside`, `isBillboardType`, `objectType`, `overlap`, `push`, `some`, `terrainAt`, `toFixed`
- **Dipanggil oleh:** `tools/map-editor/src/billboardPanel.ts:issuesFor`, `tools/map-editor/src/validate.ts:validateMap`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/billboard/shear.ts`

### `shearOffset()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/shear.ts` baris 29–31
- **Tujuan:** Turunnya kolom j (piksel) untuk area selebar w. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `j` | `number` | — |
| `w` | `number` | — |
| `skew` | `ShearSkew` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/billboard/shear.ts:shearRgba`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `shearedHeight()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/shear.ts` baris 34–36
- **Tujuan:** Tinggi kotak pembatas setelah digeser. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `w` | `number` | — |
| `h` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/billboard/shear.ts:shearRgba`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `shearRgba()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/shear.ts` baris 39–55
- **Tujuan:** Geser gambar w×h → (w × shearedHeight). Piksel di luar area tetap transparan. _(dari komentar kode)_
- **Mengembalikan:** `RgbaImage`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `src` | `RgbaImage` | — |
| `skew` | `ShearSkew` | — |

- **Memanggil:** `shearOffset`, `shearedHeight`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:imageTexture`, `tools/map-editor/src/art.ts:billboardSurface`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `halveNearest()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/shear.ts` baris 61–73
- **Tujuan:** Perkecil ½ dengan mengambil piksel kiri-atas tiap blok 2×2 (tanpa rata-rata → warna tetap dari palet). Dipakai untuk kualitas "low": tekstur ¼ ukuran, tampil dengan piksel 2× lebih besar. _(dari komentar kode)_
- **Mengembalikan:** `RgbaImage`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `src` | `RgbaImage` | — |

- **Memanggil:** `max`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:imageTexture`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isAdSurface()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/billboard/shear.ts` baris 76–81
- **Tujuan:** Validasi bentuk metadata adSurface dari atlas. _(dari komentar kode)_
- **Mengembalikan:** `v is AdSurface`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |

- **Memanggil:** `int`, `isInteger`
- **Dipanggil oleh:** `src/graphics/assets/atlas.ts:validateAtlas`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ads/imageScale.ts`

### `downsampleArea()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ads/imageScale.ts` baris 10–49
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `RgbaImage`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `src` | `RgbaImage` | — |
| `w` | `number` | — |
| `h` | `number` | — |

- **Memanggil:** `ceil`, `floor`, `max`, `min`, `round`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.prepare`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

