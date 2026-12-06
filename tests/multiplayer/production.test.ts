import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import type { BuildingState, InventoryMsg, ServerMessage, StallMsg } from '../../src/multiplayer/shared/protocol';
import { RECIPE_BY_ID, ingredientUnitCost } from '../../src/multiplayer/shared/stall/stallRules';
import { GOOD_BY_ID, PRODUCTION_CONFIG, sellPrice, storageCapacity, upgradeCost } from '../../src/multiplayer/shared/production/productionRules';
import { BUILDING_BY_ID } from '../../src/multiplayer/shared/world/buildings';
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
const inv = (c: Conn) => c.last('inv') as InventoryMsg;
const qty = (c: Conn, item: string) => inv(c).items.find((i) => i.item === item)?.qty ?? 0;
const buildingOn = (c: Conn, plot: string) =>
  [...c.sent].reverse().flatMap((m) => (m.t === 'building' ? [m.building] : m.t === 'world' ? m.buildings : [])).find((b: BuildingState) => b.plotId === plot)!;
const audit = (r: ReturnType<typeof room>) => {
  const t = r.core.world.auditTotals();
  expect(t.balances).toBe(t.ledger);
};

/** Beli plot + bangun + tunggu konstruksi selesai. */
function setup(r: ReturnType<typeof room>, c: Conn, plot: string, type: string) {
  expect(r.act(c, { a: 'buyPlot', plot }).ok).toBe(true);
  expect(r.act(c, { a: 'build', plot, type }).ok).toBe(true);
  r.tick(BUILDING_BY_ID.get(type)!.buildMinutes * GAME_MIN + 1000);
  r.send(c, { t: 'resync' });
  return buildingOn(c, plot).id;
}

