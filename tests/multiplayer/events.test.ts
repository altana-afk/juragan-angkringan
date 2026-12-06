import { describe, expect, it } from 'vitest';
import { activeEvents, buyFactor, demandFactor, eventStartingOn, npcBuyUnit, npcSellUnit, opCostFactor, sellFactor, visibleEvents, type WorldEvent } from '../../src/multiplayer/shared/events/worldEvents';
import { GOOD_BY_ID, sellPrice } from '../../src/multiplayer/shared/production/productionRules';
import { MS_PER_GAME_HOUR } from '../../src/multiplayer/shared/worldClock';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import type { ServerMessage } from '../../src/multiplayer/shared/protocol';
import { memoryRoomStorage } from './helpers/sqlite';

const SEED = 'abcdefghjk';
/** Cari event pertama dengan jenis tertentu di room uji. */
function find(kind: WorldEvent['kind'], seed = SEED): WorldEvent {
  for (let d = 1; d < 400; d++) {
    const e = eventStartingOn(seed, d);
    if (e?.kind === kind) return e;
  }
  throw new Error(`tidak ada ${kind}`);
}

describe('Jadwal event dunia', () => {
  it('deterministik per room, hari pertama tenang, berbeda antar-room', () => {
    expect(eventStartingOn(SEED, 1)).toBeNull();
    for (let d = 1; d < 30; d++) expect(eventStartingOn(SEED, d)).toEqual(eventStartingOn(SEED, d));
    const a = Array.from({ length: 30 }, (_, i) => eventStartingOn(SEED, i + 1)?.id ?? '-').join();
    const b = Array.from({ length: 30 }, (_, i) => eventStartingOn('zzzzzzzzzz', i + 1)?.id ?? '-').join();
    expect(a).not.toBe(b);
    // Semua jenis muncul dalam setahun game.
    for (const k of ['festival', 'hujan', 'kelangkaan', 'panen', 'pesanan', 'listrik'] as const) expect(find(k).kind).toBe(k);
  });

  it('aktif hanya di rentang waktunya; pengumuman sebelum mulai', () => {
    const e = find('festival');
    expect(activeEvents(SEED, e.startMs - 1).some((x) => x.id === e.id)).toBe(false);
    expect(activeEvents(SEED, e.startMs).some((x) => x.id === e.id)).toBe(true);
    expect(activeEvents(SEED, e.endMs).some((x) => x.id === e.id)).toBe(false);
    expect(visibleEvents(SEED, e.startMs - MS_PER_GAME_HOUR).upcoming.some((x) => x.id === e.id)).toBe(true);
  });

  it('efek: festival hanya di lokasinya, kelangkaan menaikkan harga NPC, listrik menaikkan biaya produksi', () => {
    const f = find('festival');
    const mid = f.startMs + MS_PER_GAME_HOUR;
    const others = activeEvents(SEED, mid).filter((x) => x.id !== f.id && x.kind === 'hujan').length;
    expect(demandFactor(SEED, mid, f.location!)).toBeCloseTo(1.35 * (others ? 0.75 : 1));
    const k = find('kelangkaan');
    const g = GOOD_BY_ID.get(k.item!)!;
    const t = k.startMs + MS_PER_GAME_HOUR;
    const stacked = activeEvents(SEED, t).filter((x) => x.item === k.item && x.id !== k.id).length;
    if (!stacked) {
      expect(buyFactor(SEED, t, g.id)).toBe(1.5);
      expect(npcBuyUnit(g, SEED, t)).toBe(Math.ceil(g.unitPrice * 1.5));
      expect(npcSellUnit(g, SEED, t)).toBe(Math.floor(sellPrice(g) * 1.5));
    }
    const p = find('pesanan');
    expect(sellFactor(SEED, p.startMs + 1, p.item!)).toBeGreaterThanOrEqual(1.4 - 1e-9);
    const l = find('listrik');
    expect(opCostFactor(SEED, l.startMs + 1)).toBeGreaterThanOrEqual(1.5);
  });
});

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
}

describe('Event di server', () => {
  it('harga beli NPC saat kelangkaan dipotong server sesuai event', () => {
    const k = find('kelangkaan');
    const storage = memoryRoomStorage();
    let now = Date.UTC(2026, 11, 2, 10, 0, 0);
    const conns: Conn[] = [];
    let n = 0;
    const core = new RoomCore(storage, () => conns, () => now, {}, () => `id${++n}`);
    core.init({ id: SEED, name: 'Uji Event', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 });
    const c = new Conn();
    conns.push(c);
    core.admit('n1');
    core.accept(c, { uid: 'u_a', username: 'alice' });
    // Majukan waktu dunia ke tengah kelangkaan (skala 96: 1 ms nyata = 96 ms game).
    now += Math.ceil((k.startMs + MS_PER_GAME_HOUR - core.worldNow()) / 96);
    const g = GOOD_BY_ID.get(k.item!)!;
    const before = core.world.balance('u_a');
    core.message(c, JSON.stringify({ t: 'act', id: 'act_buy_zzzzzz', a: 'buyGoods', item: g.id, qty: 2 }));
    const res = c.sent.find((m) => m.t === 'result') as Extract<ServerMessage, { t: 'result' }>;
    expect(res.ok).toBe(true);
    expect(before - core.world.balance('u_a')).toBe(npcBuyUnit(g, SEED, core.worldNow()) * 2);
    expect(npcBuyUnit(g, SEED, core.worldNow())).toBeGreaterThan(g.unitPrice);
  });
});

