# Function & Class Registry — server/ads — backend iklan

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `server/ads/app.ts`

- **Class `HttpError`** (baris 51–57) `extends Error`

### `HttpError.constructor()`

- **Jenis:** constructor
- **Lokasi:** `server/ads/app.ts` baris 53–56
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

### `withTimeout()`

- **Jenis:** function
- **Lokasi:** `server/ads/app.ts` baris 78–83
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<T>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `Promise<T>` | — |
| `ms` | `number` | — |
| `what` | `string` | — |

- **Memanggil:** `clearTimeout`, `reject`, `resolve`, `setTimeout`, `then`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `readJson()`

- **Jenis:** function (async)
- **Lokasi:** `server/ads/app.ts` baris 85–102
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `req` | `IncomingMessage` | — |

- **Memanggil:** `Number`, `concat`, `isFinite`, `parse`, `push`, `split`, `toString`, `trim`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `createAdsApp()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/app.ts` baris 111–682
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AdsApp`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `opts` | `AdsServerOptions` | — |

- **Memanggil:** `Boolean`, `String`, `abs`, `activeAdapter`, `add`, `auth`, `baseHeaders`, `bool`, `byteLength`, `catch`, `clientIp`, `close`, `closeAllConnections`, `createServer`, `day`, `decodeURIComponent`, `dispose`, `ecpmOf`, `encryptSecret`, `end`, `exec`, `extname`, `filter`, `find`, `get`, `getCreative`, `getProviderStatus`, `group`, `handler`, `has`, `includes`, `initProviders`, `initialize`, `int`, `isActive`, `isArray`, `isHttps`, `key`, `liveCreatives`, `log` … (+48)
- **Dipanggil oleh:** `tests/adsServer.test.ts:start`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `server/ads/dashboard/src/api.ts`

- **Class `ApiError`** (baris 14–20) `extends Error`

### `ApiError.constructor()`

- **Jenis:** constructor
- **Lokasi:** `server/ads/dashboard/src/api.ts` baris 16–19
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

### `getSession()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/api.ts` baris 25–38
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Session | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`, `now`, `parse`, `removeItem`
- **Dipanggil oleh:** `server/ads/dashboard/src/api.ts:api`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `clearSession()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/api.ts` baris 40–46
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `removeItem`
- **Dipanggil oleh:** `server/ads/dashboard/src/api.ts:api`, `server/ads/dashboard/src/main.ts:showApp`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `request()`

- **Jenis:** function (async)
- **Lokasi:** `server/ads/dashboard/src/api.ts` baris 48–79
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<T>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `method` | `string` | — |
| `path` | `string` | — |
| `body` | `unknown` | — |
| `token` | `string | null` | — |

- **Memanggil:** `String`, `abort`, `clearTimeout`, `fetch`, `json`, `setTimeout`, `stringify`
- **Dipanggil oleh:** `server/ads/dashboard/src/api.ts:api`, `server/ads/dashboard/src/api.ts:login`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `login()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `server/ads/dashboard/src/api.ts` baris 81–90
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<Session>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `username` | `string` | — |
| `password` | `string` | — |

- **Memanggil:** `request`, `setItem`, `stringify`
- **Dipanggil oleh:** `server/ads/dashboard/src/main.ts:showLogin`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `api()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `server/ads/dashboard/src/api.ts` baris 95–111
- **Tujuan:** Panggil API admin dengan sesi aktif. _(dari komentar kode)_
- **Mengembalikan:** `Promise<T>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `method` | `string` | — |
| `path` | `string` | — |
| `body?` | `unknown` | — |

- **Memanggil:** `clearSession`, `dispatchEvent`, `getSession`, `request`
- **Dipanggil oleh:** `server/ads/dashboard/src/main.ts:showApp`, `server/ads/dashboard/src/pages/analytics.ts:renderAnalytics`, `server/ads/dashboard/src/pages/billboards.ts:renderBillboards`, `server/ads/dashboard/src/pages/billboards.ts:row`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`, `server/ads/dashboard/src/pages/placement.ts:renderPlacement`, `server/ads/dashboard/src/pages/placement.ts:slotCard`, `server/ads/dashboard/src/pages/providers.ts:card`, `server/ads/dashboard/src/pages/providers.ts:renderProviders`, `server/ads/dashboard/src/pages/settings.ts:form`, `server/ads/dashboard/src/pages/settings.ts:renderSettings`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `rememberInMemory()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/api.ts` baris 114–116
- **Tujuan:** Sesi cadangan di memori bila sessionStorage diblokir. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Session | null` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `server/ads/dashboard/src/main.ts:showApp`, `server/ads/dashboard/src/main.ts:showLogin`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `server/ads/dashboard/src/chart.ts`

### `niceMax()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/chart.ts` baris 18–23
- **Tujuan:** Batas atas = 4 × langkah bulat (1, 2, 5 × 10ⁿ) supaya angka sumbu selalu bulat. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `number` | — |

- **Memanggil:** `floor`, `log10`, `max`
- **Dipanggil oleh:** `server/ads/dashboard/src/chart.ts:lineChart`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `lineChart()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/chart.ts` baris 25–154
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `opts` | `{ labels: string[]; series: Series[]; format: (v: number) => string; summary: string }` | — |

- **Memanggil:** `addEventListener`, `append`, `ceil`, `draw`, `flatMap`, `floor`, `forEach`, `format`, `getBoundingClientRect`, `h`, `hide`, `join`, `map`, `max`, `min`, `nearest`, `niceMax`, `observe`, `pop`, `prepend`, `preventDefault`, `push`, `querySelector`, `querySelectorAll`, `remove`, `replaceChildren`, `round`, `show`, `svg`, `toFixed`, `x`, `y`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/overview.ts:renderOverview`
- **Event:** addEventListener `pointermove` (baris 131), addEventListener `pointerdown` (baris 132), addEventListener `pointerleave` (baris 133), addEventListener `keydown` (baris 136), addEventListener `blur` (baris 144)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `server/ads/dashboard/src/dom.ts`

