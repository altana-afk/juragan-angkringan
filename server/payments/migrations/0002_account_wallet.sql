-- 0.26.1: dompet diamond per AKUN (bukan per perangkat). Dijalankan otomatis oleh
--   npm run deploy:sandbox       (wrangler d1 migrations apply juragan_payments_sandbox --remote)
--   npm run deploy:production    (wrangler d1 migrations apply juragan_payments_prod --remote --env production)

-- Dompet akun: saldo diamond, item premium, hadiah harian, hadiah tutorial, benih Lucky Box (JSON).
-- version + stamp dipakai untuk penulisan atomik (dua perangkat menulis bersamaan → satu menang, satu mengulang).
CREATE TABLE IF NOT EXISTS premium_accounts (
  uid        TEXT PRIMARY KEY,
  state      TEXT NOT NULL,
  version    INTEGER NOT NULL,
  stamp      TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Setiap operasi dompet (pakai diamond, pakai item, klaim hadiah). Kunci idempotensi unik per akun:
-- permintaan yang dikirim ulang mengembalikan hasil yang sama, tidak memotong diamond dua kali.
CREATE TABLE IF NOT EXISTS account_ops (
  uid         TEXT NOT NULL,
  idem_key    TEXT NOT NULL,
  op          TEXT NOT NULL,
  outcome     TEXT NOT NULL,
  at          INTEGER NOT NULL,
  refunded_at INTEGER,
  PRIMARY KEY (uid, idem_key)
);

-- Diamond tamu yang dipindah ke akun: satu perangkat hanya sekali, ke satu akun.
CREATE TABLE IF NOT EXISTS guest_imports (
  device_id TEXT PRIMARY KEY,
  uid       TEXT NOT NULL,
  diamonds  INTEGER NOT NULL,
  at        INTEGER NOT NULL
);

-- Hibah diamond dari pembayaran kini masuk ke dompet akun (sekali), bukan diklaim per perangkat.
ALTER TABLE diamond_grants ADD COLUMN account_credited_at INTEGER;
