-- Juragan Angkringan — migrasi 0005: bot single player (docs/multiplayer/SP_BOT.md).
--
-- Bot dimainkan oleh runner di VPS; Worker hanya menyimpan daftar, persona, dan laporan terakhirnya.
-- firebase_uid = id dokumen bot di Firestore (users/scores) — dibuat acak supaya tidak bisa dibedakan dari akun asli.
CREATE TABLE IF NOT EXISTS sp_bots (
  id            TEXT PRIMARY KEY,
  firebase_uid  TEXT NOT NULL UNIQUE,
  username      TEXT NOT NULL,
  persona_json  TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'active',  -- active | paused | deleting
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  report_json   TEXT,
  report_at     INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_sp_bots_username ON sp_bots(lower(username));

-- Satu baris: kapan runner terakhir terlihat.
CREATE TABLE IF NOT EXISTS sp_runner (
  id         INTEGER PRIMARY KEY CHECK (id = 1),
  last_seen  INTEGER NOT NULL,
  info_json  TEXT
);