### `h()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/dom.ts` baris 12–27
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElementTagNameMap[K]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tag` | `K` | — |
| `props` | `Props` | `{}` |
| `children` | `Child[]` | — |

- **Memanggil:** `String`, `addEventListener`, `append`, `createElement`, `entries`, `setAttribute`
- **Dipanggil oleh:** `server/ads/dashboard/src/chart.ts:lineChart`, `server/ads/dashboard/src/main.ts:langSwitch`, `server/ads/dashboard/src/main.ts:showApp`, `server/ads/dashboard/src/main.ts:showLogin`, `server/ads/dashboard/src/main.ts:toast`, `server/ads/dashboard/src/pages/analytics.ts:group`, `server/ads/dashboard/src/pages/analytics.ts:renderAnalytics`, `server/ads/dashboard/src/pages/analytics.ts:view`, `server/ads/dashboard/src/pages/billboards.ts:renderBillboards`, `server/ads/dashboard/src/pages/billboards.ts:row`, `server/ads/dashboard/src/pages/billboards.ts:select`, `server/ads/dashboard/src/pages/billboards.ts:view`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`, `server/ads/dashboard/src/pages/placement.ts:renderPlacement`, `server/ads/dashboard/src/pages/placement.ts:slotCard`, `server/ads/dashboard/src/pages/providers.ts:card`, `server/ads/dashboard/src/pages/providers.ts:renderProviders`, `server/ads/dashboard/src/pages/settings.ts:form`, `server/ads/dashboard/src/pages/settings.ts:renderSettings`, `server/ads/dashboard/src/ui.ts:badge`, `server/ads/dashboard/src/ui.ts:confirmDialog`, `server/ads/dashboard/src/ui.ts:download`, `server/ads/dashboard/src/ui.ts:emptyView`, `server/ads/dashboard/src/ui.ts:errorView`, `server/ads/dashboard/src/ui.ts:field` … (+6)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `append()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/dom.ts` baris 29–34
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `parent` | `Node` | — |
| `children` | `Child[]` | — |

- **Memanggil:** `String`, `appendChild`, `createTextNode`
- **Dipanggil oleh:** `server/ads/dashboard/src/dom.ts:h`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `svg()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/dom.ts` baris 37–41
- **Tujuan:** Elemen SVG (grafik). _(dari komentar kode)_
- **Mengembalikan:** `SVGElementTagNameMap[K]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tag` | `K` | — |
| `attrs` | `Record<string, string | number>` | `{}` |

- **Memanggil:** `String`, `createElementNS`, `entries`, `setAttribute`
- **Dipanggil oleh:** `server/ads/dashboard/src/chart.ts:lineChart`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `nextId()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/dom.ts` baris 45–48
- **Tujuan:** Id unik untuk menghubungkan label dengan input. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `prefix` | _(disimpulkan)_ | `'f'` |

- **Memanggil:** —
- **Dipanggil oleh:** `server/ads/dashboard/src/ui.ts:field`, `server/ads/dashboard/src/ui.ts:toggle`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `server/ads/dashboard/src/format.ts`

### `fmtInt()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/format.ts` baris 5–7
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `number | null | undefined` | — |
| `loc` | `string` | — |

- **Memanggil:** `format`, `isFinite`
- **Dipanggil oleh:** `server/ads/dashboard/src/format.ts:fmtBytes`, `server/ads/dashboard/src/pages/analytics.ts:view`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`, `server/ads/dashboard/src/pages/placement.ts:slotCard`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `fmtPct()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/format.ts` baris 9–11
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `number | null | undefined` | — |
| `loc` | `string` | — |

- **Memanggil:** `format`, `isFinite`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:view`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fmtMoney()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/format.ts` baris 13–20
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `number | null | undefined` | — |
| `currency` | `string` | — |
| `loc` | `string` | — |

- **Memanggil:** `format`, `isFinite`, `toFixed`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:view`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fmtBytes()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/format.ts` baris 22–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `number` | — |
| `loc` | `string` | — |

- **Memanggil:** `fmtInt`, `format`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/placement.ts:slotCard`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fmtDateTime()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/format.ts` baris 28–30
- **Tujuan:** Waktu (ms) → "30 Nov 2026 17.10". _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ms` | `number` | — |
| `loc` | `string` | — |

- **Memanggil:** `format`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/placement.ts:slotCard`, `server/ads/dashboard/src/pages/providers.ts:card`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fmtDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/format.ts` baris 33–37
- **Tujuan:** "2026-11-30" (UTC, sama dengan backend) → "30 Nov". _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `day` | `string` | — |
| `loc` | `string` | — |
| `withYear` | _(disimpulkan)_ | `false` |

