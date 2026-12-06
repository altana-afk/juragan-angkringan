# Audit & Desain — Penghancuran Bangunan, Pasar Lahan, Sistem Pegawai (Tahap A)

Tanggal audit: 6 Des 2026. Dasar: kode di folder kerja lokal (`server/multiplayer/src/room/*`,
`src/multiplayer/shared/*`, `src/ui/multiplayer/*`), skema room v12, `docs/multiplayer/*`, dan sistem Single-player
(`BranchStaffSystem.ts`, `AdvertisingSystem.ts`, `branchStaff.json`). **Belum ada kode yang diubah.**

## 0. Kondisi nyata Multiplayer (bukan rencana)

| Bagian | Status di kode | Catatan |
| --- | --- | --- |
| M0–M10 | Ada & diuji lokal (Vitest 712, browser 52, admin 35, beban 9) | Belum di-deploy ke pemain. Server `dev` perlu `npm run mp:deploy`. |
| Plot & bangunan | Tabel `plots`, `buildings` (v2, v4); `WorldStore.buyPlot/build` atomik + idempotent | Tidak ada aksi bongkar/jual. Admin bisa hapus bangunan/lepas plot **tanpa pemeriksaan apa pun**. |
| Gudang | Tabel `inventory` per **pemain** (bukan per bangunan), FEFO, mutu per batch | Gudang/Cold storage hanya menambah kapasitas pemiliknya. |
| Produksi | Malas (lazy) per siklus; bahan input diambil **di akhir siklus** | Bangunan tidak menyimpan bahan atau hasil sendiri. |
| Investasi | `InvestStore` + `InvestPanel` (tab Peluang · Usahaku · Portofolio · Kelompok) | Peluang saat ini = penawaran saham angkringan. |
| Pasar NPC | `npcBuyUnit/npcSellUnit` (ikut event dunia) | Dipakai Gudang & memasak. |
| Masak MP | `StallStore.cookPortions`: **instan**, bahan gudang dulu, kekurangan **otomatis dibeli dari NPC** | Tidak ada waktu memasak, tidak ada kapasitas simpan porsi (yang membatasi hanya umur porsi). |
| Pelanggan MP | Simulasi per jam game di `settleSales`, dibatasi kursi/jam (6 + upgrade) | Pelanggan melebihi kursi = "pulang kecewa" → **popularitas turun**. |
| Promosi MP | **Tidak ada.** Iklan (`AdvertisingSystem`) hanya di Single-player | Penambah kedatangan MP hanya upgrade `arrivalBonus`, event, persaingan. |
| Pegawai MP | **Tidak ada.** Karyawan hanya di cabang Single-player | — |
| Pemrosesan waktu | Semua malas (dihitung saat diakses). Tidak ada alarm DO/antrean kerja | Batas kejar: angkringan 7 hari game per akses, produksi 7 hari. 1 hari game = 15 menit nyata. |

## 1. Apakah plot & bangunan siap untuk penghancuran?

**Hampir siap, karena datanya sederhana.** Satu bangunan = satu baris `buildings` (`plot_id UNIQUE`). Bangunan tidak
punya inventaris sendiri, tidak memegang bahan di tengah siklus, dan tidak terikat kontrak (kontrak & etalase memakai
gudang pemain). Yang perlu dibuat:

- Aksi `demolish` di `WorldStore` (settle produksi pemilik dulu → cek → hapus baris → pengembalian modal → ledger → audit).
- Pesan server baru `buildingGone { plotId }`: protokol sekarang hanya bisa *mengubah* bangunan (`building`), tidak
  menghapus. Admin memakai kirim-ulang snapshot penuh; untuk aksi pemain itu terlalu berat.
- `WorldModel.removeBuilding()` + gambar ulang plot di `MpWorldScene`.
- Tombol "Hancurkan" di `PlotSheet.ts` + dialog konfirmasi.

Yang wajib dijaga (aturan, lihat §4):

