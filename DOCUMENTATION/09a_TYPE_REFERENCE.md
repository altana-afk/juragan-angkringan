# 09a — Lampiran: semua interface & tipe (otomatis)

> Daftar seluruh `interface`/`type` di `src/` dan `server/` beserta field-nya (audit 2026-11-30). Narasi di [09_DATA_STRUCTURE.md](09_DATA_STRUCTURE.md).

## `server/ads/app.ts`

### interface `AdsServerOptions` (baris 31–49)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `dataDir` | `string` | ya | — |
| `mapsDir` | `string` | ya | — |
| `slotsFile` | `string` | ya | — |
| `demoDir` | `string` | ya | — |
| `adminDir` | `string` | tidak | Folder hasil build dashboard admin (opsional; tanpa folder ini /admin/ menjawab 404). |
| `corsOrigins` | `string[]` | ya | Asal (origin) yang boleh memanggil API dari browser. |
| `sessionSecret` | `string` | ya | — |
| `secretKey` | `string` | ya | Kunci enkripsi kredensial provider. |
| `users` | `{ name: string; role: Role; passwordHash: string }[]` | ya | — |
| `requireHttps` | `boolean` | ya | Tolak permintaan non-HTTPS (dibaca dari X-Forwarded-Proto bila trustProxy). |
| `trustProxy` | `boolean` | ya | — |
| `now` | `() => number` | tidak | — |
| `log` | `(line: string) => void` | tidak | — |

### interface `AdsApp` (baris 104–109)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `server` | `Server` | ya | — |
| `store` | `Store` | ya | — |
| `ready` | `Promise<void>` | ya | — |
| `close` | `Promise<void>` | ya | — |

## `server/ads/dashboard/src/api.ts`

### interface `Session` (baris 7–12)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `token` | `string` | ya | — |
| `role` | `Role` | ya | — |
| `user` | `string` | ya | — |
| `expiresAt` | `number` | ya | — |

## `server/ads/dashboard/src/chart.ts`

### interface `Series` (baris 8–12)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `name` | `string` | ya | — |
| `color` | `string` | ya | — |
| `values` | `number[]` | ya | — |

## `server/ads/dashboard/src/dom.ts`

### type `Child` (baris 3–3)

Pembuat elemen kecil. Teks selalu lewat textContent (tidak pernah innerHTML) supaya data dari server aman ditampilkan.

### interface `Props` (baris 5–10)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `class` | `string` | tidak | — |
| `text` | `string | number` | tidak | — |
| `attrs` | `Record<string, string | number | boolean | null | undefined>` | tidak | — |
| `on` | `{ [K in keyof HTMLElementEventMap]?: (e: HTMLElementEventMap[K]) => void }` | tidak | — |

## `server/ads/dashboard/src/i18n.ts`

### type `Lang` (baris 8–8)

## `server/ads/dashboard/src/main.ts`

### interface `Route` (baris 18–22) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `path` | `string` | ya | — |
| `label` | `() => string` | ya | — |
| `render` | `(root: HTMLElement, ctx: AppCtx) => void` | ya | — |

## `server/ads/dashboard/src/pages/analytics.ts`

### type `Tab` (baris 13–13) · internal

## `server/ads/dashboard/src/pages/billboards.ts`

### interface `Filters` (baris 12–17) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `q` | `string` | ya | — |
| `map` | `string` | ya | — |
| `kind` | `string` | ya | — |
| `status` | `string` | ya | — |

### type `Mode` (baris 20–20) · internal

## `server/ads/dashboard/src/pages/settings.ts`

### interface `NumSpec` (baris 11–19) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `key` | `'rotationSeconds' | 'minRotationSeconds' | 'refreshSeconds' | 'cacheTtlSeconds' | 'timeoutMs' | 'maxCreativeBytes'` | ya | — |
| `label` | `string` | ya | — |
| `hint` | `string` | ya | — |
| `min` | `number` | ya | — |
| `max` | `number` | ya | — |
| `scale` | `number` | ya | Nilai di form = nilai server ÷ scale (mis. byte → KB). |

## `server/ads/dashboard/src/types.ts`

### type `Role` (baris 3–3)

Bentuk respons API admin (lihat server/ads/app.ts). Hanya field yang dipakai dashboard.

### interface `Metrics` (baris 5–18)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `requests` | `number` | ya | — |
| `filled` | `number` | ya | — |
| `renders` | `number` | ya | — |
| `visible` | `number` | ya | — |
| `offlineOrDemo` | `number` | ya | — |
| `providerImpressions` | `number` | ya | — |
| `errors` | `number` | ya | — |
| `fillRate` | `number | null` | ya | — |
| `errorRate` | `number | null` | ya | — |
| `validImpressions` | `number` | ya | — |
| `estimatedRevenue` | `number | null` | ya | — |
| `providerReportedRevenue` | `number | null` | ya | — |

### interface `ProviderStatus` (baris 20–25)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `ok` | `boolean` | ya | — |
| `state` | `string` | ya | — |
| `message` | `string` | ya | — |
| `demo` | `boolean` | ya | — |

### interface `Overview` (baris 27–34)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `demo` | `boolean` | ya | — |
| `range` | `{ from: string; to: string }` | ya | — |
| `billboards` | `{ total: number; active: number; inactive: number }` | ya | — |
| `totals` | `Metrics` | ya | — |
| `provider` | `ProviderStatus & { id: string }` | ya | — |
| `daily` | `(Metrics & { day: string })[]` | ya | — |

### interface `Billboard` (baris 36–48)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `mapId` | `string` | ya | — |
| `type` | `string` | ya | — |
| `kind` | `'small' | 'large' | 'digital' | 'wall'` | ya | — |
| `slot` | `string` | ya | — |
| `mapEnabled` | `boolean` | ya | — |
| `override` | `boolean | null` | ya | — |
| `name` | `string` | ya | — |
| `updatedAt` | `number` | ya | — |
| `active` | `boolean` | ya | — |
| `creatives` | `string[]` | ya | — |

### interface `Provider` (baris 50–62)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `adapter` | `string` | ya | — |
| `enabled` | `boolean` | ya | — |
| `config` | `{ ecpm?: number | null; currency?: string; note?: string } & Record<string, unknown>` | ya | — |
| `updatedAt` | `number` | ya | — |
| `lastTest` | `{ at: number; ok: boolean; message: string } | null` | ya | — |
| `hasCredentials` | `boolean` | ya | — |
| `demo` | `boolean` | ya | — |
| `status` | `ProviderStatus | null` | ya | — |
| `active` | `boolean` | ya | — |

### interface `Slot` (baris 64–70)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `aspect` | `string` | ya | — |
| `priority` | `number` | ya | — |
| `billboards` | `string[]` | ya | — |

### interface `Creative` (baris 72–87)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `campaignId` | `string` | ya | — |
| `slot` | `string` | ya | — |
| `aspect` | `string` | ya | — |
| `mime` | `string` | ya | — |
| `width` | `number` | ya | — |
| `height` | `number` | ya | — |
| `bytes` | `number` | ya | — |
| `startsAt` | `number` | ya | — |
| `endsAt` | `number` | ya | — |
| `priority` | `number` | ya | — |
| `weight` | `number` | ya | — |
| `status` | `string` | ya | — |
| `label` | `string` | ya | — |

### interface `CreativesResponse` (baris 89–95)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `demo` | `boolean` | ya | — |
| `provider` | `{ id: string; enabled: boolean }` | ya | — |
| `gameEnabled` | `boolean` | ya | — |
| `creatives` | `Creative[]` | ya | — |
| `error` | `string | null` | ya | — |

### interface `AnalyticsRow` (baris 97–99)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `key` | `string` | ya | — |

### interface `Analytics` (baris 101–108)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `demo` | `boolean` | ya | — |
| `range` | `{ from: string; to: string }` | ya | — |
| `totals` | `Metrics` | ya | — |
| `byBillboard` | `AnalyticsRow[]` | ya | — |
| `byMap` | `AnalyticsRow[]` | ya | — |
| `byDate` | `AnalyticsRow[]` | ya | — |

### type `Mime` (baris 110–110)

### interface `GameSettings` (baris 112–122)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `enabled` | `boolean` | ya | — |
| `rotationSeconds` | `number` | ya | — |
| `minRotationSeconds` | `number` | ya | — |
| `cacheTtlSeconds` | `number` | ya | — |
| `maxCreativeBytes` | `number` | ya | — |
| `allowedMimes` | `Mime[]` | ya | — |
| `timeoutMs` | `number` | ya | — |
| `offlineFallback` | `boolean` | ya | — |
| `refreshSeconds` | `number` | ya | — |

### interface `ServerSettings` (baris 124–131)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `game` | `GameSettings` | ya | — |
| `activeProvider` | `string` | ya | — |
| `logging` | `boolean` | ya | — |
| `collectDiagnostics` | `boolean` | ya | — |
| `requireConsent` | `boolean` | ya | — |
| `retentionDays` | `number` | ya | — |

## `server/ads/dashboard/src/ui.ts`

### interface `AppCtx` (baris 6–15)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `session` | `Session` | ya | — |
| `canEdit` | `boolean` | ya | Admin boleh mengubah; viewer hanya membaca (kontrol ubah tidak ditampilkan). |
| `demo` | `boolean` | ya | Provider aktif adalah MockAdProvider. |
| `toast` | `void` | ya | — |
| `refreshDemo` | `Promise<void>` | ya | Muat ulang status provider aktif (spanduk DATA DEMO). |

## `server/ads/providers/AdProviderAdapter.ts`

### interface `AdRequestContext` (baris 11–17)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `slot` | `string` | ya | — |
| `aspect` | `Aspect` | ya | — |
| `billboardId` | `string` | ya | — |
| `mapId` | `string` | ya | — |
| `now` | `number` | ya | — |

### interface `ProviderStatus` (baris 19–26)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `ok` | `boolean` | ya | — |
| `state` | `'connected' | 'not_configured' | 'error' | 'disabled'` | ya | connected \| not_configured \| error \| disabled |
| `message` | `string` | ya | — |
| `demo` | `boolean` | ya | true = data simulasi; tidak pernah menghasilkan pendapatan. |

### interface `ImpressionReport` (baris 28–32)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `creativeId` | `string` | ya | — |
| `billboardId` | `string` | ya | — |
| `at` | `number` | ya | — |

### interface `ImpressionResult` (baris 34–41)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `confirmed` | `boolean` | ya | true hanya bila provider sendiri mengonfirmasi impresi (mis. lewat API pelaporan/verifikasi resminya). Diagnostik game TIDAK PERNAH dianggap impresi berbayar. |
| `reason` | `string` | ya | — |

### interface `AdProviderAdapter` (baris 43–56)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `demo` | `boolean` | ya | — |
| `initialize` | `Promise<void>` | ya | — |
| `requestAd` | `Promise<Creative[]>` | ya | Materi yang tersedia untuk sebuah slot. |
| `validateResponse` | `Creative[]` | ya | Validasi data mentah dari provider sebelum dipakai (provider nyata: respons API-nya). |
| `getCreative` | `Promise<{ bytes: Buffer; mime: Mime } | null>` | ya | Isi file materi (dilayani backend ke game). |
| `reportImpression` | `Promise<ImpressionResult>` | ya | — |
| `getProviderStatus` | `ProviderStatus` | ya | — |
| `dispose` | `Promise<void>` | ya | — |

## `server/ads/providers/registry.ts`

### interface `AdapterContext` (baris 8–10)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `demoDir` | `string` | ya | — |

## `server/ads/security.ts`

### interface `Session` (baris 25–29)

------------------------------------------------------------------ sesi

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `user` | `string` | ya | — |
| `role` | `Role` | ya | — |
| `exp` | `number` | ya | — |

## `server/ads/types.ts`

### type `Role` (baris 5–5)

Model data backend iklan. Disimpan sebagai satu file JSON (store.ts), terpisah total dari game & save pemain.

### type `Aspect` (baris 6–6)

### type `Mime` (baris 7–7)

### interface `GameAdSettings` (baris 10–20)

Pengaturan yang dikirim ke game (format sama dengan AdClientConfig di src/ads/AdTypes.ts).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `enabled` | `boolean` | ya | — |
| `rotationSeconds` | `number` | ya | — |
| `minRotationSeconds` | `number` | ya | — |
| `cacheTtlSeconds` | `number` | ya | — |
| `maxCreativeBytes` | `number` | ya | — |
| `allowedMimes` | `Mime[]` | ya | — |
| `timeoutMs` | `number` | ya | — |
| `offlineFallback` | `boolean` | ya | — |
| `refreshSeconds` | `number` | ya | — |

### interface `ServerSettings` (baris 22–34)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `game` | `GameAdSettings` | ya | — |
| `activeProvider` | `string` | ya | Provider yang dipakai untuk mengisi slot. |
| `logging` | `boolean` | ya | Catat log permintaan (tanpa IP lengkap). |
| `collectDiagnostics` | `boolean` | ya | Simpan diagnostik dari game. Mati = endpoint impression menerima tapi tidak menyimpan. |
| `requireConsent` | `boolean` | ya | Wajib persetujuan pemain sebelum diagnostik dikirim (dipakai game di Milestone 6). |
| `retentionDays` | `number` | ya | Lama penyimpanan statistik harian (hari). |

### interface `SlotDef` (baris 36–42)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `aspect` | `Aspect` | ya | — |
| `priority` | `number` | ya | Prioritas slot saat provider membagi stok (0–100). |

### interface `BillboardRow` (baris 45–57)

Billboard dari peta game (src/data/maps) + pengaturan yang bisa diubah dashboard.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `mapId` | `string` | ya | — |
| `type` | `string` | ya | — |
| `kind` | `'small' | 'large' | 'digital' | 'wall'` | ya | — |
| `slot` | `string` | ya | — |
| `mapEnabled` | `boolean` | ya | Aktif di peta (JSON). |
| `override` | `boolean | null` | ya | Ditimpa dashboard: null = ikut peta. |
| `name` | `string` | ya | — |
| `updatedAt` | `number` | ya | — |

### interface `ProviderRow` (baris 59–71)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `adapter` | `string` | ya | Jenis adapter (lihat providers/registry.ts). |
| `enabled` | `boolean` | ya | — |
| `config` | `Record<string, string | number | boolean | null>` | ya | Konfigurasi non-rahasia (mis. eCPM dari laporan resmi provider). |
| `credentials` | `string | null` | ya | Kredensial terenkripsi (AES-256-GCM); tidak pernah dikirim ke browser. |
| `updatedAt` | `number` | ya | — |
| `lastTest` | `{ at: number; ok: boolean; message: string } | null` | ya | — |

### interface `Creative` (baris 73–89)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `campaignId` | `string` | ya | — |
| `slot` | `string` | ya | — |
| `aspect` | `Aspect` | ya | — |
| `mime` | `Mime` | ya | — |
| `width` | `number` | ya | — |
| `height` | `number` | ya | — |
| `bytes` | `number` | ya | — |
| `startsAt` | `number` | ya | — |
| `endsAt` | `number` | ya | — |
| `priority` | `number` | ya | — |
| `weight` | `number` | ya | — |
| `status` | `'active' | 'paused' | 'ended'` | ya | — |
| `label` | `string` | ya | Nama tampilan di dashboard. |

### interface `DailyStat` (baris 92–110)

Statistik harian per billboard. Sumber setiap angka dipisah (lihat docs/ADS.md).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `day` | `string` | ya | — |
| `billboardId` | `string` | ya | — |
| `mapId` | `string` | ya | — |
| `requests` | `number` | ya | Permintaan slot dari game (POST /api/ads/request). |
| `filled` | `number` | ya | Permintaan yang punya materi untuk ditayangkan. |
| `renders` | `number` | ya | Diagnostik game: materi dipasang. |
| `visible` | `number` | ya | Diagnostik game: terlihat ≥ ambang ≥ 1 detik. |
| `offlineOrDemo` | `number` | ya | Diagnostik game saat offline / data demo (tidak dihitung sebagai impresi). |
| `providerImpressions` | `number` | ya | Impresi yang DIKONFIRMASI provider (satu-satunya dasar estimasi pendapatan). |
| `errors` | `number` | ya | Kesalahan (permintaan gagal / materi rusak dilaporkan). |

### interface `StoreData` (baris 112–121)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `version` | `1` | ya | — |
| `settings` | `ServerSettings` | ya | — |
| `slots` | `SlotDef[]` | ya | — |
| `billboards` | `BillboardRow[]` | ya | — |
| `providers` | `ProviderRow[]` | ya | — |
| `stats` | `DailyStat[]` | ya | — |
| `nonces` | `Record<string, number>` | ya | Nonce yang sudah dipakai (anti-replay) → kedaluwarsa (ms). |

## `src/ads/AdAnalytics.ts`

### type `AdDiagKind` (baris 21–21)

### interface `AdDiagEvent` (baris 23–33)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `kind` | `AdDiagKind` | ya | — |
| `billboardId` | `string` | ya | — |
| `mapId` | `string` | ya | — |
| `creativeId` | `string` | ya | — |
| `at` | `number` | ya | — |
| `offline` | `boolean` | ya | Ditayangkan dari cache tanpa koneksi. |
| `demo` | `boolean` | ya | Data demo/simulasi. |

### interface `Showing` (baris 35–40) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `creativeId` | `string` | ya | — |
| `mapId` | `string` | ya | — |
| `visibleMs` | `number` | ya | — |
| `counted` | `boolean` | ya | — |

## `src/ads/AdCache.ts`

### interface `AdBlobStore` (baris 19–23)

