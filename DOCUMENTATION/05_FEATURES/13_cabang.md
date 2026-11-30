# Cabang Angkringan

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Setelah usaha cukup besar, pemain bisa membuka cabang di lokasi lain (maks. sesuai slot). Cabang dijalankan karyawan, dikirimi stok dari toko utama, dan berjualan otomatis di latar belakang setiap tutup hari.

## 2. Cara pemain menggunakannya

Menu **Usaha → Cabang**: buka cabang, rekrut karyawan & pilih pola gaji, kirim stok saat persiapan, beli upgrade cabang, lihat laporan cabang.

## 3. Cara kerja di dalam kode (penjelasan teknis)

`canOpenBranch()` (BranchSystem.ts:38) memeriksa level usaha, kas, popularitas, slot & lokasi kosong. Karyawan & gaji di `BranchStaffSystem` (telat bayar 3× berturut → karyawan keluar). `shipToBranch()` (BranchSupplySystem.ts:40) memindahkan produk. `closeBranches()` (BranchSystem.ts:169) menjalankan penjualan cabang saat tutup hari (jual sesuai `branchDemand`, buang basi, bayar operasional & gaji). `syncBranchNames()` menyamakan nama cabang dengan bahasa aktif saat save dimuat.

## 4. Alur dari awal sampai akhir

```mermaid
flowchart TD
  A[Usaha → Cabang] --> B{canOpenBranch:<br/>level usaha, kas, popularitas, slot & lokasi kosong}
  B -- ya --> C[actions.openBranch]
  C --> D[rekrut karyawan & pola gaji<br/>BranchStaffSystem]
  D --> E[persiapan: kirim stok<br/>shipToBranch]
  E --> F[upgrade cabang]
  G[finishSelling → closeDay] --> H[closeBranches]
  H --> H1[jual sesuai branchDemand]
  H --> H2[buang stok basi]
  H --> H3[bayar operasional & gaji]
  H3 -->|telat bayar 3× berturut| H4[karyawan keluar]
  H1 & H2 & H3 --> I[laporan cabang]
```

## 5. Data yang dipakai & dihasilkan

`state.branches` (`BranchesState`: list cabang, staf, stok, laporan). Data: `branches.json`, `branchStaff.json`, `branchUpgrades.json`.

## 6. Hubungan dengan sistem lain

Lokasi, Inventaris, Pesanan online, Tutup hari, Bank (kas).

## 7. UI & aset terkait

`BranchPanel` (774 baris), `BusinessSheet` (menu Usaha; titik merah saat ada yang perlu perhatian).

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Syarat tidak terpenuhi → alasan ditampilkan; cabang tanpa karyawan/produk ditandai perlu perhatian.

## 9. Potensi bug & risiko perubahan