describe('Produksi & gudang (server, M4)', () => {
  it('sawah menghasilkan gabah per siklus ke gudang pemilik, memotong biaya operasional; tidak dobel', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    setup(r, a, 'F07', 'sawah');
    const sawah = BUILDING_BY_ID.get('sawah')!.production!;
    r.tick(sawah.cycleMinutes * GAME_MIN * 2 + 1000); // dua siklus
    const before = r.core.world.balance('u_a');
    r.send(a, { t: 'resync' });
    expect(qty(a, 'gabah')).toBe(sawah.outputs.gabah! * 2);
    const ops = (r.raw.prepare("SELECT SUM(-delta) AS s FROM ledger WHERE uid='u_a' AND reason='produksi'").get() as { s: number }).s;
    expect(ops).toBe(sawah.opCost * 2);
    expect(r.core.world.balance('u_a')).toBeLessThanOrEqual(before);
    r.send(a, { t: 'resync' });
    r.send(a, { t: 'resync' });
    expect(qty(a, 'gabah')).toBe(sawah.outputs.gabah! * 2);
    audit(r);
  });

  it('produksi berjalan saat pemilik offline; gudang hanya dikirim ke pemilik', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    setup(r, a, 'F07', 'sawah');
    r.leave(a);
    r.tick(1440 * GAME_MIN + 1000);
    const b = r.join('u_b', 'budi');
    expect(inv(b).items).toEqual([]); // gudang budi sendiri, kosong
    expect(b.sent.some((m) => m.t === 'inv' && m.items.some((i) => i.item === 'gabah'))).toBe(false);
    const a2 = r.join('u_a', 'alice');
    expect(qty(a2, 'gabah')).toBe(40);
  });

  it('penggilingan memakai gabah dari gudang; tanpa bahan berhenti (halt=inputs) dan tidak berproduksi mundur', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    setup(r, a, 'I05', 'penggilingan_padi');
    r.tick(240 * GAME_MIN * 3);
    r.send(a, { t: 'resync' });
    expect(buildingOn(a, 'I05').halt).toBe('inputs');
    expect(qty(a, 'beras')).toBe(0);
    // Beli 20 gabah sekarang → siklus berikutnya baru dimulai sejak saat ini.
    expect(r.act(a, { a: 'buyGoods', item: 'gabah', qty: 20 }).ok).toBe(true);
    expect(qty(a, 'gabah')).toBe(20);
    r.send(a, { t: 'resync' });
    expect(qty(a, 'beras')).toBe(0);
    r.tick(240 * GAME_MIN + 1000);
    r.send(a, { t: 'resync' });
    expect(qty(a, 'beras')).toBe(16);
    expect(qty(a, 'gabah')).toBe(0);
    audit(r);
  });

  it('beli/jual bahan ke pasar NPC: harga satuan, kapasitas gudang, stok kurang ditolak', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const kedelai = GOOD_BY_ID.get('kedelai')!;
    const bal = r.core.world.balance('u_a');
    expect(r.act(a, { a: 'buyGoods', item: 'kedelai', qty: 50 }).ok).toBe(true);
    expect(r.core.world.balance('u_a')).toBe(bal - kedelai.unitPrice * 50);
    expect(r.act(a, { a: 'sellGoods', item: 'kedelai', qty: 60 }).code).toBe('not_enough');
    expect(r.act(a, { a: 'sellGoods', item: 'kedelai', qty: 10 }).ok).toBe(true);
    expect(r.core.world.balance('u_a')).toBe(bal - kedelai.unitPrice * 50 + sellPrice(kedelai) * 10);
    expect(r.act(a, { a: 'buyGoods', item: 'kedelai', qty: PRODUCTION_CONFIG.baseCapacity }).code).toBe('storage_full');
    expect(r.act(a, { a: 'buyGoods', item: 'emas', qty: 1 }).code).toBe('bad_item');
    expect(inv(a)).toMatchObject({ capacity: PRODUCTION_CONFIG.baseCapacity, used: 40 });
    audit(r);
  });

  it('gudang menambah kapasitas; cold storage memperpanjang umur barang mudah basi; barang basi dibuang', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    r.act(a, { a: 'buyGoods', item: 'tahu', qty: 10 });
    const plain = inv(a).items.find((i) => i.item === 'tahu')!.expiresGameMs;
    setup(r, a, 'G01', 'gudang');
    expect(inv(a).capacity).toBe(storageCapacity(1, 0));
    setup(r, a, 'G02', 'cold_storage');
    r.act(a, { a: 'buyGoods', item: 'tahu', qty: 10 });
    const items = inv(a).items.find((i) => i.item === 'tahu')!;
    expect(items.qty).toBe(20);
    r.tick(4 * 1440 * GAME_MIN); // tahu tanpa cold storage (3 hari) basi
    r.act(a, { a: 'buyGoods', item: 'teh', qty: 1 });
    expect(qty(a, 'tahu')).toBe(10);
    expect(inv(a).items.find((i) => i.item === 'tahu')!.expiresGameMs).toBeGreaterThan(plain);
    expect(inv(a).today.wasted + (r.raw.prepare("SELECT SUM(wasted) AS w FROM owner_days WHERE uid='u_a'").get() as { w: number }).w).toBeGreaterThan(0);
    audit(r);
  });

  it('masak memakai bahan dari gudang dulu, kekurangan dibeli dari pasar NPC', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const rec = [...RECIPE_BY_ID.values()].find((x) => x.unlock.type === 'start')!;
    const [item, per] = Object.entries(rec.ingredients)[0]!;
    r.act(a, { a: 'buyGoods', item, qty: per * 3 });
    const bal = r.core.world.balance('u_a');
    const res = r.act(a, { a: 'cook', recipe: rec.id, qty: 5 }); expect(res, JSON.stringify(res) + rec.id).toMatchObject({ ok: true });
    let expected = 0;
    for (const [k, v] of Object.entries(rec.ingredients)) expected += ingredientUnitCost(k) * (v * 5 - (k === item ? per * 3 : 0));
    expect(r.core.world.balance('u_a')).toBe(bal - Math.ceil(expected));
    expect(qty(a, item)).toBe(0);
    audit(r);
  });

  it('matikan/nyalakan & naik level hanya oleh pemilik; level menaikkan hasil', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    const id = setup(r, a, 'F07', 'sawah');
    expect(r.act(b, { a: 'toggleBuilding', building: id, on: false }).code).toBe('not_owner');
    expect(r.act(b, { a: 'upgradeBuilding', building: id }).code).toBe('not_owner');
    expect(r.act(a, { a: 'toggleBuilding', building: id, on: false }).ok).toBe(true);
    expect(buildingOn(b, 'F07')).toMatchObject({ running: false, halt: 'paused' }); // disiarkan ke semua
    r.tick(1440 * GAME_MIN + 1000);
    r.send(a, { t: 'resync' });
    expect(qty(a, 'gabah')).toBe(0);
    const bal = r.core.world.balance('u_a');
    expect(r.act(a, { a: 'upgradeBuilding', building: id }).ok).toBe(true);
    expect(r.core.world.balance('u_a')).toBeLessThanOrEqual(bal - upgradeCost(BUILDING_BY_ID.get('sawah')!, 1)!);
    r.act(a, { a: 'upgradeBuilding', building: id });
    expect(r.act(a, { a: 'upgradeBuilding', building: id }).code).toBe('max_level');
    r.act(a, { a: 'toggleBuilding', building: id, on: true });
    r.tick(1440 * GAME_MIN + 1000);
    r.send(a, { t: 'resync' });
    expect(qty(a, 'gabah')).toBe(80); // level 3 = 40 × 2
    audit(r);
  });

  it('pajak lahan & perawatan dipotong per hari game sekali saja; tak terbayar → produksi berhenti', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a', 200_000);
    setup(r, a, 'F07', 'sawah');
    const tax = WORLD_CONFIG.plotSizes.medium.dailyTax;
    r.tick(1440 * GAME_MIN * 2);
    r.send(a, { t: 'resync' });
    const paid = (r.raw.prepare("SELECT SUM(-delta) AS s FROM ledger WHERE uid='u_a' AND reason='pajak_perawatan'").get() as { s: number }).s;
    expect(paid % tax).toBe(0);
    expect(paid).toBeGreaterThan(0);
    r.send(a, { t: 'resync' });
    expect((r.raw.prepare("SELECT SUM(-delta) AS s FROM ledger WHERE uid='u_a' AND reason='pajak_perawatan'").get() as { s: number }).s).toBe(paid);
    // Kuras saldo → hari berikutnya pajak tak terbayar penuh → bangunan dimatikan dengan alasan dana.
    r.core.world.charge('u_a', r.core.world.balance('u_a'), 'uji', 'kuras', 0, 0);
    r.tick(1440 * GAME_MIN);
    r.send(a, { t: 'resync' });
    expect(buildingOn(a, 'F07')).toMatchObject({ running: false, halt: 'funds' });
    expect(r.core.world.balance('u_a')).toBe(0);
    audit(r);
  });

  it('aksi produksi idempotent: ID sama tidak memotong saldo dua kali', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const bal = r.core.world.balance('u_a');
    r.act(a, { a: 'buyGoods', item: 'gabah', qty: 10 }, 'same_buy_123');
    const again = r.act(a, { a: 'buyGoods', item: 'gabah', qty: 10 }, 'same_buy_123');
    expect(again.replay).toBe(true);
    expect(r.core.world.balance('u_a')).toBe(bal - GOOD_BY_ID.get('gabah')!.unitPrice * 10);
  });
});

