# Function & Class Registry — src/ui — antarmuka DOM

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/ui/AccountPanel.ts`

### `openAccountPanel()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/AccountPanel.ts` baris 10–202
- **Tujuan:** Panel Akun: login Google / email agar progres tersimpan di akun dan bisa dilanjutkan di perangkat lain. Tanpa login, permainan tetap menyimpan di perangkat ini saja. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ui` | `UIManager` | — |
| `cloud` | `CloudSync` | — |

- **Memanggil:** `String`, `addEventListener`, `catch`, `charAt`, `el`, `errorText`, `filter`, `fn`, `focus`, `load`, `locale`, `loggedIn`, `loggedOut`, `map`, `note`, `onChange`, `openModal`, `preventDefault`, `queueMicrotask`, `render`, `replaceChildren`, `resetPassword`, `run`, `setUsername`, `signInEmail`, `signInGoogle`, `signOut`, `toLocaleTimeString`, `toUpperCase`, `tr`, `trim`, `upload`, `usernameBlock`
- **Dipanggil oleh:** `src/scenes/MainMenuScene.ts:MainMenuScene.create`, `src/ui/LeaderboardPanel.ts:openLeaderboard`
- **Event:** addEventListener `submit` (baris 49), addEventListener `submit` (baris 140)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/AchievementsPanel.ts`

### `showAchievements()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/AchievementsPanel.ts` baris 9–41
- **Tujuan:** Daftar pencapaian: yang sudah didapat (hari & hadiah) dan progres yang belum. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** `el`, `filter`, `formatRupiah`, `get`, `map`, `openModal`, `progress`, `round`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`, `src/ui/PauseMenu.ts:PauseMenu.open`, `src/ui/StatsPanel.ts:showStats`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/ui/ActionBar.ts`

- **Class `ActionBar`** (baris 17–150) `implements UIComponent` — Panel tombol bawah (0.13.0: maksimal 4 tombol + tombol utama, di semua ukuran layar): - persiapan: Belanja, Masak, Usaha (lembar berisi Upgrade, Promosi, Pengantaran, Statistik, Bank), Mulai Berjualan - berjualan: Masak (jam berhenti saat panel terbuka), Pesanan (+ jumlah menunggu), jeda / 1× / 2× / 3× Info kursi pindah ke HUD. Pintasan keyboard: B, P, I, U, K, T (Statistik; S dipakai kamera), H, 

### `ActionBar.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/ActionBar.ts` baris 27–47
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `parent` | `HTMLElement` | — |

- **Memanggil:** `addEventListener`, `append`, `close`, `el`, `get`, `on`, `push`, `refreshBadges`, `render`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `state:changed` (baris 34), on `sales:speed-changed` (baris 41), addEventListener `keydown` (baris 46)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ActionBar.button()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ActionBar.ts` baris 49–60
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLButtonElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `label` | `string` | — |
| `iconName` | `IconName | null` | — |
| `hint` | `string` | — |
| `onClick` | `() => void` | — |
| `extra` | _(disimpulkan)_ | `''` |
| `short?` | `string` | — |

