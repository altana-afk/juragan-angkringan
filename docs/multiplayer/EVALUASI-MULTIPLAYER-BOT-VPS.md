# Evaluasi Lengkap: Multiplayer, Bot, Server VPS & Room

Disusun 8 Des 2026 dari kode di repo (bukan hanya dari dokumen lama). Bila dokumen lain berbeda dengan file
ini, yang dipakai di sini adalah perilaku kode saat ini. Bagian 9 berisi temuan & catatan untuk evaluasi.

Daftar isi:

1. Gambaran besar
2. Mode Multiplayer: alur pemain, waktu dunia, ekonomi
3. Protokol realtime (HTTP + WebSocket)
4. Bot Multiplayer (bot di dalam room)
5. Bot Single Player (runner di VPS)
6. Server di VPS (Node.js + SQLite)
7. Room di VPS (siklus hidup, alarm, memori)
8. Admin, keamanan, backup & operasional
9. Temuan & catatan evaluasi
10. Peta file

---

## 1. Gambaran besar

```
Browser/HP (game Phaser)
 ├─ Single-player: offline, LocalStorage (save v15). Tidak menyentuh server multiplayer.
 └─ Multiplayer (dimuat terpisah hanya saat tombol 🌐 Multiplayer ditekan; muncul bila VITE_MP_API_URL diisi)
       │ HTTPS  (token ID Firebase di header Authorization)
       │ WSS    (tiket 60 detik, sekali pakai)
       ▼
Server Multiplayer — dua versi, logika sama persis:
 ├─ Cloudflare: Worker + Durable Object (1 per room) + D1          (server lama / cadangan)
 └─ VPS: Node.js + SQLite (1 file per room) di belakang Nginx 443   (server baru)
       │
       ├─ lobby.sqlite   : profil, daftar room, anggota, slot bot, storage bot, bot SP, log admin
       └─ rooms/<id>.sqlite : seluruh dunia & ekonomi satu room (dompet, ledger, plot, bangunan, angkringan,
                              pasar, saham, pegawai, tabel bots, dst.)

Runner bot Single Player (proses terpisah di VPS, user `jbot`)
       ├─ ambil daftar bot dari server (/api/sp-runner/*, pakai SP_BOT_SECRET)
       ├─ memainkan mesin game Single-player tanpa layar
       └─ menulis rekor ke Firestore (leaderboard yang sama dengan pemain asli)
```

Prinsip yang dipegang seluruh desain:

- **Server = sumber kebenaran.** Client hanya mengirim niat (`act`), server menghitung hasil.
- **Satu otoritas per room.** Semua mutasi ekonomi satu room terjadi di satu tempat (DO / NodeRoom), di dalam
  transaksi SQLite → atomik, tanpa balapan antar pemain.
- **Idempotent.** Tiap aksi membawa `id` unik; dikirim ulang → hasil lama dikembalikan (`processed_actions`).
- **Tidak ada loop per detik.** Waktu dunia dihitung dari rumus jangkar; ekonomi dihitung "saat dibutuhkan"
  (lazy settle) atau lewat alarm.
- **Bot = pemain biasa.** Bot memakai jalur perintah, validator, dan batas laju yang sama dengan manusia.

## 2. Mode Multiplayer

### 2.1 Alur pemain

1. Login: akun Firebase yang sudah ada. Server memverifikasi token RS256 (kunci publik Google, `aud`/`iss`/`exp`).
   Username diambil server dari Firestore `users/{uid}` (cache di `mp_profiles`), bukan dari client.
   Mode dev lokal (`?mpdev=nama`) hanya bila `ENVIRONMENT=development` + `AUTH_MODE=dev`.
2. Lobby: daftar room (maks. 30 per halaman, pakai indeks), buat room, gabung.
3. Buat room: nama 3–32 karakter, password opsional 4–64 (PBKDF2), kapasitas 2–25.
   - Satu akun maks. **3 room aktif** (`maxOwnedPerUser`).
   - Seluruh server maks. **`MAX_ACTIVE_ROOMS` room aktif** (default kode 10, template VPS = 5) → `503 server_room_limit`.
   - Pembuatan room dibatasi laju (`createLimiter`).
4. Gabung: `POST /api/rooms/{id}/join`
   - Bukan anggota + room berpassword → cek password; 5 salah → terkunci 15 menit (`join_failures`).
   - Kapasitas dijaga database (trigger + `CHECK member_count <= capacity`); aman walau 30 orang bersamaan.
   - **Room penuh karena bot** → server melepas satu slot bot (yang paling lama ditugaskan), lalu pemain asli masuk.
   - Jawaban berisi `wsUrl` dengan tiket HS256 berumur 60 detik, sekali pakai, terikat room + akun.
5. WebSocket: room mengirim `welcome` (jam dunia, semua anggota online/offline), lalu `world`, `stall`, dst.
6. "Keluar room" = putus koneksi saja; keanggotaan & usaha tetap. Masuk lagi → snapshot lengkap.
7. Satu akun, satu kehadiran: login dari tab lain → koneksi lama ditutup kode 4001.

### 2.2 Waktu dunia

