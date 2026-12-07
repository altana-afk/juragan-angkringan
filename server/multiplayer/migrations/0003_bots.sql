-- Juragan Angkringan Multiplayer — migrasi 0003: bot pemain (docs/multiplayer/BOT.md).
--
-- Bot adalah akun biasa (mp_profiles) yang ditugaskan admin ke room. Slot bot memakai
-- room_members seperti pemain biasa; room_bots hanya menandai anggota yang merupakan bot,
-- supaya slotnya bisa dilepas saat pemain asli ingin masuk room yang penuh.
CREATE TABLE IF NOT EXISTS room_bots (
  room_id     TEXT NOT NULL REFERENCES rooms(id),
  uid         TEXT NOT NULL REFERENCES mp_profiles(uid),
  assigned_at INTEGER NOT NULL,
  PRIMARY KEY (room_id, uid)
);
CREATE INDEX IF NOT EXISTS idx_room_bots_room ON room_bots(room_id, assigned_at);