- **Memanggil:** `el`, `icon`, `trim`
- **Dipanggil oleh:** `src/ui/ActionBar.ts:ActionBar.render (≈)`, `src/ui/DebugPanel.ts:openDebugPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ActionBar.render()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ActionBar.ts` baris 62–110
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `String`, `append`, `button`, `el`, `emit`, `get`, `markOnlineFlag`, `open`, `push`, `refreshBadges`, `replaceChildren`, `setAttribute`, `setTimeout`, `toggle`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `ui:open-panel` (baris 63), emit `story:hint` (baris 71), emit `story:hint` (baris 77), emit `sales:start-request` (baris 85), emit `sales:set-speed` (baris 99)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ActionBar.refreshBadges()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ActionBar.ts` baris 113–124
- **Tujuan:** Titik merah Usaha & angka pesanan menunggu. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `String`, `businessNeedsAttention`, `get`, `pendingOrders`, `setAttribute`, `setText`, `toggle`, `tr`
- **Dipanggil oleh:** `src/ui/ActionBar.ts:ActionBar.constructor (≈)`, `src/ui/ActionBar.ts:ActionBar.render (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ActionBar.onKey()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ActionBar.ts` baris 126–142
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `event` | `KeyboardEvent` | — |

- **Memanggil:** `closest`, `emit`, `get`, `overlayActive`, `preventDefault`, `toLowerCase`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `ui:open-panel` (baris 130), emit `ui:open-panel` (baris 131), emit `ui:open-panel` (baris 132), emit `ui:open-panel` (baris 133), emit `ui:open-panel` (baris 134), emit `ui:open-panel` (baris 135), emit `ui:open-panel` (baris 136), emit `ui:open-panel` (baris 137), emit `ui:open-panel` (baris 138), emit `sales:start-request` (baris 139)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ActionBar.destroy()`

- **Jenis:** method
- **Lokasi:** `src/ui/ActionBar.ts` baris 144–149
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `destroy`, `off`, `remove`, `removeEventListener`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** removeEventListener `keydown` (baris 147)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/AudioSettingsPanel.ts`

### `languageRow()`

- **Jenis:** function
- **Lokasi:** `src/ui/AudioSettingsPanel.ts` baris 37–70
- **Tujuan:** Pilihan bahasa: radio Bahasa Indonesia / English. Memilih bahasa lain meminta konfirmasi lalu memuat ulang game. _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ui` | `UIManager` | — |
| `beforeReload?` | `() => void` | — |

- **Memanggil:** `addEventListener`, `changeLanguage`, `el`, `lang`, `map`, `openModal`, `push`
- **Dipanggil oleh:** `src/ui/AudioSettingsPanel.ts:openAudioSettings`
- **Event:** addEventListener `change` (baris 46)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `openAudioSettings()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/AudioSettingsPanel.ts` baris 76–177
- **Tujuan:** Panel Pengaturan: bahasa, volume musik/efek/suasana, kualitas grafis, tampilan. Tersimpan otomatis. `beforeReload` dipanggil sebelum game dimuat ulang karena ganti bahasa (mis. simpan progres). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ui` | `UIManager` | — |
| `audio` | `AudioSystem` | — |
| `onGraphics?` | `(lowPower: boolean) => void` | — |
| `beforeReload?` | `() => void` | — |

- **Memanggil:** `Number`, `String`, `addEventListener`, `el`, `languageRow`, `map`, `onGraphics`, `openModal`, `play`, `round`, `set`, `setAutoScroll`, `tr`, `update`
- **Dipanggil oleh:** `src/scenes/MainMenuScene.ts:MainMenuScene.create`, `src/ui/PauseMenu.ts:PauseMenu.open`
- **Event:** addEventListener `input` (baris 84), addEventListener `change` (baris 89), addEventListener `change` (baris 96), addEventListener `change` (baris 108), addEventListener `change` (baris 127), addEventListener `change` (baris 133)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/BankPanel.ts`

- **Class `BankPanel`** (baris 53–239) — BANK: deposito (tempo 1/2/4 minggu, bunga 0,5%/hari, bisa ditarik kapan saja, bonus jika sampai jatuh tempo) dan pinjaman (bunga 1%/hari, bisa dicicil, otomatis dipotong saat jatuh tempo).

### `amountInput()`

- **Jenis:** function
- **Lokasi:** `src/ui/BankPanel.ts` baris 12–30
- **Tujuan:** Input nominal Rupiah dengan tombol cepat. _(dari komentar kode)_
- **Mengembalikan:** `{ root: HTMLElement; get: () => number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `initial` | `number` | — |
| `max` | `number` | — |
| `quick` | `readonly number[]` | — |

- **Memanggil:** `Number`, `String`, `el`, `filter`, `floor`, `formatRupiah`, `map`, `replace`, `tr`
- **Dipanggil oleh:** `src/ui/BankPanel.ts:BankPanel.depositSection`, `src/ui/BankPanel.ts:BankPanel.loanSection`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `termPicker()`

- **Jenis:** function
- **Lokasi:** `src/ui/BankPanel.ts` baris 32–47
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ root: HTMLElement; get: () => DepositTerm }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `name` | `string` | — |
| `initial` | `DepositTerm` | — |

- **Memanggil:** `String`, `addEventListener`, `el`, `map`, `tr`
- **Dipanggil oleh:** `src/ui/BankPanel.ts:BankPanel.depositSection`, `src/ui/BankPanel.ts:BankPanel.loanSection`
- **Event:** addEventListener `change` (baris 40)
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `BankPanel.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/BankPanel.ts` baris 58–58
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BankPanel.open()`

- **Jenis:** method
- **Lokasi:** `src/ui/BankPanel.ts` baris 60–78
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `off`, `on`, `openModal`, `render`, `startsWith`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `state:changed` (baris 74)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BankPanel.act()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/BankPanel.ts` baris 80–83
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `res` | `{ ok: boolean; message: string }` | — |

- **Memanggil:** `notify`, `render`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BankPanel.render()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/BankPanel.ts` baris 85–102
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `depositBalance`, `depositSection`, `el`, `filter`, `formatRupiah`, `get`, `loanOutstanding`, `loanSection`, `replaceChildren`, `stat`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BankPanel.depositSection()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/BankPanel.ts` baris 104–158
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Readonly<GameState>` | — |
| `canAct` | `boolean` | — |

- **Memanggil:** `act`, `amountInput`, `confirmWithdraw`, `depositMoney`, `el`, `formatRupiah`, `get`, `map`, `maturityDay`, `max`, `min`, `round`, `termPicker`, `tr`
- **Dipanggil oleh:** `src/ui/BankPanel.ts:BankPanel.render (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BankPanel.loanSection()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/BankPanel.ts` baris 160–218
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Readonly<GameState>` | — |
| `canAct` | `boolean` | — |

- **Memanggil:** `act`, `amountInput`, `confirmLoan`, `el`, `formatRupiah`, `get`, `loanLimit`, `loanOutstanding`, `maturityDay`, `max`, `min`, `repayLoan`, `round`, `termPicker`, `tr`
- **Dipanggil oleh:** `src/ui/BankPanel.ts:BankPanel.render (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BankPanel.confirmWithdraw()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/BankPanel.ts` baris 220–229
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `number` | — |
| `total` | `number` | — |
| `bonus` | `number` | — |
| `daysLeft` | `number` | — |

- **Memanggil:** `act`, `formatRupiah`, `openModal`, `tr`, `withdrawDeposit`
- **Dipanggil oleh:** `src/ui/BankPanel.ts:BankPanel.depositSection (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BankPanel.confirmLoan()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/BankPanel.ts` baris 231–238
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `amount` | `number` | — |
| `term` | `DepositTerm` | — |

- **Memanggil:** `act`, `borrow`, `formatRupiah`, `openModal`, `round`, `tr`
- **Dipanggil oleh:** `src/ui/BankPanel.ts:BankPanel.loanSection (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `stat()`

- **Jenis:** function
- **Lokasi:** `src/ui/BankPanel.ts` baris 241–243
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `label` | `string` | — |
| `value` | `string` | — |
| `cls` | _(disimpulkan)_ | `''` |

- **Memanggil:** `el`
- **Dipanggil oleh:** `src/ui/BankPanel.ts:BankPanel.render`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `src/ui/Bankrupt.ts`

### `showBankrupt()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/Bankrupt.ts` baris 8–30
- **Tujuan:** Layar akhir saat usaha bangkrut (kas minus 3 hari berturut-turut). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |
| `onNewGame` | `() => void` | — |

- **Memanggil:** `closeAllModals`, `el`, `emit`, `formatRupiah`, `get`, `hasOpenModal`, `openModal`, `round`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`
- **Event:** emit `game:return-to-menu` (baris 27)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/BranchPanel.ts`

### `searchFor()`

- **Jenis:** function
- **Lokasi:** `src/ui/BranchPanel.ts` baris 22–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ProductSearch`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `slot` | `number` | — |

- **Memanggil:** `get`, `set`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `openBranchPanel()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/BranchPanel.ts` baris 37–700
- **Tujuan:** Panel Cabang (0.14.0): daftar 3 slot cabang, detail cabang (status, karyawan & gaji, stok, biaya, upgrade, buka/tutup, pindah lokasi), pilih lokasi, dan kirim stok dari toko utama. _(dari komentar kode)_
- **Mengembalikan:** `ModalHandle`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |
| `startSlot` | `number | null` | `null` |

- **Memanggil:** `String`, `addEventListener`, `apply`, `branchCard`, `branchDemand`, `branchEvent`, `branchNeedsAttention`, `branchOperational`, `branchStatus`, `branchStockTotal`, `buyBranchUpgrade`, `canOpenBranch`, `changeBranchWage`, `clear`, `contractFree`, `dailyWage`, `detailView`, `dismissBranchStaff`, `el`, `emit`, `entries`, `eventById`, `filter`, `find`, `formatRupiah`, `fromEntries`, `get`, `go`, `group`, `hireBranchStaff`, `hireCost`, `includes`, `isDrink`, `itemIcon`, `join`, `keepScroll`, `listView`, `locationById`, `locationView`, `map` … (+38)
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`
- **Event:** addEventListener `click` (baris 450), emit `story:hint` (baris 668), on `state:changed` (baris 684)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `openBranchReportDetail()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/BranchPanel.ts` baris 703–773
- **Tujuan:** Rincian cabang dari laporan harian: terjual, tersisa, terbuang per produk. _(dari komentar kode)_
- **Mengembalikan:** `ModalHandle`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |
| `reports` | `readonly BranchDayReport[]` | — |

- **Memanggil:** `String`, `abs`, `el`, `formatRupiah`, `keys`, `locationById`, `map`, `openModal`, `recipe`, `tr`
- **Dipanggil oleh:** `src/ui/DaySummary.ts:branchSection`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/BusinessSheet.ts`

- **Class `BusinessSheet`** (baris 39–156)

### `businessNeedsAttention()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/BusinessSheet.ts` baris 35–37
- **Tujuan:** True jika salah satu isi lembar Usaha butuh perhatian (titik merah di tombol Usaha). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `attention`, `some`
- **Dipanggil oleh:** `src/ui/ActionBar.ts:ActionBar.refreshBadges`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BusinessSheet.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/BusinessSheet.ts` baris 45–62
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `parent` | `HTMLElement` | — |

- **Memanggil:** `append`, `close`, `el`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BusinessSheet.opened()`

- **Jenis:** getter
- **Lokasi:** `src/ui/BusinessSheet.ts` baris 64–66
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BusinessSheet.toggle()`

- **Jenis:** method
- **Lokasi:** `src/ui/BusinessSheet.ts` baris 68–71
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `opener` | `HTMLElement` | — |

- **Memanggil:** `close`, `open`
- **Dipanggil oleh:** `src/config/motionSettings.ts:MOTION.apply (≈)`, `src/ui/ActionBar.ts:ActionBar.refreshBadges (≈)`, `src/ui/ActionBar.ts:ActionBar.render (≈)`, `src/ui/ChallengePanel.ts:openChallenge (≈)`, `src/ui/HUD.ts:HUD.render (≈)`, `src/ui/LeaderboardPanel.ts:openLeaderboard (≈)`, `src/ui/MainMenuUI.ts:MainMenuUI.constructor (≈)`, `src/ui/MainMenuUI.ts:MainMenuUI.setBusy (≈)`, `src/ui/MainMenuUI.ts:MainMenuUI.setSignedIn (≈)`, `src/ui/ProductSearch.ts:ProductSearch.apply (≈)`, `src/ui/ShopPanel.ts:ShopPanel.refresh (≈)`, `src/ui/ShopPanel.ts:ShopPanel.setQuery (≈)`, `src/ui/ShopPanel.ts:ShopPanel.syncFilterButtons (≈)`, `src/ui/StatsPanel.ts:tabbed (≈)`, `src/ui/StockBoard.ts:StockBoard.render (≈)`, `src/ui/StockBoard.ts:StockBoard.setCollapsed (≈)`, `src/ui/StoragePanel.ts:StoragePanel.render (≈)`, `src/ui/TutorialCoach.ts:TutorialCoach.render (≈)`, `tools/map-editor/src/main.ts:boot (≈)`, `tools/map-editor/src/studio.ts:openStudio (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `BusinessSheet.open()`

- **Jenis:** method
- **Lokasi:** `src/ui/BusinessSheet.ts` baris 73–104
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `opener` | `HTMLElement` | — |

- **Memanggil:** `add`, `addEventListener`, `attention`, `close`, `el`, `emit`, `focus`, `get`, `icon`, `map`, `place`, `querySelector`, `replaceChildren`, `requestAnimationFrame`, `setAttribute`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `ui:open-panel` (baris 90), addEventListener `keydown` (baris 102), addEventListener `resize` (baris 103)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BusinessSheet.close()`

- **Jenis:** method
- **Lokasi:** `src/ui/BusinessSheet.ts` baris 107–116
- **Tujuan:** Tutup lembar. `restoreFocus` = kembalikan fokus ke tombol Usaha. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `restoreFocus` | _(disimpulkan)_ | `true` |

- **Memanggil:** `focus`, `remove`, `removeEventListener`, `setAttribute`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** removeEventListener `keydown` (baris 113), removeEventListener `resize` (baris 114)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BusinessSheet.place()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/BusinessSheet.ts` baris 119–125
- **Tujuan:** Desktop: menu kecil tepat di atas tombol Usaha. Ponsel (CSS): lembar penuh dari bawah. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getBoundingClientRect`, `querySelector`, `round`, `setProperty`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BusinessSheet.onKey()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/BusinessSheet.ts` baris 127–150
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `e` | `KeyboardEvent` | — |

- **Memanggil:** `close`, `contains`, `focus`, `preventDefault`, `querySelectorAll`, `stopPropagation`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `BusinessSheet.destroy()`

- **Jenis:** method
- **Lokasi:** `src/ui/BusinessSheet.ts` baris 152–155
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `close`, `remove`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/CameraControls.ts`

- **Class `CameraControls`** (baris 8–45) `implements UIComponent` — Tombol kamera di sisi kanan: perbesar, perkecil, fokus ke gerobak.

### `CameraControls.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/CameraControls.ts` baris 14–39
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `bus` | `EventBus<GameEvents>` | — |
| `parent` | `HTMLElement` | — |

- **Memanggil:** `append`, `el`, `emit`, `icon`, `on`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `camera:zoom-in` (baris 19), emit `camera:zoom-out` (baris 25), emit `camera:focus-home` (baris 31), on `camera:zoom-changed` (baris 35)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CameraControls.destroy()`

- **Jenis:** method
- **Lokasi:** `src/ui/CameraControls.ts` baris 41–44
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `off`, `remove`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/ChallengePanel.ts`

### `isChallengeOpen()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/ChallengePanel.ts` baris 58–60
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.checkRescue`, `src/world/SalesController.ts:SalesController.openChallengePanel`, `src/world/SalesController.ts:SalesController.talk`, `src/world/SalesController.ts:SalesController.tickChallenges`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `closeChallenge()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/ChallengePanel.ts` baris 62–64
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `close`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.destroy`, `src/world/SalesController.ts:SalesController.end`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `openChallenge()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/ChallengePanel.ts` baris 66–552
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ui` | `UIManager` | — |
| `options` | `ChallengeOptions` | — |

- **Memanggil:** `Number`, `String`, `abs`, `add`, `addBack`, `addEventListener`, `append`, `autoSupporters`, `btn`, `call`, `cancelAnimationFrame`, `chance`, `clearTimeout`, `close`, `delete`, `el`, `filter`, `find`, `finish`, `flip`, `focus`, `forEach`, `formatRupiah`, `gatherAfter`, `gatherSetup`, `get`, `giftFor`, `gradeTap`, `has`, `hasOpenModal`, `holdTime`, `hum`, `join`, `keyHandler`, `map`, `max`, `meterAfter`, `min`, `next`, `nextStatus` … (+36)
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.openChallengePanel`
- **Event:** removeEventListener `keydown` (baris 95), addEventListener `click` (baris 120), addEventListener `click` (baris 155), addEventListener `click` (baris 168), addEventListener `pointerdown` (baris 277), addEventListener `click` (baris 282), addEventListener `click` (baris 362), addEventListener `pointerdown` (baris 466), addEventListener `click` (baris 471), addEventListener `click` (baris 546), addEventListener `keydown` (baris 547)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/ChangelogPanel.ts`

### `latestVersion()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/ChangelogPanel.ts` baris 9–9
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/ui/ChangelogPanel.ts:hasUnseenChangelog`, `src/ui/ChangelogPanel.ts:markChangelogSeen`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `lastSeenVersion()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/ChangelogPanel.ts` baris 11–17
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`
- **Dipanggil oleh:** `src/ui/ChangelogPanel.ts:hasUnseenChangelog`, `src/ui/ChangelogPanel.ts:openChangelog`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `markChangelogSeen()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/ChangelogPanel.ts` baris 19–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `latestVersion`, `setItem`
- **Dipanggil oleh:** `src/ui/ChangelogPanel.ts:openChangelog`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `hasUnseenChangelog()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/ChangelogPanel.ts` baris 28–30
- **Tujuan:** True jika ada pembaruan yang belum dilihat. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `lastSeenVersion`, `latestVersion`
- **Dipanggil oleh:** `src/ui/MainMenuUI.ts:MainMenuUI.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `compareVersions()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/ChangelogPanel.ts` baris 33–41
- **Tujuan:** Bandingkan "0.10.0" vs "0.9.0" secara angka. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `string` | — |
| `b` | `string` | — |

- **Memanggil:** `map`, `max`, `split`
- **Dipanggil oleh:** `src/ui/ChangelogPanel.ts:openChangelog`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `openChangelog()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/ChangelogPanel.ts` baris 44–72
- **Tujuan:** Buka panel changelog. Versi yang lebih baru dari kunjungan terakhir diberi tanda "Baru". _(dari komentar kode)_
- **Mengembalikan:** `ModalHandle`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ui` | `UIManager` | — |
| `onClose?` | `() => void` | — |

- **Memanggil:** `compareVersions`, `el`, `lastSeenVersion`, `localizedChangelog`, `map`, `markChangelogSeen`, `openModal`, `tr`
- **Dipanggil oleh:** `src/ui/MainMenuUI.ts:MainMenuUI.showChangelog`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/DayCard.ts`

### `showDayCard()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/DayCard.ts` baris 11–34
- **Tujuan:** Kartu judul singkat di awal hari: "Hari 6 · Sabtu, 11 Juli · Hujan". _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ui` | `UIManager` | — |
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `addEventListener`, `append`, `crowdLabel`, `dayDemand`, `el`, `eventById`, `formatDateLong`, `isWeekend`, `querySelector`, `remove`, `setTimeout`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`
- **Event:** addEventListener `animationend` (baris 32)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/DaySummary.ts`

### `storyReminder()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/DaySummary.ts` baris 20–43
- **Tujuan:** Pengingat kabar kampung di laporan harian (kabar penting yang belum dibaca / keputusan menunggu). _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `decisionAvailable`, `el`, `emit`, `join`, `map`, `tr`, `unreadImportant`, `unreadNews`
- **Dipanggil oleh:** `src/ui/DaySummary.ts:showDaySummary`
- **Event:** emit `ui:open-panel` (baris 39)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `showDaySummary()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/DaySummary.ts` baris 46–75
- **Tujuan:** Laporan keuangan harian setelah angkringan tutup, dengan tombol lanjut ke hari berikutnya. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** `el`, `get`, `notify`, `openModal`, `renderReport`, `startNextDay`, `storyReminder`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `renderReport()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/DaySummary.ts` baris 77–184
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `r` | `DayReport` | — |
| `ui?` | `UIManager` | — |

- **Memanggil:** `String`, `abs`, `adById`, `branchSection`, `chip`, `chips`, `describeLog`, `el`, `eventById`, `formatClock`, `formatRupiah`, `getPopularityTier`, `icon`, `ingredient`, `itemIcon`, `join`, `map`, `money`, `name`, `recipe`, `round`, `row`, `toLowerCase`, `tr`
- **Dipanggil oleh:** `src/ui/DaySummary.ts:showDaySummary`, `src/ui/StatsPanel.ts:showStats`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `branchSection()`

- **Jenis:** function
- **Lokasi:** `src/ui/DaySummary.ts` baris 187–227
- **Tujuan:** Ringkasan cabang di laporan harian: pendapatan & bersih per cabang + tombol rincian. _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `r` | `DayReport` | — |
| `ui?` | `UIManager` | — |

- **Memanggil:** `abs`, `el`, `filter`, `formatRupiah`, `locationById`, `map`, `money`, `openBranchReportDetail`, `reduce`, `tr`
- **Dipanggil oleh:** `src/ui/DaySummary.ts:renderReport`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `src/ui/DebugPanel.ts`

### `openDebugPanel()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/DebugPanel.ts` baris 49–479
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ModalHandle`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ui` | `UIManager` | — |
| `ctx` | `GameContext` | — |
| `hooks` | `DebugHooks` | — |

- **Memanggil:** `Number`, `String`, `addEventListener`, `allyOfKind`, `allyRow`, `append`, `button`, `callNamed`, `challenge`, `closeAllModals`, `commit`, `createOrder`, `edit`, `el`, `filter`, `floor`, `forEach`, `formatClock`, `formatRupiah`, `get`, `has`, `includes`, `indexOf`, `isFinite`, `map`, `max`, `min`, `notify`, `now`, `numberInput`, `onChange`, `onCommit`, `openModal`, `push`, `recipe`, `reduce`, `reloadScene`, `render`, `replaceChildren`, `round` … (+20)
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.buildDebugTools`
- **Event:** addEventListener `change` (baris 78), addEventListener `keydown` (baris 79), addEventListener `change` (baris 89), addEventListener `change` (baris 222)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/DialoguePanel.ts`

### `isDialogueOpen()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/DialoguePanel.ts` baris 42–44
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.openChallengePanel`, `src/world/SalesController.ts:SalesController.residentMark`, `src/world/SalesController.ts:SalesController.talk`, `src/world/SalesController.ts:SalesController.talkMark`, `src/world/SalesController.ts:SalesController.tickChallenges`, `src/world/SalesController.ts:SalesController.updateLife`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `portraitUrl()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/DialoguePanel.ts` baris 46–48
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `who` | `NamedId` | — |

- **Memanggil:** `namedPortrait`, `pixelDataUrl`
- **Dipanggil oleh:** `src/ui/DialoguePanel.ts:openDialogue`, `src/ui/StoryPanel.ts:openStoryPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `openDialogue()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/DialoguePanel.ts` baris 50–222
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ui` | `UIManager` | — |
| `options` | `DialogueOptions` | — |

- **Memanggil:** `Number`, `String`, `add`, `addEventListener`, `advance`, `append`, `choose`, `close`, `el`, `focus`, `hasOpenModal`, `heartRow`, `holdTime`, `indexOf`, `map`, `namedById`, `now`, `onChoose`, `onDone`, `onLastLine`, `portraitUrl`, `preventDefault`, `querySelector`, `querySelectorAll`, `release`, `remove`, `removeEventListener`, `render`, `replaceChildren`, `requestAnimationFrame`, `setText`, `setTimeout`, `showChoices`, `slice`, `stopPropagation`, `test`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.showEnding`, `src/world/SalesController.ts:SalesController.ormasCollects`, `src/world/SalesController.ts:SalesController.talk`, `src/world/SalesController.ts:SalesController.talkResident`
- **Event:** addEventListener `click` (baris 104), removeEventListener `keydown` (baris 162), addEventListener `click` (baris 209), addEventListener `keydown` (baris 214)
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `heartRow()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/DialoguePanel.ts` baris 227–241
- **Tujuan:** Deretan hati: merah = terisi, hitam bergaris tepi = belum. _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `number` | — |
| `max` | `number` | — |

- **Memanggil:** `add`, `append`, `createElementNS`, `el`, `setAttribute`, `tr`
- **Dipanggil oleh:** `src/ui/DialoguePanel.ts:openDialogue`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `closeDialogue()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/DialoguePanel.ts` baris 244–246
- **Tujuan:** Tutup paksa (mis. saat scene dihancurkan). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `close`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.destroy`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/EventInfo.ts`

### `bulkText()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/EventInfo.ts` baris 13–25
- **Tujuan:** Teks pesanan borongan untuk UI. _(dari komentar kode)_
- **Mengembalikan:** `{ text: string; short: boolean } | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |

- **Memanggil:** `formatRupiah`, `get`, `recipe`, `totalQty`, `tr`
- **Dipanggil oleh:** `src/ui/EventInfo.ts:showEventInfo`, `src/ui/StockBoard.ts:StockBoard.render`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `showEventInfo()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/EventInfo.ts` baris 28–51
- **Tujuan:** Rincian hari ini: lokasi, ramai/sepi hari dalam seminggu, dan event acak. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** `activeOnlineEvent`, `bulkText`, `crowdLabel`, `dayDemand`, `el`, `eventById`, `formatDateLong`, `get`, `isWeekend`, `locationOf`, `openModal`, `toFixed`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/FavoriteQuiz.ts`

### `openFavoriteQuiz()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/FavoriteQuiz.ts` baris 17–81
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ui` | `UIManager` | — |
| `options` | `FavoriteQuizOptions` | — |

- **Memanggil:** `Number`, `String`, `add`, `addEventListener`, `answer`, `append`, `close`, `el`, `focus`, `holdTime`, `map`, `onAnswer`, `preventDefault`, `recipeName`, `release`, `remove`, `removeEventListener`, `replaceChildren`, `requestAnimationFrame`, `setTimeout`, `stopPropagation`, `tr`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talk`
- **Event:** removeEventListener `keydown` (baris 28), addEventListener `click` (baris 76), addEventListener `keydown` (baris 77)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/GuidePanel.ts`

### `pct()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/GuidePanel.ts` baris 82–85
- **Tujuan:** 1.3 → "+30%", 0.75 → "−25%". _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `factor` | `number` | — |

- **Memanggil:** `abs`, `round`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:describeEventEffects`, `src/ui/GuidePanel.ts:pctOrNormal`, `src/ui/GuidePanel.ts:tabLokasi`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `pctOrNormal()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/GuidePanel.ts` baris 88–90
- **Tujuan:** Seperti pct(), tetapi pengali 1 ditulis "normal". _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `factor` | `number` | — |

- **Memanggil:** `pct`, `round`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:tabCuaca`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `hourText()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/GuidePanel.ts` baris 93–95
- **Tujuan:** Jam desimal (21.5 → "21.30"; 25 → "01.00"). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `hour` | `number` | — |

- **Memanggil:** `formatClock`, `round`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:tabPelanggan`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `describeEventEffects()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/GuidePanel.ts` baris 98–121
- **Tujuan:** Ringkasan efek event dalam kalimat pendek. _(dari komentar kode)_
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ev` | `EventDef` | — |
| `catalog` | `Catalog` | — |

- **Memanggil:** `entries`, `filter`, `find`, `formatRupiah`, `hasIngredient`, `ingredient`, `join`, `map`, `pct`, `push`, `toLowerCase`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:tabEvent`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `eventWhere()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/GuidePanel.ts` baris 124–128
- **Tujuan:** Di mana & kapan event bisa muncul. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ev` | `EventDef` | — |

- **Memanggil:** `find`, `join`, `map`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:tabEvent`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `upgradeRequirement()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 130–137
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `u` | `UpgradeDef` | — |

- **Memanggil:** `join`, `map`, `push`, `tr`, `upgradeById`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:tabUpgrade`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `p()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 141–141
- **Tujuan:** ---------- komponen kecil ---------- _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |
| `className` | _(disimpulkan)_ | `'guide-text'` |

- **Memanggil:** `el`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:tabBank`, `src/ui/GuidePanel.ts:tabCuaca`, `src/ui/GuidePanel.ts:tabEvent`, `src/ui/GuidePanel.ts:tabLokasi`, `src/ui/GuidePanel.ts:tabMenu`, `src/ui/GuidePanel.ts:tabPanduan`, `src/ui/GuidePanel.ts:tabPelanggan`, `src/ui/GuidePanel.ts:tabPencapaian`, `src/ui/GuidePanel.ts:tabTantangan`, `src/ui/GuidePanel.ts:tabUpgrade`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `h()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 142–142
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |

- **Memanggil:** `el`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:tabBank`, `src/ui/GuidePanel.ts:tabCuaca`, `src/ui/GuidePanel.ts:tabKontrol`, `src/ui/GuidePanel.ts:tabMenu`, `src/ui/GuidePanel.ts:tabPanduan`, `src/ui/GuidePanel.ts:tabTantangan`, `src/ui/GuidePanel.ts:tabUpgrade`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `list()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 143–143
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `items` | `readonly string[]` | — |

- **Memanggil:** `el`, `map`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:tabBank`, `src/ui/GuidePanel.ts:tabKontrol`, `src/ui/GuidePanel.ts:tabPanduan`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `card()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 145–164
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `opts` | `{ icon?: string | HTMLElement; title: string; badge?: string; badgeTone?: 'good' | 'warn' | 'info'; meta?: string; lines` | — |

- **Memanggil:** `el`, `map`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:tabCuaca`, `src/ui/GuidePanel.ts:tabEvent`, `src/ui/GuidePanel.ts:tabLokasi`, `src/ui/GuidePanel.ts:tabMenu`, `src/ui/GuidePanel.ts:tabPanduan`, `src/ui/GuidePanel.ts:tabPelanggan`, `src/ui/GuidePanel.ts:tabPencapaian`, `src/ui/GuidePanel.ts:tabTantangan`, `src/ui/GuidePanel.ts:tabUpgrade`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `table()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 166–179
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `head` | `readonly string[]` | — |
| `rows` | `readonly (readonly string[])[]` | — |

- **Memanggil:** `el`, `map`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:tabBank`, `src/ui/GuidePanel.ts:tabKontrol`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `tabPanduan()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 183–308
- **Tujuan:** ---------- isi tiap tab ---------- _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `card`, `formatClock`, `formatDecimal`, `formatRupiah`, `h`, `join`, `list`, `map`, `p`, `round`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:renderGuideTab`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `tabEvent()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 310–328
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `catalog` | `Catalog` | — |
| `state` | `Readonly<GameState> | null` | — |

- **Memanggil:** `Number`, `card`, `describeEventEffects`, `eventWhere`, `filter`, `map`, `p`, `round`, `sort`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:renderGuideTab`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `tabCuaca()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 330–359
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `catalog` | `Catalog` | — |
| `state` | `Readonly<GameState> | null` | — |

- **Memanggil:** `card`, `describeEffects`, `filter`, `formatRupiah`, `h`, `includes`, `join`, `map`, `p`, `pctOrNormal`, `reduce`, `round`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:renderGuideTab`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `tabLokasi()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 361–381
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState> | null` | — |

- **Memanggil:** `card`, `dayRow`, `formatClock`, `formatRupiah`, `join`, `map`, `p`, `pct`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:renderGuideTab`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `tabPelanggan()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 383–407
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `card`, `entries`, `fav`, `filter`, `formatRupiah`, `hourText`, `join`, `map`, `p`, `round`, `sort`, `toLowerCase`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:renderGuideTab`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `tabMenu()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 409–438
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `catalog` | `Catalog` | — |
| `state` | `Readonly<GameState> | null` | — |

- **Memanggil:** `card`, `describeUnlock`, `entries`, `filter`, `formatRupiah`, `h`, `has`, `ingredient`, `itemIcon`, `join`, `map`, `p`, `round`, `sortRecipesForMenu`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:renderGuideTab`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `tabUpgrade()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 440–462
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState> | null` | — |

- **Memanggil:** `card`, `describeEffects`, `filter`, `formatRupiah`, `h`, `includes`, `join`, `p`, `push`, `tr`, `upgradeRequirement`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:renderGuideTab`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `tabBank()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 464–494
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `daily`, `formatDecimal`, `formatRupiah`, `h`, `join`, `list`, `map`, `p`, `round`, `table`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:renderGuideTab`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `tabPencapaian()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 496–511
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState> | null` | — |

- **Memanggil:** `card`, `filter`, `formatRupiah`, `map`, `p`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:renderGuideTab`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `tabKontrol()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 513–548
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `h`, `list`, `table`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:renderGuideTab`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `tabTantangan()`

- **Jenis:** function
- **Lokasi:** `src/ui/GuidePanel.ts` baris 550–598
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState> | null` | — |

- **Memanggil:** `allyOfKind`, `card`, `fameTier`, `filter`, `h`, `hasPetCat`, `heart`, `locationById`, `p`, `repeat`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:renderGuideTab`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `renderGuideTab()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/GuidePanel.ts` baris 601–626
- **Tujuan:** Isi satu tab (dipisah agar bisa diuji tanpa membuka modal). _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tab` | `GuideTab` | — |
| `catalog` | `Catalog` | — |
| `state` | `Readonly<GameState> | null` | — |

- **Memanggil:** `tabBank`, `tabCuaca`, `tabEvent`, `tabKontrol`, `tabLokasi`, `tabMenu`, `tabPanduan`, `tabPelanggan`, `tabPencapaian`, `tabTantangan`, `tabUpgrade`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:openGuide`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `openGuide()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/GuidePanel.ts` baris 629–664
- **Tujuan:** Buka panel Panduan & Info. _(dari komentar kode)_
- **Mengembalikan:** `ModalHandle`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ui` | `UIManager` | — |
| `options` | `GuideOptions` | — |

- **Memanggil:** `String`, `closest`, `el`, `locationById`, `map`, `openModal`, `querySelector`, `render`, `renderGuideTab`, `replaceChildren`, `scrollIntoView`, `scrollTo`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`, `src/ui/MainMenuUI.ts:MainMenuUI.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/HUD.ts`

- **Class `HUD`** (baris 34–228) `implements UIComponent` — HUD atas: uang, hari & tanggal, jam & fase, popularitas, cuaca, dan tombol menu. Semua nilai dibaca dari GameStore — tidak ada angka dekoratif.

### `HUD.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/HUD.ts` baris 57–136
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `parent` | `HTMLElement` | — |

- **Memanggil:** `append`, `el`, `emit`, `get`, `icon`, `on`, `render`, `setText`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `ui:open-panel` (baris 61), emit `ui:open-panel` (baris 77), emit `ui:open-panel` (baris 82), on `sales:status` (baris 107), emit `ui:open-panel` (baris 116), emit `ui:open-pause-menu` (baris 122), on `state:changed` (baris 135)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `HUD.render()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/HUD.ts` baris 138–194
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `prev` | `Readonly<GameState> | null` | — |

- **Memanggil:** `String`, `abs`, `activeOnlineEvent`, `crowdLabel`, `dayDemand`, `eventById`, `filter`, `formatClock`, `formatDateShort`, `formatRupiah`, `formatRupiahShort`, `getPopularityTier`, `icon`, `isWeekend`, `join`, `locationOf`, `max`, `min`, `replayAnimation`, `round`, `setAttribute`, `setText`, `showMoneyDelta`, `storyBadgeCount`, `toFixed`, `toggle`, `tr`, `unreadNews`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `HUD.showMoneyDelta()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/HUD.ts` baris 197–217
- **Tujuan:** Angka perubahan kas melayang di bawah HUD uang (+Rp5.000 / −Rp120.000). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `delta` | `number` | — |

- **Memanggil:** `abs`, `addEventListener`, `append`, `el`, `formatRupiah`, `now`, `remove`
- **Dipanggil oleh:** `src/ui/HUD.ts:HUD.render (≈)`
- **Event:** addEventListener `animationend` (baris 213)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `HUD.destroy()`

- **Jenis:** method
- **Lokasi:** `src/ui/HUD.ts` baris 223–227
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `offSeats`, `offState`, `remove`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/HistoryPanel.ts`

### `signed()`

- **Jenis:** function
- **Lokasi:** `src/ui/HistoryPanel.ts` baris 26–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `number` | — |

- **Memanggil:** `abs`, `formatRupiahShort`
- **Dipanggil oleh:** `src/ui/HistoryPanel.ts:renderHistory`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `safeEvent()`

- **Jenis:** function
- **Lokasi:** `src/ui/HistoryPanel.ts` baris 28–36
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ icon: string; name: string } | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string | null | undefined` | — |

- **Memanggil:** `eventById`
- **Dipanggil oleh:** `src/ui/HistoryPanel.ts:dayBody`, `src/ui/HistoryPanel.ts:renderHistory`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `change()`

- **Jenis:** function
- **Lokasi:** `src/ui/HistoryPanel.ts` baris 39–44
- **Tujuan:** Persen perubahan dibanding periode sebelumnya (null jika data periode sebelumnya belum ada). _(dari komentar kode)_
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cur` | `number` | — |
| `prev` | `number | null` | — |

- **Memanggil:** `abs`, `isFinite`, `round`, `tr`
- **Dipanggil oleh:** `src/ui/HistoryPanel.ts:renderHistory`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `renderHistory()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/HistoryPanel.ts` baris 50–210
- **Tujuan:** Riwayat penjualan 60 hari (tab di panel Statistik), tiga lapis supaya layar ponsel tidak ramai: ringkasan 3 angka → grafik batang + daftar hari (satu baris per hari) → detail hari di sheet bawah. _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** `String`, `abs`, `add`, `addEventListener`, `change`, `click`, `dayBody`, `el`, `filter`, `find`, `focus`, `formatDateLong`, `formatDateShort`, `formatRupiah`, `formatRupiahShort`, `get`, `indexOf`, `isWeekend`, `join`, `map`, `matchMedia`, `max`, `min`, `openDay`, `pick`, `preventDefault`, `querySelectorAll`, `reduce`, `remove`, `removeEventListener`, `render`, `replaceChildren`, `reverse`, `safeEvent`, `setProperty`, `signed`, `slice`, `startsWith`, `sum`, `tile` … (+2)
- **Dipanggil oleh:** `src/ui/StatsPanel.ts:tabbed`
- **Event:** addEventListener `keydown` (baris 187), removeEventListener `change` (baris 206), addEventListener `change` (baris 208)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `openDay()`

- **Jenis:** function
- **Lokasi:** `src/ui/HistoryPanel.ts` baris 213–221
- **Tujuan:** Detail satu hari di sheet bawah (ponsel), dibagi akordeon (Keuangan terbuka, sisanya tertutup). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |
| `h` | `HistoryEntry` | — |

- **Memanggil:** `dayBody`, `formatDateLong`, `openModal`, `tr`
- **Dipanggil oleh:** `src/ui/HistoryPanel.ts:renderHistory`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `dayBody()`

- **Jenis:** function
- **Lokasi:** `src/ui/HistoryPanel.ts` baris 224–457
- **Tujuan:** Isi detail satu hari. `wide` = panel samping desktop (Keuangan & Produk terbuka). _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `h` | `HistoryEntry` | — |
| `wide` | `boolean` | — |

- **Memanggil:** `String`, `abs`, `adById`, `chips`, `cost`, `el`, `entries`, `fact`, `filter`, `formatDateLong`, `formatRupiah`, `formatRupiahShort`, `ingredient`, `isWeekend`, `join`, `keys`, `locationById`, `map`, `name`, `plusMinus`, `prepend`, `recipe`, `reduce`, `round`, `row`, `rp`, `safeEvent`, `section`, `slice`, `some`, `sort`, `tr`, `trc`
- **Dipanggil oleh:** `src/ui/HistoryPanel.ts:openDay`, `src/ui/HistoryPanel.ts:renderHistory`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `src/ui/KitchenPanel.ts`

- **Class `KitchenPanel`** (baris 31–345)

### `KitchenPanel.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/KitchenPanel.ts` baris 47–56
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** `addEventListener`, `clear`, `cook`, `entries`, `map`, `render`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** addEventListener `click` (baris 51), addEventListener `click` (baris 52)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `KitchenPanel.isOpen()`

- **Jenis:** method
- **Lokasi:** `src/ui/KitchenPanel.ts` baris 58–60
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `KitchenPanel.open()`

- **Jenis:** method
- **Lokasi:** `src/ui/KitchenPanel.ts` baris 62–95
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `el`, `emit`, `offState`, `on`, `openModal`, `render`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `ui:panel-closed` (baris 90), on `state:changed` (baris 93)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `KitchenPanel.close()`

- **Jenis:** method
- **Lokasi:** `src/ui/KitchenPanel.ts` baris 97–99
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `close`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `KitchenPanel.orders()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/KitchenPanel.ts` baris 101–103
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `CookOrder[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `entries`, `filter`, `map`
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.renderPlan (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `KitchenPanel.render()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/KitchenPanel.ts` baris 106–109
- **Tujuan:** Render ulang dengan posisi gulir dijaga (perbaikan "scroll reset" di ponsel). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `anchor` | `string | null` | `null` |

- **Memanggil:** `keepScroll`, `renderNow`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `KitchenPanel.renderNow()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/KitchenPanel.ts` baris 111–118
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `delete`, `get`, `includes`, `keys`, `renderMenu`, `renderPlan`, `renderStock`
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.render (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `KitchenPanel.renderMenu()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/KitchenPanel.ts` baris 120–176
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `apply`, `describeUnlock`, `el`, `estimatedPortionCost`, `filter`, `formatRupiah`, `group`, `has`, `includes`, `isDrink`, `itemIcon`, `map`, `max`, `maxPortions`, `min`, `priceControl`, `render`, `renderFilter`, `replaceChildren`, `round`, `salePriceOf`, `scrollIntoView`, `set`, `sortRecipesForMenu`, `tr`
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.renderNow (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `KitchenPanel.renderFilter()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/KitchenPanel.ts` baris 179–196
- **Tujuan:** Tombol saring Semua / Makanan / Minuman agar pemain ponsel tidak perlu menggulir jauh. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `String`, `el`, `map`, `render`, `replaceChildren`, `scrollIntoView`, `tr`
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.renderMenu (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `KitchenPanel.priceControl()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/KitchenPanel.ts` baris 199–225
- **Tujuan:** Pengatur harga jual: ±Rp500, batas 50–200% harga wajar, dengan penilaian harga. _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `recipe` | `RecipeDef` | — |

- **Memanggil:** `change`, `el`, `formatRupiah`, `notify`, `priceBounds`, `priceVerdict`, `render`, `salePriceOf`, `setPrice`, `tr`
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.renderMenu (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `KitchenPanel.renderPlan()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/KitchenPanel.ts` baris 227–311
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `aggregateRequirements`, `cook`, `delete`, `el`, `entries`, `estimatedPortionCost`, `findShortages`, `formatRupiah`, `get`, `has`, `ingredient`, `itemIcon`, `join`, `map`, `maxPortions`, `maxPortionsPerOrder`, `min`, `orders`, `recipe`, `reduce`, `render`, `replaceChildren`, `salePriceOf`, `set`, `setText`, `stepper`, `totalQty`, `tr`
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.renderNow (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `KitchenPanel.renderStock()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/KitchenPanel.ts` baris 313–333
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `el`, `entries`, `expiryText`, `filter`, `itemIcon`, `map`, `nearestExpiry`, `recipe`, `replaceChildren`, `totalQty`, `tr`
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.renderNow (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `KitchenPanel.cook()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/KitchenPanel.ts` baris 335–344
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `orders` | `CookOrder[]` | — |
| `onlyRecipe?` | `string` | — |

- **Memanggil:** `filter`, `formatRupiah`, `notify`, `prepare`, `render`, `tr`
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.constructor (≈)`, `src/ui/KitchenPanel.ts:KitchenPanel.renderPlan (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/LeaderboardPanel.ts`

### `openLeaderboard()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/LeaderboardPanel.ts` baris 21–114
- **Tujuan:** Leaderboard: 3 kategori, 50 teratas, baris sendiri disorot + peringkatmu bila di luar 50 besar. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ui` | `UIManager` | — |
| `cloud` | `CloudSync` | — |

- **Memanggil:** `Boolean`, `String`, `append`, `el`, `errorText`, `find`, `fmt`, `footer`, `full`, `leaderboard`, `load`, `localTampered`, `map`, `onChange`, `openAccountPanel`, `openModal`, `querySelectorAll`, `renderTabs`, `replaceChildren`, `setAttribute`, `some`, `toggle`, `tr`
- **Dipanggil oleh:** `src/ui/MainMenuUI.ts:MainMenuUI.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/LocationPanel.ts`

- **Class `LocationPanel`** (baris 14–100) — Pindah lokasi saat persiapan: bandingkan semua lokasi (sifat, sewa, perkiraan ramai hari ini, event di sana) lalu pindahkan gerobak. Maksimal sekali sehari.

### `LocationPanel.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/LocationPanel.ts` baris 17–17
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LocationPanel.open()`

- **Jenis:** method
- **Lokasi:** `src/ui/LocationPanel.ts` baris 19–75
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `confirm`, `crowdLabel`, `el`, `eventById`, `formatRupiah`, `get`, `isWeekend`, `map`, `openModal`, `previewDemand`, `toFixed`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `LocationPanel.confirm()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/LocationPanel.ts` baris 77–99
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `close`, `emit`, `find`, `formatRupiah`, `moveLocation`, `notify`, `openModal`, `tr`
- **Dipanggil oleh:** `src/ui/LocationPanel.ts:LocationPanel.open (≈)`, `tools/map-editor/src/main.ts:boot (≈)`, `tools/map-editor/src/studio.ts:openStudio (≈)`
- **Event:** emit `world:rebuild` (baris 93)
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/ui/MainMenuUI.ts`

- **Class `MainMenuUI`** (baris 34–300) `implements UIComponent` — Layar menu utama (DOM) di atas pemandangan angkringan malam.

### `MainMenuUI.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/MainMenuUI.ts` baris 64–149
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ui` | `UIManager` | — |
| `actions` | `MainMenuActions` | — |

- **Memanggil:** `add`, `append`, `el`, `focus`, `hasOpenModal`, `hasUnseenChangelog`, `icon`, `map`, `onAudioSettings`, `onInstallModeChange`, `onToggleFullscreen`, `openGuide`, `openLeaderboard`, `querySelector`, `renderInstallButton`, `renderPixelTitle`, `renderSaveButtons`, `requestAnimationFrame`, `setAttribute`, `showAbout`, `showChangelog`, `split`, `toHtmlCanvas`, `toUpperCase`, `toggle`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MainMenuUI.setSignedIn()`

- **Jenis:** method
- **Lokasi:** `src/ui/MainMenuUI.ts` baris 152–155
- **Tujuan:** Tanda hijau di ikon akun saat sudah masuk. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `on` | `boolean` | — |

- **Memanggil:** `toggle`, `tr`
- **Dipanggil oleh:** `src/scenes/MainMenuScene.ts:MainMenuScene.create (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MainMenuUI.renderSaveButtons()`

- **Jenis:** method
- **Lokasi:** `src/ui/MainMenuUI.ts` baris 158–220
- **Tujuan:** Tombol utama tergantung ada/tidaknya simpanan. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `el`, `formatRupiah`, `getSave`, `onContinue`, `onDeleteSave`, `onNewGame`, `openModal`, `push`, `renderSaveButtons`, `replaceChildren`, `tr`
- **Dipanggil oleh:** `src/scenes/MainMenuScene.ts:MainMenuScene.create (≈)`, `src/scenes/MainMenuScene.ts:MainMenuScene.startGame (≈)`, `src/ui/MainMenuUI.ts:MainMenuUI.constructor (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `MainMenuUI.renderInstallButton()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/MainMenuUI.ts` baris 223–226
- **Tujuan:** Tombol "Pasang game" hanya tampil jika browser mendukung install (atau di iPhone/iPad). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `installMode`, `prepend`, `remove`
- **Dipanggil oleh:** `src/ui/MainMenuUI.ts:MainMenuUI.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MainMenuUI.install()`

- **Jenis:** method (private) (async)
- **Lokasi:** `src/ui/MainMenuUI.ts` baris 228–253
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `el`, `installMode`, `openModal`, `promptInstall`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MainMenuUI.showChangelog()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/MainMenuUI.ts` baris 255–258
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `openChangelog`, `remove`
- **Dipanggil oleh:** `src/ui/MainMenuUI.ts:MainMenuUI.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MainMenuUI.showAbout()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/MainMenuUI.ts` baris 260–285
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `el`, `openModal`, `tr`
- **Dipanggil oleh:** `src/ui/MainMenuUI.ts:MainMenuUI.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MainMenuUI.setBusy()`

- **Jenis:** method
- **Lokasi:** `src/ui/MainMenuUI.ts` baris 287–290
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `busy` | `boolean` | — |

- **Memanggil:** `querySelectorAll`, `toggle`
- **Dipanggil oleh:** `src/scenes/MainMenuScene.ts:MainMenuScene.startGame (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MainMenuUI.hide()`

- **Jenis:** method
- **Lokasi:** `src/ui/MainMenuUI.ts` baris 292–294
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `remove`
- **Dipanggil oleh:** `server/ads/dashboard/src/chart.ts:lineChart (≈)`, `src/scenes/MainMenuScene.ts:MainMenuScene.startGame (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MainMenuUI.destroy()`

- **Jenis:** method
- **Lokasi:** `src/ui/MainMenuUI.ts` baris 296–299
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `remove`, `stopInstallWatch`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/OnlineOrderPanel.ts`

### `itemsText()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/OnlineOrderPanel.ts` baris 33–35
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `o` | `OnlineOrder` | — |

- **Memanggil:** `join`, `map`, `recipe`, `tr`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `header()`

- **Jenis:** function
- **Lokasi:** `src/ui/OnlineOrderPanel.ts` baris 37–64
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Readonly<GameState>` | — |

- **Memanggil:** `acceptedToday`, `activeOnlineEvent`, `activeTrip`, `dailyLimit`, `el`, `formatClock`, `modeById`, `ratingStars`, `round`, `toFixed`, `tr`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `openOnlineOrderPanel()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/OnlineOrderPanel.ts` baris 66–343
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ModalHandle`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** `String`, `acceptBlocker`, `acceptOnline`, `activeTrip`, `add`, `bestSource`, `branchSourcesUnlocked`, `delete`, `dispatchNow`, `el`, `filter`, `find`, `formatClock`, `formatRupiah`, `get`, `has`, `header`, `includes`, `itemsText`, `join`, `keepScroll`, `map`, `max`, `modeById`, `notify`, `off`, `on`, `openModal`, `orderNeeds`, `push`, `readyForCourier`, `recipe`, `rejectOnline`, `render`, `replaceChildren`, `reverse`, `round`, `set`, `setProperty`, `slice` … (+6)
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`
- **Event:** on `state:changed` (baris 327)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `openDeliveryPanel()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/OnlineOrderPanel.ts` baris 346–411
- **Tujuan:** Panel "Pengantaran" (dari lembar Usaha): pilih kurir sendiri atau kemitraan ojol. _(dari komentar kode)_
- **Mengembalikan:** `ModalHandle`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** `deliveryHeader`, `el`, `emit`, `filter`, `formatRupiah`, `get`, `keepScroll`, `map`, `notify`, `off`, `on`, `onlinePriceList`, `openModal`, `render`, `replaceChildren`, `round`, `setDeliveryMode`, `setTimeout`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`
- **Event:** on `state:changed` (baris 395), emit `ui:open-panel` (baris 404)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ratingLabel()`

- **Jenis:** function
- **Lokasi:** `src/ui/OnlineOrderPanel.ts` baris 414–420
- **Tujuan:** Label kualitas rating kemitraan. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `stars` | `number` | — |

- **Memanggil:** `tr`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:deliveryHeader`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `starRow()`

- **Jenis:** function
- **Lokasi:** `src/ui/OnlineOrderPanel.ts` baris 423–434
- **Tujuan:** Bintang 5 dengan isi pecahan (★ berwarna di atas ★ redup). _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `stars` | `number` | — |

- **Memanggil:** `append`, `el`, `map`, `max`, `min`, `round`, `toFixed`, `tr`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:deliveryHeader`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `deliveryHeader()`

- **Jenis:** function
- **Lokasi:** `src/ui/OnlineOrderPanel.ts` baris 437–481
- **Tujuan:** Kepala panel: rating kemitraan & sakelar buka/tutup pesanan online. _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `s` | `Readonly<GameState>` | — |

- **Memanggil:** `String`, `dailyLimit`, `el`, `notify`, `ratingLabel`, `ratingStars`, `setOnlineEnabled`, `starRow`, `toFixed`, `tr`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:openDeliveryPanel`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `onlinePriceList()`

- **Jenis:** function
- **Lokasi:** `src/ui/OnlineOrderPanel.ts` baris 488–571
- **Tujuan:** Daftar harga khusus pesanan online — tata letak sama dengan menu di Persiapan Dapur, hanya harga. _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `s` | `Readonly<GameState>` | — |
| `rerender` | `() => void` | — |

- **Memanggil:** `String`, `abs`, `apply`, `change`, `el`, `filter`, `formatRupiah`, `group`, `includes`, `isDrink`, `itemIcon`, `map`, `notify`, `onlinePriceOf`, `priceBounds`, `priceVerdict`, `querySelector`, `rerender`, `salePriceOf`, `scrollIntoView`, `setOnlinePrice`, `sortRecipesForMenu`, `tr`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:openDeliveryPanel`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `src/ui/PauseMenu.ts`

- **Class `PauseMenu`** (baris 13–130) `implements UIComponent` — Menu jeda (tombol ☰ atau Esc): lanjutkan, layar penuh, kembali ke menu utama. Scene permainan dijeda selama menu terbuka.

### `PauseMenu.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/PauseMenu.ts` baris 19–31
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |
| `audio` | `AudioSystem | null` | `null` |

- **Memanggil:** `addEventListener`, `on`, `open`, `push`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `ui:open-pause-menu` (baris 25), on `system:fullscreen-changed` (baris 26), addEventListener `keydown` (baris 30)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PauseMenu.onKeyDown()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/PauseMenu.ts` baris 33–39
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `event` | `KeyboardEvent` | — |

- **Memanggil:** `emit`, `hasOpenModal`, `preventDefault`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `ui:open-pause-menu` (baris 37)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PauseMenu.open()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/PauseMenu.ts` baris 41–103
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `close`, `confirmExit`, `el`, `emit`, `flushSave`, `notify`, `openAudioSettings`, `openModal`, `saveNow`, `showAchievements`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `ui:open-panel` (baris 61), emit `ui:open-panel` (baris 67), emit `ui:open-panel` (baris 74), emit `settings:graphics-changed` (baris 88), emit `system:toggle-fullscreen` (baris 94), emit `ui:pause-menu-closed` (baris 100)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PauseMenu.confirmExit()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/PauseMenu.ts` baris 105–122
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `close`, `emit`, `openModal`, `tr`
- **Dipanggil oleh:** `src/ui/PauseMenu.ts:PauseMenu.open (≈)`
- **Event:** emit `game:return-to-menu` (baris 116)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PauseMenu.destroy()`

- **Jenis:** method
- **Lokasi:** `src/ui/PauseMenu.ts` baris 124–129
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `close`, `off`, `remove`, `removeEventListener`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** removeEventListener `keydown` (baris 126)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/ProductSearch.ts`

- **Class `ProductSearch`** (baris 19–95) — Kotak cari produk matang yang dipakai ulang di banyak panel. Elemen tetap (tidak dibuat ulang saat panel di-render), jadi teks & fokus tidak hilang. Penyaringan hanya menyembunyikan kartu (`.recipe-card`, `.board-row`, atau `[data-search]`) yang namanya tidak cocok.

### `normalizeQuery()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/ProductSearch.ts` baris 4–12
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `string` | — |

- **Memanggil:** `normalize`, `replace`, `toLowerCase`, `trim`
- **Dipanggil oleh:** `src/ui/ProductSearch.ts:ProductSearch.active`, `src/ui/ProductSearch.ts:ProductSearch.apply`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ProductSearch.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/ProductSearch.ts` baris 26–53
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `opts` | `{ placeholder?: string; compact?: boolean }` | `{}` |

- **Memanggil:** `addEventListener`, `blur`, `el`, `focus`, `preventDefault`, `set`, `stopPropagation`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** addEventListener `input` (baris 45), addEventListener `keydown` (baris 46)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ProductSearch.apply()`

- **Jenis:** method
- **Lokasi:** `src/ui/ProductSearch.ts` baris 56–83
- **Tujuan:** Kontainer yang disaring; panggil lagi setiap kali isi kontainer di-render ulang. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `target` | `HTMLElement` | — |

- **Memanggil:** `append`, `contains`, `el`, `includes`, `matches`, `normalizeQuery`, `querySelector`, `querySelectorAll`, `remove`, `toggle`, `tr`, `trim`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ProductSearch.active()`

- **Jenis:** getter
- **Lokasi:** `src/ui/ProductSearch.ts` baris 85–87
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `normalizeQuery`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ProductSearch.set()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ProductSearch.ts` baris 89–94
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `q` | `string` | — |

- **Memanggil:** `apply`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/PromoPanel.ts`

- **Class `PromoPanel`** (baris 22–100) — Panel Promosi: pasang/batalkan iklan satu hari sebelum mulai berjualan.

### `expectedCustomers()`

- **Jenis:** function
- **Lokasi:** `src/ui/PromoPanel.ts` baris 13–19
- **Tujuan:** Perkiraan jumlah rombongan hari ini untuk pengubah permintaan tertentu. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ads` | `string[]` | — |

- **Memanggil:** `activeAdEffect`, `arrivalChancePerMinute`, `get`, `modifiersOf`
- **Dipanggil oleh:** `src/ui/PromoPanel.ts:PromoPanel.render`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `PromoPanel.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/PromoPanel.ts` baris 29–29
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PromoPanel.open()`

- **Jenis:** method
- **Lokasi:** `src/ui/PromoPanel.ts` baris 31–53
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `el`, `off`, `on`, `openModal`, `render`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `state:changed` (baris 51)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PromoPanel.render()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/PromoPanel.ts` baris 55–99
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `buyAd`, `cancelAd`, `el`, `expectedCustomers`, `filter`, `formatRupiah`, `get`, `includes`, `map`, `notify`, `reduce`, `replaceChildren`, `round`, `setText`, `toFixed`, `totalQty`, `tr`, `values`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/ShopPanel.ts`

- **Class `ShopPanel`** (baris 71–391) — Panel Belanja: daftar bahan (ikon, kemasan, harga hari ini & trennya, stok dimiliki), tombol tambah/kurang, total, sisa uang. Pembelian ditolak jika uang tidak cukup.

### `expiryText()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/ShopPanel.ts` baris 17–22
- **Tujuan:** Teks umur stok: "awet", "basi akhir hari ini", "sampai Hari 5". _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `expiresDay` | `number | null` | — |
| `today` | `number` | — |

- **Memanggil:** `tr`
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.renderStock`, `src/ui/ShopPanel.ts:ShopPanel.refresh`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `normalize()`

- **Jenis:** function
- **Lokasi:** `src/ui/ShopPanel.ts` baris 26–34
- **Tujuan:** Huruf kecil tanpa tanda baca/aksen untuk pencarian. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `string` | — |

- **Memanggil:** `normalize`, `replace`, `toLowerCase`, `trim`
- **Dipanggil oleh:** `src/ui/ShopPanel.ts:ShopPanel.matches`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `shopCategory()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/ShopPanel.ts` baris 46–48
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Exclude<TabId, 'semua'>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ingredientId` | `string` | — |

- **Memanggil:** `find`, `includes`
- **Dipanggil oleh:** `src/ui/ShopPanel.ts:ShopPanel.matches`, `src/ui/ShopPanel.ts:ShopPanel.renderFilters`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ShopPanel.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/ShopPanel.ts` baris 108–126
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** `addEventListener`, `blur`, `buy`, `clear`, `preventDefault`, `refresh`, `setQuery`, `stopPropagation`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** addEventListener `click` (baris 112), addEventListener `input` (baris 113), addEventListener `keydown` (baris 114), addEventListener `click` (baris 122)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ShopPanel.isOpen()`

- **Jenis:** method
- **Lokasi:** `src/ui/ShopPanel.ts` baris 128–130
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ShopPanel.open()`

- **Jenis:** method
- **Lokasi:** `src/ui/ShopPanel.ts` baris 132–205
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `addEventListener`, `buildRow`, `el`, `emit`, `filter`, `focus`, `get`, `has`, `ingredientsInUse`, `map`, `offKeys`, `offState`, `on`, `openModal`, `preventDefault`, `refresh`, `removeEventListener`, `renderFilters`, `storageCapacity`, `storedUnits`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `ui:open-panel` (baris 152), emit `ui:panel-closed` (baris 190), on `state:changed` (baris 193), addEventListener `keydown` (baris 201), removeEventListener `keydown` (baris 202)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ShopPanel.close()`

- **Jenis:** method
- **Lokasi:** `src/ui/ShopPanel.ts` baris 207–209
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `close`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ShopPanel.buildRow()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ShopPanel.ts` baris 211–236
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Row`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `def` | `IngredientDef` | — |

- **Memanggil:** `delete`, `el`, `get`, `itemIcon`, `refresh`, `set`, `stepper`, `tr`
- **Dipanggil oleh:** `src/ui/ShopPanel.ts:ShopPanel.open (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ShopPanel.menuIngredients()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ShopPanel.ts` baris 239–249
- **Tujuan:** Bahan untuk menu yang ada di Daftar persiapan (Persiapan Dapur). _(dari komentar kode)_
- **Mengembalikan:** `Set<string>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `_state` | `Readonly<GameState>` | — |

- **Memanggil:** `add`, `keys`, `recipe`
- **Dipanggil oleh:** `src/ui/ShopPanel.ts:ShopPanel.refresh (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ShopPanel.setQuery()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ShopPanel.ts` baris 251–257
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `q` | `string` | — |

- **Memanggil:** `refresh`, `toggle`, `trim`
- **Dipanggil oleh:** `src/ui/ShopPanel.ts:ShopPanel.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ShopPanel.matches()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ShopPanel.ts` baris 259–273
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `def` | `IngredientDef` | — |
| `trend` | `string` | — |
| `menu` | `Set<string>` | — |

- **Memanggil:** `has`, `includes`, `normalize`, `replace`, `shopCategory`, `totalQty`
- **Dipanggil oleh:** `src/ui/ProductSearch.ts:ProductSearch.apply (≈)`, `src/ui/ShopPanel.ts:ShopPanel.refresh (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ShopPanel.renderFilters()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ShopPanel.ts` baris 275–311
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `String`, `add`, `delete`, `el`, `filter`, `has`, `map`, `refresh`, `replaceChildren`, `shopCategory`, `some`, `syncFilterButtons`, `tr`
- **Dipanggil oleh:** `src/ui/ShopPanel.ts:ShopPanel.open (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ShopPanel.syncFilterButtons()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ShopPanel.ts` baris 314–325
- **Tujuan:** Perbarui tanda aktif tanpa membangun ulang tombol, jadi posisi geser tab/chip tidak kembali ke awal. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `String`, `has`, `querySelectorAll`, `setAttribute`, `toggle`
- **Dipanggil oleh:** `src/ui/ShopPanel.ts:ShopPanel.renderFilters (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ShopPanel.cartLines()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ShopPanel.ts` baris 327–329
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `CartLine[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `entries`, `map`
- **Dipanggil oleh:** `src/ui/ShopPanel.ts:ShopPanel.buy (≈)`, `src/ui/ShopPanel.ts:ShopPanel.refresh (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ShopPanel.refresh()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ShopPanel.ts` baris 331–379
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `abs`, `append`, `buyPriceFactor`, `cartLines`, `el`, `eventPriceMultipliers`, `expiryText`, `filter`, `formatRupiah`, `get`, `has`, `ingredientPrice`, `matches`, `menuIngredients`, `nearestExpiry`, `priceTrend`, `quotePurchase`, `round`, `set`, `setText`, `toggle`, `totalQty`, `tr`, `trim`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ShopPanel.buy()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/ShopPanel.ts` baris 381–390
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `buyIngredients`, `cartLines`, `clear`, `notify`, `refresh`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/StatsPanel.ts`

### `tabbed()`

- **Jenis:** function
- **Lokasi:** `src/ui/StatsPanel.ts` baris 13–33
- **Tujuan:** Tab Ringkasan / Riwayat di panel Statistik. Riwayat dibuat saat tab pertama kali dibuka. _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |
| `summary` | `HTMLElement` | — |

- **Memanggil:** `String`, `el`, `forEach`, `map`, `renderHistory`, `replaceChildren`, `scrollTo`, `setAttribute`, `toggle`, `tr`
- **Dipanggil oleh:** `src/ui/StatsPanel.ts:showStats`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `showStats()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/StatsPanel.ts` baris 36–106
- **Tujuan:** Panel Statistik: tren 14 hari terakhir, total sepanjang permainan, dan laporan hari terakhir. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** `String`, `abs`, `el`, `formatRupiah`, `formatRupiahShort`, `get`, `getPopularityTier`, `keys`, `map`, `max`, `openModal`, `reduce`, `renderReport`, `replace`, `round`, `row`, `showAchievements`, `slice`, `tabbed`, `tr`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/StockBoard.ts`

- **Class `StockBoard`** (baris 37–137) `implements UIComponent` — Papan stok terpisah (kiri layar): "Siap Dijual" makanan & minuman + ringkasan gudang.

### `boardItems()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/StockBoard.ts` baris 25–34
- **Tujuan:** Daftar menu siap jual hari ini: produk yang punya stok, ATAU sudah dimasak/terjual hari ini. Produk yang habis tetap tampil dengan jumlah 0 (mis. "Nasi goreng × 0"). Urutan mengikuti katalog supaya baris tidak meloncat saat stok berubah. _(dari komentar kode)_
- **Mengembalikan:** `BoardItem[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `recipes` | `readonly RecipeDef[]` | — |

- **Memanggil:** `push`, `totalQty`
- **Dipanggil oleh:** `src/ui/StockBoard.ts:StockBoard.render`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `StockBoard.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/StockBoard.ts` baris 48–72
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `parent` | `HTMLElement` | — |

- **Memanggil:** `String`, `append`, `el`, `emit`, `get`, `on`, `readCollapsed`, `render`, `setCollapsed`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `ui:open-panel` (baris 61), on `state:changed` (baris 70)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `StockBoard.setCollapsed()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/StockBoard.ts` baris 74–83
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `boolean` | — |

- **Memanggil:** `String`, `setAttribute`, `setItem`, `toggle`
- **Dipanggil oleh:** `src/ui/StockBoard.ts:StockBoard.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `StockBoard.render()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/StockBoard.ts` baris 85–131
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `apply`, `boardItems`, `bulkText`, `el`, `filter`, `itemIcon`, `map`, `reduce`, `replaceChildren`, `section`, `setText`, `storageCapacity`, `storedUnits`, `toggle`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `StockBoard.destroy()`

- **Jenis:** method
- **Lokasi:** `src/ui/StockBoard.ts` baris 133–136
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `off`, `remove`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `readCollapsed()`

- **Jenis:** function
- **Lokasi:** `src/ui/StockBoard.ts` baris 139–147
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`
- **Dipanggil oleh:** `src/ui/StockBoard.ts:StockBoard.constructor`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `src/ui/StoragePanel.ts`

- **Class `StoragePanel`** (baris 32–157) — Panel Gudang: isi gudang yang jelas (jumlah & satuan, umur simpan per batch, nilai modal, dipakai untuk menu apa) + kapasitas, dan bisa membuang/mengurangi stok untuk memberi ruang.

### `batchSummary()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/StoragePanel.ts` baris 13–26
- **Tujuan:** Rincian umur stok: "4 basi hari ini · 8 sampai Hari 5 · 10 awet". _(dari komentar kode)_
- **Mengembalikan:** `{ text: string; urgent: boolean }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `batches` | `readonly StockBatch[]` | — |
| `today` | `number` | — |

- **Memanggil:** `entries`, `get`, `join`, `map`, `set`, `some`, `sort`, `tr`
- **Dipanggil oleh:** `src/ui/StoragePanel.ts:StoragePanel.row`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `StoragePanel.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/StoragePanel.ts` baris 41–41
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `StoragePanel.isOpen()`

- **Jenis:** method
- **Lokasi:** `src/ui/StoragePanel.ts` baris 43–45
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `StoragePanel.open()`

- **Jenis:** method
- **Lokasi:** `src/ui/StoragePanel.ts` baris 47–76
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `clear`, `el`, `off`, `on`, `openModal`, `render`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `state:changed` (baris 74)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `StoragePanel.render()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/StoragePanel.ts` baris 78–97
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `el`, `entries`, `filter`, `formatRupiah`, `get`, `map`, `min`, `reduce`, `replaceChildren`, `round`, `row`, `setText`, `soonest`, `sort`, `storageCapacity`, `storedUnits`, `toggle`, `totalQty`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `StoragePanel.row()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/StoragePanel.ts` baris 99–140
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Readonly<GameState>` | — |
| `id` | `string` | — |
| `batches` | `readonly StockBatch[]` | — |

- **Memanggil:** `batchSummary`, `confirmAll`, `doDiscard`, `el`, `get`, `ingredient`, `itemIcon`, `join`, `min`, `recipesUsing`, `render`, `set`, `stepper`, `totalQty`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `StoragePanel.doDiscard()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/StoragePanel.ts` baris 142–147
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `qty` | `number` | — |

- **Memanggil:** `delete`, `discardIngredient`, `notify`, `render`
- **Dipanggil oleh:** `src/ui/StoragePanel.ts:StoragePanel.confirmAll (≈)`, `src/ui/StoragePanel.ts:StoragePanel.row (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `StoragePanel.confirmAll()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/StoragePanel.ts` baris 149–156
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `have` | `number` | — |

- **Memanggil:** `doDiscard`, `ingredient`, `openModal`, `tr`
- **Dipanggil oleh:** `src/ui/StoragePanel.ts:StoragePanel.row (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `soonest()`

- **Jenis:** function
- **Lokasi:** `src/ui/StoragePanel.ts` baris 159–161
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `batches` | `readonly StockBatch[]` | — |

- **Memanggil:** `map`, `min`
- **Dipanggil oleh:** `src/ui/StoragePanel.ts:StoragePanel.render`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `src/ui/StoryPanel.ts`

### `storyBadgeCount()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/StoryPanel.ts` baris 34–36
- **Tujuan:** Jumlah untuk lencana HUD: kabar belum dibaca + bab baru + keputusan menunggu. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `decisionAvailable`, `unreadNews`, `unseenChapters`
- **Dipanggil oleh:** `src/ui/HUD.ts:HUD.render`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `hearts()`

- **Jenis:** function
- **Lokasi:** `src/ui/StoryPanel.ts` baris 38–40
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `stage` | `number` | — |

- **Memanggil:** `repeat`
- **Dipanggil oleh:** `src/ui/StoryPanel.ts:openStoryPanel`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `openStoryPanel()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/StoryPanel.ts` baris 42–281
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ModalHandle`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |
| `initial` | `StoryTab` | `'kabar'` |

- **Memanggil:** `String`, `choiceBlocker`, `choiceById`, `chooseEnding`, `confirmChoice`, `currentAct`, `decisionAvailable`, `el`, `endingById`, `filter`, `get`, `hearts`, `includes`, `isChapterOpen`, `join`, `map`, `markChapterSeen`, `max`, `namedById`, `newsLog`, `notify`, `off`, `on`, `openModal`, `portraitUrl`, `readNews`, `recipe`, `relationOf`, `render`, `renderBook`, `renderDecision`, `renderNews`, `renderPeople`, `replaceChildren`, `storyDay`, `tabList`, `tr`, `unreadNews`, `unseenChapters`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.create`
- **Event:** on `state:changed` (baris 264)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/TutorialCoach.ts`

- **Class `TutorialCoach`** (baris 27–133) `implements UIComponent`

### `hintSeen()`

- **Jenis:** function
- **Lokasi:** `src/ui/TutorialCoach.ts` baris 20–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Readonly<import('../core/GameState').GameState>` | — |
| `kind` | `HintKind` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ui/TutorialCoach.ts:TutorialCoach.constructor`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `TutorialCoach.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/TutorialCoach.ts` baris 40–78
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `parent` | `HTMLElement` | — |

- **Memanggil:** `append`, `el`, `get`, `hideStoryHint`, `hintSeen`, `on`, `queueMicrotask`, `render`, `tr`, `updateTutorial`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `story:hint` (baris 61), on `state:changed` (baris 70)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `TutorialCoach.hideStoryHint()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/TutorialCoach.ts` baris 80–88
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `get`, `markBranchHint`, `markOnlineFlag`, `markStoryFlag`, `render`
- **Dipanggil oleh:** `src/ui/TutorialCoach.ts:TutorialCoach.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `TutorialCoach.render()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/TutorialCoach.ts` baris 90–112
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `add`, `get`, `remove`, `setHint`, `setText`, `toggle`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `TutorialCoach.setHint()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/TutorialCoach.ts` baris 114–125
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `label` | `string | null` | — |

- **Memanggil:** `add`, `find`, `getAttribute`, `querySelectorAll`, `remove`, `startsWith`, `trim`
- **Dipanggil oleh:** `src/ui/TutorialCoach.ts:TutorialCoach.destroy (≈)`, `src/ui/TutorialCoach.ts:TutorialCoach.render (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `TutorialCoach.destroy()`

- **Jenis:** method
- **Lokasi:** `src/ui/TutorialCoach.ts` baris 127–132
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `off`, `offHint`, `remove`, `setHint`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/UIManager.ts`

- **Class `UIManager`** (baris 44–182) — Pengelola lapisan UI (DOM + CSS) di atas kanvas Phaser: HUD, layar (menu), modal, dan notifikasi toast.

### `UIManager.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/UIManager.ts` baris 49–63
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `root` | `HTMLElement` | — |
| `bus` | `EventBus<GameEvents>` | — |

- **Memanggil:** `addEventListener`, `append`, `el`, `on`, `replaceChildren`, `toast`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `notify` (baris 61), addEventListener `keydown` (baris 62)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `UIManager.toast()`

- **Jenis:** method
- **Lokasi:** `src/ui/UIManager.ts` baris 66–76
- **Tujuan:** Tampilkan notifikasi singkat. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `message` | `string` | — |
| `kind` | `NotificationKind` | `'info'` |
| `durationMs` | _(disimpulkan)_ | `3200` |

- **Memanggil:** `add`, `append`, `el`, `remove`, `requestAnimationFrame`, `setTimeout`
- **Dipanggil oleh:** `server/ads/dashboard/src/pages/billboards.ts:row (≈)`, `server/ads/dashboard/src/pages/placement.ts:slotCard (≈)`, `server/ads/dashboard/src/pages/providers.ts:card (≈)`, `server/ads/dashboard/src/pages/settings.ts:form (≈)`, `src/ui/UIManager.ts:UIManager.constructor (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `UIManager.hasOpenModal()`

- **Jenis:** method
- **Lokasi:** `src/ui/UIManager.ts` baris 78–80
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.buildDebugTools (≈)`, `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`, `src/scenes/AngkringanScene.ts:AngkringanScene.showEnding (≈)`, `src/scenes/MainMenuScene.ts:MainMenuScene.create (≈)`, `src/ui/Bankrupt.ts:showBankrupt (≈)`, `src/ui/ChallengePanel.ts:openChallenge (≈)`, `src/ui/DialoguePanel.ts:openDialogue (≈)`, `src/ui/MainMenuUI.ts:MainMenuUI.constructor (≈)`, `src/ui/PauseMenu.ts:PauseMenu.onKeyDown (≈)`, `src/ui/UIManager.ts:UIManager.isTimeHeld (≈)`, `src/world/SalesController.ts:SalesController.openChallengePanel (≈)`, `src/world/SalesController.ts:SalesController.talk (≈)`, `src/world/SalesController.ts:SalesController.tickChallenges (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `UIManager.holdTime()`

- **Jenis:** method
- **Lokasi:** `src/ui/UIManager.ts` baris 85–93
- **Tujuan:** Tahan jam permainan (mis. selama panel dialog terbuka). Panggil fungsi kembaliannya untuk melepas. _(dari komentar kode)_
- **Mengembalikan:** `() => void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `max`
- **Dipanggil oleh:** `src/ui/ChallengePanel.ts:openChallenge (≈)`, `src/ui/DialoguePanel.ts:openDialogue (≈)`, `src/ui/FavoriteQuiz.ts:openFavoriteQuiz (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `UIManager.isTimeHeld()`

- **Jenis:** method
- **Lokasi:** `src/ui/UIManager.ts` baris 96–98
- **Tujuan:** True jika waktu sedang ditahan (modal terbuka atau dialog berlangsung). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `hasOpenModal`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `UIManager.openModal()`

- **Jenis:** method
- **Lokasi:** `src/ui/UIManager.ts` baris 100–162
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ModalHandle`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `options` | `ModalOptions` | — |

- **Memanggil:** `add`, `addEventListener`, `append`, `close`, `el`, `focus`, `indexOf`, `onClick`, `onClose`, `push`, `querySelector`, `random`, `remove`, `requestAnimationFrame`, `setTimeout`, `slice`, `splice`, `toString`, `tr`, `trim`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.askConflict (≈)`, `src/scenes/AngkringanScene.ts:AngkringanScene.showEnding (≈)`, `src/scenes/MainMenuScene.ts:MainMenuScene.startGame (≈)`, `src/ui/AccountPanel.ts:openAccountPanel (≈)`, `src/ui/AchievementsPanel.ts:showAchievements (≈)`, `src/ui/AudioSettingsPanel.ts:languageRow (≈)`, `src/ui/AudioSettingsPanel.ts:openAudioSettings (≈)`, `src/ui/BankPanel.ts:BankPanel.confirmLoan (≈)`, `src/ui/BankPanel.ts:BankPanel.confirmWithdraw (≈)`, `src/ui/BankPanel.ts:BankPanel.open (≈)`, `src/ui/Bankrupt.ts:showBankrupt (≈)`, `src/ui/BranchPanel.ts:openBranchPanel (≈)`, `src/ui/BranchPanel.ts:openBranchReportDetail (≈)`, `src/ui/ChangelogPanel.ts:openChangelog (≈)`, `src/ui/DaySummary.ts:showDaySummary (≈)`, `src/ui/DebugPanel.ts:openDebugPanel (≈)`, `src/ui/EventInfo.ts:showEventInfo (≈)`, `src/ui/GuidePanel.ts:openGuide (≈)`, `src/ui/HistoryPanel.ts:openDay (≈)`, `src/ui/KitchenPanel.ts:KitchenPanel.open (≈)`, `src/ui/LeaderboardPanel.ts:openLeaderboard (≈)`, `src/ui/LocationPanel.ts:LocationPanel.confirm (≈)`, `src/ui/LocationPanel.ts:LocationPanel.open (≈)`, `src/ui/MainMenuUI.ts:MainMenuUI.install (≈)`, `src/ui/MainMenuUI.ts:MainMenuUI.renderSaveButtons (≈)` … (+13)
- **Event:** addEventListener `click` (baris 137), addEventListener `pointerdown` (baris 151)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `UIManager.closeAllModals()`

- **Jenis:** method
- **Lokasi:** `src/ui/UIManager.ts` baris 164–166
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `close`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.cleanup (≈)`, `src/ui/Bankrupt.ts:showBankrupt (≈)`, `src/ui/DebugPanel.ts:openDebugPanel (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `UIManager.onKeyDown()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/UIManager.ts` baris 168–175
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `event` | `KeyboardEvent` | — |

- **Memanggil:** `close`, `preventDefault`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `UIManager.destroy()`

- **Jenis:** method
- **Lokasi:** `src/ui/UIManager.ts` baris 177–181
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `offNotify`, `removeEventListener`, `replaceChildren`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** removeEventListener `keydown` (baris 179)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/UpgradePanel.ts`

- **Class `UpgradePanel`** (baris 11–103) — Panel Upgrade: kategori gerobak/peralatan/kapasitas/lingkungan, syarat & efek nyata.

### `UpgradePanel.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/ui/UpgradePanel.ts` baris 19–19
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `UpgradePanel.open()`

- **Jenis:** method
- **Lokasi:** `src/ui/UpgradePanel.ts` baris 21–44
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `el`, `off`, `on`, `openModal`, `render`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `state:changed` (baris 42)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `UpgradePanel.render()`

- **Jenis:** method (private)
- **Lokasi:** `src/ui/UpgradePanel.ts` baris 46–102
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `String`, `buyUpgrade`, `describeEffects`, `effectsOf`, `el`, `emit`, `filter`, `formatRupiah`, `get`, `includes`, `join`, `map`, `maxPortionsPerOrder`, `notify`, `render`, `replaceChildren`, `setText`, `some`, `startsWith`, `storageCapacity`, `storedUnits`, `tr`, `upgradeBlockers`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** emit `world:rebuild` (baris 76)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/ui/dom.ts`

### `el()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/dom.ts` baris 14–28
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `HTMLElementTagNameMap[K]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tag` | `K` | — |
| `props` | `ElProps` | `{}` |

- **Memanggil:** `addEventListener`, `append`, `createElement`, `entries`, `setAttribute`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.buildDebugTools`, `src/scenes/AngkringanScene.ts:AngkringanScene.setupDebug`, `src/scenes/AngkringanScene.ts:AngkringanScene.showEnding`, `src/ui/AccountPanel.ts:openAccountPanel`, `src/ui/AchievementsPanel.ts:showAchievements`, `src/ui/ActionBar.ts:ActionBar.button`, `src/ui/ActionBar.ts:ActionBar.constructor`, `src/ui/ActionBar.ts:ActionBar.render`, `src/ui/AudioSettingsPanel.ts:languageRow`, `src/ui/AudioSettingsPanel.ts:openAudioSettings`, `src/ui/BankPanel.ts:BankPanel.depositSection`, `src/ui/BankPanel.ts:BankPanel.loanSection`, `src/ui/BankPanel.ts:BankPanel.render`, `src/ui/BankPanel.ts:amountInput`, `src/ui/BankPanel.ts:stat`, `src/ui/BankPanel.ts:termPicker`, `src/ui/Bankrupt.ts:showBankrupt`, `src/ui/BranchPanel.ts:openBranchPanel`, `src/ui/BranchPanel.ts:openBranchReportDetail`, `src/ui/BusinessSheet.ts:BusinessSheet.constructor`, `src/ui/BusinessSheet.ts:BusinessSheet.open`, `src/ui/CameraControls.ts:CameraControls.constructor`, `src/ui/ChallengePanel.ts:openChallenge`, `src/ui/ChangelogPanel.ts:openChangelog`, `src/ui/DayCard.ts:showDayCard` … (+61)
- **Event:** addEventListener `click` (baris 20)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `setText()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/dom.ts` baris 37–39
- **Tujuan:** Ganti teks hanya jika berubah (hindari reflow yang tidak perlu). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `node` | `HTMLElement` | — |
| `text` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ui/ActionBar.ts:ActionBar.refreshBadges`, `src/ui/ChallengePanel.ts:openChallenge`, `src/ui/DialoguePanel.ts:openDialogue`, `src/ui/HUD.ts:HUD.constructor`, `src/ui/HUD.ts:HUD.render`, `src/ui/KitchenPanel.ts:KitchenPanel.renderPlan`, `src/ui/PromoPanel.ts:PromoPanel.render`, `src/ui/ShopPanel.ts:ShopPanel.refresh`, `src/ui/StockBoard.ts:StockBoard.render`, `src/ui/StoragePanel.ts:StoragePanel.render`, `src/ui/TutorialCoach.ts:TutorialCoach.render`, `src/ui/UpgradePanel.ts:UpgradePanel.render`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `replayAnimation()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/dom.ts` baris 42–46
- **Tujuan:** Jalankan ulang animasi CSS satu kali (mis. "bump" saat uang berubah). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `node` | `HTMLElement` | — |
| `className` | `string` | — |

- **Memanggil:** `add`, `remove`
- **Dipanggil oleh:** `src/ui/HUD.ts:HUD.render`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `scrollParent()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/dom.ts` baris 49–57
- **Tujuan:** Elemen induk terdekat yang bisa digulir (badan modal/sheet). _(dari komentar kode)_
- **Mengembalikan:** `HTMLElement | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `node` | `HTMLElement` | — |

- **Memanggil:** `getComputedStyle`
- **Dipanggil oleh:** `src/ui/dom.ts:keepScroll`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `keepScroll()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/dom.ts` baris 64–83
- **Tujuan:** Jalankan render ulang tanpa melompatkan posisi gulir: elemen jangkar (`[data-anchor]`) yang terlihat — atau `preferAnchor` (mis. kartu yang baru diketuk) — tetap di posisi layar yang sama walaupun isi di atasnya bertambah/berkurang. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `root` | `HTMLElement` | — |
| `renderFn` | `() => void` | — |
| `preferAnchor` | `string | null` | `null` |

- **Memanggil:** `find`, `getBoundingClientRect`, `querySelectorAll`, `renderFn`, `scrollParent`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel`, `src/ui/KitchenPanel.ts:KitchenPanel.render`, `src/ui/OnlineOrderPanel.ts:openDeliveryPanel`, `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/ui/icons.ts`

### `iconUrl()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/icons.ts` baris 111–118
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `name` | `IconName` | — |

- **Memanggil:** `drawPattern`, `pixelDataUrl`
- **Dipanggil oleh:** `src/ui/icons.ts:icon`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `icon()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/icons.ts` baris 121–129
- **Tujuan:** Elemen &lt;img> ikon pixel (dekoratif, aria-hidden). _(dari komentar kode)_
- **Mengembalikan:** `HTMLImageElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `name` | `IconName` | — |
| `className` | _(disimpulkan)_ | `'px-icon'` |

- **Memanggil:** `createElement`, `iconUrl`, `setAttribute`
- **Dipanggil oleh:** `src/ui/ActionBar.ts:ActionBar.button`, `src/ui/BusinessSheet.ts:BusinessSheet.open`, `src/ui/CameraControls.ts:CameraControls.constructor`, `src/ui/HUD.ts:HUD.constructor`, `src/ui/HUD.ts:HUD.render`, `src/ui/MainMenuUI.ts:MainMenuUI.constructor`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/ui/itemIcon.ts`

### `itemIcon()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/itemIcon.ts` baris 7–15
- **Tujuan:** &lt;img> ikon bahan/produk pixel art (di-cache per bentuk+warna). _(dari komentar kode)_
- **Mengembalikan:** `HTMLImageElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `icon` | `ItemIcon` | — |
| `className` | _(disimpulkan)_ | `'item-icon'` |

- **Memanggil:** `createElement`, `drawItemIcon`, `pixelDataUrl`, `setAttribute`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel`, `src/ui/DaySummary.ts:renderReport`, `src/ui/GuidePanel.ts:tabMenu`, `src/ui/KitchenPanel.ts:KitchenPanel.renderMenu`, `src/ui/KitchenPanel.ts:KitchenPanel.renderPlan`, `src/ui/KitchenPanel.ts:KitchenPanel.renderStock`, `src/ui/OnlineOrderPanel.ts:onlinePriceList`, `src/ui/ShopPanel.ts:ShopPanel.buildRow`, `src/ui/StockBoard.ts:StockBoard.render`, `src/ui/StoragePanel.ts:StoragePanel.row`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `stepper()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/itemIcon.ts` baris 23–58
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Stepper`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `label` | `string` | — |
| `value` | `number` | — |
| `onChange` | `(next: number) => void` | — |
| `max` | _(disimpulkan)_ | `999` |

- **Memanggil:** `Number`, `String`, `addEventListener`, `append`, `createElement`, `floor`, `isFinite`, `max`, `min`, `onChange`, `select`, `set`, `setAttribute`, `tr`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel`, `src/ui/KitchenPanel.ts:KitchenPanel.renderPlan`, `src/ui/ShopPanel.ts:ShopPanel.buildRow`, `src/ui/StoragePanel.ts:StoragePanel.row`
- **Event:** addEventListener `click` (baris 53), addEventListener `click` (baris 54), addEventListener `change` (baris 55), addEventListener `focus` (baris 56)
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/ui/pixelImage.ts`

### `toHtmlCanvas()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/pixelImage.ts` baris 6–17
- **Tujuan:** Ubah PixelCanvas menjadi elemen &lt;canvas> DOM (ditampilkan dengan CSS image-rendering: pixelated). _(dari komentar kode)_
- **Mengembalikan:** `HTMLCanvasElement`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `source` | `PixelCanvas` | — |

- **Memanggil:** `createElement`, `createImageData`, `getContext`, `putImageData`, `set`
- **Dipanggil oleh:** `src/ui/MainMenuUI.ts:MainMenuUI.constructor`, `src/ui/pixelImage.ts:pixelDataUrl`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `pixelDataUrl()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/pixelImage.ts` baris 22–28
- **Tujuan:** Data URL PNG dari PixelCanvas, di-cache berdasarkan kunci. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |
| `build` | `() => PixelCanvas` | — |

- **Memanggil:** `build`, `get`, `set`, `toDataURL`, `toHtmlCanvas`
- **Dipanggil oleh:** `src/ui/DialoguePanel.ts:portraitUrl`, `src/ui/icons.ts:iconUrl`, `src/ui/itemIcon.ts:itemIcon`, `src/world/SalesController.ts:SalesController.ormasCollects`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `renderPixelTitle()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/ui/pixelImage.ts` baris 36–52
- **Tujuan:** Teks judul pixel art dengan bayangan & garis tepi (dipakai di menu utama). _(dari komentar kode)_
- **Mengembalikan:** `PixelCanvas`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `lines` | `PixelTextLine[]` | — |
| `outline` | `Color` | — |
| `shadow` | `Color` | — |
| `lineGap` | _(disimpulkan)_ | `2` |

- **Memanggil:** `colorFor`, `draw`, `floor`, `forEach`, `forEachTextPixel`, `map`, `max`, `measureText`, `outline`, `setPixel`
- **Dipanggil oleh:** `src/ui/MainMenuUI.ts:MainMenuUI.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

