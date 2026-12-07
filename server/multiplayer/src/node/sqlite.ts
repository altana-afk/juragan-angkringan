/**
 * SQLite (better-sqlite3) sebagai pengganti penyimpanan Cloudflare di server VPS:
 *
 * - `LobbyDb`: pengganti D1 (database global). Antarmuka `D1Like` sama, migrasi dari folder `migrations/`
 *   dicatat di tabel `d1_migrations` (nama & bentuk sama dengan wrangler, jadi hasil `wrangler d1 export`
 *   bisa diimpor tanpa migrasi terulang).
 * - `RoomDb`: pengganti `ctx.storage` Durable Object (satu file SQLite per room).
 *
 * Pengaturan foreign key mengikuti adaptor uji (tests/multiplayer/helpers/sqlite.ts): aktif di lobby,
 * tidak di room — kode room diuji dengan pengaturan itu.
 */
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import Database from 'better-sqlite3';
import type { D1Like, D1PreparedLike, D1Result, RoomStorageLike, SqlCursorLike } from '../db/types';

export type Db = Database.Database;
type Stmt = Database.Statement<unknown[], unknown>;

export function openDb(file: string, opts: { foreignKeys: boolean }): Db {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new Database(file);
  // WAL: pembaca tidak menunggu penulis; NORMAL aman dari crash proses (bukan dari mati listrik mendadak).
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('busy_timeout = 5000');
  db.pragma(`foreign_keys = ${opts.foreignKeys ? 'ON' : 'OFF'}`);
  return db;
}

/** D1/DO menerima boolean & undefined; better-sqlite3 tidak. */
function norm(values: readonly unknown[]): unknown[] {
  return values.map((v) => {
    if (v === undefined) return null;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (v instanceof ArrayBuffer) return Buffer.from(v);
    return v;
  });
}

/**
 * D1 memakai parameter bernomor (`?1`, `?2`, boleh berulang); better-sqlite3 menganggapnya parameter bernama.
 * Tulis ulang menjadi `?` posisional + urutan indeks nilai. Literal string, identifier berkutip, dan komentar dilewati.
 */
export function rewriteNumbered(sql: string): { sql: string; order: number[] | null } {
  if (!/\?\d/.test(sql)) return { sql, order: null };
  let out = '';
  const order: number[] = [];
  let i = 0;
  while (i < sql.length) {
    const c = sql[i]!;
    if (c === "'" || c === '"' || c === '`') {
      const end = sql.indexOf(c, i + 1);
      const stop = end === -1 ? sql.length : end + 1;
      out += sql.slice(i, stop);
      i = stop;
    } else if (c === '-' && sql[i + 1] === '-') {
      const end = sql.indexOf('\n', i);
      const stop = end === -1 ? sql.length : end;
      out += sql.slice(i, stop);
      i = stop;
    } else if (c === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      const stop = end === -1 ? sql.length : end + 2;
      out += sql.slice(i, stop);
      i = stop;
    } else if (c === '?' && /\d/.test(sql[i + 1] ?? '')) {
      let j = i + 1;
      while (/\d/.test(sql[j] ?? '')) j++;
      order.push(Number(sql.slice(i + 1, j)) - 1);
      out += '?';
      i = j;
    } else {
      out += c;
      i++;
    }
  }
  return { sql: out, order };
}

interface Prepared {
  stmt: Stmt;
  /** Urutan nilai untuk `?` posisional (hasil rewriteNumbered), null = apa adanya. */
  order: number[] | null;
}

/** Cache pernyataan per koneksi (query di kode server berupa teks tetap). */
class StmtCache {
  private readonly map = new Map<string, Prepared>();
  constructor(private readonly db: Db) {}
  get(sql: string): Prepared {
    let p = this.map.get(sql);
    if (!p) {
      const r = rewriteNumbered(sql);
      p = { stmt: this.db.prepare(r.sql), order: r.order };
      if (this.map.size >= 500) this.map.delete(this.map.keys().next().value as string);
      this.map.set(sql, p);
    }
    return p;
  }
}

function params(p: Prepared, values: readonly unknown[]): unknown[] {
  const v = norm(values);
  if (!p.order) return v;
  return p.order.map((idx) => {
    if (idx < 0 || idx >= v.length) throw new RangeError(`Parameter ?${idx + 1} tidak diberi nilai`);
    return v[idx];
  });
}

function isMultiStatement(e: unknown): boolean {
  return e instanceof RangeError && /more than one statement/i.test(e.message);
}

