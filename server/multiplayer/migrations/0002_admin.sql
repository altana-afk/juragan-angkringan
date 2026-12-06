-- Juragan Angkringan Multiplayer — migrasi 0002: kontrol admin (docs/multiplayer/ADMIN.md).
--
-- Room yang "dihapus" admin diarsipkan dulu (status 'archived', archived_at diisi): hilang dari lobby,
-- bisa dipulihkan. Setelah 7 hari Cron Worker menghapus permanen baris room + data Durable Object-nya.

ALTER TABLE rooms ADD COLUMN archived_at INTEGER;
-- Pencarian room arsip yang sudah waktunya dihapus.
CREATE INDEX IF NOT EXISTS idx_rooms_archived ON rooms(status, archived_at);

-- Catatan setiap aksi admin (siapa, kapan, room, pemain sasaran, aksi, detail JSON).
CREATE TABLE IF NOT EXISTS admin_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  at         INTEGER NOT NULL,
  admin_uid  TEXT NOT NULL,
  room_id    TEXT,
  target_uid TEXT,
  action     TEXT NOT NULL,
  detail     TEXT
);
CREATE INDEX IF NOT EXISTS idx_admin_log_at ON admin_log(at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_log_room ON admin_log(room_id, at DESC);
