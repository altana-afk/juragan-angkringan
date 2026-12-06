import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import type { ServerMessage, StaffMsg, StallMsg } from '../../src/multiplayer/shared/protocol';
import { BUILDING_BY_ID } from '../../src/multiplayer/shared/world/buildings';

import { memoryRoomStorage } from './helpers/sqlite';

class Conn implements RoomConn {
  state: ConnState | null = null;
  sent: ServerMessage[] = [];
  closed = false;
  send(t: string) {
    this.sent.push(JSON.parse(t) as ServerMessage);
  }
  close() {
    this.closed = true;
  }
  getState() {
    return this.state;
  }
  setState(s: ConnState | null) {
    this.state = s ? { ...s } : null;
  }
  last<T extends ServerMessage['t']>(t: T) {
    return this.sent.filter((m) => m.t === t).at(-1) as Extract<ServerMessage, { t: T }> | undefined;
  }
}


function room(storage = memoryRoomStorage()) {
  let now = Date.UTC(2026, 11, 2, 10, 0, 0);
  let n = 0;
  const conns: Conn[] = [];
  const core = new RoomCore(storage, () => conns.filter((c) => !c.closed), () => now, {}, () => `id${++n}`);
  core.init({ id: 'abcdefghjk', name: 'Uji Angkringan', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 });
  const join = (uid: string, name: string) => {
    const c = new Conn();
    conns.push(c);
    core.admit(`n${++n}`);
    core.accept(c, { uid, username: name });
    return c;
  };
  const leave = (c: Conn) => {
    core.closed(c);
    c.closed = true;
  };
  let seq = 0;
  const send = (c: Conn, body: Record<string, unknown>) => {
    now += 200;
    core.message(c, JSON.stringify(body));
  };
  const act = (c: Conn, body: Record<string, unknown>, id = `act_${++seq}_zzzz`) => {
    send(c, { t: 'act', id, ...body });
    return c.sent.filter((m) => m.t === 'result' && m.id === id).at(-1) as Extract<ServerMessage, { t: 'result' }>;
  };
  const view = (c: Conn, uid: string | null) => {
    send(c, { t: 'stall', uid });
    return c.last('stall') as StallMsg;
  };
  return { core, storage, join, leave, act, view, send, tick: (ms: number) => (now += ms), raw: storage.raw };
}


const GAME_MIN = 60_000 / 96;
const HOUR = 60 * GAME_MIN;
const DAY = 24 * HOUR;
type R = ReturnType<typeof room>;
const money = (r: R, uid: string, n = 5_000_000) => r.core.world.credit(uid, n, 'uji', null, 0, 0);
const audit = (r: R) => {
  const t = r.core.world.auditTotals();
  expect(t.balances).toBe(t.ledger);
};
const staffView = (r: R, c: Conn) => {
  r.send(c, { t: 'staff', open: true });
  return c.last('staff') as StaffMsg;
};
const hire = (r: R, c: Conn, spec: 'stall' | 'promo' | 'production') => {
  const v = staffView(r, c);
  expect(r.act(c, { a: 'hireStaff', spec, slot: 0, day: v.day }).ok).toBe(true);
  return staffView(r, c).employees.find((e) => e.spec === spec)!;
};
const one = <T,>(r: R, sql: string, ...args: unknown[]) => r.raw.prepare(sql).get(...args) as T;
const invOf = (r: R, uid: string, item: string) => one<{ n: number }>(r, 'SELECT COALESCE(SUM(qty), 0) AS n FROM inventory WHERE uid = ? AND item = ?', uid, item).n;
const ledgerSum = (r: R, uid: string, reason: string) => one<{ s: number }>(r, 'SELECT COALESCE(SUM(delta), 0) AS s FROM ledger WHERE uid = ? AND reason = ?', uid, reason).s;
const logCount = (r: R, uid: string, kind: string) => one<{ n: number }>(r, 'SELECT COUNT(*) AS n FROM staff_log WHERE uid = ? AND kind = ?', uid, kind).n;
/** Tidak ada stok negatif / pecahan di mana pun; saldo tidak negatif. */
const invariants = (r: R) => {
  audit(r);
  expect(one<{ n: number }>(r, 'SELECT COUNT(*) AS n FROM inventory WHERE qty < 0 OR qty != CAST(qty AS INTEGER)').n).toBe(0);
  expect(one<{ n: number }>(r, 'SELECT COUNT(*) AS n FROM stall_stock WHERE qty < 0').n).toBe(0);
  expect(one<{ n: number }>(r, 'SELECT COUNT(*) AS n FROM wallets WHERE balance < 0').n).toBe(0);
};

