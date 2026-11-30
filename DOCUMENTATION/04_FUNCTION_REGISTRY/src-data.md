# Function & Class Registry — src/data — data & validator

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/data/branches.ts`

### `branchUpgradeById()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/branches.ts` baris 55–59
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `BranchUpgradeDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:hasMotor`, `src/systems/BranchStaffSystem.ts:staffPerformance`, `src/systems/BranchSupplySystem.ts:shelfBonus`, `src/systems/BranchSupplySystem.ts:shipFee`, `src/systems/BranchSystem.ts:buyBranchUpgrade`, `src/systems/BranchSystem.ts:closeBranches`, `src/systems/BranchSystem.ts:upgradeSum`, `src/systems/GameActions.ts:GameActions.buyBranchUpgrade`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `wagePlanById()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/branches.ts` baris 61–65
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `WagePlanDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `WagePlanId` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `src/data/branches.ts:dailyWage`, `src/systems/BranchStaffSystem.ts:changeWagePlan`, `src/systems/BranchStaffSystem.ts:hireStaff`, `src/systems/GameActions.ts:GameActions.changeBranchWage`, `src/systems/GameActions.ts:GameActions.hireBranchStaff`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `dailyWage()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/branches.ts` baris 68–71
- **Tujuan:** Gaji per hari: harian dibayar penuh, mingguan/bulanan = total ÷ jumlah hari (dibulatkan ke Rp100). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `plan` | `WagePlanId` | — |

- **Memanggil:** `round`, `wagePlanById`
- **Dipanggil oleh:** `src/systems/BranchStaffSystem.ts:wageDue`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/data/catalog.ts`

### `fail()`

- **Jenis:** function
- **Lokasi:** `src/data/catalog.ts` baris 79–81
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `never`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `message` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/data/catalog.ts:parseCatalog`, `src/data/catalog.ts:parseIcon`, `src/data/catalog.ts:parseUnlock`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `isObj()`

- **Jenis:** function
- **Lokasi:** `src/data/catalog.ts` baris 82–82
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `v is Record<string, unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |

- **Memanggil:** `isArray`
- **Dipanggil oleh:** `src/data/catalog.ts:parseCatalog`, `src/data/catalog.ts:parseIcon`, `src/data/catalog.ts:parseUnlock`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `posInt()`

- **Jenis:** function
- **Lokasi:** `src/data/catalog.ts` baris 83–83
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `v is number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |

- **Memanggil:** `isInteger`
- **Dipanggil oleh:** `src/data/catalog.ts:parseCatalog`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `str()`

- **Jenis:** function
- **Lokasi:** `src/data/catalog.ts` baris 84–84
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `v is string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/data/catalog.ts:parseCatalog`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `parseIcon()`

- **Jenis:** function
- **Lokasi:** `src/data/catalog.ts` baris 86–92
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ItemIcon`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |
| `where` | `string` | — |

- **Memanggil:** `String`, `fail`, `includes`, `isObj`, `test`
- **Dipanggil oleh:** `src/data/catalog.ts:parseCatalog`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `parseUnlock()`

- **Jenis:** function
- **Lokasi:** `src/data/catalog.ts` baris 94–102
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `UnlockCondition`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |
| `where` | `string` | — |

- **Memanggil:** `fail`, `isInteger`, `isObj`
- **Dipanggil oleh:** `src/data/catalog.ts:parseCatalog`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `parseCatalog()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/catalog.ts` baris 105–154
- **Tujuan:** Validasi data mentah bahan & resep menjadi katalog bertipe. _(dari komentar kode)_
- **Mengembalikan:** `Catalog`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ingredientsRaw` | `unknown` | — |
| `recipesRaw` | `unknown` | — |