- **Memanggil:** `format`, `isNaN`, `parse`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:view`, `server/ads/dashboard/src/pages/overview.ts:fillDays`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isoDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/format.ts` baris 40–42
- **Tujuan:** Tanggal UTC "YYYY-MM-DD". _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ms` | `number` | — |

- **Memanggil:** `slice`, `toISOString`
- **Dipanggil oleh:** `server/ads/dashboard/src/format.ts:lastDays`, `server/ads/dashboard/src/pages/analytics.ts:renderAnalytics`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `lastDays()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/format.ts` baris 45–47
- **Tujuan:** n hari terakhir termasuk hari ini (UTC, seperti backend). _(dari komentar kode)_
- **Mengembalikan:** `{ from: string; to: string }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `n` | `number` | — |
| `nowMs` | `number` | — |

- **Memanggil:** `isoDay`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:renderAnalytics`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `toCsv()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/format.ts` baris 53–61
- **Tujuan:** CSV yang aman dibuka di Excel/Sheets: kutip bila perlu, dan sel yang diawali = + - @ diberi apostrof agar tidak dijalankan sebagai rumus (CSV injection). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `header` | `string[]` | — |
| `rows` | `(string | number | null)[][]` | — |

- **Memanggil:** `String`, `join`, `map`, `replace`, `test`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:view`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `server/ads/dashboard/src/i18n.ts`

### `detect()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/i18n.ts` baris 11–20
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Lang`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`, `some`, `test`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `lang()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/i18n.ts` baris 24–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Lang`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `server/ads/dashboard/src/labels.ts:mapLabel`, `server/ads/dashboard/src/main.ts:langSwitch`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `locale()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/i18n.ts` baris 28–30
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:view`, `server/ads/dashboard/src/pages/overview.ts:fillDays`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`, `server/ads/dashboard/src/pages/placement.ts:slotCard`, `server/ads/dashboard/src/pages/providers.ts:card`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `setLang()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/i18n.ts` baris 32–40
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `next` | `Lang` | — |

- **Memanggil:** `setItem`
- **Dipanggil oleh:** `server/ads/dashboard/src/main.ts:langSwitch`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `t()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/i18n.ts` baris 43–46
- **Tujuan:** Terjemahkan & isi {nama} dengan nilai. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |
| `params` | `Record<string, string | number>` | `{}` |

- **Memanggil:** `String`, `replace`
- **Dipanggil oleh:** `server/ads/dashboard/src/labels.ts:kindLabel`, `server/ads/dashboard/src/labels.ts:stateLabel`, `server/ads/dashboard/src/main.ts:langSwitch`, `server/ads/dashboard/src/main.ts:showApp`, `server/ads/dashboard/src/main.ts:showLogin`, `server/ads/dashboard/src/pages/analytics.ts:renderAnalytics`, `server/ads/dashboard/src/pages/analytics.ts:view`, `server/ads/dashboard/src/pages/billboards.ts:renderBillboards`, `server/ads/dashboard/src/pages/billboards.ts:row`, `server/ads/dashboard/src/pages/billboards.ts:view`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`, `server/ads/dashboard/src/pages/placement.ts:renderPlacement`, `server/ads/dashboard/src/pages/placement.ts:slotCard`, `server/ads/dashboard/src/pages/providers.ts:card`, `server/ads/dashboard/src/pages/providers.ts:renderProviders`, `server/ads/dashboard/src/pages/settings.ts:form`, `server/ads/dashboard/src/pages/settings.ts:renderSettings`, `server/ads/dashboard/src/ui.ts:confirmDialog`, `server/ads/dashboard/src/ui.ts:errorText`, `server/ads/dashboard/src/ui.ts:errorView`, `server/ads/dashboard/src/ui.ts:loadingView`, `server/ads/dashboard/src/ui.ts:sourceTag`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

## `server/ads/dashboard/src/labels.ts`

### `mapLabel()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/labels.ts` baris 11–13
- **Tujuan:** Nama lokasi peta yang mudah dibaca (id tidak dikenal ditampilkan apa adanya). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `get`, `lang`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:view`, `server/ads/dashboard/src/pages/billboards.ts:row`, `server/ads/dashboard/src/pages/billboards.ts:view`, `server/ads/dashboard/src/pages/placement.ts:slotCard`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `kindLabel()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/labels.ts` baris 15–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `Billboard['kind']` | — |

- **Memanggil:** `t`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/billboards.ts:row`, `server/ads/dashboard/src/pages/billboards.ts:view`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `stateLabel()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/labels.ts` baris 28–36
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `string` | — |

- **Memanggil:** `t`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/overview.ts:renderOverview`, `server/ads/dashboard/src/pages/providers.ts:card`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `server/ads/dashboard/src/main.ts`

### `currentRoute()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/main.ts` baris 36–39
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Route`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `find`, `replace`
- **Dipanggil oleh:** `server/ads/dashboard/src/main.ts:showApp`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `toast()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/main.ts` baris 44–49
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `message` | `string` | — |
| `kind` | `'ok' | 'error'` | `'ok'` |

- **Memanggil:** `append`, `h`, `remove`, `setTimeout`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `langSwitch()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/main.ts` baris 53–66
- **Tujuan:** ---------------------------------------------------------------- bahasa _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `onChange` | `() => void` | — |

- **Memanggil:** `addEventListener`, `append`, `h`, `lang`, `onChange`, `setLang`, `t`
- **Dipanggil oleh:** `server/ads/dashboard/src/main.ts:showApp`, `server/ads/dashboard/src/main.ts:showLogin`
- **Event:** addEventListener `change` (baris 61)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `showLogin()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/main.ts` baris 70–113
- **Tujuan:** ---------------------------------------------------------------- login _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `reason?` | `string` | — |

