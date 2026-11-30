# Function & Class Registry — src/systems — sistem gameplay

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/systems/AchievementSystem.ts`

### `ratio()`

- **Jenis:** function
- **Lokasi:** `src/systems/AchievementSystem.ts` baris 17–17
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `number` | — |
| `target` | `number` | — |

- **Memanggil:** `max`, `min`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `profitStreak()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/AchievementSystem.ts` baris 20–27
- **Tujuan:** Hari berturut-turut terakhir dengan laba bersih positif. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Readonly<GameState>` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `unlockAchievements()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/AchievementSystem.ts` baris 52–62
- **Tujuan:** Periksa pencapaian baru, catat harinya, dan berikan hadiah uang. Mengembalikan pencapaian yang baru didapat. _(dari komentar kode)_
- **Mengembalikan:** `AchievementDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `check`, `push`
- **Dipanggil oleh:** `src/core/GameContext.ts:GameContext.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `hasNewAchievement()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/AchievementSystem.ts` baris 65–67
- **Tujuan:** Cek tanpa mengubah state (untuk menghindari update berulang). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Readonly<GameState>` | — |

- **Memanggil:** `check`, `some`
- **Dipanggil oleh:** `src/core/GameContext.ts:GameContext.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/AdvertisingSystem.ts`

### `parseAds()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/AdvertisingSystem.ts` baris 26–38
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AdDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** `add`, `has`, `isArray`, `map`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `adById()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/AdvertisingSystem.ts` baris 41–45
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AdDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `find`, `tr`
- **Dipanggil oleh:** `src/systems/AdvertisingSystem.ts:buyAd`, `src/systems/AdvertisingSystem.ts:cancelAd`, `src/ui/DaySummary.ts:renderReport`, `src/ui/HistoryPanel.ts:dayBody`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `activeAdEffect()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/AdvertisingSystem.ts` baris 51–61
- **Tujuan:** Total efek iklan aktif. Beberapa iklan sekaligus memberi hasil yang makin berkurang (iklan ke-2 70%, ke-3 49%, …) agar tidak bisa menumpuk tanpa batas. _(dari komentar kode)_
- **Mengembalikan:** `{ arrivalBonus: number; newCustomerBonus: number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `adIds` | `readonly string[]` | — |

- **Memanggil:** `forEach`, `map`, `sort`
- **Dipanggil oleh:** `src/systems/SalesSimulation.ts:modifiersOf`, `src/ui/PromoPanel.ts:expectedCustomers`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `buyAd()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/AdvertisingSystem.ts` baris 63–72
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AdDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `adId` | `string` | — |

- **Memanggil:** `adById`, `includes`, `push`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.buyAd`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `cancelAd()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/AdvertisingSystem.ts` baris 75–83
- **Tujuan:** Batalkan iklan sebelum buka (uang kembali penuh). _(dari komentar kode)_
- **Mengembalikan:** `AdDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `adId` | `string` | — |

- **Memanggil:** `adById`, `filter`, `includes`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.cancelAd`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/BankSystem.ts`

### `isTerm()`

- **Jenis:** function
- **Lokasi:** `src/systems/BankSystem.ts` baris 25–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `t is DepositTerm`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `t` | `number` | — |

- **Memanggil:** `includes`
- **Dipanggil oleh:** `src/systems/BankSystem.ts:openDeposit`, `src/systems/BankSystem.ts:takeLoan`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `requirePrep()`

- **Jenis:** function
- **Lokasi:** `src/systems/BankSystem.ts` baris 27–29
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `tr`
- **Dipanggil oleh:** `src/systems/BankSystem.ts:openDeposit`, `src/systems/BankSystem.ts:repayLoan`, `src/systems/BankSystem.ts:takeLoan`, `src/systems/BankSystem.ts:withdrawDeposit`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `depositBalance()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BankSystem.ts` baris 31–33
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `reduce`
- **Dipanggil oleh:** `src/ui/BankPanel.ts:BankPanel.render`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `loanOutstanding()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BankSystem.ts` baris 35–37
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `loan` | `Readonly<Loan> | null` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/BankSystem.ts:processBankAtClose`, `src/systems/BankSystem.ts:repayLoan`, `src/ui/BankPanel.ts:BankPanel.loanSection`, `src/ui/BankPanel.ts:BankPanel.render`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `maturityDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BankSystem.ts` baris 40–42
- **Tujuan:** Hari jatuh tempo (deposito/pinjaman cair saat tutup hari ini). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `startDay` | `number` | — |
| `termDays` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/BankSystem.ts:processBankAtClose`, `src/ui/BankPanel.ts:BankPanel.depositSection`, `src/ui/BankPanel.ts:BankPanel.loanSection`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `openDeposit()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BankSystem.ts` baris 44–54
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `amount` | `number` | — |
| `term` | `number` | — |

- **Memanggil:** `formatRupiah`, `isInteger`, `isTerm`, `push`, `requirePrep`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.depositMoney`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `withdrawDeposit()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BankSystem.ts` baris 57–66
- **Tujuan:** Tarik deposito kapan saja: pokok + bunga terkumpul (tanpa bonus jatuh tempo). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `id` | `number` | — |

- **Memanggil:** `findIndex`, `requirePrep`, `splice`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.withdrawDeposit`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `loanLimit()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BankSystem.ts` baris 69–73
- **Tujuan:** Plafon pinjaman: naik dengan level usaha & popularitas. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `effectsOf`, `floor`, `round`
- **Dipanggil oleh:** `src/systems/BankSystem.ts:takeLoan`, `src/ui/BankPanel.ts:BankPanel.loanSection`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `takeLoan()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BankSystem.ts` baris 75–84
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `amount` | `number` | — |
| `term` | `number` | — |

- **Memanggil:** `formatRupiah`, `isInteger`, `isTerm`, `loanLimit`, `requirePrep`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.borrow`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `repayLoan()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BankSystem.ts` baris 87–104
- **Tujuan:** Bayar pinjaman (bunga dulu, lalu pokok). Mengembalikan jumlah yang dibayar. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `amount` | `number` | — |

- **Memanggil:** `isInteger`, `loanOutstanding`, `min`, `requirePrep`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.repayLoan`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `processBankAtClose()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BankSystem.ts` baris 118–164
- **Tujuan:** Proses bank saat tutup hari: bunga deposito & pinjaman, pencairan jatuh tempo, potong pinjaman jatuh tempo, dan bila kas minus, deposito dicairkan otomatis untuk menutupnya. _(dari komentar kode)_
- **Mengembalikan:** `BankCloseResult`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `filter`, `loanOutstanding`, `maturityDay`, `round`, `shift`, `sort`
- **Dipanggil oleh:** `src/systems/DayCloseSystem.ts:closeDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/BranchOnlineSystem.ts`

### `branchReserve()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchOnlineSystem.ts` baris 29–31
- **Tujuan:** Cadangan untuk pembeli di tempat: 2 porsi atau 30% stok, mana yang lebih besar. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `stockQty` | `number` | — |

- **Memanggil:** `ceil`, `max`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:branchOnlineAvailable`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `branchOnlineAvailable()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchOnlineSystem.ts` baris 34–37
- **Tujuan:** Porsi menu ini yang boleh dipakai pesanan online dari cabang. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `branch` | `Readonly<Branch>` | — |
| `recipeId` | `string` | — |

- **Memanggil:** `branchReserve`, `max`, `totalQty`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:branchOption`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `hasMotor()`

- **Jenis:** function
- **Lokasi:** `src/systems/BranchOnlineSystem.ts` baris 39–41
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** `branchUpgradeById`, `some`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:branchOnlineFee`, `src/systems/BranchOnlineSystem.ts:branchOption`, `src/systems/BranchOnlineSystem.ts:dispatchFromBranch`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `branchOnlineFee()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchOnlineSystem.ts` baris 44–46
- **Tujuan:** Biaya antar per pesanan dari cabang (dipotong dari kas). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** `hasMotor`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:branchOption`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `branchSourcesUnlocked()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchOnlineSystem.ts` baris 49–51
- **Tujuan:** Pilihan sumber pengiriman terbuka setelah ada minimal satu cabang buka. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `some`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `prepMinutes()`

- **Jenis:** function
- **Lokasi:** `src/systems/BranchOnlineSystem.ts` baris 53–55
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `order` | `OnlineOrder` | — |
| `honorNote` | `boolean` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:branchOption`, `src/systems/BranchOnlineSystem.ts:dispatchFromBranch`, `src/systems/BranchOnlineSystem.ts:mainOption`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `mainOption()`

- **Jenis:** function
- **Lokasi:** `src/systems/BranchOnlineSystem.ts` baris 58–75
- **Tujuan:** Pilihan toko utama: perkiraan waktu dari cara mengantar sekarang. _(dari komentar kode)_
- **Mengembalikan:** `SourceOption`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `order` | `OnlineOrder` | — |
| `honorNote` | `boolean` | — |

- **Memanggil:** `effectsOf`, `keys`, `max`, `modeById`, `orderNeeds`, `prepMinutes`, `round`, `stockShortfall`, `totalQty`, `tr`, `travelFactor`, `travelMinutes`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:sourceOptions`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `branchOption()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchOnlineSystem.ts` baris 78–96
- **Tujuan:** Pilihan satu cabang beserta alasannya kalau tidak bisa. _(dari komentar kode)_
- **Mengembalikan:** `SourceOption`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |
| `order` | `OnlineOrder` | — |
| `branch` | `Readonly<Branch>` | — |
| `honorNote` | `boolean` | — |

- **Memanggil:** `branchOnlineAvailable`, `branchOnlineFee`, `every`, `filter`, `hasMotor`, `join`, `keys`, `map`, `orderNeeds`, `prepMinutes`, `recipe`, `tr`, `travelFactor`, `travelMinutes`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:dispatchFromBranch`, `src/systems/BranchOnlineSystem.ts:sourceOptions`, `src/systems/OnlineOrderSystem.ts:acceptOrder`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `sourceOptions()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchOnlineSystem.ts` baris 99–105
- **Tujuan:** Semua pilihan sumber: toko utama dulu, lalu cabang (yang bisa lebih dulu, lalu tercepat). _(dari komentar kode)_
- **Mengembalikan:** `SourceOption[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |
| `order` | `OnlineOrder` | — |
| `honorNote` | `boolean` | — |

- **Memanggil:** `Number`, `branchOption`, `filter`, `mainOption`, `map`, `sort`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:bestSource`, `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `bestSource()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchOnlineSystem.ts` baris 108–112
- **Tujuan:** Sumber tercepat yang stoknya cukup (null jika tidak ada). _(dari komentar kode)_
- **Mengembalikan:** `OnlineSource | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |
| `order` | `OnlineOrder` | — |
| `honorNote` | `boolean` | — |

- **Memanggil:** `filter`, `sort`, `sourceOptions`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `dispatchFromBranch()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchOnlineSystem.ts` baris 118–151
- **Tujuan:** Siapkan pesanan dari cabang: ambil stok cabang (FEFO, hanya di atas cadangan), bayar biaya antar, langsung diantar karyawan/kurir cabang. Dipanggil dari acceptOrder setelah pemeriksaan dasar. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |
| `order` | `OnlineOrder` | — |
| `slot` | `number` | — |

- **Memanggil:** `branchOption`, `consumeStock`, `delete`, `every`, `find`, `get`, `hasMotor`, `orderNeeds`, `prepMinutes`, `tr`, `travelMinutes`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:acceptOrder`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/BranchStaffSystem.ts`

### `staffPerformance()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchStaffSystem.ts` baris 9–13
- **Tujuan:** Kinerja karyawan: 1 normal, naik karena pelatihan, turun setiap hari gaji telat. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** `branchUpgradeById`, `max`, `reduce`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:branchDemand`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `hireCost()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchStaffSystem.ts` baris 16–18
- **Tujuan:** Biaya merekrut: karyawan pertama gratis, merekrut lagi kena biaya. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/BranchStaffSystem.ts:hireStaff`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `hireStaff()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchStaffSystem.ts` baris 20–32
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Branch`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `slot` | `number` | — |
| `plan` | `WagePlanId` | — |

- **Memanggil:** `branchAt`, `formatRupiah`, `hireCost`, `pick`, `tr`, `wagePlanById`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.hireBranchStaff`, `tests/branchOnline.test.ts:setup`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `contractFree()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchStaffSystem.ts` baris 35–37
- **Tujuan:** Apakah pilihan gaji sudah boleh diganti / karyawan boleh diberhentikan. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/BranchStaffSystem.ts:changeWagePlan`, `src/systems/BranchStaffSystem.ts:dismissStaff`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `changeWagePlan()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchStaffSystem.ts` baris 39–48
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Branch`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `slot` | `number` | — |
| `plan` | `WagePlanId` | — |

- **Memanggil:** `branchAt`, `contractFree`, `toLowerCase`, `tr`, `wagePlanById`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.changeBranchWage`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `dismissStaff()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchStaffSystem.ts` baris 50–56
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Branch`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `slot` | `number` | — |

- **Memanggil:** `branchAt`, `contractFree`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.dismissBranchStaff`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `wageDue()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchStaffSystem.ts` baris 59–63
- **Tujuan:** Gaji hari ini wajib dibayar? Harian hanya saat cabang buka; mingguan/bulanan selama masih terikat. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** `dailyWage`
- **Dipanggil oleh:** `src/systems/BranchStaffSystem.ts:payWage`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `payWage()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchStaffSystem.ts` baris 69–83
- **Tujuan:** Bayar gaji saat tutup hari. Kas kurang → gaji telat (kinerja turun); telat 3 kali berturut-turut → karyawan keluar. _(dari komentar kode)_
- **Mengembalikan:** `{ wage: number; late: boolean; quit: boolean }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `branch` | `Branch` | — |

- **Memanggil:** `wageDue`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:closeBranches`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `branchAt()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchStaffSystem.ts` baris 85–89
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Branch`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `slot` | `number` | — |

- **Memanggil:** `find`, `tr`
- **Dipanggil oleh:** `src/systems/BranchStaffSystem.ts:changeWagePlan`, `src/systems/BranchStaffSystem.ts:dismissStaff`, `src/systems/BranchStaffSystem.ts:hireStaff`, `src/systems/BranchSupplySystem.ts:shipToBranch`, `src/systems/BranchSystem.ts:buyBranchUpgrade`, `src/systems/BranchSystem.ts:moveBranch`, `src/systems/BranchSystem.ts:setBranchOpen`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/systems/BranchStatusSystem.ts`

### `branchStockTotal()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchStatusSystem.ts` baris 6–8
- **Tujuan:** Jumlah produk siap jual di cabang. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** `reduce`, `totalQty`, `values`
- **Dipanggil oleh:** `src/systems/BranchStatusSystem.ts:branchStatus`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `branchStatus()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchStatusSystem.ts` baris 11–19
- **Tujuan:** Status cabang dari buka/tutup, karyawan, dan produk. _(dari komentar kode)_
- **Mengembalikan:** `BranchStatus`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** `branchStockTotal`
- **Dipanggil oleh:** `src/systems/BranchStatusSystem.ts:branchNeedsAttention`, `src/systems/BranchSystem.ts:closeBranches`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `branchNeedsAttention()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchStatusSystem.ts` baris 38–41
- **Tujuan:** Cabang buka yang perlu perhatian (tanpa karyawan atau tanpa produk). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** `branchStatus`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `anyBranchNeedsAttention()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchStatusSystem.ts` baris 43–45
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `some`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/BranchSupplySystem.ts`

### `takeBatches()`

- **Jenis:** function
- **Lokasi:** `src/systems/BranchSupplySystem.ts` baris 11–26
- **Tujuan:** Ambil batch (FEFO) dari stok — tanggal kedaluwarsa & modal ikut terbawa. _(dari komentar kode)_
- **Mengembalikan:** `StockBatch[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `StockGroup` | — |
| `id` | `string` | — |
| `qty` | `number` | — |

- **Memanggil:** `filter`, `min`, `push`
- **Dipanggil oleh:** `src/systems/BranchSupplySystem.ts:shipToBranch`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `shipFee()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSupplySystem.ts` baris 29–33
- **Tujuan:** Ongkos kirim stok ke cabang: gratis jika pakai kurir sendiri (0.13.0) atau cabang punya motor pengantar. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** `branchUpgradeById`, `some`
- **Dipanggil oleh:** `src/systems/BranchSupplySystem.ts:shipToBranch`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `shelfBonus()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSupplySystem.ts` baris 35–37
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** `branchUpgradeById`, `reduce`
- **Dipanggil oleh:** `src/systems/BranchSupplySystem.ts:shipToBranch`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `shipToBranch()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSupplySystem.ts` baris 40–65
- **Tujuan:** Kirim produk siap jual dari toko utama ke cabang (saat persiapan, cabang harus buka). _(dari komentar kode)_
- **Mengembalikan:** `{ qty: number; fee: number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |
| `slot` | `number` | — |
| `items` | `Record<string, number>` | — |

- **Memanggil:** `addStock`, `branchAt`, `entries`, `filter`, `formatRupiah`, `isInteger`, `recipe`, `shelfBonus`, `shipFee`, `takeBatches`, `totalQty`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.shipToBranch`, `tests/branchOnline.test.ts:setup`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/BranchSystem.ts`

### `occupiedLocations()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSystem.ts` baris 19–23
- **Tujuan:** Lokasi yang ditempati angkringan yang sedang buka (toko utama + cabang buka), kecuali cabang `exceptSlot`. _(dari komentar kode)_
- **Mengembalikan:** `Map<string, string>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `exceptSlot` | `number | null` | `null` |

- **Memanggil:** `set`, `tr`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:freeLocations`, `src/systems/BranchSystem.ts:moveBranch`, `src/systems/BranchSystem.ts:openBranch`, `src/systems/BranchSystem.ts:setBranchOpen`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `freeLocations()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSystem.ts` baris 25–28
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `exceptSlot` | `number | null` | `null` |

- **Memanggil:** `filter`, `has`, `map`, `occupiedLocations`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:canOpenBranch`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `canOpenBranch()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSystem.ts` baris 38–49
- **Tujuan:** Syarat membuka cabang berikutnya: level usaha, kas, popularitas, slot & lokasi kosong. _(dari komentar kode)_
- **Mengembalikan:** `OpenCheck`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `effectsOf`, `floor`, `formatRupiah`, `freeLocations`, `push`, `tr`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:openBranch`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `openBranch()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSystem.ts` baris 51–79
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Branch`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `mapId` | `string` | — |

- **Memanggil:** `canOpenBranch`, `get`, `locationById`, `occupiedLocations`, `push`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.openBranch`, `tests/branchOnline.test.ts:setup`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `setBranchOpen()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSystem.ts` baris 82–92
- **Tujuan:** Tutup cabang sementara (tanpa biaya operasional) atau buka lagi jika lokasinya masih kosong. _(dari komentar kode)_
- **Mengembalikan:** `Branch`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `slot` | `number` | — |
| `open` | `boolean` | — |

- **Memanggil:** `branchAt`, `get`, `locationById`, `occupiedLocations`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.setBranchOpen`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `moveBranch()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSystem.ts` baris 94–109
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Branch`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `slot` | `number` | — |
| `mapId` | `string` | — |

- **Memanggil:** `branchAt`, `formatRupiah`, `get`, `locationById`, `occupiedLocations`, `round`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.moveBranch`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `buyBranchUpgrade()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSystem.ts` baris 111–121
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Branch`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `slot` | `number` | — |
| `upgradeId` | `string` | — |

- **Memanggil:** `branchAt`, `branchUpgradeById`, `formatRupiah`, `includes`, `push`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.buyBranchUpgrade`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `branchEvent()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSystem.ts` baris 124–126
- **Tujuan:** Event harian di lokasi cabang (deterministik per lokasi & hari, sama dengan toko utama di lokasi itu). _(dari komentar kode)_
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** `rollEvent`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:branchDemand`, `src/systems/BranchSystem.ts:closeBranches`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `branchOperational()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSystem.ts` baris 129–131
- **Tujuan:** Biaya operasional harian cabang yang tidak ditutup: sewa lokasi + biaya dasar (gaji terpisah). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** `locationById`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:closeBranches`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `upgradeSum()`

- **Jenis:** function
- **Lokasi:** `src/systems/BranchSystem.ts` baris 133–135
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `branch` | `Readonly<Branch>` | — |
| `key` | `'demand' | 'popularityPerDay'` | — |

- **Memanggil:** `branchUpgradeById`, `reduce`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:branchDemand`, `src/systems/BranchSystem.ts:closeBranches`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `branchDemand()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSystem.ts` baris 138–145
- **Tujuan:** Perkiraan porsi yang laku hari ini di cabang buka penuh (sebelum dibatasi stok). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |
| `branch` | `Readonly<Branch>` | — |

- **Memanggil:** `branchEvent`, `eventById`, `locationById`, `staffPerformance`, `upgradeSum`, `weekdayFactor`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:closeBranches`, `src/ui/BranchPanel.ts:openBranchPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `count()`

- **Jenis:** function
- **Lokasi:** `src/systems/BranchSystem.ts` baris 147–154
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Record<string, number>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Record<string, { qty: number }[]>` | — |

- **Memanggil:** `entries`, `totalQty`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:closeBranches`, `src/systems/BranchSystem.ts:resetBranchesDay`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `resetBranchesDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSystem.ts` baris 157–162
- **Tujuan:** Catat stok awal hari (dipanggil saat hari baru dimulai). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `count`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `closeBranches()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSystem.ts` baris 169–253
- **Tujuan:** Jalankan penjualan latar belakang semua cabang saat toko utama tutup: jual stok sesuai permintaan, potong selisih kas, buang produk basi, bayar operasional & gaji, ubah popularitas cabang. Uang bersih masuk kas. Mengembalikan laporan per cabang. _(dari komentar kode)_
- **Mengembalikan:** `BranchDayReport[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |

- **Memanggil:** `branchDemand`, `branchEvent`, `branchOperational`, `branchStatus`, `branchUpgradeById`, `consumeStock`, `count`, `entries`, `filter`, `keys`, `map`, `max`, `min`, `next`, `payWage`, `priceAppealFactor`, `push`, `recipe`, `reduce`, `removeExpired`, `round`, `salePriceOf`, `sqrt`, `totalQty`, `upgradeSum`, `weightedPick`
- **Dipanggil oleh:** `src/systems/DayCloseSystem.ts:closeDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `syncBranchNames()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/BranchSystem.ts` baris 259–267
- **Tujuan:** Nama cabang ikut tersimpan di save & laporan. Pemain tidak bisa mengganti nama cabang, jadi saat save dimuat namanya disamakan dengan bahasa aktif ("Cabang 1" ⇄ "Branch 1"). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `GameState` | — |

- **Memanggil:** `find`, `forEach`
- **Dipanggil oleh:** `src/core/GameContext.ts:GameContext.continueGame`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/ChallengeEventSystem.ts`

### `fameTier()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 31–35
- **Tujuan:** ---------- dasar ---------- _(dari komentar kode)_
- **Mengembalikan:** `FameTier`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `popularity` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:tierOf`, `src/ui/GuidePanel.ts:tabTantangan`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `tierOf()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 37–37
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `FameTier`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `fameTier`
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:catArrives`, `src/systems/ChallengeEventSystem.ts:planChallengeDay`, `src/world/SalesController.ts:SalesController.openChallengePanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `hasPetCat()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 39–41
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `effectsOf`
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:catArrives`, `src/ui/GuidePanel.ts:tabTantangan`, `src/world/SalesController.ts:SalesController.constructor`, `src/world/SalesController.ts:SalesController.npcContext`, `src/world/SalesController.ts:SalesController.spawnCat`, `src/world/SalesController.ts:SalesController.update`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `yesterdayRevenue()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 44–47
- **Tujuan:** Hasil dagang kemarin di toko utama (dasar uang keamanan). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `at`, `filter`
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:ormasAmount`, `src/systems/ChallengeEventSystem.ts:planChallengeDay`, `src/world/SalesController.ts:SalesController.openChallengePanel`, `src/world/SalesController.ts:SalesController.ormasCollects`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `roundTo500()`

- **Jenis:** function
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 49–51
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `n` | `number` | — |

- **Memanggil:** `max`, `round`
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:ormasAmount`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `ormasAmount()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 53–55
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `rate` | `number` | — |

- **Memanggil:** `max`, `roundTo500`, `yesterdayRevenue`
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:ormasCollect`, `src/systems/ChallengeEventSystem.ts:ormasDuel`, `src/systems/ChallengeEventSystem.ts:planChallengeDay`, `src/systems/GameActions.ts:GameActions.debugChallengeAt`, `src/world/SalesController.ts:SalesController.ormasCollects`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `log()`

- **Jenis:** function
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 57–61
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ChallengeLogEntry`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `entry` | `Omit<ChallengeLogEntry, 'minute' | 'portions' | 'cost'> & Partial<ChallengeLogEntry>` | — |

- **Memanggil:** `push`
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:allyHandles`, `src/systems/ChallengeEventSystem.ts:catArrives`, `src/systems/ChallengeEventSystem.ts:odgjCalmFailed`, `src/systems/ChallengeEventSystem.ts:odgjCalmed`, `src/systems/ChallengeEventSystem.ts:odgjLeaves`, `src/systems/ChallengeEventSystem.ts:odgjNeighbors`, `src/systems/ChallengeEventSystem.ts:ormasCollect`, `src/systems/ChallengeEventSystem.ts:ormasDuel`, `src/systems/ChallengeEventSystem.ts:ormasPay`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `today()`

- **Jenis:** function
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 63–67
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ChallengeDay`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `tr`
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:catArrives`, `src/systems/ChallengeEventSystem.ts:finish`, `src/systems/ChallengeEventSystem.ts:markArrived`, `src/systems/ChallengeEventSystem.ts:odgjCalmFailed`, `src/systems/ChallengeEventSystem.ts:ormasPay`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `planChallengeDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 75–101
- **Tujuan:** Susun tantangan hari ini saat mulai berjualan. Tanpa tantangan di hari-hari awal dan selama tutorial. Hasilnya ditentukan oleh hari (seed), jadi memuat ulang permainan tidak mengubah rencana. _(dari komentar kode)_
- **Mengembalikan:** `ChallengeDay`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `abs`, `chance`, `min`, `ormasAmount`, `push`, `range`, `round`, `sort`, `tierOf`, `yesterdayRevenue`
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:startChallengeDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `startChallengeDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 104–109
- **Tujuan:** Dipanggil saat mulai berjualan. _(dari komentar kode)_
- **Mengembalikan:** `ChallengeDay`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `planChallengeDay`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.challengeStart`, `src/systems/GameActions.ts:GameActions.debugChallengeAt`, `src/systems/GameActions.ts:GameActions.startSelling`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `catArrives()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 119–145
- **Tujuan:** Kucing liar sampai di gerobak: ambil 1–2 porsi (FEFO), kecuali ada kucing peliharaan. _(dari komentar kode)_
- **Mengembalikan:** `CatResult`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |
| `rng` | `SeededRandom` | — |

- **Memanggil:** `Number`, `consumeStock`, `filter`, `hasPetCat`, `int`, `keys`, `log`, `min`, `recipe`, `reduce`, `sort`, `tierOf`, `today`, `totalQty`, `values`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.challengeCat`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `odgjPresent()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 149–152
- **Tujuan:** ---------- ODGJ ---------- _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:arrivalFactor`, `src/world/SalesController.ts:SalesController.checkRescue`, `src/world/SalesController.ts:SalesController.debugChallenge`, `src/world/SalesController.ts:SalesController.openChallengePanel`, `src/world/SalesController.ts:SalesController.restoreGuests`, `src/world/SalesController.ts:SalesController.tickChallenges`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `ormasPresent()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 154–157
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/DayCloseSystem.ts:closeDay`, `src/world/SalesController.ts:SalesController.checkRescue`, `src/world/SalesController.ts:SalesController.debugChallenge`, `src/world/SalesController.ts:SalesController.openChallengePanel`, `src/world/SalesController.ts:SalesController.restoreGuests`, `src/world/SalesController.ts:SalesController.tickChallenges`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `arrivalFactor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 160–162
- **Tujuan:** Pengali peluang kedatangan pelanggan (ODGJ di dekat gerobak = lebih sepi). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `odgjPresent`
- **Dipanggil oleh:** `src/systems/SalesSimulation.ts:SalesSimulation.step`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `markArrived()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 164–171
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `kind` | `'odgj' | 'ormas'` | — |

- **Memanggil:** `today`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.challengeArrive`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `finish()`

- **Jenis:** function
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 173–178
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `kind` | `'odgj' | 'ormas'` | — |

- **Memanggil:** `today`, `tr`
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:allyHandles`, `src/systems/ChallengeEventSystem.ts:odgjCalmed`, `src/systems/ChallengeEventSystem.ts:odgjNeighbors`, `src/systems/ChallengeEventSystem.ts:ormasCollect`, `src/systems/ChallengeEventSystem.ts:ormasDuel`, `src/systems/ChallengeEventSystem.ts:ormasPay`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `giftFor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 181–190
- **Tujuan:** Porsi yang bisa diberikan untuk menenangkan: 'minum' = minuman hangat/apa saja, 'makan' = makanan. _(dari komentar kode)_
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |
| `kind` | `'minum' | 'makan'` | — |

- **Memanggil:** `filter`, `find`, `keys`, `recipe`, `totalQty`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `odgjCalmed()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 193–203
- **Tujuan:** ODGJ pergi dengan tenang setelah ditawari yang hangat. `gifts` = porsi yang diberikan. _(dari komentar kode)_
- **Mengembalikan:** `ChallengeLogEntry`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `gifts` | `readonly string[]` | — |

- **Memanggil:** `consumeStock`, `finish`, `log`, `totalQty`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.odgjCalm`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `odgjNeighbors()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 206–215
- **Tujuan:** Warga mengantar ODGJ pergi (berhasil) atau terjadi keributan (gagal). _(dari komentar kode)_
- **Mengembalikan:** `ChallengeLogEntry`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `success` | `boolean` | — |

- **Memanggil:** `clampPopularity`, `finish`, `log`, `round`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.odgjNeighbors`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `odgjCalmFailed()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 218–227
- **Tujuan:** Cara halus gagal: ODGJ tetap di tempat (porsi yang sudah diberikan tetap berkurang). _(dari komentar kode)_
- **Mengembalikan:** `ChallengeLogEntry`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `gifts` | `readonly string[]` | — |

- **Memanggil:** `consumeStock`, `log`, `today`, `totalQty`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.odgjCalm`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `odgjLeaves()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 230–235
- **Tujuan:** Jam 22.00: ODGJ pergi sendiri. _(dari komentar kode)_
- **Mengembalikan:** `ChallengeLogEntry | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `log`
- **Dipanggil oleh:** `src/systems/DayCloseSystem.ts:closeDay`, `src/systems/GameActions.ts:GameActions.odgjLeaves`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `pay()`

- **Jenis:** function
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 239–243
- **Tujuan:** ---------- ormas ---------- _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `amount` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:ormasCollect`, `src/systems/ChallengeEventSystem.ts:ormasDuel`, `src/systems/ChallengeEventSystem.ts:ormasPay`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `ormasPay()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 246–253
- **Tujuan:** Bayar uang keamanan (juga dipakai tombol Lewati & saat ormas dibiarkan menunggu terlalu lama). _(dari komentar kode)_
- **Mengembalikan:** `ChallengeLogEntry`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `finish`, `log`, `pay`, `today`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.ormasPay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ormasDuel()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 256–266
- **Tujuan:** Hasil adu gertak. Kalah = bayar 20% dari hasil dagang kemarin. _(dari komentar kode)_
- **Mengembalikan:** `ChallengeLogEntry`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `won` | `boolean` | — |

- **Memanggil:** `finish`, `log`, `ormasAmount`, `pay`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.ormasDuel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ormasLateRate()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 272–275
- **Tujuan:** Ormas dibiarkan menunggu terlalu lama (atau sampai tutup): mereka mengambil sendiri 15–20% dari hasil dagang kemarin. Persen ditentukan hari (seed) supaya sama walau dimuat ulang. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `range`, `round`
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:ormasCollect`, `src/world/SalesController.ts:SalesController.ormasCollects`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ormasCollect()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 277–283
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ChallengeLogEntry`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `finish`, `log`, `ormasAmount`, `ormasLateRate`, `pay`
- **Dipanggil oleh:** `src/systems/DayCloseSystem.ts:closeDay`, `src/systems/GameActions.ts:GameActions.ormasCollect`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `allyState()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 287–289
- **Tujuan:** ---------- kenalan nakes & polisi ---------- _(dari komentar kode)_
- **Mengembalikan:** `AllyState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `id` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:allyHeart`, `src/systems/ChallengeEventSystem.ts:allyTalkLines`, `src/systems/ChallengeEventSystem.ts:canTalkAlly`, `src/systems/ChallengeEventSystem.ts:planAllyVisits`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `ensureAlly()`

- **Jenis:** function
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 291–293
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AllyState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `id` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:allyArrived`, `src/systems/ChallengeEventSystem.ts:allyTalk`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `allyHeart()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 295–297
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `kind` | `AllyKind` | — |

- **Memanggil:** `allyOfKind`, `allyState`
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:allyReady`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `allyReady()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 299–301
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `kind` | `AllyKind` | — |

- **Memanggil:** `allyHeart`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.checkRescue`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `planAllyVisits()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 304–316
- **Tujuan:** Kenalan yang mampir hari ini. Hati belum penuh: hanya di lokasi asalnya. Hati penuh: di mana saja. _(dari komentar kode)_
- **Mengembalikan:** `NamedVisit[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `allyState`, `next`, `push`, `range`, `round`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.createSim`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `allyArrived()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 318–321
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `id` | `string` | — |

- **Memanggil:** `allyById`, `ensureAlly`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.storyArrive`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `canTalkAlly()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 323–325
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `id` | `string` | — |

- **Memanggil:** `allyState`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talk`, `src/world/SalesController.ts:SalesController.talkMark`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `allyTalkLines()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 327–332
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `readonly string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `ally` | `AllyDef` | — |

- **Memanggil:** `allyState`, `max`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talk`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `allyTalk()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 338–348
- **Tujuan:** Mengobrol (sekali sehari) lalu menebak pesanan kesukaannya: benar = hati +2, salah/tanpa tebakan = +1. Maksimal 5. Mengembalikan hati baru jika naik. _(dari komentar kode)_
- **Mengembalikan:** `number | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `id` | `string` | — |
| `guessedRight` | _(disimpulkan)_ | `false` |

- **Memanggil:** `allyById`, `ensureAlly`, `min`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.allyTalk`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `allyHandles()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 351–357
- **Tujuan:** Kenalan yang hatinya penuh menangani ODGJ (ambulans) atau ormas (mobil polisi). _(dari komentar kode)_
- **Mengembalikan:** `ChallengeLogEntry`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `kind` | `'odgj' | 'ormas'` | — |

- **Memanggil:** `finish`, `log`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.allyHandles`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `challengeReport()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 361–365
- **Tujuan:** ---------- laporan ---------- _(dari komentar kode)_
- **Mengembalikan:** `{ log: ChallengeLogEntry[]; cost: number } | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `map`, `reduce`
- **Dipanggil oleh:** `src/systems/DayCloseSystem.ts:closeDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `describeLog()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/ChallengeEventSystem.ts` baris 370–405
- **Tujuan:** Satu baris ringkas untuk laporan & notifikasi. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `e` | `ChallengeLogEntry` | — |
| `recipeName` | `(id: string) => string` | — |

- **Memanggil:** `entries`, `join`, `map`, `recipeName`, `tr`
- **Dipanggil oleh:** `src/ui/DaySummary.ts:renderReport`, `src/world/SalesController.ts:SalesController.logText`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/CookingSystem.ts`

### `maxPortionsPerOrder()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/CookingSystem.ts` baris 24–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `effectsOf`
- **Dipanggil oleh:** `src/systems/CookingSystem.ts:prepareProducts`, `src/ui/KitchenPanel.ts:KitchenPanel.renderPlan`, `src/ui/UpgradePanel.ts:UpgradePanel.render`, `tests/helpers/bot.ts:runBot`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `prepareProducts()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/CookingSystem.ts` baris 34–71
- **Tujuan:** Masak produk dari bahan mentah (atomik): 1. validasi pesanan & resep terbuka, 2. cek total kebutuhan semua pesanan sekaligus — jika ada yang kurang, tolak tanpa mengubah stok, 3. kurangi bahan TEPAT SEKALI per pesanan (FEFO) dan tambahkan produk matang dengan modalnya. _(dari komentar kode)_
- **Mengembalikan:** `CookResult`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |
| `orders` | `readonly CookOrder[]` | — |

- **Memanggil:** `addStock`, `aggregateRequirements`, `consumeStock`, `effectsOf`, `entries`, `filter`, `findShortages`, `includes`, `ingredient`, `isInteger`, `join`, `map`, `maxPortionsPerOrder`, `push`, `recipe`, `reduce`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.prepare`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/CourierSystem.ts`

### `travelFactor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/CourierSystem.ts` baris 11–15
- **Tujuan:** Pengali waktu tempuh: hujan memperlambat, motor kurir (hanya kurir sendiri) mempercepat. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mode` | `DeliveryMode` | — |
| `weather` | `WeatherKind` | — |
| `courierSpeed` | `number` | — |

- **Memanggil:** `max`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:branchOption`, `src/systems/BranchOnlineSystem.ts:mainOption`, `src/systems/OnlineOrderSystem.ts:dispatchCourier`, `src/systems/OnlineOrderSystem.ts:tickOnline`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `travelMinutes()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/CourierSystem.ts` baris 18–20
- **Tujuan:** Menit perjalanan sekali jalan untuk jarak km. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `km` | `number` | — |
| `factor` | `number` | — |

- **Memanggil:** `max`, `round`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:branchOption`, `src/systems/BranchOnlineSystem.ts:dispatchFromBranch`, `src/systems/BranchOnlineSystem.ts:mainOption`, `src/systems/CourierSystem.ts:planTrip`, `src/systems/OnlineOrderSystem.ts:acceptOrder`, `src/systems/OnlineOrderSystem.ts:tickOnline`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `hotMinutes()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/CourierSystem.ts` baris 23–25
- **Tujuan:** Menit makanan masih hangat di jalan (kotak termos hanya untuk kurir sendiri). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `effectsOf`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:deliver`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `activeTrip()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/CourierSystem.ts` baris 28–30
- **Tujuan:** Kurir sedang di jalan (perjalanan belum kembali) pada menit ini. _(dari komentar kode)_
- **Mengembalikan:** `CourierTrip | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `minute` | `number` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `src/systems/CourierSystem.ts:shouldDispatch`, `src/ui/OnlineOrderPanel.ts:header`, `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel`, `src/world/RiderLayer.ts:RiderLayer.sync`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `readyForCourier()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/CourierSystem.ts` baris 33–37
- **Tujuan:** Pesanan yang siap berangkat bersama kurir (sudah matang, belum berangkat), urut dari yang paling lama. _(dari komentar kode)_
- **Mengembalikan:** `OnlineOrder[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `minute` | `number` | — |

- **Memanggil:** `filter`, `sort`
- **Dipanggil oleh:** `src/systems/CourierSystem.ts:shouldDispatch`, `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `shouldDispatch()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/CourierSystem.ts` baris 40–48
- **Tujuan:** Kurir sendiri berangkat otomatis jika kotak penuh, atau pesanan tertua sudah menunggu terlalu lama. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `minute` | `number` | — |
| `force` | _(disimpulkan)_ | `false` |

- **Memanggil:** `activeTrip`, `modeById`, `readyForCourier`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:finishOnlineDay`, `src/systems/OnlineOrderSystem.ts:tickOnline`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `planTrip()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/CourierSystem.ts` baris 51–63
- **Tujuan:** Rencana satu perjalanan kurir: antar berurutan dari yang terdekat, lalu kembali ke warung. _(dari komentar kode)_
- **Mengembalikan:** `{ deliveries: Map<number, number>; returnMinute: number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `orders` | `readonly OnlineOrder[]` | — |
| `depart` | `number` | — |
| `factor` | `number` | — |

- **Memanggil:** `abs`, `max`, `set`, `sort`, `travelMinutes`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:dispatchCourier`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/DayCloseSystem.ts`

### `expiringTonight()`

- **Jenis:** function
- **Lokasi:** `src/systems/DayCloseSystem.ts` baris 15–29
- **Tujuan:** Stok yang akan basi malam ini (kedaluwarsa sebelum hari berikutnya). _(dari komentar kode)_
- **Mengembalikan:** `{ list: [string, number][]; cost: number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Record<string, StockBatch[]>` | — |
| `day` | `number` | — |

- **Memanggil:** `entries`, `push`
- **Dipanggil oleh:** `src/systems/DayCloseSystem.ts:closeDay`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `closeDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/DayCloseSystem.ts` baris 37–165
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `DayReport`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |

- **Memanggil:** `challengeReport`, `clampPopularity`, `closeBranches`, `closeOnlineDay`, `entries`, `eventById`, `expiringTonight`, `filter`, `finishOnlineDay`, `locationOf`, `map`, `max`, `nextLoyalty`, `odgjLeaves`, `ormasCollect`, `ormasPresent`, `parse`, `popularityDelta`, `processBankAtClose`, `push`, `reduce`, `reviewDelta`, `round`, `slice`, `sort`, `splice`, `stringify`, `totalQty`, `values`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.finishSelling`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/DemandSystem.ts`

### `hourFactor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/DemandSystem.ts` baris 33–40
- **Tujuan:** Kurva keramaian per jam: puncak sekitar jam makan malam, sepi menjelang tutup (rata-rata ≈ 1). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `minutes` | `number` | — |

- **Memanggil:** `exp`
- **Dipanggil oleh:** `src/systems/DemandSystem.ts:arrivalChancePerMinute`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `popularityFactor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/DemandSystem.ts` baris 43–45
- **Tujuan:** Pengali kedatangan dari popularitas (10 → 1×, 50 → ±2,6×, 100 → ±4,6×). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `popularity` | `number` | — |

- **Memanggil:** `max`, `min`
- **Dipanggil oleh:** `src/systems/DemandSystem.ts:arrivalChancePerMinute`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `arrivalChancePerMinute()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/DemandSystem.ts` baris 76–84
- **Tujuan:** Peluang kedatangan rombongan baru dalam satu menit permainan. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `minutes` | `number` | — |
| `popularity` | `number` | — |
| `mods` | `DemandModifiers` | `NO_MODIFIERS` |

- **Memanggil:** `hourBoost`, `hourFactor`, `min`, `popularityFactor`
- **Dipanggil oleh:** `src/systems/SalesSimulation.ts:SalesSimulation.step`, `src/ui/PromoPanel.ts:expectedCustomers`, `tests/helpers/bot.ts:runBot`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `typeWeight()`

- **Jenis:** function
- **Lokasi:** `src/systems/DemandSystem.ts` baris 86–95
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `type` | `CustomerTypeDef` | — |
| `minutes` | `number` | — |
| `popularity` | `number` | — |
| `mods` | `DemandModifiers` | — |

- **Memanggil:** `exp`
- **Dipanggil oleh:** `src/systems/DemandSystem.ts:pickCustomerType`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `pickCustomerType()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/DemandSystem.ts` baris 97–105
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `CustomerTypeDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rng` | `SeededRandom` | — |
| `types` | `readonly CustomerTypeDef[]` | — |
| `minutes` | `number` | — |
| `popularity` | `number` | — |
| `mods` | `DemandModifiers` | `NO_MODIFIERS` |

- **Memanggil:** `map`, `typeWeight`, `weightedPick`
- **Dipanggil oleh:** `src/systems/DemandSystem.ts:planCustomer`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `recipeAppeal()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/DemandSystem.ts` baris 115–137
- **Tujuan:** Bobot keinginan satu resep bagi satu tipe pelanggan pada jam tertentu. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `recipe` | `RecipeDef` | — |
| `type` | `CustomerTypeDef` | — |
| `minutes` | `number` | — |
| `budgetPerPerson` | `number` | — |
| `ctx` | `AppealContext` | `{ price: recipe.salePrice, weather: 'cerah', drinkAppeal: 0 ` |

- **Memanggil:** `includes`, `priceAppealFactor`
- **Dipanggil oleh:** `src/systems/DemandSystem.ts:planCustomer`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `planCustomer()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/DemandSystem.ts` baris 140–205
- **Tujuan:** Susun rencana satu rombongan pelanggan (siapa & mau apa) dari menu yang tersedia. _(dari komentar kode)_
- **Mengembalikan:** `CustomerPlan`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rng` | `SeededRandom` | — |
| `types` | `readonly CustomerTypeDef[]` | — |
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |
| `minutes` | `number` | — |
| `mods` | `DemandModifiers` | `NO_MODIFIERS` |

- **Memanggil:** `chance`, `effectsOf`, `filter`, `int`, `map`, `max`, `min`, `pick`, `pickCustomerType`, `priceAppealFactor`, `push`, `range`, `recipe`, `recipeAppeal`, `round`, `salePriceOf`, `weightedPick`
- **Dipanggil oleh:** `src/systems/DemandSystem.ts:planNamedCustomer`, `src/systems/SalesSimulation.ts:SalesSimulation.spawn`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `planNamedCustomer()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/DemandSystem.ts` baris 211–235
- **Tujuan:** Rencana pelanggan bernama (cerita): satu orang, memakai selera tipe dasarnya, sedikit lebih sabar, dan selalu mencari salah satu menu favorit yang sudah terbuka. _(dari komentar kode)_
- **Mengembalikan:** `CustomerPlan`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rng` | `SeededRandom` | — |
| `named` | `{ readonly id: string; readonly name: string; readonly favorites: readonly string[] }` | — |
| `baseType` | `CustomerTypeDef` | — |
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |
| `minutes` | `number` | — |
| `mods` | `DemandModifiers` | `NO_MODIFIERS` |

- **Memanggil:** `ceil`, `find`, `includes`, `planCustomer`, `recipe`
- **Dipanggil oleh:** `src/systems/SalesSimulation.ts:SalesSimulation.namedPlan`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/EconomySystem.ts`

### `ingredientPrice()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/EconomySystem.ts` baris 16–25
- **Tujuan:** Ekonomi belanja: harga bahan yang bergerak bertahap per hari dan transaksi pembelian. Harga deterministik (hari + id bahan) agar bisa diuji dan tidak berubah saat game dimuat ulang. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `def` | `IngredientDef` | — |
| `day` | `number` | — |
| `eventMult` | _(disimpulkan)_ | `1` |

- **Memanggil:** `hashNoise`, `hashString`, `max`, `round`
- **Dipanggil oleh:** `src/systems/EconomySystem.ts:priceTrend`, `src/systems/EconomySystem.ts:quotePurchase`, `src/systems/EconomySystem.ts:unitCostOn`, `src/ui/ShopPanel.ts:ShopPanel.refresh`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `priceTrend()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/EconomySystem.ts` baris 29–34
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `PriceTrend`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `def` | `IngredientDef` | — |
| `day` | `number` | — |

- **Memanggil:** `ingredientPrice`
- **Dipanggil oleh:** `src/ui/ShopPanel.ts:ShopPanel.refresh`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `unitCostOn()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/EconomySystem.ts` baris 37–39
- **Tujuan:** Modal per satuan stok (Rupiah) jika dibeli pada hari tertentu. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `def` | `IngredientDef` | — |
| `day` | `number` | — |

- **Memanggil:** `ingredientPrice`
- **Dipanggil oleh:** `src/systems/RecipeSystem.ts:estimatedPortionCost`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `storageCapacity()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/EconomySystem.ts` baris 63–65
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `effectsOf`
- **Dipanggil oleh:** `src/systems/EconomySystem.ts:applyPurchase`, `src/ui/ShopPanel.ts:ShopPanel.open`, `src/ui/StockBoard.ts:StockBoard.render`, `src/ui/StoragePanel.ts:StoragePanel.render`, `src/ui/UpgradePanel.ts:UpgradePanel.render`, `tests/helpers/bot.ts:runBot`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `storedUnits()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/EconomySystem.ts` baris 67–69
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `reduce`, `totalQty`, `values`
- **Dipanggil oleh:** `src/systems/EconomySystem.ts:applyPurchase`, `src/ui/ShopPanel.ts:ShopPanel.open`, `src/ui/StockBoard.ts:StockBoard.render`, `src/ui/StoragePanel.ts:StoragePanel.render`, `src/ui/UpgradePanel.ts:UpgradePanel.render`, `tests/helpers/bot.ts:runBot`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `quotePurchase()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/EconomySystem.ts` baris 72–83
- **Tujuan:** Hitung total belanja (baris dengan 0 kemasan diabaikan). _(dari komentar kode)_
- **Mengembalikan:** `PurchaseQuote`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `catalog` | `Catalog` | — |
| `cart` | `readonly CartLine[]` | — |
| `day` | `number` | — |
| `factor` | `(ingredientId: string) => number` | `() => 1` |

- **Memanggil:** `factor`, `ingredient`, `ingredientPrice`, `isInteger`, `push`, `reduce`, `tr`
- **Dipanggil oleh:** `src/systems/EconomySystem.ts:applyPurchase`, `src/ui/ShopPanel.ts:ShopPanel.refresh`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `applyPurchase()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/EconomySystem.ts` baris 89–114
- **Tujuan:** Terapkan pembelian pada draft state: kurangi uang, tambah stok bahan, catat di buku harian. Melempar GameRuleError (tanpa mengubah state) jika keranjang kosong atau uang tidak cukup. _(dari komentar kode)_
- **Mengembalikan:** `PurchaseQuote`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |
| `cart` | `readonly CartLine[]` | — |

- **Memanggil:** `addStock`, `buyPriceFactor`, `effectsOf`, `quotePurchase`, `reduce`, `storageCapacity`, `storedUnits`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.buyIngredients`, `tests/cooking.test.ts:stocked`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/EventSystem.ts`

### `eligibleEvents()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/EventSystem.ts` baris 10–13
- **Tujuan:** Event yang mungkin muncul di lokasi & tanggal ini. _(dari komentar kode)_
- **Mengembalikan:** `EventDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `day` | `number` | — |
| `mapId` | `string` | — |

- **Memanggil:** `filter`, `getCalendarDate`, `includes`
- **Dipanggil oleh:** `src/systems/EventSystem.ts:rollEvent`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `rollEvent()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/EventSystem.ts` baris 19–41
- **Tujuan:** Event acak hari ini — deterministik dari hari & lokasi (memuat ulang game tidak mengubahnya). Hari 1 tanpa event. Pesanan borongan memilih menu makanan yang sudah terbuka. _(dari komentar kode)_
- **Mengembalikan:** `DailyEvent | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `day` | `number` | — |
| `mapId` | `string` | — |
| `unlockedRecipes` | `readonly string[]` | — |
| `catalog` | `Catalog` | — |

- **Memanggil:** `chance`, `eligibleEvents`, `filter`, `int`, `map`, `pick`, `recipe`, `round`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:branchEvent`, `src/systems/GameActions.ts:GameActions.startNextDay`, `src/systems/LocationSystem.ts:moveLocation`, `src/systems/LocationSystem.ts:previewDemand`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `eventPriceMultipliers()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/EventSystem.ts` baris 44–46
- **Tujuan:** Pengali harga bahan karena event hari ini. _(dari komentar kode)_
- **Mengembalikan:** `Readonly<Record<string, number>>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `eventById`
- **Dipanggil oleh:** `src/systems/EventSystem.ts:buyPriceFactor`, `src/ui/ShopPanel.ts:ShopPanel.refresh`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `buyPriceFactor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/EventSystem.ts` baris 49–51
- **Tujuan:** Pengali harga satu bahan: lokasi (mis. dekat pasar lebih murah) × event hari ini. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `ingredientId` | `string` | — |

- **Memanggil:** `eventPriceMultipliers`, `locationById`
- **Dipanggil oleh:** `src/systems/EconomySystem.ts:applyPurchase`, `src/ui/ShopPanel.ts:ShopPanel.refresh`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `deliverBulkOrder()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/EventSystem.ts` baris 64–85
- **Tujuan:** Kirim pesanan borongan saat warung dibuka: jika stok cukup, porsi diambil & dibayar (harga khusus). Jika kurang, pesanan batal dan popularitas turun sedikit. _(dari komentar kode)_
- **Mengembalikan:** `BulkResult | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `consumeStock`, `max`, `totalQty`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.startSelling`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `reviewDelta()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/EventSystem.ts` baris 88–92
- **Tujuan:** Efek ulasan food vlogger saat tutup (perubahan popularitas). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `avgSatisfaction` | `number` | — |

- **Memanggil:** `eventById`
- **Dipanggil oleh:** `src/systems/DayCloseSystem.ts:closeDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/GameActions.ts`

- **Class `GameActions`** (baris 83–528) — Pintu masuk aksi pemain yang mengubah data permainan. UI memanggil method di sini; semua perubahan melewati GameStore (tervalidasi & memicu event).

### `GameActions.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/systems/GameActions.ts` baris 84–89
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `store` | `GameStore` | — |
| `catalog` | `Catalog` | — |
| `onUnlock` | `(recipes: RecipeDef[]) => void` | `() => undefined` |
| `onStory` | `(notice: StoryNotice) => void` | `() => undefined` |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.run()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/GameActions.ts` baris 91–110
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<T>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `reason` | `string` | — |
| `apply` | `(draft: GameState) => T` | — |
| `message` | `(v: T) => string` | — |

- **Memanggil:** `apply`, `message`, `onStory`, `onUnlock`, `refreshStory`, `refreshUnlocks`, `tr`, `update`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.buyIngredients()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 112–118
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<PurchaseQuote>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cart` | `readonly CartLine[]` | — |

- **Memanggil:** `applyPurchase`, `formatRupiah`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/ShopPanel.ts:ShopPanel.buy (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.prepare()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 120–122
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<CookResult>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `orders` | `readonly CookOrder[]` | — |

- **Memanggil:** `prepareProducts`, `run`, `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.startSelling()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 125–146
- **Tujuan:** Mulai fase berjualan: jam diset ke jam buka. _(dari komentar kode)_
- **Mengembalikan:** `ActionResult<{ products: number; bulk: BulkResult | null }>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `deliverBulkOrder`, `formatRupiah`, `get`, `recipe`, `reduce`, `run`, `startChallengeDay`, `totalQty`, `tr`, `values`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.requestStart (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.moveLocation()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 148–154
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<LocationDef>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `locationId` | `string` | — |

- **Memanggil:** `eventById`, `formatRupiah`, `get`, `moveLocation`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/LocationPanel.ts:LocationPanel.confirm (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.depositMoney()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 156–158
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<number>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `amount` | `number` | — |
| `term` | `number` | — |

- **Memanggil:** `formatRupiah`, `openDeposit`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/BankPanel.ts:BankPanel.depositSection (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.withdrawDeposit()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 160–162
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<number>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `number` | — |

- **Memanggil:** `formatRupiah`, `run`, `tr`, `withdrawDeposit`
- **Dipanggil oleh:** `src/ui/BankPanel.ts:BankPanel.confirmWithdraw (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.borrow()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 164–166
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `amount` | `number` | — |
| `term` | `number` | — |

- **Memanggil:** `formatRupiah`, `run`, `takeLoan`, `tr`
- **Dipanggil oleh:** `src/ui/BankPanel.ts:BankPanel.confirmLoan (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.repayLoan()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 168–170
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<number>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `amount` | `number` | — |

- **Memanggil:** `formatRupiah`, `get`, `repayLoan`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/BankPanel.ts:BankPanel.loanSection (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.serveCustomer()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 173–186
- **Tujuan:** Layani satu rombongan: tentukan hasil pesanan dari stok terkini lalu catat penjualannya. _(dari komentar kode)_
- **Mengembalikan:** `OrderOutcome`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `plan` | `CustomerPlan` | — |
| `waitedMinutes` | `number` | — |
| `rng` | `SeededRandom` | — |

- **Memanggil:** `applyNamedService`, `applySale`, `map`, `onStory`, `resolveOrder`, `update`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.createSim (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.customerWalkedAway()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 188–193
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `plan` | `CustomerPlan` | — |

- **Memanggil:** `applyNamedWalkAway`, `applyWalkAway`, `update`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.createSim (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.setClock()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 196–201
- **Tujuan:** Jam permainan bergerak (dipanggil tiap menit permainan selama berjualan). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `minutes` | `number` | — |

- **Memanggil:** `get`, `update`
- **Dipanggil oleh:** `src/systems/SalesSimulation.ts:SalesSimulation.step (≈)`, `src/world/SalesController.ts:SalesController.createSim (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `GameActions.finishSelling()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 204–216
- **Tujuan:** Selesai berjualan: tagih operasional, hitung popularitas, buat laporan, masuk fase evaluasi. _(dari komentar kode)_
- **Mengembalikan:** `DayReport | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `closeDay`, `get`, `run`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.end (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.buyAd()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 218–220
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<AdDef>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `adId` | `string` | — |

- **Memanggil:** `buyAd`, `formatRupiah`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/PromoPanel.ts:PromoPanel.render (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.cancelAd()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 222–224
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<AdDef>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `adId` | `string` | — |

- **Memanggil:** `cancelAd`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/PromoPanel.ts:PromoPanel.render (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.startNextDay()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 230–255
- **Tujuan:** Lanjut ke hari berikutnya: buang stok yang kedaluwarsa, hari +1, kembali ke fase persiapan. (Laporan keuangan lengkap & popularitas ditambahkan di Stage 4.) _(dari komentar kode)_
- **Mengembalikan:** `ActionResult<{ wastedProducts: number; wastedIngredients: number; wasteCost: number }>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `createEmptyLedger`, `eventById`, `formatRupiah`, `get`, `reduce`, `removeExpired`, `resetOnlineDay`, `rollEvent`, `rollOnlineEvent`, `round`, `run`, `sum`, `tr`, `values`, `weatherForDay`
- **Dipanggil oleh:** `src/ui/DaySummary.ts:showDaySummary (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.onlineTick()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 260–268
- **Tujuan:** Majukan pesanan online satu menit permainan (dipanggil saat berjualan). _(dari komentar kode)_
- **Mengembalikan:** `OnlineTickEvent[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `minute` | `number` | — |

- **Memanggil:** `get`, `tickOnline`, `update`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.tickOnline (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.acceptOnline()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 270–276
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<OnlineOrder>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `number` | — |
| `honorNote` | `boolean` | — |
| `source` | `OnlineSource` | `'utama'` |

- **Memanggil:** `acceptOrder`, `find`, `get`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.rejectOnline()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 278–280
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `number` | — |

- **Memanggil:** `rejectOrder`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.dispatchNow()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 283–290
- **Tujuan:** Kurir sendiri berangkat sekarang dengan pesanan yang sudah siap. _(dari komentar kode)_
- **Mengembalikan:** `ActionResult<OnlineTickEvent[]>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `dispatchCourier`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.setDeliveryMode()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 292–297
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<DeliveryMode>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mode` | `DeliveryMode` | — |

- **Memanggil:** `run`, `setDeliveryMode`, `tr`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:openDeliveryPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.openBranch()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 300–302
- **Tujuan:** ---------- Cabang (0.14.0) ---------- _(dari komentar kode)_
- **Mengembalikan:** `ActionResult<Branch>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mapId` | `string` | — |

- **Memanggil:** `locationById`, `openBranch`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.setBranchOpen()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 304–306
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<Branch>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `slot` | `number` | — |
| `open` | `boolean` | — |

- **Memanggil:** `run`, `setBranchOpen`, `tr`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.moveBranch()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 308–310
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<Branch>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `slot` | `number` | — |
| `mapId` | `string` | — |

- **Memanggil:** `locationById`, `moveBranch`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.hireBranchStaff()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 312–314
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<Branch>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `slot` | `number` | — |
| `plan` | `WagePlanId` | — |

- **Memanggil:** `hireStaff`, `run`, `toLowerCase`, `tr`, `wagePlanById`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.changeBranchWage()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 316–318
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<Branch>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `slot` | `number` | — |
| `plan` | `WagePlanId` | — |

- **Memanggil:** `changeWagePlan`, `run`, `toLowerCase`, `tr`, `wagePlanById`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.dismissBranchStaff()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 320–322
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<Branch>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `slot` | `number` | — |

- **Memanggil:** `dismissStaff`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.shipToBranch()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 324–326
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<{ qty: number; fee: number }>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `slot` | `number` | — |
| `items` | `Record<string, number>` | — |

- **Memanggil:** `formatRupiah`, `run`, `shipToBranch`, `tr`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.buyBranchUpgrade()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 328–330
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<Branch>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `slot` | `number` | — |
| `upgradeId` | `string` | — |

- **Memanggil:** `branchUpgradeById`, `buyBranchUpgrade`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.markBranchHint()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 332–337
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `get`, `update`
- **Dipanggil oleh:** `src/ui/TutorialCoach.ts:TutorialCoach.hideStoryHint (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.markOnlineFlag()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 339–344
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `flag` | `'orderHint' | 'barHint'` | — |

- **Memanggil:** `get`, `update`
- **Dipanggil oleh:** `src/ui/ActionBar.ts:ActionBar.render (≈)`, `src/ui/TutorialCoach.ts:TutorialCoach.hideStoryHint (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.storyArrive()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 349–354
- **Tujuan:** Pelanggan bernama tiba (kabar yang dibawa masuk log). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `visit` | `NamedVisit` | — |

- **Memanggil:** `allyArrived`, `namedArrived`, `update`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.namedArrived (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.challengeStart()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 359–366
- **Tujuan:** Pastikan rencana tantangan hari ini ada (mis. game dimuat di tengah berjualan dari save lama). _(dari komentar kode)_
- **Mengembalikan:** `ChallengeDay | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `get`, `startChallengeDay`, `update`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.createSim (≈)`, `src/world/SalesController.ts:SalesController.debugChallenge (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.challengeCat()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 368–378
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `CatResult | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rng` | `SeededRandom` | — |

- **Memanggil:** `catArrives`, `update`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.spawnCat (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.challengeArrive()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 380–382
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `'odgj' | 'ormas'` | — |

- **Memanggil:** `markArrived`, `update`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.tickChallenges (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.odgjCalm()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 384–386
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<ChallengeLogEntry>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `gifts` | `readonly string[]` | — |
| `success` | `boolean` | — |

- **Memanggil:** `odgjCalmFailed`, `odgjCalmed`, `run`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.resolveChallenge (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.odgjNeighbors()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 388–390
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<ChallengeLogEntry>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `success` | `boolean` | — |

- **Memanggil:** `odgjNeighbors`, `run`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.resolveChallenge (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.odgjLeaves()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 392–398
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ChallengeLogEntry | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `odgjLeaves`, `update`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.tickChallenges (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.ormasPay()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 400–402
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<ChallengeLogEntry>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `formatRupiah`, `ormasPay`, `run`, `tr`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.resolveChallenge (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.ormasCollect()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 405–407
- **Tujuan:** Ormas dibiarkan menunggu terlalu lama: menagih sendiri 15–20% dari hasil kemarin. _(dari komentar kode)_
- **Mengembalikan:** `ActionResult<ChallengeLogEntry>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `ormasCollect`, `run`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.ormasCollects (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.ormasDuel()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 409–411
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<ChallengeLogEntry>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `won` | `boolean` | — |

- **Memanggil:** `ormasDuel`, `run`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.resolveChallenge (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.allyHandles()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 413–415
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<ChallengeLogEntry>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `'odgj' | 'ormas'` | — |

- **Memanggil:** `allyHandles`, `run`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.checkRescue (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.debugChallengeAt()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 418–424
- **Tujuan:** Mode debug: jadwalkan ODGJ/ormas pada menit tertentu hari ini. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `'odgj' | 'ormas'` | — |
| `minute` | `number` | — |

- **Memanggil:** `ormasAmount`, `startChallengeDay`, `update`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.debugChallenge (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.debugAllyHeart()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 427–433
- **Tujuan:** Mode debug: atur hati kenalan (0–5). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `heart` | `number` | — |

- **Memanggil:** `max`, `min`, `round`, `update`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.challengeHintSeen()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 435–439
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `update`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.firstHint (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.allyTalk()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 441–443
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<number | null>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `guessedRight` | _(disimpulkan)_ | `false` |

- **Memanggil:** `allyTalk`, `run`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talk (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.storyTalk()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 446–450
- **Tujuan:** Selesai mengobrol lewat gelembung. _(dari komentar kode)_
- **Mengembalikan:** `ActionResult<TalkResult>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `who` | `NamedId` | — |
| `newsId` | `string | null` | — |

- **Memanggil:** `applyTalk`, `onStory`, `run`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talk (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.npcTalk()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 453–455
- **Tujuan:** Obrolan dengan warga acak selesai: catat untuk cooldown & ingatan warga. Tanpa efek ekonomi. _(dari komentar kode)_
- **Mengembalikan:** `ActionResult<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `residentId` | `string` | — |
| `dialogueId` | `string` | — |

- **Memanggil:** `recordTalk`, `run`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talkResident (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.readNews()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 458–460
- **Tujuan:** Baca kabar dari log. Mengembalikan true jika kabar membuka keputusan. _(dari komentar kode)_
- **Mengembalikan:** `ActionResult<boolean>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `readNews`, `run`
- **Dipanggil oleh:** `src/ui/StoryPanel.ts:openStoryPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.chooseEnding()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 462–467
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<ChoiceId>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `ChoiceId` | — |

- **Memanggil:** `applyChoice`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/StoryPanel.ts:openStoryPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.markChapterSeen()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 469–472
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `number` | — |

- **Memanggil:** `get`, `includes`, `markChapterSeen`, `update`
- **Dipanggil oleh:** `src/ui/StoryPanel.ts:openStoryPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.markStoryFlag()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 474–479
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `flag` | `'bubbleHint' | 'endingSeen'` | — |

- **Memanggil:** `update`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.showEnding (≈)`, `src/ui/TutorialCoach.ts:TutorialCoach.hideStoryHint (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.updateTutorial()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 482–489
- **Tujuan:** Majukan tutorial sesuai state; `skip` melewatinya. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `skip` | _(disimpulkan)_ | `false` |

- **Memanggil:** `advanceTutorial`, `get`, `update`
- **Dipanggil oleh:** `src/ui/TutorialCoach.ts:TutorialCoach.constructor (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.discardIngredient()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 491–497
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<DiscardResult>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ingredientId` | `string` | — |
| `qty` | `number` | — |

- **Memanggil:** `discardIngredient`, `formatRupiah`, `ingredient`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/StoragePanel.ts:StoragePanel.doDiscard (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.buyUpgrade()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 499–501
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<UpgradeDef>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `buyUpgrade`, `formatRupiah`, `run`, `tr`
- **Dipanggil oleh:** `src/ui/UpgradePanel.ts:UpgradePanel.render (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.setPrice()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 503–505
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ActionResult<number>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `recipeId` | `string` | — |
| `price` | `number` | — |

- **Memanggil:** `formatRupiah`, `recipe`, `run`, `setPrice`, `tr`
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.priceControl (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.setOnlinePrice()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 508–511
- **Tujuan:** Harga khusus pesanan online (null = ikut harga di tempat). _(dari komentar kode)_
- **Mengembalikan:** `ActionResult<number>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `recipeId` | `string` | — |
| `price` | `number | null` | — |

- **Memanggil:** `formatRupiah`, `recipe`, `run`, `setOnlinePrice`, `tr`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:onlinePriceList (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.setOnlineEnabled()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 514–520
- **Tujuan:** Nyalakan / matikan pesanan online (pesanan yang sudah diterima tetap diantar). _(dari komentar kode)_
- **Mengembalikan:** `ActionResult<boolean>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `enabled` | `boolean` | — |

- **Memanggil:** `run`, `tr`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:deliveryHeader (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `GameActions.syncUnlocks()`

- **Jenis:** method
- **Lokasi:** `src/systems/GameActions.ts` baris 523–527
- **Tujuan:** Periksa resep yang terbuka (dipanggil setelah memuat save). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `refreshUnlocks`, `run`, `snapshot`
- **Dipanggil oleh:** `src/core/GameContext.ts:GameContext.continueGame (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/InventorySystem.ts`

### `totalQty()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/InventorySystem.ts` baris 13–15
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `batches` | `readonly StockBatch[] | undefined` | — |

- **Memanggil:** `reduce`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:branchOnlineAvailable`, `src/systems/BranchOnlineSystem.ts:mainOption`, `src/systems/BranchStatusSystem.ts:branchStockTotal`, `src/systems/BranchSupplySystem.ts:shipToBranch`, `src/systems/BranchSystem.ts:closeBranches`, `src/systems/BranchSystem.ts:count`, `src/systems/ChallengeEventSystem.ts:catArrives`, `src/systems/ChallengeEventSystem.ts:giftFor`, `src/systems/ChallengeEventSystem.ts:odgjCalmFailed`, `src/systems/ChallengeEventSystem.ts:odgjCalmed`, `src/systems/DayCloseSystem.ts:closeDay`, `src/systems/EconomySystem.ts:storedUnits`, `src/systems/EventSystem.ts:deliverBulkOrder`, `src/systems/GameActions.ts:GameActions.startSelling`, `src/systems/InventorySystem.ts:consumeStock`, `src/systems/OnlineOrderSystem.ts:stockShortfall`, `src/systems/OnlineOrderSystem.ts:takeStock`, `src/systems/RecipeSystem.ts:findShortages`, `src/systems/RecipeSystem.ts:maxPortions`, `src/systems/SalesSystem.ts:applySale`, `src/systems/SalesSystem.ts:resolveOrder`, `src/systems/StorageSystem.ts:discardIngredient`, `src/systems/TutorialSystem.ts:hasIngredients`, `src/systems/TutorialSystem.ts:hasProducts`, `src/ui/BranchPanel.ts:openBranchPanel` … (+15)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `nearestExpiry()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/InventorySystem.ts` baris 18–22
- **Tujuan:** Hari kedaluwarsa terdekat, atau null jika stok awet / kosong. _(dari komentar kode)_
- **Mengembalikan:** `number | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `batches` | `readonly StockBatch[] | undefined` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.renderStock`, `src/ui/ShopPanel.ts:ShopPanel.refresh`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `expiryOrder()`

- **Jenis:** function
- **Lokasi:** `src/systems/InventorySystem.ts` baris 24–24
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `e` | `number | null` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/InventorySystem.ts:addStock`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `addStock()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/InventorySystem.ts` baris 27–39
- **Tujuan:** Tambah stok. Batch dengan kedaluwarsa & modal sama digabung; urutan dijaga dari yang tercepat kedaluwarsa. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `StockGroup` | — |
| `id` | `string` | — |
| `qty` | `number` | — |
| `expiresDay` | `number | null` | — |
| `unitCost` | `number` | — |

- **Memanggil:** `abs`, `expiryOrder`, `find`, `isFinite`, `isInteger`, `push`, `sort`, `tr`
- **Dipanggil oleh:** `src/systems/BranchSupplySystem.ts:shipToBranch`, `src/systems/CookingSystem.ts:prepareProducts`, `src/systems/EconomySystem.ts:applyPurchase`, `tests/branchOnline.test.ts:setup`, `tests/branches.test.ts:stocked`, `tests/challenges.test.ts:selling`, `tests/onlineOrders.test.ts:selling`, `tests/onlinePrices.test.ts:selling`, `tests/sales.test.ts:withProducts`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `consumeStock()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/InventorySystem.ts` baris 45–63
- **Tujuan:** Ambil stok sebanyak qty (FEFO). Melempar error tanpa mengubah apa pun jika stok kurang. Mengembalikan total modal dari stok yang terpakai. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `StockGroup` | — |
| `id` | `string` | — |
| `qty` | `number` | — |

- **Memanggil:** `filter`, `isInteger`, `min`, `totalQty`, `tr`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:dispatchFromBranch`, `src/systems/BranchSystem.ts:closeBranches`, `src/systems/ChallengeEventSystem.ts:catArrives`, `src/systems/ChallengeEventSystem.ts:odgjCalmFailed`, `src/systems/ChallengeEventSystem.ts:odgjCalmed`, `src/systems/CookingSystem.ts:prepareProducts`, `src/systems/EventSystem.ts:deliverBulkOrder`, `src/systems/OnlineOrderSystem.ts:takeStock`, `src/systems/SalesSystem.ts:applySale`, `src/systems/StorageSystem.ts:discardIngredient`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `removeExpired()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/InventorySystem.ts` baris 66–81
- **Tujuan:** Buang stok yang kedaluwarsa sebelum `day`. Mengembalikan jumlah & nilai modal yang terbuang per id. _(dari komentar kode)_
- **Mengembalikan:** `Record<string, { qty: number; cost: number }>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `StockGroup` | — |
| `day` | `number` | — |

- **Memanggil:** `entries`, `push`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:closeBranches`, `src/systems/GameActions.ts:GameActions.startNextDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/LocationSystem.ts`

### `locationOf()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/LocationSystem.ts` baris 12–12
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `LocationDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `locationById`
- **Dipanggil oleh:** `src/systems/DayCloseSystem.ts:closeDay`, `src/systems/LocationSystem.ts:dayDemand`, `src/ui/EventInfo.ts:showEventInfo`, `src/ui/HUD.ts:HUD.render`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `weekdayOf()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/LocationSystem.ts` baris 15–17
- **Tujuan:** 0 = Minggu … 6 = Sabtu _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `day` | `number` | — |

- **Memanggil:** `getCalendarDate`
- **Dipanggil oleh:** `src/systems/LocationSystem.ts:isWeekend`, `src/systems/LocationSystem.ts:weekdayFactor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isWeekend()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/LocationSystem.ts` baris 19–22
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `day` | `number` | — |

- **Memanggil:** `weekdayOf`
- **Dipanggil oleh:** `src/ui/DayCard.ts:showDayCard`, `src/ui/EventInfo.ts:showEventInfo`, `src/ui/HUD.ts:HUD.render`, `src/ui/HistoryPanel.ts:dayBody`, `src/ui/HistoryPanel.ts:renderHistory`, `src/ui/LocationPanel.ts:LocationPanel.open`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `weekdayFactor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/LocationSystem.ts` baris 25–27
- **Tujuan:** Pengali kedatangan dari hari dalam seminggu di lokasi ini. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `location` | `LocationDef` | — |
| `day` | `number` | — |

- **Memanggil:** `weekdayOf`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:branchDemand`, `src/systems/LocationSystem.ts:dayDemand`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `dayDemand()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/LocationSystem.ts` baris 43–56
- **Tujuan:** Gabungan pengaruh lokasi, hari dalam seminggu, dan event hari ini terhadap permintaan. _(dari komentar kode)_
- **Mengembalikan:** `DayDemand`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `entries`, `eventById`, `locationOf`, `weekdayFactor`
- **Dipanggil oleh:** `src/systems/LocationSystem.ts:previewDemand`, `src/systems/SalesSimulation.ts:modifiersOf`, `src/ui/DayCard.ts:showDayCard`, `src/ui/EventInfo.ts:showEventInfo`, `src/ui/HUD.ts:HUD.render`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `crowdLabel()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/LocationSystem.ts` baris 61–67
- **Tujuan:** Label ramai/sepi hari ini untuk UI. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `factor` | `number` | — |

- **Memanggil:** `tr`
- **Dipanggil oleh:** `src/ui/DayCard.ts:showDayCard`, `src/ui/EventInfo.ts:showEventInfo`, `src/ui/HUD.ts:HUD.render`, `src/ui/LocationPanel.ts:LocationPanel.open`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `hourBoost()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/LocationSystem.ts` baris 70–74
- **Tujuan:** Pengali kedatangan dari jam ramai/sepi lokasi pada menit tertentu (menit ≥ 1440 = lewat tengah malam). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `hours` | `LocationDef['hours'] | undefined` | — |
| `minutes` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/DemandSystem.ts:arrivalChancePerMinute`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `moveLocation()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/LocationSystem.ts` baris 83–99
- **Tujuan:** Pindahkan gerobak ke lokasi lain saat persiapan (maksimal sekali sehari). Bayar biaya pindah lokasi tujuan; sebagian pelanggan tetap tertinggal; event hari ini disesuaikan lokasi baru. _(dari komentar kode)_
- **Mengembalikan:** `LocationDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |
| `locationId` | `string` | — |

- **Memanggil:** `find`, `formatRupiah`, `locationById`, `rollEvent`, `round`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.moveLocation`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `previewDemand()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/LocationSystem.ts` baris 102–106
- **Tujuan:** Perkiraan ramai/sepi hari ini di lokasi lain (untuk membandingkan sebelum pindah). _(dari komentar kode)_
- **Mengembalikan:** `DayDemand & { event: DailyEvent | null }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |
| `locationId` | `string` | — |

- **Memanggil:** `dayDemand`, `rollEvent`
- **Dipanggil oleh:** `src/ui/LocationPanel.ts:LocationPanel.open`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/MinigameSystem.ts`

### `rhythmSetup()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/MinigameSystem.ts` baris 63–89
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `RhythmSetup`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rng` | `SeededRandom` | — |
| `tier` | `FameTier` | — |

- **Memanggil:** `add`, `has`, `int`, `map`, `pick`, `round`
- **Dipanggil oleh:** `src/ui/ChallengePanel.ts:openChallenge`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `gradeTap()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/MinigameSystem.ts` baris 94–99
- **Tujuan:** Nilai satu ketukan terhadap not terdekat yang belum dinilai. _(dari komentar kode)_
- **Mengembalikan:** `HitGrade`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `delta` | `number` | — |
| `setup` | `Pick<RhythmSetup, 'perfect' | 'good'>` | — |

- **Memanggil:** `abs`
- **Dipanggil oleh:** `src/ui/ChallengePanel.ts:openChallenge`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `meterAfter()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/MinigameSystem.ts` baris 101–104
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `meter` | `number` | — |
| `grade` | `HitGrade` | — |
| `setup` | `Pick<RhythmSetup, 'perfectGain' | 'goodGain' | 'missLoss'>` | — |

- **Memanggil:** `max`, `min`
- **Dipanggil oleh:** `src/ui/ChallengePanel.ts:openChallenge`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `phoneSetup()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/MinigameSystem.ts` baris 134–134
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `PhoneSetup`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tier` | `FameTier` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ui/ChallengePanel.ts:openChallenge`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `contactOnlineChance()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/MinigameSystem.ts` baris 137–139
- **Tujuan:** Peluang kontak online: dasar 35%, +12% per tahap hubungan (maks. 0–3). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `stage` | `number` | — |

- **Memanggil:** `max`, `min`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.phoneContacts`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `nextStatus()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/MinigameSystem.ts` baris 141–145
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ContactStatus`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rng` | `SeededRandom` | — |
| `contact` | `PhoneContact` | — |

- **Memanggil:** `next`
- **Dipanggil oleh:** `src/ui/ChallengePanel.ts:openChallenge`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `gatherSetup()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/MinigameSystem.ts` baris 167–167
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GatherSetup`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tier` | `FameTier` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ui/ChallengePanel.ts:openChallenge`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `autoSupporters()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/MinigameSystem.ts` baris 170–172
- **Tujuan:** Pelanggan bernama dengan hubungan tahap 2+ langsung berdiri membela (tanpa diketuk). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `stages` | `readonly number[]` | — |

- **Memanggil:** `filter`
- **Dipanggil oleh:** `src/ui/ChallengePanel.ts:openChallenge`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `gatherAfter()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/MinigameSystem.ts` baris 175–177
- **Tujuan:** Menekan tangan: warga asli +1, tangan merah −1 (tidak di bawah 0). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `count` | `number` | — |
| `fake` | `boolean` | — |

- **Memanggil:** `max`
- **Dipanggil oleh:** `src/ui/ChallengePanel.ts:openChallenge`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `favoriteRound()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/MinigameSystem.ts` baris 188–202
- **Tujuan:** Satu tebakan: petunjuk dari kenalan + 3 kartu menu (1 benar, 2 pengecoh dari menu terbuka). _(dari komentar kode)_
- **Mengembalikan:** `FavoriteRound | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rng` | `SeededRandom` | — |
| `hints` | `Readonly<Record<string, string>>` | — |
| `unlocked` | `readonly string[]` | — |

- **Memanggil:** `filter`, `includes`, `int`, `keys`, `pick`, `push`, `splice`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talk`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/NpcSocialSystem.ts`

### `residentFor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/NpcSocialSystem.ts` baris 34–39
- **Tujuan:** Warga untuk rombongan acak, berdasarkan tampilan pemimpin rombongan (tipe + palet) agar wajah & nama selalu cocok. Tampilan dengan dua warga dipilih bergantian secara deterministik dari hari & id rombongan. _(dari komentar kode)_
- **Mengembalikan:** `ResidentDef | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `typeId` | `string` | — |
| `paletteIndex` | `number` | — |
| `day` | `number` | — |
| `groupId` | `number` | — |

- **Memanggil:** `filter`, `hashString`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.residentOf`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `canChatState()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/NpcSocialSystem.ts` baris 42–44
- **Tujuan:** Rombongan bisa diajak bicara saat antre atau sedang makan; tidak saat memesan, berjalan ke kursi, atau pergi. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `groupState` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.residentMark`, `src/world/SalesController.ts:SalesController.talkResident`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `onCooldown()`

- **Jenis:** function
- **Lokasi:** `src/systems/NpcSocialSystem.ts` baris 46–48
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `social` | `NpcSocialState` | — |
| `entry` | `DialogueEntry` | — |
| `day` | `number` | — |

- **Memanggil:** `some`
- **Dipanggil oleh:** `src/systems/NpcSocialSystem.ts:availableDialogues`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `dialogueFits()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/NpcSocialSystem.ts` baris 51–72
- **Tujuan:** Obrolan ini boleh diucapkan warga ini sekarang? _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `entry` | `DialogueEntry` | — |
| `resident` | `ResidentDef` | — |
| `ctx` | `NpcContext` | — |
| `social` | `NpcSocialState` | — |

- **Memanggil:** `dialogueDef`, `includes`
- **Dipanggil oleh:** `src/systems/NpcSocialSystem.ts:availableDialogues`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `availableDialogues()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/NpcSocialSystem.ts` baris 75–78
- **Tujuan:** Semua obrolan yang boleh dipilih untuk warga ini sekarang (tanpa yang masih cooldown atau baru saja dibahas). _(dari komentar kode)_
- **Mengembalikan:** `DialogueEntry[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `resident` | `ResidentDef` | — |
| `ctx` | `NpcContext` | — |
| `social` | `NpcSocialState` | — |

- **Memanggil:** `dialogueFits`, `filter`, `onCooldown`
- **Dipanggil oleh:** `src/systems/NpcSocialSystem.ts:hasNewTopic`, `src/systems/NpcSocialSystem.ts:pickDialogue`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `dialogueWeight()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/NpcSocialSystem.ts` baris 81–88
- **Tujuan:** Bobot: obrolan sesuai suasana & topik favorit lebih sering. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `entry` | `DialogueEntry` | — |
| `resident` | `ResidentDef` | — |

- **Memanggil:** `includes`
- **Dipanggil oleh:** `src/systems/NpcSocialSystem.ts:pickDialogue`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `pickDialogue()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/NpcSocialSystem.ts` baris 90–97
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `DialogueEntry | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `resident` | `ResidentDef` | — |
| `ctx` | `NpcContext` | — |
| `social` | `NpcSocialState` | — |
| `rng` | `SeededRandom` | — |

- **Memanggil:** `availableDialogues`, `dialogueWeight`, `filter`, `map`, `weightedPick`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talkResident`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `hasNewTopic()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/NpcSocialSystem.ts` baris 100–103
- **Tujuan:** Warga punya cerita baru (belum diajak bicara hari ini & ada obrolan yang cocok)? Dipakai untuk gelembung "…". _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `resident` | `ResidentDef` | — |
| `ctx` | `NpcContext` | — |
| `social` | `NpcSocialState` | — |

- **Memanggil:** `availableDialogues`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.residentHasTopic`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `fillLines()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/NpcSocialSystem.ts` baris 106–108
- **Tujuan:** Isi {lastTopic} & {place} di baris obrolan. _(dari komentar kode)_
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `lines` | `readonly string[]` | — |
| `vars` | `{ readonly lastTopic?: string; readonly place?: string }` | — |

- **Memanggil:** `map`, `replace`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talkResident`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `recordTalk()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/NpcSocialSystem.ts` baris 111–126
- **Tujuan:** Catat obrolan (dipanggil lewat GameActions). Riwayat dibatasi supaya save tetap kecil. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `residentId` | `string` | — |
| `dialogueId` | `string` | — |

- **Memanggil:** `dialogueDef`, `keys`, `push`, `slice`, `sort`, `splice`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.npcTalk`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `sanitizeNpcSocial()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/NpcSocialSystem.ts` baris 129–149
- **Tujuan:** Rapikan data obrolan dari save (lama / rusak) tanpa membuang yang valid. _(dari komentar kode)_
- **Mengembalikan:** `NpcSocialState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** `createNpcSocialState`, `entries`, `isArray`, `isFinite`, `push`, `slice`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/OnlineEventSystem.ts`

### `activeOnlineEvent()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineEventSystem.ts` baris 11–14
- **Tujuan:** Event online yang berlaku hari ini (null jika tidak ada). _(dari komentar kode)_
- **Mengembalikan:** `OnlineEventDef | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `onlineEventById`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:createOrder`, `src/systems/OnlineOrderSystem.ts:deliver`, `src/systems/OnlineOrderSystem.ts:expectedOrders`, `src/ui/EventInfo.ts:showEventInfo`, `src/ui/HUD.ts:HUD.render`, `src/ui/OnlineOrderPanel.ts:header`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `rollOnlineEvent()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineEventSystem.ts` baris 17–34
- **Tujuan:** Undi event online untuk hari yang baru dimulai (dipanggil saat ganti hari). _(dari komentar kode)_
- **Mengembalikan:** `OnlineEventDef | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `next`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.startNextDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/OnlineOrderSystem.ts`

### `dailyLimit()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 35–37
- **Tujuan:** Batas pesanan online yang bisa diterima per hari (5 + upgrade sistem pemesanan). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `effectsOf`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:acceptBlocker`, `src/systems/OnlineOrderSystem.ts:tickOnline`, `src/ui/OnlineOrderPanel.ts:deliveryHeader`, `src/ui/OnlineOrderPanel.ts:header`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `acceptedToday()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 40–42
- **Tujuan:** Pesanan yang sudah diterima hari ini (termasuk yang selesai/batal setelah diterima). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:acceptBlocker`, `src/systems/OnlineOrderSystem.ts:tickOnline`, `src/ui/OnlineOrderPanel.ts:header`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `pendingOrders()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 44–46
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `OnlineOrder[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `filter`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:tickOnline`, `src/ui/ActionBar.ts:ActionBar.refreshBadges`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `activeOrders()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 48–50
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `OnlineOrder[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `filter`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:finishOnlineDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ratingStars()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 53–55
- **Tujuan:** Rating 0–100 ditampilkan sebagai bintang 1,0–5,0. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rating` | `number` | — |

- **Memanggil:** `round`
- **Dipanggil oleh:** `src/ui/OnlineOrderPanel.ts:deliveryHeader`, `src/ui/OnlineOrderPanel.ts:header`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `expectedOrders()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 58–64
- **Tujuan:** Rata-rata pesanan masuk per hari (sebelum batas harian). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `catalog?` | `Catalog` | — |

- **Memanggil:** `activeOnlineEvent`, `onlinePriceAppeal`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:orderChance`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `onlinePriceAppeal()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 67–72
- **Tujuan:** Minat pembeli online dari rata-rata rasio harga online terhadap harga wajar menu yang terbuka. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |

- **Memanggil:** `filter`, `includes`, `onlinePriceOf`, `priceAppealFactor`, `reduce`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:expectedOrders`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `onlineHourWeight()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 75–81
- **Tujuan:** Bobot jam: pesanan online paling ramai jam makan malam 19.00–22.00. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `minute` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:orderChance`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `clampRating()`

- **Jenis:** function
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 83–85
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `number` | — |

- **Memanggil:** `max`, `min`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:changeRating`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `changeRating()`

- **Jenis:** function
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 87–91
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `delta` | `number` | — |

- **Memanggil:** `clampRating`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:cancel`, `src/systems/OnlineOrderSystem.ts:deliver`, `src/systems/OnlineOrderSystem.ts:tickOnline`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `pickRecipe()`

- **Jenis:** function
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 95–98
- **Tujuan:** ---------- membuat pesanan ---------- _(dari komentar kode)_
- **Mengembalikan:** `RecipeDef | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rng` | `SeededRandom` | — |
| `list` | `readonly RecipeDef[]` | — |
| `fav` | `readonly string[]` | — |

- **Memanggil:** `includes`, `map`, `weightedPick`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:createOrder`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `createOrder()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 101–155
- **Tujuan:** Buat satu pesanan acak dari menu yang sudah terbuka. _(dari komentar kode)_
- **Mengembalikan:** `OnlineOrder | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |
| `rng` | `SeededRandom` | — |
| `minute` | `number` | — |
| `id` | `number` | — |

- **Memanggil:** `activeOnlineEvent`, `chance`, `entries`, `filter`, `get`, `includes`, `int`, `map`, `max`, `next`, `onlinePriceOf`, `pick`, `pickRecipe`, `recipe`, `reduce`, `round`, `set`, `some`, `weightedPick`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:tickOnline`, `src/ui/DebugPanel.ts:openDebugPanel`, `tests/branchOnline.test.ts:order`, `tests/onlineOrders.test.ts:addOrder`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `orderNeeds()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 158–163
- **Tujuan:** Stok produk yang dibutuhkan pesanan (termasuk item tambahan dari catatan jika dipenuhi). _(dari komentar kode)_
- **Mengembalikan:** `Map<string, number>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `order` | `OnlineOrder` | — |
| `honorNote` | _(disimpulkan)_ | `order.noteHonored` |

- **Memanggil:** `get`, `set`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:branchOption`, `src/systems/BranchOnlineSystem.ts:dispatchFromBranch`, `src/systems/BranchOnlineSystem.ts:mainOption`, `src/systems/OnlineOrderSystem.ts:stockShortfall`, `src/systems/OnlineOrderSystem.ts:takeStock`, `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `stockShortfall()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 166–177
- **Tujuan:** Menu yang stoknya kurang untuk pesanan ini (memperhitungkan pesanan lain yang sudah diterima). _(dari komentar kode)_
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `order` | `OnlineOrder` | — |
| `honorNote` | _(disimpulkan)_ | `true` |

- **Memanggil:** `get`, `orderNeeds`, `push`, `set`, `totalQty`
- **Dipanggil oleh:** `src/systems/BranchOnlineSystem.ts:mainOption`, `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `acceptBlocker()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 180–186
- **Tujuan:** Alasan pesanan belum bisa diterima (null = bisa). _(dari komentar kode)_
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `order` | `OnlineOrder` | — |

- **Memanggil:** `acceptedToday`, `dailyLimit`, `tr`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:acceptOrder`, `src/ui/OnlineOrderPanel.ts:openOnlineOrderPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `acceptOrder()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 190–221
- **Tujuan:** ---------- aksi pemain ---------- _(dari komentar kode)_
- **Mengembalikan:** `OnlineOrder`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `id` | `number` | — |
| `honorNote` | `boolean` | — |
| `source` | `OnlineSource` | `'utama'` |
| `catalog?` | `Catalog` | — |

- **Memanggil:** `acceptBlocker`, `branchOption`, `dispatchFromBranch`, `find`, `int`, `max`, `modeById`, `tr`, `travelMinutes`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.acceptOnline`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `rejectOrder()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 223–228
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `id` | `number` | — |

- **Memanggil:** `find`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.rejectOnline`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `setDeliveryMode()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 230–233
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `mode` | `'kurir' | 'ojol'` | — |

- **Memanggil:** `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.setDeliveryMode`, `tests/onlineOrders.test.ts:selling`, `tests/onlinePrices.test.ts:selling`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `cancel()`

- **Jenis:** function
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 243–248
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `o` | `OnlineOrder` | — |
| `reason` | `string` | — |

- **Memanggil:** `changeRating`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:dispatchCourier`, `src/systems/OnlineOrderSystem.ts:finishOnlineDay`, `src/systems/OnlineOrderSystem.ts:tickOnline`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `takeStock()`

- **Jenis:** function
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 251–270
- **Tujuan:** Ambil stok untuk pesanan. Mengembalikan nama menu yang kurang (kosong = berhasil). _(dari komentar kode)_
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |
| `o` | `OnlineOrder` | — |

- **Memanggil:** `consumeStock`, `delete`, `every`, `filter`, `includes`, `indexOf`, `map`, `orderNeeds`, `recipe`, `splice`, `totalQty`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:dispatchCourier`, `src/systems/OnlineOrderSystem.ts:tickOnline`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `fromBranchOrder()`

- **Jenis:** function
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 272–274
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `OnlineOrder` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:deliver`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `deliver()`

- **Jenis:** function
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 276–299
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `o` | `OnlineOrder` | — |
| `minute` | `number` | — |

- **Memanggil:** `activeOnlineEvent`, `changeRating`, `fromBranchOrder`, `hotMinutes`, `modeById`, `round`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:finishOnlineDay`, `src/systems/OnlineOrderSystem.ts:tickOnline`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `orderChance()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 302–305
- **Tujuan:** Peluang pesanan baru pada menit ini. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `minute` | `number` | — |
| `catalog?` | `Catalog` | — |

- **Memanggil:** `expectedOrders`, `min`, `onlineHourWeight`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:tickOnline`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `tickOnline()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 311–370
- **Tujuan:** Majukan pesanan online satu menit permainan: pesanan baru, kedaluwarsa, penjemputan ojol, keberangkatan & kepulangan kurir, dan pesanan tiba. _(dari komentar kode)_
- **Mengembalikan:** `OnlineTickEvent[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |
| `minute` | `number` | — |
| `allowNew` | _(disimpulkan)_ | `true` |

- **Memanggil:** `acceptedToday`, `cancel`, `chance`, `changeRating`, `createOrder`, `dailyLimit`, `deliver`, `dispatchCourier`, `effectsOf`, `formatRupiah`, `join`, `orderChance`, `pendingOrders`, `push`, `shouldDispatch`, `takeStock`, `tr`, `travelFactor`, `travelMinutes`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.onlineTick`, `src/systems/OnlineOrderSystem.ts:finishOnlineDay`, `tests/branchOnline.test.ts:run`, `tests/onlineOrders.test.ts:run`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `dispatchCourier()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 373–401
- **Tujuan:** Kurir sendiri berangkat membawa pesanan yang sudah siap (maks. kapasitas kotak). _(dari komentar kode)_
- **Mengembalikan:** `OnlineTickEvent[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |
| `minute` | `number` | — |

- **Memanggil:** `cancel`, `effectsOf`, `filter`, `get`, `join`, `map`, `modeById`, `planTrip`, `push`, `slice`, `sort`, `takeStock`, `tr`, `travelFactor`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.dispatchNow`, `src/systems/OnlineOrderSystem.ts:finishOnlineDay`, `src/systems/OnlineOrderSystem.ts:tickOnline`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `finishOnlineDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 407–425
- **Tujuan:** Setelah warung tutup: pesanan yang belum dijawab hangus tanpa penalti; pesanan yang sudah diterima diselesaikan (dijemput/diantar sampai tuntas). Dipanggil sekali sebelum tutup hari. _(dari komentar kode)_
- **Mengembalikan:** `OnlineTickEvent[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |

- **Memanggil:** `activeOrders`, `cancel`, `deliver`, `dispatchCourier`, `push`, `shouldDispatch`, `tickOnline`, `tr`
- **Dipanggil oleh:** `src/systems/DayCloseSystem.ts:closeDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `closeOnlineDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 428–439
- **Tujuan:** Saat tutup hari: gaji kurir & pengaruh rating ke popularitas. Mengembalikan ringkasan hari. _(dari komentar kode)_
- **Mengembalikan:** `GameState['online']['today']`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `clampPopularity`, `max`, `min`, `modeById`, `round`
- **Dipanggil oleh:** `src/systems/DayCloseSystem.ts:closeDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `onlineNet()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 442–444
- **Tujuan:** Laba bersih pesanan online hari itu (nilai − komisi + ongkir yang masuk − gaji). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `t` | `GameState['online']['today']` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `resetOnlineDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/OnlineOrderSystem.ts` baris 447–451
- **Tujuan:** Mulai hari baru: kosongkan pesanan & perjalanan kemarin. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `emptyOnlineDay`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.startNextDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/PopularitySystem.ts`

### `clampPopularity()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/PopularitySystem.ts` baris 8–10
- **Tujuan:** Sistem popularitas. Stage 1: penentuan tingkatan untuk HUD. Stage 4 menambahkan formula naik/turun berdasarkan kepuasan pelanggan. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `number` | — |

- **Memanggil:** `clamp`
- **Dipanggil oleh:** `src/systems/ChallengeEventSystem.ts:odgjNeighbors`, `src/systems/DayCloseSystem.ts:closeDay`, `src/systems/OnlineOrderSystem.ts:closeOnlineDay`, `src/systems/PopularitySystem.ts:getPopularityTier`, `src/systems/PopularitySystem.ts:popularityDelta`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `getPopularityTier()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/PopularitySystem.ts` baris 12–19
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `PopularityTierConfig`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `value` | `number` | — |

- **Memanggil:** `clampPopularity`, `find`, `floor`, `isFinite`
- **Dipanggil oleh:** `src/ui/DaySummary.ts:renderReport`, `src/ui/HUD.ts:HUD.render`, `src/ui/StatsPanel.ts:showStats`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `popularityDelta()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/PopularitySystem.ts` baris 40–49
- **Tujuan:** Perubahan popularitas harian. - Naik: rombongan terlayani, terlayani sebagian, sangat puas (rekomendasi dari mulut ke mulut). - Turun: pergi tanpa membeli, pergi karena penuh/menunggu, tidak puas, produk sering habis. Kenaikan makin lambat saat popularitas sudah tinggi, dan perubahan dibatasi BALANCE_CONFIG.maxDailyPopularityChange sehingga satu pelanggan tidak berpengaruh ekstrem. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `summary` | `ServiceSummary` | — |
| `popularity` | `number` | — |

- **Memanggil:** `clamp`, `clampPopularity`, `round`
- **Dipanggil oleh:** `src/systems/DayCloseSystem.ts:closeDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `nextLoyalty()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/PopularitySystem.ts` baris 52–56
- **Tujuan:** Loyalitas bergerak perlahan ke arah rata-rata kepuasan hari ini (dibobot proporsi pelanggan terlayani). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `loyalty` | `number` | — |
| `avgSatisfaction` | `number` | — |
| `servedRatio` | `number` | — |
| `customers` | `number` | — |

- **Memanggil:** `clamp`, `max`, `round`
- **Dipanggil oleh:** `src/systems/DayCloseSystem.ts:closeDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/PricingSystem.ts`

### `salePriceOf()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/PricingSystem.ts` baris 23–25
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `recipe` | `RecipeDef` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:closeBranches`, `src/systems/DemandSystem.ts:planCustomer`, `src/systems/PricingSystem.ts:onlinePriceOf`, `src/systems/PricingSystem.ts:priceRatio`, `src/systems/PricingSystem.ts:setOnlinePrice`, `src/systems/SalesSystem.ts:resolveOrder`, `src/ui/BranchPanel.ts:openBranchPanel`, `src/ui/KitchenPanel.ts:KitchenPanel.priceControl`, `src/ui/KitchenPanel.ts:KitchenPanel.renderMenu`, `src/ui/KitchenPanel.ts:KitchenPanel.renderPlan`, `src/ui/OnlineOrderPanel.ts:onlinePriceList`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `onlinePriceOf()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/PricingSystem.ts` baris 28–30
- **Tujuan:** Harga untuk pesanan online: harga khusus online jika diatur, selain itu harga di tempat. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `recipe` | `RecipeDef` | — |

- **Memanggil:** `salePriceOf`
- **Dipanggil oleh:** `src/systems/OnlineOrderSystem.ts:createOrder`, `src/systems/OnlineOrderSystem.ts:onlinePriceAppeal`, `src/ui/OnlineOrderPanel.ts:onlinePriceList`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `setOnlinePrice()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/PricingSystem.ts` baris 33–44
- **Tujuan:** Atur harga online (null = ikut harga di tempat). Batas sama dengan harga di tempat. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `recipe` | `RecipeDef` | — |
| `price` | `number | null` | — |

- **Memanggil:** `includes`, `isFinite`, `max`, `min`, `priceBounds`, `round`, `salePriceOf`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.setOnlinePrice`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `priceRatio()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/PricingSystem.ts` baris 46–48
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `recipe` | `RecipeDef` | — |

- **Memanggil:** `salePriceOf`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `priceAppealFactor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/PricingSystem.ts` baris 51–53
- **Tujuan:** Pengali minat dari rasio harga. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ratio` | `number` | — |

- **Memanggil:** `min`
- **Dipanggil oleh:** `src/systems/BranchSystem.ts:closeBranches`, `src/systems/DemandSystem.ts:planCustomer`, `src/systems/DemandSystem.ts:recipeAppeal`, `src/systems/OnlineOrderSystem.ts:onlinePriceAppeal`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `overpricePenalty()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/PricingSystem.ts` baris 56–59
- **Tujuan:** Penalti kepuasan (≤ 0) untuk satu item yang dibeli dengan rasio harga tertentu. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ratio` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/SalesSystem.ts:resolveOrder`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `priceBounds()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/PricingSystem.ts` baris 61–64
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ min: number; max: number }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `recipe` | `RecipeDef` | — |

- **Memanggil:** `max`, `round`
- **Dipanggil oleh:** `src/systems/PricingSystem.ts:setOnlinePrice`, `src/systems/PricingSystem.ts:setPrice`, `src/ui/KitchenPanel.ts:KitchenPanel.priceControl`, `src/ui/OnlineOrderPanel.ts:onlinePriceList`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `setPrice()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/PricingSystem.ts` baris 67–75
- **Tujuan:** Atur harga jual (dibulatkan ke Rp500 & dibatasi 50–200% harga wajar). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `recipe` | `RecipeDef` | — |
| `price` | `number` | — |

- **Memanggil:** `includes`, `isFinite`, `max`, `min`, `priceBounds`, `round`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.setPrice`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `priceVerdict()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/PricingSystem.ts` baris 78–83
- **Tujuan:** Label singkat penilaian harga untuk UI. _(dari komentar kode)_
- **Mengembalikan:** `{ label: string; tone: 'good' | 'warn' | 'bad' | 'neutral' }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ratio` | `number` | — |

- **Memanggil:** `tr`
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.priceControl`, `src/ui/OnlineOrderPanel.ts:onlinePriceList`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/RecipeSystem.ts`

### `requirementsFor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/RecipeSystem.ts` baris 23–27
- **Tujuan:** Kebutuhan bahan untuk sejumlah porsi satu resep. _(dari komentar kode)_
- **Mengembalikan:** `Record<string, number>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `recipe` | `RecipeDef` | — |
| `portions` | `number` | — |

- **Memanggil:** `entries`
- **Dipanggil oleh:** `src/systems/RecipeSystem.ts:aggregateRequirements`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `aggregateRequirements()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/RecipeSystem.ts` baris 30–38
- **Tujuan:** Gabungkan kebutuhan beberapa pesanan sekaligus (bahan yang sama dijumlahkan). _(dari komentar kode)_
- **Mengembalikan:** `Record<string, number>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `catalog` | `Catalog` | — |
| `orders` | `readonly CookOrder[]` | — |

- **Memanggil:** `entries`, `recipe`, `requirementsFor`
- **Dipanggil oleh:** `src/systems/CookingSystem.ts:prepareProducts`, `src/ui/KitchenPanel.ts:KitchenPanel.renderPlan`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `findShortages()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/RecipeSystem.ts` baris 41–48
- **Tujuan:** Bahan yang kurang untuk memenuhi kebutuhan. _(dari komentar kode)_
- **Mengembalikan:** `Shortage[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `requirements` | `Readonly<Record<string, number>>` | — |

- **Memanggil:** `entries`, `push`, `totalQty`
- **Dipanggil oleh:** `src/systems/CookingSystem.ts:prepareProducts`, `src/ui/KitchenPanel.ts:KitchenPanel.renderPlan`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `maxPortions()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/RecipeSystem.ts` baris 51–57
- **Tujuan:** Porsi maksimum yang bisa dimasak dari stok saat ini. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `recipe` | `RecipeDef` | — |

- **Memanggil:** `entries`, `floor`, `isFinite`, `min`, `totalQty`
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.renderMenu`, `src/ui/KitchenPanel.ts:KitchenPanel.renderPlan`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `estimatedPortionCost()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/RecipeSystem.ts` baris 60–64
- **Tujuan:** Perkiraan modal per porsi berdasarkan harga bahan hari ini. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `catalog` | `Catalog` | — |
| `recipe` | `RecipeDef` | — |
| `day` | `number` | — |

- **Memanggil:** `entries`, `ingredient`, `unitCostOn`
- **Dipanggil oleh:** `src/ui/KitchenPanel.ts:KitchenPanel.renderMenu`, `src/ui/KitchenPanel.ts:KitchenPanel.renderPlan`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isUnlockMet()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/RecipeSystem.ts` baris 66–79
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `condition` | `UnlockCondition` | — |
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `effectsOf`
- **Dipanggil oleh:** `src/systems/RecipeSystem.ts:refreshUnlocks`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `describeUnlock()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/RecipeSystem.ts` baris 81–94
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `condition` | `UnlockCondition` | — |

- **Memanggil:** `formatRupiah`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:tabMenu`, `src/ui/KitchenPanel.ts:KitchenPanel.renderMenu`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isDrink()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/RecipeSystem.ts` baris 99–99
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `recipe` | `RecipeDef` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/RecipeSystem.ts:sortRecipesForMenu`, `src/ui/BranchPanel.ts:openBranchPanel`, `src/ui/KitchenPanel.ts:KitchenPanel.renderMenu`, `src/ui/OnlineOrderPanel.ts:onlinePriceList`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `sortRecipesForMenu()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/RecipeSystem.ts` baris 105–118
- **Tujuan:** Urutan daftar menu untuk UI: yang sudah terbuka di atas, yang masih terkunci di bawah. Di dalam tiap kelompok: makanan dulu baru minuman (lalu urutan katalog, supaya stabil). _(dari komentar kode)_
- **Mengembalikan:** `RecipeDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `recipes` | `readonly RecipeDef[]` | — |
| `unlocked` | `Iterable<string>` | — |

- **Memanggil:** `Number`, `has`, `indexOf`, `isDrink`, `map`, `rank`, `sort`
- **Dipanggil oleh:** `src/ui/BranchPanel.ts:openBranchPanel`, `src/ui/GuidePanel.ts:tabMenu`, `src/ui/KitchenPanel.ts:KitchenPanel.renderMenu`, `src/ui/OnlineOrderPanel.ts:onlinePriceList`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `isRecipeUnlocked()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/RecipeSystem.ts` baris 120–122
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `recipeId` | `string` | — |

- **Memanggil:** `includes`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `refreshUnlocks()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/RecipeSystem.ts` baris 125–134
- **Tujuan:** Buka resep yang syaratnya sudah terpenuhi. Sekali terbuka, resep tidak terkunci lagi. _(dari komentar kode)_
- **Mengembalikan:** `RecipeDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |

- **Memanggil:** `includes`, `isUnlockMet`, `push`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.run`, `src/systems/GameActions.ts:GameActions.syncUnlocks`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `ingredientsInUse()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/RecipeSystem.ts` baris 137–141
- **Tujuan:** Bahan yang dipakai oleh minimal satu resep yang sudah terbuka. _(dari komentar kode)_
- **Mengembalikan:** `Set<string>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |

- **Memanggil:** `add`, `keys`, `recipe`
- **Dipanggil oleh:** `src/ui/ShopPanel.ts:ShopPanel.open`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/SalesSimulation.ts`

- **Class `SalesSimulation`** (baris 94–435)

### `SalesSimulation.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 106–118
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `anchors` | `CustomerAnchors` | — |
| `catalog` | `Catalog` | — |
| `types` | `readonly CustomerTypeDef[]` | — |
| `hooks` | `SimHooks` | — |
| `options` | `{ seed: string; startMinutes: number; namedVisits?: readonly NamedVisit[] }` | — |

- **Memanggil:** `filter`, `floor`, `sort`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.minutes()`

- **Jenis:** getter
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 120–122
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.isClosed()`

- **Jenis:** getter
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 124–126
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.isEnded()`

- **Jenis:** getter
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 128–130
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.seatsTotal()`

- **Jenis:** getter
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 132–134
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.seatsTaken()`

- **Jenis:** getter
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 136–138
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.advance()`

- **Jenis:** method
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 141–150
- **Tujuan:** Majukan simulasi sejumlah menit permainan. _(dari komentar kode)_
- **Mengembalikan:** `SimEvent[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `gameMinutes` | `number` | — |

- **Memanggil:** `max`, `min`, `step`
- **Dipanggil oleh:** `src/ui/DialoguePanel.ts:openDialogue (≈)`, `src/world/SalesController.ts:SalesController.update (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `SalesSimulation.step()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 152–194
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dt` | `number` | — |
| `events` | `SimEvent[]` | — |

- **Memanggil:** `arrivalChancePerMinute`, `arrivalFactor`, `chance`, `clear`, `floor`, `getState`, `leave`, `min`, `modifiersOf`, `push`, `setClock`, `shift`, `spawn`, `splice`, `updateGroup`, `walkAway`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.scare()`

- **Jenis:** method
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 201–215
- **Tujuan:** Sebagian pelanggan kabur (tantangan ODGJ, 0.18.0). Yang mengantre/baru datang bisa pergi; jika `includeSeated`, yang sedang duduk juga bisa pergi (yang sudah makan tetap membayar). Pelanggan bernama tidak ikut kabur. _(dari komentar kode)_
- **Mengembalikan:** `SimEvent[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `chance` | `number` | — |
| `includeSeated` | _(disimpulkan)_ | `false` |

- **Memanggil:** `chance`, `leave`, `push`, `walkAway`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.resolveChallenge (≈)`, `src/world/SalesController.ts:SalesController.tickChallenges (≈)`, `tests/helpers/bot.ts:runBot (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `SalesSimulation.seatedNamed()`

- **Jenis:** method
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 218–220
- **Tujuan:** Pelanggan bernama yang sedang ada di angkringan: mengantre, duduk, atau makan (untuk kenalan yang menolong). _(dari komentar kode)_
- **Mengembalikan:** `Group | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `who` | `string` | — |

- **Memanggil:** `find`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.checkRescue (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.addNamedVisit()`

- **Jenis:** method
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 223–226
- **Tujuan:** Mode debug: jadwalkan kunjungan pelanggan bernama tambahan. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `visit` | `NamedVisit` | — |

- **Memanggil:** `push`, `sort`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.debugCallNamed (≈)`, `src/world/SalesController.ts:SalesController.debugChallenge (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.hasNamedGroup()`

- **Jenis:** method
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 228–230
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `who` | `string` | — |

- **Memanggil:** `some`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.crowdHere (≈)`, `src/world/SalesController.ts:SalesController.debugCallNamed (≈)`, `src/world/SalesController.ts:SalesController.debugChallenge (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `SalesSimulation.anchorsForGuests()`

- **Jenis:** getter
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 233–235
- **Tujuan:** Tempat kosong di dekat pintu masuk (untuk tamu tantangan yang berdiri). _(dari komentar kode)_
- **Mengembalikan:** `CustomerAnchors`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.spawn()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 237–268
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Group`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `visit` | `NamedVisit | null` | `null` |

- **Memanggil:** `getState`, `jitter`, `map`, `modifiersOf`, `namedPlan`, `pick`, `planCustomer`, `push`, `reverse`, `slice`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.namedPlan()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 270–274
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `CustomerPlan`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `visit` | `NamedVisit` | — |
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `find`, `modifiersOf`, `namedById`, `planNamedCustomer`
- **Dipanggil oleh:** `src/systems/SalesSimulation.ts:SalesSimulation.spawn (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.freeSeats()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 276–287
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `SeatAnchor[] | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `count` | `number` | — |

- **Memanggil:** `filter`, `get`, `has`, `replace`, `set`, `slice`, `values`
- **Dipanggil oleh:** `src/systems/SalesSimulation.ts:SalesSimulation.tryTakeSeats (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.tryTakeSeats()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 289–303
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |

- **Memanggil:** `add`, `filter`, `forEach`, `freeSeats`, `max`, `push`
- **Dipanggil oleh:** `src/systems/SalesSimulation.ts:SalesSimulation.updateGroup (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.updateGroup()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 305–385
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |
| `dt` | `number` | — |
| `events` | `SimEvent[]` | — |

- **Memanggil:** `abs`, `effectsOf`, `every`, `floor`, `forEach`, `getState`, `jitter`, `leave`, `max`, `min`, `moveMember`, `order`, `push`, `range`, `reduce`, `tryTakeSeats`, `walkAway`
- **Dipanggil oleh:** `src/systems/SalesSimulation.ts:SalesSimulation.step (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SalesSimulation.leave()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 387–400
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `Group` | — |
| `emote` | `Emote` | — |

- **Memanggil:** `delete`, `filter`, `forEach`, `reverse`
- **Dipanggil oleh:** `src/systems/SalesSimulation.ts:SalesSimulation.scare (≈)`, `src/systems/SalesSimulation.ts:SalesSimulation.step (≈)`, `src/systems/SalesSimulation.ts:SalesSimulation.updateGroup (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `SalesSimulation.moveMember()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 402–434
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `m` | `Member` | — |
| `dt` | `number` | — |

- **Memanggil:** `abs`, `find`, `hypot`, `shift`
- **Dipanggil oleh:** `src/systems/SalesSimulation.ts:SalesSimulation.updateGroup (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `jitter()`

- **Jenis:** function
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 438–443
- **Tujuan:** Geser sedikit titik berdiri anggota rombongan agar tidak bertumpuk. _(dari komentar kode)_
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `Point` | — |
| `index` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/SalesSimulation.ts:SalesSimulation.spawn`, `src/systems/SalesSimulation.ts:SalesSimulation.updateGroup`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `modifiersOf()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/SalesSimulation.ts` baris 446–457
- **Tujuan:** Pengubah permintaan dari iklan hari ini & loyalitas pemain. _(dari komentar kode)_
- **Mengembalikan:** `DemandModifiers`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `activeAdEffect`, `dayDemand`, `effectsOf`
- **Dipanggil oleh:** `src/systems/SalesSimulation.ts:SalesSimulation.namedPlan`, `src/systems/SalesSimulation.ts:SalesSimulation.spawn`, `src/systems/SalesSimulation.ts:SalesSimulation.step`, `src/ui/PromoPanel.ts:expectedCustomers`, `tests/helpers/bot.ts:runBot`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/systems/SalesSystem.ts`

### `resolveOrder()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/SalesSystem.ts` baris 37–107
- **Tujuan:** Tentukan hasil pesanan berdasarkan stok produk matang saat ini (tanpa mengubah state): produk habis → coba ganti dengan produk sekategori yang tersedia & terjangkau, atau batal sebagian; jika tidak ada sama sekali pelanggan pergi kecewa. _(dari komentar kode)_
- **Mengembalikan:** `OrderOutcome`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |
| `plan` | `CustomerPlan` | — |
| `rng` | `SeededRandom` | — |
| `waitedMinutes` | _(disimpulkan)_ | `0` |

- **Memanggil:** `chance`, `clamp`, `effectsOf`, `entries`, `filter`, `get`, `map`, `max`, `overpricePenalty`, `pick`, `price`, `push`, `recipe`, `reduce`, `salePriceOf`, `set`, `take`, `totalQty`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.serveCustomer`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `applySale()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/SalesSystem.ts` baris 113–137
- **Tujuan:** Terapkan penjualan ke draft state: kurangi stok produk (FEFO), tambah uang, catat ke buku harian. Melempar error jika stok ternyata tidak cukup (state tidak berubah). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `outcome` | `OrderOutcome` | — |

- **Memanggil:** `consumeStock`, `totalQty`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.serveCustomer`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `applyWalkAway()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/SalesSystem.ts` baris 140–147
- **Tujuan:** Catat rombongan yang pergi karena tidak dapat tempat / menunggu terlalu lama. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `wants` | `readonly string[]` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.customerWalkedAway`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/SaveSystem.ts`

- **Class `SaveError`** (baris 35–40) `extends Error`
- **Class `SaveSystem`** (baris 174–296)
- **Class `MemoryStorage`** (baris 299–310) `implements StorageLike` — Penyimpanan di memori (cadangan jika LocalStorage tidak tersedia, juga untuk test).

### `SaveError.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/systems/SaveSystem.ts` baris 36–39
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `message` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MIGRATIONS.1()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 47–59
- **Tujuan:** v1 (Stage 1): hanya pemain, kalender, cuaca, fase → tambahkan inventaris, resep, buku harian, statistik, pengaturan. _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | _(disimpulkan)_ | — |

- **Memanggil:** `createEmptyLedger`, `createInitialState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MIGRATIONS.2()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 61–72
- **Tujuan:** v2 (Stage 2) → v3 (Stage 3): buku harian & statistik penjualan. _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | _(disimpulkan)_ | — |

- **Memanggil:** `createEmptyLedger`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MIGRATIONS.3()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 74–86
- **Tujuan:** v3 (Stage 3) → v4 (Stage 4): loyalitas, iklan & biaya di buku harian, laporan & riwayat. _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | _(disimpulkan)_ | — |

- **Memanggil:** `createEmptyLedger`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MIGRATIONS.4()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 88–100
- **Tujuan:** v4 (Stage 4) → v5 (Stage 5): upgrade, harga jual, status utang/bangkrut. _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | _(disimpulkan)_ | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MIGRATIONS.5()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 102–102
- **Tujuan:** v5 (Stage 5) → v6 (Stage 6): tutorial. Pemain lama dianggap sudah paham → tutorial selesai. _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | _(disimpulkan)_ | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MIGRATIONS.7()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 104–113
- **Tujuan:** v7 → v8: pindah lokasi saat persiapan. _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | _(disimpulkan)_ | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MIGRATIONS.9()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 115–115
- **Tujuan:** v9 → v10 (0.13.0): pesanan online. Pemain lama belum memilih cara mengantar. _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | _(disimpulkan)_ | — |

- **Memanggil:** `createOnlineState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MIGRATIONS.10()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 117–117
- **Tujuan:** v10 → v11 (0.13.3): sakelar pesanan online & harga khusus online. _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | _(disimpulkan)_ | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MIGRATIONS.11()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 119–119
- **Tujuan:** v11 → v12 (0.14.0): cabang angkringan. _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | _(disimpulkan)_ | — |

- **Memanggil:** `createBranchesState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MIGRATIONS.12()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 121–121
- **Tujuan:** v12 → v13 (0.18.0): tantangan kampung (kucing liar, ODGJ, ormas) & kenalan nakes/polisi. _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | _(disimpulkan)_ | — |

- **Memanggil:** `createChallengeState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MIGRATIONS.13()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 123–123
- **Tujuan:** v13 → v14 (0.22.0): obrolan warga acak (riwayat & ingatan, tanpa efek ekonomi). _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | _(disimpulkan)_ | — |

- **Memanggil:** `createNpcSocialState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MIGRATIONS.8()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 125–128
- **Tujuan:** v8 → v9 (0.12.0): cerita kampung. Save lama memulai cerita dari hari saat ini (tanpa banjir kabar lama). _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | _(disimpulkan)_ | — |

- **Memanggil:** `createStoryState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MIGRATIONS.6()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 130–146
- **Tujuan:** v6 → v7: lokasi, event harian, bank, pencapaian. _(dari komentar kode)_
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | _(disimpulkan)_ | — |

- **Memanggil:** `createEmptyBank`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `migrateSave()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/SaveSystem.ts` baris 149–164
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GameState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** `isInteger`, `migrate`, `tr`
- **Dipanggil oleh:** `src/systems/SaveSystem.ts:SaveSystem.importText`, `src/systems/SaveSystem.ts:SaveSystem.load`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `sealIntact()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/SaveSystem.ts` baris 167–172
- **Tujuan:** Segel cocok dengan isi state? Save lama tanpa segel dianggap utuh. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |

- **Memanggil:** `exec`, `indexOf`, `quickSeal`, `slice`, `test`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:scoreFromSave`, `src/systems/SaveSystem.ts:SaveSystem.load`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SaveSystem.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/systems/SaveSystem.ts` baris 175–178
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `storage` | `StorageLike` | — |
| `catalog` | `Catalog` | `CATALOG` |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SaveSystem.serialize()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 180–183
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `now` | _(disimpulkan)_ | `new Date()` |

- **Memanggil:** `quickSeal`, `stringify`, `toISOString`
- **Dipanggil oleh:** `src/systems/SaveSystem.ts:SaveSystem.save (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SaveSystem.save()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 186–193
- **Tujuan:** Simpan state. Mengembalikan false jika penyimpanan browser menolak (penuh / diblokir). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `serialize`, `setItem`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SaveSystem.hasSave()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 195–201
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SaveSystem.load()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 204–227
- **Tujuan:** Muat & migrasi save. Null jika belum ada; SaveError jika rusak. _(dari komentar kode)_
- **Mengembalikan:** `GameState | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`, `migrateSave`, `parse`, `sealIntact`, `tr`, `validateState`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SaveSystem.summary()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 229–240
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `SaveSummary | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`, `parse`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SaveSystem.exportText()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 243–249
- **Tujuan:** Teks save mentah (untuk sinkron akun). _(dari komentar kode)_
- **Mengembalikan:** `string | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.localTampered (≈)`, `src/cloud/CloudSync.ts:CloudSync.reconcile (≈)`, `src/cloud/CloudSync.ts:CloudSync.setUsername (≈)`, `src/cloud/CloudSync.ts:CloudSync.upload (≈)`, `src/systems/SaveSystem.ts:SaveSystem.importText (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `SaveSystem.summarize()`

- **Jenis:** method (static)
- **Lokasi:** `src/systems/SaveSystem.ts` baris 252–261
- **Tujuan:** Ringkasan dari teks save mana pun (mis. save di akun). _(dari komentar kode)_
- **Mengembalikan:** `SaveSummary | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |

- **Memanggil:** `parse`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.reconcile (≈)`, `src/cloud/CloudSync.ts:CloudSync.upload (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SaveSystem.importText()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 264–276
- **Tujuan:** Ganti save di perangkat dengan teks lain (divalidasi dulu; save lama dicadangkan). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |

- **Memanggil:** `exportText`, `migrateSave`, `parse`, `setItem`, `tr`, `validateState`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.useCloud (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SaveSystem.quarantine()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 279–287
- **Tujuan:** Simpan salinan data rusak lalu hapus, agar pemain bisa mulai lagi tanpa kehilangan bukti. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`, `removeItem`, `setItem`
- **Dipanggil oleh:** `src/scenes/MainMenuScene.ts:MainMenuScene.startGame (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SaveSystem.clear()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 289–295
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `removeItem`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MemoryStorage.getItem()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 301–303
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** `server/ads/dashboard/src/api.ts:getSession (≈)`, `server/ads/dashboard/src/i18n.ts:detect (≈)`, `src/ads/AdAnalytics.ts:AdAnalytics.constructor (≈)`, `src/ads/AdCache.ts:AdCache.load (≈)`, `src/ads/AdManager.ts:localStorageOrNull (≈)`, `src/analytics/analytics.ts:analyticsEnabled (≈)`, `src/audio/AudioSettings.ts:loadAudioSettings (≈)`, `src/cloud/CloudSync.ts:CloudSync.constructor (≈)`, `src/config/graphicsSettings.ts:loadQuality (≈)`, `src/config/motionSettings.ts:MOTION.init (≈)`, `src/config/uiSettings.ts:load (≈)`, `src/i18n/i18n.ts:detectLanguage (≈)`, `src/systems/SaveSystem.ts:SaveSystem.exportText (≈)`, `src/systems/SaveSystem.ts:SaveSystem.hasSave (≈)`, `src/systems/SaveSystem.ts:SaveSystem.load (≈)`, `src/systems/SaveSystem.ts:SaveSystem.quarantine (≈)`, `src/systems/SaveSystem.ts:SaveSystem.summary (≈)`, `src/ui/ChangelogPanel.ts:lastSeenVersion (≈)`, `src/ui/StockBoard.ts:readCollapsed (≈)`, `tools/map-editor/src/main.ts:storage.get (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `MemoryStorage.setItem()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 304–306
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |
| `value` | `string` | — |

- **Memanggil:** `set`
- **Dipanggil oleh:** `server/ads/dashboard/src/api.ts:login (≈)`, `server/ads/dashboard/src/i18n.ts:setLang (≈)`, `src/ads/AdAnalytics.ts:AdAnalytics.push (≈)`, `src/ads/AdAnalytics.ts:AdAnalytics.requeue (≈)`, `src/ads/AdCache.ts:AdCache.persist (≈)`, `src/analytics/analytics.ts:setAnalyticsEnabled (≈)`, `src/audio/AudioSettings.ts:saveAudioSettings (≈)`, `src/cloud/CloudSync.ts:CloudSync.load (≈)`, `src/config/graphicsSettings.ts:saveQuality (≈)`, `src/config/motionSettings.ts:MOTION.set (≈)`, `src/config/uiSettings.ts:UI_SETTINGS.setAutoScroll (≈)`, `src/i18n/i18n.ts:storeLanguage (≈)`, `src/systems/SaveSystem.ts:SaveSystem.importText (≈)`, `src/systems/SaveSystem.ts:SaveSystem.quarantine (≈)`, `src/systems/SaveSystem.ts:SaveSystem.save (≈)`, `src/systems/SaveSystem.ts:detectStorage (≈)`, `src/ui/ChangelogPanel.ts:markChangelogSeen (≈)`, `src/ui/StockBoard.ts:StockBoard.setCollapsed (≈)`, `tools/map-editor/src/main.ts:storage.set (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `MemoryStorage.removeItem()`

- **Jenis:** method
- **Lokasi:** `src/systems/SaveSystem.ts` baris 307–309
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |

- **Memanggil:** `delete`
- **Dipanggil oleh:** `server/ads/dashboard/src/api.ts:clearSession (≈)`, `server/ads/dashboard/src/api.ts:getSession (≈)`, `src/ads/AdAnalytics.ts:AdAnalytics.drain (≈)`, `src/cloud/CloudSync.ts:CloudSync.load (≈)`, `src/systems/SaveSystem.ts:SaveSystem.clear (≈)`, `src/systems/SaveSystem.ts:SaveSystem.quarantine (≈)`, `src/systems/SaveSystem.ts:detectStorage (≈)`, `tools/map-editor/src/main.ts:storage.remove (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `detectStorage()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/SaveSystem.ts` baris 313–323
- **Tujuan:** LocalStorage jika bisa dipakai; jika tidak (mode privat / iframe terbatas), memori sementara. _(dari komentar kode)_
- **Mengembalikan:** `{ storage: StorageLike; persistent: boolean }`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `removeItem`, `setItem`
- **Dipanggil oleh:** `src/core/GameContext.ts:GameContext.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/StorageSystem.ts`

### `discardIngredient()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorageSystem.ts` baris 18–30
- **Tujuan:** Buang/kurangi stok bahan di gudang (yang paling cepat basi dibuang lebih dulu) untuk memberi ruang bahan lain. Tidak ada pengembalian uang. Tidak bisa saat evaluasi. _(dari komentar kode)_
- **Mengembalikan:** `DiscardResult`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `catalog` | `Catalog` | — |
| `ingredientId` | `string` | — |
| `qty` | `number` | — |

- **Memanggil:** `consumeStock`, `ingredient`, `isInteger`, `min`, `round`, `sort`, `totalQty`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.discardIngredient`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `recipesUsing()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorageSystem.ts` baris 33–35
- **Tujuan:** Resep terbuka yang memakai bahan ini (untuk info gudang). _(dari komentar kode)_
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `catalog` | `Catalog` | — |
| `ingredientId` | `string` | — |

- **Memanggil:** `filter`, `map`, `recipe`
- **Dipanggil oleh:** `src/ui/StoragePanel.ts:StoragePanel.row`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/StorySystem.ts`

### `storyHearts()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 41–43
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `points` | `number` | — |

- **Memanggil:** `filter`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:namedHearts`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `namedHearts()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 46–49
- **Tujuan:** Hati pelanggan bernama (tokoh cerita atau kenalan nakes/polisi) untuk ditampilkan, 0–5. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `who` | `string` | — |

- **Memanggil:** `isAlly`, `storyHearts`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.showEnding`, `src/world/SalesController.ts:SalesController.talk`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `storyDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 58–60
- **Tujuan:** Hari cerita (1 = hari cerita dimulai). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `day` | _(disimpulkan)_ | `state.calendar.day` |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/StorySystem.ts:chapterMet`, `src/systems/StorySystem.ts:pendingNews`, `src/systems/StorySystem.ts:planVisits`, `src/ui/DebugPanel.ts:openDebugPanel`, `src/ui/StoryPanel.ts:openStoryPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `newsRecord()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 62–64
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `NewsRecord | undefined`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `id` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isHeard()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 67–70
- **Tujuan:** Sudah didengar = dibaca atau diringkas. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `id` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/StorySystem.ts:chapterMet`, `src/systems/StorySystem.ts:currentAct`, `src/systems/StorySystem.ts:decisionAvailable`, `src/systems/StorySystem.ts:pendingNews`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `relationOf()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 72–74
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `RelationState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `who` | `NamedId` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/StorySystem.ts:canTalkToday`, `src/systems/StorySystem.ts:chapterMet`, `src/systems/StorySystem.ts:choiceBlocker`, `src/systems/StorySystem.ts:endingFor`, `src/systems/StorySystem.ts:pendingNews`, `src/systems/StorySystem.ts:talkContent`, `src/ui/StoryPanel.ts:openStoryPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `ensureRelation()`

- **Jenis:** function
- **Lokasi:** `src/systems/StorySystem.ts` baris 76–78
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `RelationState`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `who` | `NamedId` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/StorySystem.ts:addPoints`, `src/systems/StorySystem.ts:applyChoice`, `src/systems/StorySystem.ts:applyTalk`, `src/systems/StorySystem.ts:namedArrived`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `stageForPoints()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 80–86
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `RelationStage`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `points` | `number` | — |

- **Memanggil:** `forEach`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:addPoints`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `addPoints()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 89–98
- **Tujuan:** Tambah/kurangi poin. Tahap tidak pernah turun karena poin. Mengembalikan tahap baru jika naik. _(dari komentar kode)_
- **Mengembalikan:** `RelationStage | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `who` | `NamedId` | — |
| `delta` | `number` | — |

- **Memanggil:** `ensureRelation`, `max`, `stageForPoints`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:applyNamedService`, `src/systems/StorySystem.ts:applyNamedWalkAway`, `src/systems/StorySystem.ts:applyTalk`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `currentAct()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 101–106
- **Tujuan:** Babak 1–4 dari kabar penting yang sudah didengar & keputusan. _(dari komentar kode)_
- **Mengembalikan:** `1 | 2 | 3 | 4`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `isHeard`
- **Dipanggil oleh:** `src/ui/StoryPanel.ts:openStoryPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `pendingNews()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 118–128
- **Tujuan:** Kabar yang siap disampaikan hari ini (belum pernah diterima, hari & syarat terpenuhi). _(dari komentar kode)_
- **Mengembalikan:** `NewsDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `every`, `filter`, `isHeard`, `relationOf`, `storyDay`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:planVisits`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `receiveNews()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 131–134
- **Tujuan:** Kabar diterima (masuk log sebagai belum dibaca). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `id` | `string` | — |

- **Memanggil:** `newsById`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:applyTalk`, `src/systems/StorySystem.ts:namedArrived`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `readNews()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 137–143
- **Tujuan:** Tandai kabar dibaca. Mengembalikan true jika kabar ini membuka keputusan. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `id` | `string` | — |

- **Memanggil:** `newsById`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.readNews`, `src/systems/StorySystem.ts:applyTalk`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `unreadNews()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 145–147
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `NewsDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `filter`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:unreadImportant`, `src/ui/DaySummary.ts:storyReminder`, `src/ui/HUD.ts:HUD.render`, `src/ui/StoryPanel.ts:openStoryPanel`, `src/ui/StoryPanel.ts:storyBadgeCount`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `unreadImportant()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 149–151
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `NewsDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `filter`, `unreadNews`
- **Dipanggil oleh:** `src/ui/DaySummary.ts:storyReminder`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `newsLog()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 154–158
- **Tujuan:** Kabar yang sudah diterima, terbaru dulu (belum dibaca paling atas). _(dari komentar kode)_
- **Mengembalikan:** `{ def: NewsDef; rec: NewsRecord }[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `Number`, `filter`, `map`, `sort`
- **Dipanggil oleh:** `src/ui/StoryPanel.ts:openStoryPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `summarizeStale()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 161–170
- **Tujuan:** Kabar yang lewat 5 hari tanpa dibaca menjadi ringkasan. Mengembalikan id yang diringkas. _(dari komentar kode)_
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `entries`, `push`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:refreshStory`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `planVisits()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 187–199
- **Tujuan:** Jadwal kunjungan pelanggan bernama hari ini (deterministik per hari). Pembicara kabar yang siap pasti mampir; yang lain mampir sesuai peluang. Maksimal satu kabar per pembicara per hari. _(dari komentar kode)_
- **Mengembalikan:** `NamedVisit[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `find`, `next`, `pendingNews`, `push`, `range`, `round`, `sort`, `storyDay`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.createSim`, `tests/story.test.ts:attentiveDay`, `tests/story.test.ts:neglectfulDay`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `namedArrived()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 202–207
- **Tujuan:** Pelanggan bernama tiba: kabar yang dibawa masuk log. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `visit` | `NamedVisit` | — |

- **Memanggil:** `ensureRelation`, `isAlly`, `receiveNews`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.storyArrive`, `tests/story.test.ts:attentiveDay`, `tests/story.test.ts:neglectfulDay`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `canTalkToday()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 209–211
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `who` | `NamedId` | — |

- **Memanggil:** `relationOf`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talkMark`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `talkContent()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 221–228
- **Tujuan:** Isi obrolan saat gelembung diketuk: kabar belum dibaca dari pembicara ini, atau obrolan ringan. _(dari komentar kode)_
- **Mengembalikan:** `TalkContent`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `who` | `NamedId` | — |

- **Memanggil:** `find`, `namedById`, `relationOf`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.talk`, `src/world/SalesController.ts:SalesController.talkMark`, `tests/story.test.ts:attentiveDay`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `applyTalk()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 236–251
- **Tujuan:** Selesai mengobrol: kabar dibaca, +1 poin (sekali sehari per pelanggan). _(dari komentar kode)_
- **Mengembalikan:** `TalkResult`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `who` | `NamedId` | — |
| `newsId` | `string | null` | — |

- **Memanggil:** `addPoints`, `ensureRelation`, `namedById`, `readNews`, `receiveNews`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.storyTalk`, `tests/story.test.ts:attentiveDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `applyNamedService()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 254–262
- **Tujuan:** Pelanggan bernama dilayani: puas (+1) dan menu favorit tersedia (+1). _(dari komentar kode)_
- **Mengembalikan:** `RelationStage | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `who` | `NamedId` | — |
| `satisfaction` | `number` | — |
| `soldIds` | `readonly string[]` | — |

- **Memanggil:** `addPoints`, `includes`, `isAlly`, `namedById`, `some`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.serveCustomer`, `tests/story.test.ts:attentiveDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `applyNamedWalkAway()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 265–269
- **Tujuan:** Pelanggan bernama pergi tanpa dilayani. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `who` | `NamedId` | — |

- **Memanggil:** `addPoints`, `isAlly`, `namedById`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.customerWalkedAway`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `chapterMet()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 274–296
- **Tujuan:** Syarat tiap bab (selain bab 1 yang terbuka sejak awal). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `id` | `number` | — |

- **Memanggil:** `has`, `isHeard`, `relationOf`, `storyDay`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:refreshStory`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isChapterOpen()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 298–300
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `id` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/StorySystem.ts:endingFor`, `src/systems/StorySystem.ts:markChapterSeen`, `src/systems/StorySystem.ts:refreshStory`, `src/systems/StorySystem.ts:unseenChapters`, `src/ui/StoryPanel.ts:openStoryPanel`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `unseenChapters()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 302–304
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `filter`, `includes`, `isChapterOpen`, `map`
- **Dipanggil oleh:** `src/ui/StoryPanel.ts:openStoryPanel`, `src/ui/StoryPanel.ts:storyBadgeCount`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `decisionAvailable()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 308–310
- **Tujuan:** ---------- keputusan & akhir ---------- _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `isHeard`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:applyChoice`, `src/ui/DaySummary.ts:storyReminder`, `src/ui/StoryPanel.ts:openStoryPanel`, `src/ui/StoryPanel.ts:storyBadgeCount`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `choiceBlocker()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 312–326
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `id` | `ChoiceId` | — |

- **Memanggil:** `floor`, `formatRupiah`, `reduce`, `relationOf`, `tr`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:applyChoice`, `src/ui/StoryPanel.ts:openStoryPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `clampPop()`

- **Jenis:** function
- **Lokasi:** `src/systems/StorySystem.ts` baris 328–328
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `number` | — |

- **Memanggil:** `max`, `min`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:applyChoice`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `applyChoice()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 331–362
- **Tujuan:** Terapkan keputusan hari ke-43. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `id` | `ChoiceId` | — |
| `coffeeIds` | `readonly string[]` | `['kopi_susu', 'es_kopi_susu', 'kopi_joss']` |

- **Memanggil:** `choiceBlocker`, `clampPop`, `decisionAvailable`, `ensureRelation`, `includes`, `min`, `push`, `tr`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.chooseEnding`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `endingFor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 365–371
- **Tujuan:** Akhir yang dicapai dari keputusan, bab buku, dan hubungan. _(dari komentar kode)_
- **Mengembalikan:** `EndingId | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `every`, `isChapterOpen`, `relationOf`
- **Dipanggil oleh:** `src/systems/StorySystem.ts:refreshStory`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `refreshStory()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 382–397
- **Tujuan:** Dipanggil setelah setiap aksi: bab terbuka, ringkasan 5 hari, dan akhir cerita. _(dari komentar kode)_
- **Mengembalikan:** `StoryUpdate`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |

- **Memanggil:** `chapterMet`, `endingFor`, `isChapterOpen`, `push`, `summarizeStale`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.run`, `tests/story.test.ts:attentiveDay`, `tests/story.test.ts:neglectfulDay`, `tests/story.test.ts:nextDay`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `markChapterSeen()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/StorySystem.ts` baris 399–401
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `id` | `number` | — |

- **Memanggil:** `includes`, `isChapterOpen`, `push`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.markChapterSeen`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/TutorialSystem.ts`

### `hasIngredients()`

- **Jenis:** function
- **Lokasi:** `src/systems/TutorialSystem.ts` baris 16–16
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Readonly<GameState>` | — |

- **Memanggil:** `some`, `totalQty`, `values`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `hasProducts()`

- **Jenis:** function
- **Lokasi:** `src/systems/TutorialSystem.ts` baris 17–17
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Readonly<GameState>` | — |

- **Memanggil:** `some`, `totalQty`, `values`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `advanceTutorial()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/TutorialSystem.ts` baris 53–57
- **Tujuan:** Langkah tutorial setelah memeriksa state (melompati langkah yang sudah terpenuhi). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `Readonly<GameState>` | — |

- **Memanggil:** `done`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.updateTutorial`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/UpgradeSystem.ts`

### `parseUpgrades()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/UpgradeSystem.ts` baris 78–91
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `UpgradeDef[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** `add`, `has`, `isArray`, `isInteger`, `map`, `some`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `upgradeById()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/UpgradeSystem.ts` baris 95–99
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `UpgradeDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `find`, `tr`
- **Dipanggil oleh:** `src/systems/UpgradeSystem.ts:buyUpgrade`, `src/systems/UpgradeSystem.ts:totalEffects`, `src/systems/UpgradeSystem.ts:upgradeBlockers`, `src/ui/GuidePanel.ts:upgradeRequirement`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `totalEffects()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/UpgradeSystem.ts` baris 106–121
- **Tujuan:** Jumlahkan efek semua upgrade yang dimiliki (urutan pembelian menentukan varian yang menang). _(dari komentar kode)_
- **Mengembalikan:** `TotalEffects`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `owned` | `readonly string[]` | — |

- **Memanggil:** `assign`, `max`, `min`, `upgradeById`
- **Dipanggil oleh:** `src/systems/UpgradeSystem.ts:effectsOf`, `src/world/SalesController.ts:SalesController.constructor`, `src/world/SalesController.ts:SalesController.refreshLife`, `src/world/WorldBuilder.ts:buildWorld`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `effectsOf()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/UpgradeSystem.ts` baris 123–123
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `TotalEffects`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |

- **Memanggil:** `totalEffects`
- **Dipanggil oleh:** `src/systems/BankSystem.ts:loanLimit`, `src/systems/BranchOnlineSystem.ts:mainOption`, `src/systems/BranchSystem.ts:canOpenBranch`, `src/systems/ChallengeEventSystem.ts:hasPetCat`, `src/systems/CookingSystem.ts:maxPortionsPerOrder`, `src/systems/CookingSystem.ts:prepareProducts`, `src/systems/CourierSystem.ts:hotMinutes`, `src/systems/DemandSystem.ts:planCustomer`, `src/systems/EconomySystem.ts:applyPurchase`, `src/systems/EconomySystem.ts:storageCapacity`, `src/systems/OnlineOrderSystem.ts:dailyLimit`, `src/systems/OnlineOrderSystem.ts:dispatchCourier`, `src/systems/OnlineOrderSystem.ts:tickOnline`, `src/systems/RecipeSystem.ts:isUnlockMet`, `src/systems/SalesSimulation.ts:SalesSimulation.updateGroup`, `src/systems/SalesSimulation.ts:modifiersOf`, `src/systems/SalesSystem.ts:resolveOrder`, `src/ui/UpgradePanel.ts:UpgradePanel.render`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `upgradeBlockers()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/UpgradeSystem.ts` baris 126–134
- **Tujuan:** Alasan upgrade belum bisa dibeli (kosong = bisa). _(dari komentar kode)_
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `state` | `Readonly<GameState>` | — |
| `u` | `UpgradeDef` | — |

- **Memanggil:** `formatRupiah`, `includes`, `push`, `tr`, `upgradeById`
- **Dipanggil oleh:** `src/systems/UpgradeSystem.ts:buyUpgrade`, `src/ui/UpgradePanel.ts:UpgradePanel.render`, `tests/helpers/bot.ts:runBot`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `buyUpgrade()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/UpgradeSystem.ts` baris 136–145
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `UpgradeDef`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `draft` | `GameState` | — |
| `id` | `string` | — |

- **Memanggil:** `join`, `push`, `tr`, `upgradeBlockers`, `upgradeById`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.buyUpgrade`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `describeEffects()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/UpgradeSystem.ts` baris 148–172
- **Tujuan:** Ringkas efek upgrade untuk ditampilkan. _(dari komentar kode)_
- **Mengembalikan:** `string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `e` | `UpgradeEffects` | — |

- **Memanggil:** `push`, `round`, `tr`
- **Dipanggil oleh:** `src/ui/GuidePanel.ts:tabCuaca`, `src/ui/GuidePanel.ts:tabUpgrade`, `src/ui/UpgradePanel.ts:UpgradePanel.render`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/systems/WeatherSystem.ts`

### `weatherForDay()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/WeatherSystem.ts` baris 35–40
- **Tujuan:** Cuaca hari tertentu (deterministik per hari; Hari 1 selalu cerah). Hujan cenderung beruntun. _(dari komentar kode)_
- **Mengembalikan:** `WeatherKind`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `day` | `number` | — |
| `yesterday` | `WeatherKind` | — |

- **Memanggil:** `chance`, `weightedPick`
- **Dipanggil oleh:** `src/systems/GameActions.ts:GameActions.startNextDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/life/NavGrid.ts`

- **Class `NavGrid`** (baris 29–190)
- **Class `MinHeap`** (baris 200–242)

### `NavGrid.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 36–51
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `width` | `number` | — |
| `height` | `number` | — |
| `blocked` | `Uint8Array` | — |
| `zones` | `Record<ZoneId, Uint8Array>` | — |
| `home` | `Point` | — |
| `cart` | `Point` | — |

- **Memanggil:** `listOf`, `round`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `NavGrid.cellAt()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 53–58
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `Point` | — |

- **Memanggil:** `floor`
- **Dipanggil oleh:** `src/systems/life/NavGrid.ts:NavGrid.clearLine (≈)`, `src/systems/life/NavGrid.ts:NavGrid.findPath (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `NavGrid.center()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 60–62
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cell` | `number` | — |

- **Memanggil:** `floor`
- **Dipanggil oleh:** `src/systems/life/NavGrid.ts:NavGrid.clearLine (≈)`, `src/systems/life/NavGrid.ts:NavGrid.findPath (≈)`, `src/systems/life/NavGrid.ts:NavGrid.nearest (≈)`, `src/systems/life/NavGrid.ts:NavGrid.randomPoint (≈)`, `src/world/LifeLayer.ts:LifeLayer.drawDebug (≈)`, `tools/map-editor/src/viewport.ts:Viewport.drawZones (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `NavGrid.inZone()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 64–66
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cell` | `number` | — |
| `zone` | `ZoneId` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/life/NavGrid.ts:NavGrid.clearLine (≈)`, `src/systems/life/NavGrid.ts:NavGrid.findPath (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `NavGrid.zoneSize()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 69–71
- **Tujuan:** Jumlah sel di zona (0 = zona tidak tersedia di peta ini). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `zone` | `ZoneId` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.lifeState (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `NavGrid.zoneCells()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 73–75
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `readonly number[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `zone` | `ZoneId` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/LifeLayer.ts:LifeLayer.drawDebug (≈)`, `tools/map-editor/src/viewport.ts:Viewport.drawZones (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `NavGrid.nearest()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 78–90
- **Tujuan:** Titik zona terdekat dari `p` (dibulatkan ke tengah sel), atau null jika zona kosong. _(dari komentar kode)_
- **Mengembalikan:** `Point | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `Point` | — |
| `zone` | `ZoneId` | — |

- **Memanggil:** `center`
- **Dipanggil oleh:** `server/ads/dashboard/src/chart.ts:lineChart (≈)`, `src/systems/life/NavGrid.ts:NavGrid.findPath (≈)`, `src/systems/life/PetBrain.ts:PetBrain.alert (≈)`, `src/systems/life/PetBrain.ts:PetBrain.constructor (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.constructor (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.notifyOrder (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.notifyTalk (≈)`, `src/systems/life/stations.ts:stationAt (≈)`, `src/systems/life/stations.ts:vendorStations (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `NavGrid.randomPoint()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 93–102
- **Tujuan:** Titik acak di zona, opsional dalam radius dari `near`. _(dari komentar kode)_
- **Mengembalikan:** `Point | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `zone` | `ZoneId` | — |
| `rng` | `SeededRandom` | — |
| `near?` | `Point` | — |
| `radius` | _(disimpulkan)_ | `Infinity` |

- **Memanggil:** `center`, `filter`, `hypot`, `pick`
- **Dipanggil oleh:** `src/systems/life/PetBrain.ts:PetBrain.choose (≈)`, `src/systems/life/PetBrain.ts:PetBrain.constructor (≈)`, `src/systems/life/PetBrain.ts:PetBrain.nearSeat (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.idle (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `NavGrid.findPath()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 108–165
- **Tujuan:** Jalur A* 8 arah di dalam zona (tanpa memotong sudut terhalang), lalu dirapikan dengan garis pandang. Mengembalikan titik-titik setelah `from` sampai `to` (berakhir tepat di tengah sel tujuan), atau null. _(dari komentar kode)_
- **Mengembalikan:** `Point[] | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `from` | `Point` | — |
| `to` | `Point` | — |
| `zone` | `ZoneId` | — |

- **Memanggil:** `abs`, `cellAt`, `center`, `fill`, `floor`, `h`, `inZone`, `map`, `max`, `min`, `nearest`, `pop`, `push`, `reverse`, `smooth`
- **Dipanggil oleh:** `src/systems/life/PetBrain.ts:PetBrain.alert (≈)`, `src/systems/life/PetBrain.ts:PetBrain.go (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.start (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `NavGrid.smooth()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 168–178
- **Tujuan:** Buang titik antara yang bisa dilewati lurus (garis pandang di dalam zona). _(dari komentar kode)_
- **Mengembalikan:** `number[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `start` | `number` | — |
| `cells` | `number[]` | — |
| `zone` | `ZoneId` | — |

- **Memanggil:** `clearLine`, `push`
- **Dipanggil oleh:** `src/systems/life/NavGrid.ts:NavGrid.findPath (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `NavGrid.clearLine()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 180–189
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `number` | — |
| `b` | `number` | — |
| `zone` | `ZoneId` | — |

- **Memanggil:** `ceil`, `cellAt`, `center`, `hypot`, `inZone`
- **Dipanggil oleh:** `src/systems/life/NavGrid.ts:NavGrid.smooth (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `listOf()`

- **Jenis:** function
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 192–198
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mask` | `Uint8Array` | — |

- **Memanggil:** `forEach`, `push`
- **Dipanggil oleh:** `src/systems/life/NavGrid.ts:NavGrid.constructor`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `MinHeap.size()`

- **Jenis:** getter
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 203–205
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MinHeap.push()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 206–216
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `item` | `number` | — |
| `key` | `number` | — |

- **Memanggil:** `push`, `swap`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MinHeap.pop()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 217–237
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `pop`, `swap`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `MinHeap.swap()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 238–241
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `number` | — |
| `b` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/life/NavGrid.ts:MinHeap.pop (≈)`, `src/systems/life/NavGrid.ts:MinHeap.push (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `distToSegment()`

- **Jenis:** function
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 244–250
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `Point` | — |
| `a` | `Point` | — |
| `b` | `Point` | — |

- **Memanggil:** `hypot`, `max`, `min`
- **Dipanggil oleh:** `src/systems/life/NavGrid.ts:buildNavGrid`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `stallPoints()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 253–260
- **Tujuan:** Titik tengah gerobak & titik awal penjual pada peta (fallback ke fokus kamera). _(dari komentar kode)_
- **Mengembalikan:** `{ cart: Point; home: Point }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `MapData` | — |

- **Memanggil:** `find`, `objectType`
- **Dipanggil oleh:** `src/systems/life/NavGrid.ts:buildNavGrid`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `occludedFraction()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 280–296
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `Point` | — |
| `occluders` | `readonly Occluder[]` | — |

- **Memanggil:** `max`, `min`, `tileToWorld`
- **Dipanggil oleh:** `src/systems/life/NavGrid.ts:buildNavGrid`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `buildNavGrid()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 299–391
- **Tujuan:** Bangun grid navigasi untuk peta + upgrade yang dimiliki (objek upgrade ikut menghalangi). _(dari komentar kode)_
- **Mengembalikan:** `NavGrid`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `MapData` | — |
| `owned` | `readonly string[]` | `[]` |
| `variants` | `Readonly<Record<string, string>>` | `{}` |
| `occluders` | `readonly Occluder[]` | `[]` |

- **Memanggil:** `activeObjects`, `candidate`, `centerOf`, `connected`, `distToSegment`, `floor`, `hypot`, `inRect`, `includes`, `map`, `max`, `min`, `objectType`, `occludedFraction`, `push`, `reduce`, `round`, `set`, `some`, `stallPoints`
- **Dipanggil oleh:** `src/world/LifeLayer.ts:LifeLayer.constructor`, `src/world/LifeLayer.ts:LifeLayer.refresh`, `tests/life.test.ts:setup`, `tools/map-editor/src/viewport.ts:Viewport.zonePreview`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `inRect()`

- **Jenis:** function
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 393–395
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `Point` | — |
| `r` | `ZoneRect` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/life/NavGrid.ts:buildNavGrid`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `connected()`

- **Jenis:** function
- **Lokasi:** `src/systems/life/NavGrid.ts` baris 398–430
- **Tujuan:** Sisakan hanya sel yang tersambung (8 arah, tanpa potong sudut) dengan sel terdekat dari `seed`. _(dari komentar kode)_
- **Mengembalikan:** `Uint8Array`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `mask` | `Uint8Array` | — |
| `cols` | `number` | — |
| `rows` | `number` | — |
| `seed` | `Point` | — |
| `centerOf` | `(c: number) => Point` | — |

- **Memanggil:** `centerOf`, `floor`, `forEach`, `pop`, `push`
- **Dipanggil oleh:** `src/systems/life/NavGrid.ts:buildNavGrid`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `src/systems/life/PetBrain.ts`

- **Class `PetBrain`** (baris 44–187)

### `petWeights()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/life/PetBrain.ts` baris 36–42
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Record<Exclude<Activity, 'alert'>, number>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `clock` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/life/PetBrain.ts:PetBrain.choose`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PetBrain.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/systems/life/PetBrain.ts` baris 56–65
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `nav` | `NavGrid` | — |
| `rng` | `SeededRandom` | — |
| `start?` | `Point` | — |

- **Memanggil:** `nearest`, `randomPoint`, `range`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PetBrain.view()`

- **Jenis:** getter
- **Lokasi:** `src/systems/life/PetBrain.ts` baris 67–69
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `PetView`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PetBrain.alert()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/PetBrain.ts` baris 72–79
- **Tujuan:** Kucing liar mendekat ke `at`: lari ke sana lalu mendesis. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `at` | `Point` | — |

- **Memanggil:** `findPath`, `nearest`, `settle`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PetBrain.noticeArrival()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/PetBrain.ts` baris 82–85
- **Tujuan:** Pelanggan baru datang: kalau sedang diam, menoleh ke arahnya. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `at` | `Point` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/LifeLayer.ts:LifeLayer.onArrival (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PetBrain.update()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/PetBrain.ts` baris 87–97
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `PetView`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dt` | `number` | — |
| `ctx` | `PetContext` | — |

- **Memanggil:** `choose`, `move`, `settle`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PetBrain.settle()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/PetBrain.ts` baris 99–103
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/life/PetBrain.ts:PetBrain.alert (≈)`, `src/systems/life/PetBrain.ts:PetBrain.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PetBrain.choose()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/PetBrain.ts` baris 105–139
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `PetContext` | — |

- **Memanggil:** `chance`, `entries`, `go`, `map`, `nearSeat`, `petWeights`, `pick`, `randomPoint`, `range`, `stay`, `weightedPick`
- **Dipanggil oleh:** `src/systems/life/PetBrain.ts:PetBrain.update (≈)`, `src/ui/DialoguePanel.ts:openDialogue (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PetBrain.nearSeat()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/PetBrain.ts` baris 142–148
- **Tujuan:** Titik zona kucing dekat kursi tetapi tidak tepat di dudukannya. _(dari komentar kode)_
- **Mengembalikan:** `Point | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `seat` | `Point` | — |

- **Memanggil:** `hypot`, `randomPoint`
- **Dipanggil oleh:** `src/systems/life/PetBrain.ts:PetBrain.choose (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PetBrain.stay()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/PetBrain.ts` baris 150–153
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `action` | `PetAction` | — |
| `seconds` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/life/PetBrain.ts:PetBrain.choose (≈)`, `src/systems/life/PetBrain.ts:PetBrain.go (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PetBrain.go()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/PetBrain.ts` baris 155–164
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `target` | `Point | null` | — |
| `then` | `{ action: PetAction; seconds: number }` | — |

- **Memanggil:** `findPath`, `stay`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PetBrain.move()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/PetBrain.ts` baris 166–186
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dt` | `number` | — |

- **Memanggil:** `abs`, `hypot`, `shift`
- **Dipanggil oleh:** `src/systems/life/PetBrain.ts:PetBrain.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/life/VendorBrain.ts`

- **Class `VendorBrain`** (baris 71–265)

### `VendorBrain.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 83–94
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `nav` | `NavGrid` | — |
| `stations` | `VendorStations` | — |
| `rng` | `SeededRandom` | — |
| `from?` | `Point` | — |

- **Memanggil:** `facingFromDelta`, `nearest`, `range`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `VendorBrain.notifyOrder()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 97–103
- **Tujuan:** Pelanggan baru saja memesan di `at` (posisi kursi). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `at` | `Point` | — |
| `drink` | `boolean` | — |

- **Memanggil:** `nearest`, `push`, `shift`, `task`
- **Dipanggil oleh:** `src/world/LifeLayer.ts:LifeLayer.onOrder (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `VendorBrain.notifyCook()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 106–115
- **Tujuan:** Pemain memasak: satu tugas per gaya (goreng/bakar/tuang), berurutan. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `styles` | `readonly CookStyle[]` | — |
| `portions` | `number` | — |

- **Memanggil:** `map`, `max`, `min`, `task`
- **Dipanggil oleh:** `src/world/LifeLayer.ts:LifeLayer.onCook (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `VendorBrain.notifyTalk()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 118–121
- **Tujuan:** Mengobrol dengan seseorang di `at` selama `seconds` (dipakai NPC sosial di Milestone 5). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `at` | `Point` | — |
| `seconds` | `number` | — |

- **Memanggil:** `nearest`, `task`
- **Dipanggil oleh:** `src/world/LifeLayer.ts:LifeLayer.talk (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `VendorBrain.endTalk()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 123–126
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `VendorBrain.view()`

- **Jenis:** getter
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 128–130
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `VendorView`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `VendorBrain.pendingServes()`

- **Jenis:** getter
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 132–134
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `VendorBrain.update()`

- **Jenis:** method
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 136–168
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `VendorView`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dt` | `number` | — |
| `ctx` | `VendorContext` | — |

- **Memanggil:** `facingFromDelta`, `finish`, `idle`, `pickTask`, `shift`, `walk`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `VendorBrain.task()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 170–172
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Task`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `Task['kind']` | — |
| `stand` | `Point` | — |
| `face` | `Point | null` | — |
| `steps` | `Step[]` | — |
| `label` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/systems/life/VendorBrain.ts:VendorBrain.idle (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.notifyCook (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.notifyOrder (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.notifyTalk (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.pickTask (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `VendorBrain.pickTask()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 175–190
- **Tujuan:** Pilih tugas berprioritas tertinggi; sela tugas berjalan jika ada yang lebih penting. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `VendorContext` | — |

- **Memanggil:** `distanceTo`, `includes`, `start`, `task`, `unshift`
- **Dipanggil oleh:** `src/systems/life/VendorBrain.ts:VendorBrain.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `VendorBrain.start()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 192–197
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `task` | `Task` | — |

- **Memanggil:** `findPath`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `VendorBrain.finish()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 199–208
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `task` | `Task` | — |

- **Memanggil:** `indexOf`, `range`, `splice`
- **Dipanggil oleh:** `src/systems/life/VendorBrain.ts:VendorBrain.update (≈)`, `src/ui/ChallengePanel.ts:openChallenge (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `VendorBrain.walk()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 210–232
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dt` | `number` | — |

- **Memanggil:** `facingFromDelta`, `hypot`, `shift`
- **Dipanggil oleh:** `src/ads/billboard/placement.ts:customerSamples (≈)`, `src/systems/life/VendorBrain.ts:VendorBrain.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `VendorBrain.idle()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 235–260
- **Tujuan:** Tanpa tugas: berjaga di gerobak saat ramai, jalan santai/beres-beres/meregang saat sepi. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dt` | `number` | — |
| `ctx` | `VendorContext` | — |

- **Memanggil:** `facingFromDelta`, `filter`, `next`, `pick`, `randomPoint`, `range`, `start`, `task`
- **Dipanggil oleh:** `src/systems/life/VendorBrain.ts:VendorBrain.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `VendorBrain.distanceTo()`

- **Jenis:** method (private)
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 262–264
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `Point` | — |

- **Memanggil:** `hypot`
- **Dipanggil oleh:** `src/systems/life/VendorBrain.ts:VendorBrain.pickTask (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `cookStyle()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/life/VendorBrain.ts` baris 268–272
- **Tujuan:** Gaya memasak menurut kategori resep. _(dari komentar kode)_
- **Mengembalikan:** `CookStyle`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `category` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/life/stations.ts`

### `centerOf()`

- **Jenis:** function
- **Lokasi:** `src/systems/life/stations.ts` baris 7–10
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `MapObjectData` | — |

- **Memanggil:** `objectType`
- **Dipanggil oleh:** `src/systems/life/stations.ts:vendorStations`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `stationAt()`

- **Jenis:** function
- **Lokasi:** `src/systems/life/stations.ts` baris 12–15
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Station`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `nav` | `NavGrid` | — |
| `target` | `Point` | — |
| `fallback` | `Station` | — |

- **Memanggil:** `nearest`
- **Dipanggil oleh:** `src/systems/life/stations.ts:vendorStations`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `vendorStations()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/life/stations.ts` baris 21–33
- **Tujuan:** Titik kerja penjual dari objek aktif (setelah upgrade): gerobak (melayani), anglo (bakar), wajan/kompor gas (goreng, cadangan anglo), meja minuman (tuang, cadangan gerobak). _(dari komentar kode)_
- **Mengembalikan:** `VendorStations`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `nav` | `NavGrid` | — |
| `objects` | `readonly MapObjectData[]` | — |

- **Memanggil:** `centerOf`, `find`, `map`, `nearest`, `stationAt`
- **Dipanggil oleh:** `src/world/LifeLayer.ts:LifeLayer.constructor`, `src/world/LifeLayer.ts:LifeLayer.refresh`, `tests/life.test.ts:setup`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

## `src/systems/rules.ts`

- **Class `GameRuleError`** (baris 2–11) `extends Error` — Kesalahan aturan permainan (bukan bug): ditampilkan ke pemain sebagai pesan.

### `GameRuleError.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/systems/rules.ts` baris 3–10
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `code` | `string` | — |
| `message` | `string` | — |
| `details?` | `unknown` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/systems/saveSeal.ts`

### `quickSeal()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/systems/saveSeal.ts` baris 9–21
- **Tujuan:** Hash cepat & sinkron (cyrb53) untuk save di perangkat. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |

- **Memanggil:** `charCodeAt`, `imul`, `toString`
- **Dipanggil oleh:** `src/systems/SaveSystem.ts:SaveSystem.serialize`, `src/systems/SaveSystem.ts:sealIntact`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `cloudSeal()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/systems/saveSeal.ts` baris 24–28
- **Tujuan:** SHA-256 (hex huruf kecil) dari SALT + teks — sama persis dengan yang dicek aturan Firestore. _(dari komentar kode)_
- **Mengembalikan:** `Promise<string>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |

- **Memanggil:** `digest`, `encode`, `join`, `map`, `padStart`, `toString`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.reconcile`, `src/cloud/CloudSync.ts:CloudSync.upload`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

