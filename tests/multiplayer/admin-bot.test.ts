import { describe, expect, it } from 'vitest';
import { LobbyApi, type RoomGateway } from '../../server/multiplayer/src/api/LobbyApi';
import { issueDevToken } from '../../server/multiplayer/src/auth/identity';
import { parseConfig } from '../../server/multiplayer/src/config';
import { LobbyStore } from '../../server/multiplayer/src/lobby/LobbyStore';
import { memoryD1 } from './helpers/sqlite';

const SECRET = 't'.repeat(40);
const DEV = 'd'.repeat(32);
const ORIGIN = 'http://localhost:5173';

/** Gateway palsu: merekam operasi admin ke room; `failBotAdd` memaksa room menolak bot. */
function setup(opts: { failBotAdd?: boolean } = {}) {
  let now = Date.UTC(2026, 11, 6, 5, 0, 0);
  const store = new LobbyStore(memoryD1());
  const ops: { op: string; body?: unknown }[] = [];
  const botsInRoom = new Set<string>();
  const rooms: RoomGateway = {
    async init() {},
    async registerMember() {},
    async connect() {
      return new Response('ok', { status: 200 });
    },
    async usage() {
      return { ok: true };
    },
    async admin(_roomId, _method, op, _adminUid, body) {
      ops.push({ op, body });
      if (op === 'bot/add') {
        if (opts.failBotAdd) return { status: 500, data: {} };
        botsInRoom.add((body as { uid: string }).uid);
        return { status: 200, data: { ok: true, persona: { favorites: [] } } };
      }
      if (op === 'bot/remove') return { status: 200, data: { ok: botsInRoom.delete((body as { uid: string }).uid) } };
      if (op === 'bot/delete') return { status: 200, data: { ok: botsInRoom.delete((body as { uid: string }).uid) } };
      if (op === 'bot/pause') return { status: 200, data: { ok: botsInRoom.has((body as { uid: string }).uid) } };
      if (op === 'bot/persona') {
        const b = body as { uid: string; patch: Record<string, unknown> };
        if (!botsInRoom.has(b.uid)) return { status: 200, data: { ok: false, code: 'not_found' } };
        return { status: 200, data: typeof b.patch.markup === 'number' && b.patch.markup > 2 ? { ok: false, code: 'bad_request', field: 'markup' } : { ok: true, persona: {} } };
      }
      return { status: 200, data: { ok: true } };
    },
  };
  const config = parseConfig({ ENVIRONMENT: 'development', AUTH_MODE: 'dev', TICKET_SECRET: SECRET, DEV_AUTH_SECRET: DEV, ALLOWED_ORIGINS: ORIGIN, ADMIN_UIDS: 'dev_admin' });
  const lobby = new LobbyApi({ config, store, rooms, verifyFirebase: async () => ({ uid: 'x' }), fetchUsername: async () => null, now: () => now });
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await lobby.handle(
      new Request(`https://mp.test${path}`, {
        method,
        headers: { Origin: ORIGIN, Authorization: `Bearer ${await issueDevToken('admin', DEV, now)}`, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      }),
    );
    return { status: res.status, data: (await res.json()) as any };
  };
  return { call, store, ops };
}

