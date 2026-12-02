import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import { MP_CONFIG } from '../../src/multiplayer/shared/config';
import type { ServerMessage, WelcomeMsg } from '../../src/multiplayer/shared/protocol';
import { gameMsAt, toWorldDate } from '../../src/multiplayer/shared/worldClock';
import { memoryRoomStorage } from './helpers/sqlite';

class FakeConn implements RoomConn {
  state: ConnState | null = null;
  sent: ServerMessage[] = [];
  closedWith: { code: number; reason: string } | null = null;
  send(text: string): void {
    if (this.closedWith) throw new Error('closed');
    this.sent.push(JSON.parse(text) as ServerMessage);
  }
  close(code: number, reason: string): void {
    this.closedWith = { code, reason };
  }
  getState(): ConnState | null {
    return this.state;
  }
  setState(s: ConnState | null): void {
    this.state = s ? { ...s } : null;
  }
  last<T extends ServerMessage['t']>(t: T): Extract<ServerMessage, { t: T }> | undefined {
    return [...this.sent].reverse().find((m) => m.t === t) as Extract<ServerMessage, { t: T }> | undefined;
  }
}

function makeRoom(storage = memoryRoomStorage()) {
  let now = Date.UTC(2026, 11, 2, 5, 0, 0);
  const conns: FakeConn[] = [];
  const online: number[] = [];
  let n = 0;
  const core = new RoomCore(storage, () => conns.filter((c) => !c.closedWith), () => now, { onOnlineChange: (x) => online.push(x) }, () => `c${++n}`);
  core.init({ id: 'abcdefghjk', name: 'Kampung Uji', capacity: 25, ownerUid: 'u_alice', ownerName: 'alice', timeScale: 96 });
  const join = (uid: string, username: string): FakeConn => {
    const c = new FakeConn();
    conns.push(c);
    expect(core.admit(`nonce-${uid}-${n}-${now}`)).toBe('ok');
    core.accept(c, { uid, username });
    return c;
  };
  const leave = (c: FakeConn): void => {
    core.closed(c);
    c.closedWith = { code: 1000, reason: '' };
  };
  return { core, storage, conns, online, join, leave, tick: (ms: number) => (now += ms), now: () => now };
}

describe('RoomCore (otoritas room, SQLite asli)', () => {
  it('inisialisasi idempotent & jam dunia dari server', () => {
    const { core, tick } = makeRoom();
    expect(core.init({ id: 'lain', name: 'Lain', capacity: 5, ownerUid: 'x', ownerName: 'x', timeScale: 1 })).toEqual({ created: false });
    expect(core.roomInfo()).toEqual({ id: 'abcdefghjk', name: 'Kampung Uji', capacity: 25, ownerUid: 'u_alice' });
    expect(toWorldDate(core.worldNow())).toMatchObject({ day: 1, hour: 6 });
    tick(15 * 60_000);
    expect(toWorldDate(core.worldNow())).toMatchObject({ day: 2, hour: 6 });
  });

  it('pemain masuk → welcome lengkap; pemain lain diberi tahu', () => {
    const { join } = makeRoom();
    const a = join('u_alice', 'alice');
    const w = a.last('welcome') as WelcomeMsg;
    expect(w.you).toBe('u_alice');
    expect(w.protocol).toBe(MP_CONFIG.protocolVersion);
    expect(w.players.map((p) => [p.username, p.online])).toEqual([['alice', true]]);
    const b = join('u_budi', 'budi');
    expect((b.last('welcome') as WelcomeMsg).players.filter((p) => p.online)).toHaveLength(2);
    expect(a.last('player')).toMatchObject({ player: { username: 'budi', online: true } });
  });
});