| Kondisi | Aturan usulan |
| --- | --- |
| Siklus produksi berjalan | Settle dulu: siklus yang sudah selesai masuk gudang. Siklus yang belum selesai hilang progresnya (tidak ada bahan yang hilang karena bahan baru diambil di akhir siklus). Dialog menyebut "progres siklus X% akan hilang". |
| Sedang konstruksi | Boleh = "Batalkan pembangunan". Pengembalian mengikuti config tersendiri. |
| Gudang / Cold storage | Kapasitas turun. **Tolak** jika `terpakai + kiriman di jalan > kapasitas setelah dibongkar`, dengan pesan berapa unit harus dikurangi. Tidak ada barang yang dibuang diam-diam. |
| Cold storage | Barang yang sudah masuk tetap memakai umur panjangnya (umur dihitung saat masuk). Dicatat di dialog & dokumen. |
| Upgrade level | Hilang bersama bangunan; nilainya ikut dihitung di pengembalian (jika ada). |
| Pajak/perawatan | Settle sebelum hapus; perawatan gudang berhenti sejak dihancurkan. |
| Plot sedang ditawarkan di pasar lahan | Tolak ("batalkan penawaran dulu"). |
| Pegawai yang ditugaskan ke bangunan ini (nanti) | Tugasnya dilepas otomatis, dicatat di riwayat pegawai. |

## 2. Apakah sistem investasi cocok untuk pasar lahan antar pemain?

**Struktur UI & alur cocok, tabelnya tidak.** `share_offers` khusus saham angkringan (bp, harga per 1%). Pola yang bisa
dipakai ulang: penawaran ber-ID, batas penawaran per penjual, batal penawaran, `pushInvestAll()` ke panel yang terbuka,
tab Peluang di `InvestPanel.ts`.

Yang dibuat baru: tabel `land_offers`, `land_trades` (riwayat), aksi `offerLand / cancelLandOffer / buyLand`, bagian
`landOffers` di `InvestMsg`, dan di tab Peluang dua bagian: **Saham angkringan** & **Lahan & bangunan** (filter: plot
kosong / berbangunan, jenis bangunan, zona, ukuran, rentang harga; urut terbaru/termurah). Penawaran milik sendiri tampil
di tab **Usahaku**.

Batasan yang sudah ada dan harus tetap berlaku: maks. 3 plot per pemain (pembeli), modal tidak boleh negatif
(`CHECK balance >= 0`). Cadangan 8 plot pendatang baru tidak relevan (plot sudah dimiliki).

## 3. Cara paling aman memindahkan kepemilikan plot & bangunan

Satu aksi `buyLand` dalam **satu transaksi `runAction`** (sudah idempotent lewat `processed_actions`). Room memproses
pesan satu per satu, jadi dua pembeli "bersamaan" tetap berurutan; penjaga kedua: `UPDATE land_offers SET status='sold'
WHERE id=? AND status='open' RETURNING` — hanya satu yang berhasil.

Urutan di dalam transaksi:

1. Validasi penawaran `open`, pembeli ≠ penjual, pembeli < 3 plot.
2. **Settle produksi penjual dan pembeli sampai sekarang** (siklus selesai & pajak hari lalu menjadi milik penjual).
   Ini wajib: `payDaily` menagih pajak hari lalu berdasarkan plot yang dimiliki *saat dihitung*, dan `runBuilding`
   memberi hasil ke `owner_uid` *saat dihitung*. Tanpa settle dulu, pembeli akan menerima hasil/pajak milik penjual.
3. Cocokkan **versi penawaran** yang dikirim pembeli (harga, jenis, level bangunan). Jika berubah → tolak
   `offer_changed` (pembeli membeli tepat yang ia lihat).
4. Cek kapasitas gudang penjual bila yang dijual Gudang/Cold storage (aturan sama dengan §1).
5. Kunci penawaran (`status='sold'`), `charge` pembeli (gagal → tolak tanpa perubahan), `credit` penjual (dikurangi
   komisi jika disetujui), ledger dua sisi dengan `ref` = ID penawaran.
6. `UPDATE plots SET owner_uid` + `UPDATE buildings SET owner_uid` dengan klausa `WHERE owner_uid = penjual`
   (penjaga terhadap perubahan di tengah jalan; jumlah baris berubah harus 1).
7. Siklus produksi bangunan dimulai ulang untuk pemilik baru (`cycle_start = sekarang`), `halt` dihitung ulang dengan
   `resume()` untuk pemilik baru.
8. `land_trades` + `audit_log`; siarkan `plot`, `building`, saldo kedua pihak, gudang penjual (kapasitas), `pushInvestAll`.