describe('Produksi lanjut otomatis (perbaikan bug)', () => {
  it('berhenti karena gudang penuh → setelah menjual ke NPC langsung jalan lagi tanpa dimatikan/dinyalakan', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    setup(r, a, 'F07', 'sawah');
    // Isi gudang hampir penuh dengan kedelai → siklus sawah (40 gabah) tidak muat.
    let left = PRODUCTION_CONFIG.baseCapacity - 10;
    while (left > 0) {
      const n = Math.min(left, PRODUCTION_CONFIG.maxTrade);
      expect(r.act(a, { a: 'buyGoods', item: 'kedelai', qty: n }).ok).toBe(true);
      left -= n;
    }
    const sawah = BUILDING_BY_ID.get('sawah')!.production!;
    r.tick(sawah.cycleMinutes * GAME_MIN + 1000);
    r.send(a, { t: 'resync' });
    expect(buildingOn(a, 'F07').halt).toBe('storage');
    // Jual sebagian → server langsung mengirim bangunan berjalan lagi.
    expect(r.act(a, { a: 'sellGoods', item: 'kedelai', qty: 100 })).toMatchObject({ ok: true });
    expect(buildingOn(a, 'F07')).toMatchObject({ running: true, halt: null });
    // Siklus berikutnya menghasilkan gabah lagi.
    r.tick(sawah.cycleMinutes * GAME_MIN + 1000);
    r.send(a, { t: 'resync' });
    expect(qty(a, 'gabah')).toBe(sawah.outputs.gabah!);
    audit(r);
  });

  it('Matikan/Nyalakan langsung disiarkan sebagai status bangunan baru', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const id = setup(r, a, 'F07', 'sawah');
    expect(r.act(a, { a: 'toggleBuilding', building: id, on: false }).ok).toBe(true);
    expect(buildingOn(a, 'F07').running).toBe(false);
    expect(r.act(a, { a: 'toggleBuilding', building: id, on: true }).ok).toBe(true);
    expect(buildingOn(a, 'F07').running).toBe(true);
  });
});

describe('Migrasi room v3 → v4', () => {
  it('room lama dengan bangunan M2/M3 tetap utuh; bangunan mulai berproduksi sejak selesai dibangun', async () => {
    const { ROOM_MIGRATIONS, migrateRoom } = await import('../../server/multiplayer/src/room/schema');
    const storage = memoryRoomStorage();
    const sql = storage.sql;
    for (let v = 0; v < 3; v++) {
      sql.exec(ROOM_MIGRATIONS[v]!);
      sql.exec("INSERT INTO meta (key, value) VALUES ('schema_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", String(v + 1));
    }
    sql.exec("INSERT INTO plots (id, owner_uid) VALUES ('F07', 'u_a')");
    sql.exec("INSERT INTO buildings (id, plot_id, owner_uid, type, level, started_game_ms, ready_game_ms, created_at) VALUES ('b1', 'F07', 'u_a', 'sawah', 1, 0, 5000, 0)");
    expect(migrateRoom(sql)).toBe(ROOM_MIGRATIONS.length);
    const row = sql.exec<{ running: number; halt: string | null; cycle_start_game_ms: number }>("SELECT running, halt, cycle_start_game_ms FROM buildings WHERE id = 'b1'").one();
    expect(row).toEqual({ running: 1, halt: null, cycle_start_game_ms: 5000 });
  });
});
