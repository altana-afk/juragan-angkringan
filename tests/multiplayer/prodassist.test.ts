import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import { parseClientMessage, parseServerMessage } from '../../src/multiplayer/shared/protocol';
import type { ServerMessage, StaffMsg, StallMsg } from '../../src/multiplayer/shared/protocol';

import { parseProductionSettings } from '../../src/multiplayer/shared/staff/staffRules';
import { BUILDING_BY_ID } from '../../src/multiplayer/shared/world/buildings';
import type { BuildingState } from '../../src/multiplayer/shared/protocol';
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
const money = (r: ReturnType<typeof room>, uid: string, n = 5_000_000) => r.core.world.credit(uid, n, 'uji', null, 0, 0);
const audit = (r: ReturnType<typeof room>) => {
  const t = r.core.world.auditTotals();
  expect(t.balances).toBe(t.ledger);
};
const staffView = (r: ReturnType<typeof room>, c: Conn) => {
  r.send(c, { t: 'staff', open: true });
  return c.last('staff') as StaffMsg;
};
const hireProd = (r: ReturnType<typeof room>, c: Conn) => {
  const v = staffView(r, c);
  expect(r.act(c, { a: 'hireStaff', spec: 'production', slot: 0, day: v.day }).ok).toBe(true);
  return staffView(r, c).employees.find((e) => e.spec === 'production')!;
};
const setProd = (r: ReturnType<typeof room>, c: Conn, employee: string, settings: Record<string, unknown>) => r.act(c, { a: 'setStaffSettings', employee, settings });
const invOf = (r: ReturnType<typeof room>, uid: string, item: string) =>
  (r.raw.prepare('SELECT COALESCE(SUM(qty), 0) AS n FROM inventory WHERE uid = ? AND item = ?').get(uid, item) as { n: number }).n;
const logs = (r: ReturnType<typeof room>, uid: string, kind: string) =>
  r.raw.prepare('SELECT detail, amount FROM staff_log WHERE uid = ? AND kind = ? ORDER BY id').all(uid, kind) as { detail: string; amount: number }[];
const ledgerSum = (r: ReturnType<typeof room>, uid: string, reason: string) =>
  (r.raw.prepare('SELECT COALESCE(SUM(delta), 0) AS s FROM ledger WHERE uid = ? AND reason = ?').get(uid, reason) as { s: number }).s;
const buildingOn = (c: Conn, plot: string) =>
  [...c.sent].reverse().flatMap((m) => (m.t === 'building' ? [m.building] : m.t === 'world' ? m.buildings : [])).find((b: BuildingState) => b.plotId === plot)!;
function setup(r: ReturnType<typeof room>, c: Conn, plot: string, type: string) {
  expect(r.act(c, { a: 'buyPlot', plot }).ok).toBe(true);
  expect(r.act(c, { a: 'build', plot, type }).ok).toBe(true);
  r.tick(BUILDING_BY_ID.get(type)!.buildMinutes * GAME_MIN + 1000);
  r.send(c, { t: 'resync' });
  return buildingOn(c, plot).id;
}
const buyCfg = (extra: Record<string, unknown> = {}) => ({ buyInputs: { on: true, items: { gabah: { on: true, min: 0, target: 40 } }, dailyBudget: 200_000, maxQtyPerDay: 200, maxPricePct: 200, ...extra } });

describe('Asisten Produksi — pengaturan (M17)', () => {
  it('parser: bawaan semua mati, batas dijepit, target ≥ min, ID aneh dibuang', () => {
    const d = parseProductionSettings(null);
    expect([d.warehouse.on, d.sellExpiring.on, d.buyInputs.on]).toEqual([false, false, false]);
    const p = parseProductionSettings({
      warehouse: { on: true, warnPct: 5, caps: { gabah: { cap: 99_999, sellExcess: true }, 'x y': { cap: 1 } } },
      sellExpiring: { on: 'ya', hours: 0 },
      buyInputs: { on: true, buildings: ['b1', 5, '!!'], items: { gabah: { on: true, min: 50, target: 10 } }, dailyBudget: -5, maxPricePct: 9999 },
    });
    expect(p.warehouse.warnPct).toBe(50);
    expect(p.warehouse.caps).toEqual({ gabah: { cap: 5_000, sellExcess: true } });
    expect(p.sellExpiring).toEqual({ on: false, hours: 1 });
    expect(p.buyInputs.buildings).toEqual(['b1']);
    expect(p.buyInputs.items.gabah).toEqual({ on: true, min: 50, target: 50 });
    expect(p.buyInputs.dailyBudget).toBe(0);
    expect(p.buyInputs.maxPricePct).toBe(500);
  });

  it('hanya pemilik yang bisa mengatur; pengaturan & data gudang tampil di layar Pegawai', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    const e = hireProd(r, a);
    expect(e.checkHours).toBe(4);
    expect(setProd(r, b, e.id, buyCfg()).code).toBe('not_owner');
    expect(setProd(r, a, e.id, buyCfg()).ok).toBe(true);
    const v = staffView(r, a);
    expect(v.employees[0]!.prodSettings!.buyInputs.on).toBe(true);
    expect(v.production!.capacity).toBeGreaterThan(0);
    expect(parseServerMessage(JSON.stringify(v))).not.toBeNull();
  });
});