Penyimpanan isi file (Cache Storage di browser, Map di test).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `get` | `Promise<Uint8Array | null>` | ya | — |
| `put` | `Promise<void>` | ya | — |
| `delete` | `Promise<void>` | ya | — |

### interface `AdCacheEntry` (baris 25–31)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `creative` | `AdCreative` | ya | — |
| `bytes` | `number` | ya | — |
| `fetchedAt` | `number` | ya | — |
| `expiresAt` | `number` | ya | — |
| `lastUsed` | `number` | ya | — |

## `src/ads/AdManager.ts`

### type `ImageDecoder` (baris 24–24)

Buka file gambar menjadi RGBA (browser: createImageBitmap).

### interface `AdManagerDeps` (baris 26–39)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `source` | `AdSource` | ya | — |
| `cache` | `AdCache` | ya | — |
| `analytics` | `AdAnalytics` | ya | — |
| `decode` | `ImageDecoder` | ya | — |
| `origin` | `string` | ya | — |
| `baseUrl` | `string` | tidak | Alamat konfigurasi (dasar URL relatif materi). Bawaan = origin. |
| `now` | `() => number` | tidak | — |
| `isOnline` | `() => boolean` | tidak | — |
| `schedule` | `(fn: () => void, ms: number) => unknown` | tidak | — |
| `random` | `() => number` | tidak | — |
| `log` | `(msg: string) => void` | tidak | — |

### interface `BillboardAdRequest` (baris 41–47)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `mapId` | `string` | ya | — |
| `slot` | `string` | ya | — |
| `enabled` | `boolean` | ya | — |
| `surface` | `{ readonly w: number; readonly h: number }` | ya | — |

### interface `AdPick` (baris 49–52)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `creativeId` | `string` | ya | — |
| `image` | `RgbaImage` | ya | — |

## `src/ads/AdNetworkAdapter.ts`

### interface `AdSource` (baris 14–23)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `fetchConfig` | `Promise<unknown>` | ya | Ambil konfigurasi mentah (divalidasi AdValidator). |
| `fetchCreative` | `Promise<{ bytes: Uint8Array; contentType: string | null }>` | ya | Ambil isi file materi (divalidasi AdValidator). |
| `report` | `Promise<void>` | tidak | Kirim laporan ke backend (POST /api/ads/request & /api/ads/impression). Tidak ada di sumber demo statis. |

## `src/ads/AdRotation.ts`

### interface `RotationState` (baris 14–21)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `current` | `string | null` | ya | Materi yang sedang tampil (null = placeholder). |
| `nextAt` | `number` | ya | Waktu (ms) paling cepat boleh berganti lagi. |
| `cursor` | `number` | ya | Posisi giliran dalam daftar berbobot. |

## `src/ads/AdTypes.ts`

### type `AdMime` (baris 7–7)

### interface `AdCreative` (baris 10–33)

Materi iklan (satu gambar) dari sebuah kampanye.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `campaignId` | `string` | ya | — |
| `slot` | `string` | ya | Ad Slot tempat materi boleh tampil. |
| `aspect` | `AdAspect` | ya | — |
| `url` | `string` | ya | URL gambar (https, atau path relatif di asal yang sama untuk sumber demo). |
| `mime` | `AdMime` | ya | — |
| `width` | `number` | ya | Ukuran gambar asli (piksel) menurut metadata; dicocokkan lagi setelah gambar dibuka. |
| `height` | `number` | ya | — |
| `bytes` | `number` | ya | Ukuran file maksimum yang dijanjikan metadata (byte). |
| `startsAt` | `number` | ya | Periode kampanye (ms sejak epoch). |
| `endsAt` | `number` | ya | — |
| `priority` | `number` | ya | Prioritas: angka lebih besar tampil lebih dulu dalam rotasi. |
| `weight` | `number` | ya | Bobot jatah tayang di antara materi dengan prioritas sama (1–10). |
| `status` | `'active' | 'paused' | 'ended'` | ya | Status kampanye dari backend; hanya "active" yang tampil. |

### interface `AdClientConfig` (baris 36–55)

Pengaturan sistem iklan dari backend. Batas aman ditegakkan di AdValidator.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `enabled` | `boolean` | ya | — |
| `rotationSeconds` | `number` | ya | Interval rotasi materi per billboard (detik). |
| `minRotationSeconds` | `number` | ya | Batas bawah rotasi (detik) — mencegah pergantian terlalu sering. |
| `cacheTtlSeconds` | `number` | ya | Masa simpan materi di cache (detik). |
| `maxCreativeBytes` | `number` | ya | Ukuran file materi maksimum (byte). |
| `allowedMimes` | `readonly AdMime[]` | ya | — |
| `allowedHosts` | `readonly string[]` | ya | Domain sumber gambar yang diizinkan (selain asal yang sama). |
| `timeoutMs` | `number` | ya | Batas waktu tiap permintaan jaringan (ms). |
| `offlineFallback` | `boolean` | ya | Pakai materi dari cache saat offline. |
| `refreshSeconds` | `number` | ya | Seberapa sering konfigurasi diminta ulang (detik). |

### interface `AdConfigResponse` (baris 57–64)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `config` | `AdClientConfig` | ya | — |
| `creatives` | `readonly AdCreative[]` | ya | — |
| `demo` | `boolean` | ya | true = data demo/simulasi (bukan iklan berbayar). |
| `disabledBillboards` | `readonly string[]` | ya | Billboard yang dimatikan dari dashboard (menampilkan placeholder, tidak meminta iklan). |

### type `AdSystemStatus` (baris 67–67)

Status sistem iklan secara keseluruhan (untuk diagnostik & debug).

## `src/ads/AdVisibility.ts`

### interface `Box` (baris 6–11)

Ukuran keterlihatan billboard di layar. Murni. Milestone 1: dipakai untuk tidak menggambar area iklan yang di luar kamera. Milestone 2: dipakai untuk diagnostik keterlihatan (bukan bukti impresi berbayar).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `x` | `number` | ya | — |
| `y` | `number` | ya | — |
| `width` | `number` | ya | — |
| `height` | `number` | ya | — |

## `src/ads/billboard/BillboardConfig.ts`

### type `BillboardQuality` (baris 18–18)

auto = penuh, kecuali mode hemat baterai aktif (setengah resolusi). full = selalu resolusi penuh area iklan. low = selalu setengah resolusi (piksel lebih besar, tekstur ¼).

### interface `BillboardVisibility` (baris 20–26)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `minRatio` | `number` | ya | Porsi minimal area iklan yang harus terlihat di layar (0,1–1) agar billboard dianggap "terlihat" oleh AdVisibility. Di bawah 0 piksel terlihat, gambar iklan tidak digambar sama sekali. |

### interface `BillboardAdConfig` (baris 28–35)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `slot` | `string` | ya | Id Ad Slot dari src/data/adSlots.json (atau backend). |
| `enabled` | `boolean` | ya | Nonaktif = tidak pernah meminta iklan; papan menampilkan "DISEWAKAN". |
| `quality` | `BillboardQuality` | ya | — |
| `visibility` | `BillboardVisibility` | ya | — |

### interface `AdSlotDef` (baris 37–41)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `aspect` | `AdAspect` | ya | — |

## `src/ads/billboard/BillboardManager.ts`

### type `AdAvailability` (baris 18–18)

Ketersediaan materi iklan. Milestone 1 hanya placeholder/disabled; Milestone 2 menambah status materi dari jaringan iklan (memuat, cache, tayang, offline).

### interface `BillboardRecord` (baris 20–34)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `mapId` | `string` | ya | — |
| `variant` | `string` | ya | — |
| `x` | `number` | ya | Posisi sudut alas (ubin). Billboard selalu di permukaan tanah (z = 0); urutan gambar dari alas. |
| `y` | `number` | ya | — |
| `z` | `0` | ya | — |
| `footprint` | `{ readonly w: number; readonly d: number }` | ya | Ukuran alas (ubin). |
| `ad` | `BillboardAdConfig` | ya | — |
| `availability` | `AdAvailability` | ya | — |
| `placeholder` | `string` | ya | Kunci placeholder yang ditampilkan saat tidak ada materi iklan. |

## `src/ads/billboard/BillboardRenderer.ts`

### interface `Placed` (baris 29–39) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `rec` | `BillboardRecord` | ya | — |
| `image` | `Phaser.GameObjects.Image` | ya | — |
| `rect` | `Box` | ya | — |
| `surface` | `AdSurface` | ya | — |
| `quality` | `'full' | 'low'` | ya | — |
| `textureKey` | `string` | ya | — |
| `creativeId` | `string | null` | ya | Materi iklan yang sedang tampil (null = placeholder). |
| `visible` | `boolean` | ya | — |

## `src/ads/billboard/billboardTypes.ts`

### type `BillboardKind` (baris 10–10)

### type `BillboardSize` (baris 11–11)

### type `BillboardAxis` (baris 13–13)

x = papan di sumbu x (muka menghadap kiri-bawah layar), y = papan di sumbu y (muka menghadap kanan-bawah).

### type `BillboardFacing` (baris 14–14)

### type `AdAspect` (baris 16–16)

Rasio materi iklan yang cocok untuk area iklan.

### interface `BillboardTypeInfo` (baris 18–29)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `type` | `ObjectTypeId` | ya | — |
| `kind` | `BillboardKind` | ya | — |
| `size` | `BillboardSize` | ya | — |
| `axis` | `BillboardAxis` | ya | — |
| `facing` | `BillboardFacing` | ya | — |
| `surface` | `{ readonly w: number; readonly h: number }` | ya | Ukuran area iklan dalam piksel seni (density 2), sebelum digeser isometrik. |
| `aspect` | `AdAspect` | ya | — |
| `height` | `number` | ya | Tinggi sprite di atas tanah (piksel dunia), untuk pemeriksaan tumpang-tindih di layar. |

### interface `Family` (baris 31–38) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `base` | `string` | ya | — |
| `kind` | `BillboardKind` | ya | — |
| `size` | `BillboardSize` | ya | — |
| `surface` | `{ readonly w: number; readonly h: number }` | ya | — |
| `aspect` | `AdAspect` | ya | — |
| `height` | `number` | ya | — |

## `src/ads/billboard/placement.ts`

### interface `PlacementIssue` (baris 16–20)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `billboardId` | `string` | ya | — |
| `level` | `'error' | 'warning'` | ya | — |
| `message` | `string` | ya | — |

### interface `Foot` (baris 29–34) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `x0` | `number` | ya | — |
| `y0` | `number` | ya | — |
| `x1` | `number` | ya | — |
| `y1` | `number` | ya | — |

## `src/ads/billboard/shear.ts`

### type `ShearSkew` (baris 9–9)

Geser (shear) gambar iklan datar agar menempel pada muka billboard isometrik 2:1. Murni (tanpa DOM/Phaser): bekerja pada buffer RGBA. Rumusnya sama persis dengan tools/pixel-art/billboards.py (shear_top) sehingga gambar pas piksel demi piksel dengan bingkai. Tidak ada interpolasi: setiap kolom hanya dipindah turun bilangan bulat piksel (pixel art tetap tajam).

### interface `AdSurface` (baris 12–20)

Area iklan pada sprite billboard (piksel seni, relatif jangkar sprite).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `x` | `number` | ya | Kiri-atas kotak pembatas area yang sudah digeser. |
| `y` | `number` | ya | — |
| `w` | `number` | ya | Ukuran gambar iklan sebelum digeser. |
| `h` | `number` | ya | — |
| `skew` | `ShearSkew` | ya | — |

### interface `RgbaImage` (baris 22–26)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `width` | `number` | ya | — |
| `height` | `number` | ya | — |
| `data` | `Uint8ClampedArray` | ya | — |

## `src/analytics/analytics.ts`

### type `Params` (baris 14–14) · internal

## `src/audio/AudioSettings.ts`

### interface `AudioSettings` (baris 2–7)

Pengaturan audio disimpan terpisah dari save permainan (berlaku juga di menu utama).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `music` | `number` | ya | — |
| `sfx` | `number` | ya | — |
| `ambience` | `number` | ya | — |
| `muted` | `boolean` | ya | — |

## `src/audio/AudioSystem.ts`

### type `SfxName` (baris 5–6)

### type `Ambience` (baris 10–10)

## `src/audio/music.ts`

### interface `Note` (baris 5–13)

Musik latar prosedural bernuansa gamelan/keroncong malam: tangga nada pelog-ish, pola bonang + gong + bas petik. Data murni (diuji).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `beat` | `number` | ya | Ketukan mulai dalam satu putaran. |
| `freq` | `number` | ya | Frekuensi Hz. |
| `dur` | `number` | ya | — |
| `voice` | `'bonang' | 'gong' | 'bass' | 'pluck'` | ya | — |
| `vel` | `number` | ya | — |

## `src/cloud/CloudSync.ts`

### type `Fb` (baris 11–11) · internal

### type `SyncStatus` (baris 48–48)

## `src/cloud/firebase.ts`

### interface `CloudUser` (baris 31–36)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `uid` | `string` | ya | — |
| `email` | `string | null` | ya | — |
| `name` | `string | null` | ya | — |
| `provider` | `'google' | 'email'` | ya | — |

### interface `CloudSaveDoc` (baris 80–88)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `text` | `string` | ya | — |
| `day` | `number` | ya | — |
| `money` | `number` | ya | — |
| `savedAt` | `string` | ya | — |
| `version` | `string` | ya | — |
| `sig` | `string` | ya | SHA-256(SALT + text), dicek aturan Firestore. |

### type `ScoreField` (baris 100–100)

---------- Leaderboard: scores/{uid} ----------

### interface `ScoreDoc` (baris 102–109)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `username` | `string` | ya | — |
| `longestDay` | `number` | ya | — |
| `bestDayRevenue` | `number` | ya | — |
| `bestDayProfit` | `number` | ya | — |
| `worstDayLoss` | `number` | ya | — |
| `peakMoney` | `number` | ya | — |

### interface `ScoreRow` (baris 111–113)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `uid` | `string` | ya | — |

### interface `Profile` (baris 135–139)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `username` | `string` | ya | — |
| `changedAt` | `number | null` | ya | Kapan terakhir diganti (ms). |

## `src/config/balanceConfig.ts`

### interface `PopularityTierConfig` (baris 4–10)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `min` | `number` | ya | — |
| `max` | `number` | ya | — |
| `label` | `string` | ya | — |
| `description` | `string` | ya | — |

## `src/config/gameConfig.ts`

### type `GameConfig` (baris 60–60)

## `src/config/graphicsSettings.ts`

### type `GraphicsQuality` (baris 5–5)

Kualitas grafis. "hemat" untuk ponsel lemah: dibatasi 30 FPS, peta cahaya resolusi setengah & diperbarui lebih jarang, partikel hujan lebih sedikit. "auto" memilih sendiri dari kemampuan perangkat.

### interface `DeviceHints` (baris 9–13)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `cores` | `number` | tidak | — |
| `memoryGb` | `number` | tidak | — |
| `touch` | `boolean` | tidak | — |

## `src/config/motionSettings.ts`

### type `MotionMode` (baris 6–6)

Pengaturan Animasi (0.23.0): Normal / Minimal / Kurangi gerak. Bawaan mengikuti `prefers-reduced-motion` perangkat. Disimpan per perangkat di LocalStorage (tidak masuk save). Animasi gameplay (pelanggan berjalan, melayani) tetap berjalan; yang dikurangi hanya gerak hiasan.

### interface `MotionProfile` (baris 8–19)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `particles` | `number` | ya | Pengali jumlah partikel hiasan (asap, hujan, kilau). |
| `flicker` | `boolean` | ya | Lampu berkedip. |
| `bob` | `boolean` | ya | Gelembung naik-turun. |
| `cameraTween` | `boolean` | ya | Kamera bergeser dengan animasi (false = langsung pindah). |
| `calmLife` | `boolean` | ya | Penjual & kucing lebih tenang (jarang jalan santai). |

## `src/config/uiSettings.ts`

### interface `StoredUi` (baris 4–6) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `autoScroll` | `boolean` | tidak | — |

## `src/core/EventBus.ts`

### type `Listener` (baris 6–6) · internal

Event bus bertipe (tanpa ketergantungan Phaser) untuk komunikasi antar-modul. Sistem gameplay, UI, dan scene saling bicara lewat event, bukan saling import.

### type `EmitArgs` (baris 7–7) · internal

## `src/core/GameEvents.ts`

### type `SimSpeed` (baris 4–4)

Kecepatan simulasi: 0 = jeda.

### type `NotificationKind` (baris 6–6)

### interface `StateChange` (baris 8–13)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `state` | `Readonly<GameState>` | ya | — |
| `prev` | `Readonly<GameState>` | ya | — |
| `reason` | `string` | ya | Alasan perubahan, berguna untuk log & notifikasi (mis. "beli-bahan"). |

### type `PanelId` (baris 16–16)

Daftar seluruh event lintas modul beserta tipe payload-nya.

