-- Juragan Angkringan Multiplayer — migrasi 0004: storage bot (docs/multiplayer/BOT.md).
--
-- Bot yang disimpan admin sekali beserta persona & modal awalnya, lalu bisa dimasukkan ke banyak room
-- tanpa dikonfigurasi ulang. Bot storage memakai profil (uid & username) yang sama di setiap room.
CREATE TABLE IF NOT EXISTS bot_library (
  uid              TEXT PRIMARY KEY REFERENCES mp_profiles(uid),
  username         TEXT NOT NULL,
  persona_json     TEXT NOT NULL,
  starting_capital INTEGER,
  created_at       INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL
);
