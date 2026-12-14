# Global Bot Activity Manager (GBAM)

Satu pusat yang memutuskan dan menjaga apa yang sedang dilakukan setiap bot: **istirahat**, **main single player**,
atau **main multiplayer di satu room**. Berjalan di server VPS (Node + SQLite). Server Cloudflare tidak memakainya
(bot tetap berperilaku lama di sana).

Aturan mutlak: **satu bot = paling banyak satu aktivitas permainan aktif secara global**, di semua proses, timer room,
dan room. Aturan ini dijaga database (`lobby.sqlite`), bukan memori proses dan bukan WebSocket.

## 1. Sebelum dan sesudah

| | Sebelum | Sesudah (GBAM) |
|---|---|---|
| Siapa yang memutuskan bot online | Setiap room sendiri-sendiri (alarm room + `sessionAt(persona)`); runner SP sendiri (`spSessionAt`) | Satu scheduler pusat (`BotActivityManager`) |
| Bot SP & MP | Dua dunia terpisah; bot yang sama bisa online di beberapa room sekaligus, dan SP berjalan tanpa tahu MP | Satu identitas (`bot_identities`) dan satu baris status (`bot_global_activity`) per bot |
| Pindah room | Tidak ada (admin memasukkan bot ke room) | Bot memilih room sendiri: room keanggotaan atau room baru yang masih ada slot, tanpa password |
| Kebenaran status | Memori room / laporan runner | Baris registry + lease + `session_id`, diubah hanya dengan `UPDATE … WHERE` bersyarat |
| Crash | Status di memori hilang | Lease kedaluwarsa + rekonsiliasi saat start |

Yang **tidak** berubah: strategi & persona bot di room (`BotStrategy`, `BotPlanner`, jalur perintah yang sama dengan
pemain), `GameContext`/simulasi penjualan SP, save lokal runner, leaderboard Firestore, `maxDaysPerRealDay`, persona &
jadwal SP, ekonomi game, kontrol admin yang sudah ada.

## 2. Arsitektur

```
                         lobby.sqlite (satu-satunya sumber kebenaran aktivitas)
        ┌───────────────────────────────────────────────────────────────────────────┐
        │ bot_identities      bot_global_activity        bot_activity_log  ..._stats │
        │ (bot_id, mp_uid,    (mode, status, room,       (event terstruktur, 14 hari)│
        │  sp_id, life_json,   session_id, owner,                                     │
        │  paused)             lease, rencana, riwayat)                               │
        └───────────▲───────────────────▲──────────────────────────▲─────────────────┘
                    │ UPDATE bersyarat  │ renew / release           │ start / renew / release
                    │                   │ (outbox room)             │ (HTTP, owner sp:<runnerId>)
   ┌────────────────┴────────┐   ┌──────┴─────────────────┐   ┌─────┴──────────────────────┐
   │ BotActivityManager      │   │ Room terkelola          │   │ Runner SP (proses lain,    │
   │ (scheduler pusat, 1×/   │──▶│ (RoomHost + BotRunner)  │   │ tools/sp-bot, user jbot)   │
   │  menit) + DecisionEngine│   │ hanya MENJALANKAN sesi  │   │ playDay() hanya dengan     │
   │  src/bot/activity/*     │   │ yang diberi scheduler   │   │ lease SP yang sah          │
   └────────────▲────────────┘   └─────────────────────────┘   └────────────────────────────┘
                │ overview / stop / pause / preferensi
          Panel admin (tools/mp-admin, "Aktivitas bot") → /api/admin/bot-activity…
```

### Relasi modul

