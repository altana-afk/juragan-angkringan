# Changelog Multiplayer

Versi game Single-player tidak dinaikkan: Multiplayer belum dirilis ke pemain (tombolnya tersembunyi
sampai `VITE_MP_API_URL` diisi). Entri changelog game (`src/data/changelog.ts`) ditambahkan saat rilis.







## 2026-12-08 · Global Bot Activity Manager (VPS)

- Satu bot = satu aktivitas global (istirahat / single player / multiplayer di satu room), dijaga registry di
  `lobby.sqlite` dengan klaim atomik (`UPDATE … WHERE`), lease, dan `session_id`. Lihat `BOT_ACTIVITY.md`.
- Scheduler pusat (1×/menit) + Decision Engine berbasis persona kehidupan (9 preferensi, 6 arketipe), deterministik.
- Room VPS dalam mode terkelola; bot bisa pindah room sendiri (keluar dulu, baru masuk).
- Runner SP `sp-bot 1.2`: `playDay()` hanya dengan lease SP; tidak memainkan hari dua kali saat restart.
- Panel admin: lembar **Aktivitas bot**. API `/api/admin/bot-activity…`, `/api/sp-runner/activity`.
- Migrasi lobby `0006` + room schema v18 (hanya menambah). Env opsional `BOT_ACTIVITY_MANAGER`, `BOT_ACTIVITY_TICK_MS`,
  `BOT_ACTIVITY_MAX_BOTS_PER_ROOM` (server) dan `SP_BOT_RUNNER_ID` (runner).

## 2026-12-06 · Tampilan desktop: pilihan, kolom angka, scrollbar

- **Laporan Altana:** di desktop, daftar pilihan (`<select>`) tampil sebagai kotak abu-abu bawaan sistem operasi.
  Semua 7 daftar pilihan Multiplayer (barang di Gudang & Pasar, filter pasar, kontrak pemasok, filter lahan, saham, resep dasar,
  tambah bahan, cara berbagi resep) kini memakai komponen baru `src/ui/multiplayer/Picker.ts`:
  - desktop: daftar melayang selebar tombol (naik ke atas bila ruang di bawah kurang), keterangan rata kanan (harga, jumlah);
  - ponsel: lembar dari bawah layar dengan judul, baris setinggi 44px;
  - lebih dari 8 pilihan → kotak cari; keyboard ↑/↓, Home/End, PageUp/PageDown, Enter, Escape, ketik huruf awal;
  - klik di luar / Escape hanya menutup daftar, tidak menutup jendela di belakangnya.
- Kolom angka: panah naik/turun bawaan sistem disembunyikan (angka diketik; ↑/↓ di keyboard tetap jalan).
- Scrollbar di semua jendela game (Single-player & Multiplayer) tipis berwarna cokelat, bukan putih bawaan Windows; tombol
  hapus bawaan kotak cari disembunyikan.
- Tanda strip panjang di teks tampilan diganti (kendala pegawai, nilai kosong di Lahan & Investasi).
- Single-player tidak memakai `<select>`; Panel Debug (alat pengembang) dibiarkan.
- Perbaikan: kartu Etalase di Pasar (desktop) memeras teks barang sampai satu kata per baris dan kolom jumlah menumpuk di
  atas teks. Daftar Pasar kini satu kolom; di semua daftar, tombol turun ke bawah bila tidak muat (teks minimal 160px).

## 2026-12-06 — Perbaikan Asisten Produksi tidak membeli bahan + M18 Integrasi & keseimbangan

- **Laporan Altana:** Asisten Produksi Ahli tidak membeli kedelai untuk pabrik tempe lebih dari 2 jam game. Penyebab yang ditemukan:
  1. Sakelar "Boleh beli" per bahan bawaannya **mati**; mengisi "Beli sampai" tidak menyalakannya → setiap pemeriksaan gagal
     `not_allowed`, hanya terlihat di Riwayat. Sekarang bawaan diizinkan, pengaturan lama yang sudah berisi target ikut diizinkan,
     dan kendala terbaru tampil di kartu pegawai.
  2. Asisten baru membeli ketika bangunan **sudah** berhenti di akhir siklus (pabrik tempe 12 jam game). Sekarang dibeli begitu
     bahan kurang untuk siklus berikutnya.
  3. Perhitungan bersifat malas: pemain yang hanya melihat peta tidak memicu perhitungan. Client kini mengirim `settle` tiap jam game.
