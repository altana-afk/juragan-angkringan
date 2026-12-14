-- 0.27.1: catatan setiap tindakan di halaman admin (siapa tidak dicatat: hanya pemilik token admin).
CREATE TABLE IF NOT EXISTS admin_log (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  at     INTEGER NOT NULL,
  action TEXT NOT NULL,
  uid    TEXT,
  detail TEXT NOT NULL,
  ip     TEXT
);
CREATE INDEX IF NOT EXISTS idx_admin_log_at ON admin_log (at);
CREATE INDEX IF NOT EXISTS idx_admin_log_uid ON admin_log (uid);