- Skala bawaan **96**: 1 jam nyata = 4 hari game; 1 hari game = 15 menit nyata; 1 jam game = 37,5 detik.
- Room baru mulai Hari 1, 06:00. Jangkar `{realMs, gameMs, scale}` disimpan per room; waktu =
  `gameMs + (now − realMs) × scale`. Tetap benar setelah restart / room tidur.
- Dunia berjalan 24 jam walau semua offline (tanpa fase Persiapan/Berjualan/Laporan seperti Single-player).
- Bagi hasil investasi jam 17.00 game, dijaga UNIQUE (`business_id`, `game_day`) agar tidak dobel.

### 2.3 Fitur & ekonomi (M1–M18, semua "selesai & diuji lokal")

| Bidang | Isi pokok |
| --- | --- |
| Dunia produksi | 40 plot, beli plot (maks. 3/pemain, 20% dicadangkan untuk pemain tanpa lahan), bangun, naik level (maks. 3), hancurkan (40% / 80% kembali) |
| Angkringan pribadi | 8 lokasi SP, upgrade, menu & harga (`priceBounds`), masak, **penjualan server 24 jam (juga offline)**, kunjungan hanya-lihat |
| Produksi | Sawah, kebun, peternakan, penggilingan, pabrik tahu/tempe, pengolahan daging, gudang, cold storage; siklus, biaya operasional, pajak lahan, offline maks. 7 hari game per hitung |
| Pasar | Etalase antar pemain (komisi 5%, ongkir Rp20/satuan, tiba +2 jam game, harga 30–300% NPC), kontrak pemasok dengan escrow, pasar NPC sebagai penyangga (beli harga dasar, jual 60%) |
| Mutu & resep | Mutu 0–100 per batch, kesegaran, resep sendiri (profil rasa 6 dimensi, 5 tingkat kecocokan), lisensi resep, minigame racik |
| Investasi | Saham basis poin (pemilik ≥ 51%), penawaran saham, kelompok usaha dengan kas, dividen harian |
| Persaingan | Reputasi 0–100, pengali pelanggan berdasarkan jumlah pesaing di lokasi yang sama, peringkat |
| Event dunia | Jadwal deterministik dari hash(ID room : hari) + event admin |
| Pasar lahan | Jual plot / plot+bangunan, 50–300% nilai buku, komisi 5% |
| Pegawai | Asisten Angkringan (masak otomatis), Asisten Promosi (tambahan pelanggan), Asisten Produksi (gudang, jual hampir basi, beli input); gaji per hari game |

## 3. Protokol realtime

### 3.1 HTTP (ringkas)

`/api/health`, `/api/rooms` (list/create), `/api/rooms/{id}/join`, `/api/rooms/{id}/ws` (upgrade),
`/api/admin/*` (hanya `ADMIN_UIDS`), `/api/sp-runner/*` (hanya dengan `SP_BOT_SECRET`, selain itu 404),
`/api/migrate/*` (hanya bila `MIGRATION_SECRET` dipasang, selain itu 404).

### 3.2 WebSocket

- Semua pesan JSON dengan field `t`; maks. **4 KB** per pesan client (Node: `maxPayload` 64 KB di lapisan soket).
- Identitas = identitas koneksi dari tiket; `uid`/`money` di isi pesan diabaikan.
- Heartbeat `{"t":"hb"}` tiap 25 detik → `{"t":"hb_ok"}` dijawab tanpa menyentuh logika room.
- **Batas laju**: token bucket 8 pesan/detik, cadangan 16. Di atas batas → `error rate_limited`; 20 pelanggaran → tutup 4008.
- Client → server: `hb`, `ping`, `status`, `move` (maks. 4×/detik), `resync`, `act` (semua aksi ekonomi),
  `stall`, `market`, `invest`, `staff`, `rank`, `settle` (tiap jam game, server batasi 1×/10 detik).
- Server → client: `welcome`, `player`, `pong`, `clock`, `world`, `plot`, `building`, `buildingGone`, `inv`,
  `wallet` (hanya ke pemilik), `stall`, `market`, `invest`, `staff`, `events`, `rank`, `result`, `error`.
- Kode tutup: 4000 keluar, 4001 diganti perangkat lain, 4003 ditolak, 4008 pelanggaran, 4011 room dipulihkan admin,
  1012 server restart (Node). Client menyambung ulang dengan jeda 1, 2, 4, 8, 16, 30 detik + acak 0–30%.

## 4. Bot Multiplayer

### 4.1 Tujuan & aturan main

- Membuat room terlihat hidup; bot = pemain biasa yang dimainkan server.
- **Tidak terlihat sebagai bot oleh pemain lain** (admin tetap tahu; badge "bot" hanya di panel admin).
  Username wajib seperti manusia (`/^[a-z][a-z0-9_.]{2,19}$/i`) dan **tidak boleh mengandung "bot"**.
  UID internal berawalan `bot_`.
- Perlakuan sama: lewat `RoomCore.accept` (masuk) dan `RoomCore.message` (aksi), validator + batas laju sama.
- Bot ikut dihitung di peringkat, persaingan, jumlah online.
- Admin memilih room. Room penuh → penugasan ditolak (409). Pemain asli masuk room penuh → satu bot dilepas
  (tidak dipindah otomatis ke room lain).

