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