- Kasus serupa yang ikut diperbaiki: masa offline sebelum perhitungan pertama terlewat (waktu periksa kini dimulai saat
  pengaturan disimpan); gudang/beli hanya dikerjakan sekali saat dihitung → kini lockstep per waktu periksa (pabrik tidak berhenti
  karena gudang penuh/bahan habis selama offline); daftar "bangunan yang dikelola" berisi bangunan yang sudah dibongkar membuat
  asisten diam → kembali ke semua bangunan; pengaturan/jeda pegawai berlaku mundur → produksi & angkringan dihitung dulu sebelum
  aksi pegawai; masa dijeda/mogok tidak dikejar mundur saat aktif lagi.
- M18: `tests/multiplayer/integration.test.ts` — tiga asisten bersamaan (offline 3 & 10 hari, saldo habis, deterministik),
  jaringan putus (aksi dikirim ulang tidak ditagih dua kali), 25 pemain dengan tiga asisten, lockstep 7 hari, masa jeda.
  Rincian: `ECONOMY.md` §17–18.

## 2026-12-06 — M17 Asisten Produksi

- Kartu Asisten Produksi di menu Pegawai + layar **Atur asisten produksi** dengan tiga sakelar: manajemen gudang (batas per
  barang, jual kelebihan, jeda bangunan yang melebihi batas, peringatan gudang hampir penuh), jual barang hampir basi, beli bahan
  input (bangunan yang dikelola, "beli sampai" per bahan, anggaran/jumlah per hari, batas harga).
- Server: `ProductionStore` menjalankan rencana kerja asisten di dalam settle produksi (idempotent, juga saat offline); stok
  cadangan (bahan siklus, kontrak, masak otomatis) tidak dijual; uang di ledger `asisten_jual` / `asisten_beli`.
- Bangunan yang dijeda asisten tampil "Dijeda asisten: hasil melebihi batas gudang".
- Test: `tests/multiplayer/prodassist.test.ts` (parser, kepemilikan, beli offline, batas anggaran/izin/harga/jumlah, pegawai dijeda,
  jual hampir basi + cadangan, jual kelebihan, jeda/lanjut bangunan, audit uang). Rincian aturan: `ECONOMY.md` §17.

## 2026-12-06 — Perbaikan: papan Siap Dijual tidak ikut berubah

- **Laporan Altana:** porsi di papan Siap Dijual tidak berkurang saat pelanggan membeli / tidak bertambah saat Asisten Angkringan
  memasak. **Penyebab:** server menghitung penjualan & masakan asisten di akhir setiap jam game (±37,5 detik nyata), tetapi
  tampilan angkringan hanya diminta ulang tiap 20 detik tanpa mengikuti jam game — papan bisa tertinggal hampir satu menit dan
  berubah tanpa tanda. Pelanggan yang terlihat di layar hanya animasi (tidak mengubah stok).
- **Perbaikan:** tampilan angkringan diminta tepat setelah setiap jam game selesai (`src/multiplayer/client/stallRefresh.ts`) dan
  langsung saat tab terlihat lagi. Menu yang berubah diberi tanda singkat **−n** (terjual) / **+n** (dimasak) yang memudar
  (tanpa animasi bila "Kurangi gerak" di perangkat aktif). Test: `tests/multiplayer/stallRefresh.test.ts`.

## 2026-12-06 — M16 Asisten Promosi

- **Kartu Asisten Promosi** di menu Pegawai: sakelar **Promosi berjalan** (mati = dijeda, tidak digaji), perkiraan pengaruh
  (+15/25/35% peluang datang, hanya mengisi kursi kosong; kursi per jam & popularitas ditampilkan), kontribusi nyata
  **Hari ini** & **7 hari game** (omzet & pelanggan tambahan), **Biaya 7 hari** (rekrut & gaji), dan apakah omzet tambahan sudah
  menutup biayanya (bila belum: saran menambah kursi).
- **Cara kerja:** per jam game, tambahan = min(kedatangan × bonus, sisa kursi jam itu). Kedatangan tambahan tidak pernah melebihi
  kursi → promosi tidak pernah menambah pelanggan kecewa (tidak menurunkan popularitas). Angka acak sama dengan tanpa promosi,
  jadi tanpa asisten (atau dijeda/mogok) hasilnya identik. Pelanggan tambahan tetap memilih menu, harga & mutu seperti biasa dan
  tetap dipengaruhi lokasi, jam, event, persaingan, popularitas. Maks. 1 Asisten Promosi per pemain (tidak bertumpuk).