### 4.2 Siklus satu bot

```
Admin tambah bot (panel)                      ┌────────────── alarm room berbunyi ──────────────┐
  → D1/lobby: room_members + room_bots         │ runBots(): untuk setiap baris tabel `bots`     │
  → room: registerMember, modal awal (ledger   │  1. slot masih ada? tidak → keluar & hapus      │
    'admin_capital'), INSERT bots              │  2. dijeda admin? → akhiri sesi, lewati         │
  → ensureBotAlarm (alarm +1 detik)            │  3. dilarang / sesi habis → akhiri sesi         │
                                               │  4. offline & jadwal bilang online → startSession│
                                               │     (accept seperti pemain, diumumkan online)    │
                                               │  5. online & waktunya bertindak → act()          │
                                               │  6. alarm berikutnya = paling awal dari:         │
                                               │     next_tick / session_end / sesi berikutnya    │
                                               │     (min. 30 detik dari sekarang)                │
                                               └──────────────────────────────────────────────────┘
```

- **Satu alarm per room** melayani semua bot; bot yang jatuh tempo dalam jendela 30 detik ikut dijalankan
  (`BOT_ALARM_WINDOW_MS`).
- Saat offline: tidak ada alarm untuk bot itu, tidak ada biaya. Ekonomi bot tetap berjalan seperti pemain offline
  (penjualan 24 jam, produksi, gaji dihitung lazy).
- Status bot di tabel `bots`: `persona_json`, `state_json`, `session_end`, `next_tick`, `paused`, `memory_json`.
- Slot di lobby di-cache 5 menit; gagal baca lobby **tidak** menghapus bot (dianggap masih punya slot).
- Error di runner → alarm dijadwal ulang +5 menit (di Node juga ada coba ulang bertingkat 2^n detik, maks. 6×).

### 4.3 Jadwal online/offline (`bot/schedule.ts`)

- Zona WIB (UTC+7). Waktu bangun `wakeHour` → tidur `sleepHour` dibagi menjadi N slot
  (`sessionsPerDay`, atau `weekendSessions` pada Sabtu/Minggu). Satu sesi per slot, posisi acak di dalam slot.
- Panjang sesi = `sessionMinutes × (0,8–1,2)`, dipotong agar muat di slot & tidak melewati jam tidur.
- `skipDayChance`: peluang tidak main seharian.
- Deterministik dari `seed + hari` → panel admin bisa menampilkan jadwal hari ini & sesi berikutnya.
- Sesi berikutnya dicari sampai 14 hari ke depan; bila tidak ada → cek lagi besok.

### 4.4 Persona (`bot/persona.ts`)

Dibangkitkan dari seed (deterministik); template admin hanya menimpa sebagian sifat.

| Kelompok | Field | Nilai bawaan dari seed |
| --- | --- | --- |
| Jualan | `markup` | 0,90–1,25 × harga dasar |
| | `favorites` | 2 resep awal |
| | `restockBelow` / `batch` | 3–7 porsi / 4–8 porsi |
| | `spendShare` | 0,20–0,45 saldo per giliran untuk bahan |
| | `priceJitter` | 0–6% variasi harga harian per menu |
| Jadwal | `wakeHour` / `sleepHour` | 5–7 / 21–24 WIB |
| | `sessionsPerDay` / `weekendSessions` | 2–3 / ≥1 |
| | `sessionMinutes` | 25–60 menit |
| | `tickMinutes` / `tickJitter` | 2–4 menit / ±20–50% |
| | `skipDayChance` / `idleChance` | 0–15% / 5–25% (AFK satu giliran) |
| Strategi | `ambition` | 0,2–0,6 peluang berpikir strategis per giliran |
| | `risk` | 0,2–0,5 bagian saldo untuk investasi besar |
| | `interests` (8 bidang) | 0,2–1,0 bobot minat |
| | `maxPlots` / `maxOwnRecipes` / `maxLicenses` | 0–2 masing-masing |

- Batas yang boleh diubah admin satu sumber: `ADMIN_PERSONA_LIMITS` (`src/multiplayer/shared/admin.ts`),
  mis. `tickMinutes` 1–60, `sessionsPerDay` 0–12, `sessionMinutes` 5–600, `markup` 0,3–3, `batch` 1–100, favorit ≤ 6.
- `normalizePersona` melengkapi persona lama & memaksa `tickMinutes ≥ 2`, `sleepHour > wakeHour`.
- **59 template** di `src/multiplayer/shared/botTemplates.ts` (Pedagang, Pengusaha, Investor, Jadwal, Gaya main,
  Kehidupan sehari-hari: mahasiswa, pensiunan, shift malam, pemain akhir pekan, dll.).

### 4.5 Satu giliran (`act()` di `room/BotRunner.ts`)

