-- Server pembayaran Juragan Angkringan (QRIS). Terpisah dari database Multiplayer.
CREATE TABLE IF NOT EXISTS payment_orders (
  order_id      TEXT PRIMARY KEY,
  uid           TEXT NOT NULL,
  product_id    TEXT NOT NULL,
  amount        INTEGER NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'expired', 'failed', 'refunded')),
  mode          TEXT NOT NULL CHECK (mode IN ('sandbox', 'production')),
  idem_key      TEXT NOT NULL,
  qr_string     TEXT,
  qr_url        TEXT,
  gateway_tx_id TEXT,
  created_at    INTEGER NOT NULL,
  expires_at    INTEGER NOT NULL,
  paid_at       INTEGER,
  updated_at    INTEGER NOT NULL,
  UNIQUE (uid, idem_key)
);
CREATE INDEX IF NOT EXISTS idx_orders_uid ON payment_orders (uid, created_at);

-- Produk sekali-beli (tema, Angkringan Pass): satu baris per pemain per produk.
CREATE TABLE IF NOT EXISTS entitlements (
  uid        TEXT NOT NULL,
  product_id TEXT NOT NULL,
  order_id   TEXT NOT NULL UNIQUE,
  granted_at INTEGER NOT NULL,
  PRIMARY KEY (uid, product_id)
);

-- Diamond yang dibeli: satu hibah per pembayaran, diklaim sekali ke satu perangkat.
CREATE TABLE IF NOT EXISTS diamond_grants (
  grant_id     TEXT PRIMARY KEY,
  uid          TEXT NOT NULL,
  product_id   TEXT NOT NULL,
  order_id     TEXT NOT NULL UNIQUE,
  diamonds     INTEGER NOT NULL,
  granted_at   INTEGER NOT NULL,
  claimed_at   INTEGER,
  claim_device TEXT
);
CREATE INDEX IF NOT EXISTS idx_grants_uid ON diamond_grants (uid);

-- Log notifikasi gateway (untuk audit; termasuk yang tanda tangannya tidak valid).
CREATE TABLE IF NOT EXISTS payment_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id    TEXT NOT NULL,
  status      TEXT NOT NULL,
  valid       INTEGER NOT NULL,
  received_at INTEGER NOT NULL,
  note        TEXT
);