- **Memanggil:** `addEventListener`, `errorText`, `focus`, `h`, `langSwitch`, `login`, `preventDefault`, `rememberInMemory`, `replaceChildren`, `showApp`, `showLogin`, `t`, `trim`
- **Dipanggil oleh:** `server/ads/dashboard/src/main.ts:showApp`
- **Event:** addEventListener `submit` (baris 88)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `showApp()`

- **Jenis:** function (async)
- **Lokasi:** `server/ads/dashboard/src/main.ts` baris 119–204
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `session` | `Session` | — |

- **Memanggil:** `addEventListener`, `api`, `append`, `clearSession`, `close`, `closeDrawer`, `currentRoute`, `find`, `focus`, `footer`, `h`, `label`, `langSwitch`, `map`, `navList`, `onPick`, `preventDefault`, `querySelectorAll`, `refreshDemo`, `rememberInMemory`, `removeAttribute`, `render`, `replaceChildren`, `route`, `setAttribute`, `showApp`, `showLogin`, `showModal`, `t`, `who`
- **Dipanggil oleh:** `server/ads/dashboard/src/main.ts:showLogin`
- **Event:** addEventListener `click` (baris 162)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `server/ads/dashboard/src/pages/analytics.ts`

### `renderAnalytics()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/pages/analytics.ts` baris 17–55
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `root` | `HTMLElement` | — |
| `ctx` | `AppCtx` | — |

- **Memanggil:** `addEventListener`, `all`, `api`, `field`, `find`, `h`, `isoDay`, `lastDays`, `map`, `now`, `pageHeader`, `preventDefault`, `renderAnalytics`, `replaceChildren`, `segmented`, `t`, `view`, `withLoading`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** addEventListener `submit` (baris 39)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `view()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/pages/analytics.ts` baris 57–148
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `Analytics` | — |
| `currency` | `string` | — |
| `rerender` | `() => void` | — |

- **Memanggil:** `badge`, `download`, `emptyView`, `fmt`, `fmtDay`, `fmtInt`, `fmtMoney`, `fmtPct`, `get`, `group`, `h`, `keyText`, `locale`, `map`, `mapLabel`, `rerender`, `round`, `segmented`, `statTile`, `t`, `toCsv`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:renderAnalytics`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `group()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/pages/analytics.ts` baris 150–152
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `title` | `string` | — |
| `note` | `string` | — |
| `source` | `'server' | 'game' | 'provider'` | — |
| `tiles` | `HTMLElement[]` | — |

- **Memanggil:** `h`, `sourceTag`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:view`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `server/ads/dashboard/src/pages/billboards.ts`

### `modeOf()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/pages/billboards.ts` baris 21–21
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Mode`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `b` | `Billboard` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/billboards.ts:row`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `renderBillboards()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/pages/billboards.ts` baris 23–27
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `root` | `HTMLElement` | — |
| `ctx` | `AppCtx` | — |

- **Memanggil:** `api`, `h`, `pageHeader`, `replaceChildren`, `t`, `view`, `withLoading`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `view()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/pages/billboards.ts` baris 29–82
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `all` | `Billboard[]` | — |
| `ctx` | `AppCtx` | — |

- **Memanggil:** `addEventListener`, `draw`, `emptyView`, `field`, `filter`, `h`, `includes`, `kindLabel`, `map`, `mapLabel`, `replaceChildren`, `row`, `select`, `sort`, `t`, `toLowerCase`, `trim`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/billboards.ts:renderBillboards`
- **Event:** addEventListener `input` (baris 64), addEventListener `change` (baris 65)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `select()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/pages/billboards.ts` baris 84–88
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLSelectElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `options` | `{ v: string; l: string }[]` | — |
| `value` | `string` | — |

- **Memanggil:** `append`, `h`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/billboards.ts:row`, `server/ads/dashboard/src/pages/billboards.ts:view`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `row()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/pages/billboards.ts` baris 90–173
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `b` | `Billboard` | — |
| `ctx` | `AppCtx` | — |
| `redraw` | `() => void` | — |

- **Memanggil:** `addEventListener`, `api`, `append`, `assign`, `badge`, `errorText`, `focus`, `h`, `kindLabel`, `mapLabel`, `modeOf`, `preventDefault`, `redraw`, `replaceWith`, `select`, `setAttribute`, `t`, `toast`, `trim`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/billboards.ts:view`
- **Event:** addEventListener `change` (baris 118), addEventListener `click` (baris 135), addEventListener `keydown` (baris 144), addEventListener `submit` (baris 150)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `server/ads/dashboard/src/pages/overview.ts`

### `fillDays()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/pages/overview.ts` baris 14–27
- **Tujuan:** Isi setiap hari dalam rentang (backend hanya mengirim hari yang punya data). _(dari komentar kode)_
- **Mengembalikan:** `{ labels: string[]; requests: number[]; filled: number[] }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `Overview` | — |

