# Laporan Integrasi — Shared Production World & Private Angkringan World

Tanggal: 2 Des 2026. Dasar: kode & dokumen aktual setelah M0/M1 (diperiksa ulang hari ini, termasuk perubahanmu:
server `dev` ter-deploy di `juragan-mp-dev.itoram004.workers.dev`, test Gardi disesuaikan → 624/624).

## 1. Ringkasan keputusan desain baru

Satu room (maks. 25 pemain) = **dua jenis area, satu ekonomi, satu identitas**:

| | Shared Production World | Private Angkringan World |
| --- | --- | --- |
| Siapa melihat | Semua pemain room, peta & koordinat sama | Pemilik; pemain lain lewat **Kunjungi** |
| Isi | Plot lahan (kecil/sedang/besar), bangunan produksi | Angkringan pemilik: lokasi, gerobak, upgrade berwujud, pelanggan |
| Diubah oleh | Server (pembelian plot, bangun, upgrade, produksi) atas permintaan pemilik | Server atas permintaan **pemilik saja**; pengunjung hanya melihat |
| Waktu | Jam dunia server (skala 96) | Jam dunia server yang sama |
| Data | SQLite room (Durable Object room) | SQLite room yang sama |

## 2. Bagian arsitektur M0/M1 yang SUDAH mendukung

| Bagian | Kenapa sudah cocok |
| --- | --- |
| Satu Durable Object per room + SQLite room (K2, K3) | Dunia produksi bersama = state room; satu otoritas → dua pemain tidak bisa membeli plot yang sama (diproses berurutan). Angkringan pribadi tiap anggota juga data room yang sama → **satu sumber data** untuk kedua area. |
| Jam dunia dari jangkar server | Produksi & konstruksi dihitung dari waktu server, bukan timer client. |
| Identitas dari tiket, `players` per room | Kepemilikan plot/bangunan cukup memakai `uid` yang sudah terverifikasi. |
| WebSocket + `welcome` snapshot + pesan delta | Pola snapshot awal + pembaruan kecil sudah ada; tinggal ditambah jenis data dunia. |
| Hibernasi, batas pesan, isolasi room | Berlaku langsung untuk aksi dunia. |
| Migrasi SQLite room berversi | Tabel baru ditambah sebagai migrasi v2 tanpa mengubah v1. |

## 3. Bagian yang perlu DIPERLUAS

1. **Protokol:** aksi bernomor (`act` + `id` unik) dengan jawaban `result` → idempotent; pesan delta `plot`, `building`, `wallet` (hanya ke pemilik).
2. **Skema room v2:** `wallets`, `ledger`, `processed_actions`, `plots`, `buildings`, `stalls`.
3. **Katalog data-driven** (`src/multiplayer/shared/world/`): tata letak plot, ukuran & harga plot, jenis bangunan (biaya, waktu bangun, plot yang diizinkan). Angka di file konfigurasi, bukan di kode inti.
4. **Client:** scene Phaser baru untuk dunia produksi; layar room M1 menjadi "pintu masuk" (daftar pemain tetap ada → tombol Kunjungi).

## 4. Bagian yang perlu DIUBAH (konflik dengan M0/M1) dan solusinya

| # | Konflik | Dampak | Solusi teraman (dipilih) |
| --- | --- | --- | --- |
| C1 | Rencana M0 (`ECONOMY.md` §3): angkringan pemain berdiri **di petak dunia room**. Keputusan baru: angkringan di **area pribadi**, bukan di dunia produksi. | Desain M2 lama tidak berlaku. | Angkringan = entitas `stalls` per anggota (lokasi pilihan dari 8 lokasi Single-player + upgrade). Tidak menempati plot. `ECONOMY.md` diperbarui. |
| C2 | Prompt baru: angkringan pribadi "seperti Single-player". Prompt master: Multiplayer **tanpa** fase Persiapan→Berjualan→Laporan, server sumber kebenaran, LocalStorage tidak boleh jadi sumber saldo/stok. | Angkringan Multiplayer **tidak bisa** memakai save/simulasi Single-player apa adanya (client-authoritative, berfase). | **Visual & katalog dipakai ulang, simulasi tidak.** Area angkringan dirender dengan `buildWorld(peta, upgrades)` yang sama; datanya dari server; penjualan dihitung server (24 jam, agregat per hari game). Save Single-player tidak disentuh dan tidak dibawa ke Multiplayer. (ADR-W2) |
| C3 | M1 punya protokol `move` (avatar di dunia 64×64). Dunia produksi kini berbasis plot; tidak ada kebutuhan avatar berjalan bebas. | `move` tidak dipakai UI. | Dipertahankan (tidak merusak, sudah diuji) tetapi tidak dipakai di M2; bisa dihapus kelak dengan kenaikan versi protokol. Tidak ada broadcast posisi → hemat kuota. |
| C4 | Roadmap master M2–M9 tidak memuat Tahap A–E. | Nomor milestone harus konsisten. | Milestone yang **belum dimulai** disusun ulang (§7). M0/M1 tidak berubah. |

## 5. Bagian Single-player yang dapat DIPAKAI ULANG (tanpa mengubahnya)