### interface `GameEvents` (baris 18–57)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `'state:changed'` | `StateChange` | ya | — |
| `'notify'` | `{ message: string; kind: NotificationKind; durationMs?: number }` | ya | — |
| `'camera:zoom-in'` | `void` | ya | — |
| `'camera:zoom-out'` | `void` | ya | — |
| `'camera:focus-home'` | `void` | ya | — |
| `'camera:zoom-changed'` | `{ zoom: number; min: number; max: number }` | ya | — |
| `'save:completed'` | `{ savedAt: string }` | ya | — |
| `'ui:open-pause-menu'` | `void` | ya | — |
| `'sales:start-request'` | `void` | ya | — |
| `'sales:set-speed'` | `{ speed: SimSpeed }` | ya | — |
| `'sales:speed-changed'` | `{ speed: SimSpeed }` | ya | — |
| `'sales:status'` | `{ seatsTaken: number; seatsTotal: number; groups: number }` | ya | — |
| `'sales:ended'` | `void` | ya | — |
| `'ui:open-panel'` | `{ panel: PanelId; tab?: string }` | ya | — |
| `'story:hint'` | `{ show: boolean; kind?: 'bubble' | 'order' | 'bar' | 'branch' }` | ya | Petunjuk sekali "ketuk gelembung" (cerita). |
| `'story:notice'` | `import('../systems/GameActions').StoryNotice` | ya | Kabar dari sistem cerita (bab baru, tahap hubungan, akhir). |
| `'world:rebuild'` | `{ reopen?: PanelId; inPlace?: boolean } | undefined` | ya | Bangun ulang dunia. `inPlace`: ganti objek peta tanpa memuat ulang adegan & tanpa menutup panel (upgrade). |
| `'achievement:unlocked'` | `{ id: string }` | ya | Pencapaian baru didapat. |
| `'settings:graphics-changed'` | `{ lowPower: boolean }` | ya | Kualitas grafis diubah dari pengaturan. |
| `'ui:panel-closed'` | `{ panel: 'shop' | 'kitchen' }` | ya | — |
| `'ui:pause-menu-closed'` | `void` | ya | — |
| `'game:return-to-menu'` | `void` | ya | — |
| `'cloud:save-replaced'` | `void` | ya | Save di perangkat diganti dengan save dari akun. |
| `'system:toggle-fullscreen'` | `void` | ya | — |
| `'system:fullscreen-changed'` | `{ active: boolean }` | ya | — |

## `src/core/GameState.ts`

### type `WeatherKind` (baris 9–9)

### type `GamePhase` (baris 12–12)

Fase dalam satu hari permainan (lihat siklus harian di dokumen desain).

### interface `PlayerState` (baris 17–24)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `money` | `number` | ya | Uang dalam Rupiah (bilangan bulat). |
| `popularity` | `number` | ya | Popularitas 0–100. |
| `loyalty` | `number` | ya | Loyalitas pelanggan 0–100: peluang pelanggan lama kembali (naik jika puas berhari-hari). |

### interface `CalendarState` (baris 26–31)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `day` | `number` | ya | Hari permainan, mulai dari 1. |
| `clockMinutes` | `number` | ya | Menit sejak 00.00 hari itu. Boleh > 1440 untuk jam lewat tengah malam. |

### interface `StockBatch` (baris 34–40)

Satu kelompok stok dengan tanggal kedaluwarsa & modal per satuan yang sama.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `qty` | `number` | ya | — |
| `expiresDay` | `number | null` | ya | Hari terakhir stok masih layak (kedaluwarsa setelah hari ini berakhir); null = awet. |
| `unitCost` | `number` | ya | Modal per satuan (Rupiah, boleh pecahan) — dipakai menghitung HPP. |

### interface `InventoryState` (baris 42–47)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `ingredients` | `Record<string, StockBatch[]>` | ya | Bahan mentah: id bahan → batch (urut dari yang paling cepat kedaluwarsa). |
| `products` | `Record<string, StockBatch[]>` | ya | Produk matang siap jual: id resep → batch. |

### interface `DayLedger` (baris 50–95)

Catatan transaksi hari berjalan (dasar laporan harian di Stage 4).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `day` | `number` | ya | — |
| `purchaseTotal` | `number` | ya | — |
| `purchaseCount` | `number` | ya | — |
| `prepared` | `Record<string, number>` | ya | id resep → porsi yang dimasak hari ini |
| `cookingCost` | `number` | ya | Modal bahan yang terpakai untuk memasak hari ini. |
| `revenue` | `number` | ya | Pendapatan penjualan hari ini. |
| `costOfSales` | `number` | ya | Modal (HPP) dari produk yang terjual hari ini. |
| `customers` | `number` | ya | Jumlah rombongan pelanggan yang datang. |
| `served` | `number` | ya | Mendapat semua pesanan (termasuk pengganti). |
| `partial` | `number` | ya | Mendapat sebagian pesanan. |
| `leftEmpty` | `number` | ya | Pergi tanpa membeli karena pesanan habis. |
| `leftWaiting` | `number` | ya | Pergi karena tempat penuh / menunggu terlalu lama. |
| `sold` | `Record<string, number>` | ya | id resep → porsi terjual |
| `missed` | `Record<string, number>` | ya | id resep → porsi yang dicari tapi habis |
| `satisfactionSum` | `number` | ya | — |
| `happy` | `number` | ya | Rombongan sangat puas (≥ 85) — berpotensi merekomendasikan. |
| `unhappy` | `number` | ya | Rombongan tidak puas (&lt; 40). |
| `ads` | `string[]` | ya | Iklan aktif hari ini. |
| `promotionCost` | `number` | ya | — |
| `operationalCost` | `number` | ya | — |
| `upgradeCost` | `number` | ya | Uang yang dipakai membeli upgrade hari ini (investasi, dicatat terpisah). |
| `bankIncome` | `number` | ya | Bunga & bonus deposito yang didapat hari ini. |
| `loanCost` | `number` | ya | Bunga pinjaman yang bertambah hari ini. |
| `moveCost` | `number` | ya | Biaya pindah lokasi hari ini. |
| `securityCost` | `number` | tidak | Uang keamanan yang dibayar ke ormas hari ini (0.18.0). Tidak ada di catatan lama. |

### interface `DailyEvent` (baris 98–101)

Event acak hari ini (beserta pesanan borongan jika ada).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `bulk` | `{ recipeId: string; qty: number; unitPrice: number; status: 'menunggu' | 'terkirim' | 'gagal' } | null` | ya | — |

### type `DepositTerm` (baris 103–103)

### interface `Deposit` (baris 105–112)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `number` | ya | — |
| `principal` | `number` | ya | — |
| `interest` | `number` | ya | Bunga yang sudah terkumpul (ikut dicairkan). |
| `startDay` | `number` | ya | — |
| `termDays` | `DepositTerm` | ya | — |

### interface `Loan` (baris 114–122)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `principal` | `number` | ya | Sisa pokok. |
| `interest` | `number` | ya | Bunga terutang yang belum dibayar. |
| `borrowed` | `number` | ya | — |
| `startDay` | `number` | ya | — |
| `termDays` | `DepositTerm` | ya | — |

### interface `BankState` (baris 124–132)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `deposits` | `Deposit[]` | ya | — |
| `loan` | `Loan | null` | ya | — |
| `nextId` | `number` | ya | — |
| `totalInterestEarned` | `number` | ya | — |
| `totalInterestPaid` | `number` | ya | — |
| `depositsMatured` | `number` | ya | — |
| `loansRepaid` | `number` | ya | — |

### interface `DayReport` (baris 135–189)

Laporan keuangan & operasional satu hari (dibuat saat tutup).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `day` | `number` | ya | — |
| `customers` | `number` | ya | — |
| `served` | `number` | ya | — |
| `partial` | `number` | ya | — |
| `leftEmpty` | `number` | ya | — |
| `leftWaiting` | `number` | ya | — |
| `avgSatisfaction` | `number` | ya | — |
| `revenue` | `number` | ya | — |
| `ingredientCost` | `number` | ya | — |
| `promotionCost` | `number` | ya | — |
| `operationalCost` | `number` | ya | — |
| `netProfit` | `number` | ya | Arus kas hari ini: penjualan − belanja − promosi − operasional. |
| `costOfSales` | `number` | ya | — |
| `grossProfit` | `number` | ya | — |
| `topSellers` | `[string, number][]` | ya | — |
| `leastSold` | `[string, number, number][]` | ya | Produk dimasak tapi paling sedikit terjual: [id, terjual, dimasak]. |
| `soldOut` | `[string, number][]` | ya | Produk yang dicari tapi habis: [id, jumlah dicari]. |
| `leftovers` | `[string, number][]` | ya | — |
| `wasted` | `[string, number, 'produk' | 'bahan'][]` | ya | Stok yang basi malam ini: [id, jumlah, jenis]. |
| `wasteCost` | `number` | ya | — |
| `popularityBefore` | `number` | ya | — |
| `popularityAfter` | `number` | ya | — |
| `loyaltyAfter` | `number` | ya | — |
| `moneyEnd` | `number` | ya | — |
| `ads` | `string[]` | ya | — |
| `upgradeCost` | `number` | ya | — |
| `weather` | `WeatherKind` | ya | — |
| `bankIncome` | `number` | ya | — |
| `loanCost` | `number` | ya | — |
| `bankMatured` | `number` | ya | Deposito jatuh tempo yang dicairkan ke kas malam ini. |
| `loanAutoPaid` | `number` | ya | Pinjaman jatuh tempo yang otomatis dipotong dari kas. |
| `depositsUsed` | `number` | ya | Deposito yang dicairkan otomatis untuk menutup kas minus. |
| `reviewDelta` | `number` | ya | Perubahan popularitas dari ulasan food vlogger (event). |
| `moveCost` | `number` | ya | — |
| `mapId` | `string` | ya | Lokasi berjualan hari itu. |
| `event` | `DailyEvent | null` | ya | — |
| `debtDays` | `number` | ya | Hari berturut-turut kas minus (peringatan bangkrut). |
| `online` | `OnlineDayReport | null` | tidak | Pesanan online hari itu (0.13.0). Tidak ada di laporan lama. |
| `branches` | `BranchDayReport[] | null` | tidak | Hasil cabang hari ini (0.14.0). |
| `challenges` | `ChallengeDayReport | null` | tidak | Tantangan kampung hari itu (0.18.0). |

### type `DeliveryMode` (baris 193–193)

---------- Pesanan online (0.13.0) ----------

### type `OnlineOrderStatus` (baris 194–194)

### interface `OnlineOrderItem` (baris 196–199)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `recipeId` | `string` | ya | — |
| `qty` | `number` | ya | — |

### interface `OnlineOrder` (baris 201–230)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `number` | ya | — |
| `buyer` | `string` | ya | — |
| `area` | `string` | ya | — |
| `km` | `number` | ya | — |
| `items` | `OnlineOrderItem[]` | ya | — |
| `note` | `{ id: string; text: string; extraMinutes: number; extraItem: string | null } | null` | ya | — |
| `noteHonored` | `boolean` | ya | Pemain memilih memenuhi catatan saat menerima. |
| `value` | `number` | ya | Nilai menu (setelah diskon event). |
| `fee` | `number` | ya | Ongkir dari pembeli. |
| `status` | `OnlineOrderStatus` | ya | — |
| `createdMinute` | `number` | ya | Semua menit adalah menit permainan sesi hari itu (bisa > 1440 lewat tengah malam). |
| `expiresMinute` | `number` | ya | — |
| `acceptedMinute` | `number | null` | ya | — |
| `readyMinute` | `number | null` | ya | — |
| `pickupMinute` | `number | null` | ya | Ojol: jadwal driver tiba. Kurir: saat berangkat. |
| `deliveredMinute` | `number | null` | ya | — |
| `dueMinute` | `number | null` | ya | — |
| `tripId` | `number | null` | ya | — |
| `late` | `boolean` | ya | — |
| `cold` | `boolean` | ya | — |
| `cancelReason` | `string | null` | ya | — |
| `source` | `number | null` | tidak | Sumber pengiriman (0.15.0): slot cabang, atau tidak ada/null = toko utama. |

### interface `CourierTrip` (baris 232–237)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `number` | ya | — |
| `departMinute` | `number` | ya | — |
| `returnMinute` | `number` | ya | — |
| `orderIds` | `number[]` | ya | — |

### interface `OnlineDayReport` (baris 239–258)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `generated` | `number` | ya | — |
| `accepted` | `number` | ya | — |
| `delivered` | `number` | ya | — |
| `late` | `number` | ya | — |
| `cancelled` | `number` | ya | — |
| `rejected` | `number` | ya | — |
| `expired` | `number` | ya | — |
| `gross` | `number` | ya | Nilai menu yang terkirim. |
| `commission` | `number` | ya | — |
| `feesKept` | `number` | ya | Ongkir yang masuk kas (kurir sendiri). |
| `wage` | `number` | ya | — |
| `ratingChange` | `number` | ya | — |
| `popularityDelta` | `number` | ya | — |
| `fromBranch` | `number` | tidak | Pesanan yang dikirim dari cabang & biaya antar cabang (0.15.0). |
| `branchFees` | `number` | tidak | — |

### interface `OnlineState` (baris 260–282)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `mode` | `DeliveryMode | null` | ya | null = belum memilih cara mengantar (pesanan online belum masuk). |
| `enabled` | `boolean` | ya | Pemain bisa mematikan pesanan online sementara (tidak ada pesanan baru). |
| `prices` | `Record<string, number>` | ya | Harga khusus pesanan online per resep. Tidak ada = ikut harga di tempat. |
| `rating` | `number` | ya | Rating kemitraan 0–100. |
| `orders` | `OnlineOrder[]` | ya | — |
| `nextId` | `number` | ya | — |
| `trips` | `CourierTrip[]` | ya | — |
| `today` | `OnlineDayReport` | ya | — |
| `event` | `{ id: string; day: number } | null` | ya | Event pesanan online (terpisah dari event harian). |
| `lastEventDay` | `number` | ya | — |
| `flags` | `{ /** Petunjuk pesanan online pertama sudah ditampilkan. */ orderHint: boolean; /** Petunjuk "Upgrade, Promosi, dan Bank` | ya | — |

### type `BranchStatus` (baris 288–288)

### interface `BranchStaff` (baris 290–298)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `name` | `string` | ya | — |
| `plan` | `WagePlanId` | ya | — |
| `hiredDay` | `number` | ya | — |
| `boundUntil` | `number` | ya | Pilihan gaji terikat sampai hari ini (mingguan/bulanan). |
| `lateStreak` | `number` | ya | Berapa hari berturut-turut gaji telat. |

### interface `Branch` (baris 300–318)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `slot` | `number` | ya | — |
| `name` | `string` | ya | — |
| `mapId` | `string` | ya | — |
| `open` | `boolean` | ya | — |
| `staff` | `BranchStaff | null` | ya | — |
| `everHired` | `boolean` | ya | Pernah punya karyawan (merekrut lagi kena biaya). |
| `stock` | `Record<string, StockBatch[]>` | ya | — |
| `upgrades` | `string[]` | ya | — |
| `popularity` | `number` | ya | — |
| `openedDay` | `number` | ya | — |
| `lastMoveDay` | `number` | ya | — |
| `dayStart` | `Record<string, number>` | ya | Stok di awal hari & kiriman hari ini, untuk rincian terjual/tersisa/terbuang. |
| `shipped` | `Record<string, number>` | ya | — |
| `onlineOut` | `Record<string, number>` | tidak | Porsi yang diambil pesanan online hari ini (0.15.0). |

### interface `BranchDayReport` (baris 320–342)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `slot` | `number` | ya | — |
| `name` | `string` | ya | — |
| `mapId` | `string` | ya | — |
| `status` | `BranchStatus` | ya | — |
| `eventId` | `string | null` | ya | — |
| `staffName` | `string | null` | ya | — |
| `portions` | `number` | ya | — |
| `revenue` | `number` | ya | — |
| `shrink` | `number` | ya | — |
| `operational` | `number` | ya | — |
| `wage` | `number` | ya | — |
| `wageLate` | `boolean` | ya | — |
| `staffQuit` | `boolean` | ya | — |
| `net` | `number` | ya | — |
| `popularityDelta` | `number` | ya | — |
| `received` | `Record<string, number>` | ya | — |
| `sold` | `Record<string, number>` | ya | — |
| `left` | `Record<string, number>` | ya | — |
| `wasted` | `Record<string, number>` | ya | — |
| `online` | `Record<string, number>` | tidak | Porsi yang terkirim lewat pesanan online (sudah termasuk di `sold`). |

### interface `BranchesState` (baris 344–347)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `list` | `Branch[]` | ya | — |
| `flags` | `{ hint: boolean }` | ya | — |

### interface `HistoryEntry` (baris 370–394)

Ringkasan per hari untuk statistik jangka panjang.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `day` | `number` | ya | — |
| `revenue` | `number` | ya | — |
| `netProfit` | `number` | ya | — |
| `customers` | `number` | ya | — |
| `avgSatisfaction` | `number` | ya | — |
| `popularity` | `number` | ya | — |
| `money` | `number` | ya | — |
| `ingredientCost` | `number` | tidak | ---- Ringkasan tambahan untuk Riwayat penjualan (0.14.1). Tidak ada di riwayat lama. ---- |
| `operationalCost` | `number` | tidak | — |
| `served` | `number` | tidak | — |
| `leftEmpty` | `number` | tidak | — |
| `topSellers` | `[string, number][]` | tidak | 3 menu terlaris: [id resep, porsi]. |
| `weather` | `WeatherKind` | tidak | — |
| `eventId` | `string | null` | tidak | — |
| `mapId` | `string` | tidak | — |
| `onlineDelivered` | `number` | tidak | — |
| `onlineNet` | `number` | tidak | — |
| `branchNet` | `number` | tidak | — |
| `wasteCost` | `number` | tidak | — |
| `report` | `DayReport` | tidak | Salinan lengkap laporan hari itu (0.14.2) — untuk detail riwayat. Tidak ada di riwayat lama. |

