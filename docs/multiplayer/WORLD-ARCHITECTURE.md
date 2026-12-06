# Arsitektur Dunia Multiplayer — Shared Production World & Private Angkringan World

Pelengkap `ARCHITECTURE.md` (M0/M1). Laporan integrasi & roadmap: `WORLD-INTEGRATION.md`.

## 1. Gambaran

```mermaid
flowchart TB
  subgraph Room["1 room = 1 Durable Object = 1 database SQLite (otoritas tunggal)"]
    W[(wallets + ledger)]
    PA[(processed_actions)]
    PL[(plots)]
    BL[(buildings)]
    ST[(stalls — M3)]
    INV[(inventory_batches — M4/M5)]
  end
  SPW["Shared Production World\nscene MpWorldScene\n(semua pemain, peta sama)"] -- "act: buyPlot / build" --> Room
  Room -- "world snapshot + delta plot/building\n(semua) · wallet (pemilik saja)" --> SPW
  PAW["Private Angkringan World\n(M3: pemilik & pengunjung)"] -- "M3: data angkringan, hanya-baca untuk pengunjung" --> Room
  BL -. "M4: hasil produksi" .-> INV
  INV -. "M5: pasar" .-> INV
  INV -. "M3/M4: bahan masak" .-> ST
```

Kedua area membaca **database room yang sama** → tidak ada salinan data ekonomi yang bisa berbeda.

## 2. Keputusan arsitektur (ADR)

| ADR | Keputusan | Alasan | Konsekuensi |
| --- | --- | --- | --- |
| **W1** | Dunia produksi & angkringan pribadi disimpan di **Durable Object room yang sama** | Satu otoritas → transaksi lintas area (beli telur → masak) atomik; isolasi room tetap | Kuota tulis DO dipakai bersama; desain agregat wajib (lihat `CLOUDFLARE_DEPLOYMENT.md`) |
| **W2** | Angkringan Multiplayer memakai **visual & katalog** Single-player (`buildWorld`, `upgrades.json`, `locations.json`), **bukan** save/simulasinya | Save Single-player dikendalikan perangkat & berfase; ekonomi bersama harus server-authoritative 24 jam | Penjualan Multiplayer dihitung server (M3). Save Single-player tidak disentuh. |
| **W3** | Peta produksi **berbasis plot** dengan tata letak tetap di `worldConfig.ts`; server hanya menyimpan kepemilikan | Posisi sama untuk semua pemain; snapshot kecil (40 baris) | Mengubah tata letak = hanya menambah plot ber-ID baru |
| **W4** | Katalog bangunan **data-driven** (`buildings.ts`); server memvalidasi zona & ukuran dari katalog | Tambah fasilitas tanpa mengubah logika inti | Field `production` sudah disiapkan untuk M4 |
| **W5** | Semua aksi ekonomi lewat pesan `act` ber-ID dari client; server menyimpan hasil di `processed_actions` | Retry / sambung ulang tidak bisa menggandakan uang atau barang | Client mengirim ulang aksi tertunda dengan ID sama setelah reconnect |
| **W6** | Uang hanya berubah lewat `charge()` (UPDATE … `balance >= harga` RETURNING) + baris `ledger` di transaksi yang sama | Saldo tidak bisa negatif; setiap rupiah tertelusur | Test memeriksa `SUM(balance) = SUM(ledger.delta)` |
| **W7** | Sinkronisasi: snapshot `world` saat masuk/resync, lalu delta `plot`/`building` ke semua & `wallet` ke pemilik saja | Hemat pesan; data privat tidak bocor | 40 plot → interest management belum perlu (ditinjau di M10 jika peta membesar) |
| **W8** | Status konstruksi **dihitung dari jam dunia** (`readyGameMs`), tanpa alarm/timer per bangunan | Tidak ada tulisan database saat bangunan selesai; benar walau semua offline | Client memeriksa status tiap 2 dtk untuk tampilan |
| **W9** | Scene Phaser dunia produksi ditambahkan **saat runtime** dari chunk Multiplayer (`scene.add`) | Bundle & daftar scene Single-player tidak berubah | Menu utama "ditidurkan" selama di dunia produksi |
| **W10** | Visual bangunan M2 = bentuk isometrik sementara per jenis (`paintIsoSprite`) | Aset pixel art bangunan produksi belum ada; tidak memakai sprite bangunan kota yang menyesatkan | Diganti aset atlas lewat pipeline `tools/pixel-art` (M4/M10) |
| **W11** | Kunjungan angkringan (M3): **hanya-baca**, dimuat sesuai kebutuhan dari server; tidak ada koneksi/sinkron per angkringan untuk semua pemain | Pengunjung tidak bisa mengubah apa pun; banyak pengunjung tanpa konflik; pemilik offline tetap bisa dikunjungi | Aktivitas pelanggan saat kunjungan = representasi dari data penjualan server (bukan simulasi client yang memengaruhi ekonomi) |

