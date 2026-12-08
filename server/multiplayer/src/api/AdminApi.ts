/**
 * Endpoint admin Multiplayer: /api/admin/* (docs/multiplayer/ADMIN.md, daftar lengkap di docs/multiplayer/API.md).
 *
 * Otorisasi: token login (Firebase / dev) diverifikasi LobbyApi lebih dulu, lalu uid harus ada di secret
 * ADMIN_UIDS. Selain admin mendapat 404 (alamat admin tidak terlihat ada). Setiap perubahan dicatat di D1 admin_log.
 */
import { ADMIN_MAX_STARTING_CAPITAL, ADMIN_UID_RE, adminNote, type AdminActionResult, type AdminBotBudget, type AdminBotPersona, AdminBotSummary, type AdminLibraryBot, type AdminCreateRoomRequest, type AdminPlayerAction, type AdminServerInfo } from '../../../../src/multiplayer/shared/admin';
import { MP_CONFIG } from '../../../../src/multiplayer/shared/config';
import { normalizeRoomName, passwordProblem, roomNameProblem } from '../../../../src/multiplayer/shared/lobby';
import { WORLD_CONFIG } from '../../../../src/multiplayer/shared/world/worldConfig';
import type { ServerConfig } from '../config';
import { hashPassword } from '../crypto/password';
import { HttpError, json, readJson } from '../http';
import type { LobbyStore } from '../lobby/LobbyStore';
import type { RoomGateway } from './LobbyApi';
import { applyPersonaPatch, generateUsername, isHumanLikeUsername, normalizePersona, personaFromTemplate, type BotPersona } from '../bot/persona';
import type { LibraryBotRow } from '../lobby/LobbyStore';
import { BOT_TEMPLATE_BY_ID } from '../../../../src/multiplayer/shared/botTemplates';
import { firebaseLikeUid, SpBotApi } from './SpBotApi';
import type { BotActivityManager } from '../bot/activity/manager';
import { applyBotLifePatch, lifeHash } from '../../../../src/multiplayer/shared/botLife';
import { spPersonaFromTemplate, spUsername, spUsernameOk } from '../../../../src/multiplayer/shared/spBot';

export interface AdminDeps {
  config: ServerConfig;
  store: LobbyStore;
  rooms: RoomGateway;
  now: () => number;
  serverInfo?: () => AdminServerInfo;
  /** Global Bot Activity Manager (VPS). Tidak ada → rute /bot-activity menjawab "tidak aktif". */
  activity?: BotActivityManager | null;
}

const ROOM = '([a-z0-9]{10})';

export class AdminApi {
  readonly sp: SpBotApi;

  constructor(private readonly deps: AdminDeps) {
    this.sp = new SpBotApi({
      store: deps.store,
      now: deps.now,
      runnerSecret: deps.config.spBotSecret,
      adminLog: (e) => deps.store.adminLog({ ...e, roomId: null }),
      activity: deps.activity ?? null,
    });
  }

  isAdmin(uid: string): boolean {
    return this.deps.config.adminUids.has(uid);
  }

