-- 0.29.0: Kotak Surat & Kode Redeem.
-- Dijalankan otomatis oleh `npm run deploy:sandbox` / `npm run deploy:production` (wrangler d1 migrations apply).
-- Panduan: docs/premium/KOTAK-SURAT-REDEEM.md.

-- Surat dari admin (dan surat hadiah kode redeem). Teks = JSON {"id":"...","en":"..."} (teks biasa, tanpa HTML);
-- contents = JSON daftar isi hadiah (bentuknya sama dengan isi penawaran, src/premium/offers.ts), boleh kosong.
-- Surat sistem (season berakhir/dimulai, hadiah season lalu) TIDAK disimpan di sini: dihitung server dari jadwal.
CREATE TABLE IF NOT EXISTS mail (
  id           TEXT PRIMARY KEY,
  audience     TEXT NOT NULL CHECK (audience IN ('all', 'uids')),
  title        TEXT NOT NULL,
  body         TEXT NOT NULL,
  contents     TEXT NOT NULL DEFAULT '[]',
  starts_at    INTEGER NOT NULL,
  expires_at   INTEGER,
  new_accounts INTEGER NOT NULL DEFAULT 1,
  created_at   INTEGER NOT NULL,
  revoked_at   INTEGER
);
CREATE INDEX IF NOT EXISTS idx_mail_created ON mail (created_at);

-- Penerima surat 'uids'.
CREATE TABLE IF NOT EXISTS mail_targets (
  mail_id TEXT NOT NULL,
  uid     TEXT NOT NULL,
  PRIMARY KEY (mail_id, uid)
);
CREATE INDEX IF NOT EXISTS idx_mail_targets_uid ON mail_targets (uid);

-- Status surat per akun, dibuat saat dibaca/diklaim/dihapus. Juga untuk surat sistem (mail_id 'S-...').
-- claimed_at diisi dalam penulisan dompet yang sama dengan hadiahnya (pola stamp), sekali per akun.
CREATE TABLE IF NOT EXISTS mail_state (
  mail_id    TEXT NOT NULL,
  uid        TEXT NOT NULL,
  read_at    INTEGER,
  claimed_at INTEGER,
  deleted_at INTEGER,
  stamp      TEXT,
  PRIMARY KEY (mail_id, uid)
);
CREATE INDEX IF NOT EXISTS idx_mail_state_uid ON mail_state (uid);

-- Waktu akun pertama kali muncul di server (untuk surat "hanya akun yang sudah ada saat dikirim").
-- Akun lama (sebelum 0.29.0) bernilai NULL = dianggap sudah ada sejak awal.
ALTER TABLE premium_accounts ADD COLUMN created_at INTEGER;

-- Kode redeem. code = huruf besar tanpa spasi. 'single' = kode unik sekali pakai (hasil "buat N kode", berbagi batch_id).
CREATE TABLE IF NOT EXISTS redeem_codes (
  code       TEXT PRIMARY KEY,
  batch_id   TEXT,
  kind       TEXT NOT NULL CHECK (kind IN ('shared', 'single')),
  contents   TEXT NOT NULL,
  title      TEXT NOT NULL,
  max_uses   INTEGER,
  starts_at  INTEGER,
  expires_at INTEGER,
  active     INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_redeem_codes_batch ON redeem_codes (batch_id);

-- Pemakaian kode: satu akun satu kali per kode. Hadiahnya dikirim sebagai surat pribadi (mail_id).
CREATE TABLE IF NOT EXISTS redeem_uses (
  code    TEXT NOT NULL,
  uid     TEXT NOT NULL,
  used_at INTEGER NOT NULL,
  mail_id TEXT NOT NULL,
  PRIMARY KEY (code, uid)
);
CREATE INDEX IF NOT EXISTS idx_redeem_uses_uid ON redeem_uses (uid);