## 3. Struktur data

### Plot (`src/multiplayer/shared/world/worldConfig.ts` + tabel `plots`)

| Field | Sumber | Isi |
| --- | --- | --- |
| `id` | config | Tetap, mis. `F01` (F=pertanian, L=peternakan, I=industri, G=logistik) |
| `zone`, `size`, `x`, `y` | config | Zona, ukuran (`small` 2×2, `medium` 3×3, `large` 4×4), sudut kiri-atas (ubin) |
| harga, pajak harian | config `plotSizes` | Rp150rb/400rb/900rb; pajak diberlakukan M4 |
| `owner_uid`, `purchased_at`, `price_paid` | server | Kepemilikan |
| bangunan | tabel `buildings` (UNIQUE `plot_id`) | Maks. satu bangunan per plot |

### Bangunan (`buildings.ts` + tabel `buildings`)

Katalog: `id, name, zone, sizes, buildCost, buildMinutes, production{inputs, outputs, cycleMinutes}|null, color`.
Database: `id, plot_id, owner_uid, type, level, started_game_ms, ready_game_ms, created_at`.

Jenis M2: sawah, kebun sayur, peternakan ayam, penggilingan padi, pabrik tahu, pabrik tempe, pengolahan daging, gudang, cold storage.

### Dompet

`wallets(uid, balance CHECK ≥ 0)` + `ledger(uid, delta, balance_after, reason, ref, at, game_ms)`. Modal awal Rp500.000 dibuat sekali (pertama kali tercatat di room). **Terpisah sepenuhnya dari uang Single-player.**

## 4. Hak akses

| Tindakan | Pemilik plot | Pemain lain | Server memeriksa |
| --- | --- | --- | --- |
| Lihat plot, pemilik, jenis & status bangunan | ✅ | ✅ | – |
| Beli plot kosong | ✅ | ✅ | plot kosong, saldo, batas 3, cadangan pendatang |
| Bangun | ✅ | ❌ `not_owner` | kepemilikan, zona/ukuran, plot kosong, saldo |
| Lihat saldo | hanya miliknya | ❌ | `wallet` dikirim hanya ke koneksi pemilik |
| Angkringan (M3) | kelola penuh | lihat saja | rencana: aksi angkringan ditolak jika `uid` ≠ pemilik |

## 5. Alur pemuatan & perpindahan area

1. Lobby → **Masuk** → `RoomConnection` terhubung → `welcome` (pemain, jam) + `world` (plot, bangunan, saldo).
2. Layar Multiplayer menjalankan `MpWorldScene` (ditambahkan sekali saat runtime) dan menidurkan `MainMenuScene`; HUD DOM di atasnya.
3. Ketuk plot → `PlotSheet` (info publik; tombol Beli/Bangun hanya jika relevan) → `conn.act()` → `result` + delta.
4. **Keluar room** → scene dunia dihentikan, menu dibangunkan, kembali ke lobby. Diuji 3× berturut-turut tanpa error.
5. (M3) **Pemain → Kunjungi Angkringan** → scene angkringan hanya-baca (`buildWorld` dengan data server) → **Kembali ke dunia produksi** tanpa memutus WebSocket room.

