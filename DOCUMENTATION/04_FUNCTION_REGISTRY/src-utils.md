# Function & Class Registry — src/utils

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/utils/calendar.ts`

### `getCalendarDate()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/utils/calendar.ts` baris 44–62
- **Tujuan:** Mengubah nomor hari permainan (mulai 1) menjadi tanggal kalender. _(dari komentar kode)_
- **Mengembalikan:** `CalendarDate`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `gameDay` | `number` | — |
| `start` | `CalendarStart` | `GAME_CONFIG.calendarStart` |

- **Memanggil:** `UTC`, `getUTCDate`, `getUTCDay`, `getUTCFullYear`, `getUTCMonth`, `isInteger`
- **Dipanggil oleh:** `src/systems/EventSystem.ts:eligibleEvents`, `src/systems/LocationSystem.ts:weekdayOf`, `src/utils/calendar.ts:formatDateLong`, `src/utils/calendar.ts:formatDateShort`, `src/world/SalesController.ts:SalesController.npcContext`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `formatDateShort()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/utils/calendar.ts` baris 65–68
- **Tujuan:** "Sen, 6 Jul" (Inggris: "Mon, Jul 6") _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `gameDay` | `number` | — |
| `start?` | `CalendarStart` | — |

- **Memanggil:** `getCalendarDate`, `isEnglish`
- **Dipanggil oleh:** `src/ui/HUD.ts:HUD.render`, `src/ui/HistoryPanel.ts:renderHistory`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `formatDateLong()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/utils/calendar.ts` baris 71–74
- **Tujuan:** "Senin, 6 Juli 2026" (Inggris: "Monday, July 6, 2026") _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `gameDay` | `number` | — |
| `start?` | `CalendarStart` | — |

- **Memanggil:** `getCalendarDate`, `isEnglish`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`, `src/ui/DayCard.ts:showDayCard`, `src/ui/EventInfo.ts:showEventInfo`, `src/ui/HistoryPanel.ts:dayBody`, `src/ui/HistoryPanel.ts:openDay`, `src/ui/HistoryPanel.ts:renderHistory`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/utils/formatting.ts`

### `clamp()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/utils/formatting.ts` baris 8–10
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `number` | — |
| `min` | `number` | — |
| `max` | `number` | — |

- **Memanggil:** `max`, `min`
- **Dipanggil oleh:** `src/systems/PopularitySystem.ts:clampPopularity`, `src/systems/PopularitySystem.ts:nextLoyalty`, `src/systems/PopularitySystem.ts:popularityDelta`, `src/systems/SalesSystem.ts:resolveOrder`, `src/world/CameraController.ts:CameraController.animateZoom`, `src/world/CameraController.ts:CameraController.updatePinch`, `src/world/cameraMath.ts:snapZoom`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `formatNumber()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/utils/formatting.ts` baris 13–18
- **Tujuan:** 1234567 → "1.234.567" (Inggris: "1,234,567") _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `number` | — |

- **Memanggil:** `String`, `abs`, `isFinite`, `replace`, `round`
- **Dipanggil oleh:** `src/utils/formatting.ts:formatRupiah`, `src/utils/formatting.ts:formatRupiahShort`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `formatRupiah()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/utils/formatting.ts` baris 21–26
- **Tujuan:** 500000 → "Rp500.000", -2500 → "-Rp2.500" _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `number` | — |

- **Memanggil:** `abs`, `formatNumber`, `isFinite`, `round`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.askConflict`, `src/core/GameContext.ts:GameContext.constructor`, `src/systems/BankSystem.ts:openDeposit`, `src/systems/BankSystem.ts:takeLoan`, `src/systems/BranchStaffSystem.ts:hireStaff`, `src/systems/BranchSupplySystem.ts:shipToBranch`, `src/systems/BranchSystem.ts:buyBranchUpgrade`, `src/systems/BranchSystem.ts:canOpenBranch`, `src/systems/BranchSystem.ts:moveBranch`, `src/systems/GameActions.ts:GameActions.borrow`, `src/systems/GameActions.ts:GameActions.buyAd`, `src/systems/GameActions.ts:GameActions.buyIngredients`, `src/systems/GameActions.ts:GameActions.buyUpgrade`, `src/systems/GameActions.ts:GameActions.depositMoney`, `src/systems/GameActions.ts:GameActions.discardIngredient`, `src/systems/GameActions.ts:GameActions.moveLocation`, `src/systems/GameActions.ts:GameActions.ormasPay`, `src/systems/GameActions.ts:GameActions.repayLoan`, `src/systems/GameActions.ts:GameActions.setOnlinePrice`, `src/systems/GameActions.ts:GameActions.setPrice`, `src/systems/GameActions.ts:GameActions.shipToBranch`, `src/systems/GameActions.ts:GameActions.startNextDay`, `src/systems/GameActions.ts:GameActions.startSelling`, `src/systems/GameActions.ts:GameActions.withdrawDeposit`, `src/systems/LocationSystem.ts:moveLocation` … (+50)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `formatRupiahShort()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/utils/formatting.ts` baris 29–37
- **Tujuan:** Versi ringkas untuk layar sempit: 1250000 → "Rp1,25 jt", 75000 → "Rp75 rb" (Inggris: "Rp1.25M", "Rp75K"). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `number` | — |

