-- 0.28.0: Toko Dinamis — penawaran & bundle yang diatur dari halaman admin tanpa deploy.
-- Dijalankan otomatis oleh `npm run deploy:sandbox` / `npm run deploy:production` (wrangler d1 migrations apply).
-- Panduan: docs/premium/TOKO-DINAMIS.md.

-- Penawaran. Teks (name, description, badge) = JSON {"id":"...","en":"..."}; contents = JSON daftar isi paket
-- (bentuknya di src/premium/offers.ts). version naik setiap kali admin mengubah penawaran.
CREATE TABLE IF NOT EXISTS shop_offers (
  id                TEXT PRIMARY KEY,
  name              TEXT NOT NULL,
  description       TEXT NOT NULL,
  price_kind        TEXT NOT NULL CHECK (price_kind IN ('idr', 'diamonds')),
  price             INTEGER NOT NULL CHECK (price > 0),
  contents          TEXT NOT NULL,
  limit_per_account INTEGER,
  starts_at         INTEGER,
  ends_at           INTEGER,
  badge             TEXT,
  art               TEXT,
  sort              INTEGER NOT NULL DEFAULT 0,
  active            INTEGER NOT NULL DEFAULT 0,
  version           INTEGER NOT NULL DEFAULT 1,
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);

-- Setiap pembelian penawaran yang LUNAS (QRIS, purchase_id = order_id) atau berhasil (diamond,
-- purchase_id = 'D-<uid>-<kunci operasi>'). Isi & harga = snapshot saat dibeli (tidak ikut berubah bila
-- penawaran diubah). credited_at NULL = isinya belum masuk dompet akun (diklaim lewat operasi offer_claim).
-- Catatan keuangan: TIDAK dihapus saat akun dihapus.
CREATE TABLE IF NOT EXISTS offer_purchases (
  purchase_id   TEXT PRIMARY KEY,
  uid           TEXT NOT NULL,
  offer_id      TEXT NOT NULL,
  offer_version INTEGER NOT NULL,
  contents      TEXT NOT NULL,
  price_kind    TEXT NOT NULL,
  price         INTEGER NOT NULL,
  purchased_at  INTEGER NOT NULL,
  credited_at   INTEGER
);
CREATE INDEX IF NOT EXISTS idx_offer_purchases_uid ON offer_purchases (uid, offer_id);
CREATE INDEX IF NOT EXISTS idx_offer_purchases_offer ON offer_purchases (offer_id, purchased_at);

-- Pesanan QRIS penawaran (product_id 'offer:<id>'): snapshot {id, version, priceKind, price, contents} saat pesanan
-- dibuat. Pembayaran yang lunas memberi isi dari snapshot ini, bukan dari isi penawaran terbaru.
ALTER TABLE payment_orders ADD COLUMN offer_snapshot TEXT;

-- Dua penawaran pertama, NONAKTIF. Nyalakan sendiri dari halaman admin (tab Penawaran).
INSERT OR IGNORE INTO shop_offers (id, name, description, price_kind, price, contents, limit_per_account, starts_at, ends_at, badge, art, sort, active, version, created_at, updated_at)
VALUES (
  'starter_pack',
  '{"id":"StarterPack","en":"StarterPack"}',
  '{"id":"Paket awal juragan baru. Uang kas masuk ke permainan yang sedang dimainkan di perangkat ini.","en":"A head start for new owners. Cash goes to the game currently being played on this device."}',
  'idr', 15000,
  '[{"kind":"diamonds","amount":100},{"kind":"cash","amount":500000},{"kind":"booster","booster":"income","days":1},{"kind":"booster","booster":"customers","days":1}]',
  1, NULL, NULL,
  '{"id":"Sekali beli","en":"One time"}',
  'gift', 10, 0, 1,
  CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000
);
INSERT OR IGNORE INTO shop_offers (id, name, description, price_kind, price, contents, limit_per_account, starts_at, ends_at, badge, art, sort, active, version, created_at, updated_at)
VALUES (
  'mega_bonus',
  '{"id":"MegaBonus","en":"MegaBonus"}',
  '{"id":"Paket besar untuk juragan serius. Uang kas masuk ke permainan yang sedang dimainkan di perangkat ini.","en":"A big bundle for serious owners. Cash goes to the game currently being played on this device."}',
  'idr', 149000,
  '[{"kind":"diamonds","amount":1000},{"kind":"cash","amount":8000000},{"kind":"booster","booster":"income","days":7},{"kind":"booster","booster":"customers","days":7},{"kind":"booster","booster":"storage","days":7}]',
  1, NULL, NULL,
  '{"id":"Nilai terbaik","en":"Best value"}',
  'box_premium', 20, 0, 1,
  CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000
);
