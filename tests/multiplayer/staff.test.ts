import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import { parseServerMessage } from '../../src/multiplayer/shared/protocol';
import type { ServerMessage, StaffMsg, StallMsg } from '../../src/multiplayer/shared/protocol';

import { candidatesFor, hireCostOf, STAFF_CONFIG, STAFF_SPECS, wageOf, type StaffSpec } from '../../src/multiplayer/shared/staff/staffRules';
import { WORLD_CONFIG } from '../../src/multiplayer/shared/world/worldConfig';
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
const staffView = (r: ReturnType<typeof room>, c: Conn) => {
  r.send(c, { t: 'staff', open: true });
  return c.last('staff') as StaffMsg;
};
const hire = (r: ReturnType<typeof room>, c: Conn, spec: StaffSpec, slot = 0) => {
  const v = staffView(r, c);
  return r.act(c, { a: 'hireStaff', spec, slot, day: v.day });
};
const ledgerSum = (r: ReturnType<typeof room>, uid: string, reason: string) =>
  (r.raw.prepare('SELECT COALESCE(SUM(delta), 0) AS s FROM ledger WHERE uid = ? AND reason = ?').get(uid, reason) as { s: number }).s;
const empCount = (r: ReturnType<typeof room>, uid: string) => (r.raw.prepare('SELECT COUNT(*) AS n FROM employees WHERE uid = ?').get(uid) as { n: number }).n;

describe('Aturan pegawai (shared, M14)', () => {
  it('angka tingkat & biaya rekrut 10× gaji sesuai keputusan', () => {
    expect(wageOf('stall', 'pemula')).toBe(5_000);
    expect(wageOf('promo', 'ahli')).toBe(20_000);
    expect(wageOf('production', 'terampil')).toBe(9_000);
    expect(hireCostOf('promo', 'terampil')).toBe(120_000);
    expect(STAFF_CONFIG.specs.promo.ahli.arrivalBonus).toBe(0.35);
    expect(STAFF_CONFIG.specs.stall.terampil.cookMinutes).toBe(40);
    expect(STAFF_CONFIG.specs.production.pemula.checkHours).toBe(4);
  });

  it('kandidat deterministik, berganti tiap hari game, selalu ada Pemula, tingkat ~60/30/10', () => {
    expect(candidatesFor('room1', 'u_a', 'stall', 5)).toEqual(candidatesFor('room1', 'u_a', 'stall', 5));
    expect(candidatesFor('room1', 'u_a', 'stall', 5)).not.toEqual(candidatesFor('room1', 'u_a', 'stall', 6));
    const count = { pemula: 0, terampil: 0, ahli: 0 };
    for (let d = 0; d < 500; d++)
      for (const spec of STAFF_SPECS) {
        const cs = candidatesFor('room1', 'u_a', spec, d);
        expect(cs).toHaveLength(3);
        expect(cs.some((c) => c.tier === 'pemula')).toBe(true);
        expect(new Set(cs.map((c) => c.name)).size).toBe(3);
        for (const c of cs) count[c.tier]++;
      }
    const total = count.pemula + count.terampil + count.ahli;
    expect(count.ahli / total).toBeGreaterThan(0.05);
    expect(count.ahli / total).toBeLessThan(0.15);
    expect(count.pemula / total).toBeGreaterThan(0.55);
  });
});

