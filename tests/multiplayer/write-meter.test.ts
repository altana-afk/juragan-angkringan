import { describe, expect, it } from 'vitest';
import { parseWriteBudget, WriteMeter } from '../../server/multiplayer/src/room/WriteMeter';
import type { RoomStorageLike } from '../../server/multiplayer/src/db/types';

function fakeStorage(written: number): RoomStorageLike & { meta: Map<string, string> } {
  const meta = new Map<string, string>();
  return {
    meta,
    sql: {
      exec: ((q: string, ...b: unknown[]) => {
        if (q.startsWith('SELECT value FROM meta')) {
          const v = meta.get(b[0] as string);
          return { toArray: () => (v ? [{ value: v }] : []), one: () => ({ value: v }), raw: () => [], rowsRead: 0, rowsWritten: 0, columnNames: [], [Symbol.iterator]: function* () {} };
        }
        if (q.startsWith('INSERT INTO meta')) meta.set(b[0] as string, b[1] as string);
        return { toArray: () => [], one: () => ({}), raw: () => [], rowsRead: 0, rowsWritten: written, columnNames: [], [Symbol.iterator]: function* () {} };
      }) as never,
    },
    transactionSync: (fn: () => unknown) => fn(),
  } as never;
}

describe('WriteMeter', () => {
  it('menghitung tulisan bot terpisah dan menghentikan bot bila jatah habis', () => {
    let now = 1_000;
    const real = fakeStorage(10);
    const m = new WriteMeter(real, () => now);
    const budget = { botDaily: 25, roomGuard: 1000 };
    m.storage.sql.exec('UPDATE x');
    m.asBot(() => m.storage.sql.exec('UPDATE x'));
    expect(m.snapshot()).toMatchObject({ total: 20, bot: 10 });
    expect(m.botAllowed(budget)).toBe(true);
    m.asBot(() => m.storage.sql.exec('UPDATE x'));
    m.asBot(() => m.storage.sql.exec('UPDATE x'));
    expect(m.botAllowed(budget)).toBe(false);
    // Disimpan & dimuat ulang (DO dibangunkan lagi) pada hari yang sama.
    m.save();
    const again = new WriteMeter(real, () => now);
    expect(again.snapshot().bot).toBe(30);
    // Hari UTC berikutnya: reset.
    now += 86_400_000;
    expect(again.botAllowed(budget)).toBe(true);
    expect(again.snapshot()).toMatchObject({ total: 0, bot: 0 });
  });

  it('batas room menghentikan bot walau jatah bot belum habis', () => {
    const m = new WriteMeter(fakeStorage(50), () => 0);
    m.storage.sql.exec('UPDATE x');
    expect(m.botAllowed({ botDaily: 1000, roomGuard: 40 })).toBe(false);
  });

  it('membaca batas dari env dengan nilai bawaan', () => {
    expect(parseWriteBudget({})).toEqual({ botDaily: 20000, roomGuard: 60000 });
    expect(parseWriteBudget({ BOT_DAILY_WRITES: '500', ROOM_WRITE_GUARD: 'x' })).toEqual({ botDaily: 500, roomGuard: 60000 });
    // VPS: tanpa env berarti tanpa batas; env yang diisi tetap berlaku.
    expect(parseWriteBudget({}, null)).toBeNull();
    expect(parseWriteBudget({ BOT_DAILY_WRITES: '' }, null)).toBeNull();
    expect(parseWriteBudget({ BOT_DAILY_WRITES: '500' }, null)).toEqual({ botDaily: 500, roomGuard: Number.POSITIVE_INFINITY });
  });
});
