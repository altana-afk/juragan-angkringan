# Evaluasi Fitur & Aset — Juragan Angkringan v0.18.3

Nov 29, 2026 · @Altana

Dokumen ini merangkum seluruh fitur, sistem, aset, dan visual yang sudah masuk ke game sampai **v0.18.3** (Pencarian menu & tampilan desktop), sebagai bahan evaluasi. Sumber: catatan progres proyek dan kode sumber. Kolom **Evaluasi** sengaja dikosongkan untuk diisi.

## Ringkasan angka

| Aspek | Jumlah |
| --- | --- |
| Lokasi / peta | 7 (+1 tersembunyi: Dekat stadion bola) |
| Menu jualan | 30 + 1 menu cerita |
| Bahan baku | ±31 |
| Upgrade | 36 + 5 upgrade cabang |
| Event harian | 19 + 3 event online |
| Tantangan kampung | 3 (kucing bandit, ODGJ, ormas) + 4 minigame |
| Tipe pelanggan | 7 + pelanggan bernama (cerita) |
| Pencapaian | 16 |
| Bahasa | 2 (Indonesia, Inggris) |
| Test otomatis | 358 unit/integrasi + 2 skrip e2e |
| Versi save | v13 (dengan migrasi dari v1) |

## 1. Fondasi teknis

| Fitur | Keterangan | Evaluasi |
| --- | --- | --- |
| Stack | TypeScript strict, Phaser 3.90, Vite, Vitest; UI DOM + CSS terpisah dari kanvas |  |
| Proyeksi isometrik | 2:1, urutan kedalaman per objek (center/front/ground) |  |
| Data-driven | Bahan, resep, pelanggan, upgrade, lokasi, event, iklan, peta, tantangan semuanya JSON tervalidasi |  |
| Save system | LocalStorage berversi (v13), migrasi berantai, karantina save rusak, autosave terbatas |  |
| Responsif | Tata letak ponsel (≥360 px) & desktop (≥900 px dengan mouse), rotasi layar, safe-area |  |
| Renderer | WebGL dengan cadangan Canvas 2D |  |
| Mode hemat baterai | Otomatis/Tinggi/Hemat: 30 FPS, peta cahaya lebih jarang digambar, partikel dikurangi |  |
| Bundel | Phaser dipisah ke chunk sendiri; pembaruan game ±68 kB gzip |  |
| Rilis | Web/PWA, GitHub Pages (`altana-afk/juragan-angkringan`), siap itch.io |  |
| Dua bahasa | Indonesia & Inggris (`tr()`, data tumpangan `src/i18n/en/`), format angka/tanggal per bahasa |  |
| Mode debug | `?debug`, panel 🧪 dengan 6 tab (stok, pemain & waktu, usaha, event & online, cerita, tantangan) |  |
| Editor Peta | `npm run editor`: ubin, objek, titik kursi/jalur, cek & simpan langsung ke JSON |  |

## 2. Siklus permainan inti

| Fitur | Keterangan | Evaluasi |
| --- | --- | --- |
| Fase hari | Persiapan → Berjualan (17.00–02.00) → Evaluasi/laporan → hari berikutnya |  |
| Kalender | Hari 1 = Senin 6 Juli 2026; hari kerja vs akhir pekan memengaruhi pengunjung |  |
| Kecepatan waktu | Jeda / 1× / 2× / 3×; berhenti saat panel terbuka; turun ke 1× saat pesanan online masuk |  |
| Belanja | Harga bahan berubah harian, tren naik/turun, kemasan, keranjang, filter kategori & chip status (harga turun, dipakai menu, stok menipis, cepat basi) |  |
| Gudang | Kapasitas, umur simpan per batch (FEFO), nilai modal, buang/kurangi stok |  |
| Persiapan/Masak | Daftar persiapan, kebutuhan bahan, masak atomik, batas porsi per masak, filter & kotak cari menu |  |
| Harga jual | Atur ±Rp500 (50–200% harga wajar); kemahalan menurunkan minat & kepuasan |  |
| Papan Siap Dijual | Panel stok terpisah; menu habis tetap tampil "× 0 · Habis" |  |
| Laporan harian | Pendapatan, modal, sewa, promosi, bank, pindah lokasi, tantangan, terlaris/kurang diminati/habis/terbuang, popularitas |  |
| Statistik & Riwayat | Grafik 14 hari, riwayat 60 hari (7/30/60), detail laporan lengkap per hari |  |
| Bangkrut | Kas minus 3 hari berturut-turut → layar bangkrut |  |

## 3. Pelanggan & penjualan