Selama plot ditawarkan: **bangun, bongkar, naik level dikunci**; nyalakan/matikan tetap boleh (tidak mengubah nilai).
Dua jenis penawaran:

- `plot`: hanya boleh jika tidak ada baris `buildings` di plot itu (dicek saat terbit **dan** saat dibeli).
- `plot_building`: bangunan ikut, termasuk level. Bangunan yang masih konstruksi: usulan **tidak boleh dijual** dulu
  (status & nilainya ambigu).

## 4. Inventaris & produksi saat bangunan dihancurkan atau dijual

Karena inventaris milik pemain, **tidak ada barang yang berpindah bersama bangunan**:

- Hasil yang sudah jadi → sudah di gudang penjual, tetap milik penjual.
- Bahan input → di gudang penjual, tetap milik penjual (pembeli harus mengisi gudangnya sendiri). Ditulis jelas di
  halaman detail penawaran.
- Siklus berjalan → settle dulu; progres siklus yang belum selesai direset. Tidak ada barang dihapus/digandakan.
- Etalase pasar & kontrak pemasok → tidak tersentuh (memakai gudang pemain, barang etalase sudah keluar dari gudang).
- Satu-satunya efek ke gudang: kapasitas (Gudang/Cold storage) → ditolak jika tidak muat.

## 5. Yang bisa dipakai ulang untuk Asisten Angkringan

- `cookPortions` (bahan gudang FEFO, mutu, biaya masak per hari untuk bagi hasil, lisensi resep) — dipakai apa adanya.
- `recipeFor`, `syncUnlocked`, batas porsi `STALL_CONFIG.baseMaxCook + upgrade maxCookPortions` — asisten tidak boleh
  melewati batas upgrade.
- Pola idempotensi "penanda waktu yang sudah dihitung" (`settled_hour`) untuk pekerjaan otomatis.

**Masalah inti:** penjualan dihitung per jam di `settleSales` dengan saldo & stok di memori, lalu ditulis sekali di
akhir. Pemicu "stok ≤ 5" terjadi di tengah perhitungan itu (juga saat offline). Usulan: **settle per pemilik secara
lockstep** — maju jam demi jam: produksi sampai jam h → penjualan jam h → pemeriksaan aturan asisten (masak/beli/jual)
→ simpan. Pekerjaan masak yang butuh waktu disimpan di `staff_jobs` (satu pekerjaan aktif per menu = kunci pekerjaan).
Ini perubahan terbesar di seluruh rencana dan harus dibuat & diuji sebelum asisten mana pun.

Perbedaan dengan permintaan yang perlu diputuskan:
- MP tidak punya "kecepatan memasak" (masak manual instan). Usulan: pekerjaan asisten berdurasi (menit game) dan
  kemampuan memperpendek durasi + menambah pekerjaan paralel; porsi per pekerjaan tetap dibatasi upgrade.
- MP tidak punya kapasitas simpan porsi atau status buka/tutup (buka 24 jam). Batas alami: stok ≤ pemicu + jumlah masak.
- Masak manual membeli kekurangan bahan dari NPC otomatis. Asisten: pilihan **"Gudang saja"** atau **"Boleh beli
  kekurangan"** (dengan batas anggaran harian).

## 6. Asisten Promosi & sistem pelanggan

Titik integrasi: rumus `lambda` di `settleSales` (sudah mengalikan popularitas, lokasi, upgrade, persaingan, event).

Risiko yang ditemukan: kursi dibatasi 6/jam (+upgrade). Popularitas tinggi sudah bisa membuat ±16 pelanggan/jam saat
ramai, sehingga promosi tambahan hanya menambah "pulang kecewa" — dan itu **memperlambat kenaikan popularitas** (−0,06 per orang; simulasi M11: +2,05 vs +0,43 per hari pada popularitas 70, 6 kursi).
Usulan aturan:

- Tambahan promosi per jam = `min(lambda × bonus, sisa kursi jam itu)` → tidak pernah melewati kapasitas.
- Pelanggan promosi dicatat terpisah (`promo_customers`) untuk statistik kontribusi.
- Maks. 1 Asisten Promosi aktif per angkringan (atau hasil berkurang 0,7ⁿ seperti iklan Single-player).
- Tidak mengubah reputasi/persaingan langsung; tidak mencuri pelanggan pesaing (persaingan tetap dari reputasi).
- "Sistem promosi lama" yang disebut di instruksi **tidak ada di Multiplayer**; iklan Single-player tidak disentuh.

