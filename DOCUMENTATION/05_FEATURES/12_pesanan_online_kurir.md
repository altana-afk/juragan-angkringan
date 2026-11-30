# Pesanan Online & Kurir

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Saat berjualan, pesanan online bisa masuk lewat ponsel. Pemain memilih terima atau tolak. Pesanan diantar ojol (dijemput) atau kurir sendiri (pemain mengatur kapan berangkat). Terlambat menurunkan rating; rating memengaruhi popularitas.

## 2. Cara pemain menggunakannya

Aktifkan pesanan online dan pilih cara antar di panel **Pengantaran**; saat pesanan masuk (bunyi + notifikasi, kecepatan otomatis turun ke 1×) buka **Pesanan** untuk menerima/menolak.

## 3. Cara kerja di dalam kode (penjelasan teknis)

- `tickOnline()` (OnlineOrderSystem.ts:311) dijalankan per menit permainan lewat `ctx.actions.onlineTick(m)` dari `SalesController.tickOnline()`: pesanan baru (`orderChance`, `createOrder`), kedaluwarsa, penjemputan ojol, berangkat/pulang kurir, pesanan tiba.
- `acceptOrder()` memeriksa `acceptBlocker()` (stok, batas harian `dailyLimit` = 5 + upgrade).
- `CourierSystem` menghitung waktu tempuh (hujan lebih lambat, motor lebih cepat), kapan kurir berangkat otomatis, dan rute (`planTrip`).
- Sumber pengiriman dari cabang (`BranchOnlineSystem`) tersedia setelah ada cabang buka.
- Tutup hari: `finishOnlineDay` lalu `closeOnlineDay` (gaji kurir, rating → popularitas).
- `RiderLayer` menggambar motor kurir/ojol di jalan.

## 4. Alur dari awal sampai akhir

```mermaid
flowchart TD
  A[Pemain: Pengantaran → aktifkan & pilih cara antar] --> B[actions.setDeliveryMode]
  C[SalesController.update tiap frame] --> D[tickOnline: untuk setiap menit permainan yang lewat]
  D --> E[actions.onlineTick menit]
  E --> F[OnlineOrderSystem.tickOnline]
  F --> F1[pesanan baru → bunyi, notifikasi, kecepatan ke 1×]
  F --> F2[pesanan kedaluwarsa / batal]
  F --> F3[kurir berangkat / pulang, ojol menjemput]
  F --> F4[pesanan tiba → selesai, rating turun bila telat]
  F1 --> G[Pemain buka Pesanan]
  G -->|Terima| H{acceptBlocker:<br/>stok cukup? batas harian?}
  H -- ya --> I[actions.acceptOnline → stok dikurangi]
  H -- tidak --> J[pesan alasan]
  G -->|Tolak| K[actions.rejectOnline]
```

## 5. Data yang dipakai & dihasilkan

`state.online` (`OnlineState`: mode, orders, trips, today, rating, flags, harga online). Data: `onlineOrders.json`, `deliveryModes.json`, `onlineEvents.json`.

## 6. Hubungan dengan sistem lain

Inventaris (stok FEFO yang sama dengan pembeli di tempat), Harga, Cabang, Tutup hari, Cuaca, Upgrade.

## 7. UI & aset terkait

`OnlineOrderPanel` (`openOnlineOrderPanel`, `openDeliveryPanel`), notifikasi toast, petunjuk `story:hint {kind:"order"}`.

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Pesanan belum dijawab saat tutup hangus tanpa penalti; pesanan diterima diselesaikan sampai tuntas.

## 9. Potensi bug & risiko perubahan

