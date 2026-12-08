# Bot Pemain Multiplayer (desain)

Status: **server, strategi, dan panel admin sudah ada.** Bot berjualan, membuat & membagikan
resep, pindah lokasi, mengurus tanah/bangunan, berdagang di pasar, jual-beli saham, ikut kelompok
usaha, dan mengatur pegawai. Admin bisa menambah (dengan modal awal), menjeda, mengubah persona,
dan mengeluarkan bot. Belum diuji di Cloudflare. Lihat "Status implementasi".

## Tujuan

Room multiplayer terlihat hidup dan ekonominya tetap berjalan, dengan bot yang
dimainkan oleh server sebagai pemain biasa. Bot tidak boleh terlihat sebagai bot
dan tidak punya perlakuan khusus.

## Keputusan

1. **Identitas.** Pemain lain tidak tahu bahwa lawannya bot, tetapi bot juga tidak
   disembunyikan dari admin. Username bot dibuat terlihat seperti pemain sungguhan
   dan tidak boleh mengandung kata `bot` (dicek saat admin membuat bot).
2. **Perlakuan sama.** Bot memakai jalur perintah dan validator yang sama dengan
   pemain manusia, termasuk batas laju pesan dan aturan permainan. Tidak ada
   jalur khusus atau pengecualian aturan untuk bot. Bot bisa melakukan semua yang
   bisa dilakukan pemain asli, termasuk:
   - mengatur harga menu yang dijual
   - membuat resep sendiri dan mengatur cara berbagi resep
   - berpindah lokasi
   - membeli dan menjual slot tanah, lalu membangun bangunan di atas tanah yang dimiliki
   - berjualan di pasar
   - membeli dan menjual saham
   - membuat atau bergabung dengan kelompok usaha
   - mengatur pegawai
   - aksi lain yang tersedia untuk pemain
3. **Online dan offline.** Setiap bot punya jadwal sesi online dan offline. Saat
   offline, bot tidak melakukan apa pun (sama seperti pemain yang menutup game).
4. **Room.** Admin yang memilih room. Bot hanya masuk jika room belum penuh
   (`MP_CONFIG.room.maxCapacity`, saat ini 25). Jika penuh, penugasan ditolak dan
   dilaporkan di panel admin. Saat pemain asli ingin masuk ke room yang penuh karena
   bot, bot **melepas slotnya** agar pemain asli bisa masuk. Bot yang dilepas tidak
   otomatis dimasukkan ke room lain; admin yang menugaskannya kembali.
5. **Biaya Rp0.** Seluruh komponen berjalan di paket gratis Cloudflare. Jadwal
   online/offline dibuat cukup pendek agar tetap di bawah kuota harian.

## Konsekuensi dari kode yang sudah ada

- **Ekonomi offline sudah ditangani.** Produksi, gaji pegawai, dan stall diproses
  saat akses berikutnya berdasarkan selisih waktu (`ProductionStore.ts`,
  `stallRules.ts`, `staffRules.ts`). Jadi room tetap berjalan walau bot offline.
  Bot hanya perlu membuat aktivitas yang terlihat, bukan menjaga ekonomi 24/7.
- **Alarm tidak dipakai.** Tidak ditemukan `setAlarm` di `server/multiplayer/src`.
  Bot membutuhkan alarm Durable Object hanya selama sesi online.
- **Status `away` sudah ada** di `PLAYER_STATUSES`, bisa dipakai untuk bot yang
  sedang "istirahat" di sela sesi.

## Arsitektur

### Akun bot
- Admin membuat akun bot dengan username yang valid (`nameMin`/`nameMax`), tanpa
  password dan tanpa login. Akun bot ditandai di database secara internal, tetapi
  tanda ini tidak dikirim ke client pemain lain.
- Username harus unik, sama seperti pemain biasa.

### Penjadwal sesi
- Jadwal disimpan per bot dalam bentuk sesi: `mulai` dan `durasi` dalam jam WIB.
- Durable Object hanya menjadwalkan alarm pada awal sesi berikutnya. Saat offline,
  tidak ada alarm dan tidak ada pemakaian kuota.
- Saat alarm berbunyi, bot melakukan beberapa aksi kecil (jeda acak di antaranya),
  lalu menjadwalkan alarm berikutnya atau berhenti sampai sesi berikutnya.

### Persona
- Persona adalah konfigurasi parameter, bukan LLM. Contoh parameter:
  - toleransi risiko (berapa modal yang dipakai untuk membeli bahan)
  - kecepatan bereaksi dan variasi acak
  - preferensi produk dan batas harga
  - jadwal tidur (misalnya 00:00 sampai 06:00 WIB)
  - jumlah sesi per hari dan durasinya