  async route(req: Request, me: { uid: string; username: string }, path: string, url: URL): Promise<Response> {
    if (!this.isAdmin(me.uid)) throw new HttpError(404, 'not_found', 'Tidak ditemukan.');
    const m = req.method;
    const sub = path.slice('/api/admin'.length);
    let match: RegExpExecArray | null;
    if (sub.startsWith('/sp-bots')) {
      const res = await this.sp.admin(req, me.uid, sub);
      if (res) return res;
    }

    if (sub === '/bot-activity' || sub.startsWith('/bot-activity/')) return this.botActivity(req, me.uid, sub, url);
    if (m === 'GET' && sub === '/server') return json(this.deps.serverInfo?.() ?? { platform: 'cloudflare', rewind: true });
    if (m === 'GET' && sub === '/me') return json({ uid: me.uid, username: me.username, admin: true });
    if (m === 'GET' && sub === '/rooms') {
      const status = url.searchParams.get('status') === 'archived' ? 'archived' : 'active';
      return json({ rooms: await this.deps.store.adminListRooms(status), serverNow: this.deps.now() });
    }
    if (m === 'POST' && sub === '/rooms') return this.createRoom(req, me);
    if (m === 'POST' && sub === '/purge-expired') return json(await this.purgeExpired(me.uid));
    if (m === 'GET' && sub === '/log') {
      const room = url.searchParams.get('room');
      return json({ entries: await this.deps.store.listAdminLog(room && /^[a-z0-9]{10}$/.test(room) ? room : null, Number(url.searchParams.get('limit') ?? 100) || 100) });
    }
    if (m === 'GET' && (match = new RegExp(`^/rooms/${ROOM}/usage$`).exec(sub))) return json(await this.deps.rooms.usage(match[1]!));
    if (m === 'GET' && (match = new RegExp(`^/rooms/${ROOM}/players$`).exec(sub))) return this.forward(match[1]!, 'GET', 'players', me.uid);
    if (m === 'POST' && (match = new RegExp(`^/rooms/${ROOM}/archive$`).exec(sub))) return this.archive(req, me.uid, match[1]!);
    if (m === 'POST' && (match = new RegExp(`^/rooms/${ROOM}/restore$`).exec(sub))) return this.restore(me.uid, match[1]!);
    if (m === 'POST' && (match = new RegExp(`^/rooms/${ROOM}/rewind$`).exec(sub))) return this.rewind(req, me.uid, match[1]!);
    if (m === 'GET' && (match = new RegExp(`^/rooms/${ROOM}/events$`).exec(sub))) return this.forward(match[1]!, 'GET', 'events', me.uid);
    if (m === 'POST' && (match = new RegExp(`^/rooms/${ROOM}/events$`).exec(sub))) return this.eventAction(req, me.uid, match[1]!);
    if (m === 'GET' && sub === '/bot-library') return json({ bots: (await this.deps.store.libraryBots()).map(libraryView) });
    if (m === 'POST' && sub === '/bot-library') return this.createLibraryBot(req, me.uid);
    if (m === 'POST' && sub === '/bot-library/import') return this.importLibraryBot(req, me.uid);
    if (m === 'POST' && (match = /^\/bot-library\/(bot_[A-Za-z0-9]{1,64})$/.exec(sub))) return this.updateLibraryBot(req, me.uid, match[1]!);
    if (m === 'POST' && (match = /^\/bot-library\/(bot_[A-Za-z0-9]{1,64})\/delete$/.exec(sub))) return this.deleteLibraryBot(me.uid, match[1]!);
    if (m === 'GET' && (match = new RegExp(`^/rooms/${ROOM}/bots$`).exec(sub))) return this.listBots(me.uid, match[1]!);
    if (m === 'POST' && (match = new RegExp(`^/rooms/${ROOM}/bots$`).exec(sub))) return this.addBot(req, me.uid, match[1]!);
    if (m === 'POST' && (match = new RegExp(`^/rooms/${ROOM}/bots/([A-Za-z0-9_-]{1,128})/remove$`).exec(sub))) return this.removeBot(me.uid, match[1]!, match[2]!);
    if (m === 'POST' && (match = new RegExp(`^/rooms/${ROOM}/bots/([A-Za-z0-9_-]{1,128})/delete$`).exec(sub))) return this.deleteBot(me.uid, match[1]!, match[2]!);
    if (m === 'POST' && (match = new RegExp(`^/rooms/${ROOM}/bots/([A-Za-z0-9_-]{1,128})/pause$`).exec(sub))) return this.pauseBot(req, me.uid, match[1]!, match[2]!);
    if (m === 'POST' && (match = new RegExp(`^/rooms/${ROOM}/bots/([A-Za-z0-9_-]{1,128})/persona$`).exec(sub))) return this.botPersona(req, me.uid, match[1]!, match[2]!);
    if ((match = new RegExp(`^/rooms/${ROOM}/players/([^/]+)$`).exec(sub))) {
      const roomId = match[1]!;
      const target = decodeURIComponent(match[2]!);
      if (!ADMIN_UID_RE.test(target)) throw new HttpError(400, 'bad_request', 'UID pemain tidak valid.');
      if (m === 'GET') return this.forward(roomId, 'GET', `player/${target}`, me.uid);
      if (m === 'POST') return this.playerAction(req, me.uid, roomId, target);
    }
    throw new HttpError(404, 'not_found', 'Alamat API admin tidak dikenal.');
  }

  // ------------------------------------------------------------------------------- Global Bot Activity Manager

  /** Panel "Aktivitas bot" (docs/multiplayer/BOT_ACTIVITY.md). Semua aksi dicatat di admin_log. */
  private async botActivity(req: Request, adminUid: string, sub: string, url: URL): Promise<Response> {
    const act = this.deps.activity;
    const m = req.method;
    if (!act) {
      if (m === 'GET' && sub === '/bot-activity') return json({ enabled: false, serverNow: this.deps.now(), scheduler: null, stats: null, bots: [] });
      throw new HttpError(409, 'conflict', 'Global Bot Activity Manager hanya aktif di server VPS.');
    }
    const now = this.deps.now();
    const log = (targetUid: string | null, action: string, detail?: unknown) => this.deps.store.adminLog({ at: now, adminUid, roomId: null, targetUid, action, detail });
    if (m === 'GET' && sub === '/bot-activity') {
      await act.store.syncIdentities(now);
      return json(await act.overview(now));
    }
    if (m === 'POST' && sub === '/bot-activity/link') {
      const body = await readJson<{ spId?: unknown; mpUid?: unknown }>(req);
      if (typeof body.spId !== 'string' || typeof body.mpUid !== 'string') throw new HttpError(400, 'bad_request', 'Isi spId dan mpUid.');
      await act.store.syncIdentities(now);
      const res = await act.store.link(body.spId, body.mpUid, now);
      if (!res.ok) throw new HttpError(409, 'conflict', res.code === 'missing' ? 'Bot tidak ditemukan.' : res.code === 'busy' ? 'Kedua bot harus sedang istirahat (IDLE).' : 'Bot sudah tergabung.');
      await log(res.botId, 'bot_activity_link', { spId: body.spId, mpUid: body.mpUid });
      return json({ ok: true, botId: res.botId });
    }
    const match = /^\/bot-activity\/(bot_[A-Za-z0-9]{1,64}|sp_[a-z0-9]{12})(?:\/([a-z]+))?$/.exec(sub);
    if (!match) throw new HttpError(404, 'not_found', 'Alamat API admin tidak dikenal.');
    const botId = match[1]!;
    const op = match[2] ?? '';
    const state = await act.store.state(botId);
    if (!state) throw new HttpError(404, 'not_found', 'Bot tidak ditemukan.');
    if (m === 'GET' && op === 'history') return json({ entries: await act.store.history(botId, Number(url.searchParams.get('limit') ?? 100) || 100) });
    if (m !== 'POST') throw new HttpError(404, 'not_found', 'Alamat API admin tidak dikenal.');
    if (op === 'stop') {
      const res = await act.adminStop(botId, now);
      if (!res.ok) throw new HttpError(409, 'conflict', res.code === 'idle' ? 'Bot sedang tidak bermain.' : `Gagal menghentikan (${res.code}).`);
      await log(botId, 'bot_activity_stop', { mode: state.activity_mode, roomId: state.active_room_id, pending: res.detail === 'end_requested' });
      return json({ ok: true, pending: res.detail === 'end_requested' });
    }
    if (op === 'pause') {
      const body = await readJson<{ paused?: unknown }>(req);
      if (typeof body.paused !== 'boolean') throw new HttpError(400, 'bad_request', 'Isi paused true/false.');
      await act.adminPause(botId, body.paused, now);
      await log(botId, body.paused ? 'bot_activity_pause' : 'bot_activity_resume');
      return json({ ok: true });
    }
    if (op === 'life') {
      const body = await readJson<{ patch?: unknown }>(req);
      if (!body.patch || typeof body.patch !== 'object') throw new HttpError(400, 'bad_request', 'Persona tidak valid.');
      const res = applyBotLifePatch(act.life(state), body.patch as Record<string, unknown>);
      if (!res.ok) throw new HttpError(400, 'bad_request', `Nilai "${res.field}" harus 0–1.`);
      const { seed: _seed, ...stored } = res.persona;
      await act.store.setLife(botId, JSON.stringify(stored), now);
      await log(botId, 'bot_activity_life', body.patch);
      return json({ ok: true, life: res.persona });
    }
    if (op === 'provision') {
      const body = await readJson<{ mode?: unknown }>(req);
      if (body.mode === 'mp') return this.provisionMp(botId, state.username, state.mp_uid, now, adminUid);
      if (body.mode === 'sp') return this.provisionSp(botId, state.username, state.sp_id, now, adminUid);
      throw new HttpError(400, 'bad_request', 'mode harus "mp" atau "sp".');
    }
    throw new HttpError(404, 'not_found', 'Alamat API admin tidak dikenal.');
  }