## 6. File

**Baru (M2):**
`src/multiplayer/shared/world/worldConfig.ts`, `src/multiplayer/shared/world/buildings.ts`,
`src/multiplayer/client/WorldModel.ts`, `src/multiplayer/client/MpWorldScene.ts`, `src/ui/multiplayer/PlotSheet.ts`,
`server/multiplayer/src/room/WorldStore.ts`, `server/multiplayer/test/lib.mjs`, `server/multiplayer/test/e2e-world.mjs`,
`tests/multiplayer/world.test.ts`, `docs/multiplayer/WORLD-INTEGRATION.md`, `docs/multiplayer/WORLD-ARCHITECTURE.md`.

**Diubah (M2):**
`src/multiplayer/shared/protocol.ts` (pesan `act`, `world`, `plot`, `building`, `wallet`, `result`),
`src/multiplayer/client/RoomConnection.ts` (event dunia, `act()` idempoten + kirim ulang),
`src/ui/multiplayer/MultiplayerScreen.ts` (room = peta produksi + HUD), `src/styles/multiplayer.css`,
`src/scenes/MainMenuScene.ts` (meneruskan `host`), `src/i18n/en/strings.ts` (+43 teks),
`server/multiplayer/src/room/schema.ts` (migrasi v2), `server/multiplayer/src/room/RoomCore.ts`,
`server/multiplayer/test/e2e-two-clients.mjs` (memakai `lib.mjs`), `tests/e2e/multiplayer.py`.

Single-player: **tidak ada file sistem/scene/save yang diubah.**

## 7. Cara menjalankan & menguji

Sama seperti `README.md` (server lokal + Vite). Tambahan:

```bash
cd server/multiplayer && npm run dev          # terminal 1
node test/e2e-world.mjs                        # terminal 2: 18 pemeriksaan dunia produksi
npx vitest run tests/multiplayer/world.test.ts # 12 test (dari folder proyek)
python tests/e2e/multiplayer.py http://localhost:5173   # browser, 21 pemeriksaan
```

**Server `dev` di Cloudflare masih versi M1.** Agar M2 bisa dicoba online, deploy ulang (`npx wrangler deploy --env dev`
di `server/multiplayer`) — migrasi database room v2 berjalan otomatis saat room pertama kali bangun.

## 8. Risiko & batasan yang masih ada

- (M4) Produksi, gudang, dan pajak lahan sudah berjalan — lihat `ECONOMY.md` §5.
- **Visual bangunan sementara**; belum ada NPC pekerja, jalan, dan aktivitas lingkungan (Tahap E → M10).
- **Uang Multiplayer belum bisa didapat** selain modal awal sampai angkringan Multiplayer berjalan (M3).
- `processed_actions` belum dipangkas otomatis (volume kecil; pemangkasan > 30 hari direncanakan M10).
- Perangkat lemah: peta 44×40 digambar sekali sebagai Graphics statis; belum diuji di perangkat fisik kelas bawah.


## 9. M3 — Angkringan pribadi & kunjungan (diimplementasikan)

### Data (migrasi room v3)

| Tabel | Isi |
| --- | --- |
| `stalls` | satu per anggota: `location_id`, `upgrades` (JSON), `popularity`, `opened_game_ms`, `settled_hour` (jam game terakhir yang sudah dihitung) |
| `stall_menu` | menu & harga (`price > 0`) |
| `stall_stock` | porsi siap jual per batch (`qty ≥ 0`, `expires_game_ms`) — dijual FEFO |
| `stall_days` | ringkasan per hari game: pelanggan, terjual, pulang, pendapatan, sewa, terbuang |

### Aturan (`src/multiplayer/shared/stall/stallRules.ts`, dipakai server & client)

