# Audit M0 — Kondisi Proyek Sebelum Multiplayer

Audit dilakukan 2 Des 2026 pada folder kerja `D:\Ada proyek\juragan-angkringan` (lebih baru dari GitHub).
Metode: salinan GitHub `altana-afk/juragan-angkringan` (commit `160fe52`, 1 Des 2026 00:00) lalu ditimpa
semua file lokal yang berubah setelah commit itu (dibandingkan lewat waktu ubah file).

## 1. Kondisi awal (baseline)

| Pemeriksaan | Hasil |
| --- | --- |
| `tsc --noEmit` (TypeScript strict) | ✅ lulus |
| `vitest run` | 560 dari 561 test lulus |
| Test yang gagal | `tests/gardi.test.ts` — dialog Gardi babak 1 diubah lokal menjadi "Dia? Maksud anda siapa?" (file `src/data/gardiStory.json`, 1 Des malam), sedangkan test masih mengharapkan "Dia? Siapa yang kamu maksud?". **Bukan disebabkan Multiplayer**; tidak saya ubah karena itu teks cerita milikmu. Pilih salah satu: kembalikan teks, atau perbarui test. |
| Build produksi | ✅ |
| `tests/e2e/smoke.py` (Single-player desktop & ponsel) | ✅ lulus |

## 2. Perbedaan dokumen vs kode (yang dijadikan acuan: kode)

| Di spesifikasi / dokumen | Kenyataan di kode | Dampak |
| --- | --- | --- |
| "Single-player v0.24.0" | `GAME_CONFIG.version = '0.25.0'` (cerita Gardi), changelog teratas 0.25.0 | Multiplayer menjaga perilaku **0.25.0** (lebih baru). |
| `package.json` lokal `"version": "0.24.0"` | GitHub `0.25.0`; game memakai `gameConfig.ts` | Kemungkinan tertimpa saat penghapusan iklan. Tidak berpengaruh ke game; sebaiknya diseragamkan ke 0.25.0. |
| "LocalStorage v14" | `SAVE_VERSION = 15` (`gardi` ditambah di 0.25.0) | Multiplayer tidak menyentuh save sama sekali. |
| `Evaluasi Fitur & Aset — Juragan Angkringan v0.24.0.md` | Hanya ada versi **v0.18.3** di `docs/` | Audit memakai `docs/PROGRESS.md`, `DOCUMENTATION/`, dan kode. |
| "Backend Billboard Node.js apabila masih ada" | Keputusan 1 Des: sistem iklan dihapus. Kode game sudah tidak memakainya (`main.ts`, peta, editor). Namun folder `src/ads/`, `server/ads/`, `tests/ads*.test.ts`, `vite.admin.config.ts` **masih ada** di disk (yatim). | Tidak dipakai Multiplayer. Disarankan dihapus terpisah agar tidak membingungkan (perlu keputusanmu). |

## 3. Struktur proyek (ringkas)

- **Stack:** TypeScript strict, Phaser 3.90, Vite 8, Vitest 5, Firebase 12 (Auth + Firestore paket Spark).
- **`src/core/`** — `GameState` (state Single-player besar, 30+ field), `GameStore` (immutable update), `EventBus`, `GameContext`.
- **`src/systems/`** — logika Single-player murni: `InventorySystem` (FEFO), `EconomySystem` (harga bahan harian), `RecipeSystem`, `CookingSystem`, `DemandSystem` (7 tipe pelanggan, faktor jam/popularitas), `SalesSimulation` (simulasi per menit saat berjualan), `PricingSystem`, `UpgradeSystem`, `BranchSystem`, `BankSystem`, `SaveSystem` (v15, segel `sig`).
- **`src/cloud/`** — login Google/email, simpan save ke `saves/{uid}`, leaderboard `scores/{uid}`, username unik `users/{uid}` + `usernames/{nama}` (aturan di `firestore.rules`).
- **`src/ui/`** — UI DOM (bukan Phaser) di atas kanvas: `UIManager` (modal, toast), panel-panel.
- **`src/world/`, `src/graphics/`** — dunia isometrik, atlas pixel art (density 2×), pencahayaan.
- **`tools/`** — editor peta, pipeline pixel art (Python), pack atlas.
- **`server/ads/`** — backend iklan Node.js (sudah tidak dipakai, lihat §2).

## 4. Sistem yang bisa dipakai ulang untuk Multiplayer