  /** Beri bot single player kemampuan main multiplayer: profil MP + storage bot (persona dari seed bot). */
  private async provisionMp(botId: string, username: string, current: string | null, now: number, adminUid: string): Promise<Response> {
    const act = this.deps.activity!;
    if (current) throw new HttpError(409, 'conflict', 'Bot sudah bisa main multiplayer.');
    const seed = lifeHash(botId) >>> 1;
    const store = this.deps.store;
    const name = isHumanLikeUsername(username) && !(await store.usernameTaken(username)) ? username : await this.pickUsername(undefined, seed);
    const uid = `bot_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    // Identitas dipasang dulu supaya sinkronisasi tidak membuat identitas terpisah untuk profil baru ini.
    if (!(await act.store.attach(botId, 'mp_uid', uid, now))) throw new HttpError(409, 'conflict', 'Bot sudah bisa main multiplayer.');
    await store.createBotProfile(uid, name, now);
    await store.saveLibraryBot({ uid, username: name, personaJson: JSON.stringify(personaFromTemplate(seed, undefined)!), startingCapital: null }, now);
    await store.adminLog({ at: now, adminUid, roomId: null, targetUid: botId, action: 'bot_activity_provision', detail: { mode: 'mp', uid, username: name } });
    return json({ ok: true, mpUid: uid, username: name });
  }

  /** Beri bot multiplayer kemampuan main single player: baris sp_bots (runner memasang akun leaderboard). */
  private async provisionSp(botId: string, username: string, current: string | null, now: number, adminUid: string): Promise<Response> {
    const act = this.deps.activity!;
    if (current) throw new HttpError(409, 'conflict', 'Bot sudah bisa main single player.');
    const seed = lifeHash(botId) >>> 1;
    const store = this.deps.store;
    let name: string | null = spUsernameOk(username) && !(await store.spUsernameTaken(username)) ? username : null;
    for (let k = 0; name === null && k < 30; k++) {
      const c = spUsername(seed + k);
      if (spUsernameOk(c) && !(await store.spUsernameTaken(c))) name = c;
    }
    if (!name) throw new HttpError(409, 'conflict', 'Tidak menemukan username single player kosong.');
    const id = `sp_${Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('')}`;
    if (!(await act.store.attach(botId, 'sp_id', id, now))) throw new HttpError(409, 'conflict', 'Bot sudah bisa main single player.');
    try {
      await store.insertSpBot({ id, firebaseUid: firebaseLikeUid(), username: name, personaJson: JSON.stringify(spPersonaFromTemplate(seed, 'acak')) }, now);
    } catch (e) {
      await this.deps.store.adminLog({ at: now, adminUid, roomId: null, targetUid: botId, action: 'bot_activity_provision_failed', detail: { mode: 'sp' } });
      throw e;
    }
    await store.adminLog({ at: now, adminUid, roomId: null, targetUid: botId, action: 'bot_activity_provision', detail: { mode: 'sp', id, username: name } });
    return json({ ok: true, spId: id, username: name });
  }

  private async requireRoom(roomId: string) {
    const room = await this.deps.store.getRoom(roomId);
    if (!room) throw new HttpError(404, 'not_found', 'Room tidak ditemukan.');
    return room;
  }

  private async forward(roomId: string, method: 'GET' | 'POST', op: string, adminUid: string, body?: unknown): Promise<Response> {
    await this.requireRoom(roomId);
    const res = await this.deps.rooms.admin(roomId, method, op, adminUid, body);
    if (res.status === 404) throw new HttpError(404, 'not_found', 'Pemain atau room tidak ditemukan.');
    if (res.status >= 400) throw new HttpError(502, 'server_error', 'Room tidak menjawab perintah admin.');
    return json(res.data);
  }

  private async createRoom(req: Request, me: { uid: string; username: string }): Promise<Response> {
    const body = await readJson<AdminCreateRoomRequest>(req);
    const name = normalizeRoomName(String(body.name ?? ''));
    if (roomNameProblem(name)) throw new HttpError(400, 'bad_request', `Nama room harus ${MP_CONFIG.room.nameMin}–${MP_CONFIG.room.nameMax} karakter (huruf, angka, spasi).`);
    const capacity = Number(body.capacity);
    if (!Number.isInteger(capacity) || capacity < MP_CONFIG.room.minCapacity || capacity > MP_CONFIG.room.maxCapacity) {
      throw new HttpError(400, 'bad_request', `Maks. pemain harus ${MP_CONFIG.room.minCapacity}–${MP_CONFIG.room.maxCapacity}.`);
    }
    const startingCapital = body.startingCapital === undefined ? WORLD_CONFIG.startingCapital : Number(body.startingCapital);
    if (!Number.isInteger(startingCapital) || startingCapital < 0 || startingCapital > ADMIN_MAX_STARTING_CAPITAL) throw new HttpError(400, 'bad_request', 'Modal awal tidak valid.');
    const password = typeof body.password === 'string' && body.password.length > 0 ? body.password : null;
    if (password !== null && passwordProblem(password)) throw new HttpError(400, 'bad_request', `Password room harus ${MP_CONFIG.room.passwordMin}–${MP_CONFIG.room.passwordMax} karakter.`);
    const now = this.deps.now();
    const timeScale = this.deps.config.timeScale;
    const result = await this.deps.store.createRoom({
      ownerUid: me.uid,
      name,
      passwordHash: password ? await hashPassword(password) : null,
      capacity,
      timeScale,
      now,
      maxActiveRooms: this.deps.config.maxActiveRooms,
      bypassLimits: true,
    });
    if (!result.ok) throw new HttpError(409, 'conflict', 'Room tidak bisa dibuat.');
    try {
      await this.deps.rooms.init(result.id, { id: result.id, name, capacity, ownerUid: me.uid, ownerName: me.username, timeScale, startingCapital });
    } catch (e) {
      await this.deps.store.deleteRoomRow(result.id);
      throw e;
    }
    await this.deps.store.adminLog({ at: now, adminUid: me.uid, roomId: result.id, targetUid: null, action: 'room_create', detail: { name, capacity, startingCapital, password: password !== null } });
    return json({ roomId: result.id }, 201);
  }

  private async archive(req: Request, adminUid: string, roomId: string): Promise<Response> {
    const room = await this.requireRoom(roomId);
    const body = await readJson<{ confirmName: string }>(req);
    // Pengaman di server juga, bukan hanya di panel: nama room harus diketik persis.
    if (body.confirmName !== room.name) throw new HttpError(400, 'bad_request', 'Ketik nama room persis untuk mengonfirmasi.');
    if (room.status !== 'active') throw new HttpError(409, 'conflict', 'Room sudah diarsipkan.');
    const now = this.deps.now();
    await this.deps.store.archiveRoom(roomId, now);
    let disconnected = 0;
    try {
      disconnected = ((await this.deps.rooms.admin(roomId, 'POST', 'archive', adminUid)).data as { disconnected?: number }).disconnected ?? 0;
    } catch (e) {
      // D1 sudah mengarsipkan (room hilang dari lobby & gabung ditolak); koneksi lama putus saat sambung ulang.
      console.error('admin_archive_room_failed', e);
    }
    await this.deps.store.adminLog({ at: now, adminUid, roomId, targetUid: null, action: 'room_archive', detail: { name: room.name, disconnected } });
    return json({ ok: true, disconnected });
  }

  private async restore(adminUid: string, roomId: string): Promise<Response> {
    const room = await this.requireRoom(roomId);
    if (room.status !== 'archived') throw new HttpError(409, 'conflict', 'Room tidak sedang diarsipkan.');
    const res = await this.deps.rooms.admin(roomId, 'POST', 'restore', adminUid);
    if (res.status >= 400) throw new HttpError(502, 'server_error', 'Data room tidak bisa dipulihkan.');
    await this.deps.store.restoreRoom(roomId);
    await this.deps.store.adminLog({ at: this.deps.now(), adminUid, roomId, targetUid: null, action: 'room_restore', detail: { name: room.name } });
    return json({ ok: true });
  }

  /**
   * Tambah bot ke room (docs/multiplayer/BOT.md). Kapasitas dijaga D1 seperti pemain biasa; room penuh ditolak.
   * Username dibuat acak bila tidak diisi, dan harus tidak mengandung "bot" serta belum dipakai.
   */
  private async addBot(req: Request, adminUid: string, roomId: string): Promise<Response> {
    const room = await this.requireRoom(roomId);
    if (room.status !== 'active') throw new HttpError(409, 'conflict', 'Room diarsipkan.');
    const body = await readJson<{ username?: unknown; seed?: unknown; startingCapital?: unknown; template?: unknown; libraryUid?: unknown }>(req);
    if (body.libraryUid !== undefined) return this.addLibraryBotToRoom(adminUid, roomId, body.libraryUid);
    let template: string | undefined;
    if (body.template !== undefined && body.template !== null && body.template !== '') {
      if (typeof body.template !== 'string' || !BOT_TEMPLATE_BY_ID.has(body.template)) throw new HttpError(400, 'bad_request', 'Template persona tidak dikenal.');
      template = body.template;
    }
    let startingCapital: number | undefined;
    if (body.startingCapital !== undefined && body.startingCapital !== null) {
      const c = Number(body.startingCapital);
      if (!Number.isInteger(c) || c < 0 || c > ADMIN_MAX_STARTING_CAPITAL) throw new HttpError(400, 'bad_request', `Modal awal bot harus 0–${ADMIN_MAX_STARTING_CAPITAL}.`);
      startingCapital = c;
    }
    const seed = typeof body.seed === 'number' && Number.isInteger(body.seed) ? body.seed >>> 0 : Math.floor(Math.random() * 2 ** 31);
    const store = this.deps.store;
    let username: string | null = null;
    if (typeof body.username === 'string' && body.username.trim() !== '') {
      const name = body.username.trim();
      if (!isHumanLikeUsername(name)) throw new HttpError(400, 'bad_request', 'Username bot harus 3–20 karakter (huruf, angka, _ atau .) dan tidak boleh mengandung "bot".');
      if (await store.usernameTaken(name)) throw new HttpError(409, 'conflict', 'Username sudah dipakai.');
      username = name;
    } else {
      for (let i = 0; i < 20 && username === null; i++) {
        const candidate = generateUsername(seed + i);
        if (isHumanLikeUsername(candidate) && !(await store.usernameTaken(candidate))) username = candidate;
      }
      if (username === null) throw new HttpError(409, 'conflict', 'Tidak menemukan username kosong; isi username secara manual.');
    }
    const uid = `bot_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const now = this.deps.now();
    await store.createBotProfile(uid, username, now);
    const assigned = await store.assignBot(roomId, uid, now);
    if (assigned !== 'joined') {
      // Profil dibuat sebelum slot dipastikan: hapus lagi agar username tidak terkunci oleh bot yang tidak pernah masuk.
      await store.deleteBotProfile(uid);
      if (assigned === 'full') throw new HttpError(409, 'room_full', 'Room sudah penuh.');
      throw new HttpError(409, 'conflict', 'Bot tidak bisa ditugaskan ke room ini.');
    }
    let res: { status: number; data: unknown };
    try {
      res = await this.deps.rooms.admin(roomId, 'POST', 'bot/add', adminUid, { uid, username, seed, ...(startingCapital !== undefined ? { startingCapital } : {}), ...(template ? { template } : {}) });
    } catch {
      res = { status: 502, data: null };
    }
    if (res.status >= 400) {
      // Room tidak menerima bot: kembalikan slot & profil agar tidak tersisa bot tanpa persona.
      await store.unassignBot(roomId, uid, now);
      await store.deleteBotProfile(uid);
      throw new HttpError(502, 'server_error', 'Room tidak menjawab perintah admin.');
    }
    await store.adminLog({ at: now, adminUid, roomId, targetUid: uid, action: 'bot_add', detail: { username, seed, ...(startingCapital !== undefined ? { startingCapital } : {}), ...(template ? { template } : {}) } });
    return json({ ok: true, uid, username, persona: (res.data as { persona?: unknown }).persona ?? null });
  }