describe('RoomCore: pesan, batas, keluar-masuk', () => {
  it('gerak & status tersinkron; gerak terlalu sering diabaikan', () => {
    const r = makeRoom();
    const a = r.join('u_alice', 'alice');
    const b = r.join('u_budi', 'budi');
    a.sent = [];
    r.tick(1000);
    r.core.message(b, '{"t":"move","x":10,"y":12}');
    r.core.message(b, '{"t":"move","x":11,"y":12}'); // < 250 ms → diabaikan
    expect(a.sent.filter((m) => m.t === 'player')).toHaveLength(1);
    expect(a.last('player')).toMatchObject({ player: { x: 10, y: 12 } });
    r.tick(300);
    r.core.message(b, '{"t":"move","x":11,"y":12}');
    expect(a.last('player')).toMatchObject({ player: { x: 11 } });
    r.core.message(b, '{"t":"status","status":"market"}');
    expect(a.last('player')).toMatchObject({ player: { status: 'market' } });
  });

  it('pesan ilegal ditolak; banjir pesan dibatasi lalu diputus', () => {
    const r = makeRoom();
    const a = r.join('u_alice', 'alice');
    r.core.message(a, '{"t":"setMoney","amount":99999999}');
    expect(a.last('error')).toMatchObject({ code: 'bad_message' });
    for (let i = 0; i < 60; i++) r.core.message(a, '{"t":"ping","c":1}');
    expect(a.sent.some((m) => m.t === 'error' && m.code === 'rate_limited')).toBe(true);
    expect(a.closedWith?.code).toBe(4008);
  });

  it('token bucket terisi lagi seiring waktu (pemain normal tidak terganggu)', () => {
    const r = makeRoom();
    const a = r.join('u_alice', 'alice');
    for (let s = 0; s < 30; s++) {
      for (let i = 0; i < 5; i++) r.core.message(a, '{"t":"ping","c":1}');
      r.tick(1000);
    }
    expect(a.sent.some((m) => m.t === 'error')).toBe(false);
    expect(a.closedWith).toBeNull();
  });

  it('keluar → offline untuk pemain lain; masuk lagi → data & posisi tetap', () => {
    const r = makeRoom();
    const a = r.join('u_alice', 'alice');
    const b = r.join('u_budi', 'budi');
    const joinedAt = (b.last('welcome') as WelcomeMsg).players.find((p) => p.uid === 'u_budi')!.joinedAt;
    r.tick(1000);
    r.core.message(b, '{"t":"move","x":20,"y":21}');
    r.leave(b);
    expect(a.last('player')).toMatchObject({ player: { uid: 'u_budi', online: false, x: 20, y: 21 } });
    expect(r.online.at(-1)).toBe(1);
    r.tick(60 * 60_000);
    const b2 = r.join('u_budi', 'budi');
    const w = b2.last('welcome') as WelcomeMsg;
    const me = w.players.find((p) => p.uid === 'u_budi')!;
    expect(w.firstVisit).toBe(false);
    expect(me).toMatchObject({ joinedAt, x: 20, y: 21, online: true });
  });

  it('data room bertahan walau objek room dibuat ulang (hibernasi / restart server)', () => {
    const storage = memoryRoomStorage();
    const r1 = makeRoom(storage);
    const b = r1.join('u_budi', 'budi');
    r1.tick(1000);
    r1.core.message(b, '{"t":"move","x":5,"y":6}');
    r1.leave(b);
    const r2 = makeRoom(storage); // init ulang tidak mengubah apa pun
    expect(r2.core.players().find((p) => p.uid === 'u_budi')).toMatchObject({ x: 5, y: 6, online: false });
    expect(r2.core.players()).toHaveLength(2); // pemilik + budi
  });

  it('satu akun satu kehadiran: koneksi lama digantikan', () => {
    const r = makeRoom();
    const old = r.join('u_budi', 'budi');
    const fresh = r.join('u_budi', 'budi');
    expect(old.last('error')).toMatchObject({ code: 'replaced' });
    expect(old.state).toBeNull();
    expect(r.core.onlineCount()).toBe(1);
    r.core.message(old, '{"t":"ping","c":1}');
    expect(old.closedWith?.code).toBe(4001);
    r.leave(old); // penutupan koneksi lama tidak membuat budi offline
    expect(fresh.state).not.toBeNull();
    expect(r.core.players().find((p) => p.uid === 'u_budi')!.online).toBe(true);
  });

  it('tiket sekali pakai & room yang belum dibuat ditolak', () => {
    const r = makeRoom();
    expect(r.core.admit('n1')).toBe('ok');
    expect(r.core.admit('n1')).toBe('ticket_reused');
    const empty = new RoomCore(memoryRoomStorage(), () => [], () => 0);
    expect(empty.admit('n2')).toBe('room_missing');
  });

  it('anggota baru tercatat walau belum pernah masuk; masuk pertama = kunjungan pertama', () => {
    const r = makeRoom();
    const a = r.join('u_alice', 'alice');
    expect(r.core.registerMember('u_cici', 'cici')).toEqual({ created: true });
    expect(r.core.registerMember('u_cici', 'cici')).toEqual({ created: false });
    expect(a.last('player')).toMatchObject({ player: { username: 'cici', online: false } });
    const c = r.join('u_cici', 'cici');
    expect((c.last('welcome') as WelcomeMsg).firstVisit).toBe(true);
  });

  it('jam client tidak memengaruhi jam dunia (ping hanya dipantulkan)', () => {
    const r = makeRoom();
    const a = r.join('u_alice', 'alice');
    const before = r.core.worldNow();
    r.core.message(a, `{"t":"ping","c":${Date.UTC(2099, 0, 1)}}`);
    expect(r.core.worldNow()).toBe(before);
    expect(a.last('pong')).toMatchObject({ s: r.now() });
    expect(gameMsAt(r.core.clock(), r.now())).toBe(before);
  });

  it('isolasi: dua room punya database terpisah', () => {
    const r1 = makeRoom();
    const r2 = makeRoom();
    r1.join('u_budi', 'budi');
    expect(r2.core.players().map((p) => p.uid)).toEqual(['u_alice']);
  });

  it('statistik pemakaian ditulis berkelompok, bukan per pesan', () => {
    const r = makeRoom();
    const a = r.join('u_alice', 'alice');
    const writesBefore = (r.storage.raw.prepare('SELECT COUNT(*) AS n FROM usage_daily').get() as { n: number }).n;
    for (let i = 0; i < 10; i++) {
      r.core.message(a, '{"t":"ping","c":1}');
      r.tick(200);
    }
    expect((r.storage.raw.prepare('SELECT COUNT(*) AS n FROM usage_daily').get() as { n: number }).n).toBe(writesBefore);
    const report = r.core.usageReport();
    expect(report[0]).toMatchObject({ ws_in: 10, connects: 1 });
  });

  it('25 pemain dalam satu room: semua saling melihat & beban tetap ringan', () => {
    const r = makeRoom();
    const conns = Array.from({ length: 25 }, (_, i) => r.join(`u_p${i}`, `pemain${i}`));
    expect(r.core.onlineCount()).toBe(25);
    expect((conns[24]!.last('welcome') as WelcomeMsg).players.filter((p) => p.online)).toHaveLength(25);
    const t0 = performance.now();
    for (let round = 0; round < 20; round++) {
      r.tick(300);
      conns.forEach((c, i) => r.core.message(c, JSON.stringify({ t: 'move', x: (i + round) % 60, y: 10 })));
    }
    const ms = performance.now() - t0;
    // 25 pemain × 20 gerak = 500 pesan masuk → 12.000 pesan keluar (masing-masing ke 24 pemain lain).
    expect(conns[0]!.sent.filter((m) => m.t === 'player').length).toBeGreaterThanOrEqual(24 * 20);
    expect(ms).toBeLessThan(2000);
    // Reconnect massal: semua keluar lalu masuk lagi.
    conns.forEach((c) => r.leave(c));
    expect(r.core.onlineCount()).toBe(0);
    const again = Array.from({ length: 25 }, (_, i) => r.join(`u_p${i}`, `pemain${i}`));
    expect((again[0]!.last('welcome') as WelcomeMsg).firstVisit).toBe(false);
    expect(r.core.players()).toHaveLength(26); // 25 + pemilik
  });
});