- **Memanggil:** `abs`, `formatNumber`, `isFinite`, `round`, `trimDecimal`
- **Dipanggil oleh:** `src/ui/HUD.ts:HUD.render`, `src/ui/HistoryPanel.ts:dayBody`, `src/ui/HistoryPanel.ts:renderHistory`, `src/ui/HistoryPanel.ts:signed`, `src/ui/StatsPanel.ts:showStats`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `trimDecimal()`

- **Jenis:** function
- **Lokasi:** `src/utils/formatting.ts` baris 39–43
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `number` | — |

- **Memanggil:** `String`, `replace`, `round`, `toFixed`
- **Dipanggil oleh:** `src/utils/formatting.ts:formatRupiahShort`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `formatDecimal()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/utils/formatting.ts` baris 46–48
- **Tujuan:** Bilangan desimal dengan pemisah bahasa aktif: 0.6 → "0,6" (Inggris: "0.6"). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `number` | — |

- **Memanggil:** `String`, `replace`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:tabBank`, `src/ui/GuidePanel.ts:tabPanduan`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `formatClock()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/utils/formatting.ts` baris 51–57
- **Tujuan:** Menit sejak 00.00 → "17.00" (Inggris: "17:00"). Nilai > 1440 dibungkus (25.30 → "01.30"). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `totalMinutes` | `number` | — |

- **Memanggil:** `String`, `floor`, `isFinite`, `padStart`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.updateDebug`, `src/ui/DaySummary.ts:renderReport`, `src/ui/DebugPanel.ts:openDebugPanel`, `src/ui/GuidePanel.ts:hourText`, `src/ui/GuidePanel.ts:tabLokasi`, `src/ui/GuidePanel.ts:tabPanduan`, `src/ui/HUD.ts:HUD.render`, `src/ui/OnlineOrderPanel.ts:header`, `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

## `src/utils/random.ts`

- **Class `SeededRandom`** (baris 27–78)

### `hashString()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/utils/random.ts` baris 7–14
- **Tujuan:** Hash string → bilangan 32-bit (FNV-1a). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |

- **Memanggil:** `charCodeAt`, `imul`
- **Dipanggil oleh:** `src/ads/AdFallback.ts:placeholderFor`, `src/ads/AdRotation.ts:initialRotation`, `src/systems/EconomySystem.ts:ingredientPrice`, `src/systems/NpcSocialSystem.ts:residentFor`, `src/utils/random.ts:SeededRandom.constructor`, `src/world/WorldBuilder.ts:buildWorld`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `hashNoise()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/utils/random.ts` baris 17–25
- **Tujuan:** Hash beberapa bilangan bulat → 0..1 (untuk noise per piksel / per ubin). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `values` | `number[]` | — |

- **Memanggil:** `imul`
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:IsoPainter.noisy`, `src/graphics/art/ground.ts:SHADERS.asphaltCenter`, `src/graphics/art/ground.ts:SHADERS.concrete`, `src/graphics/art/ground.ts:SHADERS.dirt`, `src/graphics/art/ground.ts:SHADERS.grass`, `src/graphics/art/ground.ts:SHADERS.paving`, `src/graphics/art/ground.ts:SHADERS.sidewalk`, `src/graphics/art/ground.ts:SHADERS.zebra`, `src/graphics/art/ground.ts:asphaltBase`, `src/graphics/art/ground.ts:drawSideFaces`, `src/graphics/art/groundHd.ts:bakeGroundHd`, `src/graphics/art/helpers.ts:foliageBlob`, `src/graphics/art/props.ts:paintStove`, `src/graphics/art/structures.ts:paintCampus`, `src/graphics/art/structures.ts:paintRail`, `src/graphics/art/structures.ts:paintShops`, `src/graphics/art/structures.ts:paintStation`, `src/systems/EconomySystem.ts:ingredientPrice`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `SeededRandom.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/utils/random.ts` baris 30–32
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `seed` | `number | string` | — |