- **Memanggil:** `fmtDay`, `get`, `locale`, `map`, `parse`, `push`, `slice`, `toISOString`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/overview.ts:renderOverview`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `renderOverview()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/pages/overview.ts` baris 29–104
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `root` | `HTMLElement` | — |
| `ctx` | `AppCtx` | — |

- **Memanggil:** `all`, `api`, `badge`, `emptyView`, `fillDays`, `find`, `fmtInt`, `fmtMoney`, `fmtPct`, `h`, `lastDays`, `lineChart`, `locale`, `map`, `now`, `pageHeader`, `renderOverview`, `replaceChildren`, `segmented`, `some`, `statTile`, `stateLabel`, `t`, `withLoading`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `server/ads/dashboard/src/pages/placement.ts`

### `renderPlacement()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/pages/placement.ts` baris 13–31
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `root` | `HTMLElement` | — |
| `ctx` | `AppCtx` | — |

- **Memanggil:** `all`, `api`, `emptyView`, `filter`, `h`, `map`, `pageHeader`, `push`, `renderPlacement`, `replaceChildren`, `slotCard`, `t`, `withLoading`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `slotCard()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/pages/placement.ts` baris 33–115
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Slot` | — |
| `creatives` | `Creative[]` | — |
| `demo` | `boolean` | — |
| `byId` | `Map<string, Billboard>` | — |
| `ctx` | `AppCtx` | — |
| `reload` | `() => void` | — |

- **Memanggil:** `Number`, `addEventListener`, `api`, `append`, `badge`, `encodeURIComponent`, `errorText`, `field`, `filter`, `fmtBytes`, `fmtDateTime`, `fmtInt`, `get`, `h`, `isInteger`, `locale`, `map`, `mapLabel`, `preventDefault`, `reload`, `replace`, `t`, `toUpperCase`, `toast`, `trim`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/placement.ts:renderPlacement`
- **Event:** addEventListener `submit` (baris 93)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `server/ads/dashboard/src/pages/providers.ts`

### `renderProviders()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/pages/providers.ts` baris 14–22
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `root` | `HTMLElement` | — |
| `ctx` | `AppCtx` | — |

- **Memanggil:** `api`, `card`, `emptyView`, `h`, `map`, `pageHeader`, `renderProviders`, `replaceChildren`, `t`, `withLoading`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `card()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/pages/providers.ts` baris 24–197
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `Provider` | — |
| `ctx` | `AppCtx` | — |
| `reload` | `() => void` | — |

- **Memanggil:** `Number`, `addEventListener`, `api`, `append`, `badge`, `confirmDialog`, `errorText`, `field`, `fmtDateTime`, `h`, `isFinite`, `keys`, `locale`, `preventDefault`, `querySelector`, `refreshDemo`, `reload`, `stateLabel`, `t`, `test`, `toUpperCase`, `toast`, `toggle`, `trim`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/providers.ts:renderProviders`
- **Event:** addEventListener `click` (baris 73), addEventListener `click` (baris 88), addEventListener `submit` (baris 120), addEventListener `submit` (baris 165), addEventListener `click` (baris 182)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `server/ads/dashboard/src/pages/settings.ts`

### `renderSettings()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/pages/settings.ts` baris 21–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `root` | `HTMLElement` | — |
| `ctx` | `AppCtx` | — |

- **Memanggil:** `api`, `form`, `h`, `pageHeader`, `renderSettings`, `replaceChildren`, `t`, `withLoading`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `form()`

- **Jenis:** function
- **Lokasi:** `server/ads/dashboard/src/pages/settings.ts` baris 27–126
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `ServerSettings` | — |
| `ctx` | `AppCtx` | — |
| `reload` | `() => void` | — |

- **Memanggil:** `Number`, `addEventListener`, `api`, `append`, `errorText`, `field`, `filter`, `focus`, `get`, `h`, `includes`, `isFinite`, `isInteger`, `map`, `prepend`, `preventDefault`, `reload`, `round`, `set`, `t`, `toast`, `toggle`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/settings.ts:renderSettings`
- **Event:** addEventListener `submit` (baris 86)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `server/ads/dashboard/src/ui.ts`

### `errorText()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 18–28
- **Tujuan:** Pesan error yang bisa dibaca pemilik (bukan kode mentah). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `e` | `unknown` | — |

- **Memanggil:** `t`
- **Dipanggil oleh:** `server/ads/dashboard/src/main.ts:showLogin`, `server/ads/dashboard/src/pages/billboards.ts:row`, `server/ads/dashboard/src/pages/placement.ts:slotCard`, `server/ads/dashboard/src/pages/providers.ts:card`, `server/ads/dashboard/src/pages/settings.ts:form`, `server/ads/dashboard/src/ui.ts:errorView`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `loadingView()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 30–32
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `h`, `t`
- **Dipanggil oleh:** `server/ads/dashboard/src/ui.ts:withLoading`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `emptyView()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 34–36
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `message` | `string` | — |
| `extra` | `Child[]` | — |

- **Memanggil:** `h`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:view`, `server/ads/dashboard/src/pages/billboards.ts:view`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`, `server/ads/dashboard/src/pages/placement.ts:renderPlacement`, `server/ads/dashboard/src/pages/providers.ts:renderProviders`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `errorView()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 38–45
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `e` | `unknown` | — |
| `retry` | `() => void` | — |

- **Memanggil:** `errorText`, `h`, `t`
- **Dipanggil oleh:** `server/ads/dashboard/src/ui.ts:withLoading`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `withLoading()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 48–60
- **Tujuan:** Jalankan pemuat data dengan tampilan memuat & gagal + tombol coba lagi. _(dari komentar kode)_
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `slot` | `HTMLElement` | — |
| `load` | `() => Promise<T>` | — |
| `view` | `(data: T) => Child | Child[]` | — |

