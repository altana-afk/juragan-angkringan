# Evaluasi Fitur — Juragan Angkringan v0.29.0

16 Des 2026

Dokumen ini merangkum seluruh fitur game sampai **v0.29.0** (Kotak Surat, kode hadiah & satu perangkat), sebagai bahan pemeriksaan dan evaluasi perbaikan. Isinya melanjutkan dokumen evaluasi v0.18.3.

Sumber: `src/data/changelog.ts`, `docs/PROGRESS.md`, `docs/multiplayer/*`, `docs/premium/*`, `docs/ADS.md`, `docs/MAP-EDITOR.md`, dan data JSON di `src/data/`. Kolom **Status** menulis keadaan yang tercatat di dokumen proyek. Kolom **Evaluasi** sengaja dikosongkan untuk diisi.

Keterangan status: ✅ rilis ke pemain · ⚠️ kode selesai, menunggu deploy/aktivasi · 🔒 internal/admin · ⏸ belum dirilis

## Ringkasan angka

| Aspek | Jumlah |
| --- | --- |
| Versi game / versi save | 0.29.0 / save v17 (migrasi berantai dari v1) |
| Lokasi / peta | 8 (termasuk Dekat Stadion Bola sejak 0.20.0) |
| Menu jualan | 31 resep (30 menu + Sego Sambal Sri dari cerita) |
| Bahan baku | 31 |
| Upgrade | 36 + 5 upgrade cabang |
| Event harian | 19 + 3 event online |
| Tantangan kampung | 3 (kucing liar, ODGJ, ormas) + 4 minigame + 2 kenalan penolong |
| Tipe pelanggan | 7 tipe + 4 tokoh cerita + 2 kenalan (Mbak Ratna, Pak Bram) + 24 warga bernama |
| Cerita | Kabar Kampung / Buku Dapur Kardi (7 bab, 4 pilihan akhir) + Angkringan Terakhir (5 babak) |
| Pencapaian | 16 |
| Bahasa | 2 (Indonesia, Inggris) |
| Test otomatis | 104 file / 1.186 test (Vitest) + skrip e2e Playwright |
| Multiplayer | Milestone M0–M18 selesai (dunia bersama, server sendiri) |

---

## 1. Fondasi teknis

| Fitur | Keterangan | Status | Evaluasi |
| --- | --- | --- | --- |
| Stack | TypeScript strict, Phaser 3, Vite, Vitest; UI DOM + CSS terpisah dari kanvas | ✅ | |
| Proyeksi isometrik | 2:1, urutan kedalaman per objek, zoom bertingkat penuh (pixel-perfect) | ✅ | |
| Data-driven | Bahan, resep, pelanggan, upgrade, lokasi, event, tantangan, cerita, warga, peta dalam JSON tervalidasi | ✅ | |
| Save system | LocalStorage berversi (v17), migrasi berantai, karantina save rusak, segel anti-ubah (`saveSeal`) | ✅ | |
| Responsif | Ponsel (≥360 px) & desktop (≥900 px, mouse), rotasi, safe-area, panel desktop lebih lebar & dua kolom | ✅ | |
| Renderer | WebGL dengan cadangan Canvas 2D (malam Canvas diperbaiki di 0.24.0) | ✅ | |
| Kualitas grafis | Otomatis / Tinggi / Hemat baterai (30 FPS, partikel dikurangi) | ✅ | |
| Pengaturan animasi | Ikuti perangkat / Normal / Minimal / Kurangi gerak | ✅ | |
| PWA | Pasang ke layar utama, main offline, pembaruan otomatis tanpa mengganggu permainan | ✅ | |
| Dua bahasa | Indonesia & Inggris, format uang/jam per bahasa, bahasa awal dari browser | ✅ | |
| Mode debug | `?debug`, panel 🧪 (stok, waktu, usaha, event, cerita, tantangan) | 🔒 | |
| Editor Peta & Studio Objek | `npm run editor`: ubin, objek, titik kursi/jalur, objek buatan sendiri (opsional mesin AI) | 🔒 | |
| Analitik | Modul `src/analytics` | 🔒 | |

## 2. Siklus permainan inti