1. Peluang `idleChance` → diam (AFK), tidak ada aksi.
2. `settleNow` angkringan, lalu baca keadaan yang **terlihat oleh bot sendiri** (stok, gudang, saldo, menu).
3. **Rutinitas jualan** (`bot/planner.ts`, maks. 14 aksi per giliran agar sisa 2 untuk strategi; batas server 16):
   - Untuk tiap resep favorit (yang sudah terbuka) + resep sendiri + resep berlisensi:
     - `setPrice` ke harga target = harga dasar × markup × faktor harian, dibulatkan Rp500, dalam `priceBounds`.
     - Stok < `restockBelow` → satu aksi `cook` (batch dibatasi `maxCook` server). Server memakai bahan gudang dulu,
       kekurangan dibeli dari NPC. Perkiraan biaya +30% (jaga-jaga event harga); di luar anggaran → dilewati.
4. **Satu langkah strategis** (`bot/strategy.ts`) dengan peluang `ambition`:
   - Bidang yang tidak sedang jeda diurutkan acak berbobot minat; maksimal 3 bidang dicoba.
   - Setiap bidang yang dicoba diberi jeda (×0,7–1,3): upgrade 2 j, move 24 j, recipe 6 j, land 3 j,
     market 1 j, shares 6 j, group 6 j, staff 4 j (waktu nyata).

| Bidang | Keputusan |
| --- | --- |
| upgrade | Upgrade angkringan termurah yang syaratnya terpenuhi & ≤ saldo × risk |
| move | Pindah bila pesaing ≥ 2 (atau 25% acak); biaya ≤ 15% saldo, sewa ≤ 1,5× sewa sekarang |
| recipe | Buat resep sendiri (resep dasar + 1 bahan berkecocokan `cocok`/`sangat_cocok`, saldo > Rp30.000); lisensi resep pemain lain dengan margin > 20%; bagikan resep privat (publik atau berlisensi 5%) |
| land | Saldo < Rp50.000 → tawarkan lahan (1,1× nilai buku); bangun di plot kosong (bangunan tanpa input diutamakan); naik level; beli penawaran lahan ≤ 1,05× nilai buku; beli plot kosong |
| market | Beli etalase lebih murah dari NPC; ambil kontrak yang bisa dipasok; pesan bahan lewat kontrak (escrow ≤ saldo × risk × 0,5); pajang barang berlebih (maks. 2 etalase) |
| shares | Beli 1% angkringan pemain lain / tawarkan 1–3% angkringan sendiri (pemilik tetap ≥ 51%) |
| group | Gabung/bentuk kelompok usaha, setor kas, ketua sesekali membagi kas |
| staff | Rekrut Asisten Angkringan (+ atur masak otomatis), Promosi, Produksi (bila punya bangunan); jeda saat uang menipis, berhentikan yang mogok |

5. Semua aksi dikirim sebagai `{t:'act', id:'b-<waktu36>-<i>', ...}` lewat `core.message` — jalur yang sama dengan pemain.
6. Satu `UPDATE bots` per giliran (status, ingatan, giliran berikutnya). Giliran berikutnya =
   `tickMinutes × (1 ± tickJitter)`, minimal 30 detik.
7. Bila server menutup koneksi bot (mis. pelanggaran) → sesi diakhiri & diumumkan offline.

### 4.6 Jatah tulis (`room/WriteMeter.ts`)

- Menghitung baris ditulis per hari UTC (total room & bagian bot).
- **Cloudflare**: bawaan `BOT_DAILY_WRITES` = 20.000, `ROOM_WRITE_GUARD` = 60.000. Terlampaui → semua bot offline
  sampai 00.00 UTC (07.00 WIB). Latar belakang: 10 bot dengan tick 1 menit pernah menghabiskan kuota 100.000 baris/hari.
- **VPS**: tidak ada batas kecuali kedua env diisi di `/etc/juragan-mp/env`.

### 4.7 Kontrol admin untuk bot

- Tambah bot ke room (username opsional / otomatis, template, modal awal 0–`ADMIN_MAX_STARTING_CAPITAL`),
  keluarkan (slot dilepas, data tetap), hapus (slot dilepas, progres direset, baris pemain & dompet dihapus,
  username bebas lagi), jeda/lanjutkan, ubah persona.
- **Storage bot** (`bot_library`): simpan bot sekali (username, persona, modal), pasang di banyak room dengan uid & username sama;
  `applyToRooms` memperbarui persona di semua room pemakai.
- Larangan & kick admin berlaku untuk bot seperti pemain. Semua tindakan tercatat di `admin_log` & `audit_log` room.

## 5. Bot Single Player

### 5.1 Arsitektur

```
Panel admin ──► Server MP (lobby: sp_bots) ◄── runner (VPS, user jbot) ──► Firestore (users, usernames, scores)
  tambah/jeda/persona/hapus       daftar bot ±tiap 1 menit             rekor (hanya bila naik)
                                  laporan ±tiap 5 menit / segera bila status berubah
```

- Server hanya pusat kendali; runner masuk `/api/sp-runner/*` dengan `SP_BOT_SECRET` (≥ 32 karakter; salah → 404).
- Runner (`tools/sp-bot/`) menjalankan **mesin game Single-player yang sama** (`GameContext`, `SalesSimulation`)
  tanpa layar. Save tiap bot di disk VPS (`data/sp_xxxxxxxxxxxx/`, tulis atomik .tmp → rename).
- UID bot 28 karakter acak seperti UID Firebase; menulis `users/{uid}`, `usernames/{nama}`, `scores/{uid}` lewat firebase-admin.
- Username 3–16 karakter, tanpa "bot"; bila sudah dipakai akun asli → varian dengan angka (maks. 5 percobaan), panel diperbarui.
- Maks. 50 bot per tambah, total maks. 500.