```
src/multiplayer/shared/botLife.ts        persona kehidupan (9 preferensi, arketipe), tipe data admin
        ▲                ▲                         ▲
        │                │                         │
server/multiplayer/src/bot/activity/
  decision.ts   (murni) decide(ctx) → START | CONTINUE | SWITCH_ROOM | END | WAIT
  registry.ts   BotActivityStore: claim / start / renew / release / transfer / requestEnd + log & statistik
  manager.ts    BotActivityManager: tick, context(), execute, expireStale, reconcile, admin
        │                         │
        ▼                         ▼
  node/rooms.ts directory()  ─▶ room/RoomHost.ts startBotSession / endBotSession / flushBotOutbox / renewLeases
                                    └▶ room/BotRunner.ts startManagedSession / endManagedSession / runBots(managed)
  api/AdminApi.ts   /api/admin/bot-activity…
  api/SpBotApi.ts   /api/sp-runner/bots (+activity), /api/sp-runner/activity
  node/main.ts      membuat store + manager, reconcile saat start, menjalankan scheduler
tools/sp-bot/runner.ts   syncLeases(), lease per bot, penanda `playing`
tools/mp-admin/main.ts   lembar "Aktivitas bot"
```

## 3. Registry & lock

Tabel (migrasi `0006_bot_global_activity.sql`, hanya menambah; data lama tidak diubah):

- `bot_identities` — satu bot global. `mp_uid` (bot multiplayer) dan/atau `sp_id` (bot single player), `life_json`
  (preferensi), `paused`. Diisi otomatis dari `bot_library`, `room_bots`, dan `sp_bots` (backfill saat migrasi,
  lalu sinkron tiap 5 menit). Bot SP & MP yang terpisah bisa **digabung** (`POST /api/admin/bot-activity/link`) atau
  diberi mode baru (`provision`).
- `bot_global_activity` — status sekarang: `activity_mode` (`IDLE | SINGLE_PLAYER | MULTIPLAYER`),
  `activity_status` (`idle | pending | active`), `active_room_id`, `session_id` (UNIQUE), `owner`,
  `session_started_at`, `session_expires_at` (lease), `planned_end`, `end_requested_at`, riwayat sesi terakhir
  (`last_*`), jadwal keputusan (`next_decision_at`, `next_plan_json`, `last_reason`), `version`.
  CHECK di skema: IDLE ⇔ tanpa sesi; MULTIPLAYER ⇔ ada room; SINGLE_PLAYER ⇒ tanpa room.
- `bot_activity_log` — event terstruktur (lihat §8). `bot_activity_stats` — penghitung.

Operasi (semuanya **satu pernyataan SQL bersyarat**, tidak ada pola "baca → cek di JS → tulis"):

| Operasi | Syarat di `WHERE` | Dipakai oleh |
|---|---|---|
| `claim` | `activity_mode = 'IDLE'` dan identitas tidak dijeda | scheduler |
| `start` (pending → active) | `session_id` cocok, lease belum lewat, owner cocok atau owner `…:*` | room / runner |
| `renew` | `session_id` cocok, lease belum lewat, owner cocok | room (alarm) / runner |
| `release` | `session_id` cocok (+ opsional `owner`, `onlyExpired`) | scheduler, room, runner |
| `transfer` (pindah room) | `session_id` lama cocok, MULTIPLAYER, lease belum lewat | scheduler |

Akibatnya: proses lama yang lease-nya sudah habis **tidak bisa** melepas, memperpanjang, atau memulai sesi milik
pemilik baru, karena `session_id`-nya sudah tidak ada. Dua proses yang berebut bot yang sama: tepat satu `UPDATE`
yang mengubah baris (SQLite mengunci tulis; `busy_timeout` 5 detik).

Lease: multiplayer 15 menit (diperpanjang alarm room), single player 10 menit (diperpanjang runner saat sisa < 60%).

## 4. Alur keputusan

Scheduler berputar **sekali per menit** (`BOT_ACTIVITY_TICK_MS`). Tidak ada loop per detik. Setiap putaran:

1. sinkron identitas (tiap 5 menit), rekonsiliasi room ↔ registry (tiap 10 menit);
2. bersihkan lease yang kedaluwarsa (`expireStale`);
3. ambil bot yang **jatuh tempo** (`next_decision_at <= now`, maks. 100 per putaran) dan putuskan;
4. pangkas log lebih tua dari 14 hari (sekali sehari).

