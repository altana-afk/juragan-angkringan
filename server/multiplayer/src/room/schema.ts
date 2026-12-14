/**
 * Skema SQLite per room (penyimpanan Durable Object). Setiap room punya database sendiri,
 * jadi data room A tidak mungkin tercampur dengan room B.
 *
 * Migrasi berurutan dan idempotent: versi tersimpan di meta.schema_version.
 * Tambahkan versi baru di AKHIR array (jangan mengubah migrasi lama yang sudah berjalan).
 * Tabel ekonomi (saldo, inventaris, angkringan, dst.) ditambahkan di migrasi milestone M2+.
 */
import type { SqlLike } from '../db/types';

export const ROOM_MIGRATIONS: readonly string[] = [
  // v1 — M1: identitas room, pemain, pemakaian kuota, audit.
  `
  CREATE TABLE IF NOT EXISTS meta (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS players (
    uid          TEXT PRIMARY KEY,
    username     TEXT NOT NULL,
    joined_at    INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL,
    status       TEXT NOT NULL DEFAULT 'idle',
    pos_x        REAL NOT NULL,
    pos_y        REAL NOT NULL,
    visits       INTEGER NOT NULL DEFAULT 0 CHECK (visits >= 0)
  );
  CREATE TABLE IF NOT EXISTS usage_daily (
    day      TEXT PRIMARY KEY,
    ws_in    INTEGER NOT NULL DEFAULT 0,
    ws_out   INTEGER NOT NULL DEFAULT 0,
    connects INTEGER NOT NULL DEFAULT 0,
    rejected INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS audit_log (
    id     INTEGER PRIMARY KEY AUTOINCREMENT,
    at     INTEGER NOT NULL,
    uid    TEXT,
    action TEXT NOT NULL,
    detail TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_room_audit_at ON audit_log(at);
  `,
  // v2 — M2: dompet & ledger, idempotensi aksi, dunia produksi (plot & bangunan).
  `
  CREATE TABLE IF NOT EXISTS wallets (
    uid        TEXT PRIMARY KEY,
    balance    INTEGER NOT NULL CHECK (balance >= 0),
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS ledger (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    uid           TEXT NOT NULL,
    delta         INTEGER NOT NULL,
    balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
    reason        TEXT NOT NULL,
    ref           TEXT,
    at            INTEGER NOT NULL,
    game_ms       INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_ledger_uid ON ledger(uid, id);
  CREATE TABLE IF NOT EXISTS processed_actions (
    uid       TEXT NOT NULL,
    action_id TEXT NOT NULL,
    kind      TEXT NOT NULL,
    result    TEXT NOT NULL,
    at        INTEGER NOT NULL,
    PRIMARY KEY (uid, action_id)
  );
  CREATE INDEX IF NOT EXISTS idx_processed_at ON processed_actions(at);
  CREATE TABLE IF NOT EXISTS plots (
    id           TEXT PRIMARY KEY,
    owner_uid    TEXT,
    purchased_at INTEGER,
    price_paid   INTEGER CHECK (price_paid IS NULL OR price_paid >= 0)
  );
  CREATE INDEX IF NOT EXISTS idx_plots_owner ON plots(owner_uid);
  CREATE TABLE IF NOT EXISTS buildings (
    id              TEXT PRIMARY KEY,
    plot_id         TEXT NOT NULL UNIQUE REFERENCES plots(id),
    owner_uid       TEXT NOT NULL,
    type            TEXT NOT NULL,
    level           INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
    started_game_ms INTEGER NOT NULL,
    ready_game_ms   INTEGER NOT NULL,
    created_at      INTEGER NOT NULL
  );
  `,
  // v3 — M3: angkringan pribadi (lokasi, upgrade, menu, porsi siap jual, ringkasan harian).
  `
  CREATE TABLE IF NOT EXISTS stalls (
    uid            TEXT PRIMARY KEY,
    location_id    TEXT NOT NULL,
    upgrades       TEXT NOT NULL DEFAULT '[]',
    popularity     REAL NOT NULL CHECK (popularity >= 0 AND popularity <= 100),
    opened_game_ms INTEGER NOT NULL,
    settled_hour   INTEGER NOT NULL,
    created_at     INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS stall_menu (
    uid       TEXT NOT NULL,
    recipe_id TEXT NOT NULL,
    price     INTEGER NOT NULL CHECK (price > 0),
    PRIMARY KEY (uid, recipe_id)
  );
  CREATE TABLE IF NOT EXISTS stall_stock (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    uid             TEXT NOT NULL,
    recipe_id       TEXT NOT NULL,
    qty             INTEGER NOT NULL CHECK (qty >= 0),
    made_game_ms    INTEGER NOT NULL,
    expires_game_ms INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_stock_fefo ON stall_stock(uid, recipe_id, expires_game_ms);
  CREATE TABLE IF NOT EXISTS stall_days (
    uid       TEXT NOT NULL,
    game_day  INTEGER NOT NULL,
    customers INTEGER NOT NULL DEFAULT 0,
    sold      INTEGER NOT NULL DEFAULT 0,
    lost      INTEGER NOT NULL DEFAULT 0,
    revenue   INTEGER NOT NULL DEFAULT 0,
    rent      INTEGER NOT NULL DEFAULT 0,
    wasted    INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (uid, game_day)
  );
  `,
  // v4 — M4: produksi berjalan, gudang pribadi (inventaris per batch), pajak & perawatan harian.
  `
  ALTER TABLE buildings ADD COLUMN running INTEGER NOT NULL DEFAULT 1;
  ALTER TABLE buildings ADD COLUMN halt TEXT;
  ALTER TABLE buildings ADD COLUMN cycle_start_game_ms INTEGER NOT NULL DEFAULT 0;
  UPDATE buildings SET cycle_start_game_ms = ready_game_ms;
  CREATE TABLE IF NOT EXISTS inventory (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    uid             TEXT NOT NULL,
    item            TEXT NOT NULL,
    qty             INTEGER NOT NULL CHECK (qty >= 0),
    expires_game_ms INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_inventory_fefo ON inventory(uid, item, expires_game_ms);
  CREATE TABLE IF NOT EXISTS owner_days (
    uid      TEXT NOT NULL,
    game_day INTEGER NOT NULL,
    produced INTEGER NOT NULL DEFAULT 0,
    op_cost  INTEGER NOT NULL DEFAULT 0,
    upkeep   INTEGER NOT NULL DEFAULT 0,
    wasted   INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (uid, game_day)
  );
  CREATE TABLE IF NOT EXISTS owner_upkeep (
    uid         TEXT PRIMARY KEY,
    settled_day INTEGER NOT NULL
  );
  `,
  // v5 — M5: pasar antar pemain (etalase), pengiriman, kontrak pemasok (dengan escrow).
  `
  CREATE TABLE IF NOT EXISTS market_listings (
    id               TEXT PRIMARY KEY,
    seller_uid       TEXT NOT NULL,
    item             TEXT NOT NULL,
    qty              INTEGER NOT NULL CHECK (qty >= 0),
    unit_price       INTEGER NOT NULL CHECK (unit_price > 0),
    expires_game_ms  INTEGER NOT NULL,
    ends_game_ms     INTEGER NOT NULL,
    created_at       INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_listings_seller ON market_listings(seller_uid);
  CREATE TABLE IF NOT EXISTS shipments (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    to_uid          TEXT NOT NULL,
    from_uid        TEXT,
    item            TEXT NOT NULL,
    qty             INTEGER NOT NULL CHECK (qty > 0),
    expires_game_ms INTEGER NOT NULL,
    arrives_game_ms INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_shipments_to ON shipments(to_uid, arrives_game_ms);
  CREATE TABLE IF NOT EXISTS contracts (
    id            TEXT PRIMARY KEY,
    buyer_uid     TEXT NOT NULL,
    seller_uid    TEXT,
    item          TEXT NOT NULL,
    qty_per_day   INTEGER NOT NULL CHECK (qty_per_day > 0),
    unit_price    INTEGER NOT NULL CHECK (unit_price > 0),
    days          INTEGER NOT NULL CHECK (days > 0),
    delivered     INTEGER NOT NULL DEFAULT 0,
    failed        INTEGER NOT NULL DEFAULT 0,
    status        TEXT NOT NULL,
    escrow        INTEGER NOT NULL CHECK (escrow >= 0),
    start_day     INTEGER,
    settled_day   INTEGER,
    open_until_ms INTEGER NOT NULL,
    created_at    INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts(status);
  `,
  // v6 — Admin: larangan masuk room (until_ms NULL = permanen). Status arsip & modal awal room ada di meta.
  `
  CREATE TABLE IF NOT EXISTS bans (
    uid      TEXT PRIMARY KEY,
    until_ms INTEGER,
    reason   TEXT,
    by_uid   TEXT NOT NULL,
    at       INTEGER NOT NULL
  );
  `,
  // v7 — M6: kualitas (0–100) & waktu dibuat per batch/porsi; resep sendiri.
  // made_game_ms 0 = data lama (tidak diketahui) → kualitas tidak menurun karena umur.
  `
  ALTER TABLE inventory ADD COLUMN quality INTEGER NOT NULL DEFAULT 50;
  ALTER TABLE inventory ADD COLUMN made_game_ms INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE shipments ADD COLUMN quality INTEGER NOT NULL DEFAULT 50;
  ALTER TABLE shipments ADD COLUMN made_game_ms INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE market_listings ADD COLUMN quality INTEGER NOT NULL DEFAULT 50;
  ALTER TABLE market_listings ADD COLUMN made_game_ms INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE stall_stock ADD COLUMN quality INTEGER NOT NULL DEFAULT 50;
  CREATE TABLE IF NOT EXISTS own_recipes (
    id          TEXT PRIMARY KEY,
    uid         TEXT NOT NULL,
    name        TEXT NOT NULL,
    base        TEXT NOT NULL,
    extras      TEXT NOT NULL,
    tier        TEXT NOT NULL,
    created_at  INTEGER NOT NULL,
    UNIQUE (uid, name)
  );
  CREATE INDEX IF NOT EXISTS idx_own_recipes_uid ON own_recipes(uid);
  `,
  // v8 — resep yang sudah pernah terbuka tetap terbuka (syarat saldo/popularitas bisa naik-turun).
  `
  ALTER TABLE stalls ADD COLUMN unlocked TEXT NOT NULL DEFAULT '[]';
  `,
  // v9 — M6 lanjutan: lisensi resep sendiri (privat / publik gratis / berlisensi dengan bayaran per porsi).
  `
  ALTER TABLE own_recipes ADD COLUMN share TEXT NOT NULL DEFAULT 'private';
  ALTER TABLE own_recipes ADD COLUMN fee INTEGER NOT NULL DEFAULT 0;
  CREATE TABLE IF NOT EXISTS recipe_licenses (
    uid        TEXT NOT NULL,
    recipe_id  TEXT NOT NULL,
    owner_uid  TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (uid, recipe_id)
  );
  CREATE INDEX IF NOT EXISTS idx_recipe_licenses_recipe ON recipe_licenses(recipe_id);
  `,
  // v10 — M7: saham angkringan, penawaran saham, bagi hasil harian, kelompok usaha.
  // Pemegang (holder) = uid pemain atau ID kelompok (grp_…). Bagian pemilik = 10000 − saham orang lain − penawaran pemilik.
  `
  CREATE TABLE IF NOT EXISTS stall_shares (
    stall_uid TEXT NOT NULL,
    holder    TEXT NOT NULL,
    bp        INTEGER NOT NULL CHECK (bp > 0),
    received  INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (stall_uid, holder)
  );
  CREATE INDEX IF NOT EXISTS idx_stall_shares_holder ON stall_shares(holder);
  CREATE TABLE IF NOT EXISTS share_offers (
    id            TEXT PRIMARY KEY,
    stall_uid     TEXT NOT NULL,
    seller        TEXT NOT NULL,
    bp_left       INTEGER NOT NULL CHECK (bp_left >= 0),
    price_per_pct INTEGER NOT NULL CHECK (price_per_pct > 0),
    created_at    INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS dividends (
    stall_uid TEXT NOT NULL,
    game_day  INTEGER NOT NULL,
    profit    INTEGER NOT NULL,
    paid      INTEGER NOT NULL,
    PRIMARY KEY (stall_uid, game_day)
  );
  ALTER TABLE stalls ADD COLUMN dividend_day INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE stall_days ADD COLUMN cook_cost INTEGER NOT NULL DEFAULT 0;
  CREATE TABLE IF NOT EXISTS biz_groups (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL UNIQUE COLLATE NOCASE,
    leader_uid TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS group_members (
    uid         TEXT PRIMARY KEY,
    group_id    TEXT NOT NULL,
    contributed INTEGER NOT NULL DEFAULT 0 CHECK (contributed >= 0),
    joined_at   INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_group_members_group ON group_members(group_id);
  `,
  // v11 — M8: reputasi angkringan + bahan penilaian harian (jumlah mutu & rasio harga porsi terjual).
  `
  ALTER TABLE stalls ADD COLUMN reputation REAL NOT NULL DEFAULT 50;
  ALTER TABLE stall_days ADD COLUMN quality_sum INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE stall_days ADD COLUMN price_ratio_sum REAL NOT NULL DEFAULT 0;
  CREATE INDEX IF NOT EXISTS idx_stalls_location ON stalls(location_id);
  `,
  // v12 — M9 lanjutan: event dunia yang dipicu admin (event otomatis tetap dihitung dari jadwal, tanpa tabel).
  `
  CREATE TABLE IF NOT EXISTS admin_events (
    id         TEXT PRIMARY KEY,
    kind       TEXT NOT NULL,
    item       TEXT,
    location   TEXT,
    start_ms   INTEGER NOT NULL,
    end_ms     INTEGER NOT NULL,
    created_by TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  `,
  // v13 — M13: pasar lahan. Satu baris per penawaran AKTIF (dihapus saat dibatalkan/terjual; plot_id UNIQUE →
  // satu plot hanya bisa punya satu penawaran). Isi bangunan disalin saat terbit sebagai "versi" penawaran.
  // land_trades = riwayat permanen setiap transaksi (tidak dipangkas, seperti ledger).
  `
  CREATE TABLE IF NOT EXISTS land_offers (
    id             TEXT PRIMARY KEY,
    plot_id        TEXT NOT NULL UNIQUE REFERENCES plots(id),
    seller_uid     TEXT NOT NULL,
    kind           TEXT NOT NULL CHECK (kind IN ('plot', 'plot_building')),
    building_id    TEXT,
    building_type  TEXT,
    building_level INTEGER NOT NULL DEFAULT 0,
    price          INTEGER NOT NULL CHECK (price > 0),
    book_value     INTEGER NOT NULL,
    created_at     INTEGER NOT NULL,
    created_game_ms INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_land_offers_seller ON land_offers(seller_uid);
  CREATE TABLE IF NOT EXISTS land_trades (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    offer_id       TEXT NOT NULL UNIQUE,
    plot_id        TEXT NOT NULL,
    kind           TEXT NOT NULL,
    building_id    TEXT,
    building_type  TEXT,
    building_level INTEGER NOT NULL DEFAULT 0,
    seller_uid     TEXT NOT NULL,
    buyer_uid      TEXT NOT NULL,
    price          INTEGER NOT NULL,
    commission     INTEGER NOT NULL,
    at             INTEGER NOT NULL,
    game_ms        INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_land_trades_seller ON land_trades(seller_uid, id);
  CREATE INDEX IF NOT EXISTS idx_land_trades_buyer ON land_trades(buyer_uid, id);
  `,
  // v14 — M14: pegawai. Satu baris per pegawai yang masih bekerja (dihapus saat diberhentikan/keluar; riwayat di
  // staff_log). UNIQUE (uid, spec) = maks. 1 pegawai per spesialisasi. settled_day = hari game terakhir yang gajinya
  // sudah dihitung (idempotensi gaji, juga saat offline). settings = aturan kerja (JSON), dipakai M15–M17.
  `
  CREATE TABLE IF NOT EXISTS employees (
    id            TEXT PRIMARY KEY,
    uid           TEXT NOT NULL,
    spec          TEXT NOT NULL CHECK (spec IN ('stall', 'promo', 'production')),
    name          TEXT NOT NULL,
    tier          TEXT NOT NULL CHECK (tier IN ('pemula', 'terampil', 'ahli')),
    wage          INTEGER NOT NULL CHECK (wage >= 0),
    hire_cost     INTEGER NOT NULL CHECK (hire_cost >= 0),
    candidate_key TEXT NOT NULL,
    status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'strike')),
    unpaid_days   INTEGER NOT NULL DEFAULT 0 CHECK (unpaid_days >= 0),
    hired_game_ms INTEGER NOT NULL,
    settled_day   INTEGER NOT NULL,
    settings      TEXT NOT NULL DEFAULT '{}',
    created_at    INTEGER NOT NULL,
    UNIQUE (uid, spec)
  );
  CREATE TABLE IF NOT EXISTS staff_log (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    uid         TEXT NOT NULL,
    employee_id TEXT,
    name        TEXT NOT NULL,
    spec        TEXT NOT NULL,
    kind        TEXT NOT NULL,
    amount      INTEGER NOT NULL DEFAULT 0,
    detail      TEXT,
    game_ms     INTEGER NOT NULL,
    at          INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_staff_log_uid ON staff_log(uid, id);
  `,
  // v15 — M16: kontribusi Asisten Promosi per hari (pelanggan tambahan yang datang, terlayani, & omzetnya).
  `
  ALTER TABLE stall_days ADD COLUMN promo_customers INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE stall_days ADD COLUMN promo_sold INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE stall_days ADD COLUMN promo_revenue INTEGER NOT NULL DEFAULT 0;
  `,
  // v16 — Bot: pemain server-side. session_end > 0 = sedang online; state_json = ConnState terakhir.
  `
  CREATE TABLE IF NOT EXISTS bots (
    uid          TEXT PRIMARY KEY,
    username     TEXT NOT NULL,
    persona_json TEXT NOT NULL,
    state_json   TEXT,
    session_end  INTEGER NOT NULL DEFAULT 0,
    next_tick    INTEGER NOT NULL DEFAULT 0
  );
  `,
  // v17 — Bot: dijeda admin (paused = 1 → tidak online) & ingatan strategi (jeda per bidang).
  `
  ALTER TABLE bots ADD COLUMN paused INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE bots ADD COLUMN memory_json TEXT;
  `,
  // v18 — Global Bot Activity Manager: sesi global (lease di lobby) yang membuat bot online di room ini.
  // global_session terisi & session_end = 0 → sesi sudah berakhir di room tapi belum dilepas di registry (outbox).
  `
  ALTER TABLE bots ADD COLUMN global_session TEXT;
  `,
];

export function currentSchemaVersion(sql: SqlLike): number {
  const hasMeta = sql.exec<{ n: number }>("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name = 'meta'").one().n > 0;
  if (!hasMeta) return 0;
  const row = sql.exec<{ value: string }>("SELECT value FROM meta WHERE key = 'schema_version'").toArray()[0];
  return row ? Number(row.value) : 0;
}

/** Jalankan migrasi yang belum ada. Dipanggil di dalam transaksi oleh pemanggil. */
export function migrateRoom(sql: SqlLike): number {
  let version = currentSchemaVersion(sql);
  while (version < ROOM_MIGRATIONS.length) {
    sql.exec(ROOM_MIGRATIONS[version]!);
    version++;
    sql.exec("INSERT INTO meta (key, value) VALUES ('schema_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", String(version));
  }
  return version;
}