Ada **siklus import** `OnlineOrderSystem.ts ↔ BranchOnlineSystem.ts` (lihat 12_DEPENDENCY_MAP). Saat ini bekerja, tetapi memindahkan fungsi antar kedua file bisa memicu error "undefined" saat start.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/OnlineOrderSystem.ts` | 452 | — | BranchOnlineSystem, DayCloseSystem, GameActions, ActionBar, DebugPanel, OnlineOrderPanel, branchOnline.test, onlineEvents.test, onlineOrders.test, onlinePrices.test |
| `src/systems/CourierSystem.ts` | 64 | — | BranchOnlineSystem, OnlineOrderSystem, OnlineOrderPanel, RiderLayer, onlineOrders.test |
| `src/systems/OnlineEventSystem.ts` | 35 | — | GameActions, OnlineOrderSystem, EventInfo, HUD, OnlineOrderPanel, onlineEvents.test |
| `src/systems/BranchOnlineSystem.ts` | 152 | — | GameActions, OnlineOrderSystem, OnlineOrderPanel, branchOnline.test |
| `src/data/online.ts` | 118 | — | BranchOnlineSystem, CourierSystem, OnlineEventSystem, OnlineOrderSystem, OnlineOrderPanel, onlineEvents.test, onlineOrders.test |
| `src/ui/OnlineOrderPanel.ts` | 572 | — | AngkringanScene |
| `src/world/RiderLayer.ts` | 179 | — | ChallengeLayer, SalesController, riderRoad.test |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `dailyLimit()` | `src/systems/OnlineOrderSystem.ts`:35 | Batas pesanan online yang bisa diterima per hari (5 + upgrade sistem pemesanan). |
| `acceptedToday()` | `src/systems/OnlineOrderSystem.ts`:40 | Pesanan yang sudah diterima hari ini (termasuk yang selesai/batal setelah diterima). |
| `pendingOrders()` | `src/systems/OnlineOrderSystem.ts`:44 | — |
| `activeOrders()` | `src/systems/OnlineOrderSystem.ts`:48 | — |
| `ratingStars()` | `src/systems/OnlineOrderSystem.ts`:53 | Rating 0–100 ditampilkan sebagai bintang 1,0–5,0. |
| `expectedOrders()` | `src/systems/OnlineOrderSystem.ts`:58 | Rata-rata pesanan masuk per hari (sebelum batas harian). |
| `onlinePriceAppeal()` | `src/systems/OnlineOrderSystem.ts`:67 | Minat pembeli online dari rata-rata rasio harga online terhadap harga wajar menu yang terbuka. |
| `onlineHourWeight()` | `src/systems/OnlineOrderSystem.ts`:75 | Bobot jam: pesanan online paling ramai jam makan malam 19.00–22.00. |
| `createOrder()` | `src/systems/OnlineOrderSystem.ts`:101 | Buat satu pesanan acak dari menu yang sudah terbuka. |
| `orderNeeds()` | `src/systems/OnlineOrderSystem.ts`:158 | Stok produk yang dibutuhkan pesanan (termasuk item tambahan dari catatan jika dipenuhi). |
| `stockShortfall()` | `src/systems/OnlineOrderSystem.ts`:166 | Menu yang stoknya kurang untuk pesanan ini (memperhitungkan pesanan lain yang sudah diterima). |
| `acceptBlocker()` | `src/systems/OnlineOrderSystem.ts`:180 | Alasan pesanan belum bisa diterima (null = bisa). |
| `acceptOrder()` | `src/systems/OnlineOrderSystem.ts`:190 | ---------- aksi pemain ---------- |
| `rejectOrder()` | `src/systems/OnlineOrderSystem.ts`:223 | — |
| `setDeliveryMode()` | `src/systems/OnlineOrderSystem.ts`:230 | — |
| `orderChance()` | `src/systems/OnlineOrderSystem.ts`:302 | Peluang pesanan baru pada menit ini. |
| `tickOnline()` | `src/systems/OnlineOrderSystem.ts`:311 | Majukan pesanan online satu menit permainan: pesanan baru, kedaluwarsa, penjemputan ojol, keberangkatan & kepulangan kurir, dan pesanan tiba. |
| `dispatchCourier()` | `src/systems/OnlineOrderSystem.ts`:373 | Kurir sendiri berangkat membawa pesanan yang sudah siap (maks. kapasitas kotak). |
| `finishOnlineDay()` | `src/systems/OnlineOrderSystem.ts`:407 | Setelah warung tutup: pesanan yang belum dijawab hangus tanpa penalti; pesanan yang sudah diterima diselesaikan (dijemput/diantar sampai tuntas). Dipanggil sekali sebelum |
| `closeOnlineDay()` | `src/systems/OnlineOrderSystem.ts`:428 | Saat tutup hari: gaji kurir & pengaruh rating ke popularitas. Mengembalikan ringkasan hari. |
| `onlineNet()` | `src/systems/OnlineOrderSystem.ts`:442 | Laba bersih pesanan online hari itu (nilai − komisi + ongkir yang masuk − gaji). |
| `resetOnlineDay()` | `src/systems/OnlineOrderSystem.ts`:447 | Mulai hari baru: kosongkan pesanan & perjalanan kemarin. |
| `travelFactor()` | `src/systems/CourierSystem.ts`:11 | Pengali waktu tempuh: hujan memperlambat, motor kurir (hanya kurir sendiri) mempercepat. |
| `travelMinutes()` | `src/systems/CourierSystem.ts`:18 | Menit perjalanan sekali jalan untuk jarak km. |
| `hotMinutes()` | `src/systems/CourierSystem.ts`:23 | Menit makanan masih hangat di jalan (kotak termos hanya untuk kurir sendiri). |
| `activeTrip()` | `src/systems/CourierSystem.ts`:28 | Kurir sedang di jalan (perjalanan belum kembali) pada menit ini. |
| `readyForCourier()` | `src/systems/CourierSystem.ts`:33 | Pesanan yang siap berangkat bersama kurir (sudah matang, belum berangkat), urut dari yang paling lama. |
| `shouldDispatch()` | `src/systems/CourierSystem.ts`:40 | Kurir sendiri berangkat otomatis jika kotak penuh, atau pesanan tertua sudah menunggu terlalu lama. |
| `planTrip()` | `src/systems/CourierSystem.ts`:51 | Rencana satu perjalanan kurir: antar berurutan dari yang terdekat, lalu kembali ke warung. |
| `activeOnlineEvent()` | `src/systems/OnlineEventSystem.ts`:11 | Event online yang berlaku hari ini (null jika tidak ada). |
| `rollOnlineEvent()` | `src/systems/OnlineEventSystem.ts`:17 | Undi event online untuk hari yang baru dimulai (dipanggil saat ganti hari). |
| `branchReserve()` | `src/systems/BranchOnlineSystem.ts`:29 | Cadangan untuk pembeli di tempat: 2 porsi atau 30% stok, mana yang lebih besar. |
| `branchOnlineAvailable()` | `src/systems/BranchOnlineSystem.ts`:34 | Porsi menu ini yang boleh dipakai pesanan online dari cabang. |
| `branchOnlineFee()` | `src/systems/BranchOnlineSystem.ts`:44 | Biaya antar per pesanan dari cabang (dipotong dari kas). |
| `branchSourcesUnlocked()` | `src/systems/BranchOnlineSystem.ts`:49 | Pilihan sumber pengiriman terbuka setelah ada minimal satu cabang buka. |
| `branchOption()` | `src/systems/BranchOnlineSystem.ts`:78 | Pilihan satu cabang beserta alasannya kalau tidak bisa. |
| `sourceOptions()` | `src/systems/BranchOnlineSystem.ts`:99 | Semua pilihan sumber: toko utama dulu, lalu cabang (yang bisa lebih dulu, lalu tercepat). |
| `bestSource()` | `src/systems/BranchOnlineSystem.ts`:108 | Sumber tercepat yang stoknya cukup (null jika tidak ada). |
| `dispatchFromBranch()` | `src/systems/BranchOnlineSystem.ts`:118 | Siapkan pesanan dari cabang: ambil stok cabang (FEFO, hanya di atas cadangan), bayar biaya antar, langsung diantar karyawan/kurir cabang. Dipanggil dari acceptOrder setel |
| `modeById()` | `src/data/online.ts`:94 | — |
| `onlineEventById()` | `src/data/online.ts`:115 | — |
| `itemsText()` | `src/ui/OnlineOrderPanel.ts`:33 | — |
| `openOnlineOrderPanel()` | `src/ui/OnlineOrderPanel.ts`:66 | — |
| `openDeliveryPanel()` | `src/ui/OnlineOrderPanel.ts`:346 | Panel "Pengantaran" (dari lembar Usaha): pilih kurir sendiri atau kemitraan ojol. |
| `RiderLayer.constructor()` | `src/world/RiderLayer.ts`:53 | — |
| `RiderLayer.sync()` | `src/world/RiderLayer.ts`:60 | — |
| `RiderLayer.clear()` | `src/world/RiderLayer.ts`:113 | — |
| `findRoad()` | `src/world/RiderLayer.ts`:148 | Cari jalan raya terdekat dari pintu masuk lapak dan bentangannya. |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.startNextDay()` | src/systems/GameActions.ts:230 | `hari-baru` |
| `ctx.actions.onlineTick()` | src/systems/GameActions.ts:260 | `online-menit` |
| `ctx.actions.acceptOnline()` | src/systems/GameActions.ts:270 | `online-terima` |
| `ctx.actions.rejectOnline()` | src/systems/GameActions.ts:278 | `online-tolak` |
| `ctx.actions.dispatchNow()` | src/systems/GameActions.ts:283 | `online-kirim` |
| `ctx.actions.setDeliveryMode()` | src/systems/GameActions.ts:292 | `online-mode` |

### Event di file fitur

- on `state:changed` — `src/ui/OnlineOrderPanel.ts`:327
- on `state:changed` — `src/ui/OnlineOrderPanel.ts`:395
- emit `ui:open-panel` — `src/ui/OnlineOrderPanel.ts`:404

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