- **Memanggil:** `entries`, `fail`, `filter`, `get`, `has`, `includes`, `isArray`, `isInteger`, `isObj`, `keys`, `map`, `parseIcon`, `parseUnlock`, `posInt`, `some`, `str`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/data/challenges.ts`

### `parseAllies()`

- **Jenis:** function
- **Lokasi:** `src/data/challenges.ts` baris 68–78
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AllyDef[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `add`, `has`, `map`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `allyById()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/challenges.ts` baris 82–84
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AllyDef | undefined`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `src/data/story.ts:namedById`, `src/systems/ChallengeEventSystem.ts:allyArrived`, `src/systems/ChallengeEventSystem.ts:allyTalk`, `src/world/SalesController.ts:SalesController.debugChallenge`, `src/world/SalesController.ts:SalesController.talk`, `src/world/SalesController.ts:SalesController.talkMark`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `allyOfKind()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/challenges.ts` baris 86–90
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AllyDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `AllyKind` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:allyHeart`, `src/ui/DebugPanel.ts:openDebugPanel`, `src/ui/GuidePanel.ts:tabTantangan`, `src/world/SalesController.ts:SalesController.checkRescue`, `src/world/SalesController.ts:SalesController.phoneContacts`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `isAlly()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/challenges.ts` baris 92–94
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `some`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:applyNamedService`, `src/systems/StorySystem.ts:applyNamedWalkAway`, `src/systems/StorySystem.ts:namedArrived`, `src/systems/StorySystem.ts:namedHearts`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/data/changelog.ts`

### `localizedChangelog()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/changelog.ts` baris 398–404
- **Tujuan:** Catatan pembaruan dalam bahasa aktif (versi Inggris dari src/i18n/en/changelog.ts). _(dari komentar kode)_
- **Mengembalikan:** `readonly ChangelogEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `isEnglish`, `map`
- **Dipanggil oleh:** `src/ui/ChangelogPanel.ts:openChangelog`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/data/customers.ts`

### `fail()`

- **Jenis:** function
- **Lokasi:** `src/data/customers.ts` baris 46–48
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `never`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `msg` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/data/customers.ts:parseCustomerTypes`, `src/data/customers.ts:range`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `range()`

- **Jenis:** function
- **Lokasi:** `src/data/customers.ts` baris 50–53
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `[number, number]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |
| `where` | `string` | — |

- **Memanggil:** `fail`, `isArray`
- **Dipanggil oleh:** `src/data/customers.ts:parseCustomerTypes`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `parseCustomerTypes()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/customers.ts` baris 55–89
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `CustomerTypeDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** `add`, `every`, `fail`, `has`, `isArray`, `map`, `max`, `min`, `num`, `range`, `test`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/data/events.ts`

### `parseEvents()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/events.ts` baris 31–43
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ chance: number; events: EventDef[] }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `data` | `unknown` | — |

- **Memanggil:** `String`, `add`, `has`, `isArray`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `eventById()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/events.ts` baris 49–53
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `EventDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:branchDemand`, `src/systems/DayCloseSystem.ts:closeDay`, `src/systems/EventSystem.ts:eventPriceMultipliers`, `src/systems/EventSystem.ts:reviewDelta`, `src/systems/GameActions.ts:GameActions.moveLocation`, `src/systems/GameActions.ts:GameActions.startNextDay`, `src/systems/LocationSystem.ts:dayDemand`, `src/ui/BranchPanel.ts:openBranchPanel`, `src/ui/DayCard.ts:showDayCard`, `src/ui/DaySummary.ts:renderReport`, `src/ui/EventInfo.ts:showEventInfo`, `src/ui/HUD.ts:HUD.render`, `src/ui/HistoryPanel.ts:safeEvent`, `src/ui/LocationPanel.ts:LocationPanel.open`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

## `src/data/locations.ts`

### `parseLocations()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/locations.ts` baris 36–49
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `LocationDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `data` | `unknown` | — |

- **Memanggil:** `add`, `has`, `isArray`, `isInteger`, `map`, `some`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `playable()`

- **Jenis:** function
- **Lokasi:** `src/data/locations.ts` baris 58–67
- **Tujuan:** Peta siap dimainkan: punya gerobak dan jalur pelanggan (kursi, antrean, titik datang). Lokasi baru dari editor peta yang belum lengkap disembunyikan dari permainan sampai petanya selesai. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `l` | `LocationDef` | — |