### interface `LifetimeStats` (baris 396–412)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `totalPurchases` | `number` | ya | — |
| `totalPortionsPrepared` | `number` | ya | — |
| `totalRevenue` | `number` | ya | — |
| `totalCustomers` | `number` | ya | — |
| `totalPortionsSold` | `number` | ya | — |
| `bulkDelivered` | `number` | ya | Pesanan borongan (event) yang berhasil dikirim. |
| `perfectDays` | `number` | ya | Hari tanpa satu pun pelanggan kecewa (min. 10 rombongan). |
| `bestDayRevenue` | `number` | tidak | Rekor leaderboard (0.15.1): pendapatan terbanyak dalam satu hari (toko + cabang) & kas tertinggi saat tutup hari. |
| `bestDayProfit` | `number` | tidak | Laba bersih terbesar & rugi terbesar (angka positif) dalam satu hari. |
| `worstDayLoss` | `number` | tidak | — |
| `peakMoney` | `number` | tidak | — |

### type `NewsStatus` (baris 415–415)

Status satu kabar kampung yang sudah sampai ke pemain.

### interface `NewsRecord` (baris 417–421)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `status` | `NewsStatus` | ya | — |
| `receivedDay` | `number` | ya | Hari kalender kabar diterima (pembicara mampir / masuk log). |

### interface `RelationState` (baris 423–434)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `points` | `number` | ya | Poin kedekatan (pelayanan baik, menu favorit, mengobrol). |
| `stage` | `RelationStage` | ya | Tahap hubungan 0–3 (tidak turun, kecuali karena pilihan cerita). |
| `talks` | `number` | ya | Berapa kali sudah mengobrol. |
| `lastTalkDay` | `number` | ya | Hari kalender terakhir mengobrol (maks. satu obrolan per hari). |
| `lastVisitDay` | `number` | ya | Hari kalender terakhir mampir. |

### interface `StoryState` (baris 437–458)

Cerita "Kabar Kampung & Buku Dapur Kardi".

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `startDay` | `number` | ya | Hari kalender saat cerita dimulai (hari cerita 1). Save lama mulai dari hari saat diperbarui. |
| `news` | `Record<string, NewsRecord>` | ya | — |
| `relations` | `Record<string, RelationState>` | ya | — |
| `chapters` | `Record<number, number>` | ya | Bab buku resep yang terbuka: nomor bab → hari kalender dibuka. |
| `chaptersSeen` | `number[]` | ya | Bab yang sudah dibaca pemain (untuk tanda "baru"). |
| `flags` | `{ /** Pernah belanja bahan saat berjualan di Pinggir Pasar. */ pasar: boolean; /** Petunjuk "ketuk gelembung" sudah dita` | ya | — |
| `choice` | `ChoiceId | null` | ya | — |
| `choiceDay` | `number` | ya | Hari kalender saat memilih keputusan. |
| `ending` | `EndingId | null` | ya | — |
| `endingSeen` | `boolean` | ya | Layar akhir cerita sudah ditampilkan. |

### interface `GameSettings` (baris 475–479)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `musicVolume` | `number` | ya | — |
| `sfxVolume` | `number` | ya | — |
| `muted` | `boolean` | ya | — |

### interface `GameState` (baris 481–527)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `tampered` | `boolean` | tidak | Save pernah diubah di luar game (segel tidak cocok) — tidak boleh masuk leaderboard. |
| `player` | `PlayerState` | ya | — |
| `calendar` | `CalendarState` | ya | — |
| `weather` | `WeatherKind` | ya | — |
| `phase` | `GamePhase` | ya | — |
| `inventory` | `InventoryState` | ya | — |
| `unlockedRecipes` | `string[]` | ya | Resep yang sudah terbuka (urutan saat dibuka). |
| `ledger` | `DayLedger` | ya | — |
| `stats` | `LifetimeStats` | ya | — |
| `settings` | `GameSettings` | ya | — |
| `lastReport` | `DayReport | null` | ya | Laporan hari terakhir yang ditutup (ditampilkan lagi jika game dimuat saat evaluasi). |
| `upgrades` | `string[]` | ya | Upgrade yang dimiliki (urut pembelian). |
| `prices` | `Record<string, number>` | ya | Harga jual yang diatur pemain: id resep → Rupiah (tanpa entri = harga default). |
| `debtDays` | `number` | ya | Berapa hari berturut-turut kas minus saat tutup (3 = bangkrut). |
| `bankrupt` | `boolean` | ya | Usaha sudah bangkrut (permainan selesai). |
| `tutorial` | `number` | ya | Langkah tutorial (TUTORIAL_DONE = selesai/dilewati). |
| `mapId` | `string` | ya | Lokasi usaha (lihat locations.json). |
| `lastMoveDay` | `number` | ya | Hari terakhir pindah lokasi (maksimal sekali sehari). |
| `event` | `DailyEvent | null` | ya | Event acak hari ini. |
| `bank` | `BankState` | ya | — |
| `achievements` | `Record<string, number>` | ya | Pencapaian: id → hari didapat. |
| `history` | `HistoryEntry[]` | ya | Riwayat harian (maks. HISTORY_LIMIT hari terakhir). |
| `story` | `StoryState` | ya | Cerita kampung (kabar, hubungan, buku resep). |
| `online` | `OnlineState` | ya | Pesanan online & pengantaran (0.13.0). |
| `branches` | `BranchesState` | ya | Cabang angkringan (0.14.0). |
| `challenges` | `ChallengeState` | ya | Tantangan kampung: kucing liar, ODGJ, ormas, dan kenalan nakes/polisi (0.18.0). |
| `npcSocial` | `NpcSocialState` | ya | Obrolan warga acak: riwayat untuk cooldown & ingatan warga (0.22.0). Tanpa efek ekonomi. |

### interface `NpcSocialState` (baris 530–535)

Riwayat obrolan warga (save v14).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `recent` | `{ id: string; day: number }[]` | ya | Obrolan yang sudah muncul (maks. 60) untuk cooldown. |
| `residents` | `Record<string, { lastTopic: string; talks: number; lastDay: number }>` | ya | Ingatan per warga (maks. 24): topik terakhir, jumlah obrolan, hari terakhir. |

### type `ChallengeKind` (baris 545–545)

---------- Tantangan kampung (0.18.0) ----------

### type `AllyKind` (baris 546–546)

### interface `ChallengeLogEntry` (baris 549–559)

Satu kejadian tantangan untuk laporan hari.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `kind` | `ChallengeKind` | ya | — |
| `minute` | `number` | ya | Menit permainan kejadian. |
| `result` | `string` | ya | Ringkasan hasil, mis. 'dicuri', 'dicegah', 'halus', 'warga', 'gagal', 'bayar', 'usir', 'kalah', 'ditangkap', 'pergi'. |
| `cost` | `number` | ya | Uang yang keluar (ormas). |
| `portions` | `Record<string, number>` | ya | Porsi yang hilang/diberikan: id resep → jumlah. |

### type `ChallengeStatus` (baris 561–561)

### interface `ChallengeDay` (baris 564–571)

Rencana tantangan untuk satu hari berjualan.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `day` | `number` | ya | — |
| `cats` | `number[]` | ya | Menit kedatangan kucing liar (tiap entri = satu kali datang). |
| `odgj` | `{ minute: number; status: ChallengeStatus } | null` | ya | — |
| `ormas` | `{ minute: number; amount: number; status: ChallengeStatus } | null` | ya | — |
| `log` | `ChallengeLogEntry[]` | ya | — |

### interface `AllyState` (baris 573–579)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `heart` | `number` | ya | Hati 0–5. Penuh = mampir ke semua lokasi & menolong saat tantangan. |
| `talks` | `number` | ya | — |
| `lastTalkDay` | `number` | ya | — |
| `lastVisitDay` | `number` | ya | — |

### interface `ChallengeState` (baris 581–588)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `today` | `ChallengeDay | null` | ya | — |
| `lastOdgjDay` | `number` | ya | — |
| `lastOrmasDay` | `number` | ya | — |
| `allies` | `Record<string, AllyState>` | ya | — |
| `stats` | `{ catsStolen: number; catsBlocked: number; odgjCalmed: number; ormasPaid: number; ormasRepelled: number; arrests: number` | ya | — |
| `flags` | `{ hint: boolean }` | ya | — |

### interface `ChallengeDayReport` (baris 602–605)

Ringkasan tantangan di laporan hari.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `log` | `ChallengeLogEntry[]` | ya | — |
| `cost` | `number` | ya | — |

## `src/data/branches.ts`

### interface `BranchSlotDef` (baris 14–20)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `slot` | `number` | ya | — |
| `name` | `string` | ya | — |
| `openCost` | `number` | ya | — |
| `minLevel` | `number` | ya | — |
| `minPopularity` | `number` | ya | — |

### interface `BranchUpgradeDef` (baris 22–36)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `icon` | `string` | ya | — |
| `cost` | `number` | ya | — |
| `description` | `string` | ya | — |
| `effects` | `{ readonly shelfDays?: number; readonly performance?: number; readonly shrinkFactor?: number; readonly demand?: number; ` | ya | — |

### type `WagePlanId` (baris 38–38)

### interface `WagePlanDef` (baris 40–46)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `WagePlanId` | ya | — |
| `name` | `string` | ya | — |
| `amount` | `number` | ya | — |
| `periodDays` | `number` | ya | — |
| `description` | `string` | ya | — |

## `src/data/catalog.ts`

### type `IconShape` (baris 16–16)

### interface `ItemIcon` (baris 18–22)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `shape` | `IconShape` | ya | — |
| `color` | `string` | ya | — |
| `accent` | `string` | ya | — |

### interface `IngredientDef` (baris 24–40)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `unit` | `string` | ya | Satuan stok yang dipakai resep, mis. "butir", "takar". |
| `pack` | `string` | ya | Label kemasan saat membeli, mis. "1 kg (16 butir)". |
| `packSize` | `number` | ya | Jumlah satuan stok per kemasan. |
| `basePrice` | `number` | ya | Harga dasar per kemasan (Rupiah) pada Hari 1. |
| `shelfLifeDays` | `number | null` | ya | Umur simpan dalam hari; null = awet. |
| `chilled` | `boolean` | ya | Bahan dingin (es, air) — paling diuntungkan kulkas. |
| `icon` | `ItemIcon` | ya | — |

### type `UnlockCondition` (baris 42–48)

### type `RecipeCategory` (baris 50–50)

### interface `RecipeDef` (baris 52–65)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `category` | `RecipeCategory` | ya | — |
| `salePrice` | `number` | ya | Harga jual default per porsi. |
| `ingredients` | `Readonly<Record<string, number>>` | ya | Kebutuhan bahan per porsi (id bahan → jumlah satuan). |
| `unlock` | `UnlockCondition` | ya | — |
| `shelfLifeDays` | `number` | ya | Umur simpan produk matang: 0 = habis/basi di akhir hari yang sama. |
| `tags` | `readonly string[]` | ya | — |
| `icon` | `ItemIcon` | ya | — |

### interface `Catalog` (baris 67–74)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `ingredients` | `readonly IngredientDef[]` | ya | — |
| `recipes` | `readonly RecipeDef[]` | ya | — |
| `ingredient` | `IngredientDef` | ya | — |
| `recipe` | `RecipeDef` | ya | — |
| `hasIngredient` | `boolean` | ya | — |
| `hasRecipe` | `boolean` | ya | — |

## `src/data/challenges.ts`

### type `FameTier` (baris 16–16)

Data tantangan kampung (0.18.0): kucing liar, ODGJ, ormas, serta dua kenalan (nakes & polisi) yang menolong saat hatinya penuh.

### interface `ChallengeConfig` (baris 19–47)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `graceDays` | `number` | ya | — |
| `tiers` | `Readonly<Record<FameTier, { readonly maxPopularity: number }>>` | ya | — |
| `cat` | `{ readonly chances: Readonly<Record<FameTier, readonly number[]>>; readonly portions: Readonly<Record<FameTier, readonly` | ya | — |
| `odgj` | `{ readonly chance: Readonly<Record<FameTier, number>>; readonly minGapDays: number; readonly untilMinute: number; readon` | ya | — |
| `ormas` | `{ readonly chance: Readonly<Record<FameTier, number>>; readonly minGapDays: number; readonly rateMin: number; readonly r` | ya | — |
| `allies` | `{ readonly maxHeart: number; readonly homeVisitChance: number; readonly awayVisitChance: number }` | ya | — |

### interface `AllyDef` (baris 51–59)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `kind` | `AllyKind` | ya | — |
| `homeLocation` | `string` | ya | Lokasi tempat berkenalan (hati &lt; 5 hanya mampir di sini). |
| `hearts` | `readonly (readonly string[])[]` | ya | Obrolan per jumlah hati 0–5. |
| `favoriteHints` | `Readonly<Record<string, string>>` | ya | Petunjuk pesanan kesukaan: id resep → cara dia menyebutnya (minigame Pesanan kesukaan, 0.18.1). |

### interface `AllyRaw` (baris 61–66) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `kind` | `AllyKind` | ya | — |
| `homeLocation` | `string` | ya | — |
| `talk` | `readonly (readonly string[])[]` | ya | — |
| `favoriteHints` | `Readonly<Record<string, string>>` | tidak | — |

## `src/data/changelog.ts`

### interface `ChangelogEntry` (baris 8–12)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `version` | `string` | ya | — |
| `title` | `string` | ya | — |
| `items` | `readonly string[]` | ya | — |

## `src/data/customers.ts`

### interface `CustomerPalette` (baris 9–14)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `hair` | `string` | ya | — |
| `shirt` | `string` | ya | — |
| `accent` | `string` | ya | — |
| `pants` | `string` | ya | — |

### interface `CustomerTypeDef` (baris 16–41)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `weight` | `number` | ya | Bobot dasar kemunculan. |
| `budget` | `readonly [number, number]` | ya | Anggaran per orang (Rp); total rombongan = per orang × jumlah orang. |
| `patience` | `number` | ya | Kesabaran menunggu tempat duduk (menit permainan). |
| `party` | `readonly [number, number]` | ya | Jumlah orang dalam rombongan. |
| `categoryWeights` | `Readonly<Record<RecipeCategory, number>>` | ya | — |
| `tagWeights` | `Readonly<Record<string, number>>` | ya | Pengali bobot untuk tag resep (murah, mengenyangkan, hangat, dingin, praktis). |
| `foodItems` | `readonly [number, number]` | ya | Jumlah makanan per orang. |
| `drinkChance` | `number` | ya | Peluang memesan minuman per orang. |
| `peakHour` | `number` | ya | Jam ramai tipe ini (desimal, 21.5 = 21.30; boleh > 24). |
| `spread` | `number` | ya | Lebar sebaran jam (jam). |
| `names` | `readonly string[]` | ya | — |
| `palettes` | `readonly CustomerPalette[]` | ya | — |

## `src/data/events.ts`

### interface `EventEffects` (baris 8–17)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `arrival` | `number` | tidak | — |
| `typeWeights` | `Readonly<Record<string, number>>` | tidak | — |
| `budget` | `number` | tidak | — |
| `ingredientPrices` | `Readonly<Record<string, number>>` | tidak | — |
| `bulkOrder` | `{ readonly min: number; readonly max: number; readonly priceFactor: number; readonly category?: 'makanan' | 'minuman' }` | tidak | — |
| `fee` | `number` | tidak | Biaya tambahan sekali (Rp) yang ditagih saat tutup. |
| `review` | `{ readonly threshold: number; readonly good: number; readonly bad: number }` | tidak | — |

### interface `EventDef` (baris 19–29)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `icon` | `string` | ya | — |
| `description` | `string` | ya | — |
| `effects` | `EventEffects` | ya | — |
| `maps` | `readonly string[]` | tidak | Hanya muncul di lokasi tertentu (kosong = semua). |
| `daysOfMonth` | `readonly number[]` | tidak | Hanya pada tanggal tertentu (mis. tanggal gajian). |

## `src/data/locations.ts`

### interface `LocationDef` (baris 10–34)

Lokasi usaha: peta + sifat gameplay yang membuatnya unik.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `mapId` | `string` | ya | — |
| `name` | `string` | ya | — |
| `tagline` | `string` | ya | — |
| `description` | `string` | ya | — |
| `rent` | `number` | ya | Biaya operasional/sewa per hari. |
| `weekday` | `readonly number[]` | ya | Pengali kedatangan per hari dalam seminggu, indeks 0 = Minggu … 6 = Sabtu. |
| `typeWeights` | `Readonly<Record<string, number>>` | ya | Pengali bobot tipe pelanggan (id tipe → pengali). |
| `budgetFactor` | `number` | ya | — |
| `lateNight` | `number` | ya | Pengali kedatangan setelah jam larut malam (22.00). |
| `perks` | `readonly string[]` | ya | — |
| `moveCost` | `number` | ya | Biaya memindahkan gerobak ke lokasi ini. |
| `hours` | `readonly { readonly from: number; readonly to: number; readonly factor: number }[]` | ya | Jam ramai/sepi khusus lokasi: menit [from, to) → pengali kedatangan. |
| `patience` | `number` | ya | Tambahan kesabaran pelanggan (menit; negatif = buru-buru). |
| `ingredientPriceFactor` | `number` | ya | Pengali harga bahan baku di lokasi ini. |

## `src/data/npc.ts`

### type `PersonalityId` (baris 13–13)

Warga kampung yang bisa diajak bicara (Milestone 5) & database obrolan mereka. Teks Indonesia di `src/data/npc*.json`, terjemahan Inggris per `id` di `src/i18n/en/data/`. Obrolan tidak pernah memengaruhi ekonomi; hanya cerita & suasana.

### type `DialogueCategory` (baris 14–14)

