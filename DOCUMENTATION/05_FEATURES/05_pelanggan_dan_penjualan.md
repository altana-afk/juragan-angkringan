# Pelanggan, Simulasi Berjualan & AI Pelanggan

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Saat angkringan buka, pelanggan datang berombongan, berjalan ke gerobak, mencari kursi, mengantre jika penuh, memesan, makan, membayar, lalu pergi. Seberapa ramai bergantung pada jam (ramai sekitar jam makan malam), popularitas, loyalitas, lokasi, hari, cuaca, iklan, dan event. Jika menu yang dicari habis, pelanggan bisa mengganti dengan menu sejenis, membeli sebagian, atau pergi kecewa.

## 2. Cara pemain menggunakannya

Tekan **Mulai Berjualan**. Jam berjalan dari 17.00 sampai 02.00 (`GAME_CONFIG.dayCycle`). Kecepatan bisa diatur 1×/2×/3× atau dijeda (tombol, atau keyboard Spasi/1/2/3). Waktu otomatis berhenti saat ada panel/modal terbuka (`UIManager.isTimeHeld()`).

## 3. Cara kerja di dalam kode (penjelasan teknis)

**Lapisan murni (tanpa grafis, bisa diuji di Node):**
- `DemandSystem` — `arrivalChancePerMinute()` (baris 76) = rata-rata harian (`baseCustomersPerDay` 18) × kurva jam `hourFactor()` × `popularityFactor()` × pengali lain; `planCustomer()` (baris 140) memilih tipe pelanggan (customers.json, 7 tipe) dan pesanannya dengan bobot (kategori, tag resep, jam larut → makanan mengenyangkan, harga vs budget).
- `SalesSimulation` (class, src/systems/SalesSimulation.ts) — simulasi berbasis menit permainan: rombongan berjalan lewat jalur peta, mencari kursi berdekatan, mengantre dengan batas kesabaran, memesan, makan (`eatMinutesPerItem` dst.), pergi. `advance(minutes)` mengembalikan daftar event simulasi (`named-arrive`, `closed`, `ended`, dll.).
- `SalesSystem.resolveOrder()` (baris 37) menentukan hasil pesanan dari stok saat itu tanpa mengubah state; `applySale()` (baris 113) mengurangi produk FEFO, menambah uang, mencatat ledger; `applyWalkAway()` mencatat yang pergi.

**Lapisan Phaser:**
- `SalesController` (src/world/SalesController.ts) dibuat di `AngkringanScene.create()`. Mendengarkan `sales:start-request`/`sales:set-speed`, memanggil `ctx.actions.startSelling()`, membuat `SalesSimulation` dengan callback ke `ctx.actions.serveCustomer/customerWalkedAway/setClock`. `update(delta)` dipanggil tiap frame dari `AngkringanScene.update()`: menit = `delta/1000 × 1,5 × kecepatan` (`SIM_CONFIG.minutesPerSecond`), lalu menjalankan pesanan online & tantangan per menit, meneruskan event ke `CustomerLayer` (sprite pelanggan, gelembung, teks uang), dan memancarkan `sales:status` tiap 250 ms.
- Saat simulasi `ended`, controller memanggil `ctx.actions.finishSelling()` lalu `sales:ended`; scene menampilkan Ringkasan Hari 600 ms kemudian.

## 4. Alur dari awal sampai akhir

```mermaid
sequenceDiagram
participant UI as ActionBar
participant Bus as EventBus
participant SC as SalesController
participant GA as GameActions
participant Sim as SalesSimulation
participant St as GameStore
UI->>Bus: sales:start-request
Bus->>SC: requestStart()
SC->>GA: startSelling() (phase=berjualan, jam=17.00)
SC->>Sim: new SalesSimulation(anchors, catalog, callbacks)
loop tiap frame (AngkringanScene.update)
SC->>Sim: advance(menit)
Sim->>GA: serveCustomer / customerWalkedAway / setClock
GA->>St: update('jual' / 'pelanggan-pergi' / 'jam')
St-->>Bus: state:changed
SC->>Bus: sales:status (tiap 250 ms)
end
Sim-->>SC: event 'ended'
SC->>GA: finishSelling() -> closeDay
SC->>Bus: sales:ended -> DaySummary
```

## 5. Data yang dipakai & dihasilkan

Membaca `customers.json` (tipe, budget, kesabaran, palet), `DEMAND_CONFIG`, `SIM_CONFIG`, titik jalur/kursi/antrean peta (`map.customers` di JSON peta). Menulis `ledger` (customers, served, partial, leftEmpty, leftWaiting, happy, unhappy, sold, missed, revenue, costOfSales, satisfactionSum), `player.money`, `inventory.products`, `calendar.clockMinutes`.

## 6. Hubungan dengan sistem lain