| Fitur | Keterangan | Status | Evaluasi |
| --- | --- | --- | --- |
| Fase hari | Persiapan → Berjualan (17.00–02.00) → Laporan → hari berikutnya; kartu judul tiap awal hari | ✅ | |
| Kalender | Hari 1 = Senin 6 Juli 2026; hari kerja vs akhir pekan | ✅ | |
| Kecepatan waktu | Jeda / 1× / 2× / 3×; berhenti saat panel, dialog, minigame terbuka; turun ke 1× saat pesanan online masuk | ✅ | |
| Belanja | Harga harian & tren, kemasan, keranjang, tab kategori, filter (harga turun, daftar persiapan, stok menipis, cepat basi), kotak cari (`/`) | ✅ | |
| Gudang | Kapasitas, umur simpan per batch (FEFO), buang bahan | ✅ | |
| Persiapan / Masak | Daftar persiapan tersimpan, kebutuhan bahan, saringan Semua/Makanan/Minuman, kotak cari, posisi gulir tetap, opsi gulir otomatis | ✅ | |
| Harga jual | Atur sendiri (50–200% harga wajar); kemahalan menurunkan minat & kepuasan | ✅ | |
| Papan Siap Dijual | Stok siap jual di kiri layar, menu habis tampil "× 0", kotak cari | ✅ | |
| Laporan harian | Omzet, modal, laba, sewa, promosi, bank, tantangan, terlaris/terbuang, cabang, online; bonus Pass/booster & hadiah dipisah dari omzet | ✅ | |
| Statistik & Riwayat | Grafik, riwayat 7/30/60 hari, detail lengkap per hari, tampilan berdampingan di desktop | ✅ | |
| Bangkrut | Kas minus 3 hari berturut-turut → layar bangkrut | ✅ | |

## 3. Pelanggan & penjualan

| Fitur | Keterangan | Status | Evaluasi |
| --- | --- | --- | --- |
| 7 tipe pelanggan | Mahasiswa, pekerja, ojol, keluarga, pelanggan tetap, penasaran, royal | ✅ | |
| Permintaan | Bobot jam, popularitas, lokasi, hari, cuaca, event, harga | ✅ | |
| Rombongan | Tiap anggota memesan minimal satu menu; sesekali terlihat mengobrol | ✅ | |
| Kursi & antrean | 10 → 30 kursi dengan upgrade; pelanggan pergi bila tak sabar | ✅ | |
| Arah duduk | Pelanggan menghadap angkringan/meja (diperbaiki 0.23.0) | ✅ | |
| Ganti menu | Menu habis → ganti sekategori / batal sebagian / pergi kecewa | ✅ | |
| Kepuasan & emosi | Skor per rombongan, ikon emosi di gelembung | ✅ | |
| Popularitas & loyalitas | Batas perubahan harian, membuka menu & pelanggan tetap | ✅ | |
| Animasi jalan 4 arah | Pelanggan menghadap arah geraknya | ✅ | |

## 4. Ekonomi & progres

| Fitur | Keterangan | Status | Evaluasi |
| --- | --- | --- | --- |
| Upgrade | 36 upgrade (gerobak, peralatan, kapasitas, kenyamanan, online, Pelihara kucing); semua terlihat di peta sejak 0.20.0 | ✅ | |
| Level usaha | Dari tingkat gerobak, membuka menu spesial | ✅ | |
| Menu | 31 resep, terbuka lewat popularitas, kas, level, cerita | ✅ | |
| Cuaca | Cerah/berawan/hujan/panas; memengaruhi pengunjung & minat hangat/dingin | ✅ | |
| Promosi | 5 iklan satu hari | ✅ | |
| Bank | Deposito berbunga, pinjaman dicicil; buka lewat ketuk kas | ✅ | |
| Pencapaian | 16 pencapaian berhadiah uang | ✅ | |
| Pindah lokasi | Sekali sehari saat persiapan, biaya pindah, sebagian loyalitas hilang | ✅ | |

## 5. Pesanan online