- **Memanggil:** `String`, `errorView`, `filter`, `isArray`, `load`, `loadingView`, `map`, `removeAttribute`, `replaceChildren`, `setAttribute`, `view`, `withLoading`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:renderAnalytics`, `server/ads/dashboard/src/pages/billboards.ts:renderBillboards`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`, `server/ads/dashboard/src/pages/placement.ts:renderPlacement`, `server/ads/dashboard/src/pages/providers.ts:renderProviders`, `server/ads/dashboard/src/pages/settings.ts:renderSettings`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `pageHeader()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 62–69
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `title` | `string` | — |
| `intro` | `string` | — |
| `actions` | `Child[]` | — |

- **Memanggil:** `h`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:renderAnalytics`, `server/ads/dashboard/src/pages/billboards.ts:renderBillboards`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`, `server/ads/dashboard/src/pages/placement.ts:renderPlacement`, `server/ads/dashboard/src/pages/providers.ts:renderProviders`, `server/ads/dashboard/src/pages/settings.ts:renderSettings`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `badge()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 71–73
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |
| `tone` | `'neutral' | 'good' | 'bad' | 'demo' | 'accent'` | `'neutral'` |

- **Memanggil:** `h`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:view`, `server/ads/dashboard/src/pages/billboards.ts:row`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`, `server/ads/dashboard/src/pages/placement.ts:slotCard`, `server/ads/dashboard/src/pages/providers.ts:card`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `sourceTag()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 76–79
- **Tujuan:** Label sumber angka: server / diagnostik game / provider. _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `'server' | 'game' | 'provider'` | — |

- **Memanggil:** `h`, `t`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:group`, `server/ads/dashboard/src/ui.ts:statTile`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `statTile()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 81–90
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `label` | `string` | — |
| `value` | `string` | — |
| `source` | `'server' | 'game' | 'provider' | null` | — |
| `note?` | `string` | — |

- **Memanggil:** `h`, `sourceTag`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:view`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `segmented()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 93–106
- **Tujuan:** Kelompok tombol pilihan (mis. 7 / 30 / 90 hari). _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `label` | `string` | — |
| `options` | `{ value: V; label: string }[]` | — |
| `current` | `V` | — |
| `onPick` | `(v: V) => void` | — |

- **Memanggil:** `append`, `h`, `onPick`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:renderAnalytics`, `server/ads/dashboard/src/pages/analytics.ts:view`, `server/ads/dashboard/src/pages/overview.ts:renderOverview`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `field()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 109–115
- **Tujuan:** Baris form: label terlihat + input + petunjuk. _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `label` | `string` | — |
| `input` | `HTMLInputElement | HTMLSelectElement` | — |
| `hint?` | `string` | — |

- **Memanggil:** `h`, `nextId`, `setAttribute`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:renderAnalytics`, `server/ads/dashboard/src/pages/billboards.ts:view`, `server/ads/dashboard/src/pages/placement.ts:slotCard`, `server/ads/dashboard/src/pages/providers.ts:card`, `server/ads/dashboard/src/pages/settings.ts:form`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `toggle()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 118–130
- **Tujuan:** Saklar (checkbox) dengan label di sampingnya. _(dari komentar kode)_
- **Mengembalikan:** `{ el: HTMLElement; input: HTMLInputElement }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `label` | `string` | — |
| `checked` | `boolean` | — |
| `opts` | `{ disabled?: boolean; hint?: string; onChange?: (v: boolean) => void }` | `{}` |

- **Memanggil:** `addEventListener`, `h`, `nextId`, `onChange`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/providers.ts:card`, `server/ads/dashboard/src/pages/settings.ts:form`
- **Event:** addEventListener `change` (baris 120)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `confirmDialog()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 133–160
- **Tujuan:** Dialog konfirmasi native (&lt;dialog>): Esc membatalkan, fokus kembali ke pemicu. _(dari komentar kode)_
- **Mengembalikan:** `Promise<boolean>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `title` | `string` | — |
| `body` | `string` | — |
| `confirmLabel` | `string` | — |
| `danger` | _(disimpulkan)_ | `false` |

- **Memanggil:** `addEventListener`, `append`, `close`, `done`, `focus`, `h`, `preventDefault`, `remove`, `resolve`, `showModal`, `t`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/providers.ts:card`
- **Event:** addEventListener `cancel` (baris 153)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `download()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/dashboard/src/ui.ts` baris 163–171
- **Tujuan:** Unduh teks sebagai file (CSV). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `name` | `string` | — |
| `text` | `string` | — |
| `mime` | _(disimpulkan)_ | `'text/csv;charset=utf-8'` |

- **Memanggil:** `append`, `click`, `createObjectURL`, `h`, `remove`, `revokeObjectURL`, `setTimeout`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/analytics.ts:view`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `server/ads/main.ts`

### `required()`

- **Jenis:** function
- **Lokasi:** `server/ads/main.ts` baris 19–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `name` | `string` | — |

- **Memanggil:** `error`, `exit`, `trim`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `server/ads/providers/MockAdProvider.ts`

- **Class `MockAdProvider`** (baris 17–98) `implements AdProviderAdapter`

### `MockAdProvider.constructor()`

- **Jenis:** constructor
- **Lokasi:** `server/ads/providers/MockAdProvider.ts` baris 26–28
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `demoDir` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MockAdProvider.initialize()`