/** Satu pemain dengan angkringan + pabrik tempe + ketiga asisten menyala. */
function fullSetup(r: R, uid = 'u_a', name = 'alice', plot = 'I02') {
  const a = r.join(uid, name);
  money(r, uid);
  expect(r.act(a, { a: 'buyPlot', plot }).ok).toBe(true);
  expect(r.act(a, { a: 'build', plot, type: 'pabrik_tempe' }).ok).toBe(true);
  r.tick(BUILDING_BY_ID.get('pabrik_tempe')!.buildMinutes * GAME_MIN + 1000);
  for (const item of ['teh', 'gula', 'air_minum']) expect(r.act(a, { a: 'buyGoods', item, qty: 40 }).ok).toBe(true);
  expect(r.act(a, { a: 'buyGoods', item: 'daging', qty: 20 }).ok).toBe(true);
  const cook = hire(r, a, 'stall');
  expect(r.act(a, { a: 'setStaffSettings', employee: cook.id, settings: { rules: { teh_hangat: { on: true, trigger: 5, qty: 10 } } } }).ok).toBe(true);
  hire(r, a, 'promo');
  const prod = hire(r, a, 'production');
  expect(
    r.act(a, {
      a: 'setStaffSettings',
      employee: prod.id,
      settings: {
        warehouse: { on: true, pauseOverCap: false, warnPct: 90, caps: { tempe: { cap: 60, sellExcess: true } } },
        sellExpiring: { on: true, hours: 24 },
        buyInputs: { on: true, buildings: [], items: { kedelai: { on: true, min: 0, target: 20 } }, dailyBudget: 200_000, maxQtyPerDay: 200, maxPricePct: 150 },
      },
    }).ok,
  ).toBe(true);
  return a;
}

/** Keadaan ekonomi yang bisa dibandingkan antar room. */
const snapshot = (r: R, uid: string) => ({
  balance: r.core.world.balance(uid),
  ledger: r.raw.prepare('SELECT reason, SUM(delta) AS s FROM ledger WHERE uid = ? GROUP BY reason ORDER BY reason').all(uid),
  inv: r.raw.prepare('SELECT item, SUM(qty) AS q FROM inventory WHERE uid = ? GROUP BY item ORDER BY item').all(uid),
  stock: r.raw.prepare('SELECT recipe_id, SUM(qty) AS q FROM stall_stock WHERE uid = ? GROUP BY recipe_id ORDER BY recipe_id').all(uid),
  log: r.raw.prepare('SELECT kind, COUNT(*) AS n FROM staff_log WHERE uid = ? GROUP BY kind ORDER BY kind').all(uid),
});