  /** Masukkan bot dari storage ke room: profil & persona yang sama, tanpa konfigurasi ulang. */
  private async addLibraryBotToRoom(adminUid: string, roomId: string, libraryUid: unknown): Promise<Response> {
    if (typeof libraryUid !== 'string') throw new HttpError(400, 'bad_request', 'Bot storage tidak valid.');
    const store = this.deps.store;
    const lib = await store.libraryBot(libraryUid);
    if (!lib) throw new HttpError(404, 'not_found', 'Bot tidak ada di storage.');
    const now = this.deps.now();
    const assigned = await store.assignBot(roomId, lib.uid, now);
    if (assigned === 'already') throw new HttpError(409, 'conflict', `${lib.username} sudah ada di room ini.`);
    if (assigned === 'full') throw new HttpError(409, 'room_full', 'Room sudah penuh.');
    if (assigned !== 'joined') throw new HttpError(409, 'conflict', 'Bot tidak bisa ditugaskan ke room ini.');
    const persona = JSON.parse(lib.persona_json) as BotPersona;
    const capital = lib.starting_capital ?? undefined;
    let res: { status: number; data: unknown };
    try {
      res = await this.deps.rooms.admin(roomId, 'POST', 'bot/add', adminUid, { uid: lib.uid, username: lib.username, seed: persona.seed, persona, ...(capital !== undefined ? { startingCapital: capital } : {}) });
    } catch {
      res = { status: 502, data: null };
    }
    if (res.status >= 400) {
      await store.unassignBot(roomId, lib.uid, now);
      throw new HttpError(502, 'server_error', 'Room tidak menjawab perintah admin.');
    }
    await store.adminLog({ at: now, adminUid, roomId, targetUid: lib.uid, action: 'bot_add', detail: { username: lib.username, library: true } });
    return json({ ok: true, uid: lib.uid, username: lib.username, persona: (res.data as { persona?: unknown }).persona ?? null });
  }

