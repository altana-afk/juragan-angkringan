import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import { parseServerMessage } from '../../src/multiplayer/shared/protocol';
import type { BuildingState, InventoryMsg, ServerMessage, StallMsg, WorldMsg } from '../../src/multiplayer/shared/protocol';
import { storageCapacity, upgradeCost } from '../../src/multiplayer/shared/production/productionRules';
import { capacityLoss, DEMOLISH_CONFIG, demolishRefund, investedCost } from '../../src/multiplayer/shared/world/demolishRules';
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
const money = (r: ReturnType<typeof room>, uid: string, n = 5_000_000) => r.core.world.credit(uid, n, 'uji', null, 0, 0);
const inv = (c: Conn) => c.last('inv') as InventoryMsg;
const qty = (c: Conn, item: string) => inv(c).items.find((i) => i.item === item)?.qty ?? 0;
const buildingOn = (c: Conn, plot: string) =>
  [...c.sent].reverse().flatMap((m) => (m.t === 'building' ? [m.building] : m.t === 'world' ? m.buildings : [])).find((b: BuildingState) => b.plotId === plot)!;
const audit = (r: ReturnType<typeof room>) => {
  const t = r.core.world.auditTotals();
  expect(t.balances).toBe(t.ledger);
};
const ledgerSum = (r: ReturnType<typeof room>, uid: string, reason: string) =>
  (r.raw.prepare('SELECT COALESCE(SUM(delta), 0) AS s FROM ledger WHERE uid = ? AND reason = ?').get(uid, reason) as { s: number }).s;
const buildingRows = (r: ReturnType<typeof room>, plot: string) => (r.raw.prepare('SELECT COUNT(*) AS n FROM buildings WHERE plot_id = ?').get(plot) as { n: number }).n;
const plotOwner = (r: ReturnType<typeof room>, plot: string) => (r.raw.prepare('SELECT owner_uid AS o FROM plots WHERE id = ?').get(plot) as { o: string | null }).o;

function setup(r: ReturnType<typeof room>, c: Conn, plot: string, type: string, wait = true) {
  expect(r.act(c, { a: 'buyPlot', plot }).ok).toBe(true);
  expect(r.act(c, { a: 'build', plot, type }).ok).toBe(true);
  if (wait) r.tick(BUILDING_BY_ID.get(type)!.buildMinutes * GAME_MIN + 1000);
  r.send(c, { t: 'resync' });
  return buildingOn(c, plot).id;
}

describe('Aturan bongkar (shared, M12)', () => {
  it('pengembalian 40% (berdiri) / 80% (batal bangun) dari biaya bangun + naik level; tanpa biaya bongkar', () => {
    const tahu = BUILDING_BY_ID.get('pabrik_tahu')!;
    expect(DEMOLISH_CONFIG).toEqual({ cost: 0, refundRatio: 0.4, cancelRefundRatio: 0.8 });
    expect(investedCost(tahu, 1)).toBe(320_000);
    expect(investedCost(tahu, 3)).toBe(320_000 + upgradeCost(tahu, 1)! + upgradeCost(tahu, 2)!);
    expect(demolishRefund(tahu, 1, false)).toBe(128_000);
    expect(demolishRefund(tahu, 1, true)).toBe(256_000);
    expect(demolishRefund(tahu, 3, false)).toBe(Math.floor(investedCost(tahu, 3) * 0.4));
  });
  it('kapasitas yang hilang hanya untuk gudang/cold storage yang sudah berdiri', () => {
    expect(capacityLoss('gudang', false)).toBe(storageCapacity(1, 0) - storageCapacity(0, 0));
    expect(capacityLoss('cold_storage', false)).toBe(storageCapacity(0, 1) - storageCapacity(0, 0));
    expect(capacityLoss('gudang', true)).toBe(0);
    expect(capacityLoss('sawah', false)).toBe(0);
  });
});

