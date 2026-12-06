import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import { parseServerMessage } from '../../src/multiplayer/shared/protocol';
import type { ServerMessage, StaffMsg, StallMsg } from '../../src/multiplayer/shared/protocol';

import { candidatesFor } from '../../src/multiplayer/shared/staff/staffRules';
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
/** Ringkasan penjualan (bukan biaya pegawai) untuk membandingkan dua room. */
/** Hari game pertama yang punya kandidat Pemula DAN Ahli → semua skenario mulai di hari & jam yang sama. */
const START_DAY = (() => {
  for (let d = 0; d < 200; d++) {
    const t = candidatesFor('abcdefghjk', 'u_a', 'promo', d).map((c) => c.tier);
    if (t.includes('pemula') && t.includes('ahli')) return d;
  }
  throw new Error('tidak ada hari dengan kandidat Ahli');
})();
const hirePromo = (r: ReturnType<typeof room>, c: Conn, tier: 'pemula' | 'ahli') => {
  const v = staffView(r, c);
  expect(v.day).toBe(START_DAY);
  const slot = v.candidates.promo.findIndex((x) => x.tier === tier);
  expect(r.act(c, { a: 'hireStaff', spec: 'promo', slot, day: v.day }).ok).toBe(true);
  return staffView(r, c).employees.find((e) => e.spec === 'promo')!;
};
/** Stok banyak (beberapa menu) supaya penjualan tidak terbatas stok. */
const stockUp = (r: ReturnType<typeof room>, c: Conn) => {
  for (const recipe of ['teh_hangat', 'tempe_goreng', 'tahu_goreng', 'es_teh', 'nasi_goreng']) for (let i = 0; i < 3; i++) expect(r.act(c, { a: 'cook', recipe, qty: 10 }).ok).toBe(true);
};
const daySums = (r: ReturnType<typeof room>, uid: string) =>
  r.raw.prepare('SELECT SUM(customers) AS customers, SUM(sold) AS sold, SUM(lost) AS lost, SUM(promo_customers) AS pc, SUM(promo_sold) AS ps, SUM(promo_revenue) AS pr FROM stall_days WHERE uid = ?').get(uid) as {
    customers: number; sold: number; lost: number; pc: number; ps: number; pr: number;
  };

/** Skenario sama persis kecuali promosi: rekrut (atau tidak) lalu jualan `hours` jam. */
function scenario(promo: 'none' | 'pemula' | 'ahli' | 'paused', opts: { popularity?: number; hours?: number } = {}) {
  const r = room();
  const a = r.join('u_a', 'alice');
  money(r, 'u_a');
  let e: StaffMsg['employees'][number] | null = null;
  r.tick(START_DAY * DAY);
  r.view(a, 'u_a');
  if (promo !== 'none') e = hirePromo(r, a, promo === 'paused' ? 'pemula' : promo);
  if (e && promo === 'paused') expect(r.act(a, { a: 'pauseStaff', employee: e.id, paused: true }).ok).toBe(true);
  r.view(a, 'u_a');
  if (opts.popularity !== undefined) r.raw.prepare('UPDATE stalls SET popularity = ? WHERE uid = ?').run(opts.popularity, 'u_a');
  r.raw.prepare('DELETE FROM stall_days WHERE uid = ?').run('u_a');
  stockUp(r, a);
  r.tick((opts.hours ?? 20) * HOUR);
  r.view(a, 'u_a');
  return { r, a, sums: daySums(r, 'u_a') };
}

describe('Asisten Promosi (server, M16)', () => {
  it('menambah pelanggan & penjualan; kontribusinya tercatat terpisah', () => {
    const none = scenario('none').sums;
    const pemula = scenario('pemula').sums;
    expect(none.pc).toBe(0);
    expect(pemula.pc).toBeGreaterThan(0);
    expect(pemula.ps).toBeGreaterThan(0);
    expect(pemula.pr).toBeGreaterThan(0);
    expect(pemula.ps).toBeLessThanOrEqual(pemula.pc);
  });

  it('Ahli mendatangkan lebih banyak daripada Pemula', () => {
    const pemula = scenario('pemula', { hours: 40 }).sums;
    const ahli = scenario('ahli', { hours: 40 }).sums;
    expect(ahli.pc).toBeGreaterThan(pemula.pc);
  });

  it('tidak pernah menambah pelanggan yang pulang kecewa, walau kursi penuh (popularitas 100)', () => {
    const none = scenario('none', { popularity: 100 }).sums;
    const ahli = scenario('ahli', { popularity: 100 }).sums;
    expect(none.lost).toBeGreaterThan(0); // kursi memang kurang
    expect(ahli.lost - ahli.pc).toBeLessThanOrEqual(none.lost);
    // Per jam: kedatangan tambahan hanya mengisi sisa kursi.
    expect(ahli.customers - none.customers).toBe(ahli.pc);
  });

  it('dijeda → tidak ada efek (sama persis dengan tanpa promosi)', () => {
    const none = scenario('none');
    const paused = scenario('paused');
    expect(paused.sums.pc).toBe(0);
    expect(paused.sums.customers).toBe(none.sums.customers);
    expect(paused.sums.sold).toBe(none.sums.sold);
  });

  it('menu Pegawai menampilkan kontribusi hari ini, 7 hari, gaji promosi, kursi & popularitas', () => {
    const { r, a, sums } = scenario('pemula', { hours: 30 });
    const v = staffView(r, a);
    expect(v.promo.week.customers).toBe(sums.pc);
    expect(v.promo.week.revenue).toBe(sums.pr);
    expect(v.promo.weekWages).toBeGreaterThan(0);
    expect(v.promo.seatsPerHour).toBe(6);
    expect(v.promo.popularity).toBeGreaterThanOrEqual(0);
    expect(parseServerMessage(JSON.stringify(v))).not.toBeNull();
    audit(r);
  });
});