- Katalog **sama dengan Single-player**: `recipes.json`, `ingredients.json`, `upgrades.json`, `locations.json`.
- Resep terbuka dengan syarat Single-player (awal, popularitas, level usaha dari upgrade, saldo). Resep cerita tidak tersedia.
- **Masak** = beli bahan dari pasar NPC dengan harga dasar (`basePrice / packSize × jumlah`) → porsi siap jual. Batas sekali masak 10 + upgrade `maxCookPortions`.
- **Penjualan dihitung server per jam game, 24 jam** (pola ramai malam `hourCurve`), × popularitas × pola hari lokasi × (1 + `arrivalBonus`), dibatasi kursi (6 + `seats`). Pelanggan memilih menu yang masih ada porsinya, berbobot daya tarik harga (harga 50%–200% dasar).
- Popularitas berubah tiap akhir hari game (terlayani naik, pulang kecewa turun; `satisfaction` menambah). Sewa lokasi dibayar tiap awal hari game. Porsi kedaluwarsa dibuang.
- Pindah lokasi: biaya pindah, popularitas tinggal 70% (sama dengan Single-player).
- Efek upgrade yang aktif di Multiplayer: `arrivalBonus`, `satisfaction`, `seats`, `maxCookPortions`, `businessLevel`, `productShelfDays`, dan varian visual. Efek lain (online, cabang, cuaca, dll.) baru visual.

### Kapan penjualan dihitung ("settle")

Saat pemilik masuk room, saat siapa pun membuka/berkunjung ke angkringan itu, dan sebelum setiap aksi pemilik.
`settled_hour` maju dalam transaksi yang sama → **tidak pernah dihitung dua kali**. Maks. 168 jam game per perhitungan
(sisanya pada akses berikutnya). Yang ditulis: ringkasan hari, satu ledger `penjualan`, satu ledger `sewa`, perubahan stok.

### Kunjungan

- Pesan `{t:'stall', uid}` → server menghitung penjualan lalu mengirim `stall` (data publik). Bagian `own` (stok,
  pendapatan, sewa, kemarin) **hanya** untuk pemilik. Saldo tidak pernah dikirim ke pengunjung.
- Aksi angkringan (`cook`, `setPrice`, `upgrade`, `move`) tidak punya field pemilik: selalu untuk angkringan pengirim.
  Pengunjung secara teknis tidak bisa mengubah angkringan orang lain (diuji: field `owner` palsu diabaikan).
- Server mencatat angkringan yang sedang dilihat tiap koneksi → perubahan dikirim langsung ke pemilik & semua pengunjungnya
  (tanpa polling). `{t:'stall', uid:null}` = berhenti melihat.
- Pemilik offline: data dari server, tetap bisa dikunjungi (dan penjualannya ikut dihitung).
- Client: `MpStallScene` memakai `buildWorld(peta lokasi, upgrades)` + `LightingSystem` (jam dunia) + `CameraController`
  dari Single-player. Dunia produksi ditidurkan saat di angkringan; WebSocket room tetap sama.

### File M3

Baru: `src/multiplayer/shared/stall/stallRules.ts`, `src/multiplayer/client/MpStallScene.ts`, `src/ui/multiplayer/StallPanels.ts`,
`server/multiplayer/src/room/StallStore.ts`, `server/multiplayer/test/e2e-stall.mjs`, `tests/multiplayer/stall.test.ts`.
Diubah: `protocol.ts`, `RoomConnection.ts`, `MultiplayerScreen.ts`, `multiplayer.css`, `en/strings.ts` (+55),
`schema.ts` (v3), `RoomCore.ts`, `WorldStore.ts` (`runAction`, `credit`), server `tsconfig.json` (`resolveJsonModule`), `tests/e2e/multiplayer.py`.

### Batasan M3

- Pelanggan belum tampil berjalan/duduk di area angkringan Multiplayer (penjual tampil); aktivitas = angka laporan. Animasi pelanggan kosmetik → M10.
- (M4) Memasak kini memakai bahan Gudang dulu, kekurangan dari pasar NPC.
- Angka keseimbangan (`STALL_CONFIG`) sementara.