| Fitur | Keterangan | Status | Evaluasi |
| --- | --- | --- | --- |
| Pesanan masuk | Tombol Pesanan (O), terima/tolak sebelum waktu habis, catatan pembeli | ✅ | |
| Cara antar | Kurir sendiri (gaji, ongkir masuk kas, tanpa batas trip harian, maks. 3 pesanan/trip) atau ojol (komisi 20%) | ✅ | |
| Rating kemitraan | Bintang di panel Pengantaran; turun bila pesanan batal | ✅ | |
| Harga online terpisah | Lebih mahal → pesanan lebih jarang | ✅ | |
| Sakelar buka/tutup | Pesanan yang sudah diterima tetap diantar | ✅ | |
| Kirim dari cabang | Pilih sumber atau "Pilih terbaik"; cabang menyisakan stok untuk pembeli di tempat | ✅ | |
| Visual | Driver ojol & kurir bermotor datang/berangkat di samping gerobak | ✅ | |
| Event online | 3 event (mis. Diskon Toko Online) | ✅ | |

## 6. Cabang

| Fitur | Keterangan | Status | Evaluasi |
| --- | --- | --- | --- |
| Buka cabang | Maks. 3, satu lokasi satu angkringan, tutup sementara / pindah | ✅ | |
| Karyawan | Gaji harian/mingguan/bulanan, telat gaji menurunkan kinerja, telat 3× keluar | ✅ | |
| Pasokan | Kirim stok dari toko utama (dengan kotak cari) | ✅ | |
| Penjualan latar belakang | Ikut jam jualan & event lokasi | ✅ | |
| Upgrade cabang | 5 upgrade | ✅ | |
| Laporan | Rincian per cabang di laporan & riwayat | ✅ | |

## 7. Lokasi & event

| Lokasi | Keunikan | Status | Evaluasi |
| --- | --- | --- | --- |
| Jalan Kampung | Seimbang, sewa murah, akhir pekan ramai | ✅ | |
| Dekat Kampus | Mahasiswa banyak, ramai larut, akhir pekan sepi | ✅ | |
| Pinggir Pasar | Bahan lebih murah, ramai sore, sepi setelah 21.30 | ✅ | |
| Depan Stasiun | Dua gelombang ramai, pelanggan kurang sabar, sewa mahal | ✅ | |
| Pasar Malam | Ramai sampai 02.00 & akhir pekan, sore sepi, sewa mahal | ✅ | |
| Seberang RSJ | Pelanggan lebih sabar; kenalan Mbak Ratna | ✅ | |
| Depan Mabes | Anggaran lebih tinggi, ramai larut; kenalan Pak Bram | ✅ | |
| Dekat Stadion Bola | Sepi hari biasa, sangat ramai saat pertandingan & akhir pekan | ✅ | |

- **19 event harian**: nobar, hajatan & pesanan borongan, acara kampus, harga bahan naik/turun, pemadaman, food vlogger, gajian, konser dangdut, kembang api, bus wisata, retribusi, dll. Chip menampilkan "2 event" bila bersamaan.
- **Ciri lokasi** di peta: papan pengumuman kampus, keranjang sayur pasar, papan jadwal kereta, penjual balon, taman RSJ, pos jaga Mabes.

## 8. Cerita, warga & tantangan

| Fitur | Keterangan | Status | Evaluasi |
| --- | --- | --- | --- |
| Kabar Kampung & Buku Dapur Kardi | Pak Gito, Bu Surti, Mas Bayu, Pak Hendra; 7 bab; 4 pilihan akhir; menu rahasia; kabar terlewat diulang warga | ✅ | |
| Angkringan Terakhir | Cerita sampingan pria bersenandung, 5 babak, terbuka setelah cerita Kardi; tidak memengaruhi ekonomi | ✅ | |
| Hati / kedekatan | 5 hati di panel obrolan, naik lewat layanan, menu favorit, obrolan | ✅ | |
| Ngobrol dengan warga | 24 warga bernama berwatak beda, 100+ obrolan (termasuk teori konspirasi karangan), sebagian bisa dijawab (1–3), warga ingat obrolan terakhir | ✅ | |
| Kucing liar | Mencuri 1–2 porsi; ditangkal Si Belang (upgrade Pelihara kucing) | ✅ | |
| ODGJ | Pelanggan menjauh; minigame Ikuti iramanya atau Telepon berantai | ✅ | |
| Ormas | Pungutan 10–15%; bayar atau minigame Kumpulkan warga; didiamkan → menagih 15–20% lewat dialog | ✅ | |
| Kenalan penolong | Mbak Ratna & Pak Bram; saat hati penuh dan sedang makan, ambulans/patroli menyelesaikan tantangan | ✅ | |
| Tebak pesanan kesukaan | Kenalan menyebut pesanan dengan caranya sendiri, benar → hati +2 | ✅ | |
| Aturan minigame | 10–20 detik, jam berhenti, ada tombol Lewati, bisa tanpa suara | ✅ | |