- Pengacakan memakai seed per bot (`src/utils/random.ts`), sehingga perilaku konsisten
  dan bisa diuji.

### Panel admin (`tools/mp-admin`)
- Daftar bot per room, dengan status: online, offline, atau gagal masuk (room penuh).
- Tambah bot ke room (ditolak jika penuh), keluarkan bot dari room, jeda atau
  lanjutkan bot, ubah persona.
- Semua tindakan admin terhadap bot dicatat di `adminLog` seperti tindakan admin lain.

## Anggaran Cloudflare gratis (diperiksa 2026-12-06)

Sumber: halaman dokumentasi Cloudflare (Durable Objects pricing & limits, Workers limits,
D1 limits). Batas harian direset pukul 00:00 UTC. Jika melewati batas, operasi jenis itu gagal.

| Sumber | Batas gratis | Catatan |
|---|---|---|
| Worker requests | 100.000 / hari | Melewati batas: error 1027 |
| Durable Object requests | 100.000 / hari | Alarm dihitung sebagai request |
| Durable Object durasi | 13.000 GB-s / hari | |
| DO SQLite rows read | 5.000.000 / hari | |
| DO SQLite rows written | 100.000 / hari | `setAlarm()` dihitung 1 row ditulis |
| DO penyimpanan SQL | 5 GB total | 1 GB per objek (room) |
| D1 storage | 5 GB per akun, 500 MB per database | |
| D1 rows read / written | belum diverifikasi | Halaman pricing D1 perlu dicek |

Catatan: sejak 1 September 2026 Cloudflare menegakkan batas harian D1 gratis
(lihat changelog D1). Karena itu tabel `room_bots` dan semua query lobby juga ikut dihitung.

Anggaran prototipe (perkiraan, belum diukur):
- Satu bot, 2 sampai 3 sesi per hari, sesi 25 sampai 60 menit, tindakan tiap 2 sampai 4 menit.
- Sekitar 15 sampai 40 tick per hari. Setiap tick: 1 alarm (request) dan beberapa
  puluh row ditulis (aksi + status bot). Jadi sekitar 1.000 row ditulis per bot per hari.
- Perkiraan ini masih jauh di bawah 100.000 row per hari. Yang perlu diukur: D1 rows
  dan biaya tiap aksi pemain, karena bot menambah beban ke aksi yang sama.

## Keputusan tambahan

- **Slot bot.** Bot melepas slot saat pemain asli ingin masuk ke room yang penuh
  (lihat poin 4).
- **Peringkat.** Bot diperlakukan sama seperti pemain asli, sehingga ikut dihitung
  di peringkat dan rivalry.
- **Modal awal.** Ditentukan admin untuk setiap bot.

## Status implementasi (prototipe)

Sudah ada:
- **Persona & nama** (`server/multiplayer/src/bot/persona.ts`): persona deterministik dari seed;
  username acak yang tidak mengandung "bot" (`isHumanLikeUsername`).
- **Jadwal** (`bot/schedule.ts`): sesi online per hari dalam jam WIB, tidak tumpang tindih,
  offline sebelum jam bangun. Sesi berikutnya dihitung dari jadwal, tanpa alarm saat offline.
- **Perencana** (`bot/planner.ts`): menetapkan harga menu (harga dasar × markup persona,
  dalam batas harga), membeli bahan yang kurang, dan memasak ulang resep favorit.
- **Runner di room** (`room/BotRunner.ts`): bot masuk lewat `RoomCore.accept` dan bertindak
  lewat `RoomCore.message`, jalur yang sama dengan pemain asli. Tidak ada aksi khusus bot.
- **Presence**: `RoomCore.liveStates` ikut menghitung bot yang sedang dalam sesi (online).
- **Alarm** (`RoomDO.alarm`): menjalankan bot yang sudah waktunya lalu menjadwalkan alarm
  berikutnya. Operasi admin room: `bots` (daftar), `bot/add`, dan `bot/remove`.
- **Slot** (`LobbyStore.assignBot`, `releaseOneBot`, migrasi D1 `0003_bots.sql`): bot
  menempati slot anggota; jika room penuh dan pemain asli join, satu slot bot dilepas.
- **Rute admin** (`AdminApi.ts`): `GET /api/admin/rooms/:id/bots`, `POST .../bots` (username
  opsional, dibuat otomatis bila kosong dan dicek bentrok), dan
  `POST .../bots/:uid/remove`. Room penuh ditolak (409). Jika room menolak bot, slot D1
  dikembalikan. Setiap aksi dicatat di `admin_log`.
