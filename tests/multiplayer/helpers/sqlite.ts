/**
 * Adapter SQLite asli (node:sqlite) untuk menguji kode server Multiplayer:
 * - `memoryD1()` meniru API D1 (prepare/bind/first/all/run/batch) dan menjalankan migrasi D1 asli.
 * - `memoryRoomStorage()` meniru ctx.storage milik Durable Object (sql.exec + transactionSync).
 * Skema & query yang diuji sama persis dengan yang berjalan di Cloudflare.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import type { D1Like, D1PreparedLike, D1Result, RoomStorageLike, SqlCursorLike } from '../../../server/multiplayer/src/db/types';

const require = createRequire(import.meta.url);
type Db = {
  exec(sql: string): void;
  prepare(sql: string): { run(...p: unknown[]): { changes: number | bigint }; get(...p: unknown[]): unknown; all(...p: unknown[]): unknown[] };
};
// node:sqlite masih berlabel eksperimental di Node 22; peringatannya diredam agar keluaran test rapi.
const originalEmit = process.emitWarning;
process.emitWarning = ((w: string | Error, ...rest: unknown[]) => {
  if (String(typeof w === 'string' ? w : w.message).includes('SQLite')) return;
  return (originalEmit as (...a: unknown[]) => void).call(process, w, ...rest);
}) as typeof process.emitWarning;
const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: new (path: string) => Db };

function norm(values: unknown[]): unknown[] {
  return values.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));
}

class Stmt implements D1PreparedLike {
  constructor(
    private readonly db: Db,
    private readonly sql: string,
    private readonly params: unknown[] = [],
  ) {}
  bind(...values: unknown[]): D1PreparedLike {
    return new Stmt(this.db, this.sql, norm(values));
  }
  async first<T>(): Promise<T | null> {
    return (this.db.prepare(this.sql).get(...this.params) as T | undefined) ?? null;
  }
  async all<T>(): Promise<D1Result<T>> {
    return { results: this.db.prepare(this.sql).all(...this.params) as T[], meta: { changes: 0 } };
  }
  runSync(): D1Result {
    const r = this.db.prepare(this.sql).run(...this.params);
    return { results: [], meta: { changes: Number(r.changes) } };
  }
  async run(): Promise<D1Result> {
    return this.runSync();
  }
}

export interface MemoryD1 extends D1Like {
  raw: Db;
}

export function memoryD1(): MemoryD1 {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  // Semua migrasi D1 berurutan (0001_init, 0002_admin, …) — sama seperti `wrangler d1 migrations apply`.
  const dir = join(__dirname, '../../../server/multiplayer/migrations');
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) db.exec(readFileSync(join(dir, f), 'utf8'));
  return {
    raw: db,
    prepare: (sql) => new Stmt(db, sql),
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const out = statements.map((s) => (s as Stmt).runSync());
        db.exec('COMMIT');
        return out;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

export function memoryRoomStorage(): RoomStorageLike & { raw: Db } {
  const db = new DatabaseSync(':memory:');
  let depth = 0;
  return {
    raw: db,
    sql: {
      exec<T>(sql: string, ...bindings: unknown[]): SqlCursorLike<T> {
        const multi = bindings.length === 0 && /;\s*\S/.test(sql.trim().replace(/;\s*$/, ''));
        if (multi) {
          db.exec(sql);
          return { toArray: () => [], one: () => { throw new Error('no rows'); }, rowsRead: 0, rowsWritten: 0 };
        }
        const rows = db.prepare(sql).all(...norm(bindings)) as T[];
        return {
          toArray: () => rows,
          one: () => {
            if (rows.length !== 1) throw new Error(`expected one row, got ${rows.length}`);
            return rows[0]!;
          },
          rowsRead: rows.length,
          rowsWritten: 0,
        };
      },
    },
    transactionSync<T>(fn: () => T): T {
      if (depth > 0) return fn();
      depth++;
      db.exec('BEGIN');
      try {
        const out = fn();
        db.exec('COMMIT');
        return out;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      } finally {
        depth--;
      }
    },
  };
}
