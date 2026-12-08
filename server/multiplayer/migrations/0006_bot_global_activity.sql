-- Juragan Angkringan — migrasi 0006: Global Bot Activity Manager (docs/multiplayer/BOT_ACTIVITY.md).
--
-- Satu bot = maksimal satu aktivitas permainan aktif secara global (IDLE / SINGLE_PLAYER / MULTIPLAYER di satu room).
-- Migrasi ini hanya MENAMBAH tabel & baris; tidak ada tabel atau kolom lama yang diubah/dihapus.

-- Identitas global bot. Satu baris per "orang virtual", walaupun bot yang sama dipakai di banyak room
-- (room_bots / bots di database room memakai mp_uid yang sama) dan/atau bermain single player (sp_bots).
--   mp_uid : uid profil multiplayer (mp_profiles.uid, "bot_…") — NULL bila bot tidak bisa main multiplayer.
--   sp_id  : id bot single player (sp_bots.id, "sp_…") — NULL bila bot tidak bisa main single player.
--   life_json : ubahan admin pada persona kehidupan (preferensi mode, istirahat, durasi); NULL = dari seed.
--   paused : 1 = dijeda admin secara global (tidak memulai aktivitas apa pun).
CREATE TABLE IF NOT EXISTS bot_identities (
  bot_id      TEXT PRIMARY KEY,
  mp_uid      TEXT UNIQUE,
  sp_id       TEXT UNIQUE,
  username    TEXT NOT NULL,
  life_json   TEXT,
  paused      INTEGER NOT NULL DEFAULT 0 CHECK (paused IN (0, 1)),
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL,
  CHECK (mp_uid IS NOT NULL OR sp_id IS NOT NULL)
);

-- Registry aktivitas global: SATU baris per bot = sumber kebenaran tunggal. Klaim aktivitas adalah satu UPDATE
-- bersyarat (`WHERE activity_mode = 'IDLE'`), jadi dua proses yang berebut tidak mungkin sama-sama menang.
--   activity_status : idle | pending (sudah dikunci, eksekutor belum mulai) | active
--   session_id      : identitas sesi unik; setiap renew/release/transfer wajib menyebut session_id yang sama
--   owner           : pemegang sesi ("room:<id>" atau "sp:<runner-id>"; "sp:*" = belum diambil runner)
--   session_expires_at : batas lease. Lewat batas ini tanpa diperpanjang → sesi kedaluwarsa & dibersihkan.
--   planned_end     : rencana akhir sesi menurut decision engine (bisa diperpanjang).
--   end_requested_at: scheduler/admin meminta sesi diakhiri (runner single player melepas sendiri).
CREATE TABLE IF NOT EXISTS bot_global_activity (
  bot_id              TEXT PRIMARY KEY REFERENCES bot_identities(bot_id),
  activity_mode       TEXT NOT NULL DEFAULT 'IDLE' CHECK (activity_mode IN ('IDLE', 'SINGLE_PLAYER', 'MULTIPLAYER')),
  activity_status     TEXT NOT NULL DEFAULT 'idle' CHECK (activity_status IN ('idle', 'pending', 'active')),
  active_room_id      TEXT,
  session_id          TEXT UNIQUE,
  owner               TEXT,
  session_started_at  INTEGER,
  session_expires_at  INTEGER,
  planned_end         INTEGER,
  end_requested_at    INTEGER,
  last_activity_at    INTEGER,
  last_mode           TEXT,
  last_room_id        TEXT,
  last_session_start  INTEGER,
  last_session_end    INTEGER,
  last_end_reason     TEXT,
  next_decision_at    INTEGER NOT NULL DEFAULT 0,
  next_plan_json      TEXT,
  last_decision_at    INTEGER,
  last_reason         TEXT,
  updated_at          INTEGER NOT NULL,
  version             INTEGER NOT NULL DEFAULT 0,
  CHECK ((activity_mode = 'IDLE') = (session_id IS NULL)),
  CHECK ((activity_mode = 'IDLE') = (activity_status = 'idle')),
  CHECK (activity_mode <> 'MULTIPLAYER' OR active_room_id IS NOT NULL),
  CHECK (activity_mode = 'MULTIPLAYER' OR active_room_id IS NULL)
);
-- Scheduler: bot yang sudah waktunya mengambil keputusan (tanpa membaca seluruh tabel).
CREATE INDEX IF NOT EXISTS idx_bot_activity_due ON bot_global_activity(next_decision_at);
-- Lease kedaluwarsa & jumlah bot per room.
CREATE INDEX IF NOT EXISTS idx_bot_activity_lease ON bot_global_activity(activity_mode, session_expires_at);
CREATE INDEX IF NOT EXISTS idx_bot_activity_room ON bot_global_activity(active_room_id);

-- Riwayat perubahan aktivitas (klaim, mulai, lepas, penolakan, kedaluwarsa, pemulihan, keputusan berganti mode).
-- Keputusan "tetap istirahat" TIDAK dicatat di sini (hanya di last_reason) supaya SQLite tidak dibebani.
CREATE TABLE IF NOT EXISTS bot_activity_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  at         INTEGER NOT NULL,
  bot_id     TEXT NOT NULL,
  event      TEXT NOT NULL,
  mode       TEXT,
  room_id    TEXT,
  session_id TEXT,
  detail     TEXT
);
CREATE INDEX IF NOT EXISTS idx_bot_activity_log_bot ON bot_activity_log(bot_id, at DESC);
CREATE INDEX IF NOT EXISTS idx_bot_activity_log_at ON bot_activity_log(at);

-- Penghitung kumulatif untuk panel admin (sesi SP/MP, penolakan aktivitas ganda, pindah room, pemulihan, …).
CREATE TABLE IF NOT EXISTS bot_activity_stats (
  key   TEXT PRIMARY KEY,
  value INTEGER NOT NULL DEFAULT 0
);

-- Isi awal: bot yang sudah ada. Bot multiplayer yang dipasang di banyak room → satu identitas (mp_uid sama).
INSERT OR IGNORE INTO bot_identities (bot_id, mp_uid, sp_id, username, created_at, updated_at)
  SELECT l.uid, l.uid, NULL, l.username, l.created_at, l.updated_at FROM bot_library l;
INSERT OR IGNORE INTO bot_identities (bot_id, mp_uid, sp_id, username, created_at, updated_at)
  SELECT rb.uid, rb.uid, NULL, COALESCE(p.username, rb.uid), MIN(rb.assigned_at), MIN(rb.assigned_at)
  FROM room_bots rb LEFT JOIN mp_profiles p ON p.uid = rb.uid
  WHERE NOT EXISTS (SELECT 1 FROM bot_identities i WHERE i.mp_uid = rb.uid)
  GROUP BY rb.uid;
INSERT OR IGNORE INTO bot_identities (bot_id, mp_uid, sp_id, username, created_at, updated_at)
  SELECT s.id, NULL, s.id, s.username, s.created_at, s.updated_at FROM sp_bots s WHERE s.status <> 'deleting';
INSERT OR IGNORE INTO bot_global_activity (bot_id, updated_at) SELECT bot_id, updated_at FROM bot_identities;