- Multiplayer tidak punya sistem iklan; iklan Single-player tidak berubah.
- Server: room schema v15 (`stall_days.promo_customers/promo_sold/promo_revenue`), `StallStore.promoStats`, `StaffStore.promoBonus`;
  pesan `staff` memuat `promo`.
- Test: 5 baru (`tests/multiplayer/promo.test.ts`: menambah pelanggan, Ahli > Pemula, tidak menambah kecewa saat kursi penuh,
  dijeda = tanpa efek, statistik); Multiplayer 204/204.

## 2026-12-06 — M15 Asisten Angkringan (masak otomatis)

- **Pegawai › Asisten Angkringan › Atur masak otomatis:** per menu ada sakelar, "Jika stok ≤" dan "Masak (maks. = porsi sekali
  masak dari upgrade)". Sumber bahan: **Gudang saja** (bawaan) atau **Boleh beli kekurangan** dengan anggaran per hari game
  (terlihat "Terpakai hari ini"). Kartu pegawai menampilkan ringkasan aturan; Riwayat mencatat hasil masak & alasan gagal.
- **Cara kerja:** di akhir setiap jam game (juga saat offline) asisten memeriksa menu yang aktif; stok (yang belum basi) ≤ pemicu →
  masak sekali. Urut dari stok paling sedikit, maks. pekerjaan per jam: Pemula 1 · Terampil 2 · Ahli 9. Satu menu paling banyak
  sekali per jam (tidak ada pemicu berulang). Hasil siap dijual mulai jam berikutnya.
- **Validasi sebelum memotong apa pun:** menu ada di angkringan & resep terbuka, porsi ≤ batas upgrade, bahan gudang cukup
  (atau boleh beli & dalam anggaran), saldo cukup. Memasak memakai `cookPortions` yang sama dengan masak manual (atomik): tidak
  ada makanan gratis, tidak ada bahan terpotong tanpa hasil. Gagal → dicatat sekali per menu per hari game, dicoba lagi jam
  berikutnya. Asisten yang dijeda/mogok tidak bekerja.
- **Server:** penjualan per jam di `StallStore.settleSales` kini bisa menyimpan hasil sementara (flush) di tengah perhitungan
  sebelum asisten memasak; tanpa asisten urutannya tetap sama. Gudang (produksi) dihitung dulu bila punya Asisten Angkringan.
  Gaji dihitung sebelum penjualan (status mogok terbaru). Aksi baru `setStaffSettings`; `staff` kini memuat menu angkringan.
- **Jaminan yang diuji:** room dengan asisten tanpa aturan aktif = room tanpa asisten (penjualan, stok, popularitas, reputasi
  identik); hasil sama walau 1 hari dihitung sekaligus atau 6 tahap.
- Perbaikan tampilan: jendela yang terbuka di atas jendela lain kini pekat (isi di bawahnya tidak tembus).
- Test: 8 baru (`tests/multiplayer/autocook.test.ts`); Multiplayer 199/199.

## 2026-12-06 — M14 Fondasi pegawai (+ perbaikan pajak offline)

- **Menu Pegawai** (tombol 🧑‍🍳 di HUD; ponsel 4 kolom: Pemain · Plot saya · Gudang · Pasar / Investasi · Pegawai · Angkringanku).
  Tab **Pegawaiku** (kartu per spesialisasi: nama, tingkat, status, kemampuan, gaji, Jeda/Lanjutkan, Berhentikan… dengan
  konfirmasi), **Rekrut** (Angkringan / Promosi / Produksi, 3 kandidat per hari game, konfirmasi dengan biaya & saldo sesudah),
  **Riwayat** (rekrut, gaji, jeda, mogok, keluar, diberhentikan). Ponsel & desktop (desktop lebih lebar, 3 kartu sejajar).
- Angka (disetujui): Pemula / Terampil / Ahli — gaji Asisten Angkringan & Produksi Rp5rb / 9rb / 15rb, Asisten Promosi Rp6rb / 12rb /
  20rb per hari game; rekrut = 10× gaji; maks. 1 pegawai per spesialisasi. Kandidat dihitung dari (room, pemain, spesialisasi,
  hari game), peluang 60/30/10, selalu ada minimal satu Pemula.
- **Gaji** dipotong per hari game secara malas (juga saat offline), tidak pernah dobel. Dijeda = tidak bekerja & tidak digaji.
  Tidak terbayar = mogok; terbayar lagi = bekerja; tertunggak 3 hari berturut-turut = keluar. Ledger: `rekrut_pegawai`, `gaji_pegawai`.