```
                        ┌──────────── bot jatuh tempo ────────────┐
                        ▼                                          │
                   dijeda admin? ──ya──▶ akhiri sesi / tunggu 24 j │
                        │ tidak                                    │
               ┌────────┴─────────┐                                │
             IDLE              AKTIF (SP / MP)                     │
               │                  │                                │
   di luar jadwal? → WAIT     jadwal habis / batas harian SP → END │
   masih istirahat? → WAIT    masih betah? → CONTINUE (+10–40 mnt) │
   melewatkan waktu luang?    ingin ganti? → SWITCH_ROOM atau      │
     (activityFrequency)        END lalu mode lain (rencana)       │
     → WAIT                   selain itu → END + istirahat         │
   pilih SP vs MP (bobot                                           │
     persona) + pilih room                                         │
     → START  ─────────────────────────────────────────────────────┘
```

Masukan keputusan (`DecisionContext`): persona kehidupan, jadwal (gabungan jendela `spSessionAt` dan `sessionAt` yang
sudah ada: bot tetap tidur & libur seperti sebelumnya), sesi terakhir (mode, room, lama, alasan berakhir), batas harian
SP (laporan runner + alasan rilis terakhir), daftar room aktif (anggota, online, bot aktif per room, password,
riwayat kunjungan 30 hari), keanggotaan bot, dan rencana dari keputusan sebelumnya.

**Pemilihan room:** room diarsipkan, room tempat bot dijeda, dan room yang sudah berisi `maxBotsPerRoom` bot aktif
dilewati. Room baru (bukan keanggotaan) hanya bila bot boleh menjelajah (punya storage bot), keanggotaannya belum 4,
**tanpa password** (bot tidak tahu password), dan masih menyisakan 1 slot untuk pemain asli. Skor memperhitungkan
`socialPreference` (pemain asli online), `competitionPreference` (keramaian), `roomExplorationPreference` (room
baru / jarang dikunjungi), dan keakraban (kunjungan). Pilihan acak berbobot skor².

**Deterministik:** pengacak = `lifeRng(hash(bot_id : menit))`. Seed dicatat di `BOT_DECISION.detail.seed`, jadi
keputusan bisa dihitung ulang persis saat debugging.

### Persona kehidupan

`src/multiplayer/shared/botLife.ts`. Sembilan preferensi 0..1: `singlePlayerPreference`, `multiplayerPreference`,
`socialPreference`, `competitionPreference`, `activityFrequency`, `restPreference`, `sessionDurationPreference`,
`roomExplorationPreference`, `modeSwitchPreference`. Nilai awal dari arketipe yang dipilih acak (berbobot) dari seed
bot: **solo, sosial, kasual, kompetitif, penjelajah, seimbang**. Menambah arketipe = menambah satu entri di
`BOT_LIFE_ARCHETYPES` (rentang per preferensi + bobot). Admin bisa mengganti arketipe atau nilai per bot.

## 5. Ganti mode & pindah room

- **MP → istirahat/SP:** room membuat bot offline dulu (`endSession`), baru kunci dilepas. Rencana berikutnya
  disimpan di `next_plan_json`; keputusan berikutnya langsung memakai rencana itu.
- **SP → MP:** scheduler **tidak memutus runner** di tengah hari permainan. Sesi ditandai `end_requested_at`;
  runner melihatnya pada perpanjangan/daftar berikutnya, menyelesaikan hari yang sedang berjalan, lalu melepas
  (`requested` → dicatat `switch`). Bila runner mati, lease habis dan dibersihkan. Sesi SP yang belum diambil runner
  (`pending`, owner `sp:*`) langsung dilepas.
