import { describe, expect, it } from 'vitest';
import { AdminApi } from '../../server/multiplayer/src/api/AdminApi';
import { LobbyApi, type RoomGateway } from '../../server/multiplayer/src/api/LobbyApi';
import { issueDevToken } from '../../server/multiplayer/src/auth/identity';
import { parseConfig } from '../../server/multiplayer/src/config';
import { LobbyStore } from '../../server/multiplayer/src/lobby/LobbyStore';
import { RoomAdmin } from '../../server/multiplayer/src/room/RoomAdmin';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import { ADMIN_ARCHIVE_MS, type AdminActionResult } from '../../src/multiplayer/shared/admin';
import type { ServerMessage } from '../../src/multiplayer/shared/protocol';
import { WORLD_CONFIG } from '../../src/multiplayer/shared/world/worldConfig';
import { memoryD1, memoryRoomStorage } from './helpers/sqlite';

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


/** Room + RoomAdmin di memori (SQLite asli). */
function room(startingCapital?: number) {
  let now = Date.UTC(2026, 11, 2, 10, 0, 0);
  let n = 0;
  const conns: Conn[] = [];
  const storage = memoryRoomStorage();
  const core = new RoomCore(storage, () => conns.filter((c) => !c.closed), () => now, {}, () => `id${++n}`);
  core.init({ id: 'abcdefghjk', name: 'Uji Admin', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96, ...(startingCapital !== undefined ? { startingCapital } : {}) });
  const admin = new RoomAdmin(core, storage, () => now);
  const join = (uid: string, name: string) => {
    const c = new Conn();
    conns.push(c);
    expect(core.admit(`n${++n}`, uid)).toBe('ok');
    core.accept(c, { uid, username: name });
    return c;
  };
  let seq = 0;
  const act = (c: Conn, body: Record<string, unknown>) => {
    const id = `act_${++seq}_zzzz`;
    now += 200;
    core.message(c, JSON.stringify({ t: 'act', id, ...body }));
    return c.sent.filter((m) => m.t === 'result' && m.id === id).at(-1) as Extract<ServerMessage, { t: 'result' }>;
  };
  const audit = () => {
    const t = core.world.auditTotals();
    expect(t.balances).toBe(t.ledger);
  };
  return { core, admin, join, act, audit, raw: storage.raw, tick: (ms: number) => (now += ms) };
}