Inventaris, Harga, Popularitas/loyalitas, Lokasi & event, Iklan harian (`modifiersOf`), Cerita (pelanggan bernama), Tantangan (ODGJ menurunkan kedatangan `arrivalFactor`), Obrolan warga, Pesanan online (berjalan per menit di controller), Tutup hari.

## 7. UI & aset terkait

`ActionBar` (tombol mulai & kecepatan), `HUD` (jam, kursi), `CustomerLayer` (sprite atlas `characters/customers.png`, kunci `cust_<tipe>_<palet>_<frame>`), gelembung pesanan/emosi, `DaySummary`.

## 8. Kondisi normal, kondisi gagal, dan pengecualian

- Stok kosong saat mulai → modal konfirmasi "Belum ada yang dijual" (SalesController.ts:122).
- Peta tanpa `customers` anchors → notifikasi error, simulasi tidak dibuat.
- Frame tersendat: delta dibatasi 100 ms dan langkah simulasi `maxStep` 0,5 menit.
- Setelah jam tutup pelanggan tersisa diberi `closingGraceMinutes` 30.

## 9. Potensi bug & risiko perubahan

- **Performa (POTENTIAL ISSUE):** setiap menit permainan memanggil `setClock()` → `GameStore.update()` yang melakukan `structuredClone` seluruh state + `validateState` + memicu semua listener `state:changed`. Pada kecepatan 3× ini terjadi ±4,5 kali per detik; pada save besar (riwayat 60 hari, cerita, cabang) bisa terasa di ponsel lemah. Lihat 14_TECHNICAL_AUDIT.
- `SalesController.ts` (790 baris) memegang banyak tanggung jawab (simulasi, online, tantangan, obrolan warga, kucing, debug) — ubah dengan hati-hati.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/DemandSystem.ts` | 236 | — | GameActions, SalesSimulation, SalesSystem, PromoPanel, dayClose.test, bot, progression.test, sales.test, stockAndParty.test, v08.test (+2) |
| `src/systems/SalesSystem.ts` | 148 | — | GameActions, SalesSimulation, progression.test, sales.test, v10.test |
| `src/systems/SalesSimulation.ts` | 458 | — | PromoPanel, CustomerLayer, SalesController, bot, sales.test, v08.test, v09.test, v10.test |
| `src/world/SalesController.ts` | 790 | — | AngkringanScene |
| `src/world/CustomerLayer.ts` | 407 | — | SalesController |
| `src/config/demandConfig.ts` | 31 | Balancing permintaan & penjualan (Stage 3). | DemandSystem, LocationSystem, SalesSimulation, SalesSystem, GuidePanel |
| `src/data/customers.ts` | 92 | — | customers, DemandSystem, SalesSimulation, GuidePanel, SalesController, assets.test, bot, npc.test, progression.test, sales.test (+3) |
| `src/world/seating.ts` | 93 | — | placement, CustomerLayer, WorldBuilder, art, assets.test, seating.test |
| `src/data/customers.json` | — | data/aset (lihat 09/08) | — |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `hourFactor()` | `src/systems/DemandSystem.ts`:33 | Kurva keramaian per jam: puncak sekitar jam makan malam, sepi menjelang tutup (rata-rata ≈ 1). |
| `popularityFactor()` | `src/systems/DemandSystem.ts`:43 | Pengali kedatangan dari popularitas (10 → 1×, 50 → ±2,6×, 100 → ±4,6×). |
| `arrivalChancePerMinute()` | `src/systems/DemandSystem.ts`:76 | Peluang kedatangan rombongan baru dalam satu menit permainan. |
| `pickCustomerType()` | `src/systems/DemandSystem.ts`:97 | — |
| `recipeAppeal()` | `src/systems/DemandSystem.ts`:115 | Bobot keinginan satu resep bagi satu tipe pelanggan pada jam tertentu. |
| `planCustomer()` | `src/systems/DemandSystem.ts`:140 | Susun rencana satu rombongan pelanggan (siapa & mau apa) dari menu yang tersedia. |
| `planNamedCustomer()` | `src/systems/DemandSystem.ts`:211 | Rencana pelanggan bernama (cerita): satu orang, memakai selera tipe dasarnya, sedikit lebih sabar, dan selalu mencari salah satu menu favorit yang sudah terbuka. |
| `resolveOrder()` | `src/systems/SalesSystem.ts`:37 | Tentukan hasil pesanan berdasarkan stok produk matang saat ini (tanpa mengubah state): produk habis → coba ganti dengan produk sekategori yang tersedia & terjangkau, atau |
| `applySale()` | `src/systems/SalesSystem.ts`:113 | Terapkan penjualan ke draft state: kurangi stok produk (FEFO), tambah uang, catat ke buku harian. Melempar error jika stok ternyata tidak cukup (state tidak berubah). |
| `applyWalkAway()` | `src/systems/SalesSystem.ts`:140 | Catat rombongan yang pergi karena tidak dapat tempat / menunggu terlalu lama. |
| `SalesSimulation.constructor()` | `src/systems/SalesSimulation.ts`:106 | — |
| `SalesSimulation.advance()` | `src/systems/SalesSimulation.ts`:141 | Majukan simulasi sejumlah menit permainan. |
| `SalesSimulation.scare()` | `src/systems/SalesSimulation.ts`:201 | Sebagian pelanggan kabur (tantangan ODGJ, 0.18.0). Yang mengantre/baru datang bisa pergi; jika `includeSeated`, yang sedang duduk juga bisa pergi (yang sudah makan tetap  |
| `SalesSimulation.seatedNamed()` | `src/systems/SalesSimulation.ts`:218 | Pelanggan bernama yang sedang ada di angkringan: mengantre, duduk, atau makan (untuk kenalan yang menolong). |
| `SalesSimulation.addNamedVisit()` | `src/systems/SalesSimulation.ts`:223 | Mode debug: jadwalkan kunjungan pelanggan bernama tambahan. |
| `SalesSimulation.hasNamedGroup()` | `src/systems/SalesSimulation.ts`:228 | — |
| `modifiersOf()` | `src/systems/SalesSimulation.ts`:446 | Pengubah permintaan dari iklan hari ini & loyalitas pemain. |
| `SalesController.constructor()` | `src/world/SalesController.ts`:76 | — |
| `SalesController.setSpeed()` | `src/world/SalesController.ts`:171 | — |
| `SalesController.update()` | `src/world/SalesController.ts`:186 | — |
| `SalesController.debugChallenge()` | `src/world/SalesController.ts`:501 | Mode debug (?debug): munculkan tantangan atau kenalan sekarang juga, tanpa menunggu jadwal. Mengembalikan pesan untuk ditampilkan. |
| `SalesController.debugCallNamed()` | `src/world/SalesController.ts`:524 | Mode debug: panggil pelanggan bernama cerita sekarang juga. |
| `SalesController.refreshLife()` | `src/world/SalesController.ts`:763 | Dipanggil setelah dunia dibangun ulang di tempat (upgrade baru). |
| `SalesController.setLifeDebug()` | `src/world/SalesController.ts`:769 | Debug: tampilkan zona penjual & kucing. |
| `SalesController.destroy()` | `src/world/SalesController.ts`:777 | — |
| `CustomerLayer.constructor()` | `src/world/CustomerLayer.ts`:63 | — |
| `CustomerLayer.sync()` | `src/world/CustomerLayer.ts`:92 | Samakan tampilan dengan state simulasi (dipanggil tiap frame). |
| `CustomerLayer.talkScreenPositions()` | `src/world/CustomerLayer.ts`:220 | Posisi layar (piksel kanvas) gelembung obrolan, untuk uji & petunjuk. |
| `CustomerLayer.handleEvents()` | `src/world/CustomerLayer.ts`:305 | Efek sesaat untuk event simulasi (uang masuk, stok habis, tempat penuh). |
| `CustomerLayer.clear()` | `src/world/CustomerLayer.ts`:381 | — |
| `parseCustomerTypes()` | `src/data/customers.ts`:55 | — |
| `cartCenter()` | `src/world/seating.ts`:23 | — |
| `benchBackSide()` | `src/world/seating.ts`:29 | Sandaran bangku premium: 'near' = sisi dekat kamera (selatan untuk bangku x, timur untuk bangku y). |
| `seatingKeys()` | `src/world/seating.ts`:40 | Kunci tekstur dudukan & (opsional) bagian depan yang digambar di atas pelanggan. |
| `seatFacing()` | `src/world/seating.ts`:70 | Arah hadap pelanggan yang duduk di `seat`. - Bangku panjang: tegak lurus bangku, ke sisi gerobak. - Kursi plastik: ke meja di tengahnya. - Tempat lain (tikar, sekitar mej |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.serveCustomer()` | src/systems/GameActions.ts:173 | `jual` |
| `ctx.actions.customerWalkedAway()` | src/systems/GameActions.ts:188 | `pelanggan-pergi` |

### Event di file fitur

- on `sales:set-speed` — `src/world/SalesController.ts`:93
- on `state:changed` — `src/world/SalesController.ts`:94
- on `sales:start-request` — `src/world/SalesController.ts`:107
- addEventListener `keydown` — `src/world/SalesController.ts`:109
- emit `ui:open-panel` — `src/world/SalesController.ts`:135
- emit `sales:speed-changed` — `src/world/SalesController.ts`:173
- emit `sales:status` — `src/world/SalesController.ts`:222
- emit `story:hint` — `src/world/SalesController.ts`:239
- emit `story:hint` — `src/world/SalesController.ts`:358
- emit `story:hint` — `src/world/SalesController.ts`:409
- emit `sales:ended` — `src/world/SalesController.ts`:727
- removeEventListener `keydown` — `src/world/SalesController.ts`:780
- on `Phaser.Input.Events.GAMEOBJECT_POINTER_UP` — `src/world/CustomerLayer.ts`:182

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