// ---------------------------------------------------------------------------
// Lobby (pengganti D1)
// ---------------------------------------------------------------------------

class LobbyStmt implements D1PreparedLike {
  constructor(
    private readonly cache: StmtCache,
    readonly sql: string,
    private readonly values: unknown[] = [],
  ) {}
  bind(...values: unknown[]): D1PreparedLike {
    return new LobbyStmt(this.cache, this.sql, values);
  }
  async first<T>(): Promise<T | null> {
    const p = this.cache.get(this.sql);
    if (!p.stmt.reader) {
      p.stmt.run(...params(p, this.values));
      return null;
    }
    return (p.stmt.get(...params(p, this.values)) as T | undefined) ?? null;
  }
  async all<T>(): Promise<D1Result<T>> {
    return this.runSync() as D1Result<T>;
  }
  runSync(): D1Result {
    const p = this.cache.get(this.sql);
    if (p.stmt.reader) {
      const rows = p.stmt.all(...params(p, this.values)) as Record<string, unknown>[];
      return { results: rows, meta: { changes: 0, rows_read: rows.length, rows_written: 0 } };
    }
    const r = p.stmt.run(...params(p, this.values));
    return { results: [], meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid), rows_written: r.changes } };
  }
  async run(): Promise<D1Result> {
    return this.runSync();
  }
}

export class LobbyDb implements D1Like {
  private readonly cache: StmtCache;

  constructor(readonly db: Db) {
    this.cache = new StmtCache(db);
  }

  prepare(sql: string): D1PreparedLike {
    return new LobbyStmt(this.cache, sql);
  }

  async batch(statements: D1PreparedLike[]): Promise<D1Result[]> {
    return this.db.transaction(() => statements.map((s) => (s as LobbyStmt).runSync()))();
  }

  /** Jalankan migrasi `NNNN_nama.sql` yang belum tercatat, berurutan, masing-masing dalam satu transaksi. */
  migrate(dir: string): string[] {
    this.db.exec(`CREATE TABLE IF NOT EXISTS d1_migrations(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
    )`);
    const done = new Set((this.db.prepare('SELECT name FROM d1_migrations').all() as { name: string }[]).map((r) => r.name));
    const applied: string[] = [];
    for (const f of readdirSync(dir).filter((x) => /^\d+_.+\.sql$/.test(x)).sort()) {
      if (done.has(f)) continue;
      const sql = readFileSync(join(dir, f), 'utf8');
      this.db.transaction(() => {
        this.db.exec(sql);
        this.db.prepare('INSERT INTO d1_migrations (name) VALUES (?)').run(f);
      })();
      applied.push(f);
    }
    return applied;
  }
}

// ---------------------------------------------------------------------------
// Room (pengganti ctx.storage Durable Object)
// ---------------------------------------------------------------------------

const EMPTY: SqlCursorLike<never> = {
  toArray: () => [],
  one: () => {
    throw new Error('Expected exactly one result from SQL query, but got no results.');
  },
  rowsRead: 0,
  rowsWritten: 0,
};

export class RoomDb implements RoomStorageLike {
  private readonly cache: StmtCache;
  readonly sql: RoomStorageLike['sql'];

  constructor(readonly db: Db) {
    this.cache = new StmtCache(db);
    this.sql = { exec: (query, ...bindings) => this.exec(query, bindings) };
  }

  private exec<T>(query: string, bindings: unknown[]): SqlCursorLike<T> {
    let p: Prepared;
    try {
      p = this.cache.get(query);
    } catch (e) {
      // ctx.storage.sql.exec menerima beberapa pernyataan sekaligus (dipakai migrasi room) bila tanpa parameter.
      if (bindings.length === 0 && isMultiStatement(e)) {
        this.db.exec(query);
        return EMPTY as SqlCursorLike<T>;
      }
      throw e;
    }
    const values = params(p, bindings);
    if (p.stmt.reader) {
      const rows = p.stmt.all(...values) as T[];
      return {
        toArray: () => rows,
        one: () => {
          if (rows.length !== 1) throw new Error(`Expected exactly one result from SQL query, but got ${rows.length}.`);
          return rows[0]!;
        },
        rowsRead: rows.length,
        rowsWritten: 0,
      };
    }
    const r = p.stmt.run(...values);
    return { ...(EMPTY as SqlCursorLike<T>), rowsWritten: r.changes };
  }

  /** Bersarang aman: transaksi di dalam transaksi menjadi SAVEPOINT. */
  transactionSync<T>(fn: () => T): T {
    return this.db.transaction(fn)();
  }
}
