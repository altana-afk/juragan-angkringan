-- 0.27.0: Monthly Pass. Dijalankan otomatis oleh `npm run deploy:sandbox` / `npm run deploy:production`.
-- Booster Pass sementara disimpan di dompet akun (premium_accounts.state), booster permanen & kepemilikan
-- Monthly Pass per season di tabel `entitlements` yang sudah ada (product_id 'perm_booster_*' / 'monthly_pass:<season>').

-- Catatan season (dibuat otomatis saat season pertama kali dipakai). Jadwal season dihitung dari konfigurasi.
CREATE TABLE IF NOT EXISTS mp_seasons (
  season         INTEGER PRIMARY KEY,
  starts_at      INTEGER NOT NULL,
  ends_at        INTEGER NOT NULL,
  claim_until    INTEGER NOT NULL,
  config_version TEXT NOT NULL,
  created_at     INTEGER NOT NULL
);

-- Total poin akun per season.
CREATE TABLE IF NOT EXISTS mp_progress (
  uid        TEXT NOT NULL,
  season     INTEGER NOT NULL,
  points     INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (uid, season)
);

-- Setiap penutupan hari game yang dikirim (juga yang tidak memberi poin), satu kali per ID "runId:hari".
-- Snapshot angka disimpan apa adanya dan tidak pernah dihitung ulang.
CREATE TABLE IF NOT EXISTS mp_settlements (
  uid           TEXT NOT NULL,
  settlement_id TEXT NOT NULL,
  season        INTEGER NOT NULL,
  wib_day       INTEGER NOT NULL,
  game_day      INTEGER NOT NULL,
  revenue       INTEGER NOT NULL,
  net_profit    INTEGER NOT NULL,
  satisfaction  REAL NOT NULL,
  points        INTEGER NOT NULL,
  status        TEXT NOT NULL,
  stamp         TEXT NOT NULL,
  at            INTEGER NOT NULL,
  PRIMARY KEY (uid, settlement_id)
);
CREATE INDEX IF NOT EXISTS mp_settlements_day ON mp_settlements (uid, wib_day);

-- Klaim hadiah: satu baris per (akun, season, level, jalur) → klaim ganda ditolak database.
CREATE TABLE IF NOT EXISTS mp_claims (
  uid      TEXT NOT NULL,
  season   INTEGER NOT NULL,
  level    INTEGER NOT NULL,
  track    TEXT NOT NULL,
  idem_key TEXT NOT NULL,
  at       INTEGER NOT NULL,
  PRIMARY KEY (uid, season, level, track)
);
