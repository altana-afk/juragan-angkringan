import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import type { D1Like, D1Stmt } from '../../server/payments/src/repo';

/**
 * SQLite sungguhan (node:sqlite, Node 22+) yang berperilaku seperti Cloudflare D1, dengan SEMUA migrasi
 * server/payments/migrations dijalankan berurutan. Dipakai tes server pembayaran (D1Repo, admin, Toko Dinamis).
 */

export type Sqlite = {
  exec(sql: string): void;
  prepare(sql: string): { all(...v: unknown[]): Record<string, unknown>[]; run(...v: unknown[]): { changes: number | bigint } };
};

let ctor: (new (path: string) => Sqlite) | null = null;
try {
  ctor = (createRequire(import.meta.url)('node:sqlite') as { DatabaseSync: new (path: string) => Sqlite }).DatabaseSync;
} catch {
  ctor = null;
}

/** null = Node tanpa node:sqlite (tes D1 dilewati). */
export const DatabaseSync = ctor;

const MIGRATIONS = 'server/payments/migrations';

/** Database baru di memori dengan semua migrasi. */
export function migratedDb(): Sqlite {
  const db = new DatabaseSync!(':memory:');
  for (const f of readdirSync(MIGRATIONS).filter((n) => n.endsWith('.sql')).sort()) db.exec(readFileSync(`${MIGRATIONS}/${f}`, 'utf8'));
  return db;
}

/** Adaptor kecil berperilaku seperti D1: batch = satu transaksi, error membatalkan semuanya. */
export function d1(db: Sqlite): D1Like & { beforeBatch: (() => void) | null } {
  const stmt = (sql: string, values: unknown[] = []): D1Stmt & { exec(): { changes: number } } => ({
    bind: (...v: unknown[]) => stmt(sql, v),
    async first<T>() {
      return (db.prepare(sql).all(...values)[0] as T | undefined) ?? null;
    },
    async all<T>() {
      return { results: db.prepare(sql).all(...values) as T[] };
    },
    async run() {
      return { meta: { changes: Number(db.prepare(sql).run(...values).changes) } };
    },
    exec() {
      return { changes: Number(db.prepare(sql).run(...values).changes) };
    },
  });
  const api = {
    beforeBatch: null as (() => void) | null,
    prepare: (sql: string) => stmt(sql),
    async batch(stmts: D1Stmt[]) {
      const hook = api.beforeBatch;
      api.beforeBatch = null;
      hook?.();
      db.exec('BEGIN');
      try {
        const out = stmts.map((s) => ({ meta: (s as ReturnType<typeof stmt>).exec() }));
        db.exec('COMMIT');
        return out;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return api;
}