- **Jenis:** method (async)
- **Lokasi:** `server/ads/providers/MockAdProvider.ts` baris 30–43
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `basename`, `join`, `parse`, `readFileSync`, `set`, `validateResponse`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MockAdProvider.validateResponse()`

- **Jenis:** method
- **Lokasi:** `server/ads/providers/MockAdProvider.ts` baris 45–72
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Creative[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** `Number`, `String`, `includes`, `isArray`, `isInteger`, `map`, `parse`, `test`
- **Dipanggil oleh:** `server/ads/providers/MockAdProvider.ts:MockAdProvider.initialize (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MockAdProvider.requestAd()`

- **Jenis:** method (async)
- **Lokasi:** `server/ads/providers/MockAdProvider.ts` baris 74–76
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<Creative[]>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `AdRequestContext` | — |

- **Memanggil:** `filter`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MockAdProvider.getCreative()`

- **Jenis:** method (async)
- **Lokasi:** `server/ads/providers/MockAdProvider.ts` baris 78–83
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<{ bytes: Buffer; mime: Mime } | null>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `find`, `get`, `join`, `readFileSync`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MockAdProvider.reportImpression()`

- **Jenis:** method (async)
- **Lokasi:** `server/ads/providers/MockAdProvider.ts` baris 85–87
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<ImpressionResult>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `_r` | `ImpressionReport` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MockAdProvider.getProviderStatus()`

- **Jenis:** method
- **Lokasi:** `server/ads/providers/MockAdProvider.ts` baris 89–93
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ProviderStatus`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MockAdProvider.dispose()`

- **Jenis:** method (async)
- **Lokasi:** `server/ads/providers/MockAdProvider.ts` baris 95–97
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `server/ads/providers/registry.ts`

### `ADAPTERS.mock()`

- **Jenis:** method
- **Lokasi:** `server/ads/providers/registry.ts` baris 13–13
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | _(disimpulkan)_ | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `server/ads/security.ts`

- **Class `RateLimiter`** (baris 77–97) — Token bucket per kunci (mis. IP + kelompok endpoint).

### `hashPassword()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/security.ts` baris 11–13
- **Tujuan:** Format "scrypt$&lt;salt hex>$&lt;hash hex>". Buat dengan: npm run ads:hash-password -- "&lt;sandi>" _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `password` | `string` | — |
| `salt` | _(disimpulkan)_ | `randomBytes(16)` |

- **Memanggil:** `scryptSync`, `toString`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `verifyPassword()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/security.ts` baris 15–21
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `password` | `string` | — |
| `stored` | `string` | — |

- **Memanggil:** `from`, `scryptSync`, `split`, `timingSafeEqual`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `b64()`

- **Jenis:** function
- **Lokasi:** `server/ads/security.ts` baris 31–31
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `b` | `Buffer | string` | — |

- **Memanggil:** `from`, `toString`
- **Dipanggil oleh:** `server/ads/security.ts:encryptSecret`, `server/ads/security.ts:signSession`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `signSession()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/security.ts` baris 33–36
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Session` | — |
| `secret` | `string` | — |

- **Memanggil:** `b64`, `createHmac`, `digest`, `stringify`, `update`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `readSession()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/security.ts` baris 38–51
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Session | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `token` | `string | undefined` | — |
| `secret` | `string` | — |
| `now` | `number` | — |

- **Memanggil:** `createHmac`, `digest`, `from`, `parse`, `split`, `timingSafeEqual`, `toString`, `update`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `key32()`

- **Jenis:** function
- **Lokasi:** `server/ads/security.ts` baris 55–57
- **Tujuan:** ------------------------------------------------------------------ kredensial provider _(dari komentar kode)_
- **Mengembalikan:** `Buffer`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `secret` | `string` | — |

- **Memanggil:** `createHash`, `digest`, `update`
- **Dipanggil oleh:** `server/ads/security.ts:decryptSecret`, `server/ads/security.ts:encryptSecret`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `encryptSecret()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/security.ts` baris 59–64
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `plain` | `string` | — |
| `secret` | `string` | — |

- **Memanggil:** `b64`, `concat`, `createCipheriv`, `final`, `getAuthTag`, `key32`, `randomBytes`, `update`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `decryptSecret()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/security.ts` baris 66–72
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `token` | `string` | — |
| `secret` | `string` | — |

- **Memanggil:** `concat`, `createDecipheriv`, `final`, `from`, `key32`, `setAuthTag`, `split`, `toString`, `update`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `RateLimiter.constructor()`

- **Jenis:** constructor
- **Lokasi:** `server/ads/security.ts` baris 82–85
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `capacity` | `number` | — |
| `perMinute` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `RateLimiter.take()`

- **Jenis:** method
- **Lokasi:** `server/ads/security.ts` baris 87–96
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |
| `now` | `number` | — |

- **Memanggil:** `delete`, `get`, `min`, `set`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `maskIp()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/security.ts` baris 100–103
- **Tujuan:** IP disamarkan untuk log (IPv4: /24, IPv6: /48). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ip` | `string` | — |

- **Memanggil:** `concat`, `includes`, `join`, `slice`, `split`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `server/ads/store.ts`

- **Class `Store`** (baris 75–128)

### `defaultData()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/store.ts` baris 22–51
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `StoreData`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `server/ads/store.ts:Store.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `readMapBillboards()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/store.ts` baris 54–68
- **Tujuan:** Billboard dari peta game. _(dari komentar kode)_
- **Mengembalikan:** `Omit<BillboardRow, 'override' | 'name' | 'updatedAt'>[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mapsDir` | `string` | — |

- **Memanggil:** `endsWith`, `filter`, `join`, `parse`, `push`, `readFileSync`, `readdirSync`, `replace`, `sort`, `test`
- **Dipanggil oleh:** `server/ads/store.ts:Store.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `readSlots()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/store.ts` baris 70–73
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `SlotDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `slotsFile` | `string` | — |

- **Memanggil:** `map`, `parse`, `readFileSync`
- **Dipanggil oleh:** `server/ads/store.ts:Store.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Store.constructor()`

- **Jenis:** constructor
- **Lokasi:** `server/ads/store.ts` baris 79–94
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dataDir` | `string` | — |
| `mapsDir` | `string` | — |
| `slotsFile` | `string` | — |
| `now` | `number` | — |

- **Memanggil:** `defaultData`, `existsSync`, `get`, `join`, `map`, `mkdirSync`, `parse`, `prune`, `push`, `readFileSync`, `readMapBillboards`, `readSlots`, `save`, `some`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Store.save()`

- **Jenis:** method
- **Lokasi:** `server/ads/store.ts` baris 96–100
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `renameSync`, `stringify`, `writeFileSync`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Store.isActive()`

- **Jenis:** method
- **Lokasi:** `server/ads/store.ts` baris 103–105
- **Tujuan:** Billboard aktif secara efektif (override dashboard menang atas peta). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `b` | `BillboardRow` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp (≈)`, `src/scenes/AngkringanScene.ts:AngkringanScene.onDebugKey (≈)`, `src/world/CameraController.ts:CameraController.onKeyDown (≈)`, `src/world/SalesController.ts:SalesController.onKey (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `Store.provider()`

- **Jenis:** method
- **Lokasi:** `server/ads/store.ts` baris 107–109
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ProviderRow | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Store.stat()`

- **Jenis:** method
- **Lokasi:** `server/ads/store.ts` baris 112–120
- **Tujuan:** Baris statistik harian (dibuat bila belum ada). _(dari komentar kode)_
- **Mengembalikan:** `DailyStat`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `billboardId` | `string` | — |
| `mapId` | `string` | — |
| `t` | `number` | — |

- **Memanggil:** `day`, `find`, `push`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `Store.prune()`

- **Jenis:** method
- **Lokasi:** `server/ads/store.ts` baris 123–127
- **Tujuan:** Buang statistik lama & nonce kedaluwarsa. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `now` | `number` | — |

- **Memanggil:** `day`, `entries`, `filter`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `server/ads/validate.ts`

- **Class `BadRequest`** (baris 6–8) `extends Error`

### `isRecord()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/validate.ts` baris 10–10
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `v is Record<string, unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |

- **Memanggil:** `isArray`
- **Dipanggil oleh:** `server/ads/validate.ts:obj`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `obj()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/validate.ts` baris 15–18
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Record<string, unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |
| `name` | _(disimpulkan)_ | `'body'` |

- **Memanggil:** `isRecord`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`, `server/ads/validate.ts:patchGameSettings`, `server/ads/validate.ts:patchSettings`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `onlyKeys()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/validate.ts` baris 21–23
- **Tujuan:** Tolak kunci yang tidak dikenal (mencegah field tersembunyi / salah ketik). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `Record<string, unknown>` | — |
| `keys` | `string[]` | — |
| `name` | _(disimpulkan)_ | `'body'` |

- **Memanggil:** `includes`, `keys`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`, `server/ads/validate.ts:patchGameSettings`, `server/ads/validate.ts:patchSettings`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `int()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/validate.ts` baris 25–28
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |
| `name` | `string` | — |
| `min` | `number` | — |
| `max` | `number` | — |

- **Memanggil:** `isInteger`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`, `server/ads/validate.ts:patchGameSettings`, `server/ads/validate.ts:patchSettings`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `bool()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/validate.ts` baris 30–33
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |
| `name` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`, `server/ads/validate.ts:patchGameSettings`, `server/ads/validate.ts:patchSettings`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `str()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/validate.ts` baris 35–39
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |
| `name` | `string` | — |
| `max` | `number` | — |
| `pattern?` | `RegExp` | — |

- **Memanggil:** `test`, `trim`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`, `server/ads/validate.ts:patchSettings`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `patchGameSettings()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/validate.ts` baris 42–63
- **Tujuan:** Perbarui pengaturan game sebagian; hanya kunci yang dikirim yang berubah. _(dari komentar kode)_
- **Mengembalikan:** `GameAdSettings`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cur` | `GameAdSettings` | — |
| `raw` | `unknown` | — |

- **Memanggil:** `String`, `bool`, `includes`, `int`, `isArray`, `map`, `obj`, `onlyKeys`
- **Dipanggil oleh:** `server/ads/validate.ts:patchSettings`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `patchSettings()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/validate.ts` baris 65–80
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ServerSettings`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cur` | `ServerSettings` | — |
| `raw` | `unknown` | — |
| `providerIds` | `string[]` | — |

- **Memanggil:** `bool`, `includes`, `int`, `obj`, `onlyKeys`, `patchGameSettings`, `str`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `day()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/validate.ts` baris 83–85
- **Tujuan:** Tanggal "YYYY-MM-DD" (UTC). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `t` | `number` | — |

- **Memanggil:** `slice`, `toISOString`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`, `server/ads/store.ts:Store.prune`, `server/ads/store.ts:Store.stat`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `parseDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `server/ads/validate.ts` baris 87–90
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |
| `name` | `string` | — |

- **Memanggil:** `isNaN`, `parse`, `test`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