## 7. Asisten Produksi ↔ gudang, FEFO, pasar NPC, fasilitas

Semua bahan sudah ada: `inventory` per batch (FEFO, kedaluwarsa, mutu), `takeBatches`, `freeSpace` (memperhitungkan
kiriman di jalan), `npcBuyUnit/npcSellUnit` (ikut event), `cycleRecipe` (kebutuhan input per siklus), status `halt`.

- **B. Jual hampir basi:** batch dengan sisa umur ≤ ambang (jam game, diatur pemain) dijual ke NPC. Stok yang
  **dicadangkan** tidak dijual: input siklus berikutnya bangunan yang menyala + jatah kontrak pemasok besok + bahan
  aturan Asisten Angkringan. Barang basi tidak dijual (memang sudah dibuang oleh `expire`).
- **C. Beli bahan input:** per bangunan yang dipilih: stok minimum → target, batas anggaran per hari game, batas
  jumlah per hari, **batas harga** (mis. tidak membeli saat event kelangkaan +50%), hanya untuk bangunan menyala & tidak
  berhenti karena hal lain, tidak melebihi `freeSpace`.
- **A. Manajemen gudang:** perlu keputusan desain (lihat §11 no. 7). Usulan tanpa membuang barang: batas atas per
  barang; saat gudang hampir penuh asisten (1) menjeda bangunan yang hasilnya sudah melebihi batas atas agar ruang
  dipakai bangunan lain, (2) menjual kelebihan ke NPC **hanya** untuk barang yang diizinkan pemain, (3) memberi peringatan.
- Penugasan: inventaris milik pemain (satu gudang), jadi satu Asisten Produksi mengelola seluruh fasilitas pemiliknya,
  dengan daftar bangunan yang boleh diurus. Tidak pernah menyentuh milik pemain lain (semua query `WHERE uid = pemilik`).

## 8. Apakah pegawai Single-player bisa dipakai ulang?

**Kodenya tidak** — `BranchStaffSystem` bergantung pada `GameState`, cabang, tutup hari, dan i18n Single-player;
Multiplayer memakai SQLite room dan waktu server. Mengimpornya juga berisiko mengubah Single-player.

**Konsep & datanya bisa:** pilihan gaji (harian/mingguan/bulanan dengan ikatan), biaya rekrut ulang, telat gaji →
kinerja turun → keluar setelah 3 kali, rumus hasil berkurang 0,7ⁿ untuk promosi bertumpuk. Dibuat ulang sebagai aturan
murni `src/multiplayer/shared/staff/staffRules.ts` (dipakai server & client). Single-player tidak disentuh.

## 9. Yang perlu dibuat baru

- Migrasi room v13+: `land_offers`, `land_trades`, `employees`, `staff_rules` (atau JSON per pegawai), `staff_jobs`,
  `staff_log`, kolom `promo_customers` di `stall_days`, penanda settle pegawai.
- Aksi: `demolish`, `offerLand`, `cancelLandOffer`, `buyLand`, `hireStaff`, `fireStaff`, `pauseStaff`, `assignStaff`,
  `setStaffRules`, (opsional) `trainStaff`, `refreshCandidates`.
- Pesan: `buildingGone`, `landOffers` di `InvestMsg`, `staff` (daftar pegawai, kandidat, riwayat).
- Kandidat **deterministik** dari (ID room, uid, periode) seperti jadwal event dunia → tanpa tulis database sampai direkrut.
- Settle lockstep per pemilik (§5), gaji per hari game (malas, seperti pajak).
- UI: tombol & dialog Hancurkan di `PlotSheet`, bagian Lahan di Investasi, menu & panel **Pegawai** (ponsel + desktop).
- Test unit, E2E server (`e2e-land.mjs`, `e2e-staff.mjs`), E2E browser, regresi Single-player.