describe('Event dari admin', () => {
  it('admin memicu & menghentikan event; pemain menerima pesan events; jadwal otomatis bisa dimatikan', async () => {
    const { RoomAdmin } = await import('../../server/multiplayer/src/room/RoomAdmin');
    const storage = memoryRoomStorage();
    const now = Date.UTC(2026, 11, 2, 10, 0, 0);
    const conns: Conn[] = [];
    let n = 0;
    const core = new RoomCore(storage, () => conns, () => now, {}, () => `id${++n}`);
    core.init({ id: SEED, name: 'Uji Event', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 });
    const admin = new RoomAdmin(core, storage, () => now);
    const c = new Conn();
    conns.push(c);
    core.admit('n1');
    core.accept(c, { uid: 'u_a', username: 'alice' });
    expect(c.sent.find((m) => m.t === 'events')).toMatchObject({ auto: true, custom: [] });

    expect(admin.eventAction('u_admin', { op: 'start', kind: 'kelangkaan', days: 1, delayHours: 0, item: 'nope' }).ok).toBe(false);
    expect(admin.eventAction('u_admin', { op: 'start', kind: 'kelangkaan', days: 1, delayHours: 0, item: 'gabah' }).ok).toBe(true);
    const msg = c.sent.filter((m) => m.t === 'events').at(-1) as Extract<ServerMessage, { t: 'events' }>;
    expect(msg.custom).toHaveLength(1);
    expect(msg.custom[0]).toMatchObject({ kind: 'kelangkaan', item: 'gabah', admin: true });
    const g = GOOD_BY_ID.get('gabah')!;
    expect(npcBuyUnit(g, core.eventSource(), core.worldNow())).toBeGreaterThanOrEqual(Math.ceil(g.unitPrice * 1.5));
    // Server memotong harga sesuai event admin.
    const before = core.world.balance('u_a');
    core.message(c, JSON.stringify({ t: 'act', id: 'act_buy_zzzzzz', a: 'buyGoods', item: 'gabah', qty: 1 }));
    expect(before - core.world.balance('u_a')).toBe(npcBuyUnit(g, core.eventSource(), core.worldNow()));
    expect(admin.events().active.some((e) => e.admin)).toBe(true);

    admin.eventAction('u_admin', { op: 'stop', id: msg.custom[0]!.id });
    expect(activeEvents(core.eventSource(), core.worldNow()).some((e) => e.admin)).toBe(false);

    admin.eventAction('u_admin', { op: 'auto', on: false });
    const far = core.worldNow() + 30 * 24 * MS_PER_GAME_HOUR;
    expect(activeEvents(core.eventSource(), far)).toEqual([]);
    expect((c.sent.filter((m) => m.t === 'events').at(-1) as Extract<ServerMessage, { t: 'events' }>).auto).toBe(false);
  });
});

describe('Pemangkasan data lama (M10)', () => {
  it('processed_actions > 30 hari & ringkasan harian lama dihapus sekali per hari; ledger tetap', () => {
    const storage = memoryRoomStorage();
    let now = Date.UTC(2026, 11, 2, 10, 0, 0);
    const core = new RoomCore(storage, () => [], () => now, {}, () => 'x');
    core.init({ id: SEED, name: 'Uji Pangkas', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 });
    const sql = storage.sql;
    const DAY = 24 * 3600_000;
    sql.exec("INSERT INTO processed_actions (uid, action_id, kind, result, at) VALUES ('u_a', 'old', 'cook', '{}', ?)", now - 40 * DAY);
    sql.exec("INSERT INTO processed_actions (uid, action_id, kind, result, at) VALUES ('u_a', 'new', 'cook', '{}', ?)", now - DAY);
    sql.exec("INSERT INTO ledger (uid, delta, balance_after, reason, ref, at, game_ms) VALUES ('u_a', 1, 1, 'uji', NULL, ?, 0)", now - 400 * DAY);
    core.pruneOld(now);
    const ids = sql.exec<{ action_id: string }>('SELECT action_id FROM processed_actions').toArray().map((r) => r.action_id);
    expect(ids).toEqual(['new']);
    expect(sql.exec<{ n: number }>("SELECT COUNT(*) AS n FROM ledger WHERE reason = 'uji'").one().n).toBe(1);
    // Kurang dari 24 jam kemudian tidak memangkas lagi.
    sql.exec("INSERT INTO processed_actions (uid, action_id, kind, result, at) VALUES ('u_a', 'old2', 'cook', '{}', ?)", now - 40 * DAY);
    now += 3600_000;
    core.pruneOld(now);
    expect(sql.exec<{ n: number }>("SELECT COUNT(*) AS n FROM processed_actions WHERE action_id = 'old2'").one().n).toBe(1);
  });
});
