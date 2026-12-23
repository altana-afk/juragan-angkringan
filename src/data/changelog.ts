/**
 * Riwayat pembaruan game, terbaru di atas. Entri pertama HARUS sama dengan GAME_CONFIG.version
 * (dicek oleh test) — panel changelog muncul otomatis sekali tiap kali versi ini berubah.
 */
import { isEnglish } from '../i18n/i18n';
import { CHANGELOG_EN } from '../i18n/en/changelog';

export interface ChangelogEntry {
  version: string;
  title: string;
  items: readonly string[];
}

export const CHANGELOG: readonly ChangelogEntry[] = [
  {
    version: '0.30.0',
    title: 'Food Lab: racik resepmu sendiri',
    items: [
      'Food Lab baru (Usaha > Food Lab, atau tautan di Persiapan Dapur): pilih bahan apa saja, atur takarannya, dan lihat profil rasa, mutu, modal, serta harga wajarnya langsung.',
      'Uji racikan 1 porsi dengan bahan dari gudangmu, lalu jadikan menu. Racikan dimasak, diatur harganya, dan dijual seperti menu lain, termasuk di cabang dan pesanan online. Maksimal 40 racikan.',
      'Tiap pelanggan punya selera dan batas sendiri. Food Lab menunjukkan siapa yang kira-kira cocok dengan racikanmu.',
      'Mass Food Stock dan bonus stok harian dari Angkringan Pass serta Booster Pass juga mengisi racikan yang ada di menu.',
      'Lucky Box bisa dibuka 10 sekaligus, dan semua hadiahnya tampil di satu layar. Hadiah dari Kotak Surat dan Monthly Pass juga memakai layar buka hadiah yang baru.',
    ],
  },
  {
    version: '0.29.0',
    title: 'Kotak Surat, kode hadiah & satu perangkat',
    items: [
      'Kotak Surat baru (ikon ✉️ di HUD dan di Menu Jeda): pengumuman, hadiah dari tim game, hadiah kode, dan pengingat season. Angka merah menunjukkan surat yang belum dibaca. Butuh akun.',
      'Hadiah Monthly Pass yang belum diklaim saat season berakhir kini pindah ke Kotak Surat dan bisa diklaim selama 30 hari (sebelumnya 7 hari).',
      'Kode hadiah: ketik kode di Kotak Surat atau panel Akun, tekan Tukar, lalu klaim hadiahnya dari surat yang masuk. Satu kode hanya bisa dipakai sekali per akun.',
      'Satu akun kini dimainkan di satu perangkat pada satu waktu. Kalau akunmu sedang dipakai di perangkat lain, pilih Main di perangkat ini untuk memuat progres terbaru dan melanjutkan di sini. Dialog progres berbeda di dua perangkat dihapus.',
      'Keluar akun kini mengunggah progres dulu, lalu menghapus data akun dari perangkat ini supaya orang lain yang memakai perangkat yang sama mulai sebagai tamu.',
    ],
  },
  {
    version: '0.28.0',
    title: 'Penawaran di Toko Premium',
    items: [
      'Tab baru Penawaran di Toko Premium: paket terbatas berisi diamond, uang kas, Booster Pass, item, atau tema, dengan harga Rupiah (QRIS) atau diamond. Penawaran bisa berganti kapan saja tanpa menunggu update game.',
      'Kartu penawaran menampilkan isi paket, harga, batas pembelian, dan sisa waktu. Membeli penawaran butuh akun.',
      'Isi penawaran yang dibayar QRIS diterima otomatis setelah lunas. Diamond, item, booster, dan tema masuk ke akunmu; uang kas masuk ke permainan yang sedang dimainkan di perangkat itu, tepat sekali.',
      'Selama pembayaran QRIS belum dibuka, penawaran Rupiah tampil dengan tanda Segera hadir. Penawaran diamond tetap bisa dibeli.',
    ],
  },
  {
    version: '0.27.0',
    title: 'Cloud save, Booster Pass & Monthly Pass',
    items: [
      'Cloud save lebih aman: progres tersinkron dengan nomor revisi, ada cadangan sebelum ditimpa, dan status sinkron (Tersinkronisasi / Sedang menyinkronkan / Menunggu koneksi / Gagal) tampil di menu Akun. Tamu tetap bisa main tanpa akun.',
      'Saat menautkan akun yang sudah punya data permainan, game bertanya dulu sebelum mengganti progres di perangkat ini.',
      'Akun bisa dihapus dari menu Akun. Catatan pembayaran tetap disimpan sesuai aturan.',
      'Booster Pass baru di Diamond Shop: Income, Customers, dan Storage untuk 1 / 3 / 7 hari dunia nyata. Membeli lagi menambah waktu, efek tidak dobel. Booster hari game lama otomatis menjadi Booster Pass 1 hari.',
      'Booster Pass permanen di Toko Premium > Angkringan Pass. Semua bonus (Pass, permanen, sementara) dijumlahkan dari nilai dasar.',
      'Monthly Pass: season 30 hari, 60 level, Free Track dan Paid Track. Poin didapat setiap hari game selesai dari pendapatan, laba, dan kepuasan. Butuh akun.',
      'Hadiah baru: Lucky Box Premium, Paket Bahan Eksklusif, Voucher Upgrade, Voucher Ekspansi Cabang, dua tema eksklusif, dan Lencana Juragan Bulanan.',
    ],
  },
  {
    version: '0.26.1',
    title: 'Diamond tersimpan di akun',
    items: [
      'Perbaikan: diamond yang dibeli kini tersimpan di akunmu, jadi saldonya sama di semua perangkat yang login dengan akun yang sama. Sebelumnya diamond hanya masuk ke perangkat tempat membeli.',
      'Item premium, hadiah harian, dan hadiah tutorial juga ikut akun. Hadiah harian memakai jam server dan hanya bisa diklaim sekali sehari per akun.',
      'Saat pertama login di sebuah perangkat, diamond dan item yang kamu kumpulkan sebagai tamu dipindah sekali ke akun.',
      'Memakai diamond akun butuh internet. Kalau koneksi putus di tengah transaksi, game mengecek lagi otomatis dan diamond tidak pernah terpotong dua kali.',
      'Angkringan Pass yang sudah dibeli aktif di setiap perangkat yang login dengan akunmu.',
    ],
  },
  {
    version: '0.26.0',
    title: 'Tutorial interaktif, Diamond & Hadiah Harian',
    items: [
      'Tutorial baru bersama Mbok Darmi: kamu benar-benar memilih menu, belanja, memasak, berjualan, membaca laporan, lalu mengenal Upgrade, Promosi, Bank, Pesanan online, dan Cabang. Tombol yang harus dipakai disorot, dan progres tersimpan. Bisa dilewati dan diulang dari Menu.',
      'Diamond: mata uang baru di kanan atas. Pakai di Diamond Shop untuk menukar ke uang kas, menghapus utang bank (Debt Eraser), menambah stok semua menu (Mass Food Stock), booster pelanggan & pendapatan, dan Lucky Box.',
      'Hadiah Harian: klaim satu hadiah setiap hari (reset 00.00 WIB) dalam siklus 7 hari, dengan Lucky Box spesial di hari ke-7. Melewatkan satu hari memulai streak dari awal.',
      'Toko Premium: tema tampilan (warna panel & cahaya lampu), paket diamond, dan Angkringan Pass. Pembayaran memakai QRIS dan hanya aktif setelah server pembayaran dipasang.',
      'Laporan harian kini memisahkan bonus Pass/booster dan uang dari hadiah, jadi omzet dan laba tetap angka sebenarnya.',
    ],
  },
  {
    version: '0.25.0',
    title: 'Cerita sampingan: Angkringan Terakhir',
    items: [
      'Cerita baru tentang pria yang sering bersenandung di dekat gerobak dan selalu pergi sebelum jam sepuluh malam. Terbuka sendiri setelah cerita Dapur Kardi selesai.',
      'Ceritanya terungkap pelan-pelan dalam lima babak: setelah kamu menenangkannya, dan lewat kabar dari Bu Surti, Mas Bayu, dan Pak Gito. Catatannya ada di Kabar Kampung.',
      'Kedatangan, minigame, dan jam perginya tidak berubah. Cerita ini tidak memengaruhi uang, stok, atau popularitas.',
    ],
  },
  {
    version: '0.24.0',
    title: 'Pemeriksaan akhir redesign',
    items: [
      'Perbaikan: malam hari di mode Canvas (perangkat tanpa WebGL) tidak lagi pucat berkabut. Gelapnya kini sama dengan mode biasa, dan cahaya lampu tidak menyilaukan.',
      'Semua 8 lokasi diperiksa di layar komputer dan ponsel, siang dan malam, di mode WebGL dan Canvas, juga dengan mode Hemat dan Kurangi gerak.',
    ],
  },
  {
    version: '0.23.0',
    title: 'Duduk menghadap angkringan & pengaturan Animasi',
    items: [
      'Perbaikan: pelanggan yang duduk kini menghadap angkringan, tidak lagi membelakanginya. Di tikar, meja payung, dan kursi plastik mereka menghadap mejanya.',
      'Perbaikan: sandaran bangku premium selalu di belakang punggung pelanggan dan menutupi punggungnya dengan benar. Kursi plastik kini saling berhadapan dengan meja di tengah.',
      'Ikon menu di gelembung pesanan, ikon emosi, gelembung bicara, asap anglo, dan kursor ubin digambar ulang dengan pixel art baru. Setiap menu punya gambar sendiri.',
      'Pengaturan → Animasi: Ikuti perangkat, Normal, Minimal, atau Kurangi gerak. Kurangi gerak mengurangi asap dan hujan, mematikan kedip lampu dan gelembung naik-turun, kamera langsung pindah, penjual dan kucing lebih tenang.',
      'Pelanggan yang makan berombongan sesekali terlihat mengobrol. Gelembung obrolan warga tidak lagi menumpuk dengan gelembung pesanan.',
      'Panel obrolan tidak menutupi terlalu banyak layar, dan isi jendela yang panjang (mis. Pengaturan) kini bisa digulir tanpa tertutup tombol.',
    ],
  },
  {
    version: '0.22.0',
    title: 'Ngobrol dengan warga',
    items: [
      'Pelanggan biasa kini punya nama dan cerita. Ada 24 warga kampung dengan pekerjaan dan watak masing-masing: ada yang ramah, pendiam, tukang gosip, filsuf warung, sampai penganut teori aneh.',
      'Ketuk gelembung "…" di atas pelanggan yang sedang antre atau makan untuk mengobrol. Paling banyak dua gelembung tampil bersamaan supaya layar tetap rapi.',
      'Lebih dari 100 obrolan: kehidupan sehari-hari, angkringan, gosip, lelucon, cuaca, acara, lokasi, dan teori konspirasi kampung yang sepenuhnya karangan, lengkap dengan warga yang percaya dan yang membantah.',
      'Sebagian obrolan bisa kamu jawab (tombol 1–3 di keyboard). Warga yang datang lagi di hari lain ingat obrolan terakhir kalian.',
      'Obrolan tidak memengaruhi uang, stok, atau popularitas. Waktu berhenti selama mengobrol, dan penjual ikut menghadap lawan bicara.',
    ],
  },
  {
    version: '0.21.0',
    title: 'Penjual & Si Belang kini hidup',
    items: [
      'Penjual tidak lagi berdiri diam. Saat ada pesanan dia bergeser ke sisi gerobak yang paling dekat dengan pelanggan lalu menyodorkan piring, atau menuang teh dulu kalau ada minuman.',
      'Setelah kamu memasak, penjual ikut bekerja di tempatnya: menggoreng di wajan atau kompor, mengipas sate di anglo, menuang minuman.',
      'Saat sepi dia jalan-jalan di balik gerobak, mengelap gerobak, menoleh, atau meregangkan badan. Saat ada pelanggan menunggu dia kembali berjaga.',
      'Saat kamu mengobrol dengan pelanggan bernama, penjual bergeser ke arahnya dan ikut berbicara.',
      'Si Belang berkeliaran di sekitar lapak, mendekati penjual, duduk di dekat kursi kosong, menjilati bulu, dan tidur saat larut malam. Kucing liar datang? Dia berlari menghadang dan mendesis.',
      'Semua gerakan ini hanya tampilan: harga, waktu layanan, kursi, dan stok tidak berubah.',
    ],
  },
  {
    version: '0.20.0',
    title: 'Pixel art baru, tahap 2: seluruh dunia',
    items: [
      'Semua bangunan, tenda, anglo, lampu jalan, tiang listrik, pohon, motor, lapak pasar, stasiun, wahana pasar malam, kendaraan, dan pengantar kini digambar ulang dengan pixel art yang sama.',
      'Upgrade yang dulu tidak terlihat kini muncul di angkringan: kompor gas, wajan besar, lemari pendingin, kulkas, rak, meja minuman, kipas angin, tirai hujan, papan Wi-Fi, radio, obat nyamuk, kursi tunggu, toilet umum, motor kurir, kotak termos, peti & karung, kotak es, gerobak barang, dan ponsel pesanan.',
      'Setiap lokasi punya ciri sendiri: papan pengumuman & parkir sepeda di kampus, keranjang sayur di pasar, papan jadwal kereta di stasiun, penjual balon di pasar malam, taman & pagar hijau di RSJ, pos jaga & pagar di Mabes.',
      'Lokasi baru: Dekat Stadion Bola. Sepi di hari biasa, ramai sekali di jam pertandingan dan akhir pekan.',
      'Kabel listrik dibuat samar di dekat angkringan supaya tidak memotong gerobak dan pelanggan.',
    ],
  },
  {
    version: '0.19.0',
    title: 'Pixel art baru, tahap 1',
    items: [
      'Penjual, semua pelanggan, tokoh Kabar Kampung, tamu tantangan, dan kucing digambar ulang dengan pixel art yang lebih rapi dan lebih besar.',
      'Pelanggan kini berjalan menghadap arah geraknya (depan, belakang, kiri, kanan).',
      'Gerobak 4 tingkat, bangku, meja lesehan, tikar, dan seluruh ubin tanah diganti. Tekstur tanah kini lebih tenang di mata.',
      'Zoom kini bertingkat penuh (tanpa setengah langkah) supaya setiap piksel tampil sama besar dan tidak berkedip saat kamera digeser.',
      'Bangunan, tenda, lampu, kendaraan, ikon, dan efek masih memakai gambar lama dan akan diganti di tahap berikutnya.',
    ],
  },
  {
    version: '0.18.5',
    title: 'Pintasan keyboard tidak lagi bentrok',
    items: [
      'Statistik kini dibuka dengan tombol T. Tombol S hanya menggeser kamera.',
      'Selama panel obrolan atau tantangan tampil, angka 1–3, Spasi, dan pintasan panel tidak ikut mengubah kecepatan atau membuka menu.',
      'Panah ↑/↓ di dalam panel tidak lagi menggeser kamera, dan kombinasi Ctrl/Alt tidak memicu pintasan game.',
    ],
  },
  {
    version: '0.18.4',
    title: 'Perbaikan kamera saat mengetik',
    items: [
      'Kamera tidak lagi bergerak saat mengetik huruf W, A, S, atau D di kotak cari.',
      'Klik peta untuk keluar dari kotak cari, lalu WASD kembali menggerakkan kamera.',
    ],
  },
  {
    version: '0.18.3',
    title: 'Pencarian menu & tampilan desktop',
    items: [
      'Kotak cari menu kini ada di Persiapan, papan Siap Dijual, harga menu online, dan kirim stok ke cabang.',
      'Membeli upgrade tidak lagi memuat ulang layar. Panel tetap terbuka di posisi gulir yang sama.',
      'Belanja di desktop: tab kategori tidak lagi terpotong, kotak cari dan tombol saring lebih ringkas.',
      'Panel di desktop lebih lebar dengan kontrol yang pas untuk mouse; upgrade dan promosi tampil dua kolom.',
    ],
  },
  {
    version: '0.18.2',
    title: 'Hati di panel obrolan',
    items: [
      'Saat mengobrol dengan pelanggan bernama, hatinya tampil di kanan atas panel. Merah sudah terisi, hitam belum. Semua tokoh kini punya 5 hati.',
      'Ormas yang didiamkan terlalu lama tidak lagi menagih diam-diam. Ketuanya bicara langsung di panel obrolan, lalu mengambil 15–20% dari hasil dagang kemarin.',
    ],
  },
  {
    version: '0.18.1',
    title: 'Minigame baru untuk tantangan kampung',
    items: [
      'Ormas: adu gertak diganti Kumpulkan warga. Ketuk tangan kuning warga dalam 10 detik sampai cukup orang berdiri di belakangmu. Hati-hati dengan tangan merah, itu anggota ormas yang menyamar.',
      'Pelanggan bernama yang sudah akrab (tahap 2 ke atas) dan sedang duduk di angkringan langsung berdiri membelamu.',
      'ODGJ, cara halus: Ikuti iramanya. Dia bersenandung lagu dolanan, dan kamu mengetuk mengikuti iramanya sampai dia tenang. Tetap bisa dimainkan tanpa suara.',
      'ODGJ, bantuan warga: Telepon berantai. Telepon Pak Gito, Bu Surti, Pak RT, dan lainnya saat mereka online. Makin akrab, makin sering mereka mengangkat telepon.',
      'Mbak Ratna dan Pak Bram sekarang menyebut pesanan kesukaannya dengan cara sendiri. Tebak dengan benar untuk hati +2.',
    ],
  },
  {
    version: '0.18.0',
    title: 'Kampung tidak selalu tenang',
    items: [
      'Mulai hari ke-4, ada tiga tamu tak diundang. Makin terkenal angkringanmu, makin sering mereka datang.',
      'Kucing liar suka mencuri 1–2 porsi dari papan Siap Dijual. Beli upgrade "Pelihara kucing", dan Si Belang yang berjaga di samping gerobak.',
      'ODGJ kadang berdiri di dekat gerobak sampai jam 22.00, dan sebagian pelanggan menjauh. Ketuk balon "!!!": tawarkan yang hangat sesuai petunjuknya, atau ketuk kentongan memanggil warga.',
      'Ormas datang meminta uang keamanan 10–15% dari hasil kemarin. Bayar, atau adu gertak 3 ronde dengan membaca gerak tubuh ketuanya. Kalah berarti bayar 20%.',
      'Setiap minigame cuma 10–20 detik, dan jam berhenti selama minigame terbuka. Tidak mau main? Ada tombol Lewati.',
      'Dua lokasi baru: Seberang RSJ dan Depan Mabes. Di sana kamu bisa berkenalan dengan Mbak Ratna (perawat) dan Pak Bram (polisi).',
      'Ngobrol dengan mereka sekali sehari sampai 5 hati. Setelah itu mereka mampir di lokasi mana pun, dan kalau tantangan datang saat mereka sedang makan, ambulans atau mobil patroli yang menyelesaikannya.',
      'Semua kejadian tercatat di laporan harian, termasuk uang keamanan yang keluar. Penjelasan lengkapnya ada di Panduan → Tantangan.',
    ],
  },
  {
    version: '0.17.0',
    title: 'Sekarang ada bahasa Inggris',
    items: [
      'Game kini tersedia dalam bahasa Inggris. Ganti bahasa di Pengaturan → Bahasa, dari menu utama atau menu jeda.',
      'Semua ikut diterjemahkan: menu, panduan, cerita Gang Melati, nama menu, upgrade, event, laporan, dan catatan pembaruan ini.',
      'Dalam bahasa Inggris, uang dan jam memakai format Inggris (Rp1,500 · Rp75K · 17:00). Progres tidak berubah saat bahasa diganti.',
      'Pemain baru mulai dengan bahasa browser-nya. Pemain lama tetap berbahasa Indonesia sampai menggantinya sendiri.',
    ],
  },
  {
    version: '0.16.0',
    title: 'Siapa juragan paling jago di kampung?',
    items: [
      'Sekarang ada Leaderboard di menu utama. Adu rekor dengan pemain lain di 5 kategori: hari terlama, pendapatan, laba, dan rugi terbesar dalam satu hari, plus kas terbanyak.',
      'Ya, rugi terbesar juga ada papannya. Kalau dagangan lagi apes, setidaknya bisa jadi juara di situ.',
      'Masuk lewat ikon 👤 pakai akun Google atau email, lalu pilih username. Rekormu terkirim sendiri setiap progres tersimpan, dan peringkatmu tetap kelihatan walau belum masuk 50 besar.',
      'Progres ikut tersimpan di akun. Ganti HP atau main di laptop? Masuk dengan akun yang sama, lanjutkan dari hari terakhir.',
      'Kalau progres di akun dan di perangkat berbeda, kamu yang memilih mana yang dipakai. Yang tidak dipilih tetap dicadangkan.',
      'Tidak mau login? Tidak apa-apa. Progres tetap tersimpan di perangkat seperti biasa, hanya rekormu tidak masuk leaderboard.',
      'Username bisa diganti 30 hari sekali dan tidak bisa kembar dengan pemain lain.',
      'Supaya adil, save yang diubah di luar game ditandai dan rekornya tidak dihitung di leaderboard.',
      'Belanja Bahan punya kolom pencarian. Ketik "teh", langsung ketemu. Di desktop, tekan / untuk mulai mencari.',
    ],
  },
  {
    version: '0.15.0',
    title: 'Pesanan dari cabang & filter Belanja',
    items: [
      'Pesanan online bisa dikirim dari cabang: pilih "Kirim dari" toko utama atau cabang, atau tekan Pilih terbaik untuk sumber tercepat yang stoknya cukup.',
      'Cabang selalu menyisakan 2 porsi atau 30% stok tiap menu untuk pembeli di tempat, dan butuh karyawan jaga untuk mengantar.',
      'Kirim dari cabang: tanpa komisi, ongkir pembeli masuk kas, biaya antar Rp2.000 per pesanan (Rp1.000 dengan motor pengantar cabang).',
      'Di desktop, pilihan sumber tampil berdampingan dengan tabel stok per menu.',
      'Belanja punya tab kategori (Lauk, Sayur, Karbo, Bumbu, Minuman, Lainnya) dan filter Harga turun, Daftar persiapan (bahan untuk menu di Daftar persiapan), Stok menipis, Cepat basi. Keranjang tetap tersimpan saat filter diganti.',
    ],
  },
  {
    version: '0.14.3',
    title: 'Daftar persiapan tetap tersimpan',
    items: [
      'Menu di Daftar persiapan tidak hilang lagi setelah tombol Masak ditekan. Hapus menu dengan tombol × atau Kosongkan.',
    ],
  },
  {
    version: '0.14.2',
    title: 'Riwayat hari lebih lengkap',
    items: [
      'Detail riwayat hari kini mencatat semua isi laporan: produk terlaris, kurang diminati, kehabisan stok, tersisa, dan terbuang; pelanggan; pesanan online; dan hasil tiap cabang.',
      'Setiap bagian menampilkan ringkasan singkat di judulnya, jadi tidak perlu dibuka satu per satu untuk tahu isinya.',
      'Rincian cabang di riwayat hari lengkap: pendapatan, selisih kas, operasional, gaji, dan tiap produk yang diterima, terjual, tersisa, dan terbuang.',
      'Perbaikan: tab Ringkasan/Riwayat di desktop tidak lagi tembus pandang saat digulir.',
    ],
  },
  {
    version: '0.14.1',
    title: 'Riwayat penjualan & gulir lebih nyaman',
    items: [
      'Tab Riwayat baru di Statistik: lihat penjualan 7, 30, atau 60 hari terakhir — ringkasan, grafik batang (hari rugi berwarna merah), dan daftar per hari.',
      'Ketuk batang atau baris hari untuk melihat detailnya: keuangan, menu terlaris, pelanggan, dan kejadian hari itu.',
      'Di desktop, riwayat tampil berdampingan: daftar hari di kiri, detail hari terpilih di kanan (pindah hari dengan tombol ↑/↓).',
      'Persiapan Dapur tidak lagi melompat ke atas setelah menekan "+ Tambah" — posisi gulir tetap di menu yang diketuk.',
      'Pengaturan → Tampilan: sakelar "Gulir otomatis" untuk kembali pindah ke Daftar persiapan setelah menambah menu (bawaan mati).',
    ],
  },
  {
    version: '0.14.0',
    title: 'Cabang Angkringan',
    items: [
      'Buka sampai 3 cabang lewat Usaha → Cabang.',
      'Cabang berjualan sendiri di latar belakang selama jam jualan toko utama — asal punya karyawan dan produk yang kamu kirim dari toko utama.',
      'Rekrut karyawan dengan gaji harian, mingguan, atau bulanan. Lebih murah berarti terikat lebih lama; gaji telat menurunkan kinerja, telat 3× karyawan keluar.',
      'Cabang buka membayar sewa + operasional setiap hari. Tutup sementara cabang yang tidak dipakai, atau pindahkan ke lokasi lain.',
      'Satu lokasi hanya untuk satu angkringan yang buka, dan cabang mengikuti event harian di lokasinya.',
      '5 upgrade yang tersedia untuk cabang',
      'Laporan harian menampilkan hasil tiap cabang, dengan rincian terjual, tersisa, dan terbuang.',
    ],
  },
  {
    version: '0.13.3',
    title: 'Pengaturan pesanan online',
    items: [
      'Panel Pengantaran menampilkan rating kemitraan dengan bintang di bagian atas.',
      'Sakelar baru untuk membuka atau menutup pesanan online kapan saja. Pesanan yang sudah diterima tetap diantar.',
      'Harga menu online bisa diatur terpisah dari harga di tempat. Harga yang lebih mahal membuat pesanan online lebih jarang masuk.',
      'Kurir sendiri tidak lagi dibatasi 2× antar per hari — Mas Joko bolak-balik sepanjang jam jualan (tetap maks. 3 pesanan sekali antar).',
    ],
  },
  {
    version: '0.13.2',
    title: 'Pengantar bermotor',
    items: [
      'Driver ojol kini terlihat datang naik motor ke jalan di samping gerobak, berhenti mengambil pesanan, lalu berangkat mengantar.',
      'Kurir sendiri siaga dengan motornya di samping gerobak, berangkat saat mengantar, dan kembali siaga setelah pesanan selesai.',
    ],
  },
  {
    version: '0.13.1',
    title: 'Saringan menu dapur & pesanan lebih santai',
    items: [
      'Panel Persiapan Dapur punya tombol Semua / Makanan / Minuman di judul Menu, jadi pemain ponsel tidak perlu menggulir jauh untuk membuat minuman.',
      'Saat pesanan online masuk dan kecepatan 2× atau 3×, permainan otomatis kembali ke 1× agar sempat membaca pesanan.',
    ],
  },
  {
    version: '0.13.0',
    title: 'Pesanan Online & tombol baru',
    items: [
      'Pesanan online! Saat berjualan, pesanan dari luar warung masuk lewat tombol Pesanan (atau O). Terima atau tolak sebelum waktunya habis.',
      'Pilih cara mengantar di Usaha → Pengantaran: kurir sendiri (gaji harian, ongkir masuk kas) atau kemitraan ojol (tanpa gaji, komisi 20%).',
      'Pesanan memakai stok yang sama dengan pembeli di tempat. Kalau stok keburu habis, pesanan batal dan rating turun.',
      'Rating kemitraan, catatan pembeli, hujan yang memperlambat kurir, dan 4 upgrade baru: sistem pemesanan (2 tingkat), motor kurir, kotak termos.',
      'Event pesanan online seperti Diskon Toko Online. Kalau ada dua event sekaligus, chip di atas menampilkan "2 event".',
      'Bar bawah lebih ringkas: Upgrade, Promosi, Statistik, dan Bank kini ada di tombol Usaha. Bank juga bisa dibuka dengan mengetuk kas.',
      'Info kursi pindah ke chip kecil di atas layar. Pintasan keyboard lama tetap berlaku.',
    ],
  },
  {
    version: '0.12.1',
    title: 'Suara jangkrik lebih nyaman',
    items: [
      'Jangkrik kini memakai suara rekaman asli, lebih lembut dan tidak menusuk telinga.',
      'Jangkrik berkicau bersahutan dengan jeda yang lebih panjang, dan sesekali hening.',
      'Suara jangkrik hanya terdengar saat sesi penjualan. Menu utama dan persiapan lebih tenang.',
    ],
  },
  {
    version: '0.12.0',
    title: 'Kabar Kampung & Buku Dapur Kardi',
    items: [
      'Cerita baru di Gang Melati: gerobak Mbah Kardi, Buku Dapur tulisan Sri, dan rencana ruko Pak Hendra yang mengancam ujung gang.',
      'Pelanggan bernama: Pak Gito, Bu Surti, Mas Bayu, dan Pak Hendra. Ketuk gelembung "..." di atas mereka untuk mengobrol. Waktu berhenti selama dialog.',
      'Tombol Kabar Kampung di pojok kanan atas (atau tombol N): log kabar, Buku Dapur Kardi (7 bab), kedekatan dengan warga, dan keputusan.',
      'Kedekatan naik kalau kamu melayani dengan baik, menyediakan menu favorit, dan mau mengobrol. Kedekatan membuka cerita pribadi.',
      'Empat pilihan di akhir cerita dengan akhir yang berbeda, plus menu rahasia Sego Sambal Sri.',
      'Kabar yang terlewat tidak hilang: setelah 5 hari kamu mendengarnya dari warga. Cerita tidak pernah menghalangi berjualan.',
      'Save lama tetap aman: cerita dimulai dari hari saat kamu memperbarui.',
    ],
  },
  {
    version: '0.11.1',
    title: 'Catatan Pembaruan',
    items: [
      'Panel "Apa yang baru" muncul sekali di halaman awal setiap ada pembaruan.',
      'Buka lagi kapan saja lewat ikon 📜 di pojok kanan atas halaman awal.',
      'Berisi riwayat lengkap dari versi pertama sampai sekarang.',
    ],
  },
  {
    version: '0.11.0',
    title: 'Panduan & Info, urutan menu',
    items: [
      'Tombol "Panduan & Info" di menu utama, menu jeda, dan tombol H saat bermain.',
      'Berisi 10 tab: cara main, event, cuaca, lokasi, pelanggan, menu, upgrade, bank & promosi, pencapaian, dan kontrol.',
      'Saat bermain, panduan menandai event & cuaca hari ini, lokasimu, menu yang terbuka, dan upgrade yang terpasang.',
      'Daftar menu di Persiapan kini rapi: yang terbuka di atas, yang terkunci di bawah, makanan dulu baru minuman.',
    ],
  },
  {
    version: '0.10.0',
    title: 'Pasar Malam, menu & upgrade baru, rilis web',
    items: [
      '10 menu baru (total 30), antara lain pisang goreng, jagung bakar, kopi susu, teh tarik, dan pisang bakar keju-cokelat.',
      'Lokasi baru Pasar Malam: ramai larut malam & akhir pekan, tapi sore sepi dan sewa mahal.',
      'Upgrade gudang (kapasitas sampai 4.100), kursi tambahan (total 30), dan kenyamanan: kipas, terpal anti hujan, Wi-Fi, radio, toilet.',
      '7 event baru: konser dangdut, kembang api, rombongan bus wisata (borongan minuman), dan lainnya.',
      'Game bisa dipasang ke layar utama HP/desktop lewat tombol "Pasang game" dan dimainkan offline.',
      'Pembaruan terpasang otomatis tanpa mengganggu permainan yang sedang berjalan.',
    ],
  },
  {
    version: '0.9.0',
    title: 'Pindah lokasi & peta baru',
    items: [
      'Pindah lokasi saat persiapan lewat chip 📍 (sekali sehari, bayar biaya pindah, sebagian pelanggan tetap tertinggal).',
      'Peta baru Pinggir Pasar (bahan lebih murah, ramai sore) dan Depan Stasiun (dua gelombang ramai, pelanggan kurang sabar).',
      'Upgrade Kulkas: minuman dan bahan dingin lebih awet.',
    ],
  },
  {
    version: '0.8.0',
    title: 'Event harian, pencapaian & Bank',
    items: [
      'Lokasi baru Dekat Kampus, dan hari kerja vs akhir pekan kini terasa bedanya.',
      'Event acak harian: nobar bola, hajatan (pesanan borongan), harga cabai naik, food vlogger, gajian, dan lainnya.',
      '16 pencapaian dengan hadiah uang.',
      'Bank: deposito berbunga dan pinjaman yang bisa dicicil.',
    ],
  },
  {
    version: '0.7.1',
    title: 'Etalase, gudang & pesanan rombongan',
    items: [
      'Papan "Siap Dijual" di kiri layar; menu yang habis tetap tampil sebagai "× 0".',
      'Panel Gudang: lihat isi, umur simpan, dan buang bahan yang tidak dipakai.',
      'Setiap anggota rombongan memesan minimal satu menu.',
    ],
  },
  {
    version: '0.7.0',
    title: 'Perbaikan & optimasi',
    items: [
      'Perbaikan: pelanggan tidak lagi tertutup bangku; panel tidak terbuka sendiri setelah kembali ke menu.',
      'Pengaturan kualitas grafis: Otomatis, Tinggi, atau Hemat baterai.',
      'Ukuran unduhan pembaruan lebih kecil.',
    ],
  },
  {
    version: '0.6.0',
    title: 'Suara, animasi & tutorial',
    items: [
      'Musik latar bernuansa gamelan, efek suara, serta suasana jangkrik & hujan.',
      'Koin memantul, angka kas melayang, dan kartu judul di awal setiap hari.',
      'Tutorial singkat 5 langkah untuk pemain baru.',
    ],
  },
  {
    version: '0.5.0',
    title: 'Harga jual, upgrade & cuaca',
    items: [
      'Atur harga jual sendiri: lebih murah lebih laris, lebih mahal untung lebih besar.',
      '17 upgrade gerobak, peralatan, kapasitas, dan lingkungan yang langsung terlihat di peta.',
      'Level usaha membuka menu baru: nasi kucing, wedang jahe, kopi joss, sego bakar.',
      'Cuaca harian (cerah, berawan, hujan, panas) dan aturan bangkrut.',
    ],
  },
  {
    version: '0.4.0',
    title: 'Laporan harian & popularitas',
    items: [
      'Laporan keuangan setiap tutup: omzet, modal, laba, menu terlaris, dan stok terbuang.',
      'Popularitas dan loyalitas pelanggan.',
      '5 jenis promosi satu hari dan panel Statistik.',
    ],
  },
  {
    version: '0.3.0',
    title: 'Pelanggan berdatangan',
    items: [
      '7 tipe pelanggan dengan uang, kesabaran, dan selera masing-masing.',
      'Kursi, antrean, kepuasan, serta kecepatan waktu 1×–3×.',
    ],
  },
  {
    version: '0.2.0',
    title: 'Belanja & memasak',
    items: [
      'Belanja bahan dengan harga yang berubah setiap hari.',
      '15 resep pertama, stok dengan tanggal basi, dan simpan otomatis.',
    ],
  },
  {
    version: '0.1.0',
    title: 'Versi pertama',
    items: ['Angkringan isometrik malam hari, kamera yang bisa digeser & di-zoom, menu utama, dan HUD.'],
  },
];

/** Catatan pembaruan dalam bahasa aktif (versi Inggris dari src/i18n/en/changelog.ts). */
export function localizedChangelog(): readonly ChangelogEntry[] {
  if (!isEnglish()) return CHANGELOG;
  return CHANGELOG.map((e) => {
    const en = CHANGELOG_EN[e.version];
    return en ? { version: e.version, title: en.title, items: en.items } : e;
  });
}
