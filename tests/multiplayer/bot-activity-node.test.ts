/**
 * Global Bot Activity Manager di server VPS asli: lobby.sqlite + file room (better-sqlite3), RoomManager dengan room
 * terkelola, dan balapan antar-PROSES pada database yang sama.
 * Butuh paket server (`npm --prefix server/multiplayer install`); dilewati bila tidak ada (lihat vitest.config.ts).
 */
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { BotActivityManager, type RoomDirectory } from '../../server/multiplayer/src/bot/activity/manager';
import { BotActivityStore, type ActivityEvent } from '../../server/multiplayer/src/bot/activity/registry';
import { RoomManager } from '../../server/multiplayer/src/node/rooms';
import { LobbyDb, openDb } from '../../server/multiplayer/src/node/sqlite';

const MIN = 60_000;
const ROOT = resolve(__dirname, '../..');
const MIGRATIONS = join(ROOT, 'server/multiplayer/migrations');
const SERVER_MODULES = join(ROOT, 'server/multiplayer/node_modules');
const dirs: string[] = [];
const cleanup: (() => Promise<unknown> | unknown)[] = [];

function tempDir(): string {
  const d = mkdtempSync(join(tmpdir(), 'juragan-gbam-'));
  dirs.push(d);
  return d;
}

afterEach(async () => {
  for (const f of cleanup.splice(0).reverse()) await f();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

/** Satu "proses server": lobby + room terkelola + scheduler pusat, di atas folder data `dir`. */
function server(dir: string) {
  const lobby = new LobbyDb(openDb(join(dir, 'lobby.sqlite'), { foreignKeys: true }));
  lobby.migrate(MIGRATIONS);
  const events: ActivityEvent[] = [];
  const act = new BotActivityStore(lobby, (e) => events.push(e));
  const rooms = new RoomManager({ dataDir: dir, lobby, env: {}, activity: { store: act, leaseMs: 15 * MIN } });
  const dir_ = rooms.directory();
  const manager = new BotActivityManager(act, dir_, {});
  let stopped = false;
  const stop = async () => {
    if (stopped) return;
    stopped = true;
    await rooms.stop();
    lobby.db.close();
  };
  cleanup.push(stop);
  return { lobby, act, rooms, directory: dir_, manager, events, stop, store: rooms.lobbyStore };
}
type Server = ReturnType<typeof server>;

const info = (id: string, name: string) => ({ id, name, capacity: 10, ownerUid: 'u_owner', ownerName: 'pemilik', timeScale: 96 });

async function makeRoom(s: Server, name: string): Promise<string> {
  await s.store.upsertProfile('u_owner', 'pemilik', Date.now());
  const r = await s.store.createRoom({ ownerUid: 'u_owner', name, passwordHash: null, capacity: 10, timeScale: 96, now: Date.now(), maxActiveRooms: 50, bypassLimits: true });
  if (!r.ok) throw new Error('room');
  await s.rooms.gateway().init(r.id, info(r.id, name));
  return r.id;
}

/** Bot multiplayer di storage bot, sudah punya slot & baris bot di room-room `roomIds`. */
async function makeBot(s: Server, uid: string, username: string, roomIds: string[]): Promise<string> {
  const now = Date.now();
  await s.store.createBotProfile(uid, username, now);
  await s.store.saveLibraryBot({ uid, username, personaJson: JSON.stringify({ seed: 11 }), startingCapital: null }, now);
  for (const id of roomIds) {
    expect(await s.store.assignBot(id, uid, now)).toBe('joined');
    const res = await s.rooms.gateway().admin(id, 'POST', 'bot/add', 'u_admin', { uid, username, seed: 11 });
    expect(res.status).toBe(200);
  }
  await s.act.syncIdentities(now);
  return (await s.act.identityByMp(uid))!.bot_id;
}

/** Di room mana saja bot benar-benar online (dibaca langsung dari database room). */
async function onlineRooms(s: Server, uid: string, roomIds: string[]): Promise<string[]> {
  const list = await s.directory.managedSessions(roomIds);
  return list.filter((x) => x.uid === uid && x.online).map((x) => x.roomId);
}

describe('GBAM × room multiplayer asli', () => {
  it('room terkelola tidak memulai sesi bot sendiri (satu scheduler saja)', async () => {
    const s = server(tempDir());
    const A = await makeRoom(s, 'Kampung A');
    await makeBot(s, 'bot_aaaaaaaaaaaaaaaa', 'nadia_jaya', [A]);
    // Alarm room berjalan (bot/add menjadwalkan alarm 1 detik); paksa beberapa kali.
    for (let i = 0; i < 3; i++) await s.rooms.room(A).host.alarm();
    expect(await onlineRooms(s, 'bot_aaaaaaaaaaaaaaaa', [A])).toEqual([]);
  });

  it('B: bot multiplayer hanya aktif di satu room; klaim room lain & single player ditolak', async () => {
    const s = server(tempDir());
    const A = await makeRoom(s, 'Kampung A');
    const B = await makeRoom(s, 'Kampung B');
    const uid = 'bot_aaaaaaaaaaaaaaaa';
    const bot = await makeBot(s, uid, 'nadia_jaya', [A, B]);
    const now = Date.now();
    expect(await s.manager.startMultiplayer((await s.act.state(bot))!, A, now, now + 30 * MIN, 'tes')).toEqual({ ok: true });
    expect(await onlineRooms(s, uid, [A, B])).toEqual([A]);
    expect(await s.act.row(bot)).toMatchObject({ activity_mode: 'MULTIPLAYER', activity_status: 'active', active_room_id: A, owner: `room:${A}` });
    // Room B: klaim ditolak SEBELUM room disentuh.
    expect(await s.manager.startMultiplayer((await s.act.state(bot))!, B, now, now + 30 * MIN, 'tes')).toEqual({ ok: false, code: 'busy' });
    expect(await onlineRooms(s, uid, [A, B])).toEqual([A]);
    // Walau room B dipaksa langsung (tanpa registry), alarm room B membuatnya offline lagi karena tidak ada lease sah.
    await s.directory.startSession(B, uid, 's_palsu', now + 30 * MIN);
    await s.rooms.room(B).host.alarm();
    expect(await onlineRooms(s, uid, [A, B])).toEqual([A]);
    // Single player ditolak.
    expect((await s.manager.startSinglePlayer({ ...(await s.act.state(bot))!, sp_id: 'sp_x' }, now, now + MIN, 'tes')).ok).toBe(false);
    expect(s.events.filter((e) => e.event === 'BOT_ACTIVITY_REJECTED').length).toBeGreaterThanOrEqual(2);
    // Alarm room A memperpanjang lease, bot tetap online.
    await s.rooms.room(A).host.alarm();
    expect(await onlineRooms(s, uid, [A, B])).toEqual([A]);
  });

  it('C: pindah room — keluar dari room lama dulu, tidak pernah online di dua room', async () => {
    const s = server(tempDir());
    const A = await makeRoom(s, 'Kampung A');
    const B = await makeRoom(s, 'Kampung B');
    const uid = 'bot_aaaaaaaaaaaaaaaa';
    const bot = await makeBot(s, uid, 'nadia_jaya', [A, B]);
    const now = Date.now();
    await s.manager.startMultiplayer((await s.act.state(bot))!, A, now, now + 30 * MIN, 'tes');
    const oldSid = (await s.act.row(bot))!.session_id!;
    // Bungkus direktori: di setiap langkah, bot paling banyak online di satu room.
    const seen: string[] = [];
    const real = s.directory;
    const checked: RoomDirectory = {
      ...real,
      startSession: async (...a) => {
        expect(await onlineRooms(s, uid, [A, B])).toEqual([]);
        seen.push(`start ${a[0] === A ? 'A' : 'B'}`);
        const r = await real.startSession(...a);
        expect((await onlineRooms(s, uid, [A, B])).length).toBeLessThanOrEqual(1);
        return r;
      },
      endSession: async (...a) => {
        seen.push(`end ${a[0] === A ? 'A' : 'B'}`);
        return real.endSession(...a);
      },
    };
    const m2 = new BotActivityManager(s.act, checked, {});
    expect(await m2.switchRoom((await s.act.state(bot))!, B, now + MIN, now + 40 * MIN, 'tes')).toEqual({ ok: true });
    expect(seen).toEqual(['end A', 'start B']);
    expect(await onlineRooms(s, uid, [A, B])).toEqual([B]);
    expect(await s.act.row(bot)).toMatchObject({ activity_mode: 'MULTIPLAYER', activity_status: 'active', active_room_id: B, last_room_id: A });
    // Sesi lama tidak bisa dipakai room A untuk menghidupkan bot lagi.
    expect(await s.act.renew(oldSid, `room:${A}`, now + MIN, 15 * MIN)).toBeNull();
    await s.rooms.room(A).host.alarm();
    await s.rooms.room(B).host.alarm();
    expect(await onlineRooms(s, uid, [A, B])).toEqual([B]);
    expect(s.events.map((e) => e.event)).toEqual(expect.arrayContaining(['BOT_MP_LEFT', 'BOT_ROOM_SWITCH', 'BOT_MP_JOINED']));
    expect((await s.act.counters()).room_switches).toBe(1);
  });

  it('C: pindah ke room yang gagal (diarsipkan) — bot keluar dari room lama dan kunci dilepas, bukan dua sesi', async () => {
    const s = server(tempDir());
    const A = await makeRoom(s, 'Kampung A');
    const B = await makeRoom(s, 'Kampung B');
    const uid = 'bot_aaaaaaaaaaaaaaaa';
    const bot = await makeBot(s, uid, 'nadia_jaya', [A, B]);
    const now = Date.now();
    await s.manager.startMultiplayer((await s.act.state(bot))!, A, now, now + 30 * MIN, 'tes');
    await s.rooms.gateway().admin(B, 'POST', 'archive', 'u_admin', {});
    const res = await s.manager.switchRoom((await s.act.state(bot))!, B, now + MIN, now + 40 * MIN, 'tes');
    expect(res.ok).toBe(false);
    expect(await onlineRooms(s, uid, [A, B])).toEqual([]);
    expect(await s.act.row(bot)).toMatchObject({ activity_mode: 'IDLE' });
  });

  it('D: MP → SP dan SP (belum diambil runner) → MP, tanpa pernah dua aktivitas', async () => {
    const s = server(tempDir());
    const A = await makeRoom(s, 'Kampung A');
    const uid = 'bot_aaaaaaaaaaaaaaaa';
    const bot = await makeBot(s, uid, 'nadia_jaya', [A]);
    // Bot ini juga bisa single player.
    const now = Date.now();
    await s.store.insertSpBot({ id: 'sp_aaaaaaaaaaaa', firebaseUid: 'F'.repeat(28), username: 'nadia_jaya', personaJson: '{"seed":3}' }, now);
    await s.act.syncIdentities(now);
    expect(await s.act.link('sp_aaaaaaaaaaaa', uid, now)).toEqual({ ok: true, botId: bot });

    await s.manager.startMultiplayer((await s.act.state(bot))!, A, now, now + 30 * MIN, 'tes');
    // SP selagi MP: ditolak.
    expect((await s.manager.startSinglePlayer((await s.act.state(bot))!, now, now + 30 * MIN, 'tes')).ok).toBe(false);
    // Akhiri MP dengan rencana SP: offline di room dulu, kunci dilepas, rencana tersimpan.
    expect(await s.manager.endCurrent((await s.act.state(bot))!, now + MIN, 'switch', { mode: 'SINGLE_PLAYER' }, now + MIN)).toEqual({ ok: true });
    expect(await onlineRooms(s, uid, [A])).toEqual([]);
    const idle = (await s.act.state(bot))!;
    expect(idle).toMatchObject({ activity_mode: 'IDLE', last_mode: 'MULTIPLAYER', last_end_reason: 'switch' });
    expect(JSON.parse(idle.next_plan_json!)).toEqual({ mode: 'SINGLE_PLAYER' });
    expect(await s.manager.startSinglePlayer(idle, now + MIN, now + 30 * MIN, 'tes', 'mode')).toEqual({ ok: true });
    expect(await s.act.row(bot)).toMatchObject({ activity_mode: 'SINGLE_PLAYER', activity_status: 'pending', owner: 'sp:*' });
    expect((await s.act.counters()).mode_switches).toBe(1);
    // SP pending (runner belum mengambil) → langsung dilepas → MP.
    expect(await s.manager.endCurrent((await s.act.state(bot))!, now + 2 * MIN, 'switch', { mode: 'MULTIPLAYER', roomId: A }, now + 2 * MIN)).toEqual({ ok: true });
    expect(await s.manager.startMultiplayer((await s.act.state(bot))!, A, now + 2 * MIN, now + 30 * MIN, 'tes', { switched: 'mode' })).toEqual({ ok: true });
    expect(await onlineRooms(s, uid, [A])).toEqual([A]);
  });

  it('kick / larangan / jeda di room → bot offline dan kunci global dilepas oleh room', async () => {
    const s = server(tempDir());
    const A = await makeRoom(s, 'Kampung A');
    const uid = 'bot_aaaaaaaaaaaaaaaa';
    const bot = await makeBot(s, uid, 'nadia_jaya', [A]);
    const now = Date.now();
    await s.manager.startMultiplayer((await s.act.state(bot))!, A, now, now + 30 * MIN, 'tes');
    expect((await s.rooms.gateway().admin(A, 'POST', 'bot/pause', 'u_admin', { uid, paused: true })).status).toBe(200);
    expect(await onlineRooms(s, uid, [A])).toEqual([]);
    expect(await s.act.row(bot)).toMatchObject({ activity_mode: 'IDLE', last_end_reason: 'room_ended' });
    // Bot dijeda di room itu: room tidak dipilih & sesi baru ditolak room.
    const res = await s.manager.startMultiplayer((await s.act.state(bot))!, A, now, now + 30 * MIN, 'tes');
    expect(res).toEqual({ ok: false, code: 'paused' });
    expect(await s.act.row(bot)).toMatchObject({ activity_mode: 'IDLE' });
  });
});

describe('F: pemulihan crash server multiplayer', () => {
  it('restart dalam masa lease: sesi tetap; lease habis: room & registry dibersihkan; sisa sesi yatim dimatikan', async () => {
    const dir = tempDir();
    let s = server(dir);
    const A = await makeRoom(s, 'Kampung A');
    const B = await makeRoom(s, 'Kampung B');
    const u1 = 'bot_aaaaaaaaaaaaaaaa';
    const u2 = 'bot_bbbbbbbbbbbbbbbb';
    const u3 = 'bot_cccccccccccccccc';
    const b1 = await makeBot(s, u1, 'nadia_jaya', [A]);
    const b2 = await makeBot(s, u2, 'rudi_77', [B]);
    const b3 = await makeBot(s, u3, 'sinta_x', [A]);
    const now = Date.now();
    for (const [b, r] of [[b1, A], [b2, B], [b3, A]] as const) expect((await s.manager.startMultiplayer((await s.act.state(b))!, r, now, now + 60 * MIN, 'tes')).ok).toBe(true);

    // "Crash": proses berhenti tanpa mengakhiri sesi bot (rooms.stop menutup database saja).
    await s.stop();
    s = server(dir);
    s.rooms.start();
    // Selama crash, registry u3 dibersihkan pihak lain (mis. admin) tetapi room A belum sempat membuatnya offline.
    await s.act.release((await s.act.row(b3))!.session_id!, now + MIN, 'admin_stop', now);
    const r1 = await s.manager.reconcile(now + 2 * MIN);
    // u1 & u2: lease masih berlaku → tetap online. u3: online tanpa lease sah → dibuat offline.
    expect(await onlineRooms(s, u1, [A, B])).toEqual([A]);
    expect(await onlineRooms(s, u2, [A, B])).toEqual([B]);
    expect(await onlineRooms(s, u3, [A, B])).toEqual([]);
    expect(r1.roomEnded).toBe(1);
    expect(s.events.some((e) => e.event === 'BOT_SESSION_RECOVERED' && e.reason === 'room_without_valid_lease')).toBe(true);

    // Room B kehilangan data sesi (mis. file dipulihkan dari cadangan): bot offline di room tetapi registry masih MP.
    await s.rooms.room(B).host.endBotSession(u2, '*');
    const r2 = await s.manager.reconcile(now + 5 * MIN);
    expect(r2.released).toBe(1);
    expect(await s.act.row(b2)).toMatchObject({ activity_mode: 'IDLE', last_end_reason: 'reconcile_not_online' });

    // Proses mati lama (tidak ada yang memperpanjang lease u1): setelah lease habis, room & registry dibersihkan.
    await s.stop();
    s = server(dir);
    s.rooms.start();
    const late = now + 20 * MIN;
    await s.manager.reconcile(late);
    expect(await s.act.row(b1)).toMatchObject({ activity_mode: 'IDLE' });
    expect(await onlineRooms(s, u1, [A, B])).toEqual([]);
    expect(s.events.map((e) => e.event)).toContain('BOT_SESSION_EXPIRED');
    // Setelah dibersihkan, bot bisa diklaim lagi secara normal.
    const again = Date.now();
    expect((await s.manager.startMultiplayer((await s.act.state(b1))!, A, again, again + 30 * MIN, 'tes')).ok).toBe(true);
    expect(await onlineRooms(s, u1, [A, B])).toEqual([A]);
  });
});

// ================================================================================================ antarproses

const nodeRequire = createRequire(join(SERVER_MODULES, 'x.js'));

/** Bundel pekerja balapan (TypeScript → satu file CJS; better-sqlite3 dimuat dari node_modules server). */
function bundleWorker(dir: string): string {
  const esbuild = nodeRequire('esbuild') as { buildSync(o: Record<string, unknown>): unknown };
  const out = join(dir, 'worker.cjs');
  esbuild.buildSync({ entryPoints: [join(__dirname, 'helpers/gbam-race-worker.ts')], bundle: true, platform: 'node', format: 'cjs', target: 'node20', outfile: out, external: ['better-sqlite3'], logLevel: 'silent' });
  return out;
}

function runWorkers(worker: string, db: string, jobs: { name: string; action: string; arg: string }[], bots: string[]): Promise<{ name: string; won: string[] }[]> {
  // Waktu mulai baru dibagikan setelah SEMUA proses siap, jadi proses yang lambat dinyalakan tidak ketinggalan.
  const procs: ChildProcessWithoutNullStreams[] = [];
  let ready = 0;
  const onReady = (): void => {
    if (++ready < jobs.length) return;
    const startAt = Date.now() + 100;
    for (const p of procs) p.stdin.end(String(startAt));
  };
  return Promise.all(
    jobs.map(
      (j) =>
        new Promise<{ name: string; won: string[] }>((resolveJob, reject) => {
          const p = spawn(process.execPath, [worker, db, j.name, j.action, j.arg, bots.join(',')], { env: { ...process.env, NODE_PATH: SERVER_MODULES } });
          procs.push(p);
          let out = '';
          let isReady = false;
          let err = '';
          p.stdout.on('data', (d) => {
            out += d;
            if (!isReady && out.startsWith('siap\n')) {
              isReady = true;
              onReady();
            }
          });
          p.stderr.on('data', (d) => (err += d));
          p.on('close', (code) => {
            if (code === 0) return resolveJob(JSON.parse(out.slice('siap\n'.length)));
            // Satu proses gagal: hentikan yang lain, supaya tidak menunggu aba-aba selamanya.
            for (const other of procs) other.kill();
            reject(new Error(`${j.name} keluar ${code}: ${err}`));
          });
        }),
    ),
  );
}

describe('E: balapan antarproses pada lobby.sqlite yang sama', () => {
  it('SP vs SP vs room A vs room B: setiap bot dimenangkan tepat satu proses; dua runner tidak mengambil sesi yang sama', async () => {
    const dir = tempDir();
    const worker = bundleWorker(dir);
    const file = join(dir, 'lobby.sqlite');
    const lobby = new LobbyDb(openDb(file, { foreignKeys: true }));
    cleanup.push(() => lobby.db.close());
    lobby.migrate(MIGRATIONS);
    const act = new BotActivityStore(lobby, () => undefined);
    const now = Date.now();
    const bots: string[] = [];
    for (let i = 0; i < 80; i++) {
      const uid = `bot_${String(i).padStart(16, '0')}`;
      lobby.db.prepare('INSERT INTO mp_profiles (uid, username, username_checked_at, last_room_id, created_at, updated_at) VALUES (?, ?, ?, NULL, ?, ?)').run(uid, `warga${i}`, now, now, now);
      lobby.db.prepare('INSERT INTO bot_library (uid, username, persona_json, starting_capital, created_at, updated_at) VALUES (?, ?, ?, NULL, ?, ?)').run(uid, `warga${i}`, '{"seed":1}', now, now);
    }
    await act.syncIdentities(now);
    for (const s of await act.all()) bots.push(s.bot_id);
    expect(bots).toHaveLength(80);

    // --- Putaran 1: empat proses berebut 80 bot.
    const results = await runWorkers(
      worker,
      file,
      [
        { name: 'sp-1', action: 'claim-sp', arg: '-' },
        { name: 'sp-2', action: 'claim-sp', arg: '-' },
        { name: 'room-a', action: 'claim-mp', arg: 'roomaaaaaa' },
        { name: 'room-b', action: 'claim-mp', arg: 'roombbbbbb' },
      ],
      bots,
    );
    const owners = new Map<string, string[]>();
    for (const r of results) for (const b of r.won) owners.set(b, [...(owners.get(b) ?? []), r.name]);
    for (const b of bots) expect(owners.get(b), b).toHaveLength(1);
    // Registry cocok dengan pemenang; tidak ada bot dengan dua aktivitas.
    for (const s of await act.all()) {
      const w = owners.get(s.bot_id)![0]!;
      if (w.startsWith('sp')) expect(s).toMatchObject({ activity_mode: 'SINGLE_PLAYER', owner: `sp:${w}`, active_room_id: null });
      else expect(s).toMatchObject({ activity_mode: 'MULTIPLAYER', active_room_id: w === 'room-a' ? 'roomaaaaaa' : 'roombbbbbb' });
    }
    // Tabrakan benar-benar terjadi (setiap proses memenangkan sebagian, bukan satu proses semuanya).
    expect(results.filter((r) => r.won.length > 0).length).toBeGreaterThanOrEqual(2);

    // --- Putaran 2: semua bot diberi sesi SP pending; dua runner berebut mengambilnya.
    for (const s of await act.all()) await act.release(s.session_id!, now, 'tes', now);
    for (const b of bots) await act.claim({ botId: b, mode: 'SINGLE_PLAYER', owner: 'sp:*', status: 'pending', now: Date.now(), leaseMs: 10 * MIN, plannedEnd: Date.now() + 60 * MIN, reason: 'tes' });
    const starts = await runWorkers(
      worker,
      file,
      [
        { name: 'runner-1', action: 'start-sp', arg: 'sp:runner-1' },
        { name: 'runner-2', action: 'start-sp', arg: 'sp:runner-2' },
      ],
      bots,
    );
    const starters = new Map<string, number>();
    for (const r of starts) for (const b of r.won) starters.set(b, (starters.get(b) ?? 0) + 1);
    for (const b of bots) expect(starters.get(b), b).toBe(1);
    for (const s of await act.all()) expect(s.activity_status).toBe('active');
  }, 60_000);

});
