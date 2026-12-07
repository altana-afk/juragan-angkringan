import { describe, expect, it } from 'vitest';
import { LobbyApi, type RoomGateway } from '../../server/multiplayer/src/api/LobbyApi';
import { issueDevToken } from '../../server/multiplayer/src/auth/identity';
import { parseConfig } from '../../server/multiplayer/src/config';
import { LobbyStore } from '../../server/multiplayer/src/lobby/LobbyStore';
import { memoryD1 } from './helpers/sqlite';

const DEV = 'd'.repeat(32);
const RUNNER = 'r'.repeat(40);
const ORIGIN = 'http://localhost:5173';

function setup() {
  const now = Date.UTC(2026, 11, 7, 5, 0, 0);
  const store = new LobbyStore(memoryD1());
  const rooms = {} as RoomGateway;
  const config = parseConfig({ ENVIRONMENT: 'development', AUTH_MODE: 'dev', TICKET_SECRET: 't'.repeat(40), DEV_AUTH_SECRET: DEV, ALLOWED_ORIGINS: ORIGIN, ADMIN_UIDS: 'dev_admin', SP_BOT_SECRET: RUNNER });
  const lobby = new LobbyApi({ config, store, rooms, verifyFirebase: async () => ({ uid: 'x' }), fetchUsername: async () => null, now: () => now });
  const send = async (method: string, path: string, auth: string, body?: unknown) => {
    const res = await lobby.handle(
      new Request(`https://mp.test${path}`, {
        method,
        headers: { Origin: ORIGIN, Authorization: `Bearer ${auth}`, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      }),
    );
    return { status: res.status, data: (await res.json()) as any };
  };
  const admin = async (method: string, path: string, body?: unknown) => send(method, path, await issueDevToken('admin', DEV, now), body);
  const runner = (method: string, path: string, body?: unknown, secret = RUNNER) => send(method, path, secret, body);
  return { admin, runner };
}

describe('bot single player: API admin & runner', () => {
  it('tambah banyak bot, ubah persona, jeda, hapus dua langkah', async () => {
    const t = setup();
    const add = await t.admin('POST', '/api/admin/sp-bots', { count: 3, template: 'santai' });
    expect(add.status).toBe(200);
    expect(add.data.bots).toHaveLength(3);
    const [a, b] = add.data.bots;
    expect(a.persona.template).toBe('santai');
    expect(a.username).not.toMatch(/bot/i);
    expect((await t.admin('POST', '/api/admin/sp-bots', { count: 51 })).status).toBe(400);
    expect((await t.admin('POST', '/api/admin/sp-bots', { count: 1, username: 'robot_x' })).status).toBe(400);

    expect((await t.admin('POST', `/api/admin/sp-bots/${a.id}/persona`, { patch: { skill: 0.99 } })).status).toBe(400);
    const p = await t.admin('POST', `/api/admin/sp-bots/${a.id}/persona`, { patch: { maxDaysPerRealDay: 3 } });
    expect(p.data.bot.persona.maxDaysPerRealDay).toBe(3);
    expect((await t.admin('POST', `/api/admin/sp-bots/${b.id}/pause`, { paused: true })).status).toBe(200);

    // Runner: tanpa secret → 404; dengan secret melihat status terbaru.
    expect((await t.runner('GET', '/api/sp-runner/bots', undefined, 'salah')).status).toBe(404);
    const seen = await t.runner('GET', '/api/sp-runner/bots');
    expect(seen.data.bots.find((x: any) => x.id === b.id).status).toBe('paused');
    expect(seen.data.bots[0].firebaseUid).toMatch(/^[A-Za-z0-9]{28}$/);

    // Hapus: ditandai dulu, baris hilang setelah runner melapor sudah bersih.
    await t.admin('POST', `/api/admin/sp-bots/${a.id}/delete`);
    expect((await t.admin('GET', '/api/admin/sp-bots')).data.bots.find((x: any) => x.id === a.id).status).toBe('deleting');
    const report = { activity: 'playing', day: 4, money: 900000, bestDayRevenue: 300000, peakMoney: 950000, daysToday: 2, lastPlayedAt: 1 };
    expect((await t.runner('POST', '/api/sp-runner/report', { runner: { version: 'x', host: 'vps' }, reports: [{ id: b.id, report }], deleted: [a.id, b.id], renamed: [{ id: b.id, username: 'budi_77' }] })).status).toBe(200);
    const list = await t.admin('GET', '/api/admin/sp-bots');
    expect(list.data.bots.map((x: any) => x.id)).not.toContain(a.id);
    // b tidak berstatus deleting → tidak ikut terhapus walau dikirim di `deleted`.
    const bb = list.data.bots.find((x: any) => x.id === b.id);
    expect(bb).toMatchObject({ username: 'budi_77', report: { day: 4 } });
    expect(list.data.runner.lastSeenAt).toBeTypeOf('number');
    expect(bb.schedule).toBeInstanceOf(Array);
  });
});