### 5.2 Persona SP (`src/multiplayer/shared/spBot.ts`)

| Field | Batas admin | Bawaan acak | Arti |
| --- | --- | --- | --- |
| `skill` | 0,2–0,9 | 0,3–0,7 | Ketepatan menebak pembeli & keputusan |
| `priceFactor` | 0,85–1,25 | 0,92–1,12 | Pengali harga jual |
| `stockBias` | 0,7–1,3 | 0,85–1,15 | Masak lebih banyak/sedikit |
| `upgradeAppetite` | 0–1 | 0,2–0,7 | Semangat upgrade |
| `cashReserve` | 0–2 jt | 50–400 rb | Uang disisakan sebelum upgrade |
| `wakeHour` / `sleepHour` | 5–12 / 20–26 | 6–9 / 22–24 | Jam bangun/tidur WIB (25 = 01.00) |
| `sessionsPerDay` | 1–4 | 1–3 | Diacak ±1 per hari |
| `sessionMinutes` | 15–150 | 25–84 | Rata-rata lama sesi |
| `dayPaceMinutes` | 4–15 | 5–9 | Menit nyata per hari permainan (manusia ±6) |
| `breakChance` | 0–0,6 | 0,1–0,35 | Rehat 2–15 menit antar hari |
| `restDaysPerWeek` | 0–4 | 0–2 | Hari libur |
| `maxDaysPerRealDay` | 2–40 | 6–15 | **Rem utama** agar tidak melesat di leaderboard |

11 template: acak, santai, pekerja kantoran, mahasiswa, pensiunan, ambisius, harga tinggi, murah meriah, pemula,
begadang, main seminggu sekali-dua.

### 5.3 Jadwal SP

Per hari WIB, dari seed: peluang libur `restDaysPerWeek/7`; jumlah sesi `sessionsPerDay ± 1` (1–5); bangun & tidur
bergeser ±45 menit; waktu bangun dibagi petak, satu sesi acak per petak (panjang 0,6–1,4 × rata-rata, maks. 90% petak).
Sesi yang melewati tengah malam tetap dihitung.

### 5.4 Satu hari permainan (`tools/sp-bot/brain.ts` → `playDay`)

1. **Upgrade** (peluang 25% + 50% × appetite): beli bila uang > biaya × margin + cadangan dan lolos uji skill.
2. **Harga**: harga normal × `priceFactor` × goyangan kecil; skill rendah → kadang salah pasang harga satu menu (±20%).
3. **Tebak pembeli**: hitung peluang kedatangan per menit seperti game, dikali galat Gauss (makin besar bila skill rendah)
   × `stockBias`. Makanan 1,5×/orang, minuman 0,8×/orang. Skill rendah → kadang lupa memasak satu menu.
4. **Belanja** bahan yang kurang (muat gudang; bila uang kurang, keranjang diperkecil bertahap).
5. **Masak** sesuai target.
6. **Jualan**: `SalesSimulation` yang sama dengan game (simulasi pembeli nyata), lalu tutup hari, simpan.

Runner (`runner.ts`): tiap putaran (`SP_BOT_TICK_MS`, bawaan 20 detik) setiap bot paling banyak memainkan **satu hari**
bila sedang dalam sesi, belum melewati `maxDaysPerRealDay`, dan jeda `dayPaceMinutes` (×0,7–1,3) + rehat sudah lewat.
Rekor (pendapatan sehari terbaik, uang puncak) hanya dikirim bila naik — tidak turun walau bot bangkrut lalu mulai baru.
Error per bot → dicatat, dicoba lagi 10 menit kemudian.

Ukuran: 30 hari permainan → skill 0,25 ≈ Rp0,6–0,8 jt pendapatan terbaik sehari; skill 0,9 ≈ Rp1,2–2,1 jt.
Beban: ±0,4 detik CPU per hari permainan; 100 bot × 15 hari ≈ 10 menit CPU/hari; memori < 300 MB.

### 5.5 Pemasangan runner

Node 20+, user `jbot`, kunci akun layanan Firebase di `/home/jbot/sp-bot/firebase-key.json` (chmod 600),
`npm run spbot:build` → salin `dist-sp-bot/`, isi `sp-bot.env` (`SP_BOT_API`, `SP_BOT_SECRET`,
`GOOGLE_APPLICATION_CREDENTIALS`, `SP_BOT_DATA`, `SP_BOT_TICK_MS`), uji `SP_BOT_DRY_RUN=1`, lalu systemd `sp-bot`
(`Restart=always`, `MemoryMax=1500M`, `ProtectSystem=strict`, hanya `data/` yang bisa ditulis).

## 6. Server di VPS

### 6.1 Pemetaan Cloudflare → VPS