describe('Asisten Produksi — beli bahan input (M17)', () => {
  it('produksi tetap berjalan saat pemilik offline; belanja dalam anggaran; uang tercatat', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    setup(r, a, 'I05', 'penggilingan_padi');
    const e = hireProd(r, a);
    expect(setProd(r, a, e.id, buyCfg()).ok).toBe(true);
    r.leave(a);
    r.tick(DAY);
    const a2 = r.join('u_a', 'alice');
    staffView(r, a2);
    expect(invOf(r, 'u_a', 'beras')).toBeGreaterThan(0);
    const spent = -ledgerSum(r, 'u_a', 'asisten_beli');
    expect(spent).toBeGreaterThan(0);
    expect(spent).toBeLessThanOrEqual(200_000 * 2); // paling banyak dua hari game tersentuh
    expect(logs(r, 'u_a', 'buy_input').length).toBeGreaterThan(0);
    audit(r);
  });

  it('anggaran / izin / harga tidak cukup → tidak membeli; gagal dicatat sekali per hari', () => {
    for (const [cfg, reason] of [
      [buyCfg({ dailyBudget: 1_000 }), 'budget'],
      [buyCfg({ items: { gabah: { on: false, min: 0, target: 40 } } }), 'not_allowed'],
      [buyCfg({ maxPricePct: 50 }), 'price'],
      [buyCfg({ maxQtyPerDay: 5 }), 'qty_limit'],
    ] as const) {
      const r = room();
      const a = r.join('u_a', 'alice');
      money(r, 'u_a');
      setup(r, a, 'I05', 'penggilingan_padi');
      const e = hireProd(r, a);
      expect(setProd(r, a, e.id, cfg).ok).toBe(true);
      for (let i = 0; i < 4; i++) {
        r.tick(5 * HOUR);
        staffView(r, a);
      }
      expect(ledgerSum(r, 'u_a', 'asisten_beli')).toBe(0);
      expect(invOf(r, 'u_a', 'gabah')).toBe(0);
      const f = logs(r, 'u_a', 'prod_fail');
      expect(f.length).toBeGreaterThanOrEqual(1);
      expect(f.length).toBeLessThanOrEqual(2); // satu per hari game
      expect(f[0]!.detail).toBe(`gabah:${reason}`);
      audit(r);
    }
  });

  it('pegawai dijeda → tidak bekerja sama sekali', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    setup(r, a, 'I05', 'penggilingan_padi');
    const e = hireProd(r, a);
    expect(setProd(r, a, e.id, buyCfg()).ok).toBe(true);
    // Saat dijeda, kerja sampai detik itu dihitung dulu (boleh sudah membeli); sesudahnya tidak ada pembelian lagi.
    expect(r.act(a, { a: 'pauseStaff', employee: e.id, paused: true }).ok).toBe(true);
    const bought = ledgerSum(r, 'u_a', 'asisten_beli');
    const gabah = invOf(r, 'u_a', 'gabah');
    r.tick(2 * DAY);
    staffView(r, a);
    r.send(a, { t: 'settle' });
    expect(ledgerSum(r, 'u_a', 'asisten_beli')).toBe(bought);
    expect(invOf(r, 'u_a', 'gabah')).toBeLessThanOrEqual(gabah);
  });
});