## 10. M4 — Produksi & gudang (diimplementasikan)

- Server: `ProductionStore` (satu room DO, transaksi yang sama dengan dompet). Perhitungan malas: saat pemilik masuk, saat siapa pun menerima
  snapshot dunia (`settleAll`), sebelum setiap aksi produksi pemilik, dan sebelum memasak.
- Data publik bangunan bertambah `running`, `halt`, `cycleStartGameMs` → pemain lain melihat bangunan berproduksi/berhenti, tanpa angka keuangan.
- Gudang (`inv`) hanya dikirim ke pemiliknya.
- Client: tombol **Gudang** di HUD dunia (2×2 di ponsel), bagian produksi di lembar plot (status, progres siklus, input → output, nyalakan/matikan, naik level).
- File baru: `src/multiplayer/shared/production/productionRules.ts`, `server/multiplayer/src/room/ProductionStore.ts`, `src/ui/multiplayer/ProductionPanels.ts`,
  `tests/multiplayer/production.test.ts`, `server/multiplayer/test/e2e-production.mjs`.

### Batasan M4

- Visual bangunan masih bentuk isometrik sementara; belum ada animasi berproduksi / ikon status di peta (status ada di lembar plot) → M10.
- (M5) Pasar antar pemain, kontrak, dan pengiriman sudah berjalan — lihat §11.
- Angka keseimbangan (hasil, biaya, pajak) sementara.


## 11. M5 — Pasar, pengiriman, kontrak (diimplementasikan)

- Server: `MarketStore` (satu room DO, transaksi bersama dompet & gudang). Etalase berakhir, kontrak terbuka kedaluwarsa, dan
  pengiriman kontrak harian dihitung malas: saat snapshot dunia dikirim, saat panel pasar dibuka, dan sebelum setiap aksi pasar.
- Kiriman (`shipments`) masuk gudang saat pemiliknya dihitung (`ProductionStore.receive`); jika gudang penuh, menunggu.
  Ruang untuk kiriman dicadangkan saat membeli (`freeSpace = kapasitas − isi − di jalan`).
- Data publik: etalase (penjual, barang, jumlah, harga) dan pesanan terbuka. Pribadi: kiriman & kontrak milik sendiri, saldo.
- Client: tombol **Pasar** (`MarketPanel.ts`) dengan tab Etalase / Jual / Kontrak / Kiriman; pembaruan langsung selama panel terbuka.

### Batasan M5

- Harga NPC tetap (belum mengikuti penawaran/permintaan pemain).
- Kiriman belum terlihat sebagai gerobak/truk di peta (M10).
- Angka komisi, ongkir, waktu kirim sementara.


## 12. M6 — Kualitas & resep sendiri (diimplementasikan)

- Mutu disimpan per baris batch (`inventory`, `shipments`, `market_listings`, `stall_stock`) beserta `made_game_ms`; mutu
  efektif (setelah kesegaran) dihitung saat dibaca/dipakai, bukan ditulis ulang tiap jam (hemat kuota tulis).
- `ProductionStore.takeBatches` mengembalikan mutu efektif tiap batch → dipakai produksi olahan, pasar, kontrak, dan masak.
- `StallStore.recipeFor(uid, id)` menyatukan resep bawaan & resep sendiri (`own_…`, milik pengirim saja) → masak, harga,
  dan penjualan memakai jalur yang sama.
- Client: label mutu di Gudang/Pasar/Menu, peracik `openRecipeLab` (satu modal; bahan dipilih lewat dropdown agar rapi di ponsel).

### Batasan M6

- (6 Des) Lisensi resep & minigame racik sudah dibuat — lihat `ECONOMY.md` §4.
- Mutu belum memengaruhi batas harga (harga tetap 50%–200% harga dasar).
- Angka mutu, kesegaran, dan bonus kecocokan sementara.