- **Pindah room A → B:** (1) slot room B dipastikan (bila room baru), (2) bot offline di A, (3) kunci global
  **dialihkan** ke B dengan satu `UPDATE … WHERE session_id = lama` (status pending), (4) bot online di B, lalu
  `start`. Tidak ada celah IDLE yang bisa direbut proses lain, dan tidak pernah ada dua sesi. Gagal di (4) → bot
  offline di B, kunci dilepas, bot istirahat.
- Bot yang sedang aktif **tidak pernah dipindah paksa**: pindah room hanya lewat keputusan bot itu sendiri saat
  jatuh tempo, atau tindakan admin.

## 6. Integrasi

### Multiplayer (room terkelola)

`RoomPlatform.activity` terisi → room berjalan dalam **mode terkelola**:

- `runBots(..., managed)`: room **tidak pernah** memulai sesi sendiri. Bot online tanpa `global_session`, atau
  dengan sesi yang tidak ada di registry, dibuat offline pada alarm berikutnya.
- Scheduler → `startBotSession(uid, sessionId, hardEnd)` (dipanggil sesudah `claim`, sebelum `start`). Bot hanya
  online bila punya baris bot di room, room tidak diarsipkan, bot tidak dijeda/dilarang.
- Alarm room memperpanjang lease bot yang online; lease hilang → bot keluar.
- Sesi yang berakhir di room (batas `hardEnd`, kick, larangan, jeda, arsip, bot dikeluarkan/dihapus) masuk
  **outbox** (`bots.global_session` dengan `session_end = 0`) dan dilepas di registry (`room_ended`). Gagal menulis
  registry → dicoba lagi alarm berikutnya.
- Masuk room baru: `joinBot` = slot lobby (`assignBot`, kapasitas dijaga database seperti pemain biasa) + `bot/add`
  dengan persona & modal dari storage bot. Bila baris bot sudah ada, `bot/add` dilewati (modal tidak di-reset).
- Pemain asli yang masuk room penuh tetap bisa menggusur slot bot seperti sebelumnya; sesi bot itu berakhir lewat outbox.

### Single player (runner)

- `GET /api/sp-runner/bots` menambah `gbam`, `leaseMs`, dan `activity` per bot. Runner dalam **mode terkelola** bila
  setiap bot membawa `activity`; tanpa itu (server lama/Cloudflare) runner memakai jadwalnya sendiri seperti dulu.
- Setiap putaran runner mengirim **satu** `POST /api/sp-runner/activity` berisi `start` (sesi pending / milik runner
  ini), `renew` (lease sisa < 60%), `release` (antrean). Owner = `sp:<SP_BOT_RUNNER_ID>` (default hostname).
- `playDay()` hanya bila: lease dipegang, sisa lease ≥ 90 detik, tidak diminta berhenti, sebelum `planned_end`,
  belum mencapai `maxDaysPerRealDay`, dan sudah waktunya (`nextPlayAt`).
- Dilepas saat: rencana akhir tercapai (`planned`), diminta berhenti (`requested`/`switch`), batas harian
  (`daily_limit`), dijeda (`paused`), dihapus (`deleting`), error (`error`), runner berhenti (`shutdown`).
- **Tidak bermain dua kali:** penanda `memory.playing = {day, at}` ditulis sebelum `playDay` dan dihapus sesudahnya.
  Bila runner mati di tengah, saat jalan lagi hari yang sudah tersimpan (save maju / bangkrut) dihitung, bukan
  dimainkan ulang. Restart dengan id runner yang sama melanjutkan lease yang sama (`start` idempotent untuk owner yang
  sama); runner lain ditolak sampai lease habis.
- **Runner lama** (tanpa header `X-SP-Runner-Gbam: 1`) di server GBAM melihat semua bot **dijeda**, jadi tidak bisa
  melanggar eksklusivitas walau belum diperbarui.
- Laporan runner menambah aktivitas `multiplayer` (bot sedang di room).

## 7. Crash & pemulihan