## 10. Risiko teknis & ekonomi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Settle lockstep mengubah inti penjualan & produksi | Bug uang/stok di fitur yang sudah jalan | Kerjakan terpisah (M15 awal) dengan test "hasil sama persis seperti sebelumnya bila tidak ada pegawai". |
| Lupa settle sebelum pindah milik | Hasil/pajak salah orang | Settle dua pihak di transaksi `buyLand` + test khusus. |
| Pasar lahan jadi jalur kirim uang antar akun (harga ekstrem) | Akun kedua "menyuntik" modal | Batas harga terhadap nilai buku + komisi + riwayat transaksi + admin bisa melihat. |
| Bangun-bongkar berulang | Uang tak terbatas | Pengembalian < 100% dari yang dibayar; tidak ada pengembalian pajak. Dengan aturan ini tidak bisa untung. |
| Promosi melebihi kursi | Popularitas turun | Batas sisa kursi (§6). |
| Asisten belanja menghabiskan saldo | Pemain bangkrut diam-diam | Anggaran per hari, batas harga, jeda saat saldo < batas aman, laporan. |
| Pekerjaan otomatis dobel saat reconnect/retry | Barang/uang dobel | Pekerjaan hanya lahir di dalam settle bertanda waktu + `staff_jobs` unik per (pegawai, menu). |
| Kuota tulis Cloudflare | Lebih banyak baris per settle | Riwayat pegawai diringkas per hari game; dipangkas seperti `processed_actions`. |
| 25 pemain × 3 asisten × 168 jam kejar | CPU per settle | Uji beban `load.mjs` diperluas; batas kejar tetap 7 hari. |
| Gaji vs waktu cepat (1 hari game = 15 menit) | Gaji terlalu berat/ringan | Angka diturunkan dari simulasi laba harian, bukan ditebak (§12). |

## 11. Keputusan yang perlu diambil (belum diputuskan)

1. **Ekonomi bongkar.** Rekomendasi: tanpa biaya bongkar, pengembalian sebagian dari total yang dibayar (bangun + upgrade),
   persentase di config, nilai awal ditentukan dari simulasi; batal saat konstruksi boleh lebih tinggi. Alasan: pemain
   tetap rugi saat mengganti bangunan (tidak bisa dieksploitasi) tetapi tidak terkunci keputusan lama.
2. **Batas harga & komisi pasar lahan.** Rekomendasi: batas bawah/atas relatif ke nilai buku (harga plot + bangunan +
   upgrade), komisi sama dengan pasar barang (5%) sebagai pengeluaran uang dari ekonomi.
3. Plot berbangunan yang **sedang konstruksi** boleh dijual? Rekomendasi: tidak (versi pertama).
4. **Kelompok usaha boleh membeli lahan?** Rekomendasi: tidak dulu (bangunan butuh pemilik dengan gudang & dompet pribadi).
5. **Asisten masak boleh membeli kekurangan bahan dari NPC?** Rekomendasi: pilihan per pegawai, bawaan "Gudang saja".
6. **Jumlah pegawai.** Rekomendasi: maks. 1 per spesialisasi per pemain di versi pertama.
7. **Perilaku Manajemen Gudang** (§7 A): setuju dengan usulan jeda + jual kelebihan yang diizinkan + peringatan?
8. **Gaji tidak terbayar:** ikut aturan Single-player (telat → kinerja turun, 3× → keluar)? Pegawai tidak bekerja selama
   gaji tertunggak?
9. **Kejar offline > 7 hari game:** lihat temuan T1 — samakan aturan pajak & gaji.

## 12. Temuan di kode yang sudah ada (di luar fitur baru)

- **T1 — pajak lahan "dimaafkan" setelah 7 hari game offline.** `ProductionStore.payDaily` menagih maks. 7 hari lalu
  langsung memajukan `settled_day` ke hari ini; sisa hari tidak pernah ditagih. Penjualan angkringan justru dikejar
  bertahap (7 hari per akses). 7 hari game = ±1 jam 45 menit nyata, jadi pemain yang offline semalam membayar jauh lebih
  sedikit pajak. Gaji pegawai harus memakai aturan yang sama — perlu keputusan apakah T1 diperbaiki.
- **T2 — dokumen berbeda dari kode:** `TIME_SYSTEM.md` menyebut alarm Durable Object untuk bagi hasil 17.00;
  implementasinya malas (dihitung saat settle). `CHANGELOG.md` menyebut modal awal Rp5.000.000 di `worldConfig`, padahal
  `WORLD_CONFIG.startingCapital = 500_000` (bisa jadi angka room dari admin — perlu dicek di test).