- Server: `StaffStore.ts`, room schema v14 (`employees`, `staff_log`), aksi `hireStaff` (server menghitung ulang kandidat — tingkat &
  biaya tidak bisa dimanipulasi), `pauseStaff`, `fireStaff`; pesan `staff`. Reset admin ikut menghapus pegawai.
- **Perbaikan (temuan T1):** pajak lahan & perawatan untuk hari offline lebih dari 7 hari game kini ditagih semua (dulu sisanya hilang).
- **Belum:** pegawai belum mengerjakan tugasnya — memasak otomatis (M15), promosi (M16), gudang produksi (M17). Sampai itu, pegawai
  digaji tetapi belum berdampak. Jangan dirilis ke pemain sebelum M15–M17.
- Test: 11 baru (`tests/multiplayer/staff.test.ts`, termasuk perbaikan pajak); Multiplayer 191/191.

## 2026-12-06 — M13 Pasar lahan (+ perbaikan bug M12)

**Perbaikan bug (laporan Altana):** setelah bangunan dihancurkan, plot di browser tetap tampak berbangunan. Penyebab: daftar jenis
pesan yang diterima client (`parseServerMessage`) belum memuat `buildingGone`, jadi pesannya dibuang diam-diam. Diperbaiki + test yang
memastikan setiap pesan server dalam alur bongkar & pasar lahan lolos parser client. Pesan "Permintaan tidak valid." untuk bangunan
yang sudah tidak ada diganti "Bangunan ini sudah tidak ada." Test `quality.test.ts` disesuaikan dengan modal awal Rp500rb (angka benar).

**Pasar lahan (Investasi › Peluang):**
- Tab Peluang kini punya dua bagian: **Lahan (n)** (bawaan) dan **Saham (n)**. Lahan: kotak cari (plot, bangunan, penjual),
  pilihan Semua / Kosong / Bangunan, dan "Filter & urutan" (jenis bangunan, ukuran, rentang harga, terbaru/termurah/termahal).
- Detail penawaran: penjual, lokasi, ukuran, jenis penawaran, bangunan & level, kondisi produksi, hasil per siklus, biaya operasional,
  pajak lahan, nilai buku, waktu ditawarkan, harga, dan catatan (barang gudang penjual tidak ikut, siklus mulai ulang).
  Tombol Beli → konfirmasi (saldo sekarang & sesudah). Tombol Beli tidak muncul bila saldo kurang / batas plot / milik sendiri.
- Jual: dari lembar plot ("Jual plot…") atau Investasi › Usahaku › Lahan milikku. Pilih **Plot saja** (hanya plot kosong) atau
  **Plot + bangunan**, harga (nilai buku, batas, komisi, uang yang diterima tampil langsung), lalu Terbitkan. Batalkan kapan saja
  sebelum terjual. Riwayat jual beli lahan di Usahaku.
- Peta & lembar plot: plot yang dijual diberi label harga 🏷️ untuk semua pemain; pemain lain bisa "Lihat penawaran".
- Angka (disetujui): harga 50–300% nilai buku, komisi 5% dari penjual, maks. 3 penawaran per pemain. Bangunan yang masih dibangun
  tidak bisa dijual; kelompok usaha tidak membeli lahan.
- Server (`LandStore.ts`, room schema v13 `land_offers` + `land_trades`): aksi `offerLand`, `cancelLandOffer`, `buyLand` atomik &
  idempotent; pembeli mengirim isi penawaran yang ia lihat (`offer_changed` bila berbeda); produksi & pajak penjual dan pembeli
  dihitung dulu; uang & kepemilikan pindah dalam satu transaksi; dua pembeli bersamaan → hanya satu berhasil. Selama ditawarkan:
  bangun, bongkar, naik level dikunci (`listed`); nyala/mati boleh. Admin (lepas plot, hapus bangunan, reset) ikut membatalkan
  penawaran terkait.
- Dua bahasa, ponsel 360–390 px & desktop. Test: 14 baru (`tests/multiplayer/land.test.ts`) + 2 regresi parser; Multiplayer 180/180.

## 2026-12-06 — M12 Penghancuran bangunan

- **Hancurkan bangunan** milik sendiri dari lembar info plot (tautan merah di bawah info bangunan, jauh dari tombol utama).
  Bangunan yang masih dibangun: **Batalkan pembangunan**. Plot kembali kosong dan **tetap milik pemain**; bisa dibangun lagi.