## 9. Dunia yang hidup

| Fitur | Keterangan | Status | Evaluasi |
| --- | --- | --- | --- |
| Penjual | Bergeser ke sisi pelanggan, menyodorkan piring, menuang teh, memasak sesuai alat, beres-beres saat sepi, menghadap lawan bicara | ✅ | |
| Si Belang | Berkeliaran, duduk, menjilati bulu, tidur larut malam, menghadang kucing liar | ✅ | |
| Gelembung | Maks. dua gelembung obrolan bersamaan, tidak menumpuk dengan pesanan | ✅ | |
| Navigasi | NavGrid & "otak" penjual/kucing (`src/systems/life`) — hanya tampilan, tidak mengubah ekonomi | ✅ | |

## 10. Tutorial, panduan & UI

| Fitur | Keterangan | Status | Evaluasi |
| --- | --- | --- | --- |
| Tutorial interaktif | Mbok Darmi, 8 tahap / 29 langkah, tombol disorot, progres tersimpan, bisa dilewati & diulang | ✅ | |
| Panduan & Info | Tombol H, banyak tab (cara main, event, cuaca, lokasi, pelanggan, menu, upgrade, bank & promosi, pencapaian, tantangan, kontrol), menandai kondisi hari ini | ✅ | |
| Apa yang baru | Muncul sekali per versi, ikon 📜 di menu utama | ✅ | |
| HUD | Kas, diamond, hari, jam & fase, chip lokasi/event/kursi, popularitas, cuaca, ikon surat dengan lencana | ✅ | |
| Bar bawah | Per fase; Usaha berisi Upgrade, Promosi, Statistik, Bank, Pengantaran, Cabang | ✅ | |
| Pintasan keyboard | WASD kamera, T statistik, O pesanan, N kabar, H panduan, `/` cari; tidak bentrok saat mengetik atau dialog terbuka | ✅ | |
| Pengaturan | Bahasa, suara (musik/efek/suasana/bisu), grafis, animasi, gulir otomatis | ✅ | |
| Aksesibilitas | Label aria, reduced motion, target sentuh besar | ✅ | |

## 11. Akun, cloud save & leaderboard

| Fitur | Keterangan | Status | Evaluasi |
| --- | --- | --- | --- |
| Login | Google atau email (Firebase), username unik (ganti 30 hari sekali); tamu tetap bisa main | ✅ | |
| Leaderboard | 5 kategori (hari terlama, pendapatan, laba, rugi terbesar, kas); save yang diubah ditandai & tidak dihitung | ✅ | |
| Cloud save | Nomor revisi, cadangan sebelum ditimpa, status sinkron di menu Akun | ✅ | |
| Satu perangkat aktif | Kunci sesi `sessions/{uid}`; "Main di perangkat ini" mengambil alih; perangkat lama kembali ke menu | ⚠️ aturan Firestore perlu deploy | |
| Keluar akun | Unggah progres dulu, lalu hapus data akun dari perangkat | ✅ | |
| Hapus akun | Dari menu Akun; catatan pembayaran tetap disimpan, pemakaian kode dianonimkan | ✅ | |

## 12. Premium & monetisasi