describe('Pegawai (server, M14)', () => {
  it('rekrut: biaya dipotong sesuai kandidat versi server; maks 1 per spesialisasi; muncul di menu', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const v = staffView(r, a);
    const c = v.candidates.promo[1]!;
    const before = r.core.world.balance('u_a');
    expect(r.act(a, { a: 'hireStaff', spec: 'promo', slot: 1, day: v.day }).ok).toBe(true);
    expect(r.core.world.balance('u_a')).toBe(before - c.hireCost);
    const after = staffView(r, a);
    expect(after.employees).toEqual([expect.objectContaining({ spec: 'promo', name: c.name, tier: c.tier, wage: c.wage, status: 'active' })]);
    expect(after.log[0]).toMatchObject({ kind: 'hire', amount: c.hireCost });
    expect(hire(r, a, 'promo', 0).code).toBe('staff_exists');
    expect(hire(r, a, 'stall').ok).toBe(true);
    expect(hire(r, a, 'production').ok).toBe(true);
    expect(empCount(r, 'u_a')).toBe(3);
    audit(r);
  });

  it('kandidat hari lalu ditolak; urutan/spesialisasi tidak valid ditolak; saldo kurang ditolak tanpa perubahan', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const v = staffView(r, a);
    r.tick(DAY);
    expect(r.act(a, { a: 'hireStaff', spec: 'stall', slot: 0, day: v.day }).code).toBe('offer_changed');
    const v2 = staffView(r, a);
    expect(r.act(a, { a: 'hireStaff', spec: 'stall', slot: 7, day: v2.day }).code).toBe('bad_slot');
    expect(r.act(a, { a: 'hireStaff', spec: 'koki', slot: 0, day: v2.day })).toBeUndefined(); // ditolak parser (bukan aksi)
    r.core.world.charge('u_a', r.core.world.balance('u_a'), 'uji', 'kuras', 0, 0);
    expect(r.act(a, { a: 'hireStaff', spec: 'stall', slot: 0, day: v2.day }).code).toBe('insufficient_funds');
    expect(empCount(r, 'u_a')).toBe(0);
  });

  it('gaji per hari game, juga saat offline; tidak dobel walau dihitung berulang', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const v = staffView(r, a);
    const wage = v.candidates.stall[0]!.wage;
    expect(hire(r, a, 'stall', 0).ok).toBe(true);
    r.leave(a);
    r.tick(DAY * 5 + 1000);
    const a2 = r.join('u_a', 'alice');
    staffView(r, a2);
    staffView(r, a2);
    r.send(a2, { t: 'resync' });
    expect(ledgerSum(r, 'u_a', 'gaji_pegawai')).toBe(-5 * wage);
    audit(r);
  });

  it('dijeda: tidak digaji; dilanjutkan: digaji lagi', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const wage = staffView(r, a).candidates.stall[0]!.wage;
    expect(hire(r, a, 'stall', 0).ok).toBe(true);
    const id = staffView(r, a).employees[0]!.id;
    expect(r.act(a, { a: 'pauseStaff', employee: id, paused: true }).ok).toBe(true);
    expect(staffView(r, a).employees[0]!.status).toBe('paused');
    r.tick(DAY * 3);
    staffView(r, a);
    expect(ledgerSum(r, 'u_a', 'gaji_pegawai')).toBe(0);
    expect(r.act(a, { a: 'pauseStaff', employee: id, paused: false }).ok).toBe(true);
    r.tick(DAY * 2);
    expect(staffView(r, a).employees[0]!.status).toBe('active');
    expect(ledgerSum(r, 'u_a', 'gaji_pegawai')).toBe(-2 * wage);
  });

  it('gaji tidak terbayar → mogok; terbayar lagi → bekerja; 3 hari tertunggak → keluar', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const v = staffView(r, a);
    const wage = v.candidates.stall[0]!.wage;
    expect(hire(r, a, 'stall', 0).ok).toBe(true);
    r.core.world.charge('u_a', r.core.world.balance('u_a'), 'uji', 'kuras', 0, 0);
    r.tick(DAY);
    let s = staffView(r, a);
    expect(s.employees[0]).toMatchObject({ status: 'strike', unpaidDays: 1 });
    expect(s.log[0]!.kind).toBe('strike');
    r.core.world.credit('u_a', wage, 'uji', null, 0, 0);
    r.tick(DAY);
    s = staffView(r, a);
    expect(s.employees[0]).toMatchObject({ status: 'active', unpaidDays: 0 });
    r.tick(DAY * 3);
    s = staffView(r, a);
    expect(s.employees).toEqual([]);
    expect(s.log[0]).toMatchObject({ kind: 'quit' });
    expect(r.core.world.balance('u_a')).toBe(0);
    audit(r);
  });

  it('berhentikan: hanya pemilik; gaji berhenti; slot spesialisasi bebas lagi', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    expect(hire(r, a, 'production').ok).toBe(true);
    const id = staffView(r, a).employees[0]!.id;
    expect(r.act(b, { a: 'fireStaff', employee: id }).code).toBe('not_owner');
    expect(r.act(b, { a: 'pauseStaff', employee: id, paused: true }).code).toBe('not_owner');
    expect(staffView(r, b).employees).toEqual([]); // budi tidak melihat pegawai alice
    expect(r.act(a, { a: 'fireStaff', employee: id }).ok).toBe(true);
    expect(r.act(a, { a: 'fireStaff', employee: id }).code).toBe('staff_gone');
    r.tick(DAY * 2);
    staffView(r, a);
    expect(ledgerSum(r, 'u_a', 'gaji_pegawai')).toBe(0);
    expect(hire(r, a, 'production').ok).toBe(true);
  });

  it('rekrut idempotent: kiriman ulang tidak memotong biaya dua kali', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const v = staffView(r, a);
    const one = r.act(a, { a: 'hireStaff', spec: 'stall', slot: 0, day: v.day }, 'act_hire_once');
    const two = r.act(a, { a: 'hireStaff', spec: 'stall', slot: 0, day: v.day }, 'act_hire_once');
    expect(one.ok).toBe(true);
    expect(two).toMatchObject({ ok: true, replay: true });
    expect(ledgerSum(r, 'u_a', 'rekrut_pegawai')).toBe(-v.candidates.stall[0]!.hireCost);
  });

  it('semua pesan menu Pegawai lolos parser client', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    a.sent.length = 0;
    expect(hire(r, a, 'promo').ok).toBe(true);
    for (const m of a.sent) expect(parseServerMessage(JSON.stringify(m)), m.t).not.toBeNull();
  });
});

describe('Perbaikan pajak offline (M14)', () => {
  it('offline lebih dari 7 hari game: semua hari ditagih (dulu hanya 7)', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    expect(r.act(a, { a: 'buyPlot', plot: 'I05' }).ok).toBe(true);
    r.send(a, { t: 'resync' });
    r.leave(a);
    r.tick(DAY * 12 + 1000);
    const a2 = r.join('u_a', 'alice');
    r.send(a2, { t: 'resync' });
    expect(-ledgerSum(r, 'u_a', 'pajak_perawatan')).toBe(12 * WORLD_CONFIG.plotSizes.small.dailyTax);
    audit(r);
  });
});