describe('Admin di dalam room', () => {
  it('modal awal: standar bila tidak diatur (bukan Rp0), sesuai pengaturan admin bila diatur', () => {
    const r = room();
    r.join('u_a', 'alice');
    expect(r.core.world.balance('u_a')).toBe(WORLD_CONFIG.startingCapital);
    const r2 = room(2_000_000);
    r2.join('u_b', 'budi');
    expect(r2.core.world.balance('u_b')).toBe(2_000_000);
    expect(r2.admin.players().room.startingCapital).toBe(2_000_000);
  });

  it('ubah uang lewat ledger (alasan admin); saldo tidak boleh minus', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    expect(r.admin.act('dev_admin', 'u_a', { action: 'money', delta: 250_000, note: 'hadiah event' }).ok).toBe(true);
    expect(r.core.world.balance('u_a')).toBe(WORLD_CONFIG.startingCapital + 250_000);
    expect(a.last('world')!.wallet).toBe(WORLD_CONFIG.startingCapital + 250_000); // pemain online langsung tahu
    expect(r.admin.act('dev_admin', 'u_a', { action: 'money', delta: -99_000_000 }).code).toBe('insufficient_funds');
    expect(r.admin.act('dev_admin', 'u_a', { action: 'money', delta: 0 }).code).toBe('bad_amount');
    expect(r.admin.act('dev_admin', 'u_x', { action: 'money', delta: 5 }).code).toBe('no_player');
    const led = r.raw.prepare("SELECT reason, ref FROM ledger WHERE uid='u_a' AND reason='admin'").get() as { ref: string };
    expect(led.ref).toBe('hadiah event');
    r.audit();
  });

  it('plot & bangunan: beri plot gratis, ubah level, hapus bangunan, lepas plot', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    r.core.world.credit('u_a', 2_000_000, 'uji', null, 0, 0);
    expect(r.admin.act('dev_admin', 'u_a', { action: 'plot', op: 'grant', plotId: 'F07' }).ok).toBe(true);
    expect(r.admin.act('dev_admin', 'u_a', { action: 'plot', op: 'grant', plotId: 'F07' }).code).toBe('plot_taken');
    expect(r.admin.act('dev_admin', 'u_a', { action: 'plot', op: 'grant', plotId: 'ZZ99' }).code).toBe('bad_plot');
    expect(r.act(a, { a: 'build', plot: 'F07', type: 'sawah' }).ok).toBe(true);
    const detail = r.admin.player('u_a')!;
    const b = detail.plotList.find((p) => p.id === 'F07')!.building!;
    expect(r.admin.act('dev_admin', 'u_a', { action: 'building', op: 'level', buildingId: b.id, level: 9 }).code).toBe('bad_level');
    const lv = r.admin.act('dev_admin', 'u_a', { action: 'building', op: 'level', buildingId: b.id, level: 3 }) as AdminActionResult;
    expect(lv.player!.plotList.find((p) => p.id === 'F07')!.building!.level).toBe(3);
    expect(r.admin.act('dev_admin', 'u_a', { action: 'building', op: 'remove', buildingId: b.id }).ok).toBe(true);
    expect(r.admin.act('dev_admin', 'u_a', { action: 'plot', op: 'release', plotId: 'F07' }).ok).toBe(true);
    expect(r.admin.player('u_a')!.plots).toBe(0);
    r.audit();
  });

  it('reset progres: modal awal lagi, plot/bangunan/gudang/etalase kosong, escrow kontrak pihak lain dikembalikan', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    r.core.world.credit('u_a', 2_000_000, 'uji', null, 0, 0);
    r.act(a, { a: 'buyPlot', plot: 'F07' });
    r.act(a, { a: 'build', plot: 'F07', type: 'sawah' });
    r.act(a, { a: 'buyGoods', item: 'kedelai', qty: 30 });
    r.act(a, { a: 'listGoods', item: 'kedelai', qty: 10, price: 1200 });
    const bBal = r.core.world.balance('u_b');
    expect(r.act(b, { a: 'offerContract', item: 'kedelai', qtyPerDay: 5, price: 1200, days: 2 }).ok).toBe(true);
    const cid = (r.raw.prepare('SELECT id FROM contracts').get() as { id: string }).id;
    expect(r.act(a, { a: 'acceptContract', contract: cid }).ok).toBe(true);
    expect(r.admin.act('dev_admin', 'u_a', { action: 'reset' }).ok).toBe(true);
    const p = r.admin.player('u_a')!;
    expect(p).toMatchObject({ balance: WORLD_CONFIG.startingCapital, plots: 0, buildings: 0, inventory: 0 });
    expect((r.raw.prepare("SELECT COUNT(*) AS n FROM market_listings WHERE seller_uid='u_a'").get() as { n: number }).n).toBe(0);
    expect((r.raw.prepare('SELECT status, escrow FROM contracts').get() as { status: string; escrow: number })).toEqual({ status: 'cancelled', escrow: 0 });
    expect(r.core.world.balance('u_b')).toBe(bBal); // escrow budi kembali utuh
    expect(p.stall).not.toBeNull(); // angkringan bawaan dibuat ulang
    r.audit();
  });

  it('kick: putus saja boleh masuk lagi; larang 24 jam ditolak lalu boleh lagi; larang permanen sampai dibuka', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    r.join('u_b', 'budi');
    expect(r.admin.act('dev_admin', 'u_a', { action: 'kick', mode: 'disconnect', reason: 'uji' }).ok).toBe(true);
    expect(a.closed).toBe(true);
    expect(r.core.admit('k1', 'u_a')).toBe('ok');
    r.admin.act('dev_admin', 'u_b', { action: 'kick', mode: 'ban24h', reason: 'spam' });
    expect(r.core.admit('k2', 'u_b')).toBe('banned');
    expect(r.admin.player('u_b')!.ban).toMatchObject({ reason: 'spam', by: 'dev_admin' });
    r.tick(24 * 3_600_000 + 1000);
    expect(r.core.admit('k3', 'u_b')).toBe('ok');
    r.admin.act('dev_admin', 'u_b', { action: 'kick', mode: 'ban' });
    r.tick(365 * 24 * 3_600_000);
    expect(r.core.admit('k4', 'u_b')).toBe('banned');
    r.admin.act('dev_admin', 'u_b', { action: 'unban' });
    expect(r.core.admit('k5', 'u_b')).toBe('ok');
  });

  it('arsip: semua koneksi putus & koneksi baru ditolak; pulihkan: boleh masuk lagi, data utuh', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    r.core.world.credit('u_a', 123, 'uji', null, 0, 0);
    expect(r.admin.archive('dev_admin').disconnected).toBe(1);
    expect(a.closed).toBe(true);
    expect(r.core.admit('z1', 'u_a')).toBe('room_closed');
    r.admin.restore('dev_admin');
    expect(r.core.admit('z2', 'u_a')).toBe('ok');
    expect(r.core.world.balance('u_a')).toBe(WORLD_CONFIG.startingCapital + 123);
  });
});