- **T3 — hapus bangunan oleh admin tanpa pemeriksaan** (kapasitas gudang, penawaran). Setelah M12, admin memakai aturan
  bongkar yang sama.
- **T4 — `claude/multiplayer.md` di Project masih menulis status 2 Des (M2).** Diperbarui bersama laporan ini.

## 13. Alur (diagram)

```mermaid
flowchart TD
  A[Ketuk bangunan milik sendiri] --> B[PlotSheet: Hancurkan]
  B --> C{Server: pemilik? tidak ditawarkan?}
  C -- tidak --> X[Tolak + alasan]
  C -- ya --> D[Settle produksi & pajak pemilik]
  D --> E{Gudang/Cold storage: barang muat setelah kapasitas turun?}
  E -- tidak --> X
  E -- ya --> F[Hapus bangunan · pengembalian modal · ledger · audit]
  F --> G[Siarkan buildingGone + saldo + gudang]
```

```mermaid
sequenceDiagram
  participant P as Pembeli
  participant R as Room (satu transaksi)
  participant S as Penjual
  P->>R: buyLand(offer, versi, id aksi)
  R->>R: cek aksi sudah diproses? (idempotent)
  R->>R: penawaran open? versi sama? pembeli < 3 plot?
  R->>R: settle produksi & pajak penjual + pembeli
  R->>R: kunci penawaran (open→sold)
  R->>R: potong saldo pembeli → tambah saldo penjual (−komisi)
  R->>R: pindah owner plot & bangunan, reset siklus
  R-->>P: result ok + saldo
  R-->>S: saldo + gudang
  R-->>R: siarkan plot/building + Peluang
```

```mermaid
flowchart LR
  H[Settle pemilik jam h] --> P1[Produksi sampai h]
  P1 --> S1[Penjualan jam h]
  S1 --> J{Aturan asisten}
  J -->|stok menu ≤ pemicu & tanpa pekerjaan aktif| K[Mulai pekerjaan masak]
  J -->|batch hampir basi, tidak dicadangkan| L[Jual ke NPC]
  J -->|input < minimum & anggaran cukup| M[Beli dari NPC]
  K & L & M --> N[Catat riwayat] --> H2[Jam h+1]
```

## 14. Rencana implementasi (melanjutkan roadmap, nomor M0–M10 tidak diubah)

| Milestone | Tahap | Isi | Prasyarat |
| --- | --- | --- | --- |
| **M11** | A | Laporan ini + keputusan §11 + simulasi keseimbangan (skrip yang menghitung laba harian per jenis bangunan & angkringan untuk dasar angka bongkar, harga lahan, gaji) | — |
| **M12** | B | Penghancuran bangunan + pesan `buildingGone` + admin memakai aturan yang sama | Keputusan 1 |
| **M13** | C | Pasar lahan di Investasi › Peluang (plot kosong & plot + bangunan), Usahaku, riwayat, versi penawaran | Keputusan 2–4 |
| **M14** | D | Fondasi pegawai: data, kandidat deterministik, rekrut/jeda/pecat, gaji per hari game, menu Pegawai, riwayat | Keputusan 6, 8, 9 |
| **M15** | E | **Settle lockstep** (tanpa mengubah hasil lama) → Asisten Angkringan: aturan per menu, `staff_jobs`, validasi | M14, keputusan 5 |
| **M16** | F | Asisten Promosi: tambahan dibatasi kursi, statistik kontribusi | M15 (lockstep) |
| **M17** | G | Asisten Produksi, tiga aktivitas terpisah & diuji satu per satu: B jual hampir basi → C beli input → A manajemen gudang | M15, keputusan 7 |
| **M18** | H | Integrasi & balancing: tiga asisten bersamaan, offline panjang, jaringan putus, 25 pemain, regresi Single-player, dokumentasi | Semua |

Setiap milestone memberi laporan 10 butir (selesai, berfungsi, file, cara kerja, hasil test, jumlah lulus/gagal, bug,
belum selesai, risiko, dokumen). Single-player tidak diubah; semua kode baru ada di `src/multiplayer/` dan
`server/multiplayer/`.