describe('admin: bot di room', () => {
  it('tambah bot memakai username yang valid; slot D1 dan operasi room tercatat', async () => {
    const t = setup();
    const room = await t.call('POST', '/api/admin/rooms', { name: 'Uji Bot', capacity: 2, startingCapital: 1_000_000 });
    expect(room.status).toBe(201);
    const roomId = room.data.roomId as string;

    const add = await t.call('POST', `/api/admin/rooms/${roomId}/bots`, {});
    expect(add.status).toBe(200);
    expect(add.data.username).not.toMatch(/bot/i);
    expect(t.ops.at(-1)?.op).toBe('bot/add');
    expect(await t.store.assignedBotUids(roomId)).toEqual(new Set([add.data.uid]));
  });

  it('room penuh menolak bot; username mengandung "bot" ditolak', async () => {
    const t = setup();
    const roomId = (await t.call('POST', '/api/admin/rooms', { name: 'Penuh Ya', capacity: 2 })).data.roomId as string;
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots`, { username: 'rina_bot' })).status).toBe(400);
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots`, {})).status).toBe(200);
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots`, {})).status).toBe(409);
  });

  it('bila room menolak bot, slot D1 dan profil dikembalikan (tidak ada bot tanpa persona)', async () => {
    const t = setup({ failBotAdd: true });
    const roomId = (await t.call('POST', '/api/admin/rooms', { name: 'Gagal Ya', capacity: 5 })).data.roomId as string;
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots`, { username: 'sari99' })).status).toBe(502);
    expect((await t.store.assignedBotUids(roomId)).size).toBe(0);
    expect(await t.store.usernameTaken('sari99')).toBe(false);
  });

  it('room penuh: username bot yang ditolak tetap bisa dipakai lagi', async () => {
    const t = setup();
    const roomId = (await t.call('POST', '/api/admin/rooms', { name: 'Penuh Dua', capacity: 2 })).data.roomId as string;
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots`, { username: 'wulan07' })).status).toBe(200);
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots`, { username: 'dewi99' })).status).toBe(409);
    expect(await t.store.usernameTaken('dewi99')).toBe(false);
  });

  it('modal awal bot diteruskan ke room dan dibatasi', async () => {
    const t = setup();
    const roomId = (await t.call('POST', '/api/admin/rooms', { name: 'Modal Ya', capacity: 5 })).data.roomId as string;
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots`, { startingCapital: -5 })).status).toBe(400);
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots`, { startingCapital: 750_000 })).status).toBe(200);
    expect(t.ops.at(-1)).toMatchObject({ op: 'bot/add', body: { startingCapital: 750_000 } });
  });

  it('template persona: dikenal diteruskan ke room, tidak dikenal ditolak', async () => {
    const t = setup();
    const roomId = (await t.call('POST', '/api/admin/rooms', { name: 'Templat Ya', capacity: 5 })).data.roomId as string;
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots`, { template: 'ngawur' })).status).toBe(400);
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots`, { template: 'kalong' })).status).toBe(200);
    expect(t.ops.at(-1)).toMatchObject({ op: 'bot/add', body: { template: 'kalong' } });
  });

  it('hapus bot: slot & profil dilepas; uid pemain asli ditolak', async () => {
    const t = setup();
    const roomId = (await t.call('POST', '/api/admin/rooms', { name: 'Hapus Ya', capacity: 5 })).data.roomId as string;
    const add = await t.call('POST', `/api/admin/rooms/${roomId}/bots`, { username: 'tika_jaya' });
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots/${add.data.uid}/delete`)).status).toBe(200);
    expect(t.ops.at(-1)).toEqual({ op: 'bot/delete', body: { uid: add.data.uid } });
    expect((await t.store.assignedBotUids(roomId)).size).toBe(0);
    expect(await t.store.usernameTaken('tika_jaya')).toBe(false);
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots/u_manusia/delete`)).status).toBe(400);
  });

  it('jeda & ubah persona bot', async () => {
    const t = setup();
    const roomId = (await t.call('POST', '/api/admin/rooms', { name: 'Jeda Ya', capacity: 5 })).data.roomId as string;
    const uid = (await t.call('POST', `/api/admin/rooms/${roomId}/bots`, {})).data.uid as string;
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots/${uid}/pause`, { paused: true })).status).toBe(200);
    expect(t.ops.at(-1)).toEqual({ op: 'bot/pause', body: { uid, paused: true } });
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots/${uid}/pause`, {})).status).toBe(400);
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots/bot_tidakada/pause`, { paused: false })).status).toBe(404);
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots/${uid}/persona`, { markup: 1.2 })).status).toBe(200);
    const bad = await t.call('POST', `/api/admin/rooms/${roomId}/bots/${uid}/persona`, { markup: 5 });
    expect(bad.status).toBe(400);
    expect(bad.data.message).toContain('markup');
  });

  it('daftar bot memuat slot D1 yang tidak dikenal room (ditandai missing)', async () => {
    const t = setup();
    const roomId = (await t.call('POST', '/api/admin/rooms', { name: 'Daftar Ya', capacity: 5 })).data.roomId as string;
    const uid = (await t.call('POST', `/api/admin/rooms/${roomId}/bots`, { username: 'nadia_ar' })).data.uid as string;
    const list = await t.call('GET', `/api/admin/rooms/${roomId}/bots`);
    expect(list.status).toBe(200);
    expect(list.data.bots).toEqual([expect.objectContaining({ uid, username: 'nadia_ar', missing: true })]);
  });

  it('keluarkan bot: slot D1 dilepas dan room diberi tahu', async () => {
    const t = setup();
    const roomId = (await t.call('POST', '/api/admin/rooms', { name: 'Keluar Ya', capacity: 5 })).data.roomId as string;
    const uid = (await t.call('POST', `/api/admin/rooms/${roomId}/bots`, {})).data.uid as string;
    const rm = await t.call('POST', `/api/admin/rooms/${roomId}/bots/${uid}/remove`);
    expect(rm.status).toBe(200);
    expect(t.ops.at(-1)).toEqual({ op: 'bot/remove', body: { uid } });
    expect((await t.store.assignedBotUids(roomId)).size).toBe(0);
    expect((await t.call('POST', `/api/admin/rooms/${roomId}/bots/bot_tidakada/remove`)).status).toBe(404);
  });
});

