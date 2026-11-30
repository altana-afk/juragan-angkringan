# Function & Class Registry — src/core — inti (event bus, state, store)

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/core/EventBus.ts`

- **Class `EventBus`** (baris 9–66)

### `EventBus.on()`

- **Jenis:** method
- **Lokasi:** `src/core/EventBus.ts` baris 13–21
- **Tujuan:** Daftarkan listener. Mengembalikan fungsi untuk berhenti mendengarkan. _(dari komentar kode)_
- **Mengembalikan:** `() => void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `event` | `K` | — |
| `listener` | `Listener<Events[K]>` | — |

- **Memanggil:** `add`, `get`, `off`, `set`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EventBus.once()`

- **Jenis:** method
- **Lokasi:** `src/core/EventBus.ts` baris 23–29
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `() => void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `event` | `K` | — |
| `listener` | `Listener<Events[K]>` | — |

- **Memanggil:** `listener`, `off`, `on`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`, `src/scenes/AngkringanScene.ts:AngkringanScene.newGameAfterBankrupt (≈)`, `src/scenes/AngkringanScene.ts:AngkringanScene.returnToMenu (≈)`, `src/scenes/LoadingScene.ts:LoadingScene.create (≈)`, `src/scenes/MainMenuScene.ts:MainMenuScene.create (≈)`, `src/scenes/MainMenuScene.ts:MainMenuScene.startGame (≈)`, `src/world/CameraController.ts:CameraController.constructor (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `EventBus.off()`

- **Jenis:** method
- **Lokasi:** `src/core/EventBus.ts` baris 31–36
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `event` | `K` | — |
| `listener` | `Listener<Events[K]>` | — |

- **Memanggil:** `delete`, `get`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EventBus.emit()`

- **Jenis:** method
- **Lokasi:** `src/core/EventBus.ts` baris 38–50
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `event` | `K` | — |
| `args` | `EmitArgs<Events[K]>` | — |

- **Memanggil:** `String`, `error`, `get`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EventBus.listenerCount()`

- **Jenis:** method
- **Lokasi:** `src/core/EventBus.ts` baris 52–54
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `event` | `K` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EventBus.totalListeners()`

- **Jenis:** method
- **Lokasi:** `src/core/EventBus.ts` baris 57–61
- **Tujuan:** Jumlah seluruh listener (untuk mendeteksi kebocoran saat scene dibuat ulang). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `values`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `EventBus.clear()`

- **Jenis:** method
- **Lokasi:** `src/core/EventBus.ts` baris 63–65
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `clear`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/core/GameContext.ts`

- **Class `GameContext`** (baris 20–131) — Wadah layanan inti yang dibagikan ke semua scene & UI: event bus, store, katalog data, aksi pemain, dan sistem save (dengan autosave).

### `GameContext.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/core/GameContext.ts` baris 35–64
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `options` | `{ storage?: StorageLike; catalog?: Catalog }` | `{}` |

- **Memanggil:** `detectStorage`, `emit`, `formatRupiah`, `has`, `hasNewAchievement`, `notify`, `on`, `queueMicrotask`, `scheduleSave`, `tr`, `unlockAchievements`, `update`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `story:notice` (baris 46), on `state:changed` (baris 48), emit `achievement:unlocked` (baris 59)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameContext.notify()`

- **Jenis:** method
- **Lokasi:** `src/core/GameContext.ts` baris 66–68
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `message` | `string` | — |
| `kind` | `GameEvents['notify']['kind']` | `'info'` |
| `durationMs?` | `number` | — |

- **Memanggil:** `emit`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.reconcile (≈)`, `src/cloud/CloudSync.ts:CloudSync.useCloud (≈)`, `src/core/GameContext.ts:GameContext.constructor (≈)`, `src/core/GameContext.ts:GameContext.saveNow (≈)`, `src/main.ts:bootstrap (≈)`, `src/pwa/pwa.ts:applyWaitingUpdate (≈)`, `src/pwa/pwa.ts:initPwa (≈)`, `src/pwa/pwa.ts:registerServiceWorker (≈)`, `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`, `src/scenes/AngkringanScene.ts:AngkringanScene.onStoryNotice (≈)`, `src/scenes/MainMenuScene.ts:MainMenuScene.create (≈)`, `src/ui/BankPanel.ts:BankPanel.act (≈)`, `src/ui/BranchPanel.ts:openBranchPanel (≈)`, `src/ui/DaySummary.ts:showDaySummary (≈)`, `src/ui/DebugPanel.ts:openDebugPanel (≈)`, `src/ui/KitchenPanel.ts:KitchenPanel.cook (≈)`, `src/ui/KitchenPanel.ts:KitchenPanel.priceControl (≈)`, `src/ui/LocationPanel.ts:LocationPanel.confirm (≈)`, `src/ui/OnlineOrderPanel.ts:deliveryHeader (≈)`, `src/ui/OnlineOrderPanel.ts:onlinePriceList (≈)`, `src/ui/OnlineOrderPanel.ts:openDeliveryPanel (≈)`, `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel (≈)`, `src/ui/PauseMenu.ts:PauseMenu.open (≈)`, `src/ui/PromoPanel.ts:PromoPanel.render (≈)`, `src/ui/ShopPanel.ts:ShopPanel.buy (≈)` … (+13)
- **Event:** emit `notify` (baris 67)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `GameContext.startNewGame()`

- **Jenis:** method
- **Lokasi:** `src/core/GameContext.ts` baris 71–80
- **Tujuan:** Mulai permainan baru (menimpa save lama). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `locationId` | _(disimpulkan)_ | `'main-street'` |

- **Memanggil:** `reset`, `saveNow`, `update`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.newGameAfterBankrupt (≈)`, `src/scenes/MainMenuScene.ts:MainMenuScene.startGame (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `GameContext.continueGame()`

- **Jenis:** method
- **Lokasi:** `src/core/GameContext.ts` baris 83–96
- **Tujuan:** Lanjutkan dari save. Mengembalikan pesan error jika data rusak. _(dari komentar kode)_
- **Mengembalikan:** `{ ok: true } | { ok: false; message: string }`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `load`, `replace`, `syncBranchNames`, `syncUnlocks`, `tr`
- **Dipanggil oleh:** `src/scenes/MainMenuScene.ts:MainMenuScene.startGame (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameContext.autosaveRunning()`

- **Jenis:** getter
- **Lokasi:** `src/core/GameContext.ts` baris 99–101
- **Tujuan:** Permainan sedang berjalan (bukan di menu utama). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameContext.leaveToTitle()`

- **Jenis:** method
- **Lokasi:** `src/core/GameContext.ts` baris 104–107
- **Tujuan:** Keluar ke menu utama: simpan dulu, lalu matikan autosave. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `saveNow`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.returnToMenu (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameContext.flushSave()`

- **Jenis:** method
- **Lokasi:** `src/core/GameContext.ts` baris 110–112
- **Tujuan:** Simpan segera jika permainan sedang berlangsung (dipanggil saat tab ditutup). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `saveNow`
- **Dipanggil oleh:** `src/main.ts:bootstrap (≈)`, `src/scenes/MainMenuScene.ts:MainMenuScene.create (≈)`, `src/ui/PauseMenu.ts:PauseMenu.open (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `GameContext.saveNow()`

- **Jenis:** method
- **Lokasi:** `src/core/GameContext.ts` baris 114–124
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `clearTimeout`, `emit`, `get`, `notify`, `save`, `toISOString`, `tr`
- **Dipanggil oleh:** `src/core/GameContext.ts:GameContext.flushSave (≈)`, `src/core/GameContext.ts:GameContext.leaveToTitle (≈)`, `src/core/GameContext.ts:GameContext.scheduleSave (≈)`, `src/core/GameContext.ts:GameContext.startNewGame (≈)`, `src/ui/PauseMenu.ts:PauseMenu.open (≈)`
- **Event:** emit `save:completed` (baris 122)
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `GameContext.scheduleSave()`

- **Jenis:** method (private)
- **Lokasi:** `src/core/GameContext.ts` baris 127–130
- **Tujuan:** Throttle: perubahan beruntun (mis. jam berjalan) tetap tersimpan paling lambat AUTOSAVE_DELAY_MS kemudian. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `saveNow`, `setTimeout`
- **Dipanggil oleh:** `src/core/GameContext.ts:GameContext.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/core/GameState.ts`

### `emptyOnlineDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/core/GameState.ts` baris 284–286
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `OnlineDayReport`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/core/GameState.ts:createOnlineState`, `src/systems/OnlineOrderSystem.ts:resetOnlineDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `createBranchesState()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/core/GameState.ts` baris 349–351
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `BranchesState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/core/GameState.ts:createInitialState`, `src/systems/SaveSystem.ts:MIGRATIONS.11`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `createOnlineState()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/core/GameState.ts` baris 353–367
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `OnlineState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `emptyOnlineDay`
- **Dipanggil oleh:** `src/core/GameState.ts:createInitialState`, `src/systems/SaveSystem.ts:MIGRATIONS.9`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `createStoryState()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/core/GameState.ts` baris 460–473
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `StoryState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `startDay` | _(disimpulkan)_ | `1` |

- **Memanggil:** —
- **Dipanggil oleh:** `src/core/GameState.ts:createInitialState`, `src/systems/SaveSystem.ts:MIGRATIONS.8`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `createNpcSocialState()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/core/GameState.ts` baris 537–539
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `NpcSocialState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/core/GameState.ts:createInitialState`, `src/systems/NpcSocialSystem.ts:sanitizeNpcSocial`, `src/systems/SaveSystem.ts:MIGRATIONS.13`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `createChallengeState()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/core/GameState.ts` baris 590–599
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ChallengeState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/core/GameState.ts:createInitialState`, `src/systems/SaveSystem.ts:MIGRATIONS.12`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `createEmptyBank()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/core/GameState.ts` baris 607–609
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `BankState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/core/GameState.ts:createInitialState`, `src/systems/SaveSystem.ts:MIGRATIONS.6`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `createEmptyLedger()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/core/GameState.ts` baris 611–618
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `DayLedger`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `day` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/core/GameState.ts:createInitialState`, `src/systems/GameActions.ts:GameActions.startNextDay`, `src/systems/SaveSystem.ts:MIGRATIONS.1`, `src/systems/SaveSystem.ts:MIGRATIONS.2`, `src/systems/SaveSystem.ts:MIGRATIONS.3`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `createInitialState()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/core/GameState.ts` baris 620–657
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `catalog` | `Catalog` | `CATALOG` |

- **Memanggil:** `createBranchesState`, `createChallengeState`, `createEmptyBank`, `createEmptyLedger`, `createNpcSocialState`, `createOnlineState`, `createStoryState`, `filter`, `map`
- **Dipanggil oleh:** `src/core/GameStore.ts:GameStore.reset`, `src/systems/SaveSystem.ts:MIGRATIONS.1`, `tests/branchLocation.test.ts:rich`, `tests/branchOnline.test.ts:setup`, `tests/branches.test.ts:rich`, `tests/challenges.test.ts:selling`, `tests/cooking.test.ts:stocked`, `tests/economy.test.ts:fresh`, `tests/npc.test.ts:state`, `tests/onlineOrders.test.ts:selling`, `tests/onlinePrices.test.ts:selling`, `tests/progression.test.ts:rich`, `tests/sales.test.ts:withProducts`, `tests/v08.test.ts:prep`, `tests/v09.test.ts:at`, `tests/v10.test.ts:rich`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `validateBatches()`

- **Jenis:** function
- **Lokasi:** `src/core/GameState.ts` baris 662–672
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Record<string, StockBatch[]>` | — |
| `label` | `string` | — |
| `exists` | `(id: string) => boolean` | — |

- **Memanggil:** `entries`, `exists`, `isArray`, `isFinite`, `isInteger`
- **Dipanggil oleh:** `src/core/GameState.ts:validateState`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `validateState()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/core/GameState.ts` baris 678–736
- **Tujuan:** Memeriksa state dan melempar error deskriptif jika ada data tidak valid. Dipanggil setiap kali state diubah agar bug terdeteksi sedini mungkin. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `GameState` | — |
| `catalog` | `Catalog` | `CATALOG` |

- **Memanggil:** `String`, `entries`, `hasIngredient`, `hasRecipe`, `includes`, `isArray`, `isFinite`, `isInteger`, `locationById`, `some`, `validateBatches`
- **Dipanggil oleh:** `src/core/GameStore.ts:GameStore.constructor`, `src/core/GameStore.ts:GameStore.replace`, `src/core/GameStore.ts:GameStore.update`, `src/systems/SaveSystem.ts:SaveSystem.importText`, `src/systems/SaveSystem.ts:SaveSystem.load`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/core/GameStore.ts`

- **Class `GameStore`** (baris 9–53) — Satu-satunya sumber kebenaran untuk data permainan. Perubahan dilakukan lewat update() agar selalu tervalidasi dan memicu event.

### `GameStore.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/core/GameStore.ts` baris 12–18
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `bus` | `EventBus<GameEvents>` | — |
| `initial` | `GameState` | `createInitialState()` |

- **Memanggil:** `structuredClone`, `validateState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameStore.get()`

- **Jenis:** method
- **Lokasi:** `src/core/GameStore.ts` baris 20–22
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Readonly<GameState>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameStore.snapshot()`

- **Jenis:** method
- **Lokasi:** `src/core/GameStore.ts` baris 25–27
- **Tujuan:** Salinan dalam (deep copy) — aman diubah tanpa memengaruhi store. _(dari komentar kode)_
- **Mengembalikan:** `GameState`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `structuredClone`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.syncUnlocks (≈)`, `tools/map-editor/src/studio.ts:openStudio (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameStore.update()`

- **Jenis:** method
- **Lokasi:** `src/core/GameStore.ts` baris 33–40
- **Tujuan:** Ubah state secara atomik. Jika hasilnya tidak valid, perubahan dibatalkan dan error dilempar sehingga state lama tetap utuh. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `reason` | `string` | — |
| `mutate` | `(draft: GameState) => void` | — |

- **Memanggil:** `emit`, `mutate`, `structuredClone`, `validateState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `state:changed` (baris 39)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameStore.replace()`

- **Jenis:** method
- **Lokasi:** `src/core/GameStore.ts` baris 43–48
- **Tujuan:** Ganti seluruh state (dipakai untuk New Game dan nanti Load). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `next` | `GameState` | — |
| `reason` | `string` | — |

- **Memanggil:** `emit`, `structuredClone`, `validateState`
- **Dipanggil oleh:** `server/ads/dashboard/src/format.ts:toCsv (≈)`, `server/ads/dashboard/src/i18n.ts:t (≈)`, `server/ads/dashboard/src/main.ts:currentRoute (≈)`, `server/ads/dashboard/src/pages/placement.ts:slotCard (≈)`, `server/ads/store.ts:readMapBillboards (≈)`, `src/ads/AdValidator.ts:isPrivateHost (≈)`, `src/core/GameContext.ts:GameContext.continueGame (≈)`, `src/core/GameStore.ts:GameStore.reset (≈)`, `src/graphics/assets/AtlasLoader.ts:hexColor (≈)`, `src/i18n/i18n.ts:changeLanguage (≈)`, `src/i18n/i18n.ts:interpolate (≈)`, `src/i18n/i18n.ts:pickPlural (≈)`, `src/systems/NpcSocialSystem.ts:fillLines (≈)`, `src/systems/SalesSimulation.ts:SalesSimulation.freeSeats (≈)`, `src/ui/BankPanel.ts:amountInput (≈)`, `src/ui/ProductSearch.ts:normalizeQuery (≈)`, `src/ui/ShopPanel.ts:ShopPanel.matches (≈)`, `src/ui/ShopPanel.ts:normalize (≈)`, `src/ui/StatsPanel.ts:showStats (≈)`, `src/utils/formatting.ts:formatDecimal (≈)`, `src/utils/formatting.ts:formatNumber (≈)`, `src/utils/formatting.ts:trimDecimal (≈)`, `tests/adminDashboard.test.ts:keys (≈)`, `tests/i18n.test.ts:sourceKeys (≈)`, `tools/assets/pack.ts:main (≈)` … (+13)
- **Event:** emit `state:changed` (baris 47)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `GameStore.reset()`

- **Jenis:** method
- **Lokasi:** `src/core/GameStore.ts` baris 50–52
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `createInitialState`, `replace`
- **Dipanggil oleh:** `src/core/GameContext.ts:GameContext.startNewGame (≈)`, `src/world/CameraController.ts:CameraController.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/core/keys.ts`

### `isTypingTarget()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/core/keys.ts` baris 4–7
- **Tujuan:** Fokus sedang di kotak teks: semua tombol milik kotak itu. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `target` | `EventTarget | null` | — |

- **Memanggil:** `includes`
- **Dipanggil oleh:** `src/world/CameraController.ts:CameraController.onCanvasPointer`, `src/world/CameraController.ts:CameraController.onKeyDown`, `src/world/CameraController.ts:CameraController.update`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `overlayActive()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/core/keys.ts` baris 10–12
- **Tujuan:** Panel obrolan atau tantangan sedang tampil: angka, Spasi, dan Enter milik panel itu. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `querySelector`
- **Dipanggil oleh:** `src/ui/ActionBar.ts:ActionBar.onKey`, `src/world/SalesController.ts:SalesController.onKey`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