- Dialog konfirmasi menyebut semua akibatnya: uang yang kembali, level yang hilang, progres siklus yang hilang (%),
  hasil yang sudah jadi tetap di gudang, kapasitas gudang yang berkurang, dan biaya yang tidak kembali.
- Angka (disetujui 6 Des, `src/multiplayer/shared/world/demolishRules.ts`): tanpa biaya bongkar, 40% dari biaya bangun +
  naik level kembali; batal saat konstruksi 80%. Bangun-bongkar berulang selalu rugi.
- Server: aksi `demolish` (atomik & idempotent) menghitung produksi & pajak pemilik dulu, sehingga siklus yang sudah selesai
  masuk gudang; tidak ada barang yang dihapus atau digandakan. Gudang/Cold storage ditolak (`storage_overflow`) bila isi
  gudang + kiriman di jalan tidak muat di kapasitas sisa. Ledger: `bongkar_bangunan` / `batal_bangun`. Pesan baru
  `buildingGone` ke semua pemain. Kode `listed` disiapkan untuk pasar lahan (M13).
- Dua bahasa. Test: 11 baru (`tests/multiplayer/demolish.test.ts`); Multiplayer 163/164 lulus — satu yang gagal sudah gagal
  sebelum M12 (`quality.test.ts`, modal awal Rp500rb vs syarat Rp1,5 juta; temuan T2).

## 2026-12-06 — Pixel art bangunan produksi, papan Siap Dijual, perbaikan produksi

- **Bangunan produksi pixel art** (palet cozy-night, density 2x, gaya sama dengan bangunan kampung): sawah, kebun sayur,
  peternakan ayam, penggilingan padi, pabrik tahu & tempe, pengolahan daging, gudang, cold storage — per ukuran plot,
  plus rangka konstruksi. Sumber: `tools/pixel-art/production.py` → `src/assets/art/mpworld/` → atlas `mpworld`.
- **Papan "Siap Dijual"** di angkringan sendiri (seperti Single-player): menu yang dijual + porsi tersisa per Makanan/Minuman,
  tanda Habis, ringkasan gudang (ketuk → panel Gudang). Bisa diciutkan.
- **Perbaikan:** bangunan yang berhenti karena gudang penuh (atau bahan/saldo kurang) kini **lanjut otomatis** begitu
  penyebabnya hilang (jual, masak, pasang etalase, barang basi dibuang, saldo bertambah) — tidak perlu dimatikan/dinyalakan.
- **Perbaikan:** lembar info plot langsung memperbarui status saat Matikan/Nyalakan (tanpa menutup panel).

## 2026-12-06 — M10 Pengalaman dunia, performa & rilis (+ permintaan Altana)

**Permintaan:**
- **Admin memicu event sendiri** (panel Admin → room → *Event dunia…*): pilih jenis, barang/lokasi, lama (1–7 hari game),
  mulai sekarang atau nanti (≤ 7 hari). Bisa dihentikan/dibatalkan, dan jadwal otomatis bisa dimatikan per room.
  Disimpan di tabel room `admin_events` (schema v12), dikirim ke pemain lewat pesan `events`, tercatat di log admin.
- **Perkiraan biaya masak ikut harga event:** modal/porsi di menu & tombol uji coba resep memakai harga bahan NPC saat ini
  (resep sendiri/pinjaman dihitung server).
- **HUD ponsel tanpa info terpotong:** nama room boleh 2 baris, jam & online turun baris, statistik angkringan
  (lokasi, popularitas, reputasi, terjual) dipecah per butir dan bisa turun baris.
- **NPC pengunjung & animasi idle di angkringan:** pelanggan datang–duduk–makan–pergi (memakai simulasi Single-player,
  tampilan saja; tanpa stok mereka pulang kecewa), penjual bergerak di gerobak, kucing Si Belang berkeliaran.

**M10:**
- Dunia produksi lebih hidup: asap & pekerja di bangunan yang berproduksi; ikon 🔨 dibangun, 💤 mati, 💸/📦/⚠️ berhenti.
  Mengikuti pengaturan "Kurangi gerak".