### interface `ResidentDef` (baris 16–25)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `role` | `string` | ya | — |
| `look` | `string` | ya | Tampilan pelanggan `&lt;tipe>_&lt;indeks palet>`; warga muncul sebagai pelanggan dengan tampilan ini. |
| `personality` | `PersonalityId` | ya | — |
| `topics` | `readonly DialogueCategory[]` | ya | Kategori obrolan favorit (lebih sering muncul). |

### interface `DialogueConditions` (baris 27–51)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `weather` | `readonly string[]` | tidak | — |
| `after` | `number` | tidak | Menit jam permainan paling awal (jam lewat tengah malam = 1440+). |
| `before` | `number` | tidak | — |
| `locations` | `readonly string[]` | tidak | Id lokasi/peta. |
| `event` | `readonly string[]` | tidak | Id event harian. |
| `weekend` | `boolean` | tidak | — |
| `monthEnd` | `boolean` | tidak | Tanggal 25 ke atas (akhir bulan). |
| `busy` | `boolean` | tidak | Angkringan sedang ramai (true) / sepi (false). |
| `pet` | `boolean` | tidak | Punya Si Belang (true) / belum (false). |
| `upgrade` | `string` | tidak | Upgrade tertentu dimiliki. |
| `branches` | `boolean` | tidak | Punya cabang yang buka. |
| `minTalks` | `number` | tidak | Warga ini sudah pernah diajak bicara minimal n kali. |
| `returning` | `boolean` | tidak | Hanya untuk warga yang kembali setelah obrolan di hari sebelumnya. |

### interface `DialogueResponse` (baris 53–59)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `text` | `string` | ya | Jawaban pemain (tombol). |
| `lines` | `readonly string[]` | ya | Balasan warga. |

### interface `DialogueEntry` (baris 61–73)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `category` | `DialogueCategory` | ya | — |
| `personality` | `readonly PersonalityId[]` | ya | Kepribadian yang boleh mengucapkan ini (kosong = semua). |
| `label` | `string` | ya | Topik singkat, dipakai warga saat mengingat obrolan ("{lastTopic}"). |
| `cooldownDays` | `number` | ya | Hari sebelum obrolan ini boleh muncul lagi (siapa pun warganya). |
| `conditions` | `DialogueConditions` | tidak | — |
| `lines` | `readonly string[]` | ya | — |
| `responses` | `readonly DialogueResponse[]` | tidak | — |

## `src/data/online.ts`

### interface `DeliveryModeDef` (baris 18–29)

Data pesanan online (0.13.0): cara mengantar, profil pembeli, catatan, dan event online.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `DeliveryMode` | ya | — |
| `name` | `string` | ya | — |
| `icon` | `string` | ya | — |
| `description` | `string` | ya | — |
| `dailyWage` | `number` | ya | — |
| `commission` | `number` | ya | — |
| `keepsFee` | `boolean` | ya | — |
| `batchSize` | `number` | ya | — |
| `waitMinutes` | `readonly [number, number]` | ya | — |
| `courierName` | `string` | ya | — |

### interface `OnlineRules` (baris 31–43)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `deliveryFee` | `number` | ya | — |
| `baseDailyLimit` | `number` | ya | — |
| `acceptWindow` | `number` | ya | — |
| `prepMinutes` | `number` | ya | — |
| `minutesPerKm` | `number` | ya | — |
| `stopMinutes` | `number` | ya | — |
| `dueSlack` | `number` | ya | — |
| `rainSlowdown` | `number` | ya | — |
| `hotMinutes` | `number` | ya | — |
| `startRating` | `number` | ya | — |
| `kurirDispatchWait` | `number` | ya | — |

### interface `BuyerProfile` (baris 45–53)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `label` | `string` | ya | — |
| `weight` | `number` | ya | — |
| `items` | `readonly [number, number]` | ya | — |
| `qty` | `readonly [number, number]` | ya | — |
| `drinkChance` | `number` | ya | — |
| `favorite` | `readonly RecipeCategory[]` | ya | — |

### interface `OrderNoteDef` (baris 55–61)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `text` | `string` | ya | — |
| `extraMinutes` | `number` | ya | — |
| `needsDrink` | `boolean` | ya | — |
| `extraItem` | `string | null` | ya | — |

### interface `OnlineEventDef` (baris 63–76)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `icon` | `string` | ya | — |
| `description` | `string` | ya | — |
| `chance` | `number` | ya | — |
| `orders` | `number` | ya | Pengali jumlah pesanan masuk. |
| `price` | `number` | ya | Pengali harga pesanan online (0,85 = diskon 15%). |
| `ratingGain` | `number` | ya | Kenaikan rating per pesanan tepat waktu. |
| `minRating` | `number` | ya | — |

## `src/data/story.ts`

### type `NamedId` (baris 21–21)

Data cerita "Kabar Kampung & Buku Dapur Kardi" (0.12.0): pelanggan bernama, kabar harian, bab buku resep, keputusan, dan akhir cerita. Hari di data adalah *hari cerita* (hari ke-n sejak cerita dimulai), bukan hari kalender.

### type `RelationStage` (baris 22–22)

### interface `NamedCustomerDef` (baris 24–43)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `NamedId` | ya | — |
| `name` | `string` | ya | — |
| `role` | `string` | ya | — |
| `want` | `string` | ya | — |
| `fear` | `string` | ya | — |
| `baseType` | `string` | ya | Tipe pelanggan dasar (anggaran, kesabaran, selera). |
| `fromDay` | `number` | ya | Mulai mampir secara acak pada hari cerita ini. |
| `visitChance` | `number` | ya | Peluang mampir tanpa kabar (per hari). |
| `visitWindow` | `readonly [number, number]` | ya | Rentang menit kedatangan [dari, sampai]. |
| `favorites` | `readonly string[]` | ya | — |
| `dislikes` | `readonly string[]` | ya | — |
| `palette` | `{ readonly hair: string; readonly shirt: string; readonly accent: string; readonly pants: string }` | ya | — |
| `talk` | `Readonly<Record<RelationStage, readonly string[]>>` | ya | Obrolan ringan per tahap hubungan. |

### interface `NewsDef` (baris 45–58)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `day` | `number` | ya | — |
| `speaker` | `NamedId` | ya | — |
| `important` | `boolean` | ya | Kabar penting: kabar berikutnya yang bergantung padanya menunggu sampai ini dibaca (atau diringkas). |
| `title` | `string` | ya | — |
| `lines` | `readonly string[]` | ya | — |
| `summary` | `string` | ya | Ringkasan "didengar dari orang lain" setelah 5 hari tidak dibaca. |
| `requires` | `readonly string[]` | ya | — |
| `requiresStage` | `{ readonly who: NamedId; readonly stage: RelationStage } | null` | ya | — |
| `opensDecision` | `boolean` | ya | — |

### type `ChoiceId` (baris 60–60)

### type `EndingId` (baris 61–61)

### interface `ChoiceDef` (baris 63–69)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `ChoiceId` | ya | — |
| `title` | `string` | ya | — |
| `text` | `string` | ya | — |
| `requirement` | `string` | ya | — |
| `effects` | `string` | ya | — |

### interface `EndingDef` (baris 71–76)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `EndingId` | ya | — |
| `title` | `string` | ya | — |
| `speaker` | `NamedId` | ya | — |
| `lines` | `readonly string[]` | ya | — |

### interface `ChapterDef` (baris 78–85)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `number` | ya | — |
| `title` | `string` | ya | — |
| `recipeId` | `string | null` | ya | — |
| `recipeNote` | `string` | ya | — |
| `memory` | `string` | ya | — |
| `condition` | `string` | ya | — |

## `src/graphics/IsoPainter.ts`

### interface `Vec3` (baris 7–11)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `x` | `number` | ya | — |
| `y` | `number` | ya | — |
| `z` | `number` | ya | — |

### interface `BoxColors` (baris 13–19)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `top` | `Color` | ya | — |
| `left` | `Color` | ya | Sisi y+ (menghadap kiri-bawah layar). |
| `right` | `Color` | ya | Sisi x+ (menghadap kanan-bawah layar). |

### interface `BoxOptions` (baris 21–27)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `noise` | `number` | tidak | Variasi kecerahan acak per piksel (0..1), mis. 0.05 untuk tekstur kayu/tembok. |
| `seed` | `number` | tidak | — |
| `top` | `boolean` | tidak | Gambar sisi atas (default true). |

### interface `SpriteArt` (baris 205–210)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `canvas` | `PixelCanvas` | ya | — |
| `anchorX` | `number` | ya | Posisi titik jangkar (alas objek) di dalam kanvas, dalam piksel. |
| `anchorY` | `number` | ya | — |

### interface `IsoSpriteOptions` (baris 212–226)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `footW` | `number` | ya | Lebar alas (unit, sumbu x). |
| `footD` | `number` | ya | Kedalaman alas (unit, sumbu y). |
| `height` | `number` | ya | Tinggi maksimum yang mungkin digambar (piksel). |
| `margin` | `number` | tidak | Ruang ekstra di sekeliling (untuk atap menjorok, daun, dsb.). |
| `outline` | `Color | false` | tidak | Warna garis tepi otomatis, atau false. |
| `outlineAlpha` | `number` | tidak | — |
| `trim` | `boolean` | tidak | Potong area transparan (default true). Matikan untuk frame animasi agar ukurannya seragam. |

## `src/graphics/PixelCanvas.ts`

### type `Shader` (baris 5–5)

Fungsi pewarna per piksel. Mengembalikan null untuk melewati piksel.

### type `Paint` (baris 6–6)

## `src/graphics/TextureFactory.ts`

### type `ArtSource` (baris 14–14)

Registri semua tekstur dunia berdasarkan kunci (mis. "obj_cart_basic"). Dua sumber: - legacy: aset prosedural lama (kanvas per kunci, skala 1). - atlas:  pixel art baru dari src/assets/atlas (frame di dalam atlas, digambar 2x → skala 1/2). Sprite atlas dengan kunci yang sama menggantikan aset lama; kode gameplay tidak perlu tahu sumbernya.

### interface `ArtInfo` (baris 16–31)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `key` | `string` | ya | — |
| `texture` | `string` | ya | Kunci tekstur Phaser (kunci aset sendiri untuk legacy, kunci atlas untuk aset baru). |
| `frame` | `string` | tidak | Nama frame di dalam tekstur atlas (undefined = seluruh tekstur). |
| `width` | `number` | ya | Ukuran & jangkar dalam piksel tekstur. |
| `height` | `number` | ya | — |
| `anchorX` | `number` | ya | — |
| `anchorY` | `number` | ya | — |
| `scale` | `number` | ya | Skala tampil di dunia (1 untuk legacy, 1/density untuk atlas). |
| `source` | `ArtSource` | ya | — |
| `meta` | `ArtMeta` | ya | — |

## `src/graphics/art/ground.ts`

### interface `GroundArt` (baris 12–17)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `canvas` | `PixelCanvas` | ya | — |
| `originX` | `number` | ya | Posisi piksel di kanvas yang bersesuaian dengan koordinat dunia (0, 0). |
| `originY` | `number` | ya | — |

### interface `TileContext` (baris 19–25) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `tx` | `number` | ya | — |
| `ty` | `number` | ya | — |
| `px` | `number` | ya | — |
| `py` | `number` | ya | — |
| `map` | `MapData` | ya | — |

### type `TileShader` (baris 27–27) · internal

## `src/graphics/art/groundHd.ts`

### interface `TileSheet` (baris 18–23)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `width` | `number` | ya | — |
| `data` | `ArrayLike<number>` | ya | — |
| `frames` | `Readonly<Record<string, readonly [number, number, number, number]>>` | ya | — |
| `terrain` | `TerrainInfo` | ya | — |

## `src/graphics/art/helpers.ts`

### interface `LeafColors` (baris 8–12)

Gumpalan daun berbayang (cahaya dari kiri-atas) untuk pohon & tanaman pot.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `dark` | `Color` | ya | — |
| `mid` | `Color` | ya | — |
| `light` | `Color` | ya | — |

## `src/graphics/art/itemIcons.ts`

### type `Painter` (baris 16–16) · internal

## `src/graphics/art/props.ts`

### interface `CartStyle` (baris 13–21) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `cabinet` | `Color` | ya | — |
| `top` | `Color` | ya | — |
| `pole` | `Color` | ya | — |
| `poleRing` | `Color` | ya | — |
| `trim` | `Color` | tidak | — |
| `lamp` | `Color` | ya | — |
| `sign` | `string` | tidak | — |

## `src/graphics/art/structures.ts`

### type `Facing` (baris 11–11) · internal

### interface `HouseOptions` (baris 38–46) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `w` | `number` | ya | — |
| `d` | `number` | ya | — |
| `facing` | `Facing` | ya | — |
| `wall` | `Color` | ya | — |
| `roof` | `Color` | ya | — |
| `seed` | `number` | ya | — |
| `lit` | `readonly boolean[]` | ya | — |

## `src/graphics/art/types.ts`

### interface `LightAnchor` (baris 6–20)

Sumber cahaya yang menempel pada sebuah sprite, posisinya dalam unit relatif alas objek.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `x` | `number` | ya | — |
| `y` | `number` | ya | — |
| `z` | `number` | ya | — |
| `radius` | `number` | ya | Jari-jari cahaya (piksel dunia). |
| `color` | `Color` | ya | — |
| `intensity` | `number` | ya | 0..1 |
| `flicker` | `number` | tidak | Besar kedip 0..1 (0 = stabil). |
| `glow` | `boolean` | tidak | Tambahkan sprite pendar (additive) di titik lampu. |
| `glowScale` | `number` | tidak | — |

### interface `ArtMeta` (baris 22–30)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `lights` | `readonly LightAnchor[]` | tidak | — |
| `cableAnchors` | `readonly Vec3[]` | tidak | Titik pengait kabel listrik (untuk tiang listrik). |
| `smoke` | `Vec3` | tidak | Titik keluarnya asap. |
| `adSurface` | `AdSurface` | tidak | Area iklan billboard (piksel seni relatif jangkar). |

### interface `ArtEntry` (baris 32–36)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `key` | `string` | ya | — |
| `art` | `SpriteArt` | ya | — |
| `meta` | `ArtMeta` | tidak | — |

### interface `ArtJob` (baris 39–42)

Generator aset; dijalankan bertahap oleh LoadingScene agar progress bar tetap bergerak.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `label` | `string` | ya | — |
| `build` | `() => ArtEntry[]` | ya | — |

## `src/graphics/assets/atlas.ts`

### interface `AtlasLight` (baris 19–30)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `x` | `number` | ya | — |
| `y` | `number` | ya | — |
| `z` | `number` | ya | — |
| `radius` | `number` | ya | — |
| `color` | `string` | ya | Warna lampu "#rrggbb". |
| `intensity` | `number` | ya | — |
| `flicker` | `number` | tidak | — |
| `glow` | `boolean` | tidak | — |
| `glowScale` | `number` | tidak | — |

### interface `AtlasSpriteMeta` (baris 32–39)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `lights` | `readonly AtlasLight[]` | tidak | — |
| `smoke` | `{ readonly x: number; readonly y: number; readonly z: number }` | tidak | Titik asap (unit dunia relatif alas objek). |
| `cableAnchors` | `readonly { readonly x: number; readonly y: number; readonly z: number }[]` | tidak | — |
| `adSurface` | `AdSurface` | tidak | Area iklan billboard (piksel seni relatif jangkar), lihat src/ads/billboard/shear.ts. |

### interface `AtlasSprite` (baris 41–46)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `frame` | `string` | ya | — |
| `anchor` | `readonly [number, number]` | ya | Titik jangkar dalam piksel seni, relatif kiri-atas frame (boleh di luar frame yang sudah dipotong). |
| `meta` | `AtlasSpriteMeta` | tidak | — |

### interface `AtlasAnimation` (baris 48–54)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `frames` | `readonly string[]` | ya | — |
| `durations` | `readonly number[]` | tidak | Durasi per frame (ms). Jika kosong dipakai frameMs. |
| `frameMs` | `number` | tidak | — |
| `loop` | `boolean` | ya | — |

### interface `TerrainInfo` (baris 56–65)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `tiles` | `Readonly<Record<string, readonly string[]>>` | ya | Jenis terrain → daftar frame ubin (varian dipilih per ubin). |
| `overlays` | `Readonly<Record<'edgeU0' | 'edgeU1' | 'edgeV0' | 'edgeV1' | 'center', string>>` | ya | Tempelan marka jalan. |
| `sides` | `Readonly<Record<string, readonly [string, string]>>` | ya | Warna sisi tegak per terrain: [pinggir atas, isi] (nama palet). |
| `soil` | `readonly string[]` | ya | Lapisan tanah di bawah tepi diorama (nama palet, dari atas ke bawah). |

### interface `AtlasDoc` (baris 67–81)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `version` | `number` | ya | — |
| `group` | `string` | ya | — |
| `image` | `string` | ya | — |
| `width` | `number` | ya | — |
| `height` | `number` | ya | — |
| `density` | `number` | ya | — |
| `palette` | `string` | ya | — |
| `frames` | `Readonly<Record<string, readonly [number, number, number, number]>>` | ya | — |
| `sprites` | `Readonly<Record<string, AtlasSprite>>` | ya | — |
| `animations` | `Readonly<Record<string, AtlasAnimation>>` | ya | — |
| `terrain` | `TerrainInfo` | tidak | — |
| `sourceHash` | `string` | ya | Sidik berkas induk (src/assets/art) saat atlas dibuat; test memeriksa atlas tidak basi. |

## `src/graphics/color.ts`