describe('M18 — tiga asisten bersamaan', () => {
  it('offline 3 hari game: semua asisten bekerja, gaji dibayar per hari, uang & stok konsisten', () => {
    const r = room();
    const a = fullSetup(r);
    r.leave(a);
    r.tick(3 * DAY);
    const a2 = r.join('u_a', 'alice');
    r.view(a2, 'u_a');
    staffView(r, a2);
    r.send(a2, { t: 'settle' });
    expect(logCount(r, 'u_a', 'cook')).toBeGreaterThan(0); // Asisten Angkringan memasak
    expect(logCount(r, 'u_a', 'buy_input')).toBeGreaterThan(0); // Asisten Produksi membeli kedelai
    expect(logCount(r, 'u_a', 'sell_expiring')).toBeGreaterThan(0); // daging hampir basi terjual
    expect(invOf(r, 'u_a', 'tempe')).toBeLessThanOrEqual(60 + 40); // batas tempe dijaga (sisa satu siklus terakhir)
    expect(-ledgerSum(r, 'u_a', 'gaji_pegawai')).toBe(3 * (5_000 + 6_000 + 5_000)); // tiga pegawai Pemula × 3 hari
    expect(one<{ n: number }>(r, "SELECT SUM(promo_customers) AS n FROM stall_days WHERE uid = 'u_a'").n).toBeGreaterThanOrEqual(0);
    invariants(r);
    // Dihitung ulang pada waktu yang sama → tidak ada perubahan (idempotent).
    const before = snapshot(r, 'u_a');
    r.view(a2, 'u_a');
    staffView(r, a2);
    r.send(a2, { t: 'resync' });
    expect(snapshot(r, 'u_a')).toEqual(before);
  });

  it('dua room identik menghasilkan ekonomi identik (deterministik)', () => {
    const run = () => {
      const r = room();
      const a = fullSetup(r);
      for (let i = 0; i < 12; i++) {
        r.tick(5 * HOUR + 321);
        if (i % 3 === 0) r.view(a, 'u_a');
        if (i % 4 === 1) r.send(a, { t: 'settle' });
      }
      staffView(r, a);
      return snapshot(r, 'u_a');
    };
    expect(run()).toEqual(run());
  });

  it('offline 10 hari game (lebih dari batas kejar 7 hari): gaji semua hari ditagih, tanpa galat', () => {
    const r = room();
    const a = fullSetup(r);
    r.leave(a);
    r.tick(10 * DAY);
    const t0 = performance.now();
    const a2 = r.join('u_a', 'alice');
    r.view(a2, 'u_a');
    staffView(r, a2);
    r.send(a2, { t: 'settle' });
    expect(performance.now() - t0).toBeLessThan(3_000);
    expect(-ledgerSum(r, 'u_a', 'gaji_pegawai')).toBe(10 * 16_000);
    invariants(r);
  });

  it('saldo habis saat offline: asisten tidak membeli dengan utang, pegawai mogok lalu keluar, saldo tidak negatif', () => {
    const r = room();
    const a = fullSetup(r);
    const rest = r.core.world.balance('u_a');
    r.core.world.charge('u_a', rest - 2_000, 'uji', 'uji', 0, 0);
    r.leave(a);
    r.tick(6 * DAY);
    const a2 = r.join('u_a', 'alice');
    r.view(a2, 'u_a');
    const v = staffView(r, a2);
    r.send(a2, { t: 'settle' });
    expect(ledgerSum(r, 'u_a', 'asisten_beli')).toBe(0);
    expect(v.employees.filter((e) => e.status === 'active').length).toBe(0);
    invariants(r);
  });
});

describe('M18 — jaringan putus', () => {
  it('aksi pegawai yang dikirim ulang setelah sambungan putus tidak ditagih dua kali; menu & settle tetap jalan', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const v = staffView(r, a);
    const first = r.act(a, { a: 'hireStaff', spec: 'production', slot: 0, day: v.day }, 'act_hire_1_zzzz');
    expect(first.ok).toBe(true);
    const balance = r.core.world.balance('u_a');
    r.leave(a);
    const a2 = r.join('u_a', 'alice');
    const again = r.act(a2, { a: 'hireStaff', spec: 'production', slot: 0, day: v.day }, 'act_hire_1_zzzz');
    expect(again.ok).toBe(true);
    expect(again.replay).toBe(true);
    expect(r.core.world.balance('u_a')).toBe(balance);
    const e = staffView(r, a2).employees.find((x) => x.spec === 'production')!;
    const s1 = r.act(a2, { a: 'setStaffSettings', employee: e.id, settings: { sellExpiring: { on: true, hours: 48 } } }, 'act_set_1_zzzz');
    const s2 = r.act(a2, { a: 'setStaffSettings', employee: e.id, settings: { sellExpiring: { on: true, hours: 48 } } }, 'act_set_1_zzzz');
    expect([s1.ok, s2.ok, s2.replay]).toEqual([true, true, true]);
    expect(logCount(r, 'u_a', 'settings')).toBe(1);
    expect(r.act(a2, { a: 'buyGoods', item: 'daging', qty: 10 }).ok).toBe(true);
    r.tick(5 * HOUR); // Pemula memeriksa tiap 4 jam game
    r.send(a2, { t: 'settle' });
    expect(invOf(r, 'u_a', 'daging')).toBe(0);
    invariants(r);
  });
});