- **Memanggil:** `hashString`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SeededRandom.next()`

- **Jenis:** method
- **Lokasi:** `src/utils/random.ts` baris 35–41
- **Tujuan:** 0 (inklusif) .. 1 (eksklusif) — algoritma mulberry32. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `imul`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:closeBranches (≈)`, `src/systems/ChallengeEventSystem.ts:planAllyVisits (≈)`, `src/systems/MinigameSystem.ts:nextStatus (≈)`, `src/systems/OnlineEventSystem.ts:rollOnlineEvent (≈)`, `src/systems/OnlineOrderSystem.ts:createOrder (≈)`, `src/systems/StorySystem.ts:planVisits (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.idle (≈)`, `src/ui/ChallengePanel.ts:openChallenge (≈)`, `src/utils/random.ts:SeededRandom.chance (≈)`, `src/utils/random.ts:SeededRandom.pick (≈)`, `src/utils/random.ts:SeededRandom.range (≈)`, `src/utils/random.ts:SeededRandom.weightedPick (≈)`, `tools/map-editor/server.ts:mapEditorApi (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `SeededRandom.range()`

- **Jenis:** method
- **Lokasi:** `src/utils/random.ts` baris 43–45
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `min` | `number` | — |
| `max` | `number` | — |

- **Memanggil:** `next`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp (≈)`, `src/graphics/art/props.ts:paintCart (≈)`, `src/graphics/art/props.ts:paintStoveFireFrames (≈)`, `src/systems/ChallengeEventSystem.ts:ormasLateRate (≈)`, `src/systems/ChallengeEventSystem.ts:planAllyVisits (≈)`, `src/systems/ChallengeEventSystem.ts:planChallengeDay (≈)`, `src/systems/DemandSystem.ts:planCustomer (≈)`, `src/systems/SalesSimulation.ts:SalesSimulation.updateGroup (≈)`, `src/systems/StorySystem.ts:planVisits (≈)`, `src/systems/life/PetBrain.ts:PetBrain.choose (≈)`, `src/systems/life/PetBrain.ts:PetBrain.constructor (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.constructor (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.finish (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.idle (≈)`, `src/utils/random.ts:SeededRandom.int (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `SeededRandom.int()`

- **Jenis:** method
- **Lokasi:** `src/utils/random.ts` baris 48–50
- **Tujuan:** Bilangan bulat min..max (keduanya inklusif). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `min` | `number` | — |
| `max` | `number` | — |

- **Memanggil:** `floor`, `range`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SeededRandom.chance()`

- **Jenis:** method
- **Lokasi:** `src/utils/random.ts` baris 52–54
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `probability` | `number` | — |

- **Memanggil:** `next`
- **Dipanggil oleh:** `src/graphics/art/props.ts:paintCart (≈)`, `src/graphics/art/props.ts:paintStoveFireFrames (≈)`, `src/graphics/art/structures.ts:paintCampus (≈)`, `src/graphics/art/structures.ts:paintShops (≈)`, `src/graphics/art/structures.ts:paintStation (≈)`, `src/systems/ChallengeEventSystem.ts:planChallengeDay (≈)`, `src/systems/DemandSystem.ts:planCustomer (≈)`, `src/systems/EventSystem.ts:rollEvent (≈)`, `src/systems/OnlineOrderSystem.ts:createOrder (≈)`, `src/systems/OnlineOrderSystem.ts:tickOnline (≈)`, `src/systems/SalesSimulation.ts:SalesSimulation.scare (≈)`, `src/systems/SalesSimulation.ts:SalesSimulation.step (≈)`, `src/systems/SalesSystem.ts:resolveOrder (≈)`, `src/systems/WeatherSystem.ts:weatherForDay (≈)`, `src/systems/life/PetBrain.ts:PetBrain.choose (≈)`, `src/ui/ChallengePanel.ts:openChallenge (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `SeededRandom.pick()`

- **Jenis:** method
- **Lokasi:** `src/utils/random.ts` baris 56–59
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `T`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `items` | `readonly T[]` | — |

- **Memanggil:** `floor`, `next`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SeededRandom.weightedPick()`

- **Jenis:** method
- **Lokasi:** `src/utils/random.ts` baris 62–77
- **Tujuan:** Memilih item berdasarkan bobot (bobot ≤ 0 tidak pernah terpilih). _(dari komentar kode)_
- **Mengembalikan:** `T`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `items` | `readonly { item: T; weight: number }[]` | — |

- **Memanggil:** `max`, `next`, `reduce`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:closeBranches (≈)`, `src/systems/DemandSystem.ts:pickCustomerType (≈)`, `src/systems/DemandSystem.ts:planCustomer (≈)`, `src/systems/NpcSocialSystem.ts:pickDialogue (≈)`, `src/systems/OnlineOrderSystem.ts:createOrder (≈)`, `src/systems/OnlineOrderSystem.ts:pickRecipe (≈)`, `src/systems/WeatherSystem.ts:weatherForDay (≈)`, `src/systems/life/PetBrain.ts:PetBrain.choose (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