Siklus import dengan pesanan online (lihat fitur 12).

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/BranchSystem.ts` | 268 | — | GameContext, DayCloseSystem, GameActions, BranchPanel, branchLocation.test, branchOnline.test, branches.test |
| `src/systems/BranchStaffSystem.ts` | 90 | — | BranchSupplySystem, BranchSystem, GameActions, BranchPanel, branchOnline.test, branches.test |
| `src/systems/BranchSupplySystem.ts` | 66 | — | GameActions, BranchPanel, branchOnline.test, branches.test |
| `src/systems/BranchStatusSystem.ts` | 46 | — | BranchSystem, BranchPanel, BusinessSheet, HistoryPanel, branches.test |
| `src/data/branches.ts` | 72 | — | GameState, BranchOnlineSystem, BranchStaffSystem, BranchSupplySystem, BranchSystem, GameActions, BranchPanel, branches.test |
| `src/ui/BranchPanel.ts` | 774 | — | AngkringanScene, DaySummary |
| `src/ui/BusinessSheet.ts` | 157 | — | ActionBar |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `occupiedLocations()` | `src/systems/BranchSystem.ts`:19 | Lokasi yang ditempati angkringan yang sedang buka (toko utama + cabang buka), kecuali cabang `exceptSlot`. |
| `freeLocations()` | `src/systems/BranchSystem.ts`:25 | — |
| `canOpenBranch()` | `src/systems/BranchSystem.ts`:38 | Syarat membuka cabang berikutnya: level usaha, kas, popularitas, slot & lokasi kosong. |
| `openBranch()` | `src/systems/BranchSystem.ts`:51 | — |
| `setBranchOpen()` | `src/systems/BranchSystem.ts`:82 | Tutup cabang sementara (tanpa biaya operasional) atau buka lagi jika lokasinya masih kosong. |
| `moveBranch()` | `src/systems/BranchSystem.ts`:94 | — |
| `buyBranchUpgrade()` | `src/systems/BranchSystem.ts`:111 | — |
| `branchEvent()` | `src/systems/BranchSystem.ts`:124 | Event harian di lokasi cabang (deterministik per lokasi & hari, sama dengan toko utama di lokasi itu). |
| `branchOperational()` | `src/systems/BranchSystem.ts`:129 | Biaya operasional harian cabang yang tidak ditutup: sewa lokasi + biaya dasar (gaji terpisah). |
| `branchDemand()` | `src/systems/BranchSystem.ts`:138 | Perkiraan porsi yang laku hari ini di cabang buka penuh (sebelum dibatasi stok). |
| `resetBranchesDay()` | `src/systems/BranchSystem.ts`:157 | Catat stok awal hari (dipanggil saat hari baru dimulai). |
| `closeBranches()` | `src/systems/BranchSystem.ts`:169 | Jalankan penjualan latar belakang semua cabang saat toko utama tutup: jual stok sesuai permintaan, potong selisih kas, buang produk basi, bayar operasional & gaji, ubah p |
| `syncBranchNames()` | `src/systems/BranchSystem.ts`:259 | Nama cabang ikut tersimpan di save & laporan. Pemain tidak bisa mengganti nama cabang, jadi saat save dimuat namanya disamakan dengan bahasa aktif ("Cabang 1" ⇄ "Branch 1 |
| `staffPerformance()` | `src/systems/BranchStaffSystem.ts`:9 | Kinerja karyawan: 1 normal, naik karena pelatihan, turun setiap hari gaji telat. |
| `hireCost()` | `src/systems/BranchStaffSystem.ts`:16 | Biaya merekrut: karyawan pertama gratis, merekrut lagi kena biaya. |
| `hireStaff()` | `src/systems/BranchStaffSystem.ts`:20 | — |
| `contractFree()` | `src/systems/BranchStaffSystem.ts`:35 | Apakah pilihan gaji sudah boleh diganti / karyawan boleh diberhentikan. |
| `changeWagePlan()` | `src/systems/BranchStaffSystem.ts`:39 | — |
| `dismissStaff()` | `src/systems/BranchStaffSystem.ts`:50 | — |
| `wageDue()` | `src/systems/BranchStaffSystem.ts`:59 | Gaji hari ini wajib dibayar? Harian hanya saat cabang buka; mingguan/bulanan selama masih terikat. |
| `payWage()` | `src/systems/BranchStaffSystem.ts`:69 | Bayar gaji saat tutup hari. Kas kurang → gaji telat (kinerja turun); telat 3 kali berturut-turut → karyawan keluar. |
| `branchAt()` | `src/systems/BranchStaffSystem.ts`:85 | — |
| `shipFee()` | `src/systems/BranchSupplySystem.ts`:29 | Ongkos kirim stok ke cabang: gratis jika pakai kurir sendiri (0.13.0) atau cabang punya motor pengantar. |
| `shelfBonus()` | `src/systems/BranchSupplySystem.ts`:35 | — |
| `shipToBranch()` | `src/systems/BranchSupplySystem.ts`:40 | Kirim produk siap jual dari toko utama ke cabang (saat persiapan, cabang harus buka). |
| `branchStockTotal()` | `src/systems/BranchStatusSystem.ts`:6 | Jumlah produk siap jual di cabang. |
| `branchStatus()` | `src/systems/BranchStatusSystem.ts`:11 | Status cabang dari buka/tutup, karyawan, dan produk. |
| `branchNeedsAttention()` | `src/systems/BranchStatusSystem.ts`:38 | Cabang buka yang perlu perhatian (tanpa karyawan atau tanpa produk). |
| `anyBranchNeedsAttention()` | `src/systems/BranchStatusSystem.ts`:43 | — |
| `branchUpgradeById()` | `src/data/branches.ts`:55 | — |
| `wagePlanById()` | `src/data/branches.ts`:61 | — |
| `dailyWage()` | `src/data/branches.ts`:68 | Gaji per hari: harian dibayar penuh, mingguan/bulanan = total ÷ jumlah hari (dibulatkan ke Rp100). |
| `openBranchPanel()` | `src/ui/BranchPanel.ts`:37 | Panel Cabang (0.14.0): daftar 3 slot cabang, detail cabang (status, karyawan & gaji, stok, biaya, upgrade, buka/tutup, pindah lokasi), pilih lokasi, dan kirim stok dari t |
| `openBranchReportDetail()` | `src/ui/BranchPanel.ts`:703 | Rincian cabang dari laporan harian: terjual, tersisa, terbuang per produk. |
| `businessNeedsAttention()` | `src/ui/BusinessSheet.ts`:35 | True jika salah satu isi lembar Usaha butuh perhatian (titik merah di tombol Usaha). |
| `BusinessSheet.constructor()` | `src/ui/BusinessSheet.ts`:45 | — |
| `BusinessSheet.toggle()` | `src/ui/BusinessSheet.ts`:68 | — |
| `BusinessSheet.open()` | `src/ui/BusinessSheet.ts`:73 | — |
| `BusinessSheet.close()` | `src/ui/BusinessSheet.ts`:107 | Tutup lembar. `restoreFocus` = kembalikan fokus ke tombol Usaha. |
| `BusinessSheet.destroy()` | `src/ui/BusinessSheet.ts`:152 | — |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.openBranch()` | src/systems/GameActions.ts:300 | `cabang-buka` |
| `ctx.actions.setBranchOpen()` | src/systems/GameActions.ts:304 | `cabang-status` |
| `ctx.actions.moveBranch()` | src/systems/GameActions.ts:308 | `cabang-pindah` |
| `ctx.actions.hireBranchStaff()` | src/systems/GameActions.ts:312 | `cabang-rekrut` |
| `ctx.actions.changeBranchWage()` | src/systems/GameActions.ts:316 | `cabang-gaji` |
| `ctx.actions.dismissBranchStaff()` | src/systems/GameActions.ts:320 | `cabang-berhentikan` |
| `ctx.actions.shipToBranch()` | src/systems/GameActions.ts:324 | `cabang-kirim` |
| `ctx.actions.buyBranchUpgrade()` | src/systems/GameActions.ts:328 | `cabang-upgrade` |

### Event di file fitur

- addEventListener `click` — `src/ui/BranchPanel.ts`:450
- emit `story:hint` — `src/ui/BranchPanel.ts`:668
- on `state:changed` — `src/ui/BranchPanel.ts`:684
- emit `ui:open-panel` — `src/ui/BusinessSheet.ts`:90
- addEventListener `keydown` — `src/ui/BusinessSheet.ts`:102
- addEventListener `resize` — `src/ui/BusinessSheet.ts`:103
- removeEventListener `keydown` — `src/ui/BusinessSheet.ts`:113
- removeEventListener `resize` — `src/ui/BusinessSheet.ts`:114

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
