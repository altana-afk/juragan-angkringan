/**
 * Global Bot Activity Manager (docs/multiplayer/BOT_ACTIVITY.md) — registry, decision engine, dan integrasi runner
 * single player, semuanya di atas SQLite asli (migrasi D1 yang sama dengan produksi).
 *
 * Tes room multiplayer asli (RoomManager, banyak proses) ada di bot-activity-node.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { LobbyApi, type RoomGateway } from '../../server/multiplayer/src/api/LobbyApi';
import { decide, chooseRoom, type DecisionContext, type RoomCandidate } from '../../server/multiplayer/src/bot/activity/decision';
import { BotActivityManager, type RoomDirectory } from '../../server/multiplayer/src/bot/activity/manager';
import { BotActivityStore, type ActivityEvent } from '../../server/multiplayer/src/bot/activity/registry';
import { parseConfig } from '../../server/multiplayer/src/config';
import { LobbyStore } from '../../server/multiplayer/src/lobby/LobbyStore';
import { lifeRng, makeBotLife, BOT_LIFE_ARCHETYPES } from '../../src/multiplayer/shared/botLife';
import { makeSpPersona, spSessionAt, type SpBotPersona } from '../../src/multiplayer/shared/spBot';
import { MemoryStorage, type StorageLike } from '../../src/systems/SaveSystem';
import { SpBotRunner, type BotDisk, type Control, type Leaderboard, type Memory } from '../../tools/sp-bot/runner';
import { memoryD1 } from './helpers/sqlite';

const MIN = 60_000;
const RUNNER = 'r'.repeat(40);
/** 10.00 WIB, Senin 7 Des 2026. */
const T0 = Date.UTC(2026, 11, 7, 3, 0, 0);

/** Direktori room tiruan untuk tes tanpa room asli: mencatat siapa online di mana. */
function fakeRooms(): RoomDirectory & { online: Map<string, { roomId: string; sessionId: string }>; calls: string[] } {
  const online = new Map<string, { roomId: string; sessionId: string }>();
  const calls: string[] = [];
  return {
    online,
    calls,
    async startSession(roomId, uid, sessionId) {
      calls.push(`start ${roomId} ${uid}`);
      const cur = online.get(uid);
      if (cur && cur.sessionId !== sessionId) throw new Error(`double session for ${uid}: ${cur.roomId} + ${roomId}`);
      online.set(uid, { roomId, sessionId });
      return { ok: true };
    },
    async endSession(roomId, uid, sessionId) {
      calls.push(`end ${roomId} ${uid}`);
      const cur = online.get(uid);
      if (cur && cur.roomId === roomId && (sessionId === '*' || cur.sessionId === sessionId)) {
        online.delete(uid);
        return true;
      }
      return false;
    },
    async extendSession() {
      return true;
    },
    async botInfo() {
      return null;
    },
    async join() {
      return true;
    },
    async managedSessions() {
      return [...online].map(([uid, s]) => ({ uid, roomId: s.roomId, sessionId: s.sessionId, online: true }));
    },
  };
}