- Pemangkasan data lama sekali per hari (processed_actions > 30 hari, ringkasan harian > 30 hari game). Ledger tidak dipangkas.
- Pemulihan room ke waktu lampau (Durable Object PITR, ≤ 30 hari) dari panel Admin, dengan konfirmasi nama room.
- Uji beban 25 pemain (`npm run test:load` di `server/multiplayer`): p95 jawaban aksi 14 ms, 0 putus, 0 error.
- Daftar periksa rilis: `RELEASE.md`.
- Test: Vitest 712, browser 52, admin 35, uji beban 9.

## 2026-12-06 — M9 Event dunia

- Enam jenis event: **festival** (pelanggan satu lokasi +35%), **hujan deras** (semua angkringan −25%),
  **kelangkaan** (harga beli & jual NPC satu barang +50%, 2 hari), **pasokan melimpah** (−30%, 2 hari),
  **pesanan besar** (harga jual ke NPC +40%), **tarif listrik naik** (biaya operasional produksi +50%).
- Jadwal dihitung dari ID room + hari game: server & client sama persis, **tanpa tulis database & tanpa pesan tambahan**.
  Penjualan/produksi yang dihitung belakangan (saat offline) tetap memakai event yang berlaku pada jam itu.
  Hari 1 selalu tenang; peluang event baru 60% per hari, mulai pukul 06.00; event besok sudah diumumkan.
- Chip event di bawah HUD (dunia & angkringan) → panel "Event dunia" (sedang berlangsung & akan datang).
- Harga di Gudang ikut event (tanda ⚡ bila berubah).
- Test: Vitest 710, browser 50.

## 2026-12-06 — M8 Persaingan & reputasi

- **Reputasi angkringan (0–100, awal 50):** dinilai setiap akhir hari game dari pelayanan (porsi terjual vs pelanggan
  yang pulang), mutu porsi, dan kewajaran harga (dibanding harga dasar). Bergerak 20% per hari menuju nilai hari itu.
- **Persaingan lokasi:** angkringan di lokasi yang sama berebut pelanggan — tiap pesaing mengurangi pelanggan ±15%;
  reputasi di atas rata-rata pesaing merebut bagian lebih besar (maks. +25%), di bawahnya kehilangan (maks. −25%).
- **Papan peringkat** di panel Pemain (tab Peringkat): urut reputasi, omzet, atau porsi terjual 7 hari game terakhir.
- Reputasi & jumlah pesaing tampil di HUD angkringan dan Laporan hari ini. Room schema v11.
- Test: Vitest 706, browser 49.

## 2026-12-06 — M7 Investasi & kelompok usaha

- **Saham angkringan:** setiap angkringan = 100% (dalam kelipatan 1%). Pemilik boleh menjual sebagian, tetapi wajib
  tetap memegang minimal 51%. Pemegang saham boleh menjual lagi; pemilik boleh membeli kembali.
- **Bagi hasil harian:** tiap pukul 17.00 waktu dunia, laba bersih hari sebelumnya (penjualan − biaya masak & lisensi − sewa)
  dibagi ke pemegang saham sesuai persentasenya. Rugi = tidak ada pembagian. Dihitung server, tidak pernah dobel.
- **Kelompok usaha:** maks. 5 anggota, kas bersama dari setoran. Ketua membeli/menjual saham atas nama kelompok;
  dividen masuk kas; kas dibagi sesuai porsi setoran. Keluar = menerima bagian kas.
- Tombol **🤝 Investasi** di HUD (ponsel: 2 baris × 3 tombol). Panel: Peluang · Usahaku · Portofolio · Kelompok.
- Room schema v10. Reset admin ikut menghapus saham, penawaran & keanggotaan kelompok.
- Test: Vitest 702, browser 47.

## 2026-12-06 — Rahasia resep & 50 slot

- Resep yang dibagikan (gratis/berlisensi) tidak lagi memperlihatkan resep dasar & bahannya ke pemain lain — server hanya
  mengirim nama, tingkat, modal/porsi & harga dasar. Racik dimatikan untuk resep pinjaman.
- Slot resep sendiri 5 → 50. Test: 697 Vitest, browser 43.

## 2026-12-06 — Perbaikan bug laporan & M6 lanjutan

**Perbaikan (laporan Altana):**
- Resep sendiri hilang dari menu / porsi seolah tidak bertambah setelah masak: resep dasar yang terbuka lewat saldo/popularitas
  terkunci lagi saat saldo turun. Sekarang resep yang pernah terbuka tetap terbuka (disimpan server, migrasi v8).