  /** Bot baru langsung ke storage: username (atau otomatis), template, modal awal, dan ubahan persona. */
  private async createLibraryBot(req: Request, adminUid: string): Promise<Response> {
    const body = await readJson<{ username?: unknown; template?: unknown; startingCapital?: unknown; patch?: unknown }>(req);
    const seed = Math.floor(Math.random() * 2 ** 31);
    const template = parseTemplate(body.template);
    const base = personaFromTemplate(seed, template);
    if (!base) throw new HttpError(400, 'bad_request', 'Template persona tidak dikenal.');
    const persona = patchPersona(base, body.patch);
    const startingCapital = parseCapital(body.startingCapital);
    const store = this.deps.store;
    const username = await this.pickUsername(body.username, seed);
    const uid = `bot_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const now = this.deps.now();
    await store.createBotProfile(uid, username, now);
    await store.saveLibraryBot({ uid, username, personaJson: JSON.stringify(persona), startingCapital: startingCapital ?? null }, now);
    await store.adminLog({ at: now, adminUid, roomId: null, targetUid: uid, action: 'bot_library_add', detail: { username, ...(template ? { template } : {}) } });
    return json({ ok: true, bot: libraryView((await store.libraryBot(uid))!) });
  }

  /** Simpan bot yang sudah ada di room (beserta personanya) ke storage. */
  private async importLibraryBot(req: Request, adminUid: string): Promise<Response> {
    const body = await readJson<{ roomId?: unknown; uid?: unknown; startingCapital?: unknown }>(req);
    if (typeof body.roomId !== 'string' || !/^[a-z0-9]{10}$/.test(body.roomId) || typeof body.uid !== 'string' || !body.uid.startsWith('bot_')) throw new HttpError(400, 'bad_request', 'Bot tidak valid.');
    const res = await this.deps.rooms.admin(body.roomId, 'GET', 'bots', adminUid);
    if (res.status >= 400) throw new HttpError(502, 'server_error', 'Room tidak menjawab perintah admin.');
    const bot = ((res.data as { bots?: AdminBotSummary[] } | null)?.bots ?? []).find((b) => b.uid === body.uid);
    if (!bot?.persona) throw new HttpError(404, 'not_found', 'Bot tidak ditemukan di room ini.');
    const now = this.deps.now();
    const persona = normalizePersona(bot.persona as unknown as BotPersona);
    const saved = await this.deps.store.saveLibraryBot({ uid: bot.uid, username: bot.username, personaJson: JSON.stringify(persona), startingCapital: parseCapital(body.startingCapital) ?? null }, now);
    if (!saved) throw new HttpError(409, 'conflict', `${bot.username} sudah ada di storage.`);
    await this.deps.store.adminLog({ at: now, adminUid, roomId: body.roomId, targetUid: bot.uid, action: 'bot_library_import', detail: null });
    return json({ ok: true, bot: libraryView((await this.deps.store.libraryBot(bot.uid))!) });
  }

  /**
   * Ubah bot storage. Berlaku untuk room yang ditambahkan berikutnya; `applyToRooms` juga mengirim persona baru
   * ke setiap room yang sedang memakai bot ini.
   */
  private async updateLibraryBot(req: Request, adminUid: string, uid: string): Promise<Response> {
    const store = this.deps.store;
    const lib = await store.libraryBot(uid);
    if (!lib) throw new HttpError(404, 'not_found', 'Bot tidak ada di storage.');
    const body = await readJson<{ template?: unknown; patch?: unknown; startingCapital?: unknown; applyToRooms?: unknown }>(req);
    let persona = JSON.parse(lib.persona_json) as BotPersona;
    if (body.template !== undefined) {
      const template = parseTemplate(body.template);
      const base = personaFromTemplate(persona.seed, template);
      if (!base) throw new HttpError(400, 'bad_request', 'Template persona tidak dikenal.');
      persona = base;
    }
    persona = patchPersona(persona, body.patch);
    const startingCapital = body.startingCapital === undefined ? lib.starting_capital : (parseCapital(body.startingCapital) ?? null);
    const now = this.deps.now();
    await store.updateLibraryBot(uid, JSON.stringify(persona), startingCapital, now);
    const failed: string[] = [];
    if (body.applyToRooms === true) {
      const { seed: _seed, ...patch } = persona;
      for (const roomId of lib.rooms) {
        try {
          const res = await this.deps.rooms.admin(roomId, 'POST', 'bot/persona', adminUid, { uid, patch });
          if (res.status >= 400 || (res.data as { ok?: boolean }).ok !== true) failed.push(roomId);
        } catch {
          failed.push(roomId);
        }
      }
    }
    await this.deps.activity?.store.wake('mp_uid', uid, now);
    await store.adminLog({ at: now, adminUid, roomId: null, targetUid: uid, action: 'bot_library_update', detail: body.applyToRooms === true ? { rooms: lib.rooms.length, failed: failed.length } : null });
    return json({ ok: true, bot: libraryView((await store.libraryBot(uid))!), failedRooms: failed });
  }

  /** Hapus dari storage. Bot yang sedang dipakai di room tetap bermain di sana (keluarkan lewat room). */
  private async deleteLibraryBot(adminUid: string, uid: string): Promise<Response> {
    if (!(await this.deps.store.deleteLibraryBot(uid))) throw new HttpError(404, 'not_found', 'Bot tidak ada di storage.');
    await this.deps.store.adminLog({ at: this.deps.now(), adminUid, roomId: null, targetUid: uid, action: 'bot_library_delete', detail: null });
    return json({ ok: true });
  }

  private async pickUsername(raw: unknown, seed: number): Promise<string> {
    const store = this.deps.store;
    if (typeof raw === 'string' && raw.trim() !== '') {
      const name = raw.trim();
      if (!isHumanLikeUsername(name)) throw new HttpError(400, 'bad_request', 'Username bot harus 3–20 karakter (huruf, angka, _ atau .) dan tidak boleh mengandung "bot".');
      if (await store.usernameTaken(name)) throw new HttpError(409, 'conflict', 'Username sudah dipakai.');
      return name;
    }
    for (let i = 0; i < 20; i++) {
      const candidate = generateUsername(seed + i);
      if (isHumanLikeUsername(candidate) && !(await store.usernameTaken(candidate))) return candidate;
    }
    throw new HttpError(409, 'conflict', 'Tidak menemukan username kosong; isi username secara manual.');
  }

  /**
   * Daftar bot dari room, ditambah slot bot di D1 yang tidak lagi dikenal room (mis. setelah pemulihan
   * titik-waktu). Slot seperti itu ditandai `missing` supaya admin tetap bisa mengeluarkannya.
   */
  private async listBots(adminUid: string, roomId: string): Promise<Response> {
    await this.requireRoom(roomId);
    const res = await this.deps.rooms.admin(roomId, 'GET', 'bots', adminUid);
    if (res.status >= 400) throw new HttpError(502, 'server_error', 'Room tidak menjawab perintah admin.');
    const data = res.data as { bots?: AdminBotSummary[]; budget?: AdminBotBudget } | null;
    const bots = (data?.bots ?? []).map((b) => ({ ...b, missing: false }));
    const known = new Set(bots.map((b) => b.uid));
    for (const slot of await this.deps.store.assignedBots(roomId)) {
      if (known.has(slot.uid)) continue;
      bots.push({ uid: slot.uid, username: slot.username, online: false, sessionEnd: 0, favorites: [], sessionsPerDay: 0, wakeHour: 0, paused: false, persona: null, schedule: [], nextSession: null, missing: true });
    }
    return json({ bots, budget: data?.budget ?? null });
  }

  /**
   * Hapus bot sepenuhnya dari room: slot dilepas, progres & data pemainnya di room dihapus, profil bot dihapus
   * (username bisa dipakai lagi). Hanya untuk akun bot — pemain asli tidak bisa dihapus lewat rute ini.
   */
  private async deleteBot(adminUid: string, roomId: string, uid: string): Promise<Response> {
    if (!uid.startsWith('bot_')) throw new HttpError(400, 'bad_request', 'Hanya akun bot yang bisa dihapus.');
    await this.requireRoom(roomId);
    const now = this.deps.now();
    const wasAssigned = await this.deps.store.unassignBot(roomId, uid, now);
    const res = await this.deps.rooms.admin(roomId, 'POST', 'bot/delete', adminUid, { uid });
    if (res.status >= 400) throw new HttpError(502, 'server_error', 'Room tidak menjawab perintah admin.');
    const removed = (res.data as { ok?: boolean }).ok === true;
    if (!wasAssigned && !removed) throw new HttpError(404, 'not_found', 'Bot tidak ditemukan di room ini.');
    await this.deps.store.deleteBotProfile(uid);
    await this.deps.store.adminLog({ at: now, adminUid, roomId, targetUid: uid, action: 'bot_delete', detail: null });
    return json({ ok: true });
  }

  /** Jeda (bot keluar & tidak online) atau lanjutkan bot. Slot room tetap dipegang bot. */
  private async pauseBot(req: Request, adminUid: string, roomId: string, uid: string): Promise<Response> {
    await this.requireRoom(roomId);
    const body = await readJson<{ paused?: unknown }>(req);
    if (typeof body.paused !== 'boolean') throw new HttpError(400, 'bad_request', 'Isi paused harus true atau false.');
    const res = await this.deps.rooms.admin(roomId, 'POST', 'bot/pause', adminUid, { uid, paused: body.paused });
    if (res.status >= 400) throw new HttpError(502, 'server_error', 'Room tidak menjawab perintah admin.');
    if ((res.data as { ok?: boolean }).ok !== true) throw new HttpError(404, 'not_found', 'Bot tidak ditemukan di room ini.');
    await this.deps.store.adminLog({ at: this.deps.now(), adminUid, roomId, targetUid: uid, action: body.paused ? 'bot_pause' : 'bot_resume', detail: null });
    return json({ ok: true });
  }

  /** Ubah persona bot. Nilai di luar batas ditolak dengan nama field-nya. */
  private async botPersona(req: Request, adminUid: string, roomId: string, uid: string): Promise<Response> {
    await this.requireRoom(roomId);
    const patch = await readJson<Record<string, unknown>>(req);
    const res = await this.deps.rooms.admin(roomId, 'POST', 'bot/persona', adminUid, { uid, patch });
    if (res.status >= 400) throw new HttpError(502, 'server_error', 'Room tidak menjawab perintah admin.');
    const data = res.data as { ok: boolean; code?: string; field?: string; persona?: unknown };
    if (!data.ok && data.code === 'not_found') throw new HttpError(404, 'not_found', 'Bot tidak ditemukan di room ini.');
    if (!data.ok) throw new HttpError(400, 'bad_request', `Nilai persona tidak valid: ${data.field ?? '?'}.`);
    await this.deps.store.adminLog({ at: this.deps.now(), adminUid, roomId, targetUid: uid, action: 'bot_persona', detail: patch });
    return json({ ok: true, persona: data.persona });
  }

  /** Keluarkan bot dari room: slot D1 dilepas dulu, lalu room menutup sesinya. Jika room gagal, alarm room membersihkannya. */
  private async removeBot(adminUid: string, roomId: string, uid: string): Promise<Response> {
    await this.requireRoom(roomId);
    const now = this.deps.now();
    const wasAssigned = await this.deps.store.unassignBot(roomId, uid, now);
    const res = await this.deps.rooms.admin(roomId, 'POST', 'bot/remove', adminUid, { uid });
    if (res.status >= 400) throw new HttpError(502, 'server_error', 'Room tidak menjawab perintah admin.');
    const removed = (res.data as { ok?: boolean }).ok === true;
    if (!wasAssigned && !removed) throw new HttpError(404, 'not_found', 'Bot tidak ditemukan di room ini.');
    await this.deps.store.adminLog({ at: now, adminUid, roomId, targetUid: uid, action: 'bot_remove', detail: null });
    return json({ ok: true });
  }

  private async playerAction(req: Request, adminUid: string, roomId: string, target: string): Promise<Response> {
    const body = await readJson<AdminPlayerAction & Record<string, unknown>>(req);
    const action = body.action;
    if (!['reset', 'money', 'plot', 'building', 'kick', 'unban'].includes(String(action))) throw new HttpError(400, 'bad_request', 'Aksi tidak dikenal.');
    await this.requireRoom(roomId);
    const res = await this.deps.rooms.admin(roomId, 'POST', `player/${target}`, adminUid, body);
    if (res.status >= 400) throw new HttpError(res.status === 404 ? 404 : 502, res.status === 404 ? 'not_found' : 'server_error', 'Room tidak menjawab perintah admin.');
    const result = res.data as AdminActionResult;
    if (result.ok) {
      // Larangan permanen: keluarkan dari daftar anggota agar slot room kosong lagi.
      if (action === 'kick' && body.mode === 'ban') await this.deps.store.removeMember(roomId, target);
      const detail: Record<string, unknown> = { ...body };
      delete detail.action;
      if ('note' in detail) detail.note = adminNote(detail.note);
      if ('reason' in detail) detail.reason = adminNote(detail.reason);
      await this.deps.store.adminLog({ at: this.deps.now(), adminUid, roomId, targetUid: target, action: action === 'kick' ? `kick_${String(body.mode)}` : String(action), detail });
    }
    return json(result);
  }

  /**
   * Pemulihan room ke waktu tertentu (M10). Semua isi room (saldo, plot, angkringan, pasar…) kembali seperti saat itu;
   * pemain online diputus lalu masuk lagi. Nama room harus diketik persis. Log menyimpan bookmark pembatalan.
   */
  private async rewind(req: Request, adminUid: string, roomId: string): Promise<Response> {
    const room = await this.requireRoom(roomId);
    const body = await readJson<{ confirmName?: string; at?: number }>(req);
    if (body.confirmName !== room.name) throw new HttpError(400, 'bad_request', 'Ketik nama room persis untuk mengonfirmasi.');
    const res = await this.deps.rooms.admin(roomId, 'POST', 'rewind', adminUid, { at: body.at });
    const data = res.data as { ok?: boolean; error?: string; undoBookmark?: string };
    if (res.status === 501) throw new HttpError(501, 'server_error', 'Pemulihan titik-waktu hanya ada di Cloudflare. Di VPS, pulihkan dari backup harian (docs/multiplayer/VPS_DEPLOYMENT.md).');
    if (res.status === 400) throw new HttpError(400, 'bad_request', 'Waktu harus dalam 30 hari terakhir.');
    if (res.status >= 400 || !data.ok) throw new HttpError(502, 'server_error', 'Room gagal dipulihkan.');
    await this.deps.store.adminLog({ at: this.deps.now(), adminUid, roomId, targetUid: null, action: 'room_rewind', detail: { name: room.name, to: body.at, undoBookmark: data.undoBookmark } });
    return json({ ok: true });
  }

  /** Event dunia (M9): mulai/hentikan event atau nyalakan/matikan jadwal otomatis; tercatat di log admin. */
  private async eventAction(req: Request, adminUid: string, roomId: string): Promise<Response> {
    const body = await readJson<Record<string, unknown>>(req);
    if (!['start', 'stop', 'auto'].includes(String(body.op))) throw new HttpError(400, 'bad_request', 'Perintah event tidak dikenal.');
    await this.requireRoom(roomId);
    const res = await this.deps.rooms.admin(roomId, 'POST', 'events', adminUid, body);
    if (res.status >= 400) throw new HttpError(502, 'server_error', 'Room tidak menjawab perintah admin.');
    const result = res.data as AdminActionResult;
    if (result.ok) await this.deps.store.adminLog({ at: this.deps.now(), adminUid, roomId, targetUid: null, action: `event_${String(body.op)}`, detail: { ...body } });
    return json(result);
  }

  /** Hapus permanen room yang sudah diarsipkan ≥ 7 hari (Cron harian + tombol di panel). */
  async purgeExpired(adminUid: string): Promise<{ purged: string[] }> {
    const now = this.deps.now();
    const purged: string[] = [];
    for (const id of await this.deps.store.expiredArchivedRooms(now)) {
      try {
        await this.deps.rooms.admin(id, 'POST', 'purge', adminUid);
        await this.deps.store.purgeRoomRow(id);
        await this.deps.store.adminLog({ at: now, adminUid, roomId: id, targetUid: null, action: 'room_purge' });
        purged.push(id);
      } catch (e) {
        console.error('admin_purge_failed', id, e);
      }
    }
    return { purged };
  }
}

function parseTemplate(raw: unknown): string | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw !== 'string' || !BOT_TEMPLATE_BY_ID.has(raw)) throw new HttpError(400, 'bad_request', 'Template persona tidak dikenal.');
  return raw;
}

function parseCapital(raw: unknown): number | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const c = Number(raw);
  if (!Number.isInteger(c) || c < 0 || c > ADMIN_MAX_STARTING_CAPITAL) throw new HttpError(400, 'bad_request', `Modal awal bot harus 0–${ADMIN_MAX_STARTING_CAPITAL}.`);
  return c;
}

function patchPersona(p: BotPersona, patch: unknown): BotPersona {
  if (patch === undefined || patch === null) return p;
  if (typeof patch !== 'object') throw new HttpError(400, 'bad_request', 'Persona tidak valid.');
  const res = applyPersonaPatch(p, patch as Record<string, unknown>);
  if (!res.ok) throw new HttpError(400, 'bad_request', `Nilai persona "${res.field}" di luar batas.`);
  return res.persona;
}

function libraryView(b: LibraryBotRow): AdminLibraryBot {
  return { uid: b.uid, username: b.username, persona: JSON.parse(b.persona_json) as AdminBotPersona, startingCapital: b.starting_capital, rooms: b.rooms, createdAt: b.created_at, updatedAt: b.updated_at };
}