describe('Penghancuran bangunan (server, M12)', () => {
  it('pemilik menghancurkan bangunannya: plot kosong tapi tetap miliknya, 40% kembali, semua pemain menerima buildingGone', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    const id = setup(r, a, 'I05', 'pabrik_tahu');
    const before = r.core.world.balance('u_a');
    const res = r.act(a, { a: 'demolish', building: id });
    expect(res.ok).toBe(true);
    expect(buildingRows(r, 'I05')).toBe(0);
    expect(plotOwner(r, 'I05')).toBe('u_a');
    expect(r.core.world.balance('u_a')).toBe(before + 128_000);
    expect(ledgerSum(r, 'u_a', 'bongkar_bangunan')).toBe(128_000);
    for (const c of [a, b]) expect(c.sent.some((m) => m.t === 'buildingGone' && m.plotId === 'I05' && m.buildingId === id)).toBe(true);
    // Bangunan yang dihancurkan tidak disiarkan lagi sebagai "building" sesudah buildingGone.
    const goneAt = b.sent.findIndex((m) => m.t === 'buildingGone');
    expect(b.sent.slice(goneAt).some((m) => m.t === 'building' && m.building.id === id)).toBe(false);
    // Snapshot baru juga tanpa bangunan.
    r.send(b, { t: 'resync' });
    expect((b.last('world') as WorldMsg).buildings.some((x) => x.plotId === 'I05')).toBe(false);
    audit(r);
  });

  it('plot bisa dibangun lagi dengan jenis lain (ganti peternakan → tidak relevan zona; tahu → tempe)', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const id = setup(r, a, 'I05', 'pabrik_tahu');
    expect(r.act(a, { a: 'build', plot: 'I05', type: 'pabrik_tempe' }).code).toBe('plot_occupied');
    expect(r.act(a, { a: 'demolish', building: id }).ok).toBe(true);
    expect(r.act(a, { a: 'build', plot: 'I05', type: 'pabrik_tempe' }).ok).toBe(true);
    audit(r);
  });

  it('pemain lain tidak bisa menghancurkan bangunan yang bukan miliknya', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    const id = setup(r, a, 'I05', 'pabrik_tahu');
    expect(r.act(b, { a: 'demolish', building: id }).code).toBe('not_owner');
    expect(r.act(b, { a: 'demolish', building: 'tidak-ada' }).code).toBe('bad_building');
    expect(buildingRows(r, 'I05')).toBe(1);
    expect(b.sent.some((m) => m.t === 'buildingGone')).toBe(false);
  });

  it('batal saat konstruksi: 80% kembali', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const id = setup(r, a, 'I05', 'pabrik_tahu', false);
    const before = r.core.world.balance('u_a');
    expect(r.act(a, { a: 'demolish', building: id }).ok).toBe(true);
    expect(r.core.world.balance('u_a')).toBe(before + 256_000);
    expect(ledgerSum(r, 'u_a', 'batal_bangun')).toBe(256_000);
    audit(r);
  });

  it('naik level ikut dihitung; bangun-bongkar berulang selalu rugi', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    let id = setup(r, a, 'I05', 'pabrik_tahu');
    expect(r.act(a, { a: 'upgradeBuilding', building: id }).ok).toBe(true);
    const tahu = BUILDING_BY_ID.get('pabrik_tahu')!;
    let before = r.core.world.balance('u_a');
    expect(r.act(a, { a: 'demolish', building: id }).ok).toBe(true);
    expect(r.core.world.balance('u_a') - before).toBe(Math.floor((320_000 + upgradeCost(tahu, 1)!) * 0.4));
    const start = r.core.world.balance('u_a');
    for (let i = 0; i < 3; i++) {
      expect(r.act(a, { a: 'build', plot: 'I05', type: 'pabrik_tahu' }).ok).toBe(true);
      r.send(a, { t: 'resync' });
      id = buildingOn(a, 'I05').id;
      before = r.core.world.balance('u_a');
      expect(r.act(a, { a: 'demolish', building: id }).ok).toBe(true);
    }
    expect(r.core.world.balance('u_a')).toBeLessThan(start);
    audit(r);
  });

  it('siklus yang sudah selesai masuk gudang dulu; progres yang belum selesai hilang tanpa barang hilang/dobel', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const id = setup(r, a, 'F07', 'sawah');
    const sawah = BUILDING_BY_ID.get('sawah')!.production!;
    r.tick(sawah.cycleMinutes * GAME_MIN * 1.5); // 1 siklus selesai + setengah siklus
    expect(r.act(a, { a: 'demolish', building: id }).ok).toBe(true);
    expect(qty(a, 'gabah')).toBe(sawah.outputs.gabah);
    r.tick(sawah.cycleMinutes * GAME_MIN * 3);
    r.send(a, { t: 'resync' });
    expect(qty(a, 'gabah')).toBe(sawah.outputs.gabah); // tidak bertambah: bangunan sudah tidak ada
    expect(ledgerSum(r, 'u_a', 'produksi')).toBe(-sawah.opCost);
    audit(r);
  });

  it('gudang: ditolak jika isi tidak muat setelah kapasitas berkurang; berhasil setelah barang dikurangi', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const id = setup(r, a, 'G01', 'gudang');
    const cap = storageCapacity(1, 0);
    expect(inv(a).capacity).toBe(cap);
    const base = storageCapacity(0, 0);
    expect(r.act(a, { a: 'buyGoods', item: 'gabah', qty: base + 50 }).ok).toBe(true);
    const res = r.act(a, { a: 'demolish', building: id });
    expect(res.code).toBe('storage_overflow');
    expect(buildingRows(r, 'G01')).toBe(1);
    expect(qty(a, 'gabah')).toBe(base + 50); // tidak ada barang dibuang
    expect(r.act(a, { a: 'sellGoods', item: 'gabah', qty: 50 }).ok).toBe(true);
    expect(r.act(a, { a: 'demolish', building: id }).ok).toBe(true);
    expect(inv(a).capacity).toBe(base);
    expect(qty(a, 'gabah')).toBe(base);
    audit(r);
  });

  it('idempotent: aksi yang sama dikirim dua kali hanya mengembalikan uang sekali', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const id = setup(r, a, 'I05', 'pabrik_tahu');
    const first = r.act(a, { a: 'demolish', building: id }, 'act_demolish_once');
    const again = r.act(a, { a: 'demolish', building: id }, 'act_demolish_once');
    expect(first.ok).toBe(true);
    expect(again.ok).toBe(true);
    expect(again.replay).toBe(true);
    expect(ledgerSum(r, 'u_a', 'bongkar_bangunan')).toBe(128_000);
    expect(a.sent.filter((m) => m.t === 'buildingGone').length).toBe(1);
    audit(r);
  });

  it('pajak & perawatan berhenti setelah dibongkar (gudang tidak lagi ditagih perawatan)', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const id = setup(r, a, 'G01', 'gudang');
    expect(r.act(a, { a: 'demolish', building: id }).ok).toBe(true);
    const before = r.core.world.balance('u_a');
    r.tick(1440 * GAME_MIN * 2);
    r.send(a, { t: 'resync' });
    // Hanya pajak plot kecil yang ditagih (perawatan gudang Rp2.000/hari tidak lagi).
    const paid = before - r.core.world.balance('u_a');
    expect(paid).toBe(2 * 2_000);
  });
});

describe('Client menerima buildingGone (bug 6 Des: plot tetap tampak berbangunan)', () => {
  it('parseServerMessage tidak membuang pesan buildingGone', () => {
    const msg = parseServerMessage(JSON.stringify({ t: 'buildingGone', plotId: 'L04', buildingId: 'b1' }));
    expect(msg).toEqual({ t: 'buildingGone', plotId: 'L04', buildingId: 'b1' });
  });
  it('setiap jenis pesan yang dikirim server dalam alur bongkar lolos parser client', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const id = setup(r, a, 'I05', 'pabrik_tahu');
    a.sent.length = 0;
    expect(r.act(a, { a: 'demolish', building: id }).ok).toBe(true);
    for (const m of a.sent) expect(parseServerMessage(JSON.stringify(m)), m.t).not.toBeNull();
  });
});
