/**
 * Format ekspor database (pindah server Cloudflare → VPS, docs/multiplayer/VPS_DEPLOYMENT.md).
 *
 * Satu `DbDump` = skema persis (CREATE dari sqlite_master) + semua baris tiap tabel. Dipakai untuk
 * database lobby (D1) maupun database tiap room (storage Durable Object). Tabel internal platform
 * (`sqlite_*`, `_cf_*`, `_host_*`) tidak ikut.
 */

export const EXPORT_FORMAT = 'juragan-mp-export';
export const EXPORT_VERSION = 1;

export interface SchemaEntry {
  type: 'table' | 'index' | 'trigger' | 'view';
  name: string;
  tbl_name: string;
  sql: string;
}

export interface TableDump {
  columns: string[];
  rows: unknown[][];
}

export interface DbDump {
  schema: SchemaEntry[];
  tables: Record<string, TableDump>;
}

export interface RoomDump extends DbDump {
  /** Waktu alarm Durable Object (bot), null = tidak ada. */
  alarm: number | null;
}

export interface ExportBundle {
  format: typeof EXPORT_FORMAT;
  version: typeof EXPORT_VERSION;
  exportedAt: number;
  source: string;
  lobby: DbDump;
  rooms: Record<string, RoomDump>;
  /** Room yang ada di lobby tetapi datanya tidak bisa diekspor (mis. belum pernah dibuat). */
  skipped: { id: string; status: number }[];
}

export const SCHEMA_SQL =
  "SELECT type, name, tbl_name, sql FROM sqlite_master WHERE sql IS NOT NULL AND type IN ('table', 'index', 'trigger', 'view')" +
  " AND substr(name, 1, 7) <> 'sqlite_' AND substr(name, 1, 4) <> '_cf_' AND substr(name, 1, 6) <> '_host_' ORDER BY rowid";

export function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

/** Nilai SQLite → JSON. BLOB disimpan sebagai { $b64 }. */
export function encodeValue(v: unknown): unknown {
  if (v === null || typeof v === 'string' || typeof v === 'number') return v;
  if (typeof v === 'bigint') return Number(v);
  if (typeof v === 'boolean') return v ? 1 : 0;
  let bytes: Uint8Array | null = null;
  if (v instanceof ArrayBuffer) bytes = new Uint8Array(v);
  else if (ArrayBuffer.isView(v)) bytes = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
  else if (Array.isArray(v)) bytes = Uint8Array.from(v as number[]);
  if (bytes) {
    let s = '';
    for (const b of bytes) s += String.fromCharCode(b);
    return { $b64: btoa(s) };
  }
  return v ?? null;
}

export function toTableDump(rows: readonly Record<string, unknown>[]): TableDump {
  const first = rows[0];
  if (!first) return { columns: [], rows: [] };
  const columns = Object.keys(first);
  return { columns, rows: rows.map((r) => columns.map((c) => encodeValue(r[c]))) };
}

/** Dump sinkron (storage Durable Object / SQLite room): dibaca tanpa jeda, jadi hasilnya konsisten. */
export function dumpSync(query: (sql: string) => Record<string, unknown>[]): DbDump {
  const schema = query(SCHEMA_SQL) as unknown as SchemaEntry[];
  const tables: Record<string, TableDump> = {};
  for (const e of schema) if (e.type === 'table') tables[e.name] = toTableDump(query(`SELECT * FROM ${quoteIdent(e.name)}`));
  return { schema, tables };
}
