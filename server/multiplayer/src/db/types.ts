/**
 * Antarmuka minimal database yang dipakai server.
 *
 * - `D1Like`: subset API Cloudflare D1 (database global: profil, daftar room, keanggotaan).
 * - `SqlLike`: subset `ctx.storage.sql` milik Durable Object (database per room).
 *
 * Kode logika hanya bergantung pada antarmuka ini, sehingga test bisa memakai SQLite asli
 * (`node:sqlite`) dengan skema yang sama persis — bukan tiruan berisi data palsu.
 */

export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  meta: { changes: number; last_row_id?: number; rows_read?: number; rows_written?: number };
}

export interface D1PreparedLike {
  bind(...values: unknown[]): D1PreparedLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

export interface D1Like {
  prepare(sql: string): D1PreparedLike;
  /** Semua pernyataan dijalankan dalam satu transaksi (batal semua jika satu gagal). */
  batch(statements: D1PreparedLike[]): Promise<D1Result[]>;
}

export type SqlValue = string | number | null | ArrayBuffer;

export interface SqlCursorLike<T> {
  toArray(): T[];
  one(): T;
  readonly rowsRead: number;
  readonly rowsWritten: number;
}

export interface SqlLike {
  exec<T = Record<string, SqlValue>>(sql: string, ...bindings: unknown[]): SqlCursorLike<T>;
}

/** Penyimpanan Durable Object: SQL + transaksi sinkron. */
export interface RoomStorageLike {
  sql: SqlLike;
  transactionSync<T>(fn: () => T): T;
}