- **Panel admin** (`tools/mp-admin/main.ts`): kartu "Bot" di detail room, tombol "Tambah bot",
  dan "Keluarkan" per bot. Build panel lolos.
- **Tes**: `bot.test.ts` (14), `bot-lobby.test.ts` (1), `bot-room-admin.test.ts` (1), dan
  `admin-bot.test.ts` (4). Seluruh suite 812 tes lulus. Typecheck root & server lolos.

- **Strategi** (`bot/strategy.ts`): tiap tick, dengan peluang `ambition`, bot mencoba SATU langkah
  strategis dari bidang yang diurutkan acak berbobot minat persona (`interests`). Setiap bidang
  diberi jeda (`STRATEGY_COOLDOWN_MS`, disimpan di `bots.memory_json`) setelah dicoba:
  - **upgrade**: upgrade angkringan termurah yang syaratnya terpenuhi, dalam anggaran `risk`.
  - **move**: pindah lokasi bila pesaing banyak (biaya ≤ 15% saldo, sewa tidak jauh lebih mahal).
  - **recipe**: buat resep sendiri (resep dasar terbuka + 1 bahan yang `cocok`/`sangat_cocok`, nama sah),
    lalu bagikan publik atau berlisensi. Resep sendiri ikut dijual & dimasak di rutinitas.
  - **land**: beli plot/penawaran lahan murah (≤ `maxPlots`), bangun bangunan produksi termurah,
    naikkan level bangunan produksi yang selesai dibangun, tawarkan lahan saat saldo menipis.
  - **market**: beli etalase bahan yang lebih murah dari pasar NPC, pajang barang berlebih (maks. 2 etalase).
  - **shares**: beli 1% angkringan pemain lain, atau tawarkan 1–3% angkringan sendiri (pemilik tetap ≥ 51%).
  - **group**: gabung/bentuk kelompok usaha, setor kas, ketua sesekali membagikan kas.
  - **staff**: rekrut Asisten Angkringan (lalu atur masak otomatis untuk menu bot) dan Asisten Promosi
    saat mampu; jeda saat uang menipis, lanjutkan saat cukup, berhentikan yang mogok.
- **Rutinitas jualan** memperhitungkan sisa kapasitas gudang dan menyisakan 2 pesan untuk langkah
  strategis (batas laju server 16 pesan).
- **Admin**: modal awal per bot (`startingCapital`, 0–`ADMIN_MAX_STARTING_CAPITAL`), jeda/lanjutkan
  (`POST .../bots/:uid/pause`), ubah persona (`POST .../bots/:uid/persona`, dibatasi `PERSONA_LIMITS`).
  Panel: badge "dijeda", tombol Jeda/Lanjutkan & Persona…, kolom modal awal. Skema room v17
  (`bots.paused`, `bots.memory_json`). Persona lama dilengkapi otomatis (`normalizePersona`).
- **Tes**: `bot-strategy.test.ts` (simulasi 2 hari: semua langkah strategis diterima server tanpa
  error), tambahan di `admin-bot.test.ts`. Seluruh suite 833 tes lulus.

- **Tambahan 2026-12-07**:
  - **Lisensi resep pemain lain**: bot melisensi resep publik/berlisensi dengan untung per porsi terbesar
    (≤ `maxLicenses`), lalu menjual & memasaknya. Bahan resep itu tetap rahasia: bot hanya memakai data yang
    terlihat semua pemain (harga dasar, modal per porsi, biaya lisensi); server membeli bahan yang kurang
    dari pasar NPC saat memasak, sama seperti pemain.
  - **Kontrak pasar**: bot memenuhi kontrak terbuka untuk barang hasil produksinya/stoknya, dan memesan
    bahan lewat kontrak (escrow dalam anggaran `risk`).
  - **Asisten Produksi**: direkrut bila bot punya bangunan produksi, lalu diberi tugas (jual barang hampir
    basi, jaga gudang, beli bahan masukan bangunan).
  - **Template persona** (`src/multiplayer/shared/botTemplates.ts`, 57 template dalam 6 kelompok:
    Pedagang, Pengusaha, Investor, Jadwal, Gaya main, Kehidupan sehari-hari). Dipilih di panel saat menambah bot; template hanya
    menimpa sebagian sifat, sisanya dari seed, jadi dua bot bertemplate sama tetap berbeda.
  - **Jadwal terlihat di panel**: sesi online hari ini & sesi berikutnya. "Jam bangun" = paling awal bot
    boleh online; sesi tersebar acak di slot-slot setelahnya. Di luar sesi bot memang offline.
  - **Keluarkan/hapus bot dari daftar pemain**: badge "bot" (hanya admin), kartu Bot di detail pemain
    dengan "Keluarkan bot" (slot dilepas, data tetap) dan "Hapus bot…" (slot dilepas, progres direset,
    baris pemain & dompet dihapus, username bebas lagi). Rute `POST .../bots/:uid/delete`, hanya uid `bot_`.

