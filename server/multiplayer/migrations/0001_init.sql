-- Juragan Angkringan Multiplayer — database global (Cloudflare D1), migrasi 0001.
--
-- D1 hanya menyimpan data LINTAS room: profil, daftar room, keanggotaan, penguncian password,
-- dan log audit lobby. Data ekonomi tiap room (saldo, inventaris, bangunan, transaksi) disimpan
-- di SQLite milik Durable Object room masing-masing (lihat src/room/schema.ts) agar setiap room
-- terisolasi dan transaksinya atomik tanpa lompatan jaringan.
--
-- Semua waktu = milidetik epoch jam server (INTEGER).

CREATE TABLE IF NOT EXISTS mp_profiles (
  uid                 TEXT PRIMARY KEY,               -- uid Firebase (atau dev_<nama> di lokal)
  username            TEXT NOT NULL,                  -- username akun (dari Firestore users/{uid})
  username_checked_at INTEGER NOT NULL,               -- kapan username terakhir dicek ke Firestore
  last_room_id        TEXT,                           -- room terakhir yang dimasuki (tombol "Lanjutkan")
  created_at          INTEGER NOT NULL,
  updated_at          INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rooms (
  id             TEXT PRIMARY KEY,                    -- 10 karakter acak (lihat src/multiplayer/shared/lobby.ts)
  name           TEXT NOT NULL,
  owner_uid      TEXT NOT NULL REFERENCES mp_profiles(uid),
  password_hash  TEXT,                                -- NULL = tanpa password; selain itu PBKDF2
  capacity       INTEGER NOT NULL CHECK (capacity BETWEEN 2 AND 25),
  member_count   INTEGER NOT NULL DEFAULT 0 CHECK (member_count >= 0 AND member_count <= capacity),
  online_count   INTEGER NOT NULL DEFAULT 0 CHECK (online_count >= 0 AND online_count <= 25),
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  time_scale     REAL NOT NULL CHECK (time_scale > 0),
  created_at     INTEGER NOT NULL,
  last_active_at INTEGER NOT NULL
);
-- Daftar room di lobby: room aktif, terbaru dulu (tanpa membaca seluruh tabel).
CREATE INDEX IF NOT EXISTS idx_rooms_status_active ON rooms(status, last_active_at DESC);
-- Batas room per pemilik.
CREATE INDEX IF NOT EXISTS idx_rooms_owner ON rooms(owner_uid, status);

CREATE TABLE IF NOT EXISTS room_members (
  room_id   TEXT NOT NULL REFERENCES rooms(id),
  uid       TEXT NOT NULL REFERENCES mp_profiles(uid),
  role      TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (room_id, uid)
);
CREATE INDEX IF NOT EXISTS idx_members_uid ON room_members(uid);

-- member_count dijaga database sendiri. Jika room sudah penuh, UPDATE di trigger melanggar
-- CHECK (member_count <= capacity) sehingga INSERT anggota baru ikut batal — aman walaupun
-- banyak pemain bergabung bersamaan.
CREATE TRIGGER IF NOT EXISTS trg_members_insert AFTER INSERT ON room_members BEGIN
  UPDATE rooms SET member_count = member_count + 1 WHERE id = NEW.room_id;
END;
CREATE TRIGGER IF NOT EXISTS trg_members_delete AFTER DELETE ON room_members BEGIN
  UPDATE rooms SET member_count = member_count - 1 WHERE id = OLD.room_id;
END;

-- Penguncian setelah password room salah berulang kali (per akun per room).
CREATE TABLE IF NOT EXISTS join_failures (
  room_id      TEXT NOT NULL,
  uid          TEXT NOT NULL,
  count        INTEGER NOT NULL,
  window_start INTEGER NOT NULL,
  PRIMARY KEY (room_id, uid)
);

-- Catatan audit lobby (buat room, gabung, penguncian). Audit ekonomi ada di database room.
CREATE TABLE IF NOT EXISTS audit_log (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  at      INTEGER NOT NULL,
  uid     TEXT,
  room_id TEXT,
  action  TEXT NOT NULL,
  detail  TEXT
);
CREATE INDEX IF NOT EXISTS idx_audit_room ON audit_log(room_id, at);
