# 16 — Kamus Istilah

> Audit 2026-11-30. Setiap istilah: arti sederhana, analogi, lalu contoh dari proyek ini.

## A. Istilah pemrograman umum

| Istilah | Arti sederhana | Analogi | Contoh di proyek |
|---|---|---|---|
| **Variable** | Nama untuk menyimpan sebuah nilai | Toples berlabel | `const AUTOSAVE_DELAY_MS = 1500` (`GameContext.ts`) |
| **Constant (`const`)** | Variabel yang nilainya tidak diganti | Label permanen | `SAVE_VERSION = 14` |
| **Function** | Kumpulan langkah yang bisa dipanggil berkali-kali | Resep | `formatRupiah(5000)` → "Rp5.000" |
| **Parameter** | Masukan sebuah function | Bahan yang diserahkan ke koki | `buyIngredients(cart)` — `cart` adalah parameter |
| **Return** | Hasil yang dikembalikan function | Hidangan yang keluar dari dapur | `buyIngredients` mengembalikan `ActionResult` |
| **Class** | Cetakan untuk membuat "benda" yang punya data & kemampuan | Cetakan kue | `class GameStore` |
| **Object** | Benda hasil cetakan, atau kumpulan data berlabel | Kue yang sudah jadi / kartu data | `new GameStore(bus)`; `{ money: 500000, popularity: 10 }` |
| **Method** | Function milik sebuah class | Keahlian seorang pegawai | `store.update()`, `ui.openModal()` |
| **Property / field** | Data milik object | Isi kolom formulir | `state.player.money` |
| **Interface / type** | Deskripsi bentuk data (TypeScript) | Formulir kosong yang menentukan kolom apa saja | `interface GameState` |
| **Module** | Satu file kode yang bisa dipakai file lain | Satu bab buku | `src/systems/BankSystem.ts` |
| **Import / export** | Mengambil / menyediakan sesuatu dari/ke file lain | Meminjam / meminjamkan alat | `import { tr } from '../i18n/i18n'` |
| **Dependency** | Sesuatu yang dibutuhkan agar bagian lain berfungsi | Mobil butuh bensin | Phaser adalah dependency game; `GameState.ts` dependency 83 file |
| **Library / package** | Kode buatan orang lain yang dipasang | Alat dapur beli jadi | `phaser`, `firebase` di `package.json` |
| **Framework / engine** | Library besar yang menentukan cara kerja program | Dapur lengkap dengan aturan pakainya | Phaser 3 (game engine) |
| **API** | Cara resmi sebuah bagian program/layanan dipakai | Menu di restoran: kamu memesan, tidak masuk dapur | `GameActions` (API aksi game); `/api/ads/*` (API backend iklan) |
| **State** | Kondisi data saat ini | Isi buku kas sekarang | `GameState` |
| **Mutate / mutasi** | Mengubah data | Mencoret & menulis ulang buku | `store.update('masak', draft => …)` |
| **Event** | Pengumuman bahwa sesuatu terjadi | Bel di dapur berbunyi | `state:changed` |
| **Emit** | Membunyikan pengumuman | Memencet bel | `bus.emit('sales:ended')` |
| **Listener / subscriber** | Bagian yang menunggu pengumuman | Pelayan yang menunggu bel | `bus.on('notify', …)` di `UIManager` |
| **Callback** | Function yang dititipkan untuk dipanggil nanti | Nomor HP yang ditinggal: "telepon saya kalau sudah jadi" | `onClick: () => …`, `onClose` |
| **Unsubscribe / off** | Berhenti mendengar | Pelayan pulang | Fungsi yang dikembalikan `bus.on()` |
| **Memory leak** | Program terus memakan memori karena ada yang tidak dibersihkan | Pelayan yang sudah dipecat masih terus datang | Listener yang tidak dilepas saat panel ditutup |
| **Async / Promise** | Pekerjaan yang hasilnya datang belakangan | Pesan antar: kamu dapat nomor resi, makanan datang nanti | `CloudSync` (Firebase), pemuatan iklan |
| **Lifecycle** | Tahapan hidup sesuatu: dibuat → berjalan → dihancurkan | Buka toko → melayani → tutup toko | Scene Phaser: `preload` → `create` → `update` → `SHUTDOWN` |
| **Singleton** | Hanya ada satu salinan di seluruh program | Hanya ada satu brankas | `GameContext`, `AdManager` |
| **Validasi** | Memeriksa data sebelum diterima | Kasir memeriksa uang palsu | `validateState()` |
| **Migrasi** | Mengubah data versi lama ke format baru | Menyalin buku kas lama ke buku format baru | `MIGRATIONS` di `SaveSystem.ts` |
| **Seeded random** | Angka "acak" yang bisa diulang persis bila benihnya sama | Kocokan kartu yang direkam | `SeededRandom` (`src/utils/random.ts`) |
| **Bug** | Perilaku program yang salah | — | Dicatat di [14](14_TECHNICAL_AUDIT.md) |
| **Refactor** | Merapikan kode tanpa mengubah perilaku | Menata ulang dapur | — |
| **Regresi** | Fitur lama rusak akibat perubahan baru | Memperbaiki keran, ternyata lampu mati | Dicegah dengan `npm run check` |