- Saldo tidak bertambah saat di angkringan: tampilan angkringan kini disegarkan tiap 20 detik (penjualan, sewa & saldo dari server).
- "Tidak cukup" padahal saldo tampak cukup: sewa/pajak/biaya produksi memotong saldo tanpa memperbarui HUD. Kini saldo sebenarnya
  dikirim saat server menolak, dan pesan menyebut perkiraan biaya bahan.

**M6 lanjutan:** lisensi resep (privat / gratis / berlisensi per porsi, migrasi v9) & minigame racik (bonus mutu ≤ +5 dinilai server).
Test: 695 Vitest (6 baru), browser 43; semua E2E lain & Single-player lulus.

## 2026-12-06 — M6 Kualitas & resep sendiri

- Mutu 0–100 per batch & porsi: NPC 50, bangunan mentah 60–80, olahan = rata-rata input + bonus level; kesegaran menurunkan mutu.
- Mutu ikut barang di etalase, kiriman, dan kontrak; tampil di Gudang, Pasar, Menu (pemilik & pengunjung).
- Pelanggan lebih memilih porsi bermutu; popularitas naik lebih cepat.
- Peracik **Resep sendiri** (Menu & masak → 🧪): resep dasar + 1–3 bahan, kecocokan langsung, uji coba bahan sungguhan, maks. 5 resep.
- Migrasi room v7. Reset admin juga menghapus resep sendiri.
- Test: 689 Vitest (11 baru), E2E mutu 10, browser 39; semua E2E lain & Single-player lulus.

## 2026-12-06 — Kontrol admin Multiplayer

- Melanjutkan pekerjaan sesi 3–5 Des yang belum tersambung: rute `/api/admin/*`, gateway room, Cron harian hapus permanen.
- Panel admin terpisah (`tools/mp-admin`, `npm run mp:admin`): ponsel (daftar → detail, lembar aksi) & desktop (room kiri, detail kanan).
- Perbaikan: modal awal pemain menjadi Rp0 bila room tidak menyimpan modal (meta kosong terbaca 0); urutan log admin stabil.
- `ALLOWED_ORIGINS` dev: `https://altana.my.id/index.php?...` → `https://altana.my.id` (origin tidak memuat path), + `http://localhost:5182`.
- Test disesuaikan dengan modal awal Rp5.000.000 (worldConfig). Test: 678 Vitest (11 admin baru), E2E admin 27, server 16/17/10/19/36, browser 34.

## 2026-12-02 — M5 Pasar & distribusi

- Panel **Pasar**: etalase antar pemain (pasang dari gudang, beli sebagian, tarik kembali), komisi 5%, ongkir, batas harga.
- Pengiriman: barang tiba 2 jam game setelah dibeli; ruang gudang pembeli dicadangkan; umur simpan ikut barang asli.
- Kontrak pemasok harian dengan escrow: pengiriman otomatis dari gudang pemasok, hari gagal dikembalikan, batal otomatis jika tidak diambil.
- HUD dunia: 5 tombol (ponsel 3+2, desktop satu baris).
- Migrasi room v5. Test: 667 Vitest (9 baru), E2E pasar 16, produksi 17, angkringan 10, dunia 18, M1 36, browser 34.

## 2026-12-02 — M4 Bangunan produksi & gudang

- Bangunan produksi benar-benar menghasilkan barang per siklus (juga saat offline): sawah, kebun, peternakan, penggilingan, pabrik tahu/tempe, olahan daging.
- Gudang pribadi dengan kapasitas, umur simpan & barang basi; Gudang (+kapasitas) dan Cold storage (barang mudah basi awet 3×).
- Biaya operasional per siklus, pajak lahan & perawatan per hari game; berhenti otomatis dengan alasan jelas (bahan kurang, gudang penuh, saldo).
- Nyalakan/matikan & naik level (maks. 3) hanya oleh pemilik; status produksi terlihat semua pemain.
- Panel Gudang: beli/jual ke pasar NPC; memasak di angkringan memakai bahan gudang dulu.
- Migrasi room v4 (aman untuk room lama). Test: 658 Vitest (10 baru), E2E produksi 17, angkringan 10, dunia 18, M1 36, browser 31.

## 2026-12-02 — M3 Angkringan pribadi & kunjungan

