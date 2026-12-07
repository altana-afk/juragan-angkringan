/**
 * Penghitung baris yang ditulis database room per hari UTC (kuota gratis Cloudflare: 100.000 baris
 * ditulis per hari per akun, direset 00:00 UTC). Angkanya diambil dari `cursor.rowsWritten` — angka yang
 * sama dengan yang dihitung Cloudflare (termasuk baris indeks).
 *
 * Dipakai untuk membatasi bot: tulisan saat bot bertindak dihitung terpisah, dan bot berhenti bila
 * jatahnya habis atau room secara keseluruhan sudah menulis terlalu banyak hari ini.
 */
import type { RoomStorageLike, SqlCursorLike } from '../db/types';

export interface WriteBudget {
  /** Jatah tulis bot per hari per room. */
  botDaily: number;
  /** Bila seluruh room (pemain + bot) sudah menulis sebanyak ini hari ini, bot berhenti. */
  roomGuard: number;
}

export const DEFAULT_WRITE_BUDGET: WriteBudget = { botDaily: 20_000, roomGuard: 60_000 };

export interface WriteUsage {
  day: number;
  total: number;
  bot: number;
}

const KEY = 'write_meter';

export class WriteMeter {
  private usage: WriteUsage | null = null;
  private botDepth = 0;
  readonly storage: RoomStorageLike;

  constructor(
    private readonly real: RoomStorageLike,
    private readonly now: () => number = Date.now,
  ) {
    this.storage = {
      sql: {
        exec: <T>(query: string, ...bindings: unknown[]): SqlCursorLike<T> => {
          const cursor = this.real.sql.exec<T>(query, ...(bindings as never[]));
          this.add(cursor.rowsWritten ?? 0);
          return cursor;
        },
      },
      transactionSync: <T>(fn: () => T): T => this.real.transactionSync(fn),
    };
  }

  private current(): WriteUsage {
    const day = Math.floor(this.now() / 86_400_000);
    if (!this.usage) {
      try {
        const row = this.real.sql.exec<{ value: string }>('SELECT value FROM meta WHERE key = ?', KEY).toArray()[0];
        const saved = row ? (JSON.parse(row.value) as WriteUsage) : null;
        this.usage = saved && saved.day === day ? saved : { day, total: 0, bot: 0 };
      } catch {
        // Tabel meta belum ada (room belum dimigrasi): mulai dari nol.
        this.usage = { day, total: 0, bot: 0 };
      }
    }
    if (this.usage.day !== day) this.usage = { day, total: 0, bot: 0 };
    return this.usage;
  }

  private add(n: number): void {
    if (!n) return;
    const u = this.current();
    u.total += n;
    if (this.botDepth > 0) u.bot += n;
  }

  /** Jalankan `fn` dengan tulisannya dihitung sebagai tulisan bot. */
  asBot<T>(fn: () => T): T {
    this.botDepth++;
    try {
      return fn();
    } finally {
      this.botDepth--;
    }
  }

  snapshot(): WriteUsage {
    return { ...this.current() };
  }

  /** Bot masih boleh bertindak hari ini? */
  botAllowed(b: WriteBudget): boolean {
    const u = this.current();
    return u.bot < b.botDaily && u.total < b.roomGuard;
  }

  /** Simpan angka hari ini (1 baris). Dipanggil sekali per alarm, bukan per tulisan. */
  save(): void {
    const u = this.current();
    this.real.sql.exec('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', KEY, JSON.stringify(u));
    u.total += 1;
  }
}

/**
 * Jatah tulis dari env. `fallback` dipakai bila env tidak diisi: Cloudflare memakai DEFAULT_WRITE_BUDGET (kuota
 * gratis akun), VPS memakai null = tanpa batas (SQLite lokal tidak punya kuota tulis).
 */
export function parseWriteBudget(env: { BOT_DAILY_WRITES?: string; ROOM_WRITE_GUARD?: string }, fallback: WriteBudget | null = DEFAULT_WRITE_BUDGET): WriteBudget | null {
  const n = (v: string | undefined): number | null => {
    if (v === undefined || v.trim() === '') return null;
    const x = Number(v);
    return Number.isFinite(x) && x >= 0 ? Math.floor(x) : null;
  };
  const bot = n(env.BOT_DAILY_WRITES);
  const guard = n(env.ROOM_WRITE_GUARD);
  if (bot === null && guard === null) return fallback;
  const base = fallback ?? { botDaily: Number.POSITIVE_INFINITY, roomGuard: Number.POSITIVE_INFINITY };
  return { botDaily: bot ?? base.botDaily, roomGuard: guard ?? base.roomGuard };
}
