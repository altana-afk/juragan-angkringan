import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import { parseServerMessage } from '../../src/multiplayer/shared/protocol';
import type { ServerMessage, StaffMsg, StallMsg } from '../../src/multiplayer/shared/protocol';

import { ingredientUnitCost } from '../../src/multiplayer/shared/stall/stallRules';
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
const money = (r: ReturnType<typeof room>, uid: string, n = 5_000_000) => r.core.world.credit(uid, n, 'uji', null, 0, 0);
const audit = (r: ReturnType<typeof room>) => {
  const t = r.core.world.auditTotals();
  expect(t.balances).toBe(t.ledger);
};




const DAY = 1440 * GAME_MIN;
const HOUR = 60 * GAME_MIN;
const staffView = (r: ReturnType<typeof room>, c: Conn) => {
  r.send(c, { t: 'staff', open: true });
  return c.last('staff') as StaffMsg;
};
const hireStall = (r: ReturnType<typeof room>, c: Conn) => {
  const v = staffView(r, c);
  expect(r.act(c, { a: 'hireStaff', spec: 'stall', slot: 0, day: v.day }).ok).toBe(true); // slot 0 selalu Pemula
  return staffView(r, c).employees.find((e) => e.spec === 'stall')!;
};
const setRules = (r: ReturnType<typeof room>, c: Conn, employee: string, rules: Record<string, { on: boolean; trigger: number; qty: number }>, extra: Record<string, unknown> = {}) =>
  r.act(c, { a: 'setStaffSettings', employee, settings: { rules, ...extra } });
const stockOf = (r: ReturnType<typeof room>, uid: string, recipe: string) =>
  (r.raw.prepare('SELECT COALESCE(SUM(qty), 0) AS n FROM stall_stock WHERE uid = ? AND recipe_id = ?').get(uid, recipe) as { n: number }).n;
const invOf = (r: ReturnType<typeof room>, uid: string, item: string) =>
  (r.raw.prepare('SELECT COALESCE(SUM(qty), 0) AS n FROM inventory WHERE uid = ? AND item = ?').get(uid, item) as { n: number }).n;
const logs = (r: ReturnType<typeof room>, uid: string, kind: string) =>
  r.raw.prepare('SELECT detail, amount FROM staff_log WHERE uid = ? AND kind = ? ORDER BY id').all(uid, kind) as { detail: string; amount: number }[];
const ledgerSum = (r: ReturnType<typeof room>, uid: string, reason: string) =>
  (r.raw.prepare('SELECT COALESCE(SUM(delta), 0) AS s FROM ledger WHERE uid = ? AND reason = ?').get(uid, reason) as { s: number }).s;
const buyTeh = (r: ReturnType<typeof room>, c: Conn, n: number) => {
  for (const item of ['teh', 'gula', 'air_minum']) expect(r.act(c, { a: 'buyGoods', item, qty: n }).ok).toBe(true);
};
/** Ringkasan penjualan (bukan biaya pegawai) untuk membandingkan dua room. */
const salesState = (r: ReturnType<typeof room>, uid: string) => ({
  days: r.raw.prepare('SELECT game_day, customers, sold, lost, revenue, rent, wasted, quality_sum, price_ratio_sum, cook_cost FROM stall_days WHERE uid = ? ORDER BY game_day').all(uid),
  stall: r.raw.prepare('SELECT popularity, reputation, settled_hour FROM stalls WHERE uid = ?').get(uid),
  stock: r.raw.prepare('SELECT recipe_id, qty, expires_game_ms, quality FROM stall_stock WHERE uid = ? ORDER BY id').all(uid),
  sales: ledgerSum(r, uid, 'penjualan'),
  rent: ledgerSum(r, uid, 'sewa'),
});

describe('Asisten Angkringan — penjualan tanpa asisten tidak berubah (M15)', () => {
  it('room dengan Asisten tanpa aturan aktif = room tanpa Asisten (penjualan, stok, popularitas, reputasi)', () => {
    const run = (withStaff: boolean) => {
      const r = room();
      const a = r.join('u_a', 'alice');
      money(r, 'u_a');
      if (withStaff) {
        const e = hireStall(r, a);
        expect(setRules(r, a, e.id, { teh_hangat: { on: false, trigger: 5, qty: 10 } }).ok).toBe(true);
      }
      for (let i = 0; i < 3; i++) expect(r.act(a, { a: 'cook', recipe: i % 2 ? 'teh_hangat' : 'tempe_goreng', qty: 10 }).ok).toBe(true);
      for (let i = 0; i < 9; i++) {
        r.tick(DAY / 3 + 777);
        r.view(a, 'u_a');
        if (i === 4) expect(r.act(a, { a: 'cook', recipe: 'nasi_goreng', qty: 10 }).ok).toBe(true);
      }
      return salesState(r, 'u_a');
    };
    const plain = run(false);
    const staffed = run(true);
    expect(plain.sales).toBeGreaterThan(0);
    expect(staffed).toEqual(plain);
  });
});