| Fitur | Keterangan | Evaluasi |
| --- | --- | --- |
| 7 tipe pelanggan | Mahasiswa, pekerja, ojol, keluarga, pelanggan tetap, penasaran, royal — anggaran, kesabaran, preferensi |  |
| Permintaan | Bobot jam, popularitas, lokasi, hari, cuaca, event, harga |  |
| Rombongan | Pesanan ≥ jumlah orang; anggaran per orang |  |
| Kursi & antrean | 10 kursi dasar → 30 kursi dengan upgrade; antrean 3; pelanggan pergi bila tak sabar |  |
| Ganti menu | Menu habis → ganti sekategori / batal sebagian / pergi kecewa |  |
| Kepuasan | Skor 0–100 per rombongan, emosi di gelembung |  |
| Popularitas & loyalitas | Rumus berbobot, batas ±6/hari, membuka menu & menarik pelanggan tetap |  |

## 4. Ekonomi & progres

| Fitur | Keterangan | Evaluasi |
| --- | --- | --- |
| Upgrade | 36 upgrade: gerobak (standar/modern/premium), peralatan (kompor, wajan, lemari pendingin, kulkas, dll.), kapasitas (gudang s.d. 4.100, kursi s.d. 30), lingkungan & kenyamanan (kipas, terpal hujan, Wi-Fi, radio, toilet, bangku antre, pelihara kucing), 4 upgrade online |  |
| Level usaha | Dari tingkat gerobak; membuka menu spesial |  |
| Menu | 30 menu + 1 menu cerita; terbuka lewat popularitas, kas, dan level |  |
| Cuaca | Cerah/berawan/hujan/panas; memengaruhi pengunjung & minat hangat/dingin |  |
| Promosi | 5 iklan satu hari (selebaran s.d. influencer) |  |
| Bank | Deposito 1/2/4 minggu (0,5%/hari, tarik kapan saja, bonus jatuh tempo); pinjaman dengan plafon, bunga 1%/hari |  |
| Pencapaian | 16 pencapaian berhadiah dengan progres |  |
| Pesanan online | Kurir sendiri / ojol (komisi), batas harian, rating kemitraan, harga online terpisah, catatan pembeli, sakelar buka/tutup |  |
| Cabang | Maks. 3 cabang, karyawan & gaji, kirim stok, penjualan latar belakang, 5 upgrade cabang, pesanan online dari cabang |  |

## 5. Lokasi & event

| Lokasi | Keunikan | Tantangan | Evaluasi |
| --- | --- | --- | --- |
| Jalan Kampung | Akhir pekan ramai, sewa murah | Sedang di semua hal |  |
| Dekat Kampus | Mahasiswa ×3, ramai larut malam | Akhir pekan sepi, anggaran −10% |  |
| Pinggir Pasar | Bahan −10%, ramai sore | Sepi setelah 21.30, banyak pesaing |  |
| Depan Stasiun | Dua gelombang, anggaran +15% | Pelanggan kurang sabar, sewa mahal |  |
| Pasar Malam | Ramai sampai 02.00, akhir pekan +45–60% | Sore & hari kerja sepi, sedikit pelanggan tetap, bahan +8% |  |
| Seberang RSJ | Pelanggan +2 menit sabar, sewa murah | Kenalan Mbak Ratna; tata letak masih pinjam Dekat Kampus |  |
| Depan Mabes | Anggaran +10%, ramai larut | Sewa Rp18.000; tata letak masih pinjam Dekat Kampus |  |

- **Pindah lokasi** saat persiapan: sekali sehari, biaya pindah, loyalitas ×0,6, pratinjau ramai & event per lokasi.
- **19 event harian** (nobar, hajatan, acara kampus, harga bahan naik/turun, pemadaman, food vlogger, gajian, konser dangdut, kembang api, bus wisata, retribusi, dll.) termasuk **pesanan borongan** makanan/minuman + **3 event online**.

## 6. Cerita & tantangan

| Fitur | Keterangan | Evaluasi |
| --- | --- | --- |
| Kabar Kampung & Buku Dapur Kardi | Pelanggan bernama, dialog, 7 bab, keputusan hari 43, 5 akhir cerita |  |
| Hati pelanggan bernama | 5 hati di panel obrolan; kenalan Mbak Ratna & Pak Bram membantu saat hati penuh |  |
| Kucing bandit | Mencuri 1–2 porsi; ditangkal upgrade Pelihara kucing (Si Belang) |  |
| ODGJ | Menurunkan kedatangan; pilihan usir halus (minigame Ikuti iramanya) atau minta bantuan warga (Telepon berantai) |  |
| Ormas | Pungutan 10–20%; bayar atau usir (minigame Kumpulkan warga); didiamkan → menagih sendiri |  |
| Minigame kenalan | Pesanan kesukaan (tebak menu) |  |