| Fitur | Keterangan | Status | Evaluasi |
| --- | --- | --- | --- |
| Diamond | Mata uang premium, saldo per akun di server (sama di semua perangkat), riwayat transaksi, anti potong dobel | ✅ | |
| Diamond Shop | Tukar ke kas, Debt Eraser, Mass Food Stock, Lucky Box, inventaris item | ✅ | |
| Hadiah Harian | Siklus 7 hari, reset 00.00 WIB (jam server), streak, Lucky Box hari ke-7 | ✅ | |
| Booster Pass | Income / Customers / Storage, 1/3/7 hari dunia nyata, beli lagi menambah waktu | ✅ | |
| Angkringan Pass | Efek permanen (6 efek), aktif di semua perangkat akun | ✅ | |
| Tema | Mengubah warna panel & cahaya lampu; 2 tema eksklusif season | ✅ | |
| Monthly Pass | Season 30 hari, 60 level, Free & Paid Track, poin dari pendapatan/laba/kepuasan; hadiah tak diklaim → Kotak Surat 30 hari | ✅ | |
| Toko Dinamis (Penawaran) | Paket terbatas (diamond, kas, booster, item, tema), harga Rupiah atau diamond, batas beli, hitung mundur, ganti tanpa update game | ✅ (Rupiah: "Segera hadir") | |
| Pembayaran QRIS | Server pembayaran (Cloudflare Worker + D1, Midtrans), webhook, idempotensi | ⚠️ belum aktif sampai server & kunci Midtrans dipasang | |
| Kotak Surat | Pengumuman, hadiah tim, hadiah kode, pengingat season; lencana belum dibaca; butuh akun | ✅ | |
| Kode Redeem | Tukar di Kotak Surat/Akun; sekali per akun; anti tebak (batas gagal per akun & IP) | ✅ | |

## 13. Admin & operasional (internal)

| Fitur | Keterangan | Status | Evaluasi |
| --- | --- | --- | --- |
| Admin premium | Ringkasan, kelola pemain (diamond, item, booster, Pass, tema, Monthly Pass), Penawaran, Kotak Surat, Kode Redeem (kode bersama / N kode unik + CSV), konsol SQL, log admin | 🔒 | |
| Admin multiplayer | `npm run mp:admin`: room, saldo/plot/bangunan, kick & larangan, reset, event dunia manual, pemulihan room ke waktu lampau | 🔒 | |
| Bot single player | Runner VPS memainkan game sungguhan dan masuk leaderboard; diatur dari panel admin | 🔒 | |
| Global Bot Activity Manager | Satu aktivitas per bot (istirahat/SP/MP), scheduler pusat, persona, lease | 🔒 | |

## 14. Multiplayer (dunia bersama)

| Milestone | Isi | Status | Evaluasi |
| --- | --- | --- | --- |
| M1 Fondasi | Login, room (password opsional, kapasitas 5–25), WebSocket, kehadiran, jam dunia, sambung ulang | ✅ diuji | |
| M2 Dunia produksi | Peta 40 plot, beli plot, konstruksi, dompet & ledger | ✅ diuji | |
| M3 Angkringan pribadi | Lokasi, upgrade, menu & harga, masak, penjualan server 24 jam (juga offline), kunjungan hanya-lihat | ✅ diuji | |
| M4 Produksi & gudang | Produksi per siklus, gudang & cold storage, biaya operasional, pajak lahan, naik level | ✅ diuji | |
| M5 Pasar & distribusi | Etalase antar pemain, pengiriman berwaktu tempuh, kontrak pemasok dengan escrow, pasar NPC | ✅ diuji | |
| M6 Mutu & resep sendiri | Mutu 0–100 per batch, kesegaran, peracik resep (profil rasa, 5 tingkat kecocokan), 50 slot | ✅ diuji | |
| M7 Investasi | Saham angkringan (pemilik min. 51%), dividen harian, kelompok usaha maks. 5 | ✅ diuji | |
| M8 Persaingan | Reputasi 0–100, rebutan pelanggan per lokasi, papan peringkat | ✅ diuji | |
| M9 Event dunia | 6 jenis (festival, hujan deras, kelangkaan, pasokan melimpah, pesanan besar, tarif listrik) | ✅ diuji | |
| M10 Pengalaman & rilis | Animasi bangunan, NPC pengunjung, pemangkasan data, uji beban 25 pemain | ✅ diuji | |
| M11 Keseimbangan aset/pegawai | Audit & angka disetujui | ✅ | |
| M12 Hancurkan bangunan | 40%/80% kembali, plot tetap milik pemain | ✅ diuji | |
| M13 Pasar lahan | Jual beli plot kosong & plot + bangunan | ✅ diuji | |
| M14–M17 Pegawai & asisten | Rekrut/jeda/berhentikan; Asisten Angkringan (masak otomatis), Promosi, Produksi | ✅ diuji | |
| M18 Integrasi | Tiga asisten bersamaan, offline panjang, jaringan putus, 25 pemain | ✅ diuji | |