describe('Asisten Produksi — jual barang hampir basi (M17)', () => {
  it('menjual batch yang sisa umurnya ≤ batas; stok cadangan (bahan siklus) tidak dijual', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const e = hireProd(r, a);
    expect(r.act(a, { a: 'buyGoods', item: 'daging', qty: 30 }).ok).toBe(true); // umur 2 hari
    expect(r.act(a, { a: 'buyGoods', item: 'gabah', qty: 30 }).ok).toBe(true); // umur 60 hari
    expect(setProd(r, a, e.id, { sellExpiring: { on: true, hours: 48 } }).ok).toBe(true);
    r.tick(5 * HOUR);
    staffView(r, a);
    expect(invOf(r, 'u_a', 'daging')).toBe(0);
    expect(invOf(r, 'u_a', 'gabah')).toBe(30);
    expect(ledgerSum(r, 'u_a', 'asisten_jual')).toBeGreaterThan(0);
    expect(logs(r, 'u_a', 'sell_expiring')[0]!.detail).toBe('daging:30');
    audit(r);
  });

  it('bahan siklus bangunan yang menyala dicadangkan', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const id = setup(r, a, 'I02', 'olahan_daging');
    expect(r.act(a, { a: 'toggleBuilding', building: id, on: false }).ok).toBe(true);
    expect(r.act(a, { a: 'buyGoods', item: 'daging', qty: 15 }).ok).toBe(true);
    expect(r.act(a, { a: 'toggleBuilding', building: id, on: true }).ok).toBe(true);
    const e = hireProd(r, a);
    expect(setProd(r, a, e.id, { sellExpiring: { on: true, hours: 48 } }).ok).toBe(true);
    r.tick(5 * HOUR);
    staffView(r, a);
    // 10 daging dipakai siklus pertama / dicadangkan → paling banyak 5 terjual.
    expect(logs(r, 'u_a', 'sell_expiring')[0]?.detail ?? 'daging:0').toMatch(/^daging:[0-5]$/);
    expect(invOf(r, 'u_a', 'daging') + Number((logs(r, 'u_a', 'sell_expiring')[0]?.detail ?? 'daging:0').split(':')[1])).toBeGreaterThanOrEqual(5);
    audit(r);
  });
});

describe('Asisten Produksi — manajemen gudang (M17)', () => {
  it('jual kelebihan di atas batas (barang yang diizinkan saja), tanpa membuang barang', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const e = hireProd(r, a);
    expect(r.act(a, { a: 'buyGoods', item: 'gabah', qty: 60 }).ok).toBe(true);
    expect(r.act(a, { a: 'buyGoods', item: 'kedelai', qty: 60 }).ok).toBe(true);
    expect(setProd(r, a, e.id, { warehouse: { on: true, caps: { gabah: { cap: 25, sellExcess: true }, kedelai: { cap: 25, sellExcess: false } } } }).ok).toBe(true);
    r.tick(5 * HOUR);
    staffView(r, a);
    expect(invOf(r, 'u_a', 'gabah')).toBe(25);
    expect(invOf(r, 'u_a', 'kedelai')).toBe(60);
    expect(logs(r, 'u_a', 'sell_excess')[0]!.detail).toBe('gabah:35');
    expect(logs(r, 'u_a', 'prod_fail').map((l) => l.detail)).toEqual(['kedelai:over_cap']);
    audit(r);
  });

  it('jeda bangunan saat hasil melebihi batas, lanjut sendiri saat stok turun; dimatikan → jeda dilepas', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    setup(r, a, 'F07', 'sawah');
    const e = hireProd(r, a);
    expect(setProd(r, a, e.id, { warehouse: { on: true, pauseOverCap: true, caps: { gabah: { cap: 30, sellExcess: false } } } }).ok).toBe(true);
    r.tick(DAY + 5 * HOUR);
    staffView(r, a);
    expect(buildingOn(a, 'F07').halt).toBe('assist');
    expect(logs(r, 'u_a', 'prod_pause')).toHaveLength(1);
    const gabah = invOf(r, 'u_a', 'gabah');
    r.tick(DAY);
    staffView(r, a);
    expect(invOf(r, 'u_a', 'gabah')).toBe(gabah); // tidak berproduksi saat dijeda
    expect(r.act(a, { a: 'sellGoods', item: 'gabah', qty: gabah }).ok).toBe(true);
    r.tick(5 * HOUR);
    staffView(r, a);
    expect(buildingOn(a, 'F07').running).toBe(true);
    expect(logs(r, 'u_a', 'prod_resume')).toHaveLength(1);
    // Lagi melebihi → dijeda; lalu asisten dijeda pemilik → jeda bangunan dilepas.
    r.tick(DAY + 5 * HOUR);
    staffView(r, a);
    expect(buildingOn(a, 'F07').halt).toBe('assist');
    expect(r.act(a, { a: 'pauseStaff', employee: e.id, paused: true }).ok).toBe(true);
    staffView(r, a);
    expect(buildingOn(a, 'F07').halt).toBeNull();
    audit(r);
  });
});