function setup(opts: { spLeaseMs?: number } = {}) {
  const clock = { now: T0 };
  const d1 = memoryD1();
  const events: ActivityEvent[] = [];
  const store = new LobbyStore(d1);
  const act = new BotActivityStore(d1, (e) => events.push(e));
  const rooms = fakeRooms();
  const manager = new BotActivityManager(act, rooms, { spLeaseMs: opts.spLeaseMs ?? 10 * MIN });
  const config = parseConfig({ ENVIRONMENT: 'development', AUTH_MODE: 'dev', TICKET_SECRET: 't'.repeat(40), DEV_AUTH_SECRET: 'd'.repeat(32), ALLOWED_ORIGINS: 'http://localhost', ADMIN_UIDS: 'dev_admin', SP_BOT_SECRET: RUNNER });
  const lobby = new LobbyApi({ config, store, rooms: {} as RoomGateway, verifyFirebase: async () => ({ uid: 'x' }), fetchUsername: async () => null, now: () => clock.now, botActivity: manager });
  const call = async (method: string, path: string, body?: unknown, gbam = true) => {
    const res = await lobby.handle(
      new Request(`https://mp.test${path}`, {
        method,
        headers: { Authorization: `Bearer ${RUNNER}`, ...(gbam ? { 'X-SP-Runner-Gbam': '1' } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      }),
    );
    if (!res.ok) throw new Error(`control_${res.status}`);
    return res.json() as Promise<any>;
  };
  /** Control runner yang benar-benar memanggil API server (rute /api/sp-runner/*). */
  const control: Control = {
    bots: async () => (await call('GET', '/api/sp-runner/bots')).bots,
    report: async (b) => void (await call('POST', '/api/sp-runner/report', { runner: { version: 't', host: 'test' }, ...b })),
    activity: async (b) => call('POST', '/api/sp-runner/activity', b),
  };
  return { clock, d1, events, store, act, rooms, manager, control, call };
}

function spPersona(seed: number, patch: Partial<SpBotPersona> = {}): SpBotPersona {
  return { ...makeSpPersona(seed), restDaysPerWeek: 0, wakeHour: 6, sleepHour: 23, sessionsPerDay: 4, sessionMinutes: 120, dayPaceMinutes: 4, breakChance: 0, maxDaysPerRealDay: 30, ...patch };
}

async function addSp(t: ReturnType<typeof setup>, id: string, username: string, persona = spPersona(7)): Promise<string> {
  await t.store.insertSpBot({ id, firebaseUid: id.replace('sp_', 'F').padEnd(28, 'x'), username, personaJson: JSON.stringify(persona) }, t.clock.now);
  await t.act.syncIdentities(t.clock.now);
  return (await t.act.identityBySp(id))!.bot_id;
}

async function addMp(t: ReturnType<typeof setup>, uid: string, username: string): Promise<string> {
  await t.store.createBotProfile(uid, username, t.clock.now);
  // Identitas bot multiplayer bersumber dari storage bot (atau slot room).
  await t.store.saveLibraryBot({ uid, username, personaJson: JSON.stringify({ seed: 5 }), startingCapital: null }, t.clock.now);
  await t.act.syncIdentities(t.clock.now);
  return (await t.act.identityByMp(uid))!.bot_id;
}

function diskFakes() {
  const storages = new Map<string, StorageLike>();
  const memories = new Map<string, Memory>();
  const disk: BotDisk = {
    storage: (id) => storages.get(id) ?? (storages.set(id, new MemoryStorage()), storages.get(id)!),
    readMemory: (id) => (memories.has(id) ? structuredClone(memories.get(id)!) : null),
    writeMemory: (id, m) => void memories.set(id, structuredClone(m)),
    remove: (id) => void (storages.delete(id), memories.delete(id)),
  };
  const leaderboard: Leaderboard = { claim: async () => true, getScore: async () => null, setScore: async () => undefined, remove: async () => undefined };
  return { disk, memories, storages, leaderboard };
}

function runnerFor(t: ReturnType<typeof setup>, runnerId: string, f = diskFakes()) {
  const runner = new SpBotRunner({ control: t.control, leaderboard: f.leaderboard, disk: f.disk, now: () => t.clock.now, runnerId });
  return { runner, f, days: (id: string) => f.memories.get(id)?.daysToday ?? 0 };
}

/** Invarian dasar registry: setiap bot paling banyak satu aktivitas, dan bentuk barisnya konsisten. */
function assertRegistryShape(t: ReturnType<typeof setup>): void {
  const rows = t.d1.raw.prepare('SELECT * FROM bot_global_activity').all() as { activity_mode: string; activity_status: string; session_id: string | null; active_room_id: string | null }[];
  for (const r of rows) {
    if (r.activity_mode === 'IDLE') expect([r.activity_status, r.session_id, r.active_room_id]).toEqual(['idle', null, null]);
    else expect(r.session_id).not.toBeNull();
    if (r.activity_mode === 'MULTIPLAYER') expect(r.active_room_id).not.toBeNull();
    if (r.activity_mode === 'SINGLE_PLAYER') expect(r.active_room_id).toBeNull();
  }
}

// ================================================================================================ registry

describe('GBAM registry: klaim atomik & lease', () => {
  it('skema menolak baris yang melanggar invarian (IDLE dengan sesi, MULTIPLAYER tanpa room)', async () => {
    const t = setup();
    const bot = await addMp(t, 'bot_aaaaaaaaaaaaaaaa', 'nadia_jaya');
    expect(() => t.d1.raw.prepare("UPDATE bot_global_activity SET session_id = 'x' WHERE bot_id = ?").run(bot)).toThrow();
    expect(() => t.d1.raw.prepare("UPDATE bot_global_activity SET activity_mode = 'MULTIPLAYER', activity_status = 'active', session_id = 'x' WHERE bot_id = ?").run(bot)).toThrow();
    // session_id unik: dua bot tidak bisa berbagi sesi.
    const bot2 = await addMp(t, 'bot_bbbbbbbbbbbbbbbb', 'rudi_77');
    t.d1.raw.prepare("UPDATE bot_global_activity SET activity_mode = 'SINGLE_PLAYER', activity_status = 'active', session_id = 'same' WHERE bot_id = ?").run(bot);
    expect(() => t.d1.raw.prepare("UPDATE bot_global_activity SET activity_mode = 'SINGLE_PLAYER', activity_status = 'active', session_id = 'same' WHERE bot_id = ?").run(bot2)).toThrow();
  });

  it('A/B: satu bot satu aktivitas — klaim kedua (SP atau MP, room mana pun) ditolak dan tercatat', async () => {
    const t = setup();
    const bot = await addMp(t, 'bot_aaaaaaaaaaaaaaaa', 'nadia_jaya');
    const base = { botId: bot, now: T0, leaseMs: 10 * MIN, plannedEnd: T0 + 30 * MIN, reason: 'tes', status: 'active' as const };
    const a = await t.act.claim({ ...base, mode: 'MULTIPLAYER', roomId: 'roomaaaaaa', owner: 'room:roomaaaaaa' });
    expect(a.ok).toBe(true);
    const b = await t.act.claim({ ...base, mode: 'MULTIPLAYER', roomId: 'roombbbbbb', owner: 'room:roombbbbbb' });
    const c = await t.act.claim({ ...base, mode: 'SINGLE_PLAYER', owner: 'sp:*' });
    expect(b).toMatchObject({ ok: false, code: 'busy' });
    expect(c).toMatchObject({ ok: false, code: 'busy' });
    const row = await t.act.row(bot);
    expect(row).toMatchObject({ activity_mode: 'MULTIPLAYER', active_room_id: 'roomaaaaaa' });
    expect(t.events.filter((e) => e.event === 'BOT_ACTIVITY_REJECTED')).toHaveLength(2);
    expect((await t.act.counters()).rejected).toBe(2);
    assertRegistryShape(t);
  });

  it('bot yang dijeda tidak bisa diklaim', async () => {
    const t = setup();
    const bot = await addMp(t, 'bot_aaaaaaaaaaaaaaaa', 'nadia_jaya');
    await t.act.setPaused(bot, true, T0);
    expect(await t.act.claim({ botId: bot, mode: 'SINGLE_PLAYER', owner: 'sp:*', status: 'pending', now: T0, leaseMs: MIN, plannedEnd: T0 + MIN, reason: 'x' })).toMatchObject({ ok: false, code: 'paused' });
  });

  it('G: lease kedaluwarsa — proses lama tidak bisa melepas, memperpanjang, atau memulai sesi pemilik baru', async () => {
    const t = setup();
    const bot = await addMp(t, 'bot_aaaaaaaaaaaaaaaa', 'nadia_jaya');
    const old = await t.act.claim({ botId: bot, mode: 'SINGLE_PLAYER', owner: 'sp:A', status: 'active', now: T0, leaseMs: 2 * MIN, plannedEnd: T0 + 60 * MIN, reason: 'x' });
    if (!old.ok) throw new Error('claim');
    const oldSid = old.row.session_id!;
    // Lease belum habis: pembersihan "hanya yang kedaluwarsa" tidak menyentuhnya.
    expect(await t.act.release(oldSid, T0 + MIN, 'expired', T0, { onlyExpired: true })).toBeNull();
    // A berhenti memperpanjang. Lease habis → tidak bisa diperpanjang lagi; scheduler membersihkan.
    expect(await t.act.renew(oldSid, 'sp:A', T0 + 3 * MIN, 2 * MIN)).toBeNull();
    expect(await t.manager.expireStale(T0 + 3 * MIN)).toBe(1);
    expect(t.events.map((e) => e.event)).toContain('BOT_SESSION_EXPIRED');
    // Pemilik baru.
    const fresh = await t.act.claim({ botId: bot, mode: 'MULTIPLAYER', roomId: 'roombbbbbb', owner: 'room:roombbbbbb', status: 'active', now: T0 + 4 * MIN, leaseMs: 10 * MIN, plannedEnd: T0 + 60 * MIN, reason: 'x' });
    expect(fresh.ok).toBe(true);
    // Proses lama bangun dan mencoba melepas/memperpanjang/memulai dengan sesi lamanya: semuanya ditolak.
    expect(await t.act.release(oldSid, T0 + 5 * MIN, 'planned', T0)).toBeNull();
    expect(await t.act.renew(oldSid, 'sp:A', T0 + 5 * MIN, 10 * MIN)).toBeNull();
    expect(await t.act.start(oldSid, 'sp:A', T0 + 5 * MIN, 10 * MIN)).toBeNull();
    expect(await t.act.row(bot)).toMatchObject({ activity_mode: 'MULTIPLAYER', active_room_id: 'roombbbbbb', session_id: fresh.ok ? fresh.row.session_id : '' });
    // Pemilik lain (owner berbeda) pun tidak bisa melepas sesi yang bukan miliknya bila owner disebut.
    expect(await t.act.release(fresh.ok ? fresh.row.session_id! : '', T0 + 5 * MIN, 'x', T0, { owner: 'sp:A' })).toBeNull();
    assertRegistryShape(t);
  });

  it('C (registry): pindah room adalah satu UPDATE — sesi lama langsung diganti, tidak ada celah IDLE', async () => {
    const t = setup();
    const bot = await addMp(t, 'bot_aaaaaaaaaaaaaaaa', 'nadia_jaya');
    const a = await t.act.claim({ botId: bot, mode: 'MULTIPLAYER', roomId: 'roomaaaaaa', owner: 'room:roomaaaaaa', status: 'active', now: T0, leaseMs: 10 * MIN, plannedEnd: T0 + 30 * MIN, reason: 'x' });
    if (!a.ok) throw new Error('claim');
    const moved = await t.act.transfer(a.row.session_id!, 'roombbbbbb', 's_new', 'room:roombbbbbb', T0 + MIN, 10 * MIN, T0 + 40 * MIN);
    expect(moved).toMatchObject({ activity_mode: 'MULTIPLAYER', active_room_id: 'roombbbbbb', session_id: 's_new', activity_status: 'pending', last_room_id: 'roomaaaaaa' });
    // Sesi lama tidak bisa dipakai lagi untuk apa pun.
    expect(await t.act.transfer(a.row.session_id!, 'roomcccccc', 's_x', 'room:roomcccccc', T0 + MIN, 10 * MIN, T0 + 40 * MIN)).toBeNull();
    expect(await t.act.release(a.row.session_id!, T0 + MIN, 'room_ended', T0)).toBeNull();
    // Hanya room tujuan yang bisa memulai sesi baru.
    expect(await t.act.start('s_new', 'room:roomaaaaaa', T0 + MIN, 10 * MIN)).toBeNull();
    expect(await t.act.start('s_new', 'room:roombbbbbb', T0 + MIN, 10 * MIN)).toMatchObject({ activity_status: 'active' });
  });

  it('perubahan persona oleh admin membangunkan bot yang istirahat, tidak mengganggu bot yang bermain', async () => {
    const t = setup();
    const a = await addSp(t, 'sp_aaaaaaaaaaaa', 'sari_jkt');
    const b = await addSp(t, 'sp_bbbbbbbbbbbb', 'budi_77');
    await t.act.setDecision(a, T0 + 6 * 60 * MIN, 'tidur', null, T0, null);
    const c = await t.act.claim({ botId: b, mode: 'SINGLE_PLAYER', owner: 'sp:*', status: 'pending', now: T0, leaseMs: 10 * MIN, plannedEnd: T0 + 60 * MIN, reason: 'x' });
    expect(c.ok).toBe(true);
    await t.act.wake('sp_id', 'sp_aaaaaaaaaaaa', T0 + MIN);
    await t.act.wake('sp_id', 'sp_bbbbbbbbbbbb', T0 + MIN);
    expect((await t.act.row(a))!.next_decision_at).toBe(T0 + MIN);
    expect((await t.act.row(b))!.next_decision_at).toBe(T0 + 60 * MIN);
  });

  it('identitas: bot SP & MP terpisah bisa digabung hanya saat keduanya IDLE', async () => {
    const t = setup();
    const sp = await addSp(t, 'sp_aaaaaaaaaaaa', 'sari_jkt');
    const mp = await addMp(t, 'bot_aaaaaaaaaaaaaaaa', 'sari_jkt');
    await t.act.claim({ botId: sp, mode: 'SINGLE_PLAYER', owner: 'sp:*', status: 'pending', now: T0, leaseMs: MIN, plannedEnd: T0 + MIN, reason: 'x' });
    expect(await t.act.link('sp_aaaaaaaaaaaa', 'bot_aaaaaaaaaaaaaaaa', T0)).toMatchObject({ ok: false, code: 'busy' });
    await t.manager.expireStale(T0 + 2 * MIN);
    const res = await t.act.link('sp_aaaaaaaaaaaa', 'bot_aaaaaaaaaaaaaaaa', T0 + 2 * MIN);
    expect(res).toEqual({ ok: true, botId: mp });
    expect(await t.act.identity(sp)).toBeNull();
    expect(await t.act.identity(mp)).toMatchObject({ mp_uid: 'bot_aaaaaaaaaaaaaaaa', sp_id: 'sp_aaaaaaaaaaaa' });
    // Sinkronisasi berikutnya tidak membuat identitas terpisah lagi.
    await t.act.syncIdentities(T0 + 3 * MIN);
    expect(t.d1.raw.prepare('SELECT COUNT(*) AS n FROM bot_identities').get()).toEqual({ n: 1 });
  });
});

// ================================================================================================ decision engine

function room(id: string, patch: Partial<RoomCandidate> = {}): RoomCandidate {
  return { id, name: `Room ${id}`, capacity: 10, members: 3, online: 2, botsActive: 0, hasPassword: false, archived: false, isMember: true, visits: 0, lastVisitAt: null, ...patch };
}

function ctxOf(patch: Partial<DecisionContext> = {}): DecisionContext {
  return {
    now: T0,
    botId: 'bot_x',
    life: makeBotLife(42, 'seimbang'),
    caps: { sp: true, mp: true, explore: true },
    current: null,
    last: null,
    window: { start: T0 - 30 * MIN, end: T0 + 3 * 60 * MIN, source: 'mp' },
    nextWindowStart: null,
    spDailyLimit: false,
    rooms: [room('roomaaaaaa'), room('roombbbbbb')],
    memberships: 2,
    limits: { maxBotsPerRoom: 8, reserveSlots: 1, maxMemberships: 4 },
    plan: null,
    ...patch,
  };
}

describe('GBAM decision engine', () => {
  it('deterministik: konteks & menit yang sama → keputusan & seed yang sama', () => {
    const c = ctxOf();
    expect(decide(c)).toEqual(decide(c));
    expect(decide(c).trace.seed).not.toBe(decide({ ...c, now: c.now + MIN }).trace.seed);
  });

  it('di luar jadwal → menunggu sampai jadwal berikutnya; sedang aktif tetapi jadwal habis → berhenti', () => {
    const idle = decide(ctxOf({ window: null, nextWindowStart: T0 + 2 * 60 * MIN })).decision;
    expect(idle).toMatchObject({ kind: 'WAIT', until: T0 + 2 * 60 * MIN });
    const active = decide(ctxOf({ window: null, current: { mode: 'MULTIPLAYER', roomId: 'roomaaaaaa', startedAt: T0 - 60 * MIN, plannedEnd: T0 } })).decision;
    expect(active.kind).toBe('END');
  });

  it('istirahat setelah sesi, dan batas harian SP mengakhiri sesi SP', () => {
    const rest = decide(ctxOf({ life: { ...makeBotLife(1, 'kasual'), modeSwitchPreference: 0 }, last: { mode: 'SINGLE_PLAYER', roomId: null, sessionStart: T0 - 61 * MIN, sessionEnd: T0 - MIN, endReason: 'planned' } })).decision;
    expect(rest.kind).toBe('WAIT');
    expect(rest.reason).toMatch(/Istirahat/);
    const limit = decide(ctxOf({ spDailyLimit: true, current: { mode: 'SINGLE_PLAYER', roomId: null, startedAt: T0 - 30 * MIN, plannedEnd: T0 } })).decision;
    expect(limit).toMatchObject({ kind: 'END', then: null });
  });

  it('persona menentukan pilihan: solo lebih sering SP, sosial lebih sering MP', () => {
    const tally = (arch: string) => {
      const out = { sp: 0, mp: 0 };
      for (let s = 0; s < 400; s++) {
        const life = { ...makeBotLife(s, arch), activityFrequency: 1 };
        const d = decide(ctxOf({ botId: `bot_${s}`, life, now: T0 + s * MIN })).decision;
        if (d.kind === 'START') out[d.mode === 'SINGLE_PLAYER' ? 'sp' : 'mp']++;
      }
      return out;
    };
    const solo = tally('solo');
    const social = tally('sosial');
    expect(solo.sp).toBeGreaterThan(solo.mp);
    expect(social.mp).toBeGreaterThan(social.sp);
  });

  it('pemilihan room: arsip, penuh bot, berpassword (bukan anggota), dan penuh pemain dilewati', () => {
    const c = ctxOf({
      rooms: [
        room('archived00', { archived: true }),
        room('botsfull00', { botsActive: 8 }),
        room('password00', { isMember: false, hasPassword: true }),
        room('nofreeslot', { isMember: false, members: 9, capacity: 10 }),
        room('pausedbot0', { botPaused: true }),
        room('okroom0000', { isMember: false }),
      ],
    });
    for (let i = 0; i < 50; i++) expect(chooseRoom(c, lifeRng(i))?.room.id).toBe('okroom0000');
    // Bot yang tidak boleh menjelajah hanya memilih room keanggotaannya.
    expect(chooseRoom({ ...c, caps: { ...c.caps, explore: false } }, lifeRng(1))).toBeNull();
  });

  it('arketipe bisa ditambah: setiap arketipe menghasilkan persona valid 0..1', () => {
    for (const a of BOT_LIFE_ARCHETYPES) {
      const p = makeBotLife(9, a.id);
      expect(p.archetype).toBe(a.id);
      for (const [k, v] of Object.entries(p)) if (k !== 'seed' && k !== 'archetype') expect(v as number).toBeGreaterThanOrEqual(0), expect(v as number).toBeLessThanOrEqual(1);
    }
  });
});

// ================================================================================================ runner SP

describe('GBAM × runner single player (API server asli)', () => {
  it('A: runner tidak memainkan hari tanpa hak SP; dengan hak SP bermain; runner kedua ditolak', async () => {
    const t = setup();
    const bot = await addSp(t, 'sp_aaaaaaaaaaaa', 'sari_jkt');
    const r1 = runnerFor(t, 'vps-1');
    const r2 = runnerFor(t, 'vps-2');
    await r1.runner.sync();
    await r2.runner.sync();
    expect(r1.runner.managed).toBe(true);
    // IDLE: tidak ada yang bermain walau jadwal SP lama sedang aktif.
    for (let i = 0; i < 5; i++, t.clock.now += MIN) await Promise.all([r1.runner.tick(), r2.runner.tick()]);
    expect(r1.days('sp_aaaaaaaaaaaa') + r2.days('sp_aaaaaaaaaaaa')).toBe(0);

    // Scheduler memberi hak single player (pending, "sp:*").
    const s = (await t.act.state(bot))!;
    expect((await t.manager.startSinglePlayer(s, t.clock.now, t.clock.now + 60 * MIN, 'tes')).ok).toBe(true);
    await r1.runner.sync();
    await r2.runner.sync();
    // Kedua runner berebut di putaran yang sama: hanya satu yang mendapat sesi.
    await Promise.all([r1.runner.tick(), r2.runner.tick()]);
    const played = [r1.days('sp_aaaaaaaaaaaa'), r2.days('sp_aaaaaaaaaaaa')];
    expect(played.filter((n) => n > 0)).toHaveLength(1);
    const winner = played[0]! > 0 ? r1 : r2;
    const loser = winner === r1 ? r2 : r1;
    expect(await t.act.row(bot)).toMatchObject({ activity_mode: 'SINGLE_PLAYER', activity_status: 'active', owner: winner === r1 ? 'sp:vps-1' : 'sp:vps-2' });
    for (let i = 0; i < 30; i++, t.clock.now += MIN) {
      if (i % 5 === 0) await Promise.all([r1.runner.sync(), r2.runner.sync()]);
      await Promise.all([r1.runner.tick(), r2.runner.tick()]);
    }
    expect(loser.days('sp_aaaaaaaaaaaa')).toBe(0);
    expect(winner.days('sp_aaaaaaaaaaaa')).toBeGreaterThan(3);
    expect(t.events.map((e) => e.event)).toContain('BOT_SP_STARTED');
    expect(t.events.some((e) => e.event === 'BOT_ACTIVITY_REJECTED' && e.reason === 'sp_start_not_owner')).toBe(true);
    // Selama SP aktif, klaim multiplayer ditolak.
    expect(await t.act.claim({ botId: bot, mode: 'MULTIPLAYER', roomId: 'roomaaaaaa', owner: 'room:roomaaaaaa', status: 'pending', now: t.clock.now, leaseMs: MIN, plannedEnd: t.clock.now + MIN, reason: 'x' })).toMatchObject({ ok: false, code: 'busy' });
  }, 60_000);

  it('runner melepas sesi pada rencana akhir dan saat batas harian tercapai; tidak bermain sesudahnya', async () => {
    const t = setup();
    const bot = await addSp(t, 'sp_aaaaaaaaaaaa', 'sari_jkt', spPersona(3, { maxDaysPerRealDay: 3 }));
    const r = runnerFor(t, 'vps-1');
    await t.manager.startSinglePlayer((await t.act.state(bot))!, t.clock.now, t.clock.now + 120 * MIN, 'tes');
    await r.runner.sync();
    for (let i = 0; i < 40; i++, t.clock.now += MIN) await r.runner.tick();
    expect(r.days('sp_aaaaaaaaaaaa')).toBe(3);
    expect(await t.act.row(bot)).toMatchObject({ activity_mode: 'IDLE', last_mode: 'SINGLE_PLAYER', last_end_reason: 'daily_limit' });
    // Sesi baru di hari yang sama: runner langsung melepas tanpa bermain.
    await t.manager.startSinglePlayer((await t.act.state(bot))!, t.clock.now, t.clock.now + 60 * MIN, 'tes');
    await r.runner.sync();
    for (let i = 0; i < 5; i++, t.clock.now += MIN) await r.runner.tick();
    expect(r.days('sp_aaaaaaaaaaaa')).toBe(3);
    expect((await t.act.row(bot))!.activity_mode).toBe('IDLE');
    // Dan scheduler sendiri tahu batas harian tercapai (tidak memilih SP lagi hari ini).
    const { ctx } = await t.manager.context((await t.act.state(bot))!, t.clock.now);
    expect(ctx.spDailyLimit).toBe(true);

    // Rencana akhir: sesi 10 menit dilepas dengan alasan "planned".
    const t2 = setup();
    const bot2 = await addSp(t2, 'sp_bbbbbbbbbbbb', 'budi_77');
    const r2 = runnerFor(t2, 'vps-1');
    await t2.manager.startSinglePlayer((await t2.act.state(bot2))!, t2.clock.now, t2.clock.now + 10 * MIN, 'tes');
    await r2.runner.sync();
    for (let i = 0; i < 20; i++, t2.clock.now += MIN) await r2.runner.tick();
    expect(await t2.act.row(bot2)).toMatchObject({ activity_mode: 'IDLE', last_end_reason: 'planned' });
    const playedDays = r2.days('sp_bbbbbbbbbbbb');
    expect(playedDays).toBeGreaterThan(0);
    expect(playedDays).toBeLessThanOrEqual(3);
  }, 60_000);

  it('D: SP → MP — scheduler meminta berhenti, runner melepas setelah hari berjalan, rencana MP dipakai', async () => {
    const t = setup();
    const bot = await addSp(t, 'sp_aaaaaaaaaaaa', 'sari_jkt');
    const r = runnerFor(t, 'vps-1');
    await t.manager.startSinglePlayer((await t.act.state(bot))!, t.clock.now, t.clock.now + 60 * MIN, 'tes');
    await r.runner.sync();
    await r.runner.tick();
    const before = r.days('sp_aaaaaaaaaaaa');
    // Scheduler (keputusan END lalu MP) tidak memutus runner: hanya meminta berhenti.
    const s = (await t.act.state(bot))!;
    expect(await t.manager.endCurrent(s, t.clock.now, 'switch', { mode: 'MULTIPLAYER', roomId: 'roomaaaaaa' }, t.clock.now)).toEqual({ ok: true, detail: 'end_requested' });
    expect((await t.act.row(bot))!.activity_mode).toBe('SINGLE_PLAYER');
    // Runner tahu dari perpanjangan/start berikutnya; paling lambat setelah lease diperpanjang.
    for (let i = 0; i < 12; i++, t.clock.now += MIN) {
      if (i % 3 === 0) await r.runner.sync();
      await r.runner.tick();
    }
    const after = (await t.act.state(bot))!;
    expect(after).toMatchObject({ activity_mode: 'IDLE', last_mode: 'SINGLE_PLAYER', last_end_reason: 'switch' });
    expect(JSON.parse(after.next_plan_json!)).toMatchObject({ mode: 'MULTIPLAYER', roomId: 'roomaaaaaa' });
    // Tidak ada hari yang dimainkan setelah runner tahu diminta berhenti (paling banyak satu hari berjalan).
    expect(r.days('sp_aaaaaaaaaaaa') - before).toBeLessThanOrEqual(3);
    const playedNow = r.days('sp_aaaaaaaaaaaa');
    for (let i = 0; i < 10; i++, t.clock.now += MIN) await r.runner.tick();
    expect(r.days('sp_aaaaaaaaaaaa')).toBe(playedNow);
  }, 60_000);

  it('F (runner): restart dengan id sama melanjutkan sesi; runner mati → lease habis → dibersihkan; hari tidak dimainkan dua kali', async () => {
    const t = setup({ spLeaseMs: 5 * MIN });
    const bot = await addSp(t, 'sp_aaaaaaaaaaaa', 'sari_jkt');
    const f = diskFakes();
    let r = runnerFor(t, 'vps-1', f);
    await t.manager.startSinglePlayer((await t.act.state(bot))!, t.clock.now, t.clock.now + 120 * MIN, 'tes');
    await r.runner.sync();
    await r.runner.tick();
    expect(r.days('sp_aaaaaaaaaaaa')).toBe(1);

    // --- crash tepat setelah playDay (sebelum memori akhir ditulis): disk menolak tulisan berikutnya.
    const realWrite = f.disk.writeMemory;
    let marked = false;
    f.disk.writeMemory = (id, m) => {
      // Penanda `playing` ditulis sebelum playDay; tulisan sesudahnya "tidak sempat" terjadi (proses mati).
      if (marked) throw new Error('crash');
      if (m.playing) marked = true;
      realWrite(id, m);
    };
    // Runner berputar tiap menit sampai hari berikutnya dimainkan; putaran itu "mati" (tidak selesai).
    for (let i = 0; i < 10 && !marked; i++) {
      t.clock.now += MIN;
      await r.runner.tick().catch(() => undefined);
    }
    f.disk.writeMemory = realWrite;
    expect(marked).toBe(true);
    const mem = f.memories.get('sp_aaaaaaaaaaaa')!;
    expect(mem.playing).toBeDefined();
    expect(mem.daysToday).toBe(1);

    // --- restart: proses baru, id runner sama, disk sama. Sesi lama dilanjutkan (bukan diklaim ulang).
    r = runnerFor(t, 'vps-1', f);
    await r.runner.sync();
    await r.runner.tick();
    // Hari yang sudah tersimpan dihitung, tidak dimainkan ulang pada putaran yang sama.
    expect(f.memories.get('sp_aaaaaaaaaaaa')!.playing).toBeUndefined();
    expect(r.days('sp_aaaaaaaaaaaa')).toBe(2);
    expect(r.runner.leaseOf('sp_aaaaaaaaaaaa')).not.toBeNull();
    expect((await t.act.row(bot))!.owner).toBe('sp:vps-1');

    // --- runner mati total: lease (5 menit) habis → scheduler membersihkan; runner lain tidak bisa ikut bermain.
    const other = runnerFor(t, 'vps-2');
    await other.runner.sync();
    t.clock.now += 3 * MIN;
    await other.runner.tick();
    expect(other.days('sp_aaaaaaaaaaaa')).toBe(0);
    t.clock.now += 5 * MIN;
    expect(await t.manager.expireStale(t.clock.now)).toBe(1);
    expect(await t.act.row(bot)).toMatchObject({ activity_mode: 'IDLE', last_end_reason: 'expired' });
    // Runner lama hidup lagi dengan lease di memorinya: server menolak perpanjangan, runner berhenti bermain.
    const daysBefore = r.days('sp_aaaaaaaaaaaa');
    for (let i = 0; i < 5; i++, t.clock.now += MIN) await r.runner.tick();
    expect(r.days('sp_aaaaaaaaaaaa')).toBe(daysBefore);
    expect(r.runner.leaseOf('sp_aaaaaaaaaaaa')).toBeNull();
    assertRegistryShape(t);
  }, 60_000);

  it('runner lama (tanpa dukungan lease) di server GBAM melihat semua bot dijeda dan tidak bermain', async () => {
    const t = setup();
    const bot = await addSp(t, 'sp_aaaaaaaaaaaa', 'sari_jkt');
    await t.manager.startSinglePlayer((await t.act.state(bot))!, t.clock.now, t.clock.now + 60 * MIN, 'tes');
    const f = diskFakes();
    const legacy = new SpBotRunner({
      // Runner versi lama: tidak mengirim X-SP-Runner-Gbam dan tidak punya activity().
      control: { bots: async () => (await t.call('GET', '/api/sp-runner/bots', undefined, false)).bots.map(({ activity: _a, ...b }: any) => b), report: async () => undefined },
      leaderboard: f.leaderboard,
      disk: f.disk,
      now: () => t.clock.now,
    });
    await legacy.sync();
    for (let i = 0; i < 20; i++, t.clock.now += MIN) await legacy.tick();
    expect(f.memories.get('sp_aaaaaaaaaaaa')?.daysToday ?? 0).toBe(0);
  });

  it('server lama tanpa GBAM (bot tanpa `activity`): runner memakai jadwal sendiri seperti sebelumnya', async () => {
    const f = diskFakes();
    let now = T0;
    const persona = spPersona(11);
    const runner = new SpBotRunner({
      control: { bots: async () => [{ id: 'sp_aaaaaaaaaaaa', firebaseUid: 'U'.repeat(28), username: 'sari_jkt', status: 'active', persona }], report: async () => undefined },
      leaderboard: f.leaderboard,
      disk: f.disk,
      now: () => now,
    });
    await runner.sync();
    expect(runner.managed).toBe(false);
    let inSession = 0;
    for (let i = 0; i < 240; i++, now += MIN) {
      if (spSessionAt(persona, now)) inSession++;
      await runner.tick();
    }
    // Jadwal sendiri seperti sebelum GBAM: bermain bila (dan hanya bila) sesi jadwalnya sendiri sedang aktif.
    const days = f.memories.get('sp_aaaaaaaaaaaa')!.daysToday;
    if (inSession > 10) expect(days).toBeGreaterThan(0);
    else expect(days).toBe(0);
  }, 60_000);
});

// ================================================================================================ banyak bot (SP + MP tiruan)

describe('H: banyak bot — scheduler pusat selama 24 jam simulasi', () => {
  it('tidak pernah ada aktivitas ganda, bot beristirahat, beban per putaran wajar', async () => {
    const t = setup();
    const N = 120;
    // Room di lobby (scheduler membaca daftar room dari sini).
    await t.store.upsertProfile('u_owner', 'pemilik', T0);
    const roomIds: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = await t.store.createRoom({ ownerUid: 'u_owner', name: `Kampung ${i}`, passwordHash: i === 3 ? 'x' : null, capacity: 20, timeScale: 96, now: T0, maxActiveRooms: 10, bypassLimits: true });
      if (!r.ok) throw new Error('room');
      roomIds.push(r.id);
    }
    const bots: { botId: string; mp: string | null; sp: string | null }[] = [];
    for (let i = 0; i < N; i++) {
      const kind = i % 3; // 0 = SP saja, 1 = MP saja, 2 = keduanya
      const sp = kind !== 1 ? `sp_${String(i).padStart(12, '0')}` : null;
      const mp = kind !== 0 ? `bot_${String(i).padStart(16, '0')}` : null;
      if (sp) await t.store.insertSpBot({ id: sp, firebaseUid: `F${i}`.padEnd(28, 'x'), username: `pemain${i}`, personaJson: JSON.stringify(spPersona(i)) }, T0);
      if (mp) {
        await t.store.createBotProfile(mp, `warga${i}`, T0);
        await t.store.saveLibraryBot({ uid: mp, username: `warga${i}`, personaJson: JSON.stringify({ seed: i + 1 }), startingCapital: null }, T0);
      }
      await t.act.syncIdentities(T0);
      const id = sp ? (await t.act.identityBySp(sp))!.bot_id : (await t.act.identityByMp(mp!))!.bot_id;
      if (sp && mp) await t.act.link(sp, mp, T0);
      bots.push({ botId: sp && mp ? (await t.act.identityByMp(mp))!.bot_id : id, mp, sp });
    }
    expect((t.d1.raw.prepare('SELECT COUNT(*) AS n FROM bot_identities').get() as { n: number }).n).toBe(N);
    // Room tiruan: bot hanya bisa masuk room tempat ia anggota (join() menambah slot lobby).
    t.rooms.join = async (roomId, uid) => (await t.store.assignBot(roomId, uid, t.clock.now)) !== 'full';
    t.rooms.botInfo = async (roomId, uid) => ((await t.store.isMember(roomId, uid)) ? { persona: { seed: 1 } as never, paused: false } : null);

    // Runner SP tiruan yang patuh lease (mengambil sesi pending, melepas di rencana akhir / bila diminta).
    const spPlaying = new Set<string>();
    const runnerStep = async (now: number) => {
      for (const s of await t.act.all()) {
        if (s.activity_mode !== 'SINGLE_PLAYER' || !s.session_id) continue;
        if (s.activity_status === 'pending') {
          if (await t.act.start(s.session_id, 'sp:sim', now, t.manager.cfg.spLeaseMs)) spPlaying.add(s.bot_id);
        } else if (s.end_requested_at || (s.planned_end ?? 0) <= now) {
          spPlaying.delete(s.bot_id);
          await t.act.release(s.session_id, now, s.end_requested_at ? (s.next_plan_json ? 'switch' : 'requested') : 'planned', now, { owner: 'sp:sim' });
        } else if ((s.session_expires_at ?? 0) - now < 5 * MIN) await t.act.renew(s.session_id, 'sp:sim', now, t.manager.cfg.spLeaseMs);
      }
    };

    const idleMinutes = new Map<string, number>();
    const sessions = new Map<string, number>();
    let maxDecisions = 0;
    let totalDecisions = 0;
    let ticks = 0;
    const started = Date.now();
    for (t.clock.now = T0; t.clock.now < T0 + 24 * 60 * MIN; t.clock.now += MIN) {
      const res = await t.manager.tick(t.clock.now);
      await runnerStep(t.clock.now);
      maxDecisions = Math.max(maxDecisions, res.decided);
      totalDecisions += res.decided;
      ticks++;
      // Invarian setiap menit: registry ↔ room ↔ runner.
      const states = await t.act.all();
      for (const s of states) {
        const online = s.mp_uid ? t.rooms.online.get(s.mp_uid) : undefined;
        if (online) {
          expect(s.activity_mode, `${s.bot_id} online di room tanpa sesi MP`).toBe('MULTIPLAYER');
          expect(online.roomId).toBe(s.active_room_id);
          expect(online.sessionId).toBe(s.session_id);
        }
        if (spPlaying.has(s.bot_id)) expect(s.activity_mode).toBe('SINGLE_PLAYER');
        if (s.activity_mode === 'IDLE') idleMinutes.set(s.bot_id, (idleMinutes.get(s.bot_id) ?? 0) + 1);
        if (s.session_started_at === t.clock.now) sessions.set(s.bot_id, (sessions.get(s.bot_id) ?? 0) + 1);
      }
      if (ticks % 60 === 0) assertRegistryShape(t);
    }
    const elapsed = Date.now() - started;
    // Semua bot sempat istirahat/tidur; sebagian besar bot bermain setidaknya sekali.
    for (const b of bots) expect(idleMinutes.get(b.botId) ?? 0, b.botId).toBeGreaterThan(6 * 60);
    expect(sessions.size).toBeGreaterThan(N * 0.6);
    // Beban: keputusan hanya untuk bot yang jatuh tempo (bukan semua bot tiap menit).
    expect(totalDecisions / ticks).toBeLessThan(N / 4);
    expect(maxDecisions).toBeLessThanOrEqual(t.manager.cfg.batch);
    const c = await t.act.counters();
    expect(c.sp_sessions).toBeGreaterThan(0);
    expect(c.mp_sessions).toBeGreaterThan(0);
    // Room berpassword yang bukan keanggotaan tidak pernah dimasuki.
    expect([...t.rooms.calls].filter((x) => x.startsWith(`start ${roomIds[3]}`))).toHaveLength(0);
    // Log tidak membengkak: tidak ada catatan untuk keputusan "menunggu".
    const logRows = (t.d1.raw.prepare('SELECT COUNT(*) AS n FROM bot_activity_log').get() as { n: number }).n;
    expect(logRows).toBeLessThan(totalDecisions * 4 + 100);
    console.log(`[H] ${N} bot, ${ticks} putaran: ${totalDecisions} keputusan (maks ${maxDecisions}/putaran), ${logRows} baris log, ${elapsed} ms`);
  }, 300_000);
});