| Kejadian | Penanganan |
|---|---|
| Server MP restart dalam masa lease | Saat start: `reconcile()` sebelum menerima koneksi. Sesi yang masih sah dan online tetap berjalan. |
| Server MP mati lama | Lease habis → `expireStale`: bot dibuat offline di room, kunci dilepas (`BOT_SESSION_EXPIRED` + `BOT_SESSION_RECOVERED`). |
| Bot online di room tanpa lease sah (sisa sistem lama / registry sudah dilepas) | Rekonsiliasi & alarm room membuatnya offline (`room_without_valid_lease`). |
| Registry MP tetapi room tidak menampilkan bot online (file room dipulihkan dsb.) | Dilepas setelah ≥ 2 menit tidak disentuh (`lease_without_room_session`). Room yang dirujuk registry dimuat dulu supaya "tidak online" berarti benar-benar tidak online. |
| Runner SP mati | Lease 10 menit habis → dibersihkan. Runner yang hidup lagi dengan lease lama ditolak perpanjangannya dan berhenti bermain. |
| Runner SP mati di tengah `playDay` | Penanda `playing` (lihat §6). |
| Penulisan registry gagal saat room mengakhiri sesi | Outbox room dicoba lagi tiap alarm; lease menjaga keamanan sementara. |

## 8. Log terstruktur

Setiap event ditulis satu baris JSON ke stdout (journald) dan ke `bot_activity_log`:
`BOT_DECISION`, `BOT_ACTIVITY_CLAIMED`, `BOT_ACTIVITY_REJECTED`, `BOT_SP_STARTED`, `BOT_MP_JOINED`, `BOT_MP_LEFT`,
`BOT_MODE_SWITCH`, `BOT_ROOM_SWITCH`, `BOT_ACTIVITY_RELEASED`, `BOT_SESSION_RECOVERED`, `BOT_SESSION_EXPIRED`,
`BOT_ADMIN`.

Keputusan "tunggu/istirahat" **tidak** dicatat (hanya disimpan di baris status: `last_reason`, `next_decision_at`),
supaya SQLite tidak dibanjiri. Uji 120 bot × 24 jam: ±25 baris log per bot per hari; retensi 14 hari.

```
journalctl -u juragan-mp -o cat | grep '"event":"BOT_' | jq -c '{ts,event,botId,mode,roomId,reason}'
```

## 9. Panel admin

Tombol **Aktivitas bot** di bilah atas (`tools/mp-admin`):

- statistik: total, istirahat, single player, multiplayer, dijeda; bot per room; penghitung sesi SP/MP, pindah room,
  ganti mode, klaim ditolak, lease habis/dipulihkan; waktu putaran scheduler terakhir;
- daftar bot (saring per mode): mode, room, mulai & durasi, rencana selesai, status lock & pemilik lease, aktivitas
  sebelumnya, keputusan berikutnya, alasan terakhir, preferensi SP/MP;
- tindakan: **Hentikan**, **Jeda / Lanjutkan**, **Preferensi…** (arketipe & 9 nilai), **Riwayat** (100 event terakhir),
  **Izinkan multiplayer / single player** (memberi bot mode yang belum dimiliki);
- semua tindakan tercatat di log admin (`bot_activity_*`, `bot_autojoin`).

Kontrol lama (storage bot, bot per room, bot single player) tetap ada. Menjeda bot di room atau bot SP tetap bekerja
(room/runner mengakhiri sesi dan melepas kunci).

API (`/api/admin`, hanya admin): `GET /bot-activity`, `POST /bot-activity/link {spId, mpUid}`,
`GET /bot-activity/:botId/history`, `POST /bot-activity/:botId/stop`, `POST /bot-activity/:botId/pause {paused}`,
`POST /bot-activity/:botId/life {patch}`, `POST /bot-activity/:botId/provision {mode: "mp"|"sp"}`.

## 10. Perubahan database & konfigurasi

- Lobby: migrasi `0006_bot_global_activity.sql` (4 tabel baru + backfill). Tidak ada tabel/kolom lama yang diubah
  atau dihapus. Berjalan otomatis saat server VPS start (dan ikut `wrangler d1 migrations apply` di Cloudflare, tanpa
  efek: tabelnya tidak dipakai di sana).