describe('Asisten Produksi — regresi: pembelian bahan tidak terjadi (laporan 6 Des)', () => {
  const tempe = (r: ReturnType<typeof room>, a: Conn) => setup(r, a, 'I02', 'pabrik_tempe');
  const kedelaiCfg = (item: Record<string, unknown> | null) => ({
    buyInputs: { on: true, buildings: [], items: item ? { kedelai: item } : {}, dailyBudget: 1_000_000, maxQtyPerDay: 200, maxPricePct: 120 },
  });

  it('pengaturan lama ("Beli sampai" diisi, sakelar bawaan mati) tetap membeli; bangunan baru tidak menunggu siklus habis', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    tempe(r, a);
    const e = hireProd(r, a);
    // Tersimpan persis seperti layar versi pertama (tanpa penanda versi).
    r.raw.prepare('UPDATE employees SET settings = ? WHERE id = ?').run(JSON.stringify(kedelaiCfg({ on: false, min: 0, target: 20 })), e.id);
    r.tick(HOUR);
    r.send(a, { t: 'settle' });
    expect(invOf(r, 'u_a', 'kedelai')).toBe(20);
    expect(logs(r, 'u_a', 'buy_input')[0]!.detail).toBe('kedelai:20');
    // Siklus 12 jam game selesai dengan bahan yang sudah dibeli → tempe jadi, bangunan tetap berjalan.
    r.tick(12 * HOUR);
    r.send(a, { t: 'settle' });
    expect(invOf(r, 'u_a', 'tempe')).toBeGreaterThan(0);
    r.send(a, { t: 'resync' });
    expect(buildingOn(a, 'I02').halt).toBeNull();
    audit(r);
  });

  it('bahan tanpa aturan = diizinkan sampai kebutuhan satu siklus; larangan tegas dihormati dan tampil sebagai kendala', () => {
    for (const [item, bought] of [[null, 10], [{ on: false, min: 0, target: 20 }, 0]] as const) {
      const r = room();
      const a = r.join('u_a', 'alice');
      money(r, 'u_a');
      tempe(r, a);
      const e = hireProd(r, a);
      expect(setProd(r, a, e.id, kedelaiCfg(item)).ok).toBe(true);
      r.tick(HOUR);
      r.send(a, { t: 'settle' });
      expect(invOf(r, 'u_a', 'kedelai')).toBe(bought);
      if (!bought) expect(logs(r, 'u_a', 'prod_fail')[0]!.detail).toBe('kedelai:not_allowed');
      audit(r);
    }
  });

  it('bangunan yang berhenti karena bahan langsung dibelikan & jalan lagi saat dihitung', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    tempe(r, a);
    r.tick(12 * HOUR + 1000);
    r.send(a, { t: 'resync' });
    expect(buildingOn(a, 'I02').halt).toBe('inputs');
    const e = hireProd(r, a);
    expect(setProd(r, a, e.id, kedelaiCfg({ on: true, min: 0, target: 20 })).ok).toBe(true);
    r.tick(HOUR);
    r.send(a, { t: 'settle' });
    expect(invOf(r, 'u_a', 'kedelai')).toBe(20);
    expect(buildingOn(a, 'I02').halt).toBeNull();
    audit(r);
  });

  it('pesan settle dibatasi & tidak mengubah apa pun tanpa asisten', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    tempe(r, a);
    const before = r.core.world.balance('u_a');
    for (let i = 0; i < 5; i++) r.send(a, { t: 'settle' });
    expect(r.core.world.balance('u_a')).toBe(before);
    expect(parseClientMessage(JSON.stringify({ t: 'settle' })).ok).toBe(true);
    audit(r);
  });
});

describe('Asisten Produksi — daftar bangunan berisi ID lama', () => {
  it('bangunan yang dikelola sudah dibongkar → kembali ke semua bangunan, tetap membeli', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const id = setup(r, a, 'I02', 'pabrik_tempe');
    const e = hireProd(r, a);
    expect(setProd(r, a, e.id, { buyInputs: { on: true, buildings: ['bld_lama'], items: {}, dailyBudget: 1_000_000, maxQtyPerDay: 200, maxPricePct: 120 } }).ok).toBe(true);
    expect(staffView(r, a).employees[0]!.prodSettings!.buyInputs.buildings).toEqual([]);
    r.tick(HOUR);
    r.send(a, { t: 'settle' });
    expect(invOf(r, 'u_a', 'kedelai')).toBe(10);
    void id;
    audit(r);
  });
});