describe('Asisten Angkringan (server, M15)', () => {
  it('memasak saat stok ≤ pemicu memakai bahan gudang; tidak memasak lagi bila stok cukup; riwayat tercatat', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const e = hireStall(r, a);
    buyTeh(r, a, 30);
    expect(setRules(r, a, e.id, { teh_hangat: { on: true, trigger: 5, qty: 10 } }).ok).toBe(true);
    const balance = r.core.world.balance('u_a');
    r.tick(HOUR + 1000);
    r.view(a, 'u_a');
    // Satu kali masak 10 porsi: bahan gudang berkurang 10, tanpa biaya beli bahan.
    expect(invOf(r, 'u_a', 'teh')).toBe(20);
    expect(ledgerSum(r, 'u_a', 'masak')).toBe(0);
    expect(stockOf(r, 'u_a', 'teh_hangat') + 0).toBeGreaterThan(5);
    expect(logs(r, 'u_a', 'cook')).toEqual([{ detail: 'teh_hangat:1', amount: 10 }]);
    // Stok masih di atas pemicu → tidak memasak lagi.
    r.tick(HOUR);
    r.view(a, 'u_a');
    if (stockOf(r, 'u_a', 'teh_hangat') > 5) expect(invOf(r, 'u_a', 'teh')).toBe(20);
    expect(r.core.world.balance('u_a')).toBeGreaterThanOrEqual(balance - 100_000);
    audit(r);
  });

  it('"Gudang saja": bahan kurang → tidak memasak, tidak ada uang/bahan terpotong, gagal dicatat sekali per hari', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const e = hireStall(r, a);
    expect(r.act(a, { a: 'buyGoods', item: 'teh', qty: 5 }).ok).toBe(true); // gula & air tidak ada
    expect(setRules(r, a, e.id, { teh_hangat: { on: true, trigger: 5, qty: 10 } }).ok).toBe(true);
    r.tick(HOUR * 10);
    r.view(a, 'u_a');
    r.tick(HOUR * 3);
    r.view(a, 'u_a');
    expect(stockOf(r, 'u_a', 'teh_hangat')).toBe(0);
    expect(invOf(r, 'u_a', 'teh')).toBe(5);
    expect(ledgerSum(r, 'u_a', 'masak')).toBe(0);
    const fails = logs(r, 'u_a', 'cook_fail');
    expect(fails).toHaveLength(1);
    expect(fails[0]!.detail).toMatch(/^teh_hangat:bahan:/);
    audit(r);
  });

  it('boleh beli: kekurangan dibeli dari NPC dalam batas anggaran harian; melebihi anggaran → berhenti', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const e = hireStall(r, a);
    // Anggaran cukup untuk ±1 kali masak 10 porsi teh hangat (bahan semua dibeli).
    const one = 10 * (['teh', 'gula', 'air_minum'] as const).reduce((s, i) => s + ingredientUnitCost(i), 0);
    expect(setRules(r, a, e.id, { teh_hangat: { on: true, trigger: 50, qty: 10 } }, { allowBuy: true, dailyBudget: Math.ceil(one * 1.5) }).ok).toBe(true);
    r.tick(HOUR * 5);
    r.view(a, 'u_a');
    expect(logs(r, 'u_a', 'cook')[0]).toMatchObject({ amount: 10 });
    expect(-ledgerSum(r, 'u_a', 'masak')).toBeLessThanOrEqual(Math.ceil(one * 1.5));
    expect(logs(r, 'u_a', 'cook_fail')[0]!.detail).toBe('teh_hangat:anggaran');
    expect(staffView(r, a).employees[0]!.settings!.spentToday).toBeGreaterThan(0);
    audit(r);
  });

  it('Pemula: maks. 1 pekerjaan per jam; menu yang tidak ada di menu angkringan diabaikan', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const e = hireStall(r, a);
    expect(e.tier).toBe('pemula');
    expect(e.jobsPerHour).toBe(1);
    buyTeh(r, a, 30);
    expect(r.act(a, { a: 'buyGoods', item: 'tempe', qty: 20 }).ok).toBe(true);
    expect(r.act(a, { a: 'buyGoods', item: 'minyak', qty: 20 }).ok).toBe(true);
    expect(setRules(r, a, e.id, { teh_hangat: { on: true, trigger: 0, qty: 5 }, tempe_goreng: { on: true, trigger: 0, qty: 5 }, sate_ayam: { on: true, trigger: 0, qty: 5 } }).ok).toBe(true);
    r.tick(HOUR + 1000);
    r.view(a, 'u_a');
    const cooked = logs(r, 'u_a', 'cook');
    expect(cooked).toHaveLength(1); // satu pekerjaan di jam pertama
    expect(logs(r, 'u_a', 'cook_fail').some((l) => l.detail.startsWith('sate_ayam'))).toBe(false); // bukan menu → diam
    audit(r);
  });

  it('dijeda atau mogok → tidak memasak', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const e = hireStall(r, a);
    buyTeh(r, a, 30);
    expect(setRules(r, a, e.id, { teh_hangat: { on: true, trigger: 5, qty: 10 } }).ok).toBe(true);
    expect(r.act(a, { a: 'pauseStaff', employee: e.id, paused: true }).ok).toBe(true);
    r.tick(HOUR * 5);
    r.view(a, 'u_a');
    expect(invOf(r, 'u_a', 'teh')).toBe(30);
    expect(r.act(a, { a: 'pauseStaff', employee: e.id, paused: false }).ok).toBe(true);
    // Saldo habis → gaji besok tidak terbayar → mogok → tidak memasak.
    r.core.world.charge('u_a', r.core.world.balance('u_a'), 'uji', 'kuras', 0, 0);
    r.tick(DAY);
    r.view(a, 'u_a');
    const tehAfterStrike = invOf(r, 'u_a', 'teh');
    r.tick(HOUR * 6);
    r.view(a, 'u_a');
    expect(staffView(r, a).employees[0]!.status).toBe('strike');
    expect(invOf(r, 'u_a', 'teh')).toBe(tehAfterStrike);
  });

  it('tetap memasak & menjual saat pemilik offline; hasil sama walau dihitung sekali atau bertahap', () => {
    const run = (steps: number) => {
      const r = room();
      const a = r.join('u_a', 'alice');
      money(r, 'u_a');
      const e = hireStall(r, a);
      buyTeh(r, a, 60);
      expect(setRules(r, a, e.id, { teh_hangat: { on: true, trigger: 4, qty: 10 } }).ok).toBe(true);
      r.leave(a);
      for (let i = 0; i < steps; i++) {
        r.tick(DAY / steps);
        const p = r.join('u_a', 'alice');
        r.leave(p);
      }
      return { sold: (r.raw.prepare("SELECT SUM(sold) AS n FROM stall_days WHERE uid='u_a'").get() as { n: number }).n, teh: invOf(r, 'u_a', 'teh'), cooked: logs(r, 'u_a', 'cook').reduce((s, l) => s + l.amount, 0) };
    };
    const once = run(1);
    expect(once.sold).toBeGreaterThan(10);
    expect(once.cooked).toBeGreaterThan(10);
    expect(once.teh).toBe(60 - once.cooked);
    const stepwise = run(6);
    expect(stepwise.cooked).toBe(once.cooked);
    expect(stepwise.sold).toBe(once.sold);
  });

  it('pengaturan: hanya pemilik; hanya Asisten Angkringan; angka dibatasi', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    const e = hireStall(r, a);
    expect(setRules(r, b, e.id, { teh_hangat: { on: true, trigger: 5, qty: 10 } }).code).toBe('not_owner');
    const v = staffView(r, a);
    expect(r.act(a, { a: 'hireStaff', spec: 'promo', slot: 0, day: v.day }).ok).toBe(true);
    const promo = staffView(r, a).employees.find((x) => x.spec === 'promo')!;
    expect(setRules(r, a, promo.id, {}).code).toBe('bad_spec');
    expect(setRules(r, a, e.id, { teh_hangat: { on: true, trigger: 9999, qty: 0 } }, { dailyBudget: -5, allowBuy: 'ya' }).ok).toBe(true);
    const s = staffView(r, a).employees.find((x) => x.spec === 'stall')!.settings!;
    expect(s.rules.teh_hangat).toEqual({ on: true, trigger: 200, qty: 1 });
    expect(s.allowBuy).toBe(false);
    expect(s.dailyBudget).toBe(0);
    expect(staffView(r, a).menu.items.map((m) => m.id)).toContain('teh_hangat');
    expect(parseServerMessage(JSON.stringify(staffView(r, a)))).not.toBeNull();
  });
});