| Cloudflare | VPS | Kode |
| --- | --- | --- |
| Worker `fetch` | `node:http` di `127.0.0.1:<PORT>` (bawaan 8787), publik via Nginx 443 | `src/node/main.ts` |
| D1 | `/var/lib/juragan-mp/lobby.sqlite` (better-sqlite3), migrasi otomatis saat start | `src/node/sqlite.ts` |
| Durable Object | `NodeRoom`: `rooms/<id>.sqlite` per room | `src/node/rooms.ts` |
| `transactionSync` | `RoomDb` (transaksi bersarang = SAVEPOINT) | `src/node/sqlite.ts` |
| Alarm DO | `setTimeout` + tabel `_host_alarm`, dimuat ulang saat start | `NodeRoom.setAlarm` |
| WebSocket Hibernation | paket `ws`, ping protokol tiap 30 dtk, buang koneksi mati | `main.ts` |
| Cron `17 3 * * *` | timer harian 03:17 UTC: hapus room arsip ≥ 7 hari | `scheduleCron` |
| PITR 30 hari | **tidak ada** → backup harian (03:47) disimpan 14 hari | `deploy/vps/backup.sh` |

Kode lobby (`LobbyApi`, `AdminApi`, `LobbyStore`) dan room (`RoomHost` → `RoomCore`) dipakai bersama kedua platform.

### 6.2 Proses & permintaan

- Satu proses Node melayani **semua** room (JavaScript satu-utas → urutan per room terjaga tanpa kunci).
- `HOST` wajib loopback; selain itu server menolak start.
- HTTP diubah ke `Request` Fetch API lalu ke `LobbyApi.handle` (sama dengan Worker). Body maks. 1 MB di lapisan Node
  (Nginx 64 KB, LobbyApi lebih kecil per rute). Timeout header 15 dtk, request 30 dtk.
- Upgrade WebSocket: `LobbyApi` memverifikasi tiket → `RoomManager.gateway().connect` → `NodeRoom.admit` (nonce sekali pakai)
  → `wss.handleUpgrade` → `NodeRoom.attach`. Soket yang buffer kirimnya > 4 MB diputus.
- Shutdown (SIGTERM): tolak permintaan baru (503), tutup semua room dengan kode 1012 (client menyambung ulang),
  tutup database, paksa keluar setelah 10 detik.

### 6.3 Jaringan & pengerasan (setup.sh)

- Hanya **Nginx 443/tcp** publik (TLS 1.2/1.3, tanpa HTTP/3/UDP). ufw `deny incoming`; terbuka hanya SSH & 443.
- Port 80 tertutup; dibuka sesaat oleh hook certbot untuk HTTP-01 (opsi `--keep-http` untuk redirect permanen).
- Nginx: `/api/` → aplikasi (header Upgrade/Connection untuk wss, timeout 120 dtk), `/admin/` → panel admin statis,
  selain itu 404. Log tanpa query string (tiket ada di URL WebSocket).
- systemd `juragan-mp`: user sistem tanpa shell, `SocketBindAllow=tcp:<PORT>` + `SocketBindDeny=any`,
  `ProtectSystem=strict`, `ProtectHome`, `Protect*`, tanpa capability, `LimitNOFILE=65536`, `Restart=on-failure` (3 dtk).

### 6.4 Konfigurasi `/etc/juragan-mp/env`

| Variabel | Nilai template | Catatan |
| --- | --- | --- |
| `HOST` / `PORT` / `PUBLIC_URL` / `DATA_DIR` | 127.0.0.1 / diisi setup | |
| `ENVIRONMENT` / `AUTH_MODE` | staging / firebase | |
| `FIREBASE_PROJECT_ID` | juragan-angkringan | |
| `ALLOWED_ORIGINS` | GitHub Pages, altana.my.id, localhost, IP LAN | CORS |
| `TIME_SCALE` | 96 | Hanya untuk room baru |
| `MAX_ACTIVE_ROOMS` | **5** | Batas room aktif se-server |
| `ADMIN_UIDS` | 1 uid | Akses `/api/admin/*` |
| `TICKET_SECRET` | acak 32 byte hex | Wajib ≥ 32 karakter |
| `SP_BOT_SECRET` | kosong | Kosong = runner SP ditolak |
| `BOT_DAILY_WRITES` / `ROOM_WRITE_GUARD` | dikomentari | Kosong = tanpa batas |

### 6.5 Rilis & migrasi

- `npm run build:node` → `juragan-mp-<versi>.tar.gz` berisi semua dependensi (binary better-sqlite3 x64/arm64).
- `juragan-mp-install <tar.gz>`: backup DB → ganti symlink `/opt/juragan-mp/current` → restart → cek `/api/health`
  30 detik → **rollback otomatis** ke rilis lama bila tidak sehat.
- Pindah dari Cloudflare: Worker `MigrationApi` (aktif hanya dengan `MIGRATION_SECRET`) → `export-cloudflare.mjs` →
  `juragan-mp-import [--replace]` (stop layanan, backup, bangun DB di folder sementara, data lama ke
  `pre-import-<waktu>/`, nyalakan lagi). Progres setelah ekspor terakhir tidak ikut.

## 7. Room di VPS

### 7.1 Siklus hidup