| Komponen | Dipakai untuk | Cara |
| --- | --- | --- |
| `buildWorld(scene, map, upgrades)` + `getMap(mapId)` + 8 peta | Merender angkringan pribadi (pemilik & pengunjung) | Panggil dengan `mapId` & `upgrades` dari server. Tanpa `SalesController`, panel, atau `GameState`. |
| `LightingSystem`, `CameraController`, `WeatherFx`, atlas pixel art | Pencahayaan, kamera, zoom, efek di kedua area | Dipakai langsung (sudah menerima parameter, bukan `GameState`). |
| `IsoMath`, `TextureFactory`, `AtlasLoader`, palet & pipeline `tools/pixel-art` | Peta produksi & aset bangunan produksi baru | Aset baru dibuat lewat pipeline yang sama (palet 79 warna, density 2×). |
| `upgrades.json`, `locations.json`, `ingredients.json`, `recipes.json` | Katalog upgrade & lokasi angkringan Multiplayer, bahan produksi | Dibaca sebagai data (satu sumber angka); harga Multiplayer bisa diberi pengali di konfigurasi Multiplayer. |
| `InventorySystem` (FEFO murni) | Batch bahan dari produksi/pasar | Logika FEFO dipakai ulang di server pada batch SQL (M4/M5). |
| UI DOM (`el`, `openModal`, `toast`, `.btn`, `.panel`) & i18n | Info plot, profil pemain, panel kunjungan | Dipakai langsung. |

## 6. Risiko teknis

| Risiko | Mitigasi |
| --- | --- |
| Scene Single-player (`AngkringanScene`) sangat terikat `GameContext`/`GameState` | Tidak dipakai untuk Multiplayer; dibuat scene tipis baru yang hanya memanggil `buildWorld` + kamera + cahaya. Single-player tidak diubah. |
| Aset bangunan produksi belum ada (atlas hanya bangunan kota) | Dibuat lewat pipeline pixel art di Tahap C/E. Sampai itu, plot kosong/dimiliki tampil dengan tanah & patok (bukan bangunan palsu). |
| Kuota tulis DO (`CLOUDFLARE_DEPLOYMENT.md` §3) | Pembelian/konstruksi jarang; produksi disimpan agregat; konstruksi selesai dihitung dari waktu (tanpa alarm per bangunan). |
| Dua pemain membeli plot yang sama | Room satu-thread + `UPDATE … WHERE owner_uid IS NULL` + transaksi; diuji. |
| Retry/koneksi putus → aksi dobel | `processed_actions` (id aksi dari client) — aksi sama dikembalikan hasil lama. |
| Data angkringan untuk pengunjung saat pemilik offline | Disimpan di server (bukan di perangkat pemilik) → selalu tersedia. |
| Perangkat lemah | Peta produksi statis + objek sedikit; animasi kosmetik dibatasi; area kunjungan dimuat hanya saat dibuka. |

## 7. Roadmap & penomoran milestone (diperbarui)

M0 & M1 selesai — tidak diubah. Milestone yang **belum dimulai** disusun ulang agar Tahap A–E masuk tanpa bentrok nomor:

| Milestone | Isi | Asal |
| --- | --- | --- |
| **M2** Dunia produksi bersama — fondasi | **Tahap A** (desain, ADR, diagram) + **Tahap B** (peta plot, kepemilikan, beli plot, penempatan bangunan, sinkronisasi, info pemilik) + dompet & ledger (dibutuhkan untuk membeli plot) | Tahap A+B, bagian dari M2 lama |
| **M3** Angkringan pribadi & kunjungan | **Tahap D** + angkringan dasar Multiplayer (lokasi, upgrade, menu, stok, penjualan 24 jam server) | Tahap D + M2 lama |
| **M4** Bangunan produksi & integrasi ekonomi | **Tahap C**: tipe bangunan data-driven, input/output, gudang, cold storage, biaya operasional, upgrade, produksi offline | Tahap C = M4 lama |
| **M5** Pasar & distribusi | Pasar NPC & antar-pemain, kontrak, pengiriman → menutup alur "telur A → angkringan B" | M5 lama |
| **M6** Kualitas & resep sendiri | Kualitas, kesegaran, peracikan | M3 lama |
| **M7** Investasi & kelompok usaha | | M6 lama |
| **M8** Persaingan & reputasi | | M7 lama |
| **M9** Event dunia | | M8 lama |
| **M10** Pengalaman dunia, performa & rilis | **Tahap E** + uji beban, kuota, pemulihan | Tahap E + M9 lama |

Urutan ini paling aman karena: plot & dompet (M2) dibutuhkan semua tahap berikutnya; angkringan pribadi (M3) bisa diuji
tanpa produksi; produksi (M4) baru berguna setelah ada gudang & angkringan yang memakai bahannya; pasar (M5) menyambungkan keduanya.

## 8. Keputusan sementara (bisa diubah lewat konfigurasi)

Belum ada spesifikasi angka dari pemilik; nilai berikut **sementara**, di `src/multiplayer/shared/world/worldConfig.ts`:

| Nilai | Sementara | Alasan |
| --- | --- | --- |
| Modal awal Multiplayer | Rp500.000 | Sama dengan modal awal Single-player |
| Plot | 40 plot: 20 kecil (2×2), 14 sedang (3×3), 6 besar (4×4) | 25 pemain × rata-rata 1–2 plot; sisa untuk persaingan |
| Harga plot | Rp150.000 / Rp400.000 / Rp900.000 | Setara upgrade menengah–besar Single-player; plot kecil terjangkau dari modal awal |
| Batas kepemilikan | 3 plot per pemain | Mencegah satu pemain menguasai peta |
| Cadangan pemain baru | 8 plot hanya boleh dibeli pemain yang belum punya plot | Pemain yang datang belakangan tetap kebagian lahan |
| Biaya pajak lahan harian | Dikonfigurasi, **diberlakukan mulai M4** bersama biaya operasional | Butuh pemrosesan periodik yang dibangun di M4 |

Status: **Tahap A selesai dengan dokumen ini + `WORLD-ARCHITECTURE.md`**. Implementasi berlanjut ke Tahap B (M2).