- **Memanggil:** `getMap`, `some`, `warn`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `locationById()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/locations.ts` baris 73–77
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `LocationDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `src/core/GameState.ts:validateState`, `src/systems/BranchSystem.ts:branchDemand`, `src/systems/BranchSystem.ts:branchOperational`, `src/systems/BranchSystem.ts:moveBranch`, `src/systems/BranchSystem.ts:openBranch`, `src/systems/BranchSystem.ts:setBranchOpen`, `src/systems/EventSystem.ts:buyPriceFactor`, `src/systems/GameActions.ts:GameActions.moveBranch`, `src/systems/GameActions.ts:GameActions.openBranch`, `src/systems/LocationSystem.ts:locationOf`, `src/systems/LocationSystem.ts:moveLocation`, `src/ui/BranchPanel.ts:openBranchPanel`, `src/ui/BranchPanel.ts:openBranchReportDetail`, `src/ui/DaySummary.ts:branchSection`, `src/ui/GuidePanel.ts:openGuide`, `src/ui/GuidePanel.ts:tabTantangan`, `src/ui/HistoryPanel.ts:dayBody`, `src/world/SalesController.ts:SalesController.talkResident`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

## `src/data/npc.ts`

### `residentDef()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/npc.ts` baris 88–90
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ResidentDef | undefined`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** `tests/npc.test.ts:res`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `dialogueDef()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/npc.ts` baris 92–94
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `DialogueEntry | undefined`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** `src/systems/NpcSocialSystem.ts:dialogueFits`, `src/systems/NpcSocialSystem.ts:recordTalk`, `src/world/SalesController.ts:SalesController.talkResident`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/data/online.ts`

### `fail()`

- **Jenis:** function
- **Lokasi:** `src/data/online.ts` baris 78–80
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `never`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `msg` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/data/online.ts:modeById`, `src/data/online.ts:onlineEventById`, `src/data/online.ts:pair`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `pair()`

- **Jenis:** function
- **Lokasi:** `src/data/online.ts` baris 82–85
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `readonly [number, number]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `number[]` | — |
| `where` | `string` | — |

- **Memanggil:** `fail`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `modeById()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/online.ts` baris 94–96
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `DeliveryModeDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `DeliveryMode` | — |

- **Memanggil:** `fail`, `find`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:mainOption`, `src/systems/CourierSystem.ts:shouldDispatch`, `src/systems/OnlineOrderSystem.ts:acceptOrder`, `src/systems/OnlineOrderSystem.ts:closeOnlineDay`, `src/systems/OnlineOrderSystem.ts:deliver`, `src/systems/OnlineOrderSystem.ts:dispatchCourier`, `src/ui/OnlineOrderPanel.ts:header`, `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `onlineEventById()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/online.ts` baris 115–117
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `OnlineEventDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `fail`, `find`
- **Dipanggil oleh:** `src/systems/OnlineEventSystem.ts:activeOnlineEvent`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/data/story.ts`

### `fail()`

- **Jenis:** function
- **Lokasi:** `src/data/story.ts` baris 90–92
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `never`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `msg` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/data/story.ts:choiceById`, `src/data/story.ts:endingById`, `src/data/story.ts:parseNamed`, `src/data/story.ts:parseNews`, `src/data/story.ts:stage`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `stage()`

- **Jenis:** function
- **Lokasi:** `src/data/story.ts` baris 94–97
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `RelationStage`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `n` | `unknown` | — |
| `where` | `string` | — |

- **Memanggil:** `fail`
- **Dipanggil oleh:** `src/data/story.ts:parseNews`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `parseNamed()`

- **Jenis:** function
- **Lokasi:** `src/data/story.ts` baris 99–110
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `NamedCustomerDef[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `fail`, `map`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `namedById()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/story.ts` baris 114–119
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `NamedCustomerDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `NamedId` | — |

- **Memanggil:** `allyById`, `find`
- **Dipanggil oleh:** `src/graphics/art/customers.ts:namedFrames`, `src/scenes/AngkringanScene.ts:AngkringanScene.onStoryNotice`, `src/systems/SalesSimulation.ts:SalesSimulation.namedPlan`, `src/systems/StorySystem.ts:applyNamedService`, `src/systems/StorySystem.ts:applyNamedWalkAway`, `src/systems/StorySystem.ts:applyTalk`, `src/systems/StorySystem.ts:talkContent`, `src/ui/DialoguePanel.ts:openDialogue`, `src/ui/StoryPanel.ts:openStoryPanel`, `src/world/SalesController.ts:SalesController.debugCallNamed`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `parseNews()`

- **Jenis:** function
- **Lokasi:** `src/data/story.ts` baris 121–138
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `NewsDef[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `add`, `fail`, `has`, `map`, `some`, `stage`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `newsById()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/story.ts` baris 142–146
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `NewsDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:readNews`, `src/systems/StorySystem.ts:receiveNews`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `endingById()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/story.ts` baris 158–158
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `EndingDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `EndingId` | — |

- **Memanggil:** `fail`, `find`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.showEnding`, `src/ui/StoryPanel.ts:openStoryPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `choiceById()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/data/story.ts` baris 159–159
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ChoiceDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `ChoiceId` | — |

- **Memanggil:** `fail`, `find`
- **Dipanggil oleh:** `src/ui/StoryPanel.ts:openStoryPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