```
POST /api/rooms ─► lobby: INSERT rooms + anggota pemilik (cek 3/akun & MAX_ACTIVE_ROOMS)
                └► RoomManager.room(id) → file rooms/<id>.sqlite dibuat → RoomHost /init
                   (migrasi skema room, jangkar jam, meta). Gagal init → baris lobby dihapus.

Pemain join ─► lobby: anggota (+ lepas bot bila penuh) ─► tiket ─► WebSocket ─► NodeRoom.attach
           ─► RoomCore.accept (welcome, umumkan online, ensureBotAlarm, update online_count lobby)

Room menganggur ─► sweeper tiap 60 dtk: tanpa soket + tanpa alarm + diam > 15 menit
                   → dilepas dari memori (file tetap di disk; dimuat ulang saat diakses)

Admin arsip ─► status archived: semua pemain & bot diputus, alarm bot berhenti
Admin pulihkan ─► alarm bot dijadwal ulang (ensureBotAlarm), client ditutup 4011 lalu sambung ulang
Arsip ≥ 7 hari ─► timer 03:17 UTC menghapus permanen (lobby + file room; room_bots dihapus lebih dulu)
```

### 7.2 Alarm di Node

- Satu alarm per room, disimpan di `_host_alarm` agar bertahan restart. Saat server start, **semua file room dimuat**
  dan alarm yang tersimpan dijalankan paling lambat 5 detik kemudian (aturan lama "tunggu 00.00 UTC" tidak terbawa).
- `setTimeout` maks. ±24,8 hari; alarm lebih jauh dicek ulang.
- Seperti DO: alarm dihapus sebelum handler jalan; handler (`RoomHost.alarm` → `runBots`) boleh memasang yang baru.
  Error → coba ulang 2, 4, 8 … detik (maks. 5 menit, 6 kali).

### 7.3 Data per room

Satu file SQLite (WAL, `synchronous=NORMAL`) berisi seluruh tabel room: `meta`, `players`, `usage_daily`,
`audit_log`, `wallets`, `ledger`, `processed_actions`, `plots`, `buildings`, `stalls`, `stall_menu`, `stall_stock`,
`stall_days`, `inventory`, `owner_days`, `market_listings`, `shipments`, `contracts`, `own_recipes`,
`recipe_licenses`, `stall_shares`, `share_offers`, `dividends`, `biz_groups`, `group_members`, `admin_events`,
`bans`, pegawai, `bots`, `_host_alarm`. Migrasi berurutan di `ROOM_MIGRATIONS` (`src/room/schema.ts`).

## 8. Admin, keamanan, backup & operasional

- **Panel admin** (`tools/mp-admin`, juga disajikan di `/admin/`): buat/hapus/pulihkan room, saldo/plot/bangunan,
  kick & larangan, reset progres, event dunia, log admin, bot MP, storage bot, bot SP, info server (platform, uptime,
  backup terakhir). "Rewind" (PITR) mengembalikan 501 di VPS.
- **Anti-curang**: identitas dari tiket, nilai uang dari server, CHECK saldo ≥ 0, batas harga, batas laju pesan,
  idempotensi aksi, kapasitas di database.
- **Backup**: `juragan-mp-backup` (`sqlite3 .backup`) tiap 03:47, simpan 14 hari di `/var/backups/juragan-mp/`
  (VPS yang sama).
- **Perintah**: `journalctl -u juragan-mp -f`, `systemctl restart juragan-mp`, `sudoedit /etc/juragan-mp/env`,
  `juragan-mp-install`, `certbot renew --dry-run`, `ufw status verbose`, `ss -tulpn`.

## 9. Temuan & catatan evaluasi

Status umum: fitur lengkap dan teruji lokal (Vitest dengan SQLite asli, E2E dua klien), tetapi dokumen
README menyebut belum ada uji nyata di Cloudflare untuk alarm bot. Catatan di bawah adalah bahan diskusi,
diurutkan kira-kira dari dampak terbesar.

### 9.1 Kapasitas & performa VPS

1. **Satu proses, satu utas untuk semua room.** better-sqlite3 sinkron; satu giliran bot (settle + baca dunia +
   hingga 16 aksi dalam transaksi) memblokir event loop untuk semua room & semua pemain. Belum ada pengukuran
   latensi saat banyak room ber-bot sekaligus. Saran: uji beban (mis. 5 room × 25 anggota dengan 10–20 bot) dan
   catat waktu `runBots` per alarm.
2. **`MAX_ACTIVE_ROOMS=5`** di template VPS (bawaan kode 10). Room ke-6 ditolak `503 server_room_limit`.
   Pastikan angka ini disengaja.
3. **Semua file room dimuat saat start**, termasuk room tanpa alarm (sweeper baru melepasnya 15 menit kemudian).
   Aman untuk sedikit room, perlu diperhatikan bila jumlah room bertambah.
4. **Tanpa jatah tulis di VPS** secara bawaan: persona dengan `tickMinutes` kecil dan banyak bot bisa
   membesarkan database & ledger tanpa rem. Pertimbangkan batas longgar (mis. `BOT_DAILY_WRITES=200000`).

### 9.2 Ketahanan data

5. **Backup di VPS yang sama** → bila VPS/disk hilang, backup ikut hilang. Perlu salinan berkala ke luar.
6. **`synchronous=NORMAL`**: mati listrik mendadak bisa menghilangkan beberapa transaksi terakhir.
7. **Tidak ada PITR** di VPS; pemulihan hanya ke titik backup harian (kehilangan hingga ±24 jam).

