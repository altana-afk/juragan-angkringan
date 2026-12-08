# Database Multiplayer

Ada **dua jenis database** (alasan di `ARCHITECTURE.md` K3–K4):

1. **D1 global** (`juragan_mp_*`) — data lintas room. Satu database untuk seluruh server.
2. **SQLite per room** — milik Durable Object setiap room. Saldo, inventaris, bangunan, transaksi room itu
   hanya ada di database room itu, sehingga tidak mungkin tercampur dengan room lain.

Semua waktu disimpan sebagai **milidetik epoch jam server** (`INTEGER`). Waktu dunia game (`game_ms`)
disimpan terpisah bila diperlukan (lihat `TIME_SYSTEM.md`).

## 1. Status tabel

| Tabel | Database | Status |
| --- | --- | --- |
| `mp_profiles`, `rooms`, `room_members`, `join_failures`, `audit_log` | D1 | ✅ M1 (migrasi `0001_init.sql`) |
| `meta`, `players`, `usage_daily`, `audit_log` | SQLite room | ✅ M1 (migrasi room v1, `src/room/schema.ts`) |
| `wallets`, `ledger`, `processed_actions`, `plots`, `buildings` | SQLite room | ✅ M2 (migrasi room v2) |
| `stalls`, `stall_menu`, `stall_stock`, `stall_days` | SQLite room | ✅ M3 (migrasi room v3) — lihat `WORLD-ARCHITECTURE.md` §9 |
| `inventory`, `owner_days`, `owner_upkeep` + kolom `buildings.running/halt/cycle_start_game_ms` | SQLite room | ✅ M4 (migrasi room v4, aman untuk room lama) — lihat `ECONOMY.md` §5 |
| `market_listings`, `shipments`, `contracts` | SQLite room | ✅ M5 (migrasi room v5) — lihat `ECONOMY.md` §2 & §7 |
| `own_recipes` + kolom `quality`, `made_game_ms` di `inventory`, `shipments`, `market_listings`, `stall_stock` | SQLite room | ✅ M6 (migrasi room v7; data lama mutu 50, tidak menurun karena umur) |
| `stalls.unlocked` (v8), `own_recipes.share/fee` + `recipe_licenses` (v9) | SQLite room | ✅ M6 lanjutan: resep terbuka tetap, lisensi resep |
| Investasi, kompetisi, event | SQLite room | 📝 Desain (M7+), belum dibuat |

## 2. ERD lengkap (M1 + rencana M2–M8)

Baris bertanda `(M1)` sudah ada; lainnya rancangan dan dapat berubah saat milestone terkait dikerjakan.