// ---------------------------------------------------------------------------------------------- API

function api(adminUids = 'dev_admin') {
  let now = Date.UTC(2026, 11, 2, 5, 0, 0);
  const SECRET = 't'.repeat(40);
  const DEV = 'd'.repeat(32);
  const store = new LobbyStore(memoryD1());
  const calls = { init: [] as Record<string, unknown>[], admin: [] as { roomId: string; method: string; op: string; adminUid: string; body?: unknown }[] };
  const rooms: RoomGateway = {
    async init(_id, info) {
      calls.init.push(info as Record<string, unknown>);
    },
    async registerMember() {},
    async connect() {
      return new Response('ok', { status: 200 });
    },
    async usage() {
      return { ok: true };
    },
    async admin(roomId, method, op, adminUid, body) {
      calls.admin.push({ roomId, method, op, adminUid, body });
      if (op === 'players') return { status: 200, data: { room: { id: roomId }, players: [] } };
      if (op.startsWith('player/')) return { status: 200, data: { ok: true } };
      return { status: 200, data: { ok: true, disconnected: 2 } };
    },
  };
  const config = parseConfig({ ENVIRONMENT: 'development', AUTH_MODE: 'dev', TICKET_SECRET: SECRET, DEV_AUTH_SECRET: DEV, ALLOWED_ORIGINS: 'http://localhost:5173', ADMIN_UIDS: adminUids });
  const lobby = new LobbyApi({ config, store, rooms, verifyFirebase: async () => ({ uid: 'x' }), fetchUsername: async () => null, now: () => now });
  const call = async (method: string, path: string, name: string, body?: unknown) => {
    const res = await lobby.handle(
      new Request(`https://mp.test${path}`, {
        method,
        headers: { Origin: 'http://localhost:5173', Authorization: `Bearer ${await issueDevToken(name, DEV, now)}`, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      }),
    );
    return { status: res.status, data: (await res.json()) as any };
  };
  return { call, calls, store, lobby, tick: (ms: number) => (now += ms) };
}

describe('API admin (Worker)', () => {
  it('bukan admin → 404 di semua alamat admin (alamat tidak terlihat ada)', async () => {
    const t = api();
    for (const [m, p] of [['GET', '/api/admin/me'], ['GET', '/api/admin/rooms'], ['POST', '/api/admin/rooms'], ['GET', '/api/admin/log']] as const) {
      expect((await t.call(m, p, 'budi', m === 'POST' ? {} : undefined)).status).toBe(404);
    }
    expect((await t.call('GET', '/api/admin/me', 'admin')).data).toMatchObject({ admin: true, uid: 'dev_admin' });
  });

  it('buat room dengan modal awal; diteruskan ke room & tercatat di log admin', async () => {
    const t = api();
    const res = await t.call('POST', '/api/admin/rooms', 'admin', { name: 'Kampung Event', capacity: 20, startingCapital: 3_000_000 });
    expect(res.status).toBe(201);
    expect(t.calls.init[0]).toMatchObject({ name: 'Kampung Event', capacity: 20, startingCapital: 3_000_000, ownerUid: 'dev_admin' });
    expect((await t.call('POST', '/api/admin/rooms', 'admin', { name: 'X', capacity: 20 })).status).toBe(400);
    expect((await t.call('POST', '/api/admin/rooms', 'admin', { name: 'Kampung Dua', capacity: 99 })).status).toBe(400);
    expect((await t.call('POST', '/api/admin/rooms', 'admin', { name: 'Kampung Tiga', capacity: 5, startingCapital: -1 })).status).toBe(400);
    const log = (await t.call('GET', '/api/admin/log', 'admin')).data.entries;
    expect(log[0]).toMatchObject({ action: 'room_create', adminUid: 'dev_admin', roomId: res.data.roomId });
  });

  it('arsip butuh nama room persis; room arsip hilang dari lobby & tidak bisa dimasuki; pulihkan; hapus permanen setelah 7 hari', async () => {
    const t = api();
    const id = (await t.call('POST', '/api/admin/rooms', 'admin', { name: 'Kampung Arsip', capacity: 10 })).data.roomId;
    expect((await t.call('POST', `/api/admin/rooms/${id}/archive`, 'admin', { confirmName: 'kampung arsip' })).status).toBe(400);
    const arch = await t.call('POST', `/api/admin/rooms/${id}/archive`, 'admin', { confirmName: 'Kampung Arsip' });
    expect(arch.data).toEqual({ ok: true, disconnected: 2 });
    expect((await t.call('GET', '/api/rooms', 'budi')).data.rooms.some((r: { id: string }) => r.id === id)).toBe(false);
    expect((await t.call('POST', `/api/rooms/${id}/join`, 'budi', {})).status).toBe(404);
    const archived = (await t.call('GET', '/api/admin/rooms?status=archived', 'admin')).data.rooms;
    expect(archived[0]).toMatchObject({ id, status: 'archived' });
    expect(archived[0].purgeAt - archived[0].archivedAt).toBe(ADMIN_ARCHIVE_MS);
    expect((await t.call('POST', `/api/admin/rooms/${id}/restore`, 'admin')).status).toBe(200);
    expect((await t.call('GET', '/api/rooms', 'budi')).data.rooms.some((r: { id: string }) => r.id === id)).toBe(true);
    await t.call('POST', `/api/admin/rooms/${id}/archive`, 'admin', { confirmName: 'Kampung Arsip' });
    expect((await t.lobby.admin.purgeExpired('cron')).purged).toEqual([]); // belum 7 hari
    t.tick(ADMIN_ARCHIVE_MS + 1000);
    expect((await t.lobby.admin.purgeExpired('cron')).purged).toEqual([id]);
    expect(await t.store.getRoom(id)).toBeNull();
    expect(t.calls.admin.some((c) => c.op === 'purge' && c.roomId === id)).toBe(true);
  });

  it('aksi pemain diteruskan ke room; larang permanen mengosongkan slot anggota; aksi asing ditolak', async () => {
    const t = api();
    const id = (await t.call('POST', '/api/admin/rooms', 'admin', { name: 'Kampung Pemain', capacity: 10 })).data.roomId;
    await t.call('POST', `/api/rooms/${id}/join`, 'budi', {});
    expect(await t.store.isMember(id, 'dev_budi')).toBe(true);
    expect((await t.call('POST', `/api/admin/rooms/${id}/players/dev_budi`, 'admin', { action: 'hack' })).status).toBe(400);
    expect((await t.call('POST', `/api/admin/rooms/${id}/players/dev_budi`, 'admin', { action: 'kick', mode: 'ban', reason: 'curang' })).data.ok).toBe(true);
    expect(t.calls.admin.at(-1)).toMatchObject({ op: 'player/dev_budi', adminUid: 'dev_admin', body: { action: 'kick', mode: 'ban' } });
    expect(await t.store.isMember(id, 'dev_budi')).toBe(false);
    const log = (await t.call('GET', `/api/admin/log?room=${id}`, 'admin')).data.entries;
    expect(log[0]).toMatchObject({ action: 'kick_ban', targetUid: 'dev_budi' });
    expect((await t.call('GET', `/api/admin/rooms/${id}/players`, 'admin')).status).toBe(200);
    expect((await t.call('GET', '/api/admin/rooms/zzzzzzzzzz/players', 'admin')).status).toBe(404);
  });

  it('tanpa ADMIN_UIDS tidak ada admin sama sekali', async () => {
    const t = api('');
    expect((await t.call('GET', '/api/admin/me', 'admin')).status).toBe(404);
    expect(new AdminApi({ config: parseConfig({ TICKET_SECRET: 't'.repeat(40), AUTH_MODE: 'dev', DEV_AUTH_SECRET: 'd'.repeat(32) }), store: t.store, rooms: {} as RoomGateway, now: Date.now }).isAdmin('')).toBe(false);
  });
});