### 9.3 Bot Multiplayer

8. **Keacakan saat giliran tidak ber-seed.** `act()` memakai `Math.random` untuk AFK, jeda, dan pilihan strategi.
   Jadwal & persona deterministik, tetapi perilaku per giliran tidak bisa diulang persis untuk debugging.
9. **Bot sengaja tidak bisa dibedakan dari manusia** oleh pemain lain dan ikut peringkat. Ini keputusan produk;
   pertimbangkan dampaknya pada kepercayaan pemain dan kebijakan toko aplikasi/platform bila diketahui pemain.
10. **Pelepasan slot bot** selalu mengambil bot yang paling lama ditugaskan dan tidak memindahkannya ke room lain;
    admin harus menugaskan ulang manual.
11. **Bot yang dihapus masih tampil** di daftar pemain client yang sedang online sampai mereka masuk ulang
    (protokol belum punya pesan "pemain dihapus").
12. **Keunikan username** bot hanya dicek terhadap `mp_profiles`, bukan seluruh Firestore.
13. **Ekonomi**: catatan M18 — menjual hasil olahan ke NPC sedikit rugi (siklus tempe Rp15.000 → Rp14.400);
    strategi bot `market` menjual kelebihan barang, perlu dicek apakah bot rugi karena ini.
14. Sesekali `storage_full` di tengah giliran (aman, tanpa sanksi, tetapi tercatat sebagai aksi gagal).

### 9.4 Bot Single Player

15. **Rekor masuk leaderboard yang sama dengan pemain asli** dan bot tidak ditandai. Rem satu-satunya adalah
    `maxDaysPerRealDay` & skill. Bot skill tinggi (0,9) bisa mencapai Rp1,2–2,1 jt/hari terbaik — bandingkan dengan
    sebaran skor pemain asli sebelum menambah banyak bot.
16. Runner memproses bot **berurutan** dalam satu putaran; dengan ratusan bot, satu putaran bisa lebih lama dari
    `SP_BOT_TICK_MS`. Belum ada pengukuran untuk 500 bot.
17. Runner bergantung pada server MP (`SP_BOT_API`) dan Firestore; setelah pindah ke VPS, `SP_BOT_API` harus
    diarahkan ke domain VPS dan `SP_BOT_SECRET` disalin ke `/etc/juragan-mp/env`.
18. Kunci akun layanan Firebase di disk VPS memberi akses tulis Firestore penuh; jaga izin file & akses SSH.

### 9.5 Konfigurasi & dokumentasi

19. Template env berisi `ALLOWED_ORIGINS` dengan alamat LAN & localhost, dan `ENVIRONMENT=staging`. Untuk produksi
    sebaiknya dipersempit.
20. Dokumen lama belum seragam: `README.md` masih menyebut "belum di-deploy", `ARCHITECTURE.md` K1 menolak
    "server Node.js sendiri" padahal versi VPS kini ada, `DATABASE.md` masih menandai investasi sebagai desain.
21. `BOT.md` menyebut 57 template; kode saat ini berisi 59.

## 10. Peta file

| Bagian | File |
| --- | --- |
| Aturan bersama | `src/multiplayer/shared/config.ts`, `worldClock.ts`, `protocol.ts`, `admin.ts`, `botTemplates.ts`, `spBot.ts` |
| Client | `src/multiplayer/client/MpApi.ts`, `RoomConnection.ts`, `src/ui/multiplayer/MultiplayerScreen.ts` |
| Lobby | `server/multiplayer/src/api/LobbyApi.ts`, `AdminApi.ts`, `SpBotApi.ts`, `MigrationApi.ts`, `lobby/LobbyStore.ts` |
| Room | `server/multiplayer/src/room/RoomHost.ts`, `RoomCore.ts`, `RoomAdmin.ts`, `schema.ts`, `WriteMeter.ts`, `*Store.ts` |
| Bot MP | `server/multiplayer/src/bot/persona.ts`, `schedule.ts`, `planner.ts`, `strategy.ts`, `room/BotRunner.ts` |
| Bot SP | `tools/sp-bot/main.ts`, `runner.ts`, `brain.ts`, `deploy/sp-bot.service`, `deploy/sp-bot.env.example` |
| VPS | `server/multiplayer/src/node/main.ts`, `rooms.ts`, `sqlite.ts`, `migrate.ts`, `import.ts`, `deploy/vps/*.sh`, `deploy/vps/env.example` |
| Cloudflare | `server/multiplayer/src/index.ts`, `room/RoomDO.ts`, `wrangler.toml` |
| Migrasi lobby | `server/multiplayer/migrations/0001_init.sql` … `0005_sp_bots.sql` |
| Tes | `tests/multiplayer/*.test.ts` (termasuk `bot*.test.ts`, `node-server.test.ts`, `sp-bot-api.test.ts`), `tests/sp-bot.test.ts` |
| Dokumen asal | `docs/multiplayer/*.md` (README, ARCHITECTURE, BOT, SP_BOT, VPS_DEPLOYMENT, WEBSOCKET, TIME_SYSTEM, ECONOMY, DATABASE, SECURITY, ADMIN) |