```mermaid
erDiagram
  MP_PROFILES ||--o{ ROOMS : "memiliki (owner_uid)"
  MP_PROFILES ||--o{ ROOM_MEMBERS : "anggota"
  ROOMS ||--o{ ROOM_MEMBERS : "berisi"
  ROOMS ||--|| ROOM_DB : "1 room = 1 SQLite DO"

  MP_PROFILES { text uid PK "(M1)" text username "(M1)" int last_room_id "(M1)" }
  ROOMS { text id PK "(M1)" text owner_uid FK "(M1)" text password_hash "(M1)" int capacity "(M1)" int member_count "(M1)" int online_count "(M1)" real time_scale "(M1)" }
  ROOM_MEMBERS { text room_id PK "(M1)" text uid PK "(M1)" text role "(M1)" }

  ROOM_DB ||--o{ PLAYERS : ""
  PLAYERS { text uid PK "(M1)" text username "(M1)" int joined_at "(M1)" real pos_x "(M1)" int balance "M2" }
  PLAYERS ||--o{ LEDGER : "mutasi saldo (M2)"
  PLAYERS ||--o{ BUSINESSES : "memiliki (M2)"
  BUSINESSES ||--o| STALLS : "angkringan (M2)"
  BUSINESSES ||--o| BUILDINGS : "industri (M4)"
  LAND_PLOTS ||--o| BUILDINGS : "di atas lahan (M4)"
  BUSINESSES ||--o{ INVENTORY_BATCHES : "gudang (M2)"
  INVENTORY_BATCHES }o--|| ITEMS : "katalog"
  PLAYERS ||--o{ RECIPES : "resep sendiri (M3)"
  RECIPES ||--o{ RECIPE_INGREDIENTS : "(M3)"
  STALLS ||--o{ MENU_ITEMS : "menu & harga (M2)"
  MENU_ITEMS }o--|| RECIPES : ""
  BUILDINGS ||--o{ PRODUCTION_JOBS : "(M4)"
  PLAYERS ||--o{ MARKET_LISTINGS : "penawaran (M5)"
  MARKET_LISTINGS ||--o{ MARKET_TRADES : "(M5)"
  PLAYERS ||--o{ SUPPLIER_CONTRACTS : "pemasok/pembeli (M5)"
  SUPPLIER_CONTRACTS ||--o{ CONTRACT_DELIVERIES : "(M5)"
  BUSINESSES ||--o{ OWNERSHIP_SHARES : "saham (M6)"
  OWNERSHIP_SHARES }o--|| PLAYERS : "pemegang"
  BUSINESSES ||--o{ PROFIT_DISTRIBUTIONS : "bagi hasil 17.00 (M6)"
  BUSINESS_GROUPS ||--o{ GROUP_MEMBERS : "(M6)"
  GROUP_MEMBERS }o--|| PLAYERS : ""
  ROOM_DB ||--o{ WORLD_EVENTS : "(M8)"
  STALLS ||--o{ SALES_PERIODS : "agregat penjualan (M2/M7)"
  PLAYERS ||--o{ REPUTATION : "per kategori (M7)"
  PLAYERS ||--o{ PROCESSED_ACTIONS : "idempotency (M2)"
```

## 3. Tabel D1 (M1) — `server/multiplayer/migrations/0001_init.sql`

| Tabel | Kolom penting | Kunci & batasan | Indeks |
| --- | --- | --- | --- |
| `mp_profiles` | `uid`, `username`, `username_checked_at`, `last_room_id` | PK `uid` | — |
| `rooms` | `id`, `name`, `owner_uid`, `password_hash`, `capacity`, `member_count`, `online_count`, `status`, `time_scale`, `last_active_at` | FK `owner_uid`; CHECK `capacity 2–25`, `member_count <= capacity`, `status IN (active, archived)` | `idx_rooms_status_active (status, last_active_at DESC)`, `idx_rooms_owner (owner_uid, status)` |
| `room_members` | `room_id`, `uid`, `role`, `joined_at` | PK (`room_id`,`uid`); FK ke `rooms` & `mp_profiles`; trigger menaikkan/menurunkan `member_count` | `idx_members_uid (uid)` |
| `join_failures` | `room_id`, `uid`, `count`, `window_start` | PK (`room_id`,`uid`) | — |
| `audit_log` | `at`, `uid`, `room_id`, `action`, `detail` | — | `idx_audit_room (room_id, at)` |

**Penjaga kapasitas:** trigger `trg_members_insert` menaikkan `rooms.member_count`. Jika room sudah penuh,
`UPDATE` itu melanggar `CHECK (member_count <= capacity)` sehingga `INSERT` anggota ikut batal. Diuji:
30 pemain bergabung bersamaan ke room kapasitas 5 → tepat 4 berhasil (+ pemilik).

**Tidak membaca seluruh tabel:** daftar room memakai `idx_rooms_status_active` + `LIMIT 30`; "room saya"
memakai `idx_members_uid`. Diuji dengan `EXPLAIN QUERY PLAN`.

## 4. Tabel SQLite per room (M1) — `server/multiplayer/src/room/schema.ts`