Belum ada:
- **Tidak diuji di Cloudflare.** Alarm hanya diuji dengan memanggil `runBots` langsung.
- **Keunikan username.** Dicek terhadap `mp_profiles` (yang dikenal server), bukan langsung ke Firestore
  (Worker tidak punya akses baca daftar username Firestore tanpa kredensial layanan).
- **Bot yang dihapus masih tampil di daftar pemain klien yang sedang online** sampai mereka masuk ulang
  (protokol belum punya pesan "pemain dihapus").
- **Gudang penuh di tengah tick.** Sesekali `storage_full` saat hasil produksi masuk (aman, tanpa sanksi).

## Perbaikan 2026-12-06

- **Id aksi bot ditolak validator.** Id lama memakai `:` (`uid:waktu:i`), padahal id aksi harus
  `[A-Za-z0-9_-]{8,40}`. Semua aksi bot gagal (`bad_message`) dan bot diputus sebagai pelanggaran
  setelah beberapa tick. Sekarang `actId()` (`b-<waktu36>-<i>`); tes memastikan tidak ada error/`result` gagal.
- **Presence sesi pertama.** Status bot kini disimpan sebelum `accept` mengumumkan kehadiran, jadi
  pemain lain langsung melihat bot online.
- **Bot diputus server / status hilang** → sesi diakhiri dan bot diumumkan offline.
- **Room diarsipkan** → sesi bot diakhiri. Alarm dijadwalkan ulang saat room dipulihkan, saat ada
  pemain masuk, atau saat admin membuka daftar bot (`ensureBotAlarm`).
- **Alarm tahan gangguan.** Gagal membaca D1 tidak menghapus bot; error runner menjadwalkan ulang alarm
  (alarm yang terus gagal dihentikan Cloudflare).
- **Larangan & kick admin** berlaku untuk bot: bot dilarang tidak masuk; kick mengakhiri sesi;
  larangan permanen melepas slot `room_bots`.
- **Foreign key `room_bots`.** Hapus permanen room (cron/admin) dan hapus room gagal-init kini menghapus
  `room_bots` lebih dulu; sebelumnya penghapusan room yang punya bot gagal di D1.
- **Profil bot yatim.** Bila bot gagal ditugaskan (room penuh / room menolak), profilnya dihapus agar
  username tidak terkunci.
- **Slot dilepas untuk pemain asli** → room langsung diberi tahu (`bot/remove`), tidak menunggu alarm.
- **Panel admin**: slot bot di D1 yang tidak dikenal room ditampilkan "tidak aktif" agar bisa dikeluarkan;
  server yang belum memuat fitur bot menampilkan pesan "deploy ulang server", bukan
  "Alamat API admin tidak dikenal".

Catatan deploy: fitur bot butuh server baru **dan** migrasi D1 `0003_bots.sql` di Cloudflare
(`npm run mp:deploy` menjalankan keduanya).

## Langkah berikutnya yang diusulkan

1. Deploy ke lingkungan dev Cloudflare, tambahkan satu bot, dan pantau beberapa sesi.
2. Ukur pemakaian D1 & DO selama beberapa hari (langkah strategis menambah baca data per tick).
3. Bila perlu: lisensi resep, kontrak pasar, dan Asisten Produksi untuk bot.

## 2026-12-07 — Perlindungan kuota tulis Durable Object

Gejala: 10 bot dengan tick 1 menit menghabiskan kuota gratis Cloudflare (100.000 baris ditulis/hari, satu akun,
reset 00.00 UTC = 07.00 WIB). Setelah kuota habis room tidak bisa dibuka sama sekali (client & panel admin).

Perbaikan:
- `tickMinutes` minimal 2 (persona lama dengan 1 dipaksa jadi 2 oleh `normalizePersona`).
- Restock hanya `cook` (bahan kurang dibeli otomatis oleh server), porsi dibatasi `maxCook`; satu `UPDATE bots` per tindakan.
- Alarm digabung per jendela 30 detik (`BOT_ALARM_WINDOW_MS`); slot bot di D1 di-cache 5 menit.
- `room/WriteMeter.ts` menghitung `rowsWritten` per hari UTC (total room & bagian bot). Bot berhenti (sesi diakhiri,
  alarm berikutnya hari UTC berikutnya) bila tulisan bot ≥ `BOT_DAILY_WRITES` (default 20.000) atau tulisan room
  ≥ `ROOM_WRITE_GUARD` (default 60.000). Keduanya bisa diatur lewat variabel env Worker.