| Sistem | Cara dipakai | Catatan |
| --- | --- | --- |
| Akun Firebase (`src/cloud/firebase.ts`) | **Dipakai langsung.** Token ID Firebase diverifikasi server Multiplayer. Username = `users/{uid}.username` yang sudah ada. | Ditambah 1 fungsi `idToken()` (tanpa mengubah perilaku lama). |
| UI DOM (`el`, `UIManager.openModal`, `toast`, kelas `.btn`, `.panel`, `.account-input`) | Dipakai untuk lobby & room. | Gaya visual konsisten. |
| i18n (`tr`, `en/strings.ts`) | Semua teks Multiplayer dua bahasa. | Test i18n menjaga tidak ada teks tanpa terjemahan. |
| `InventorySystem` (FEFO: `addStock`, `consumeStock`, `removeExpired`) | Fungsi murni berbasis `StockGroup` — cocok dipakai ulang **di server** untuk perhitungan batch (M2/M3), dengan penyimpanan di tabel SQL. | Tidak diubah. |
| `DemandSystem` (`hourFactor`, `popularityFactor`, `pickCustomerType`, `recipeAppeal`) | Formula permintaan dipakai ulang untuk alokasi pelanggan bersama (M2/M7). | Sebagian fungsi menerima `GameState` → perlu adaptor kecil. |
| `PricingSystem` (`priceAppealFactor`, `overpricePenalty`, `priceBounds`) | Rentang harga wajar & daya tarik harga untuk perang harga (M7). | — |
| `EconomySystem.ingredientPrice` | Basis harga pasar NPC (M5), ditambah faktor penawaran/permintaan room. | — |
| Data JSON (`ingredients.json`, `recipes.json`, `customers.json`, `upgrades.json`) | Katalog bahan/resep/pelanggan dibaca server (satu sumber angka). | Angka keseimbangan Multiplayer disetel terpisah (lihat `ECONOMY.md`). |
| Atlas pixel art & `WorldBuilder` | Dunia bersama (M2+): angkringan pemain, bangunan industri. | Aset baru ditambahkan lewat pipeline yang ada. |

## 5. Sistem yang harus diperluas / dibuat baru

- **Dibuat baru (M1, selesai):** server Cloudflare (Worker + Durable Object + D1), protokol WebSocket,
  jam dunia berbasis server, lobby & room UI, tiket room, pembatas pesan.
- **Diperluas (M2+):** inventaris → batch berkualitas (kualitas, kesegaran, asal pemasok) di tabel SQL;
  permintaan → alokasi pelanggan bersama antar-angkringan; upgrade → daftar & harga untuk ekonomi bersama.
- **Dibuat baru (M2+):** ledger saldo, pasar antar-pemain, kontrak, produksi berbasis waktu, investasi,
  kelompok usaha, event dunia, reputasi, leaderboard Multiplayer.

## 6. Risiko terhadap Single-player & mitigasi

| Risiko | Mitigasi yang diterapkan |
| --- | --- |
| Kode Multiplayer memperberat/merusak game offline | Dimuat lewat `import()` dinamis hanya saat tombol ditekan; chunk terpisah. Tanpa `VITE_MP_API_URL`, tombol tidak muncul. |
| Mengubah save/LocalStorage | Multiplayer **tidak** membaca atau menulis save Single-player. Data Multiplayer hanya di server. |
| Mengubah sistem akun | Hanya menambah `idToken()`; login, sinkron save, leaderboard tidak berubah. Aturan Firestore tidak diubah. |
| Mengubah keseimbangan ekonomi | Tidak ada file sistem Single-player yang diubah. |
| Refactor besar | Tidak dilakukan. File lama yang diubah: 5 (lihat `ARCHITECTURE.md` §6). |

## 7. Batasan teknis yang ditemukan

1. **Paket Workers Free:** 10 ms CPU per permintaan HTTP → hash password memakai PBKDF2 10.000 iterasi (bukan 100.000+).
2. **Durable Objects Free:** 100.000 permintaan/hari, 13.000 GB-detik/hari, 100.000 baris tertulis/hari,
   hanya SQLite. **Ini bottleneck utama** begitu ekonomi berjalan (lihat estimasi di `CLOUDFLARE_DEPLOYMENT.md`).
3. **Cron Trigger Free:** maksimal 5 per akun → jadwal per room memakai **alarm Durable Object**, bukan cron.
4. **Firestore paket Spark tanpa Cloud Functions:** server Multiplayer membaca username lewat REST publik
   (`users` memang boleh dibaca siapa pun).
5. **Runtime lokal (workerd):** menutup WebSocket lain dari dalam `fetch()` tidak andal → koneksi lama
   yang "digantikan" dilepas identitasnya dan ditutup pada pesan berikutnya / ditutup sendiri oleh client.

## 8. Potensi masalah performa

- Simulasi per menit (`SalesSimulation`) di Single-player **tidak boleh** dipindah apa adanya ke server:
  25 pemain × 24 jam × per menit = terlalu banyak tulisan. Desain M2: penjualan dihitung **per periode**
  (lazy, saat diperlukan / alarm) sebagai agregat, bukan per pelanggan per detik.
- Broadcast gerak 25 pemain: 1 gerak → 24 pesan keluar. Pesan keluar tidak dihitung sebagai permintaan
  Cloudflare, tetapi tetap memakai CPU; dibatasi 4×/detik per pemain (diuji: 500 gerak → 12.000 pesan keluar < 2 detik CPU lokal).
- Heartbeat dijawab otomatis Cloudflare (tidak membangunkan room).

## 9. Potensi masalah ekonomi (untuk M2–M8)

- **Uang dobel** akibat retry/koneksi putus → setiap aksi ekonomi wajib `idempotency key` + tabel `processed_actions`.
- **Satu pelanggan membayar banyak pemain** → alokasi pelanggan dihitung SATU kali per periode oleh room (otoritas tunggal).
- **Monopoli lahan/pasokan** → batas kepemilikan lahan per pemain, biaya perawatan, pasar NPC selalu ada.
- **Inflasi** dari pendapatan NPC tanpa batas → biaya operasional harian, biaya sewa/perawatan, harga NPC dinamis.
- **Pemain baru tertinggal** → lahan cadangan untuk pemain baru, modal awal, pasar NPC dengan harga dasar.
