# Bank: Deposito & Pinjaman

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Pemain bisa menabung (deposito 1/2/4 minggu, berbunga) atau meminjam uang (ada plafon yang naik seiring usaha berkembang). Bunga dan cicilan diproses setiap tutup hari.

## 2. Cara pemain menggunakannya

Buka **Bank** dari menu Usaha.

## 3. Cara kerja di dalam kode (penjelasan teknis)

`BANK_RULES` (BankSystem.ts:15). Aksi: `openDeposit`, `withdrawDeposit`, `takeLoan`, `repayLoan`. `processBankAtClose()` (baris 118) dipanggil `closeDay`: bunga deposito & pinjaman, pencairan jatuh tempo, potong pinjaman jatuh tempo, dan pencairan deposito otomatis bila kas minus.

## 4. Alur dari awal sampai akhir

```mermaid
flowchart TD
  A[BankPanel] -->|Simpan| B[actions.depositMoney] --> S[(GameStore)]
  A -->|Tarik| C[actions.withdrawDeposit] --> S
  A -->|Pinjam| D[actions.borrow] --> S
  A -->|Bayar| E[actions.repayLoan] --> S
  F[finishSelling → closeDay] --> G[processBankAtClose]
  G --> G1[bunga deposito & pinjaman]
  G --> G2[cairkan deposito jatuh tempo]
  G --> G3[potong pinjaman jatuh tempo]
  G --> G4[cairkan deposito otomatis bila kas minus]
  G1 & G2 & G3 & G4 --> R[laporan hari: bankIncome, loanCost]
```

## 5. Data yang dipakai & dihasilkan

`state.bank {deposits, loan, …}` (lihat `BankState`, GameState.ts:124).

## 6. Hubungan dengan sistem lain

Tutup hari (laporan: `bankIncome`, `loanCost`), Bangkrut (deposito menolong kas minus).

## 7. UI & aset terkait

`BankPanel` (screenshot `panel_bank_*.png`).

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Melebihi plafon / jumlah tidak valid → ditolak.

## 9. Potensi bug & risiko perubahan

Angka bunga memengaruhi keseimbangan ekonomi jangka panjang.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/BankSystem.ts` | 165 | — | DayCloseSystem, GameActions, BankPanel, GuidePanel, v08.test |
| `src/ui/BankPanel.ts` | 244 | — | AngkringanScene |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `depositBalance()` | `src/systems/BankSystem.ts`:31 | — |
| `loanOutstanding()` | `src/systems/BankSystem.ts`:35 | — |
| `maturityDay()` | `src/systems/BankSystem.ts`:40 | Hari jatuh tempo (deposito/pinjaman cair saat tutup hari ini). |
| `openDeposit()` | `src/systems/BankSystem.ts`:44 | — |
| `withdrawDeposit()` | `src/systems/BankSystem.ts`:57 | Tarik deposito kapan saja: pokok + bunga terkumpul (tanpa bonus jatuh tempo). |
| `loanLimit()` | `src/systems/BankSystem.ts`:69 | Plafon pinjaman: naik dengan level usaha & popularitas. |
| `takeLoan()` | `src/systems/BankSystem.ts`:75 | — |
| `repayLoan()` | `src/systems/BankSystem.ts`:87 | Bayar pinjaman (bunga dulu, lalu pokok). Mengembalikan jumlah yang dibayar. |
| `processBankAtClose()` | `src/systems/BankSystem.ts`:118 | Proses bank saat tutup hari: bunga deposito & pinjaman, pencairan jatuh tempo, potong pinjaman jatuh tempo, dan bila kas minus, deposito dicairkan otomatis untuk menutupn |
| `BankPanel.constructor()` | `src/ui/BankPanel.ts`:58 | — |
| `BankPanel.open()` | `src/ui/BankPanel.ts`:60 | — |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.depositMoney()` | src/systems/GameActions.ts:156 | `bank-deposito` |
| `ctx.actions.withdrawDeposit()` | src/systems/GameActions.ts:160 | `bank-tarik` |
| `ctx.actions.borrow()` | src/systems/GameActions.ts:164 | `bank-pinjam` |
| `ctx.actions.repayLoan()` | src/systems/GameActions.ts:168 | `bank-bayar` |

### Event di file fitur

- addEventListener `change` — `src/ui/BankPanel.ts`:40
- on `state:changed` — `src/ui/BankPanel.ts`:74

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