- Setiap anggota punya angkringan pribadi (lokasi dari 8 lokasi Single-player, upgrade, menu & harga, porsi siap jual).
- Penjualan dihitung server 24 jam per jam game, juga saat pemilik offline; sewa, popularitas, porsi basi; tidak pernah dobel.
- Kunjungan: Pemain → Kunjungi → angkringan pemain lain (hanya-lihat, data publik), pembaruan langsung saat pemilik mengubah sesuatu.
- Visual angkringan memakai `buildWorld` Single-player (upgrade berwujud, lokasi, cahaya sesuai jam dunia).
- Migrasi room v3; `npm run mp:deploy` untuk deploy server dev.
- Test: 648/648 Vitest (12 test angkringan baru), E2E angkringan 10, dunia 18, M1 36, browser 27; Single-player smoke & 8 lokasi lulus.

## 2026-12-02 — M2 Dunia produksi bersama (fondasi)

- **Tahap A:** laporan integrasi (`WORLD-INTEGRATION.md`), 11 ADR dunia (`WORLD-ARCHITECTURE.md`), roadmap milestone yang belum
  dimulai disusun ulang (M3–M10). Konflik dengan desain lama (angkringan di petak dunia) diselesaikan: angkringan = area pribadi.
- **Tahap B — server:** migrasi room v2 (`wallets`, `ledger`, `processed_actions`, `plots`, `buildings`); modal awal Rp500.000;
  aksi `buyPlot` & `build` atomik dan idempotent; batas 3 plot, cadangan 8 plot untuk pendatang baru; konstruksi berbasis jam dunia.
- **Tahap B — game:** room langsung membuka peta produksi (scene Phaser, 40 plot di 4 zona), HUD (jam, online, saldo),
  ketuk plot → info publik + Beli/Bangun, papan nama pemilik, "Plot saya", daftar pemain. Dua bahasa.
- **Test:** 12 test unit dunia (total 636/636), E2E server dunia 18 pemeriksaan, E2E browser 21 pemeriksaan,
  regresi Single-player (smoke + 8 lokasi) lulus.
- **Belum:** produksi berjalan (M4), angkringan pribadi & kunjungan (M3), visual final & NPC (M10). Server dev Cloudflare perlu deploy ulang.

## 2026-12-02 — M0 Audit & desain

- Audit kode & dokumen (`AUDIT-M0.md`): baseline 560/561 test, perbedaan versi (0.25.0 vs 0.24.0, save v15 vs v14),
  sisa kode iklan yang yatim, sistem yang bisa dipakai ulang, risiko, batasan Cloudflare Free.
- Desain arsitektur (15 keputusan teknis), ERD lengkap M1–M8, API, WebSocket, sistem waktu, ekonomi, keamanan.
- Estimasi kuota Cloudflare Free untuk 4 skenario (M1 dan setelah ekonomi).

## 2026-12-02 — M1 Fondasi Multiplayer

**Server** (`server/multiplayer/`, Cloudflare Workers + Durable Objects SQLite + D1):
- Login dengan token Firebase yang diverifikasi server; username dari profil akun; login dev khusus lokal.
- Lobby HTTP: profil, daftar room, buat room (nama, password opsional, kapasitas 2–25), gabung, room terakhir.
- Password room PBKDF2 + penguncian 15 menit setelah 5 kali salah. Batas 3 room per akun, batas room server.
- Tiket WebSocket 60 detik, sekali pakai, hanya untuk satu room.
- Satu Durable Object per room: kehadiran pemain realtime, status, titik gerak, jam dunia dari server,
  data room tersimpan (bertahan saat semua offline / hibernasi / restart), satu akun satu koneksi,
  pembatas pesan, statistik pemakaian kuota.
- Migrasi D1 `0001_init.sql`, migrasi room v1.

**Game:**
- Tombol 🌐 Multiplayer di menu utama (hanya jika server diatur), dimuat terpisah.
- Lobby: daftar room (🔒, pemain, online, pemilik), Lanjutkan room terakhir, buat room (pilihan kapasitas
  berupa chip), gabung dengan password.
- Room: jam dunia bersama, jumlah online, daftar pemain online/offline, notifikasi masuk/keluar,
  status koneksi & sambung ulang otomatis, peringatan saat akun dibuka di perangkat lain.
- Dua bahasa (Indonesia/Inggris). Mobile portrait 360 px & desktop.

**Test:** 63 test Vitest baru, E2E dua klien (36 + 4 pemeriksaan), E2E browser (15), smoke Single-player lulus.

**Belum:** angkringan & ekonomi bersama (M2+), dunia visual bersama (M2), deploy ke Cloudflare (menunggu persetujuan),
peringatan kuota otomatis & endpoint pemulihan room (M9).
