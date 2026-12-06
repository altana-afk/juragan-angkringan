# Komunikasi WebSocket (realtime)

Kode: `src/multiplayer/shared/protocol.ts` (format & validasi), `server/multiplayer/src/room/RoomCore.ts`
(server), `src/multiplayer/client/RoomConnection.ts` (client).

## Membuka koneksi

1. `POST /api/rooms/{id}/join` → `wsUrl` berisi tiket (60 detik, sekali pakai, hanya untuk room itu).
2. Buka `wsUrl`. Worker memverifikasi tiket lalu meneruskan ke Durable Object room beserta identitas.
3. Room mengirim `welcome`.

Tiket kedaluwarsa / sudah dipakai / untuk room lain → upgrade ditolak (401/403). Client meminta tiket baru.

## Prinsip

- Semua pesan JSON dengan field `t`. Maks **4 KB** per pesan dari client.
- Identitas pengirim = identitas koneksi (dari tiket). Field seperti `uid` atau `money` di pesan **diabaikan**.
- Server hanya mengirim **perubahan state penting** (masuk, keluar, ganti status, titik tujuan gerak).
  Animasi berjalan dihitung sendiri oleh tiap client.
- Tidak ada polling. Heartbeat `{"t":"hb"}` setiap 25 detik dijawab otomatis Cloudflare dengan
  `{"t":"hb_ok"}` **tanpa membangunkan room** (WebSocket auto-response).

## Pesan client → server

| `t` | Field | Batas | Fungsi |
| --- | --- | --- | --- |
| `hb` | – | 1 / 25 dtk | Heartbeat (dijawab otomatis) |
| `ping` | `c` (jam client ms) | 1 / 5 menit + saat masuk | Sinkronisasi jam tampilan → `pong` |
| `status` | `status` ∈ `idle, stall, market, kitchen, production, away` | – | Status singkat pemain |
| `move` | `x`, `y` (ubin, 0–64) | 4× / detik, dibulatkan ¼ ubin | Titik tujuan avatar |
| `resync` | – | – | Minta snapshot ulang (`welcome` + `world`) |
| `act` | `id` (8–40 huruf/angka/`_-`, unik per aksi), `a` = `buyPlot` {`plot`}, `build` {`plot`, `type`}, `cook` {`recipe`, `qty`}, `setPrice` {`recipe`, `price`\|null}, `upgrade` {`upgrade`}, `move` {`location`}, `buyGoods`/`sellGoods` {`item`, `qty` 1–500}, `toggleBuilding` {`building`, `on`}, `upgradeBuilding` {`building`}, `demolish` {`building`} (M12), `offerLand` {`plot`, `kind`, `price`}, `cancelLandOffer` {`offer`}, `buyLand` {`offer`, `price`, `kind`, `buildingType`, `level`} (M13), `hireStaff` {`spec`, `slot`, `day`}, `pauseStaff` {`employee`, `paused`}, `fireStaff` {`employee`} (M14), `setStaffSettings` {`employee`, `settings`} (M15), `listGoods` {`item`, `qty`, `price`}, `cancelListing`/`buyListing` {`listing`(, `qty`)}, `offerContract` {`item`, `qtyPerDay`, `price`, `days`}, `acceptContract`/`cancelContract` {`contract`}, `createRecipe` {`base`, `extras` (1–3), `name`}, `deleteRecipe` {`recipe`} | ikut batas pesan | Aksi dunia/angkringan. Aksi angkringan selalu untuk angkringan pengirim. ID sama dikirim ulang → hasil lama |
| `stall` | `uid` (pemilik) atau `null` | – | Lihat angkringan (sendiri/kunjungan) / berhenti melihat |
| `market` | `open` (true/false) | – | Buka/tutup panel pasar; selama terbuka server mengirim pembaruan `market` |

Catatan M1: UI belum memakai `status` dan `move` (dunia bersama tampil di M2), tetapi server sudah
memvalidasi dan menyebarkannya (diuji di `tests/multiplayer/room.test.ts` dan E2E).

## Pesan server → client