- Room: schema v18 `ALTER TABLE bots ADD COLUMN global_session TEXT` (otomatis saat room dimuat).
- Env server VPS (`/etc/juragan-mp/env`, semua **opsional**, default aman):
  - `BOT_ACTIVITY_MANAGER` — default aktif; `off` = perilaku lama (jadwal per room). Untuk darurat saja.
  - `BOT_ACTIVITY_TICK_MS` — jeda putaran scheduler (default 60000, minimal 10000).
  - `BOT_ACTIVITY_MAX_BOTS_PER_ROOM` — maks. bot aktif bersamaan per room (default 8).
- Env runner SP (`sp-bot.env`, opsional): `SP_BOT_RUNNER_ID` — pemilik lease (default hostname; harus stabil antar
  restart). `SP_BOT_API` harus menunjuk server VPS agar GBAM berlaku untuk SP.
- Tidak ada perubahan Nginx, systemd, port, atau pengguna.

**Saat pertama kali dipasang:** bot yang sedang online menurut sistem lama akan dibuat offline sekali oleh room
(tidak punya sesi global), lalu scheduler mulai memutuskan dari nol dalam beberapa menit. Runner SP lama berhenti
bermain sampai diperbarui ke `sp-bot 1.2`.

## 11. Beban VPS

- Satu `setInterval` per menit (`unref`). Per putaran: beberapa query berindeks + keputusan hanya untuk bot jatuh tempo
  (rata-rata ±1,7 keputusan per menit untuk 120 bot; maks. 100 per putaran).
- Uji 120 bot selama 24 jam simulasi (1.440 putaran, room tiruan): ±3 detik total di laptop/CI (±2 ms per putaran).
- Room: alarm yang sudah ada ditambah satu baca registry per alarm. Runner SP: satu permintaan HTTP tambahan per
  putaran, hanya bila ada lease yang perlu diambil/diperpanjang/dilepas.

## 12. Pengujian

`tests/multiplayer/bot-activity.test.ts` (SQLite asli lewat `node:sqlite`, migrasi D1 asli) dan
`tests/multiplayer/bot-activity-node.test.ts` (better-sqlite3, `RoomManager` dengan room terkelola, **beberapa proses
Node** berebut `lobby.sqlite` yang sama). Skenario: A eksklusivitas SP, B eksklusivitas MP, C pindah room (urutan
keluar-dulu, gagal di tengah), D transisi SP↔MP, E balapan antarproses (SP vs SP vs room A vs room B; dua runner
berebut sesi pending), F pemulihan crash server & runner (termasuk mati di tengah `playDay`), G lease kedaluwarsa,
H 120 bot × 24 jam (invarian diperiksa setiap menit).

```
npm --prefix server/multiplayer install   # sekali, untuk tes server VPS
npx vitest run tests/multiplayer/bot-activity.test.ts tests/multiplayer/bot-activity-node.test.ts
```

## 13. Batasan yang diketahui

- GBAM hanya di server VPS. Bila runner SP diarahkan ke Worker Cloudflare, SP & MP tidak saling tahu (seperti dulu).
- Bot SP murni (tanpa storage bot) tidak masuk multiplayer sampai admin memberi mode MP (`provision` / `link`), dan
  sebaliknya. Ini disengaja: tidak ada akun yang dibuat diam-diam.
- Satu scheduler per `lobby.sqlite` (satu proses server VPS, seperti sekarang). Klaim tetap aman bila beberapa proses
  menulis registry bersamaan (diuji), tetapi menjalankan dua server pada folder data yang sama tidak didukung.
- `BOT_ACTIVITY_MANAGER=off` setelah pernah aktif: room kembali ke jadwal lama; baris registry dibiarkan (lease habis
  sendiri). Menyalakannya lagi aman: rekonsiliasi saat start membersihkan sisa.
