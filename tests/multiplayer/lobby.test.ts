import { describe, expect, it } from 'vitest';
import { LobbyApi, type RoomGateway } from '../../server/multiplayer/src/api/LobbyApi';
import { issueDevToken } from '../../server/multiplayer/src/auth/identity';
import { verifyTicket } from '../../server/multiplayer/src/auth/ticket';
import { parseConfig } from '../../server/multiplayer/src/config';
import { LobbyStore, LOCKOUT, newRoomId } from '../../server/multiplayer/src/lobby/LobbyStore';
import { isRoomId } from '../../src/multiplayer/shared/lobby';
import { memoryD1 } from './helpers/sqlite';

const SECRET = 't'.repeat(40);
const DEV = 'd'.repeat(32);
const ORIGIN = 'http://localhost:5173';

function setup(opts: { authMode?: 'dev' | 'firebase'; maxActiveRooms?: number; usernames?: Record<string, string | null> } = {}) {
  let now = Date.UTC(2026, 11, 2, 5, 0, 0);
  const db = memoryD1();
  const store = new LobbyStore(db);
  const calls = { init: [] as unknown[], member: [] as unknown[], connect: [] as { roomId: string; who: unknown }[], usernameFetch: 0 };
  const rooms: RoomGateway = {
    async init(_id, info) {
      calls.init.push(info);
    },
    async registerMember(roomId, who) {
      calls.member.push({ roomId, ...who });
    },
    async connect(roomId, _req, who) {
      calls.connect.push({ roomId, who });
      return new Response('ok-room', { status: 200 });
    },
    async usage() {
      return { ok: true };
    },
    async admin() {
      return { status: 200, data: {} };
    },
  };
  const config = parseConfig({
    ENVIRONMENT: 'development',
    AUTH_MODE: opts.authMode ?? 'dev',
    TICKET_SECRET: SECRET,
    DEV_AUTH_SECRET: DEV,
    FIREBASE_PROJECT_ID: 'juragan-angkringan',
    ALLOWED_ORIGINS: ORIGIN,
    MAX_ACTIVE_ROOMS: String(opts.maxActiveRooms ?? 10),
  });
  const api = new LobbyApi({
    config,
    store,
    rooms,
    // Mode firebase di test: token "fb:<uid>" dianggap sudah terverifikasi (verifikasi RS256 diuji terpisah).
    verifyFirebase: async (token) => {
      if (!token.startsWith('fb:')) throw Object.assign(new Error('bad'), { reason: 'bad' });
      return { uid: token.slice(3) };
    },
    fetchUsername: async (uid) => {
      calls.usernameFetch++;
      return opts.usernames?.[uid] ?? null;
    },
    now: () => now,
  });
  const call = async (method: string, path: string, token?: string, body?: unknown, headers: Record<string, string> = {}) => {
    const res = await api.handle(
      new Request(`https://mp.test${path}`, {
        method,
        headers: { Origin: ORIGIN, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
        body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
      }),
    );
    const text = await res.text();
    let data: any = text;
    try {
      data = JSON.parse(text);
    } catch {
      /* teks */
    }
    return { status: res.status, data, headers: res.headers };
  };
  return { db, store, api, call, calls, tick: (ms: number) => (now += ms), token: (name: string) => issueDevToken(name, DEV, now) };
}

describe('LobbyStore (D1, SQLite asli)', () => {
  it('ID room acak sesuai format', () => {
    for (let i = 0; i < 50; i++) expect(isRoomId(newRoomId())).toBe(true);
  });

  it('kapasitas dijaga database walau banyak pemain bergabung bersamaan', async () => {
    const { store } = setup();
    const now = 1;
    await store.upsertProfile('owner', 'owner', now);
    const r = await store.createRoom({ ownerUid: 'owner', name: 'Ramai', passwordHash: null, capacity: 5, timeScale: 96, now, maxActiveRooms: 10 });
    if (!r.ok) throw new Error('gagal');
    for (let i = 0; i < 30; i++) await store.upsertProfile(`p${i}`, `p${i}`, now);
    const results = await Promise.all(Array.from({ length: 30 }, (_, i) => store.addMember(r.id, `p${i}`, now)));
    expect(results.filter((x) => x === 'joined')).toHaveLength(4); // + pemilik = 5
    expect(results.filter((x) => x === 'full')).toHaveLength(26);
    expect((await store.getRoom(r.id))!.member_count).toBe(5);
    expect(await store.addMember(r.id, 'p0', now)).toMatch(/already|full/);
  });

  it('trigger + CHECK menolak anggota ke-26 bahkan jika pemeriksaan aplikasi dilewati', async () => {
    const { store, db } = setup();
    await store.upsertProfile('o', 'o', 1);
    const r = await store.createRoom({ ownerUid: 'o', name: 'Cek', passwordHash: null, capacity: 2, timeScale: 96, now: 1, maxActiveRooms: 10 });
    if (!r.ok) throw new Error();
    await store.upsertProfile('a', 'a', 1);
    await store.upsertProfile('b', 'b', 1);
    db.raw.prepare("INSERT INTO room_members (room_id, uid, role, joined_at) VALUES (?, 'a', 'member', 1)").run(r.id);
    expect(() => db.raw.prepare("INSERT INTO room_members (room_id, uid, role, joined_at) VALUES (?, 'b', 'member', 1)").run(r.id)).toThrow(/CHECK/);
  });

  it('batas room per akun & batas room server', async () => {
    const { store } = setup();
    await store.upsertProfile('o', 'o', 1);
    for (let i = 0; i < 3; i++) expect((await store.createRoom({ ownerUid: 'o', name: `R${i}`, passwordHash: null, capacity: 5, timeScale: 96, now: 1, maxActiveRooms: 10 })).ok).toBe(true);
    expect(await store.createRoom({ ownerUid: 'o', name: 'R4', passwordHash: null, capacity: 5, timeScale: 96, now: 1, maxActiveRooms: 10 })).toEqual({ ok: false, reason: 'too_many_rooms' });
    await store.upsertProfile('x', 'x', 1);
    expect(await store.createRoom({ ownerUid: 'x', name: 'Rx', passwordHash: null, capacity: 5, timeScale: 96, now: 1, maxActiveRooms: 3 })).toEqual({ ok: false, reason: 'server_room_limit' });
  });

  it('penguncian password: 5 salah dalam 15 menit, lalu terbuka lagi', async () => {
    const { store } = setup();
    for (let i = 0; i < LOCKOUT.maxFailures; i++) await store.recordFailure('room', 'u', 1000 + i);
    expect(await store.lockedOut('room', 'u', 2000)).toBe(true);
    expect(await store.lockedOut('room', 'lain', 2000)).toBe(false);
    expect(await store.lockedOut('room', 'u', 1000 + LOCKOUT.windowMs + 1)).toBe(false);
  });

  it('query daftar room memakai indeks (tidak memindai seluruh tabel)', () => {
    const { db } = setup();
    const plan = db.raw.prepare("EXPLAIN QUERY PLAN SELECT * FROM rooms WHERE status = 'active' ORDER BY last_active_at DESC LIMIT 30").all() as { detail: string }[];
    expect(plan.map((p) => p.detail).join(' ')).toMatch(/idx_rooms_status_active/);
    const plan2 = db.raw.prepare('EXPLAIN QUERY PLAN SELECT room_id FROM room_members WHERE uid = ?').all('x') as { detail: string }[];
    expect(plan2.map((p) => p.detail).join(' ')).toMatch(/idx_members_uid/);
  });
});

describe('LobbyApi (HTTP lobby)', () => {
  it('wajib login; token palsu ditolak', async () => {
    const { call } = setup();
    expect((await call('GET', '/api/rooms')).status).toBe(401);
    expect((await call('GET', '/api/rooms', 'palsu')).status).toBe(401);
    expect((await call('GET', '/api/health')).status).toBe(200);
  });

  it('buat room → anggota pertama pemilik, hash password tidak pernah dikirim', async () => {
    const { call, token, calls } = setup();
    const alice = await token('alice');
    const res = await call('POST', '/api/rooms', alice, { name: '  Kampung   Uji ', password: 'rahasia1', capacity: 99 });
    expect(res.status).toBe(201);
    expect(calls.init[0]).toMatchObject({ name: 'Kampung Uji', capacity: 25, ownerName: 'alice', timeScale: 96 });
    const list = await call('GET', '/api/rooms', await token('budi'));
    expect(list.data.rooms[0]).toMatchObject({ name: 'Kampung Uji', hasPassword: true, memberCount: 1, isMember: false, ownerName: 'alice' });
    expect(JSON.stringify(list.data)).not.toMatch(/pbkdf2|password_hash/);
  });

  it('gabung: password salah ditolak, benar → tiket WebSocket khusus room itu', async () => {
    const { call, token, calls } = setup();
    const alice = await token('alice');
    const { roomId } = (await call('POST', '/api/rooms', alice, { name: 'Kampung', password: 'rahasia1' })).data;
    const budi = await token('budi');
    expect((await call('POST', `/api/rooms/${roomId}/join`, budi, { password: 'salah' })).data.error).toBe('wrong_password');
    const ok = await call('POST', `/api/rooms/${roomId}/join`, budi, { password: 'rahasia1' });
    expect(ok.status).toBe(200);
    const ticket = new URL(ok.data.wsUrl).searchParams.get('ticket')!;
    expect(ok.data.wsUrl.startsWith('wss://mp.test/api/rooms/')).toBe(true);
    const t = await verifyTicket(ticket, roomId, SECRET, Date.UTC(2026, 11, 2, 5, 0, 10));
    expect(t).toMatchObject({ uid: 'dev_budi', username: 'budi' });
    expect(calls.member).toEqual([{ roomId, uid: 'dev_budi', username: 'budi' }]);
    // Sudah anggota → tidak perlu password lagi.
    expect((await call('POST', `/api/rooms/${roomId}/join`, budi, {})).status).toBe(200);
  });

  it('WebSocket: identitas diambil dari tiket, bukan dari alamat atau header client', async () => {
    const { call, token, calls } = setup();
    const alice = await token('alice');
    const { roomId } = (await call('POST', '/api/rooms', alice, { name: 'Kampung' })).data;
    const join = await call('POST', `/api/rooms/${roomId}/join`, alice, {});
    const url = new URL(join.data.wsUrl);
    const res = await call('GET', `${url.pathname}${url.search}&uid=dev_admin`, undefined, undefined, { Upgrade: 'websocket', 'X-MP-Uid': 'dev_admin' });
    expect(res.status).toBe(200);
    expect(calls.connect[0]).toMatchObject({ roomId, who: { uid: 'dev_alice', username: 'alice' } });
    const bad = await call('GET', `${url.pathname}?ticket=abc.def.ghi`, undefined, undefined, { Upgrade: 'websocket' });
    expect(bad.status).toBe(401);
  });

  it('isolasi: tiket room A ditolak di room B', async () => {
    const { call, token } = setup();
    const alice = await token('alice');
    const a = (await call('POST', '/api/rooms', alice, { name: 'Room A' })).data.roomId;
    const b = (await call('POST', '/api/rooms', alice, { name: 'Room B' })).data.roomId;
    const join = await call('POST', `/api/rooms/${a}/join`, alice, {});
    const ticket = new URL(join.data.wsUrl).searchParams.get('ticket')!;
    const res = await call('GET', `/api/rooms/${b}/ws?ticket=${encodeURIComponent(ticket)}`, undefined, undefined, { Upgrade: 'websocket' });
    expect(res.status).toBe(401);
  });

  it('room penuh & penguncian password lewat API', async () => {
    const { call, token } = setup();
    const { roomId } = (await call('POST', '/api/rooms', await token('owner'), { name: 'Kecil', password: 'rahasia1', capacity: 2 })).data;
    expect((await call('POST', `/api/rooms/${roomId}/join`, await token('satu'), { password: 'rahasia1' })).status).toBe(200);
    expect((await call('POST', `/api/rooms/${roomId}/join`, await token('dua'), { password: 'rahasia1' })).data.error).toBe('room_full');
    const tiga = await token('tiga');
    for (let i = 0; i < 5; i++) await call('POST', `/api/rooms/${roomId}/join`, tiga, { password: `x${i}xxx` });
    expect((await call('POST', `/api/rooms/${roomId}/join`, tiga, { password: 'rahasia1' })).data.error).toBe('locked_out');
  });

  it('mode Firebase: username wajib ada di akun & di-cache 1 jam', async () => {
    const { call, calls, tick } = setup({ authMode: 'firebase', usernames: { u_ada: 'Juragan_1', u_kosong: null } });
    expect((await call('GET', '/api/me', 'fb:u_kosong')).data.error).toBe('no_username');
    const me = await call('GET', '/api/me', 'fb:u_ada');
    expect(me.data).toMatchObject({ uid: 'u_ada', username: 'Juragan_1' });
    const fetched = calls.usernameFetch;
    await call('GET', '/api/me', 'fb:u_ada');
    expect(calls.usernameFetch).toBe(fetched);
    tick(61 * 60_000);
    await call('GET', '/api/me', 'fb:u_ada');
    expect(calls.usernameFetch).toBe(fetched + 1);
    // Endpoint token dev tidak ada di mode Firebase.
    expect((await call('POST', '/api/dev/token', undefined, { name: 'hacker' })).status).toBe(404);
  });

  it('CORS hanya untuk origin yang diizinkan; body terlalu besar ditolak', async () => {
    const { call, token, api } = setup();
    const res = await call('GET', '/api/health');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
    const evil = await api.handle(new Request('https://mp.test/api/health', { headers: { Origin: 'https://evil.example' } }));
    expect(evil.headers.get('Access-Control-Allow-Origin')).toBeNull();
    const big = await call('POST', '/api/rooms', await token('alice'), JSON.stringify({ name: 'x'.repeat(20_000) }));
    expect(big.status).toBe(413);
  });

  it('profil mengingat room terakhir', async () => {
    const { call, token } = setup();
    const alice = await token('alice');
    const { roomId } = (await call('POST', '/api/rooms', alice, { name: 'Kampung' })).data;
    await call('POST', `/api/rooms/${roomId}/join`, alice, {});
    expect((await call('GET', '/api/me', alice)).data).toMatchObject({ lastRoomId: roomId, rooms: [roomId] });
  });
});
