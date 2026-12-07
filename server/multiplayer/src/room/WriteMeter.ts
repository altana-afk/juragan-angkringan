/**
 * Penghitung baris yang ditulis Durable Object room per hari UTC (kuota gratis Cloudflare: 100.000 baris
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

export function parseWriteBudget(env: { BOT_DAILY_WRITES?: string; ROOM_WRITE_GUARD?: string }): WriteBudget {
  const n = (v: string | undefined, d: number) => {
    const x = Number(v);
    return Number.isFinite(x) && x >= 0 ? Math.floor(x) : d;
  };
  return { botDaily: n(env.BOT_DAILY_WRITES, DEFAULT_WRITE_BUDGET.botDaily), roomGuard: n(env.ROOM_WRITE_GUARD, DEFAULT_WRITE_BUDGET.roomGuard) };
}