## 7. UI & kenyamanan pemain

- HUD: kas (ketuk → Bank), hari, jam & fase, chip lokasi 📍, chip event, popularitas, cuaca, menu.
- Bar bawah per fase (Persiapan: Belanja · Masak · Usaha · Buka; Berjualan: Masak · Pesanan · kecepatan), pintasan keyboard.
- Lembar Usaha, panel Upgrade (kategori, dua kolom di desktop), Bank, Gudang, Pindah Lokasi, Pencapaian, Statistik.
- Tutorial 5 langkah, Panduan & Info 11 tab (tombol H), panel "Apa yang baru" per versi.
- Kartu awal hari (tanggal, cuaca, ramai/sepi, event), toast notifikasi, angka perubahan kas.
- Pengaturan: bahasa, suara (musik/efek/suasana/bisu), kualitas grafis, gulir otomatis.
- Kotak cari menu di Persiapan, Siap Dijual, harga online, kirim stok.
- Aksesibilitas: label aria, `prefers-reduced-motion`, target sentuh besar di ponsel.

## 8. Aset & visual yang dibuat

Semua grafis **dibuat prosedural lewat kode** (tanpa file gambar): rasterizer piksel sendiri (`PixelCanvas`), pelukis bidang isometrik (`IsoPainter`), font piksel 3×5, palet terkurasi, dan katalog tekstur yang dibuat saat loading.

| Kelompok | Aset | Evaluasi |
| --- | --- | --- |
| Tanah | Paving, aspal & marka, zebra cross, trotoar bertingkat, rumput, tanah, beton, tepi diorama |  |
| Angkringan | Gerobak 4 varian (dasar/standar/modern/premium), tenda terpal + versi lampu warna-warni, anglo & ceret (api, asap), penjual |  |
| Tempat duduk | Bangku panjang X/Y (kayu & premium berbantal), tikar lesehan, meja lesehan, kursi plastik, meja payung |  |
| Dekorasi | Papan nama "NASI KUCING" menghadap pemain, pot tanaman, lampu taman, tempat sampah |  |
| Bangunan | Rumah (beberapa warna), ruko (warung, fotokopi, pulsa), pos ronda, gedung kampus, varian RSJ & MABES, stasiun kolonial + menara jam, rel kereta |  |
| Pasar & pasar malam | Lapak pasar 4 warna terpal, bianglala bercahaya, komidi putar, untaian lampu hias |  |
| Jalan | Tiang listrik + kabel, lampu jalan, pohon (bulat/tinggi), motor parkir 2 warna |  |
| Karakter | 7 tipe pelanggan × varian warna × animasi jalan/duduk, pelanggan bernama, ojol & kurir bermotor, kucing (Si Belang & liar), tamu tantangan, ambulans/mobil patroli |  |
| Ikon & UI | Ikon item piksel (21 bentuk), ikon HUD piksel, gelembung pesanan & emosi, koin |  |
| Efek | Pencahayaan sore→malam (peta cahaya), lampu & pendar, asap, hujan, kabut panas, percikan upgrade, koin memantul, angka uang melayang |  |
| Audio | Prosedural Web Audio: musik gamelan (slendro, bonang/gong/bas), 12 efek suara, suasana jangkrik & hujan |  |

## 9. Pengujian

- 358 test Vitest: sistem ekonomi, resep, penjualan, save/migrasi, bank, event, lokasi, cabang, online, tantangan, i18n.
- Bot simulasi 30–60 hari untuk keseimbangan ekonomi & stabilitas state.
- E2E Playwright: `smoke.py` (alur penuh, desktop & ponsel) dan `english.py` (66 layar tanpa teks Indonesia tersisa).

## 10. Catatan untuk evaluasi

- **Belum diputuskan:** titik merah untuk upgrade terjangkau; minigame kucing liar belum diganti; pengaturan geser waktu ketukan & animasi hati; pasaran Jawa, dialog 2 pilihan, Mode Nightmare ditunda.
- **Perlu penyetelan:** angka keseimbangan online, cabang, cerita & tantangan; ekonomi akhir permainan sempat terlalu longgar (Rp1–1,9 jt/hari di simulasi v0.8–0.10).
- **Peta:** Seberang RSJ & Depan Mabes masih memakai tata letak Dekat Kampus; lokasi Dekat stadion bola masih tersembunyi.
- **Aset:** semua masih prosedural; kandidat pengganti dengan sprite buatan tangan.
- **Catatan isi data:** jumlah bahan baku dihitung dari versi 0.10 (±31); perubahan bahan setelahnya tidak tercatat terpisah di catatan progres.