| Tabel | Isi |
| --- | --- |
| `meta` | `schema_version`, `room_id`, `name`, `capacity`, `owner_uid`, `created_at`, `clock` (jangkar jam dunia JSON) |
| `players` | anggota room: `uid`, `username`, `joined_at`, `last_seen_at`, `status`, `pos_x`, `pos_y`, `visits` |
| `usage_daily` | pemakaian per hari UTC: pesan masuk/keluar, koneksi, ditolak (ditulis berkelompok, ±1 tulisan per 100 pesan) |
| `audit_log` | `room_init`, `member_registered`, `player_first_join` (nanti: semua mutasi ekonomi) |

Posisi avatar hanya ditulis saat pemain keluar (bukan setiap gerak) untuk menghemat kuota tulis.

## 5. Migrasi

- **D1:** file bernomor di `server/multiplayer/migrations/`. Lokal: `npm run db:migrate:local`.
  Cloudflare: `npx wrangler d1 migrations apply juragan_mp_dev --remote --env dev` (setelah persetujuan).
  Wrangler mencatat migrasi yang sudah jalan di tabel `d1_migrations`, jadi aman dijalankan ulang.
- **SQLite room:** array `ROOM_MIGRATIONS` di `schema.ts`. Setiap room menjalankan migrasi yang belum ada
  saat pertama kali bangun (versi di `meta.schema_version`). **Jangan mengubah migrasi lama** — tambah di akhir.

## 6. Tabel ekonomi

Sudah dibuat di M2 (migrasi room v2): `wallets`, `ledger`, `processed_actions`, `plots`, `buildings` — detail di
`WORLD-ARCHITECTURE.md` §3. Rancangan berikut (M3+) belum dibuat:

Semua tabel ini di SQLite room. Prinsip:

- Saldo **tidak** disimpan hanya sebagai satu angka yang ditimpa: setiap perubahan dicatat di `ledger`
  (`id, uid, delta, balance_after, reason, ref_type, ref_id, at`) dan `players.balance` = saldo terkini.
  Keduanya ditulis dalam transaksi yang sama, `CHECK (balance >= 0)`.
- `processed_actions(uid, action_id PK, result_json, at)` — setiap aksi ekonomi membawa `action_id` dari client;
  aksi yang sama dikirim ulang → hasil lama dikembalikan, tidak diproses dua kali.
- `inventory_batches(id, business_id, item_id, qty CHECK (qty >= 0), quality, freshness_at, expires_game_ms, source_uid, unit_cost, created_game_ms)` —
  FEFO = ambil batch dengan `expires_game_ms` terkecil dulu (indeks `(business_id, item_id, expires_game_ms)`).
- `production_jobs(id, building_id, recipe, input_json, output_qty, started_game_ms, done_game_ms, status, processed_at)` —
  status `running → done → collected`; perpindahan status idempotent.
- `market_listings(id, seller_uid, item_id, batch_id, qty_left CHECK (qty_left >= 0), price, status)` dan `market_trades`.
- `ownership_shares(business_id, uid, bp CHECK (bp BETWEEN 1 AND 10000))` + trigger total `bp` per bisnis ≤ 10000 (=100%).
- `profit_distributions(business_id, game_day, amount, at)` dengan UNIQUE (`business_id`, `game_day`) → bagi hasil 17.00 tidak bisa dobel.

## 7. Backup & pemulihan

| Data | Cara | Batas |
| --- | --- | --- |
| D1 | **Time Travel** bawaan Cloudflare: `npx wrangler d1 time-travel info juragan_mp_dev --env dev` lalu `… time-travel restore … --timestamp=UNIX` | 7 hari (Free), 30 hari (Paid). Restore menimpa database (bisa dibatalkan dengan bookmark yang dikembalikan). |
| SQLite room | **Point-in-time recovery** Durable Object (`getBookmarkForTime` + `onNextSessionRestoreBookmark`) | 30 hari. Butuh endpoint admin khusus (belum dibuat — direncanakan M9). |
| Ekspor jangka panjang | `wrangler d1 export juragan_mp_dev --remote --output backup.sql` (manual), opsional ke R2 | Disarankan sebelum setiap migrasi besar. |