## B. Web & tampilan

| Istilah | Arti | Contoh |
|---|---|---|
| **HTML** | Kerangka halaman web (elemen) | `index.html`: `#game-root`, `#ui-root` |
| **DOM** | Elemen halaman yang bisa diubah oleh kode | Panel dibuat dengan `el('div', …)` |
| **CSS** | Aturan tampilan: warna, ukuran, posisi | `src/styles/main.css` |
| **Selector / class** | Nama untuk memilih elemen di CSS | `.action-bar`, `.modal.sheet` |
| **position: absolute / fixed** | Menempatkan elemen di koordinat tertentu terhadap wadahnya / layar | `.hud { position: absolute; top: … }` |
| **Flexbox / Grid** | Cara menyusun elemen berderet / bertabel | `.hud` memakai grid 3 kolom |
| **z-index** | Urutan tumpukan (lebih besar = di atas) | toast 40, modal 30 |
| **Media query (`@media`)** | Aturan khusus ukuran layar tertentu | `@media (max-width: 640px)` = HP |
| **Responsive** | Tampilan menyesuaikan ukuran layar | Panel jadi lembar bawah di HP |
| **Safe area** | Area layar HP yang tidak tertutup poni/gestur | `var(--safe-top)` |
| **LocalStorage** | Laci penyimpanan kecil di browser | Save di `juragan-angkringan:save` |
| **Cache Storage / Service worker** | Gudang file + pekerja latar yang membuat situs bisa offline | `pwa/sw.js` |
| **PWA** | Situs yang bisa dipasang seperti aplikasi | Tombol "Pasang game" |
| **JSON** | Format teks data berlabel | `recipes.json`, isi save |
| **URL parameter** | Saklar di belakang alamat | `?debug`, `?lang=en` |
| **Environment variable (.env)** | Pengaturan rahasia/khusus mesin di luar kode | `VITE_FIREBASE_*` |
| **Build** | Mengubah kode sumber jadi file siap unggah | `npm run build` → `dist/` |
| **Deploy** | Mengunggah build ke internet | GitHub Pages workflow |

## C. Game & grafis

