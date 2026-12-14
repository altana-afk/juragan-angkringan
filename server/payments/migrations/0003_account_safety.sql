-- 0.27.0: pembatas permintaan (rate limiting) & catatan penghapusan akun.
-- Dijalankan otomatis oleh `npm run deploy:sandbox` / `npm run deploy:production` (wrangler d1 migrations apply).

-- Penghitung permintaan per kunci (mis. "uid:<uid>") per jendela 1 menit. Baris lama dibersihkan berkala.
CREATE TABLE IF NOT EXISTS rate_limits (
  key        TEXT NOT NULL,
  win        INTEGER NOT NULL,
  count      INTEGER NOT NULL,
  PRIMARY KEY (key, win)
);

-- Akun yang dihapus pemiliknya. Hanya uid & waktu (tanpa data pribadi lain), untuk audit.
-- Catatan pembayaran (payment_orders, diamond_grants, payment_events) TIDAK dihapus: wajib disimpan.
CREATE TABLE IF NOT EXISTS account_deletions (
  uid        TEXT PRIMARY KEY,
  deleted_at INTEGER NOT NULL
);