describe('M18 — 25 pemain', () => {
  it('25 pemain dengan ketiga asisten: satu kali hitung untuk semua tetap cepat, uang konsisten', () => {
    const r = room();
    const conns: Conn[] = [];
    for (let i = 0; i < 25; i++) {
      const uid = `u_${i}`;
      const c = r.join(uid, `p${i}`);
      money(r, uid);
      for (const item of ['teh', 'gula', 'air_minum']) expect(r.act(c, { a: 'buyGoods', item, qty: 20 }).ok).toBe(true);
      expect(r.act(c, { a: 'buyGoods', item: 'daging', qty: 10 }).ok).toBe(true);
      const cook = hire(r, c, 'stall');
      expect(r.act(c, { a: 'setStaffSettings', employee: cook.id, settings: { rules: { teh_hangat: { on: true, trigger: 5, qty: 10 } } } }).ok).toBe(true);
      hire(r, c, 'promo');
      const prod = hire(r, c, 'production');
      expect(r.act(c, { a: 'setStaffSettings', employee: prod.id, settings: { sellExpiring: { on: true, hours: 24 } } }).ok).toBe(true);
      conns.push(c);
    }
    r.tick(2 * DAY);
    const t0 = performance.now();
    r.send(conns[0]!, { t: 'resync' }); // menghitung produksi semua pemilik
    for (const c of conns) {
      r.view(c, c.state!.uid);
      r.send(c, { t: 'settle' });
    }
    const ms = performance.now() - t0;
    expect(ms).toBeLessThan(5_000);
    for (let i = 0; i < 25; i++) expect(invOf(r, `u_${i}`, 'daging')).toBe(0);
    invariants(r);
  });
});

describe('M18 — Asisten Produksi saat offline lama (lockstep per waktu periksa)', () => {
  const tempeOnly = (r: R) => {
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    expect(r.act(a, { a: 'buyPlot', plot: 'I02' }).ok).toBe(true);
    expect(r.act(a, { a: 'build', plot: 'I02', type: 'pabrik_tempe' }).ok).toBe(true);
    r.tick(BUILDING_BY_ID.get('pabrik_tempe')!.buildMinutes * GAME_MIN + 1000);
    expect(r.act(a, { a: 'buyGoods', item: 'kedelai', qty: 20 }).ok).toBe(true);
    return a;
  };

  it('7 hari offline: bahan dibeli & kelebihan dijual di tiap waktu periksa → pabrik tidak pernah berhenti', () => {
    const r = room();
    const a = tempeOnly(r);
    const p = hire(r, a, 'production');
    expect(
      r.act(a, {
        a: 'setStaffSettings',
        employee: p.id,
        settings: {
          warehouse: { on: true, pauseOverCap: false, warnPct: 90, caps: { tempe: { cap: 40, sellExcess: true } } },
          buyInputs: { on: true, buildings: [], items: { kedelai: { on: true, min: 0, target: 20 } }, dailyBudget: 200_000, maxQtyPerDay: 200, maxPricePct: 150 },
        },
      }).ok,
    ).toBe(true);
    r.leave(a);
    r.tick(7 * DAY);
    const a2 = r.join('u_a', 'alice');
    r.send(a2, { t: 'settle' });
    const cycles = -ledgerSum(r, 'u_a', 'produksi') / 3_000;
    expect(cycles).toBeGreaterThanOrEqual(14); // 12 jam game per siklus → 14 siklus dalam 7 hari
    expect(invOf(r, 'u_a', 'tempe')).toBeLessThanOrEqual(80);
    invariants(r);
  });

  it('masa dijeda tidak dikejar mundur setelah dilanjutkan', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const p = hire(r, a, 'production');
    expect(r.act(a, { a: 'setStaffSettings', employee: p.id, settings: { sellExpiring: { on: true, hours: 48 } } }).ok).toBe(true);
    expect(r.act(a, { a: 'pauseStaff', employee: p.id, paused: true }).ok).toBe(true);
    expect(r.act(a, { a: 'buyGoods', item: 'daging', qty: 10 }).ok).toBe(true);
    r.tick(3 * DAY); // daging basi selama asisten dijeda
    expect(r.act(a, { a: 'pauseStaff', employee: p.id, paused: false }).ok).toBe(true);
    r.tick(5 * HOUR);
    r.send(a, { t: 'settle' });
    expect(ledgerSum(r, 'u_a', 'asisten_jual')).toBe(0);
    expect(invOf(r, 'u_a', 'daging')).toBe(0); // dibuang karena basi, bukan dijual
    invariants(r);
  });
});