- Panel admin menampilkan pemakaian kuota di kartu Bot.

Ukuran simulasi 10 bot (bangun 0, 6 sesi, tick 2 menit): ±34.600 baris/hari tanpa batas → dibatasi 20.000 oleh jatah bot.

## 2026-12-07 — Storage bot

Admin bisa menyimpan bot sekali (username, persona lengkap, modal awal) di storage (D1 `bot_library`, migrasi 0004),
lalu memasukkannya ke banyak room tanpa konfigurasi ulang. Bot storage memakai uid & username yang sama di setiap room.

- API: `GET/POST /api/admin/bot-library`, `POST /api/admin/bot-library/import` (simpan bot yang sudah ada di room),
  `POST /api/admin/bot-library/:uid` (ubah; `applyToRooms: true` ikut memperbarui persona di room yang memakai),
  `POST /api/admin/bot-library/:uid/delete`, dan `POST /api/admin/rooms/:id/bots` dengan `{ libraryUid }`.
- Menghapus bot dari room tidak menghapus profilnya selama bot masih di storage. Menghapus dari storage tidak
  mengeluarkan bot dari room yang sedang memakainya.
- Panel: tombol "Storage bot" di atas, "Dari storage…" (pilih beberapa sekaligus) dan "Simpan ke storage" di kartu Bot.

## 2026-12-08 — Bot di VPS: tanpa kuota tulis, kebiasaan seperti manusia

- **Jatah tulis hanya di Cloudflare.** Di VPS (SQLite lokal) bot tidak dibatasi jumlah tulisan, kecuali
  `BOT_DAILY_WRITES` / `ROOM_WRITE_GUARD` diisi di `/etc/juragan-mp/env`. Saat server menyala, alarm bot yang
  tersimpan dijalankan dalam 5 detik sehingga penundaan dari aturan lama (tunggu 00.00 UTC) tidak terbawa.
- **Batas persona dilebarkan** dan menjadi satu sumber untuk server & panel: `ADMIN_PERSONA_LIMITS` di
  `src/multiplayer/shared/admin.ts` (mis. `tickMinutes` 1–60, `sessionsPerDay` 0–12, `sessionMinutes` 5–600,
  `markup` 0.3–3, `batch` 1–100, favorit sampai 6 resep).
- **Kebiasaan baru** (dibangkitkan dari seed untuk bot lama, bisa diubah admin):
  - `sleepHour`: jam tidur WIB; sesi hanya di antara jam bangun dan jam tidur.
  - `weekendSessions`: jumlah sesi Sabtu & Minggu (0 = tidak main akhir pekan).
  - `skipDayChance`: peluang tidak main seharian.
  - `idleChance`: peluang diam (AFK) satu giliran saat online.
  - `tickJitter`: variasi jeda antar tindakan (sebelumnya tetap ±20%).
  - `priceJitter`: variasi harga harian per menu (tetap sepanjang hari).
  - `spendShare`: bagian saldo untuk belanja bahan per giliran (sebelumnya tetap 30%).
- 16 template baru di kelompok *Kehidupan sehari-hari* (mahasiswa, pelajar, ibu rumah tangga, pensiunan, shift
  malam, pemain akhir pekan, cek sebentar, ketagihan, sering ditinggal, musiman, pedagang pasar subuh, dll.).

## 2026-12-08 — Global Bot Activity Manager (VPS)

Di server VPS, room tidak lagi memutuskan sendiri kapan bot online. Satu scheduler pusat (`BOT_ACTIVITY.md`) memilih
untuk setiap bot: istirahat, single player, atau multiplayer di **satu** room, dan bot bisa pindah ke room lain
(keanggotaan atau room baru tanpa password yang masih ada slot) atas keputusannya sendiri. Room berjalan dalam mode
terkelola: hanya menjalankan sesi yang diberi scheduler (`startBotSession`), memperpanjang lease, dan melepas kunci
lewat outbox saat sesi berakhir (batas sesi, kick, larangan, jeda, arsip, bot dikeluarkan). Strategi, persona, dan
jalur perintah bot di room tidak berubah. Jadwal `sessionAt(persona)` tetap dipakai sebagai jam bangun/tidur.
Di Cloudflare (tanpa GBAM) perilaku lama tetap berlaku.