Detail langkah ada di `CLOUDFLARE_DEPLOYMENT.md` §7.


## Kontrol admin (lihat `ADMIN.md`)

| Tabel / kolom | Tempat | Isi |
| --- | --- | --- |
| `rooms.status = 'archived'`, `rooms.archived_at` | D1 (migrasi 0002) | Room diarsipkan admin; dihapus permanen 7 hari kemudian |
| `admin_log` | D1 (migrasi 0002) | Setiap aksi admin: waktu, uid admin, room, pemain, aksi, detail JSON |
| `bans` | SQLite room | Larangan masuk room: sampai kapan (`null` = permanen), alasan, oleh siapa |
| meta `starting_capital`, `archived` | SQLite room | Modal awal room (diatur admin), status arsip |


## Room schema v10 (M7)

| Tabel | Isi |
|---|---|
| `stall_shares` | (angkringan, pemegang) → bp & total dividen diterima. Pemegang = uid pemain atau `grp_…` |
| `share_offers` | penawaran saham: penjual, sisa bp, harga per 1% |
| `dividends` | (angkringan, hari game) → laba & yang dibagikan |
| `biz_groups` | kelompok usaha: nama unik, ketua |
| `group_members` | uid → kelompok, total setoran |
| `stalls.dividend_day` | hari terakhir yang sudah dibagi |
| `stall_days.cook_cost` | biaya masak per hari (dasar laba) |

## Room schema v11 (M8)

| Kolom | Isi |
|---|---|
| `stalls.reputation` | reputasi 0–100 (awal 50) |
| `stall_days.quality_sum` | jumlah mutu porsi terjual hari itu (rata-rata = /sold) |
| `stall_days.price_ratio_sum` | jumlah (harga jual ÷ harga dasar) porsi terjual |
| indeks `idx_stalls_location` | mencari pesaing di lokasi yang sama |

## Room schema v12 (M9 lanjutan)

| Tabel | Isi |
|---|---|
| `admin_events` | event yang dipicu admin: jenis, barang/lokasi, mulai & selesai (waktu game), pembuat |
| meta `auto_events` | `0` = jadwal event otomatis dimatikan admin |
| meta `pruned_at` | waktu pemangkasan data lama terakhir (M10) |

## Global Bot Activity Manager (lobby 0006, room schema v18)

Lihat `BOT_ACTIVITY.md`. Hanya menambah; tidak ada tabel/kolom lama yang diubah.

| Tabel / kolom | Isi |
|---|---|
| `bot_identities` | bot global: `bot_id`, `mp_uid` (UNIQUE), `sp_id` (UNIQUE), `username`, `life_json` (preferensi), `paused` |
| `bot_global_activity` | satu baris per bot: `activity_mode` IDLE/SINGLE_PLAYER/MULTIPLAYER, `activity_status`, `active_room_id`, `session_id` (UNIQUE), `owner`, `session_started_at`, `session_expires_at` (lease), `planned_end`, `end_requested_at`, `last_*`, `next_decision_at`, `next_plan_json`, `last_reason`, `version`. CHECK: IDLE ⇔ tanpa sesi, MULTIPLAYER ⇔ ada room |
| `bot_activity_log` | event terstruktur (`BOT_*`), dipangkas setelah 14 hari |
| `bot_activity_stats` | penghitung (sesi SP/MP, klaim ditolak, pindah room, ganti mode, lease habis, dipulihkan) |
| room `bots.global_session` | sesi global yang sedang dijalankan room untuk bot ini; `session_end = 0` + `global_session` terisi = outbox yang belum dilepas di registry |

Backfill saat migrasi: identitas dari `bot_library`, `room_bots`, dan `sp_bots` (bukan yang sedang dihapus), semua IDLE.
