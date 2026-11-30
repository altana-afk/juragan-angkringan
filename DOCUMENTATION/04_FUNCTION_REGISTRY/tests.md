# Function & Class Registry — tests — pengujian otomatis

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `tests/adminDashboard.test.ts`

### `sources()`

- **Jenis:** function
- **Lokasi:** `tests/adminDashboard.test.ts` baris 13–15
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dir` | _(disimpulkan)_ | `SRC` |

- **Memanggil:** `endsWith`, `flatMap`, `isDirectory`, `join`, `readdirSync`, `sources`
- **Dipanggil oleh:** `tests/adminDashboard.test.ts:keys`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `keys()`

- **Jenis:** function
- **Lokasi:** `tests/adminDashboard.test.ts` baris 18–26
- **Tujuan:** Semua teks di dalam t('…') pada kode dashboard. _(dari komentar kode)_
- **Mengembalikan:** `string[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `add`, `endsWith`, `matchAll`, `readFileSync`, `replace`, `sources`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/ads.test.ts`

- **Class `FakeSource`** (baris 255–273) `implements AdSource` — ------------------------------------------------------------------ AdManager end-to-end (tanpa browser)

### `creative()`

- **Jenis:** function
- **Lokasi:** `tests/ads.test.ts` baris 32–50
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Record<string, unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `over` | `Partial<Record<string, unknown>>` | `{}` |

- **Memanggil:** —
- **Dipanggil oleh:** `tests/ads.test.ts:valid`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `valid()`

- **Jenis:** function
- **Lokasi:** `tests/ads.test.ts` baris 52–53
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AdCreative`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `over` | `Partial<Record<string, unknown>>` | `{}` |

- **Memanggil:** `creative`, `validateConfigResponse`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `FakeSource.fetchConfig()`

- **Jenis:** method (async)
- **Lokasi:** `tests/ads.test.ts` baris 261–265
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<unknown>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `FakeSource.fetchCreative()`

- **Jenis:** method (async)
- **Lokasi:** `tests/ads.test.ts` baris 266–272
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<{ bytes: Uint8Array; contentType: string | null }>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | `AdCreative` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `harness()`

- **Jenis:** function
- **Lokasi:** `tests/ads.test.ts` baris 275–311
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `storage` | _(disimpulkan)_ | `new MemoryStorage()` |
| `blobs` | _(disimpulkan)_ | `new MemoryBlobStore()` |

- **Memanggil:** `fill`, `flush`, `fn`, `push`, `resolve`, `setTimeout`, `sort`, `splice`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `cfgResponse()`

- **Jenis:** function
- **Lokasi:** `tests/ads.test.ts` baris 313–317
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `creatives` | `Record<string, unknown>[]` | — |
| `config` | `Record<string, unknown>` | `{}` |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/adsServer.test.ts`

### `start()`

- **Jenis:** function
- **Lokasi:** `tests/adsServer.test.ts` baris 26–50
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `over` | `Partial<Parameters<typeof createAdsApp>[0]>` | `{}` |

- **Memanggil:** `address`, `createAdsApp`, `join`, `listen`, `mkdtempSync`, `resolve`, `tmpdir`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `call()`

- **Jenis:** function (async)
- **Lokasi:** `tests/adsServer.test.ts` baris 52–66
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<{ status: number; json: Record<string, unknown>; headers: Headers }>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `method` | `string` | — |
| `path` | `string` | — |
| `body?` | `unknown` | — |
| `headers` | `Record<string, string>` | `{}` |

- **Memanggil:** `fetch`, `parse`, `stringify`, `text`
- **Dipanggil oleh:** `tests/adsServer.test.ts:login`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `login()`

- **Jenis:** function (async)
- **Lokasi:** `tests/adsServer.test.ts` baris 68–72
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<Record<string, string>>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `user` | _(disimpulkan)_ | `'admin'` |
| `password` | _(disimpulkan)_ | `'sandi-admin-uji-123'` |

- **Memanggil:** `call`, `expect`, `toBe`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/assets.test.ts`

### `atlas()`

- **Jenis:** function
- **Lokasi:** `tests/assets.test.ts` baris 25–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AtlasDoc`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `g` | `string` | — |

- **Memanggil:** `join`, `parse`, `readFileSync`, `validateAtlas`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `image()`

- **Jenis:** function
- **Lokasi:** `tests/assets.test.ts` baris 26–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `g` | `string` | — |

- **Memanggil:** `decodePng`, `join`, `readFileSync`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `hex()`

- **Jenis:** function
- **Lokasi:** `tests/assets.test.ts` baris 30–30
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `number` | — |
| `g` | `number` | — |
| `b` | `number` | — |

- **Memanggil:** `join`, `map`, `padStart`, `toString`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/billboards.test.ts`

### `rawMap()`

- **Jenis:** function
- **Lokasi:** `tests/billboards.test.ts` baris 35–35
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Record<string, unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `join`, `parse`, `readFileSync`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `billboardsOf()`

- **Jenis:** function
- **Lokasi:** `tests/billboards.test.ts` baris 36–36
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `MapObjectData[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `m` | `MapData` | — |

- **Memanggil:** `filter`, `isBillboardType`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/branchLocation.test.ts`

### `rich()`

- **Jenis:** function
- **Lokasi:** `tests/branchLocation.test.ts` baris 9–16
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `createInitialState`, `push`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `code()`

- **Jenis:** function
- **Lokasi:** `tests/branchLocation.test.ts` baris 18–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `fn` | `() => unknown` | — |

- **Memanggil:** `fn`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/branchOnline.test.ts`

### `setup()`

- **Jenis:** function
- **Lokasi:** `tests/branchOnline.test.ts` baris 14–28
- **Tujuan:** Toko utama + 1 cabang buka berkaryawan, stok cabang `branchQty` per menu. _(dari komentar kode)_
- **Mengembalikan:** `GameState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `branchQty` | _(disimpulkan)_ | `20` |
| `mainQty` | _(disimpulkan)_ | `0` |
| `mode` | `'ojol' | 'kurir'` | `'ojol'` |

- **Memanggil:** `addStock`, `createInitialState`, `hireStaff`, `openBranch`, `push`, `shipToBranch`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `order()`

- **Jenis:** function
- **Lokasi:** `tests/branchOnline.test.ts` baris 30–39
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `OnlineOrder`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `GameState` | — |
| `km` | _(disimpulkan)_ | `1` |

- **Memanggil:** `createOrder`, `push`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `run()`

- **Jenis:** function
- **Lokasi:** `tests/branchOnline.test.ts` baris 41–47
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `GameState` | — |
| `minutes` | `number` | — |

- **Memanggil:** `tickOnline`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/branches.test.ts`

### `rich()`

- **Jenis:** function
- **Lokasi:** `tests/branches.test.ts` baris 14–22
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `level` | _(disimpulkan)_ | `4` |
| `pop` | _(disimpulkan)_ | `80` |

- **Memanggil:** `createInitialState`, `push`, `slice`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `stocked()`

- **Jenis:** function
- **Lokasi:** `tests/branches.test.ts` baris 24–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `GameState` | — |
| `qty` | _(disimpulkan)_ | `60` |

- **Memanggil:** `addStock`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `throwsRule()`

- **Jenis:** function
- **Lokasi:** `tests/branches.test.ts` baris 28–37
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `fn` | `() => unknown` | — |
| `code` | `string` | — |

- **Memanggil:** `expect`, `fn`, `toBe`, `toBeInstanceOf`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/challenges.test.ts`

### `selling()`

- **Jenis:** function
- **Lokasi:** `tests/challenges.test.ts` baris 46–57
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `day` | _(disimpulkan)_ | `10` |
| `popularity` | _(disimpulkan)_ | `50` |
| `revenueYesterday` | _(disimpulkan)_ | `200_000` |

- **Memanggil:** `addStock`, `createInitialState`, `push`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `totalProducts()`

- **Jenis:** function
- **Lokasi:** `tests/challenges.test.ts` baris 59–59
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `GameState` | — |

- **Memanggil:** `reduce`, `totalQty`, `values`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/cooking.test.ts`

### `stocked()`

- **Jenis:** function
- **Lokasi:** `tests/cooking.test.ts` baris 9–13
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `applyPurchase`, `createInitialState`, `map`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/e2e/admin_server.ts`

### `post()`

- **Jenis:** function (async)
- **Lokasi:** `tests/e2e/admin_server.ts` baris 43–46
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `base` | `string` | — |
| `path` | `string` | — |
| `body` | `unknown` | — |

- **Memanggil:** `fetch`, `stringify`, `text`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/economy.test.ts`

### `fresh()`

- **Jenis:** function
- **Lokasi:** `tests/economy.test.ts` baris 8–8
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `createInitialState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/gameStore.test.ts`

### `setup()`

- **Jenis:** function
- **Lokasi:** `tests/gameStore.test.ts` baris 10–16
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `on`, `push`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `state:changed` (baris 14)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/helpers/bot.ts`

### `runBot()`

- **Jenis:** function · diekspor
- **Lokasi:** `tests/helpers/bot.ts` baris 43–148
- **Tujuan:** Pemain bot sederhana: belanja & masak sesuai perkiraan, jualan, tutup, kadang upgrade. _(dari komentar kode)_
- **Mengembalikan:** `{ ctx: GameContext; log: BotDay[] }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `days` | `number` | — |
| `opts` | `BotOptions` | `{}` |

- **Memanggil:** `activeAnchors`, `advance`, `arrivalChancePerMinute`, `buyIngredients`, `buyUpgrade`, `ceil`, `challengeArrive`, `challengeCat`, `customerWalkedAway`, `entries`, `filter`, `finishSelling`, `floor`, `forEach`, `get`, `getMap`, `ingredient`, `map`, `max`, `maxPortionsOf`, `maxPortionsPerOrder`, `min`, `modifiersOf`, `odgjLeaves`, `ormasPay`, `prepare`, `push`, `recipe`, `round`, `scare`, `serveCustomer`, `set`, `setClock`, `setPrice`, `slice`, `some`, `startNewGame`, `startNextDay`, `startSelling`, `storageCapacity` … (+4)
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `maxPortionsOf()`

- **Jenis:** function
- **Lokasi:** `tests/helpers/bot.ts` baris 150–155
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `recipeId` | `string` | — |

- **Memanggil:** `entries`, `floor`, `get`, `isFinite`, `min`, `recipe`, `totalQty`
- **Dipanggil oleh:** `tests/helpers/bot.ts:runBot`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/i18n.test.ts`

### `tsFiles()`

- **Jenis:** function
- **Lokasi:** `tests/i18n.test.ts` baris 11–17
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dir` | `string` | — |

- **Memanggil:** `endsWith`, `flatMap`, `isDirectory`, `join`, `readdirSync`, `statSync`, `tsFiles`
- **Dipanggil oleh:** `tests/i18n.test.ts:sourceKeys`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `sourceKeys()`

- **Jenis:** function
- **Lokasi:** `tests/i18n.test.ts` baris 20–32
- **Tujuan:** Semua kunci `tr('…')` dan `trc('konteks', '…')` di kode game (teks literal). _(dari komentar kode)_
- **Mengembalikan:** `Map<string, string>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `has`, `map`, `matchAll`, `parse`, `readFileSync`, `relative`, `replace`, `set`, `tsFiles`, `unescape`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `placeholders()`

- **Jenis:** function
- **Lokasi:** `tests/i18n.test.ts` baris 34–34
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `string` | — |

- **Memanggil:** `join`, `map`, `matchAll`, `sort`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `isTextKey()`

- **Jenis:** function
- **Lokasi:** `tests/i18n.test.ts` baris 126–126
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `k` | `string` | — |
| `v` | `J` | — |

- **Memanggil:** `has`, `isRec`
- **Dipanggil oleh:** `tests/i18n.test.ts:compare`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `isRec()`

- **Jenis:** function
- **Lokasi:** `tests/i18n.test.ts` baris 133–133
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `v is Record<string, J>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `J` | — |

- **Memanggil:** `isArray`
- **Dipanggil oleh:** `tests/i18n.test.ts:compare`, `tests/i18n.test.ts:hasText`, `tests/i18n.test.ts:isTextKey`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `hasText()`

- **Jenis:** function
- **Lokasi:** `tests/i18n.test.ts` baris 135–135
- **Tujuan:** Ada teks (string tidak kosong) di dalam nilai ini? Objek angka seperti `effects` upgrade bukan teks. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `J` | — |

- **Memanggil:** `isArray`, `isRec`, `some`, `trim`, `values`
- **Dipanggil oleh:** `tests/i18n.test.ts:compare`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `compare()`

- **Jenis:** function
- **Lokasi:** `tests/i18n.test.ts` baris 138–169
- **Tujuan:** Kumpulkan jalur teks di data dasar yang belum ada di tumpangan, dan id tumpangan yang tidak dikenal. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `base` | `J` | — |
| `over` | `J` | — |
| `path` | `string` | — |
| `inText` | `boolean` | — |
| `problems` | `string[]` | — |

- **Memanggil:** `String`, `compare`, `entries`, `every`, `find`, `forEach`, `has`, `hasText`, `isArray`, `isRec`, `isTextKey`, `keys`, `map`, `push`, `some`, `trim`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/life.test.ts`

### `setup()`

- **Jenis:** function
- **Lokasi:** `tests/life.test.ts` baris 17–22
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mapId` | _(disimpulkan)_ | `'main-street'` |
| `owned` | `string[]` | `[]` |

- **Memanggil:** `activeObjects`, `buildNavGrid`, `getMap`, `vendorStations`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `run()`

- **Jenis:** function
- **Lokasi:** `tests/life.test.ts` baris 24–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `brain` | `VendorBrain` | — |
| `seconds` | `number` | — |
| `busy` | _(disimpulkan)_ | `false` |
| `clock` | _(disimpulkan)_ | `20 * 60` |
| `step` | _(disimpulkan)_ | `0.05` |

- **Memanggil:** `update`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/mapData.test.ts`

### `tinyMap()`

- **Jenis:** function
- **Lokasi:** `tests/mapData.test.ts` baris 6–15
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/mapEditor.test.ts`

### `raw()`

- **Jenis:** function
- **Lokasi:** `tests/mapEditor.test.ts` baris 13–13
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `unknown`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `file` | `string` | — |

- **Memanggil:** `parse`, `readFileSync`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/npc.test.ts`

### `ctx()`

- **Jenis:** function
- **Lokasi:** `tests/npc.test.ts` baris 13–16
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `NpcContext`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `over` | `Partial<NpcContext>` | `{}` |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `state()`

- **Jenis:** function
- **Lokasi:** `tests/npc.test.ts` baris 17–21
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `createInitialState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `res()`

- **Jenis:** function
- **Lokasi:** `tests/npc.test.ts` baris 22–22
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `residentDef`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/onlineOrders.test.ts`

### `selling()`

- **Jenis:** function
- **Lokasi:** `tests/onlineOrders.test.ts` baris 26–33
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mode` | `'kurir' | 'ojol' | null` | `'ojol'` |
| `stock` | _(disimpulkan)_ | `40` |

- **Memanggil:** `addStock`, `createInitialState`, `setDeliveryMode`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `addOrder()`

- **Jenis:** function
- **Lokasi:** `tests/onlineOrders.test.ts` baris 36–45
- **Tujuan:** Tambah pesanan buatan tangan (1 nasi goreng + 1 es teh) yang menunggu jawaban. _(dari komentar kode)_
- **Mengembalikan:** `OnlineOrder`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `GameState` | — |
| `km` | _(disimpulkan)_ | `1` |
| `note` | `OnlineOrder['note']` | `null` |

- **Memanggil:** `createOrder`, `push`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `run()`

- **Jenis:** function
- **Lokasi:** `tests/onlineOrders.test.ts` baris 48–54
- **Tujuan:** Jalankan menit demi menit (tanpa pesanan baru). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `GameState` | — |
| `minutes` | `number` | — |

- **Memanggil:** `tickOnline`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/onlinePrices.test.ts`

### `selling()`

- **Jenis:** function
- **Lokasi:** `tests/onlinePrices.test.ts` baris 10–17
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `addStock`, `createInitialState`, `setDeliveryMode`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/pixelCanvas.test.ts`

### `diamond()`

- **Jenis:** function
- **Lokasi:** `tests/pixelCanvas.test.ts` baris 4–9
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ox` | `number` | — |
| `oy` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/progression.test.ts`

### `rich()`

- **Jenis:** function
- **Lokasi:** `tests/progression.test.ts` baris 21–27
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `createInitialState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/sales.test.ts`

### `plan()`

- **Jenis:** function
- **Lokasi:** `tests/sales.test.ts` baris 19–19
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `wants` | `string[]` | — |
| `budget` | _(disimpulkan)_ | `100_000` |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `withProducts()`

- **Jenis:** function
- **Lokasi:** `tests/sales.test.ts` baris 21–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `stock` | `Record<string, number>` | — |

- **Memanggil:** `addStock`, `createInitialState`, `entries`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/seating.test.ts`

### `dot()`

- **Jenis:** function
- **Lokasi:** `tests/seating.test.ts` baris 12–12
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `f` | `Facing` | — |
| `dx` | `number` | — |
| `dy` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/story.test.ts`

### `nextDay()`

- **Jenis:** function
- **Lokasi:** `tests/story.test.ts` baris 31–35
- **Tujuan:** Majukan hari seperti startNextDay (tanpa ekonomi). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `GameState` | — |

- **Memanggil:** `refreshStory`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `attentiveDay()`

- **Jenis:** function
- **Lokasi:** `tests/story.test.ts` baris 38–45
- **Tujuan:** Pemain rajin: semua pelanggan bernama dilayani dengan baik & diajak ngobrol. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `GameState` | — |

- **Memanggil:** `applyNamedService`, `applyTalk`, `find`, `namedArrived`, `planVisits`, `refreshStory`, `talkContent`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `neglectfulDay()`

- **Jenis:** function
- **Lokasi:** `tests/story.test.ts` baris 48–51
- **Tujuan:** Pemain cuek: pelanggan bernama mampir (kabar masuk log) tapi tidak pernah diajak ngobrol. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `GameState` | — |

- **Memanggil:** `namedArrived`, `planVisits`, `refreshStory`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/v08.test.ts`

### `prep()`

- **Jenis:** function
- **Lokasi:** `tests/v08.test.ts` baris 21–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `createInitialState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/v09.test.ts`

### `at()`

- **Jenis:** function
- **Lokasi:** `tests/v09.test.ts` baris 18–23
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mapId` | `string` | — |
| `day` | _(disimpulkan)_ | `2` |

- **Memanggil:** `createInitialState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `tests/v10.test.ts`

### `rich()`

- **Jenis:** function
- **Lokasi:** `tests/v10.test.ts` baris 18–24
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `createInitialState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