| Istilah | Arti | Contoh |
|---|---|---|
| **Scene** | "Babak" dalam Phaser dengan siklus hidup sendiri | `MainMenuScene`, `AngkringanScene` |
| **Game loop / update** | Dipanggil ±60×/detik untuk memajukan permainan | `AngkringanScene.update()` |
| **Rendering** | Proses menggambar ke layar | Phaser WebGL/Canvas |
| **Canvas / WebGL** | Kanvas gambar di browser / cara cepat memakai kartu grafis | `#game-root` |
| **Sprite** | Gambar 2D yang ditaruh & digerakkan | Pelanggan, gerobak |
| **Sprite sheet** | Banyak frame gambar dalam satu file grid | `src/assets/art/characters/*.png` |
| **Frame** | Satu gambar dalam animasi/sheet | `idle_se` |
| **Animation** | Rangkaian frame yang diputar | Api anglo |
| **Atlas** | Satu gambar besar berisi banyak sprite + peta posisinya | `src/assets/atlas/props.png + .json` |
| **Tileset / tile (ubin)** | Kepingan lantai yang disusun jadi peta | Ubin 64×32 seni |
| **Isometrik** | Sudut pandang miring 2:1 yang memberi kesan 3D | `IsoMath.ts` |
| **Depth / z-order** | Urutan gambar agar yang di depan menutupi yang di belakang | `src/world/depth.ts` |
| **Anchor (jangkar)** | Titik acuan sprite yang ditempelkan ke posisi dunia | Kaki karakter (16, 55) |
| **Density** | Kerapatan piksel seni; 2 = digambar 2× lalu dikecilkan ½ | `density: 2` |
| **Prosedural** | Dibuat oleh kode, bukan file | Musik, banyak sprite, ikon bahan |
| **Asset** | Semua bahan non-kode: gambar, suara, data | `src/assets/` |
| **Palette** | Kumpulan warna yang diizinkan | `cozy-night.gpl` |
| **Registry (Phaser)** | Kotak titipan bersama antar-scene | `gameContext`, `uiManager`, `audio` |

## D. Istilah khusus proyek

| Istilah | Arti di game ini | Kode |
|---|---|---|
| **Fase** | `persiapan` (sebelum buka, jam berhenti di 17.00; belanja & masak) → `berjualan` (17.00–02.00) → `evaluasi` (ringkasan) | `GamePhase` |
| **Batch stok** | Satu kelompok stok dengan tanggal basi & modal yang sama | `StockBatch` |
| **FEFO** | *First Expired, First Out* — stok yang paling cepat basi dipakai duluan | `InventorySystem` |
| **HPP** | Harga pokok penjualan (modal produk yang terjual) | `ledger.costOfSales` |
| **Ledger / buku harian** | Catatan transaksi hari berjalan | `DayLedger` |
| **Reason** | Label alasan perubahan state | `'beli-bahan'`, `'jam'`, `'load'` |
| **ActionResult** | Hasil aksi: berhasil + pesan, atau gagal + kode & pesan | `GameActions.ts` baris 77 |
| **GameRuleError** | Penolakan karena aturan game | mis. "Angkringan sudah buka." |
| **Popularitas / loyalitas** | Seberapa dikenal / seberapa sering pelanggan kembali (0–100) | `PlayerState` |
| **Rombongan** | Kelompok pelanggan yang datang bersama | `party` di `customers.json` |
| **Pesanan borongan** | Pesanan besar dari event harian, diambil saat buka | `deliverBulkOrder` |
| **Cabang** | Angkringan tambahan di lokasi lain | `BranchesState` |
| **Kabar Kampung / Buku Dapur Kardi** | Cerita & bab resep | `StorySystem` |
| **Tantangan kampung** | Kucing liar, ODGJ, ormas + kenalan nakes/polisi | `ChallengeEventSystem` |
| **Tampered** | Save yang diedit di luar game; tetap bisa dimainkan tapi tidak masuk leaderboard | `SaveSystem.load` |
| **Segel (seal)** | Sidik jari isi save untuk mendeteksi edit manual | `saveSeal.ts` |
| **`tr()`** | Fungsi penerjemah; teks Indonesia sekaligus kunci | `src/i18n/i18n.ts` |
| **Billboard / adSurface** | Papan iklan di dunia & area gambarnya | `src/ads/` |
| **Studio Objek** | Bagian editor peta untuk membuat objek kustom (prosedural/AI) | `tools/map-editor/` |