### type `Color` (baris 3–3)

Utilitas warna 0xRRGGBB.

## `src/i18n/en/strings.ts`

### interface `PluralEntry` (baris 10–14)

Terjemahan bahasa Inggris untuk teks `tr('…')`. Kunci = teks Indonesia persis seperti di kode. Placeholder {nama} harus sama dengan teks aslinya (dicek oleh tests/i18n.test.ts). Entri bentuk { one, other, count } dipakai untuk kata benda yang berubah tunggal/jamak di bahasa Inggris: `count` = nama placeholder angkanya. Mengubah teks Indonesia di kode? Ubah kuncinya di sini juga, lalu jalankan `npm

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `one` | `string` | ya | — |
| `other` | `string` | ya | — |
| `count` | `string` | ya | — |

## `src/i18n/i18n.ts`

### type `Lang` (baris 14–14)

### type `Params` (baris 96–96)

### type `Json` (baris 145–145) · internal

---------- Data JSON ----------

## `src/iso/IsoMath.ts`

### interface `Point` (baris 18–21)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `x` | `number` | ya | — |
| `y` | `number` | ya | — |

### interface `Rect` (baris 23–28)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `x` | `number` | ya | — |
| `y` | `number` | ya | — |
| `width` | `number` | ya | — |
| `height` | `number` | ya | — |

## `src/pwa/pwa.ts`

### interface `BeforeInstallPromptEvent` (baris 13–16) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `prompt` | `Promise<void>` | ya | — |
| `userChoice` | `Promise<{ outcome: 'accepted' | 'dismissed' }>` | ya | — |

### type `InstallMode` (baris 19–19)

'prompt' = browser punya dialog install; 'ios' = perlu panduan manual (Safari); 'none' = sembunyikan tombol.

### type `Notify` (baris 21–21) · internal

## `src/systems/AchievementSystem.ts`

### interface `AchievementDef` (baris 5–15)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `description` | `string` | ya | — |
| `icon` | `string` | ya | — |
| `reward` | `number` | ya | Hadiah uang (kecil) saat didapat. |
| `check` | `(s: Readonly<GameState>) => boolean` | ya | — |
| `progress` | `(s: Readonly<GameState>) => number` | tidak | Progres 0–1 untuk ditampilkan (opsional). |

## `src/systems/AdvertisingSystem.ts`

### interface `AdDef` (baris 14–24)

Iklan & promosi satu hari: dibayar di fase persiapan, menambah calon pelanggan hari itu saja, dan TIDAK menaikkan popularitas secara langsung (popularitas hanya dari pelayanan).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `cost` | `number` | ya | — |
| `arrivalBonus` | `number` | ya | Tambahan peluang kedatangan (0,3 = +30%). |
| `newCustomerBonus` | `number` | ya | Tambahan bobot pelanggan baru / penasaran. |
| `description` | `string` | ya | — |
| `effectLabel` | `string` | ya | — |

## `src/systems/BankSystem.ts`

### interface `BankCloseResult` (baris 106–112)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `income` | `number` | ya | — |
| `loanCost` | `number` | ya | — |
| `matured` | `number` | ya | — |
| `loanAutoPaid` | `number` | ya | — |
| `depositsUsed` | `number` | ya | — |

## `src/systems/BranchOnlineSystem.ts`

### type `OnlineSource` (baris 12–12)

Sumber pengiriman pesanan online: 'utama' atau nomor slot cabang.

### interface `SourceOption` (baris 14–26)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `source` | `OnlineSource` | ya | — |
| `label` | `string` | ya | — |
| `ok` | `boolean` | ya | — |
| `reason` | `string | null` | ya | Alasan singkat kalau tidak bisa (null = bisa). |
| `eta` | `number` | ya | Perkiraan menit sampai pesanan tiba di pembeli. |
| `fee` | `number` | ya | Biaya antar yang dibayar dari kas (cabang). |
| `available` | `Record<string, number>` | ya | Stok yang bisa dipakai per menu pesanan (cabang: di atas cadangan). |

## `src/systems/BranchSystem.ts`

### interface `OpenCheck` (baris 30–35)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `ok` | `boolean` | ya | — |
| `reasons` | `string[]` | ya | — |
| `cost` | `number` | ya | — |
| `slot` | `number | null` | ya | — |

## `src/systems/ChallengeEventSystem.ts`

### interface `CatResult` (baris 113–116)

---------- kucing liar ----------

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `blocked` | `boolean` | ya | — |
| `taken` | `Record<string, number>` | ya | — |

## `src/systems/CookingSystem.ts`

### interface `PreparedLine` (baris 9–13)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `recipeId` | `string` | ya | — |
| `portions` | `number` | ya | — |
| `unitCost` | `number` | ya | — |

### interface `CookResult` (baris 15–19)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `lines` | `readonly PreparedLine[]` | ya | — |
| `totalCost` | `number` | ya | — |
| `totalPortions` | `number` | ya | — |

## `src/systems/DemandSystem.ts`

### interface `CustomerPlan` (baris 18–30)

Sistem permintaan pelanggan: kapan pelanggan datang, tipe apa, dan apa yang ingin dipesan. Semua pilihan memakai bobot probabilitas (bukan acak murni) yang dipengaruhi jam, popularitas, tipe pelanggan, dan sifat produk.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `typeId` | `string` | ya | — |
| `name` | `string` | ya | — |
| `partySize` | `number` | ya | — |
| `budget` | `number` | ya | — |
| `patience` | `number` | ya | Menit permainan yang sanggup ditunggu sampai dapat tempat. |
| `wants` | `readonly string[]` | ya | Daftar porsi yang diinginkan (boleh berulang untuk rombongan). |
| `paletteIndex` | `number` | ya | — |
| `namedId` | `string` | tidak | Pelanggan bernama (cerita), jika ada. |

### interface `DemandModifiers` (baris 48–71)

Pengubah permintaan harian: iklan aktif & loyalitas pelanggan.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `arrivalBonus` | `number` | ya | Tambahan kedatangan dari iklan (0,3 = +30%). |
| `newCustomerBonus` | `number` | ya | Tambahan bobot pelanggan baru / penasaran dari iklan. |
| `loyalty` | `number` | ya | Loyalitas 0–100. |
| `weather` | `WeatherKind` | tidak | Cuaca hari ini (pengaruh kedatangan). |
| `dayFactor` | `number` | tidak | Lokasi × hari dalam seminggu × event (pengali kedatangan). |
| `lateNight` | `number` | tidak | Pengali kedatangan setelah larut malam (lokasi). |
| `typeWeights` | `Readonly<Record<string, number>>` | tidak | Pengali bobot tipe pelanggan (lokasi & event). |
| `budgetFactor` | `number` | tidak | Pengali anggaran pelanggan. |
| `hours` | `readonly { readonly from: number; readonly to: number; readonly factor: number }[]` | tidak | Jam ramai/sepi khusus lokasi. |
| `patienceDelta` | `number` | tidak | Tambahan kesabaran pelanggan (menit). |
| `rainShelter` | `number` | tidak | Peneduh hujan dari upgrade (menambah pengali kedatangan saat hujan). |

### interface `AppealContext` (baris 108–112)

Konteks minat produk: harga jual, cuaca & peralatan.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `price` | `number` | ya | — |
| `weather` | `WeatherKind` | ya | — |
| `drinkAppeal` | `number` | ya | — |

## `src/systems/EconomySystem.ts`

### type `PriceTrend` (baris 27–27)

### interface `CartLine` (baris 41–45)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `ingredientId` | `string` | ya | — |
| `packs` | `number` | ya | Jumlah kemasan yang dibeli. |

### interface `QuoteLine` (baris 47–53)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `def` | `IngredientDef` | ya | — |
| `packs` | `number` | ya | — |
| `packPrice` | `number` | ya | — |
| `subtotal` | `number` | ya | — |
| `units` | `number` | ya | — |

### interface `PurchaseQuote` (baris 55–58)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `lines` | `readonly QuoteLine[]` | ya | — |
| `total` | `number` | ya | — |

## `src/systems/EventSystem.ts`

### interface `BulkResult` (baris 53–58)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `delivered` | `boolean` | ya | — |
| `qty` | `number` | ya | — |
| `revenue` | `number` | ya | — |
| `have` | `number` | ya | — |

## `src/systems/GameActions.ts`

### interface `StoryNotice` (baris 72–75)

Kabar dari sistem cerita untuk UI (bab baru, tahap hubungan naik, akhir cerita).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `update` | `StoryUpdate` | tidak | — |
| `stageUp` | `{ who: NamedId; stage: RelationStage }` | tidak | — |

### type `ActionResult` (baris 77–77)

## `src/systems/InventorySystem.ts`

### type `StockGroup` (baris 11–11)

Sistem inventaris berbasis batch: setiap batch punya jumlah, hari kedaluwarsa, dan modal per satuan. Stok dipakai dengan aturan FEFO (yang paling cepat kedaluwarsa dipakai lebih dulu) dan tidak pernah bisa negatif.

## `src/systems/LocationSystem.ts`

### interface `DayDemand` (baris 29–40)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `dayFactor` | `number` | ya | Pengali kedatangan seharian (hari dalam seminggu × event). |
| `lateNight` | `number` | ya | Pengali kedatangan setelah larut malam. |
| `typeWeights` | `Readonly<Record<string, number>>` | ya | — |
| `budgetFactor` | `number` | ya | — |
| `hours` | `LocationDef['hours']` | ya | Jam ramai/sepi khusus lokasi. |
| `patienceDelta` | `number` | ya | Tambahan kesabaran (menit). |

## `src/systems/MinigameSystem.ts`

### interface `HumPattern` (baris 16–21)

Pola senandung: ketukan (dalam satuan ketukan dasar) dan nada (Hz) tiap not. Iramanya mengikuti lagu dolanan yang akrab, disederhanakan.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `beats` | `readonly number[]` | ya | — |
| `pitches` | `readonly number[]` | ya | — |

### interface `RhythmNote` (baris 32–36)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `time` | `number` | ya | Waktu not masuk lingkaran (detik sejak lagu mulai). |
| `pitch` | `number` | ya | — |

### interface `RhythmSetup` (baris 38–55)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `pattern` | `HumPattern` | ya | — |
| `notes` | `readonly RhythmNote[]` | ya | — |
| `beat` | `number` | ya | Detik per ketukan dasar. |
| `lead` | `number` | ya | Jeda sebelum not pertama (detik). |
| `perfect` | `number` | ya | Batas "tepat" dan "cukup" (detik). |
| `good` | `number` | ya | — |
| `start` | `number` | ya | Meter Tenang: awal, tambahan per ketukan tepat/cukup, pengurangan per meleset. |
| `perfectGain` | `number` | ya | — |
| `goodGain` | `number` | ya | — |
| `missLoss` | `number` | ya | — |
| `duration` | `number` | ya | Lama lagu sampai selesai (detik). |

### type `HitGrade` (baris 91–91)

### type `ContactStatus` (baris 108–108)

---------- ODGJ: "Telepon berantai" ----------

### interface `PhoneContact` (baris 110–115)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `onlineChance` | `number` | ya | Peluang online tiap pergantian status (dipengaruhi hubungan cerita). |

### interface `PhoneSetup` (baris 117–126)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `seconds` | `number` | ya | — |
| `need` | `number` | ya | Jumlah orang yang harus tersambung. |
| `flip` | `number` | ya | Selang pergantian status (detik). |
| `ring` | `number` | ya | Lama berdering sebelum tersambung (detik); mengetuk kontak sibuk = jeda. |
| `busyPenalty` | `number` | ya | — |

### interface `GatherSetup` (baris 149–159)

---------- Ormas: "Kumpulkan warga" ----------

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `seconds` | `number` | ya | — |
| `need` | `number` | ya | Warga yang harus berdiri di belakangmu. |
| `show` | `number` | ya | Lama tangan terangkat (detik). |
| `gap` | `number` | ya | Jeda antar tangan (detik). |
| `fake` | `number` | ya | Peluang tangan merah (anggota ormas yang menyamar). |

### interface `FavoriteRound` (baris 181–185)

---------- Kenalan: "Pesanan kesukaan" ----------

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `hint` | `string` | ya | — |
| `answer` | `string` | ya | — |
| `options` | `readonly string[]` | ya | — |

## `src/systems/NpcSocialSystem.ts`

### interface `NpcContext` (baris 16–28)

Keadaan sekitar yang dipakai untuk menyaring obrolan.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `day` | `number` | ya | — |
| `clock` | `number` | ya | — |
| `weather` | `string` | ya | — |
| `mapId` | `string` | ya | — |
| `eventId` | `string | null` | ya | — |
| `weekend` | `boolean` | ya | — |
| `monthEnd` | `boolean` | ya | — |
| `busy` | `boolean` | ya | — |
| `pet` | `boolean` | ya | — |
| `upgrades` | `readonly string[]` | ya | — |
| `branches` | `boolean` | ya | — |

## `src/systems/OnlineOrderSystem.ts`

### interface `OnlineTickEvent` (baris 237–241)

---------- jalannya waktu ----------

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `kind` | `'baru' | 'kedaluwarsa' | 'dijemput' | 'berangkat' | 'selesai' | 'batal'` | ya | — |
| `order` | `OnlineOrder` | ya | — |
| `message` | `string` | ya | — |

## `src/systems/PopularitySystem.ts`

### interface `ServiceSummary` (baris 22–31)

Ringkasan pelayanan sehari yang memengaruhi popularitas.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `served` | `number` | ya | — |
| `partial` | `number` | ya | — |
| `leftEmpty` | `number` | ya | — |
| `leftWaiting` | `number` | ya | — |
| `happy` | `number` | ya | — |
| `unhappy` | `number` | ya | — |
| `missedPortions` | `number` | ya | Total porsi yang dicari tapi habis. |

## `src/systems/RecipeSystem.ts`

### interface `CookOrder` (baris 10–13)

Pesanan memasak: resep & jumlah porsi.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `recipeId` | `string` | ya | — |
| `portions` | `number` | ya | — |

### interface `Shortage` (baris 15–20)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `ingredientId` | `string` | ya | — |
| `need` | `number` | ya | — |
| `have` | `number` | ya | — |
| `missing` | `number` | ya | — |

## `src/systems/SalesSimulation.ts`

### type `GroupState` (baris 24–24)

Simulasi berjualan tanpa ketergantungan Phaser (bisa diuji di Node): jam berjalan, rombongan pelanggan datang, mencari kursi atau mengantre, memesan, makan, lalu pergi. Perubahan data (penjualan) dilakukan lewat callback ke GameActions.

### type `Emote` (baris 25–25)

### interface `Member` (baris 27–42)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `groupId` | `number` | ya | — |
| `index` | `number` | ya | — |
| `x` | `number` | ya | — |
| `y` | `number` | ya | — |
| `path` | `Point[]` | ya | — |
| `delay` | `number` | ya | Menit permainan sebelum mulai berjalan (barisan rombongan). |
| `seat` | `SeatAnchor | null` | ya | — |
| `sitting` | `boolean` | ya | — |
| `moving` | `boolean` | ya | — |
| `facingLeft` | `boolean` | ya | true jika arah gerak terakhir ke kiri layar (untuk membalik sprite). |
| `gone` | `boolean` | ya | — |

### interface `Group` (baris 44–60)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `number` | ya | — |
| `plan` | `CustomerPlan` | ya | — |
| `members` | `Member[]` | ya | — |
| `state` | `GroupState` | ya | — |
| `waitStart` | `number` | ya | Menit permainan saat mulai menunggu tempat. |
| `timer` | `number` | ya | Sisa menit untuk tahap saat ini (memesan / makan). |
| `outcome` | `OrderOutcome | null` | ya | — |
| `emote` | `Emote` | ya | — |
| `showing` | `string | null` | ya | Produk yang sedang dinikmati (ikon gelembung). |
| `exitPath` | `Point[]` | ya | — |
| `named` | `NamedVisit | null` | ya | Kunjungan pelanggan bernama (cerita), jika ada. |

### type `SimEvent` (baris 62–70)

### interface `SimHooks` (baris 72–79)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `getState` | `Readonly<GameState>` | ya | — |
| `order` | `OrderOutcome` | ya | Selesaikan pesanan & terapkan penjualan; kembalikan hasilnya. |
| `walkAway` | `void` | ya | — |
| `setClock` | `void` | ya | Dipanggil setiap jam permainan bertambah 1 menit. |

## `src/systems/SalesSystem.ts`

### type `OrderOutcomeKind` (baris 13–13)

### interface `SoldLine` (baris 15–19)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `recipeId` | `string` | ya | — |
| `qty` | `number` | ya | — |
| `price` | `number` | ya | — |

### interface `OrderOutcome` (baris 21–30)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `kind` | `OrderOutcomeKind` | ya | — |
| `sold` | `readonly SoldLine[]` | ya | — |
| `missed` | `readonly string[]` | ya | Pesanan yang dicari tapi habis (tidak terganti). |
| `substitutions` | `readonly { wanted: string; got: string }[]` | ya | Pasangan pesanan asli → pengganti. |
| `total` | `number` | ya | — |
| `satisfaction` | `number` | ya | — |

## `src/systems/SaveSystem.ts`

### interface `StorageLike` (baris 15–19)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `getItem` | `string | null` | ya | — |
| `setItem` | `void` | ya | — |
| `removeItem` | `void` | ya | — |

### interface `SaveFile` (baris 21–27)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `version` | `number` | ya | — |
| `savedAt` | `string` | ya | — |
| `state` | `GameState` | ya | — |
| `seal` | `string` | tidak | Segel isi `state` (lihat saveSeal.ts). Save lama tidak punya. |

### interface `SaveSummary` (baris 29–33)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `day` | `number` | ya | — |
| `money` | `number` | ya | — |
| `savedAt` | `string` | ya | — |

### type `Migration` (baris 42–42) · internal

## `src/systems/StorageSystem.ts`

### interface `DiscardResult` (baris 7–12)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `ingredientId` | `string` | ya | — |
| `qty` | `number` | ya | — |
| `cost` | `number` | ya | Nilai modal bahan yang dibuang. |

## `src/systems/StorySystem.ts`

### interface `NamedVisit` (baris 174–180)

---------- kunjungan & obrolan ----------

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `who` | `NamedId` | ya | — |
| `minute` | `number` | ya | Menit permainan kedatangan. |
| `newsId` | `string | null` | ya | Kabar yang dibawa (null = obrolan ringan). |

### interface `TalkContent` (baris 213–218)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `who` | `NamedId` | ya | — |
| `newsId` | `string | null` | ya | — |
| `title` | `string | null` | ya | — |
| `lines` | `readonly string[]` | ya | — |

### interface `TalkResult` (baris 230–233)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `stageUp` | `RelationStage | null` | ya | — |
| `opensDecision` | `boolean` | ya | — |

### interface `StoryUpdate` (baris 375–379)

---------- pembaruan berkala ----------

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `chapters` | `number[]` | ya | — |
| `summarized` | `string[]` | ya | — |
| `ending` | `EndingId | null` | ya | — |

## `src/systems/TutorialSystem.ts`

### interface `TutorialStep` (baris 7–14)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `title` | `string` | ya | — |
| `text` | `string` | ya | — |
| `highlight` | `string | null` | ya | Tombol bilah aksi yang disorot (label). |
| `done` | `(s: Readonly<GameState>) => boolean` | ya | Langkah dianggap selesai jika kondisi ini terpenuhi. |

## `src/systems/UpgradeSystem.ts`

### type `UpgradeCategory` (baris 11–11)

### interface `UpgradeEffects` (baris 14–58)

Efek upgrade. Semua angka dijumlahkan dari upgrade yang dimiliki; `variants` mengganti tampilan objek peta.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `businessLevel` | `number` | tidak | Level usaha (diambil nilai tertinggi): membuka menu "level". |
| `satisfaction` | `number` | tidak | + skor kepuasan per rombongan. |
| `arrivalBonus` | `number` | tidak | + kedatangan (0,05 = +5%). |
| `newCustomerBonus` | `number` | tidak | — |
| `patience` | `number` | tidak | + menit kesabaran menunggu tempat. |
| `serviceSpeed` | `number` | tidak | Pengurangan waktu memesan (0,35 = 35% lebih cepat). |
| `maxCookPortions` | `number` | tidak | + porsi maksimum sekali masak. |
| `productShelfDays` | `number` | tidak | + hari umur simpan produk matang. |
| `ingredientShelfDays` | `number` | tidak | + hari umur simpan bahan yang bisa basi. |
| `drinkShelfDays` | `number` | tidak | + hari umur simpan minuman matang (kulkas). |
| `chilledShelfDays` | `number` | tidak | + hari umur simpan bahan dingin: es batu, air, susu (kulkas). |
| `heatComfort` | `number` | tidak | + kepuasan saat panas terik (kipas angin). |
| `rainComfort` | `number` | tidak | + kepuasan saat hujan (terpal). |
| `rainShelter` | `number` | tidak | Mengurangi penurunan pengunjung saat hujan (0,15 = +15 poin dari 75%). |
| `storage` | `number` | tidak | + kapasitas gudang bahan (satuan). |
| `seats` | `number` | tidak | + kursi (lewat objek & kursi berpersyaratan di peta). |
| `drinkAppeal` | `number` | tidak | + minat terhadap minuman (0,25 = +25%). |
| `onlineLimit` | `number` | tidak | + batas pesanan online per hari (sistem pemesanan). |
| `courierSpeed` | `number` | tidak | Perjalanan kurir sendiri lebih cepat (0,25 = 25%). |
| `thermal` | `number` | tidak | + menit makanan tetap hangat saat diantar kurir sendiri (kotak termos). |
| `petCat` | `number` | tidak | Kucing peliharaan: mencegah kucing liar mencuri dagangan (0.18.0). |
| `variants` | `Record<string, string>` | tidak | id objek peta → varian tampilan |

### interface `UpgradeDef` (baris 60–68)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `category` | `UpgradeCategory` | ya | — |
| `name` | `string` | ya | — |
| `cost` | `number` | ya | — |
| `requires` | `{ readonly upgrades?: readonly string[]; readonly popularity?: number; readonly day?: number }` | ya | — |
| `effects` | `UpgradeEffects` | ya | — |
| `description` | `string` | ya | — |

### interface `TotalEffects` (baris 101–103)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `variants` | `Record<string, string>` | ya | — |

## `src/systems/WeatherSystem.ts`

### interface `WeatherEffect` (baris 6–14)

Cuaca harian & pengaruhnya terhadap permintaan.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `arrival` | `number` | ya | — |
| `warm` | `number` | ya | Pengali minat produk bertag hangat. |
| `cold` | `number` | ya | Pengali minat produk bertag dingin. |
| `label` | `string` | ya | — |
| `hint` | `string` | ya | — |

## `src/systems/life/NavGrid.ts`

### type `ZoneId` (baris 16–16)

### interface `Occluder` (baris 266–273)

Gambar objek di layar (piksel dunia) + kunci kedalamannya. Dipakai agar penjual tidak bekerja di tempat yang tertutup gerobak/tenda: sel staf yang badannya >45% tertutup objek di depannya dibuang.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `x0` | `number` | ya | — |
| `y0` | `number` | ya | — |
| `x1` | `number` | ya | — |
| `y1` | `number` | ya | — |
| `depth` | `number` | ya | depthKey (x + y ubin) titik tengah alas objek. |

## `src/systems/life/PetBrain.ts`

### type `PetAction` (baris 10–10)

Otak Si Belang (Milestone 4). Murni & kosmetik. Kegiatan dipilih acak berbobot menurut jam: awal malam lebih banyak berjalan & mendekati penjual, lewat 23.00 lebih sering duduk dan tidur. Saat kucing liar datang, `alert()` menyela semuanya: lari ke titik itu lalu mendesis.

### interface `PetView` (baris 12–19)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `x` | `number` | ya | — |
| `y` | `number` | ya | — |
| `action` | `PetAction` | ya | — |
| `faceLeft` | `boolean` | ya | true = menghadap kiri layar (sprite dicerminkan). |
| `activity` | `string` | ya | — |

### interface `PetContext` (baris 21–29)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `clock` | `number` | ya | — |
| `vendor` | `Point` | ya | Posisi penjual (untuk mendekat). |
| `emptySeats` | `readonly Point[]` | ya | Kursi kosong (kucing suka duduk di dekatnya). |
| `calm` | `boolean` | tidak | Pengaturan "Kurangi gerak": lebih banyak duduk & tidur. |

### type `Activity` (baris 31–31) · internal

## `src/systems/life/VendorBrain.ts`

### type `VendorAction` (baris 12–12)

Otak penjual (Milestone 4). Murni & kosmetik: hanya membaca kejadian, tidak pernah mengubah ekonomi, waktu layanan, kursi, atau stok. Perilaku dipilih dengan prioritas: Mengobrol (4) > Melayani (3) > Memasak (2) > Kembali ke gerobak (1) > Santai (0). Tugas berprioritas lebih tinggi menyela tugas yang lebih rendah; memasak yang disela dilanjutkan.

### type `CookStyle` (baris 13–13)

### interface `VendorView` (baris 15–23)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `x` | `number` | ya | — |
| `y` | `number` | ya | — |
| `action` | `VendorAction` | ya | — |
| `facing` | `Facing` | ya | — |
| `priority` | `number` | ya | Prioritas tugas yang sedang berjalan (untuk debug & test). Label tugas = id pendek (debug). |
| `task` | `string` | ya | — |

### interface `Station` (baris 26–29)

Titik kerja: tempat berdiri + arah menghadap (target).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `stand` | `Point` | ya | — |
| `face` | `Point` | ya | — |

### interface `VendorStations` (baris 31–37)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `counter` | `Station` | ya | Titik berdiri di balik gerobak, menghadap pelanggan. |
| `grill` | `Station` | ya | — |
| `fry` | `Station` | ya | — |
| `pour` | `Station` | ya | — |

### interface `VendorContext` (baris 39–46)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `busy` | `boolean` | ya | Ada pelanggan menunggu/memesan: penjual berjaga di gerobak, tidak jalan santai. |
| `clock` | `number` | ya | Menit jam permainan (0 = 00:00). |
| `calm` | `boolean` | tidak | Pengaturan "Kurangi gerak": jarang jalan santai, tanpa meregang. |

### interface `Step` (baris 48–51) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `action` | `VendorAction` | ya | — |
| `seconds` | `number` | ya | — |

### interface `Task` (baris 53–63) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `kind` | `'talk' | 'serve' | 'cook' | 'return' | 'wander' | 'chore'` | ya | — |
| `priority` | `number` | ya | — |
| `stand` | `Point` | ya | — |
| `face` | `Point | null` | ya | — |
| `steps` | `Step[]` | ya | — |
| `left` | `number` | ya | Detik tersisa pada langkah pertama. |
| `started` | `boolean` | ya | — |
| `label` | `string` | ya | — |

## `src/ui/BranchPanel.ts`

### type `View` (baris 31–31) · internal

## `src/ui/BusinessSheet.ts`

### interface `BusinessItem` (baris 15–23)

Lembar "Usaha" (0.13.0): tempat menu yang jarang dipakai saat persiapan. Ponsel: lembar dari bawah (bottom sheet), grid 2 kolom. Desktop: menu kecil di atas tombol Usaha. Fokus terkunci selama terbuka; Escape / klik di luar menutup; fokus kembali ke tombol Usaha.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `panel` | `PanelId` | ya | — |
| `label` | `string` | ya | — |
| `icon` | `IconName` | ya | — |
| `hint` | `string` | ya | — |
| `key` | `string` | ya | — |
| `attention` | `(state: Readonly<GameState>) => boolean` | tidak | Titik merah: isi ini butuh perhatian. |

## `src/ui/ChallengePanel.ts`

### type `ChallengeResult` (baris 28–32)

Panel tantangan kampung (0.18.0): pilihan dua opsi + tombol Lewati, lalu minigame 10–20 detik. Ponsel: panel di bawah adegan (petunjuk di atas kepala tetap terlihat). Desktop: modal kecil di tengah, pintasan 1/2/3 untuk kartu & pilihan. Jam permainan ditahan selama panel terbuka.

### interface `ChallengeOptions` (baris 34–54)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `kind` | `'odgj' | 'ormas'` | ya | — |
| `tier` | `FameTier` | ya | — |
| `amount` | `number` | tidak | Uang keamanan yang diminta (ormas). |
| `percent` | `number` | tidak | Persen dari hasil kemarin (ormas, untuk ditampilkan). |
| `seed` | `string` | ya | — |
| `giftFor` | `(kind: 'minum' | 'makan', exclude: readonly string[]) => string | null` | ya | Porsi yang bisa diberikan (id resep) atau null jika habis; dipanggil saat kartu ditekan. |
| `giftName` | `(id: string) => string` | ya | — |
| `contacts` | `readonly PhoneContact[]` | ya | Kontak HP untuk Telepon berantai (peluang online mengikuti hubungan cerita). |
| `crowd` | `readonly { name: string; stage: number }[]` | ya | Pelanggan bernama yang sedang di angkringan + tahap hubungannya (Kumpulkan warga). |
| `audio` | `AudioSystem | null` | tidak | — |
| `onResolve` | `(result: ChallengeResult) => string` | ya | Terapkan hasil ke permainan; kembalikan teks ringkas untuk layar hasil. |
| `onCancel` | `() => void` | tidak | Panel ditutup tanpa keputusan (tamu tetap menunggu). |

## `src/ui/DebugPanel.ts`

### interface `DebugHooks` (baris 25–32)

Panel mode debug (?debug di alamat): mengatur stok, uang, waktu, cuaca, upgrade, lokasi, event, pesanan online, cerita, dan tantangan secara langsung untuk menguji semua fitur tanpa menunggu. Hanya dibuat saat mode debug aktif, jadi pemain biasa tidak pernah melihatnya.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `challenge` | `string` | ya | Munculkan tantangan/kenalan sekarang (SalesController). Mengembalikan pesan. |
| `callNamed` | `string` | ya | Panggil pelanggan bernama cerita sekarang. |
| `reloadScene` | `void` | ya | Muat ulang adegan (setelah ganti lokasi). |

### type `Tab` (baris 34–34) · internal

## `src/ui/DialoguePanel.ts`

### interface `DialogueOptions` (baris 14–38)

Panel dialog di bawah layar (gaya RPG): potret di kiri, nama cyan, teks putih. Ketuk panel / Enter / Spasi untuk lanjut; baris terakhir menutup panel. Selama panel terbuka, jam permainan ditahan sehingga kesabaran pelanggan ikut berhenti.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `who` | `NamedId` | tidak | Pelanggan bernama yang bicara. Boleh kosong jika `speaker` diisi (mis. ketua ormas). |
| `speaker` | `{ readonly name: string; readonly portrait: string; readonly tag?: string }` | tidak | Pembicara di luar pelanggan bernama: nama, potret (data URL), label kecil di samping nama. |
| `tone` | `'danger'` | tidak | Gaya panel: 'danger' = garis & nama merah (ancaman, mis. ormas menagih). |
| `hearts` | `{ readonly value: number; readonly max: number } | null` | tidak | Hati hubungan di kanan atas (merah = terisi, hitam = belum). |
| `finale` | `HTMLElement | null` | tidak | Elemen tambahan yang muncul di bawah teks pada baris terakhir (mis. jumlah uang yang diambil). |
| `onLastLine` | `() => void` | tidak | Dipanggil sekali saat baris terakhir pertama kali tampil (mis. uang benar-benar diambil saat itu). |
| `lines` | `readonly string[]` | ya | — |
| `title` | `string | null` | tidak | Judul kabar (opsional), tampil kecil di atas teks. |
| `onDone` | `() => void` | tidak | Dipanggil sekali saat panel ditutup (baris habis atau dilewati). |
| `choices` | `readonly string[]` | tidak | Pilihan jawaban pemain (maks. 3) yang muncul setelah baris terakhir. |
| `onChoose` | `(index: number) => readonly string[]` | tidak | Jawaban dipilih: kembalikan balasan pembicara (ditampilkan berurutan, lalu panel ditutup). |
| `tagTone` | `'neutral'` | tidak | Label di samping nama tampil netral (mis. pekerjaan warga), bukan merah. |

## `src/ui/FavoriteQuiz.ts`

### interface `FavoriteQuizOptions` (baris 10–15)

Minigame "Pesanan kesukaan" (0.18.1): setelah mengobrol, kenalan menyebut pesanannya secara tidak langsung. Pilih satu dari tiga kartu menu. Benar = hati +2, salah = hati +1. Memakai gaya panel tantangan.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `name` | `string` | ya | — |
| `round` | `FavoriteRound` | ya | — |
| `recipeName` | `(id: string) => string` | ya | — |
| `onAnswer` | `(right: boolean) => string` | ya | — |

## `src/ui/GuidePanel.ts`

### type `GuideTab` (baris 36–36)

Panel "Panduan & Info": ensiklopedia semua informasi game (cara main, event, cuaca, lokasi, pelanggan, menu, upgrade, bank & promosi, pencapaian, kontrol). Isinya dibaca langsung dari data game (src/data/*.json & konfigurasi), jadi selalu sesuai dengan aturan yang berlaku. Bisa dibuka dari menu utama (tanpa save) atau saat bermain (menandai kondisi hari ini).

### interface `GuideOptions` (baris 52–59)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `catalog` | `Catalog` | ya | — |
| `state` | `Readonly<GameState> | null` | tidak | Keadaan permainan saat ini (null jika dibuka dari menu utama). |
| `tab` | `GuideTab` | tidak | — |
| `centered` | `boolean` | tidak | Panel di tengah layar (tidak bergeser memberi ruang papan stok) — untuk menu utama. |

## `src/ui/HistoryPanel.ts`

### type `Range` (baris 16–16) · internal

## `src/ui/MainMenuUI.ts`

### interface `MainMenuActions` (baris 17–31)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `onNewGame` | `() => void` | ya | Mulai permainan baru (menimpa simpanan lama). |
| `onContinue` | `() => void` | ya | — |
| `onDeleteSave` | `() => void` | ya | — |
| `onToggleFullscreen` | `() => void` | ya | — |
| `onAudioSettings` | `() => void` | ya | Buka pengaturan suara. |
| `cloud` | `CloudSync | null` | ya | Akun & simpan di awan (null jika belum diatur). |
| `getSave` | `() => SaveSummary | null` | ya | Ringkasan simpanan yang ada, atau null. |
| `persistent` | `boolean` | ya | False jika browser tidak bisa menyimpan progres. |

## `src/ui/ShopPanel.ts`

### type `TabId` (baris 44–44) · internal

### type `ChipId` (baris 50–50) · internal

### interface `Row` (baris 58–65) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `def` | `IngredientDef` | ya | — |
| `stepper` | `Stepper` | ya | — |
| `price` | `HTMLElement` | ya | — |
| `stock` | `HTMLElement` | ya | — |
| `subtotal` | `HTMLElement` | ya | — |
| `root` | `HTMLElement` | ya | — |

## `src/ui/StockBoard.ts`

### interface `BoardItem` (baris 14–18)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `recipe` | `RecipeDef` | ya | — |
| `qty` | `number` | ya | — |
| `sold` | `number` | ya | — |

## `src/ui/StoryPanel.ts`

### type `StoryTab` (baris 28–28)

Panel "Kabar Kampung": log kabar, Buku Dapur Kardi, warga (tahap hubungan), dan keputusan.

## `src/ui/TutorialCoach.ts`

### type `HintKind` (baris 10–10) · internal

Tutorial singkat berupa kartu petunjuk di atas bilah aksi. Maju otomatis saat pemain melakukan langkahnya; tombol disorot berdenyut. Bisa dilewati.

## `src/ui/UIManager.ts`

### interface `ModalAction` (baris 6–11)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `label` | `string` | ya | — |
| `variant` | `'primary' | 'secondary' | 'danger'` | tidak | — |
| `onClick` | `() => void | boolean` | tidak | Kembalikan false untuk menahan modal tetap terbuka. |

### interface `ModalOptions` (baris 13–27)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `title` | `string` | ya | — |
| `body` | `HTMLElement | string` | tidak | — |
| `actions` | `ModalAction[]` | ya | — |
| `dismissible` | `boolean` | tidak | Bisa ditutup dengan Esc / klik latar (default true). |
| `onClose` | `() => void` | tidak | — |
| `className` | `string` | tidak | — |
| `footer` | `HTMLElement` | tidak | Elemen kaki tetap (mis. total & tombol aksi) di bawah area yang bisa di-scroll. |
| `closeButton` | `boolean` | tidak | Tampilkan tombol × di pojok kanan atas. |
| `headerExtra` | `HTMLElement` | tidak | Elemen tambahan di header (sebelah judul). |

### interface `ModalHandle` (baris 29–32)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `close` | `void` | ya | — |
| `element` | `HTMLElement` | ya | — |

### interface `InternalModal` (baris 36–38) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `dismissible` | `boolean` | ya | — |

## `src/ui/dom.ts`

### type `Child` (baris 3–3) · internal

Helper kecil untuk membuat elemen DOM tanpa framework.

### interface `ElProps` (baris 5–12)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `className` | `string` | tidak | — |
| `text` | `string` | tidak | — |
| `attrs` | `Record<string, string>` | tidak | — |
| `dataset` | `Record<string, string>` | tidak | — |
| `onClick` | `(event: MouseEvent) => void` | tidak | — |
| `children` | `Child[]` | tidak | — |

### interface `UIComponent` (baris 31–34)

Komponen UI: punya elemen akar dan wajib bisa dihancurkan (lepas listener).

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `root` | `HTMLElement` | ya | — |
| `destroy` | `void` | ya | — |

## `src/ui/icons.ts`

### interface `IconDef` (baris 7–10) · internal

Ikon pixel 9×9 buatan sendiri untuk HUD & tombol.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `rows` | `string[]` | ya | — |
| `palette` | `Record<string, Color>` | ya | — |

### type `IconName` (baris 109–109)

## `src/ui/itemIcon.ts`

### interface `Stepper` (baris 18–21)

Tombol − angka + yang dipakai di panel belanja & persiapan.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `root` | `HTMLElement` | ya | — |
| `set` | `void` | ya | — |

## `src/ui/pixelImage.ts`

### interface `PixelTextLine` (baris 30–33)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `text` | `string` | ya | — |
| `color` | `Color` | ya | — |

## `src/utils/calendar.ts`

### interface `CalendarDate` (baris 24–35)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `year` | `number` | ya | — |
| `month` | `number` | ya | 1–12 |
| `dayOfMonth` | `number` | ya | — |
| `weekday` | `number` | ya | 0 = Minggu … 6 = Sabtu |
| `weekdayName` | `string` | ya | — |
| `weekdayShort` | `string` | ya | — |
| `monthName` | `string` | ya | — |
| `monthShort` | `string` | ya | — |

### interface `CalendarStart` (baris 37–41)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `year` | `number` | ya | — |
| `month` | `number` | ya | — |
| `day` | `number` | ya | — |

## `src/world/CameraController.ts`

### interface `CameraControllerOptions` (baris 11–17)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `bounds` | `Rect` | ya | — |
| `home` | `Point` | ya | — |
| `bus` | `EventBus<GameEvents>` | tidak | — |
| `interactive` | `boolean` | tidak | Izinkan input pemain (geser, cubit, scroll, keyboard). |

## `src/world/ChallengeLayer.ts`

### type `Look` (baris 27–27) · internal

### interface `Actor` (baris 29–42) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `sprite` | `Phaser.GameObjects.Sprite` | ya | — |
| `look` | `Look` | ya | — |
| `x` | `number` | ya | — |
| `y` | `number` | ya | — |
| `path` | `Point[]` | ya | — |
| `speed` | `number` | ya | — |
| `done` | `(() => void) | null` | ya | — |
| `elapsed` | `number` | ya | — |
| `facingLeft` | `boolean` | ya | — |
| `frameKey` | `string` | tidak | — |
| `animator` | `CharacterAnimator | null` | ya | Animasi pixel art baru (null = frame lama). |

### interface `Guest` (baris 44–51)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `actors` | `Actor[]` | ya | — |
| `bubble` | `Phaser.GameObjects.Image` | ya | — |
| `icon` | `Phaser.GameObjects.Image` | ya | — |
| `label` | `Phaser.GameObjects.Text | null` | ya | — |
| `arrived` | `boolean` | ya | — |
| `leaving` | `boolean` | ya | — |

### interface `ChallengeHooks` (baris 53–57)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `onTapGuest` | `void` | ya | — |
| `petAlert` | `boolean` | tidak | Si Belang (LifeLayer) berlari ke titik ini & mendesis. false = tidak punya kucing. |

## `src/world/CharacterAnimator.ts`

### type `CharacterPose` (baris 6–6)

Pose dasar semua karakter; penjual punya pose kerja tambahan (serve, pour, fry, grill, wipe, stretch, talk).

## `src/world/CustomerLayer.ts`

### interface `MemberView` (baris 20–29) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `sprite` | `Phaser.GameObjects.Sprite` | ya | — |
| `typeId` | `string` | ya | — |
| `palette` | `number` | ya | — |
| `frame` | `number` | ya | — |
| `animator` | `CharacterAnimator | null` | ya | Animasi pixel art baru (4 arah); null = sprite lama 1 arah. |
| `lastX` | `number` | ya | — |
| `lastY` | `number` | ya | — |

### interface `BubbleView` (baris 31–35) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `bubble` | `Phaser.GameObjects.Image` | ya | — |
| `icon` | `Phaser.GameObjects.Image` | ya | — |
| `key` | `string | null` | ya | — |

### type `TalkMark` (baris 38–38)

Gelembung obrolan pelanggan bernama: 'news' = ada kabar (berkedip), 'chat' = obrolan ringan.

### interface `TalkHooks` (baris 40–47)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `mark` | `TalkMark` | ya | Jenis gelembung "..." untuk rombongan ini (null = tidak ada). |
| `onTap` | `void` | ya | Pemain mengetuk gelembung. |
| `label` | `string | null` | tidak | Nama di bawah kaki (pelanggan bernama: selalu; warga acak: hanya saat gelembung tampil). |

### interface `TalkView` (baris 49–54) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `bubble` | `Phaser.GameObjects.Image` | ya | — |
| `dots` | `Phaser.GameObjects.Image` | ya | — |
| `name` | `Phaser.GameObjects.Text` | ya | — |
| `mark` | `TalkMark` | ya | — |

## `src/world/LifeLayer.ts`

### interface `LifeContext` (baris 18–22)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `busy` | `boolean` | ya | — |
| `clock` | `number` | ya | — |
| `emptySeats` | `readonly Point[]` | ya | — |

## `src/world/LightingSystem.ts`

### interface `WorldLight` (baris 9–20)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `x` | `number` | ya | Posisi dunia (piksel) titik lampu. |
| `y` | `number` | ya | — |
| `radius` | `number` | ya | — |
| `color` | `Color` | ya | — |
| `intensity` | `number` | ya | — |
| `flicker` | `number` | ya | — |
| `glow` | `boolean` | ya | — |
| `glowScale` | `number` | ya | — |
| `seed` | `number` | ya | — |

## `src/world/MapData.ts`

### interface `MapObjectData` (baris 7–18)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `type` | `ObjectTypeId` | ya | — |
| `x` | `number` | ya | Posisi sudut alas (ubin, boleh pecahan). Untuk karakter: posisi kaki. |
| `y` | `number` | ya | — |
| `variant` | `string` | ya | — |
| `requires` | `string` | tidak | Objek hanya muncul jika upgrade ini dimiliki. |
| `ad` | `BillboardAdConfig` | tidak | Konfigurasi iklan (hanya untuk jenis billboard; selalu terisi untuk billboard). |

### interface `SeatAnchor` (baris 20–29)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `x` | `number` | ya | Posisi duduk (ubin). |
| `y` | `number` | ya | — |
| `approach` | `readonly Point[]` | ya | Titik-titik yang dilewati dari pintu masuk area (lotEntry) menuju kursi. |
| `requires` | `string` | tidak | Kursi hanya tersedia jika upgrade ini dimiliki. |

### interface `SpawnAnchor` (baris 31–35)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `path` | `readonly Point[]` | ya | Jalur dari tepi peta sampai trotoar di depan angkringan. |

### interface `CustomerAnchors` (baris 37–42)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `lotEntry` | `Point` | ya | — |
| `spawns` | `readonly SpawnAnchor[]` | ya | — |
| `seats` | `readonly SeatAnchor[]` | ya | — |
| `queue` | `readonly Point[]` | ya | — |

### interface `ZoneRect` (baris 45–50)

Kotak zona (ubin) untuk navigasi penjual/kucing.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `x` | `number` | ya | — |
| `y` | `number` | ya | — |
| `w` | `number` | ya | — |
| `h` | `number` | ya | — |

### interface `MapData` (baris 52–68)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `string` | ya | — |
| `name` | `string` | ya | — |
| `width` | `number` | ya | — |
| `height` | `number` | ya | — |
| `terrain` | `readonly (readonly TerrainId[])[]` | ya | terrain[y][x] |
| `objects` | `readonly MapObjectData[]` | ya | — |
| `anchors` | `{ /** Titik fokus kamera (ubin) — biasanya gerobak angkringan. */ readonly cameraHome: Point; }` | ya | — |
| `customers` | `CustomerAnchors | null` | ya | Titik untuk simulasi pelanggan (null jika peta tidak mendukung berjualan). |
| `zones` | `{ readonly staff?: readonly ZoneRect[]; readonly pet?: readonly ZoneRect[] }` | tidak | Zona jalan opsional. Tanpa ini zona diturunkan otomatis dari gerobak & penjual. |

## `src/world/RiderLayer.ts`

### type `Phase` (baris 19–19) · internal

### interface `Rider` (baris 21–32) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `sprite` | `Phaser.GameObjects.Image` | ya | — |
| `t` | `number` | ya | Posisi di sepanjang jalan (ubin, pada sumbu jalan). |
| `phase` | `Phase` | ya | — |
| `parkedMs` | `number` | ya | — |
| `slot` | `number` | ya | — |
| `exitDir` | `1 | -1` | ya | Arah keluar: +1 atau −1 sepanjang sumbu jalan. |
| `released` | `boolean` | ya | Sudah boleh pergi (pesanan dijemput / kurir berangkat). |

### interface `RoadLine` (baris 34–42) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `axis` | `'x' | 'y'` | ya | — |
| `lane` | `number` | ya | Koordinat tetap (tengah lajur) pada sumbu tegak lurus. |
| `stop` | `number` | ya | Titik berhenti di samping gerobak (koordinat pada sumbu jalan). |
| `min` | `number` | ya | — |
| `max` | `number` | ya | — |

## `src/world/WeatherFx.ts`

### interface `Drop` (baris 6–11) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `u` | `number` | ya | — |
| `v` | `number` | ya | — |
| `speed` | `number` | ya | — |
| `len` | `number` | ya | — |

## `src/world/WorldBuilder.ts`

### interface `WorldView` (baris 29–43)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `map` | `MapData` | ya | — |
| `bounds` | `Rect` | ya | Kotak dunia (piksel) yang mencakup seluruh peta & objek tinggi. |
| `home` | `Point` | ya | Titik fokus kamera (dunia). |
| `lights` | `readonly WorldLight[]` | ya | — |
| `billboards` | `BillboardRenderer | null` | ya | Isi area iklan billboard (null jika peta tanpa billboard atau gagal dibuat). Panggil update() tiap frame. |
| `pickTile` | `Point | null` | ya | Ubin di bawah titik dunia, atau null jika di luar peta. |
| `setCursor` | `void` | ya | Tampilkan / sembunyikan kursor ubin. |
| `destroy` | `void` | ya | — |

### interface `BuildWorldOptions` (baris 103–106)

Bangun dunia isometrik dari data peta: lantai, objek, kabel listrik, efek, serta daftar sumber cahaya untuk LightingSystem.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `liveSeller` | `boolean` | tidak | Penjual digerakkan LifeLayer (adegan bermain): jangan gambar penjual diam dari peta. |

## `src/world/customObjects.ts`

### interface `CustomLightDef` (baris 11–23)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `px` | `number` | ya | Posisi bohlam dalam piksel frame. |
| `py` | `number` | ya | — |
| `radius` | `number` | ya | — |
| `color` | `string` | ya | Warna "#rrggbb". |
| `intensity` | `number` | ya | 0..1 |
| `flicker` | `number` | ya | 0..1 (0 = stabil). |
| `glow` | `boolean` | ya | — |

### interface `CustomObjectDef` (baris 25–44)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `'c_${string}'` | ya | — |
| `label` | `string` | ya | — |
| `frameWidth` | `number` | ya | — |
| `frameHeight` | `number` | ya | — |
| `frames` | `number` | ya | — |
| `frameMs` | `number` | ya | Lama tiap frame animasi (ms). |
| `anchorX` | `number` | ya | — |
| `anchorY` | `number` | ya | — |
| `footprint` | `{ readonly w: number; readonly d: number }` | ya | Alas dalam unit (16 = 1 ubin). |
| `depthMode` | `DepthMode` | ya | — |
| `blocking` | `boolean` | ya | — |
| `seating` | `boolean` | ya | Pelanggan bisa duduk di atasnya (letakkan kursi di atas objek). |
| `seatLift` | `number` | ya | Tinggi dudukan dalam piksel (0 = lesehan). |
| `lights` | `readonly CustomLightDef[]` | ya | — |

## `src/world/facing.ts`

### type `Facing` (baris 6–6)

Arah hadap karakter isometrik (4 arah). Murni, tanpa Phaser. se = menghadap kanan-bawah layar (gambar "depan"), sw = cermin se, ne = menghadap kanan-atas (gambar "belakang"),     nw = cermin ne.

## `src/world/objectTypes.ts`

### type `BuiltinObjectTypeId` (baris 9–81)

### type `CustomObjectTypeId` (baris 84–84)

Id objek kustom selalu diawali "c_" (mis. c_gerobak_bakso).

### type `ObjectTypeId` (baris 86–86)

### type `DepthMode` (baris 94–94)

Cara menentukan urutan gambar: - center: berdasarkan titik tengah alas (umumnya benar untuk objek di tanah). - front: berdasarkan sudut depan alas (untuk objek tinggi di atas kepala, mis. tenda). - ground: selalu di atas tanah tapi di bawah semua objek (mis. tikar).

### type `ObjectFx` (baris 96–96)

### interface `ObjectTypeDef` (baris 98–112)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `ObjectTypeId` | ya | — |
| `label` | `string` | ya | — |
| `footprint` | `{ readonly w: number; readonly d: number }` | ya | — |
| `depthMode` | `DepthMode` | ya | — |
| `variants` | `readonly string[]` | ya | Varian tampilan; elemen pertama adalah default. |
| `blocking` | `boolean` | ya | Menghalangi jalan pelanggan (dipakai AI di Stage 3). |
| `fx` | `readonly ObjectFx[]` | tidak | — |
| `seat` | `{ readonly lift?: number }` | tidak | Pelanggan bisa duduk di atasnya; lift = tinggi dudukan (piksel). |
| `custom` | `CustomObjectDef` | tidak | Data gambar untuk objek kustom (PNG). |

## `src/world/terrain.ts`

### type `TerrainId` (baris 6–6)

Jenis permukaan tanah. Data logika (ketinggian, bisa dilalui) dipisah dari cara menggambarnya (src/graphics/art/ground.ts).

### interface `TerrainDef` (baris 8–16)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `id` | `TerrainId` | ya | — |
| `label` | `string` | ya | — |
| `elevation` | `number` | ya | Ketinggian permukaan dalam piksel (trotoar sedikit lebih tinggi). |
| `walkable` | `boolean` | ya | — |
| `road` | `boolean` | ya | Bagian dari jalan raya (untuk marka & lalu lintas di masa depan). |

## `src/world/timeOfDay.ts`

### interface `AmbientState` (baris 4–11)

Suasana pencahayaan pada satu titik waktu.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `ambient` | `Color` | ya | Warna yang dikalikan ke seluruh dunia (0xffffff = tanpa perubahan). |
| `sky` | `Color` | ya | Warna langit / latar di luar peta. |
| `lampFactor` | `number` | ya | Kekuatan lampu 0..1 (siang redup, malam penuh). |

### interface `Keyframe` (baris 13–15) · internal

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `minutes` | `number` | ya | — |