Catatan: tombol Multiplayer hanya muncul bila `VITE_MP_API_URL` diisi. Server sedang dipindah ke VPS (Node + SQLite). Rilis ke pemain menunggu keputusan pemilik (`docs/multiplayer/RELEASE.md`).

## 15. Iklan billboard

| Fitur | Keterangan | Status | Evaluasi |
| --- | --- | --- | --- |
| Objek billboard | 6 jenis (kecil, besar, lebar, digital, iklan dinding, dinding panjang), bagian dari dunia, tanpa pop-up | ⏸ | |
| Klien iklan | AdManager, cache, rotasi, fallback offline, placeholder bila gagal | ⏸ | |
| Backend iklan | Server terpisah + MockAdProvider, dashboard admin 6 halaman | ⏸ | |
| Jaringan iklan sungguhan | Milestone 4, perlu riset kebijakan | ⏸ belum dikerjakan | |
| Analitik & keamanan iklan | Milestone 6 | ⏸ belum dikerjakan | |

## 16. Aset, visual & audio

| Kelompok | Isi | Evaluasi |
| --- | --- | --- |
| Pixel art | Seluruh karakter, gerobak 4 tingkat, tempat duduk, ubin, bangunan, kendaraan, pohon, lapak, wahana pasar malam digambar ulang (0.19–0.20) | |
| Upgrade terlihat | Kompor gas, wajan, kulkas, rak, kipas, tirai hujan, papan Wi-Fi, radio, toilet, motor kurir, termos, dll. | |
| Ikon | Ikon tiap menu di gelembung pesanan, emosi, gelembung bicara, ikon premium (SVG piksel) | |
| Efek | Pencahayaan sore→malam, lampu, asap anglo, hujan, koin memantul, angka uang melayang | |
| Audio | Musik gamelan, efek suara, jangkrik rekaman asli (hanya saat jualan), hujan | |

## 17. Pengujian

- 104 file / 1.186 test Vitest: ekonomi, resep, penjualan, save/migrasi, bank, event, lokasi, cabang, online, tantangan, i18n, premium, pembayaran, penawaran, surat, redeem, sesi.
- Uji browser Playwright (alur penuh, bahasa Inggris, premium; ponsel & desktop).
- Multiplayer: Vitest server, uji browser, uji admin, uji beban 25 pemain.
- Bot simulasi untuk keseimbangan ekonomi.

---

## 18. Catatan untuk evaluasi

**Belum aktif / menunggu deploy**
- Pembayaran QRIS belum aktif: penawaran Rupiah tampil "Segera hadir".
- Aturan Firestore untuk satu perangkat aktif perlu deploy; tes emulator aturan belum pernah jalan di mesin ini.
- Multiplayer belum dirilis ke pemain; migrasi server ke VPS masih berjalan.
- Iklan billboard ditahan sampai Milestone 4–6 selesai.

**Belum teruji di browser dengan akun sungguhan**
- Pembelian penawaran, daftar & klaim surat, dan tukar kode saat login baru diuji lewat test otomatis.

**Perlu penyetelan**
- Keseimbangan ekonomi akhir permainan (sebelumnya terlalu longgar di simulasi), pesanan online, cabang, tantangan.
- Dampak premium (Pass, booster, Debt Eraser, Mass Food Stock) terhadap keadilan leaderboard.
- Nilai hadiah Monthly Pass dan Lucky Box.

**Ide yang tercatat tapi belum diputuskan** (dari evaluasi v0.18.3)
- Titik merah untuk upgrade terjangkau; pasaran Jawa; dialog 2 pilihan; Mode Nightmare.

**Perubahan belum di-commit saat dokumen ini dibuat**
- `src/config/monthlyPassConfig.ts` dan `src/config/seasonThemes.ts` (isi perubahannya tidak tercakup dokumen ini).