| `t` | Isi |
| --- | --- |
| `welcome` | `protocol`, `you` (uid), `room` {id, name, capacity, ownerUid}, `clock` (jangkar jam dunia), `serverNow`, `players` (semua anggota, online/offline), `firstVisit` |
| `player` | `player` (data publik satu pemain yang berubah: online, status, posisi, lastSeenAt) |
| `pong` | `c` (dikembalikan), `s` (jam server) |
| `clock` | jangkar jam baru (jika skala waktu diubah admin; disiapkan) |
| `error` | `code` (`bad_message`, `rate_limited`, `too_large`, `replaced`, …), `message` |
| `world` | snapshot dunia produksi: `layoutVersion`, `plots` (id, pemilik), `buildings`, `wallet` (saldo **penerima saja**) |
| `plot` | perubahan kepemilikan satu plot (ke semua pemain); M13: `forSale` {`offerId`, `price`, `kind`} bila sedang dijual, `null` bila tidak |
| `building` | bangunan baru/berubah (ke semua pemain), termasuk status produksi publik: `running`, `halt`, `cycleStartGameMs` |
| `buildingGone` | (M12) bangunan dihancurkan pemiliknya: `plotId`, `buildingId` (ke semua pemain). Plot kembali kosong, pemilik plot tetap |
| `inv` | gudang pribadi (M6: tiap barang membawa `quality` rata-rata efektif) (**hanya ke pemiliknya**): `items` (barang, jumlah, kedaluwarsa terdekat), `capacity`, `used`, `today` (dihasilkan, biaya, pajak & perawatan, terbuang) |
| `wallet` | saldo baru (hanya ke pemiliknya) |
| `stall` | tampilan angkringan: `stall` (publik: pemilik, lokasi, upgrade, popularitas, menu+tersedia, hari ini) + `own` (hanya pemilik: stok, pendapatan, sewa, terbuang, kemarin) |
| `market` | `listings` (etalase semua pemain), `contracts` (pesanan terbuka + kontrak milik penerima), `shipments` (kiriman ke penerima saja) |
| `result` | jawaban `act`: `id`, `ok`, `code` (`bad_plot`, `plot_taken`, `plot_limit`, `reserved`, `insufficient_funds`, `not_owner`, `plot_occupied`, `bad_type`, M4: `bad_item`, `storage_full`, `not_enough`, `bad_building`, `max_level`, `not_ready`, M12: `storage_overflow`, `listed`, M13: `offer_changed`, `under_construction`, `already_offered`, `no_building`, M14: `staff_gone`, `bad_spec`, `bad_slot`, `staff_exists`, M6: `bad_name`, `name_taken`, `recipe_limit`, `incompatible`), `replay` |

Data publik pemain **tidak** memuat saldo atau transaksi.

## Event dunia (M9)

Jadwal otomatis dihitung client sendiri dari `room.id` (fungsi yang sama dengan server). Server mengirim
`{t:'events', auto, custom}` saat masuk/resync dan setiap kali admin mengubah event (event admin + status jadwal otomatis).
Kode tutup 4011 = room dipulihkan admin (client menyambung ulang otomatis).

## Peringkat (M8)

- Client → server: `{t:'rank'}`. Server menghitung angkringan pemain yang online lalu menjawab `{t:'rank', days, rows}`.
- `stall` kini memuat `reputation` & `rivals`.

## Investasi (M7)

- Client → server: `{t:'invest', open}` membuka/menutup panel; aksi `offerShares`, `cancelShareOffer`, `buyShares`,
  `createGroup`, `joinGroup`, `leaveGroup`, `groupDeposit`, `groupDistribute`, `groupKick` lewat `act`.
- Server → client: `invest` (penawaran, portofolio, angkringanku, kelompok; M13: `land` = penawaran lahan aktif + riwayat jual beli lahan milik penerima) ke setiap koneksi yang panelnya terbuka.

## Kode penutupan