describe('admin: storage bot', () => {
  it('bot storage dibuat sekali lalu dimasukkan ke beberapa room dengan persona yang sama', async () => {
    const t = setup();
    const made = await t.call('POST', '/api/admin/bot-library', { username: 'sari_dagang', template: 'seimbang', startingCapital: 500_000, patch: { tickMinutes: 5, sessionsPerDay: 3 } });
    expect(made.status).toBe(200);
    const uid = made.data.bot.uid as string;
    expect(made.data.bot.persona).toMatchObject({ tickMinutes: 5, sessionsPerDay: 3, template: 'seimbang' });
    expect((await t.call('POST', '/api/admin/bot-library', { patch: { tickMinutes: 1 } })).status).toBe(400);

    const a = (await t.call('POST', '/api/admin/rooms', { name: 'Room Satu', capacity: 5 })).data.roomId as string;
    const b = (await t.call('POST', '/api/admin/rooms', { name: 'Room Dua', capacity: 5 })).data.roomId as string;
    for (const roomId of [a, b]) {
      const add = await t.call('POST', `/api/admin/rooms/${roomId}/bots`, { libraryUid: uid });
      expect(add.status).toBe(200);
      const body = t.ops.at(-1)!.body as { uid: string; persona: { tickMinutes: number }; startingCapital: number };
      expect(body).toMatchObject({ uid, startingCapital: 500_000, persona: { tickMinutes: 5 } });
    }
    expect((await t.call('POST', `/api/admin/rooms/${a}/bots`, { libraryUid: uid })).status).toBe(409);
    const list = await t.call('GET', '/api/admin/bot-library');
    expect(list.data.bots[0].rooms.sort()).toEqual([a, b].sort());

    // Ubah & terapkan ke room yang memakai.
    const upd = await t.call('POST', `/api/admin/bot-library/${uid}`, { patch: { markup: 1.5 }, applyToRooms: true });
    expect(upd.status).toBe(200);
    expect(t.ops.filter((o) => o.op === 'bot/persona')).toHaveLength(2);

    // Dihapus dari satu room: profil tetap ada karena masih di storage.
    expect((await t.call('POST', `/api/admin/rooms/${a}/bots/${uid}/delete`)).status).toBe(200);
    expect(await t.store.usernameTaken('sari_dagang')).toBe(true);
    // Hapus dari storage saat masih di room b: tetap bermain di b.
    expect((await t.call('POST', `/api/admin/bot-library/${uid}/delete`)).status).toBe(200);
    expect(await t.store.assignedBotUids(b)).toEqual(new Set([uid]));
    expect((await t.call('GET', '/api/admin/bot-library')).data.bots).toEqual([]);
  });
});