| Kode | Arti | Perilaku client |
| --- | --- | --- |
| 1000/1006 | Normal / terputus jaringan | Sambung ulang otomatis |
| 4000 | Pemain keluar sendiri | – |
| 4001 | Akun yang sama masuk dari tab/perangkat lain | Berhenti; tampilkan "Masuk lagi di sini" |
| 4003 | Ditolak (room tidak ada) | Berhenti |
| 4008 | Melanggar batas pesan berulang (20 pelanggaran) | Sambung ulang dengan jeda |

## Pembatas pesan

Token bucket per koneksi: 8 pesan/detik, cadangan 16. Pesan di atas batas dijawab `error rate_limited`
dan dihitung sebagai pelanggaran; 20 pelanggaran → diputus (4008). Pemain normal tidak terkena
(diuji: 5 pesan/detik selama 30 detik tanpa error).

## Sambung ulang

`reconnectDelay`: 1, 2, 4, 8, 16, lalu maks. 30 detik, ditambah acak 0–30% supaya 25 pemain tidak
menyerbu server bersamaan setelah gangguan. Sambung ulang langsung saat tab kembali aktif atau internet
kembali (`online`). Setiap sambung ulang menerima `welcome` lengkap, jadi tidak ada perubahan yang terlewat.

## Satu akun, satu kehadiran

Jika akun yang sama membuka room dari tempat lain, koneksi lama menerima `error replaced`, langsung
dilepas dari daftar online, dan ditutup (oleh client sendiri, atau oleh server pada pesan berikutnya).

## Hemat kuota (ringkas)

| Teknik | Dampak |
| --- | --- |
| Hibernasi + auto-response heartbeat | Room sepi tidak memakan GB-detik |
| Gerak hanya titik tujuan, maks 4×/dtk | Tidak ada pesan per frame |
| Posisi disimpan saat keluar | Tidak ada tulisan database per gerak |
| Statistik pemakaian berkelompok | ±1 tulisan per 100 pesan |
| Snapshot hanya saat masuk/resync | Pesan biasa berukuran kecil (delta) |


**M6:** `stall.menu[].quality` (mutu porsi tersedia), `stall.recipes` (resep sendiri: nama, resep dasar, bahan tambahan, tingkat), `own.stock[].quality`, `market.listings[].quality`, `market.shipments[].quality`.

**M6 lanjutan:** aksi `shareRecipe` {`recipe`, `share`: private|public|licensed, `fee`}, `licenseRecipe`/`dropLicense` {`recipe`}, `cook` + `order` (opsional, minigame racik); kode `bad_fee`, `not_shared`, `license_limit`, `own_recipe`; `stall.unlocked` (resep terbuka), `stall.recipes[]` + `ownerUid/ownerName/share/fee`, `own.recipeMarket` (resep pemain lain). Saat server menolak karena saldo kurang, saldo sebenarnya dikirim ulang (`wallet`).

## Pegawai (M14)

- Client → server: `{t:'staff', open}` membuka/menutup menu Pegawai; aksi `hireStaff`, `pauseStaff`, `fireStaff`.
- Server → client: `staff` (hari kandidat, `nextDayGameMs`, pegawai, kandidat per spesialisasi, riwayat) hanya ke koneksi pemiliknya
  yang menunya terbuka; dikirim ulang setiap kali saldo pemilik berubah.
- M17: `setStaffSettings` juga menerima pengaturan Asisten Produksi (`warehouse`, `sellExpiring`, `buyInputs`; dibersihkan
  `parseProductionSettings`). `staff.employees[].prodSettings` (+ `spentToday`, `qtyToday`) & `checkHours`; `staff.production`
  berisi kapasitas/terpakai gudang, bangunan produksi (bahan & hasil per siklus) dan isi gudang. Bangunan yang dijeda asisten
  dikirim dengan `halt: 'assist'`.
- M18: client → server `{t:'settle'}` tiap jam game saat tab terlihat: server menghitung produksi & pegawai pemilik sampai sekarang,
  menyiarkan bangunan yang berubah, lalu mengirim `inventory` (+ `wallet`/`staff` bila berubah). Dibatasi 1× per 10 detik nyata.
