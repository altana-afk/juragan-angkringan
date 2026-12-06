/**
 * Endpoint admin Multiplayer: /api/admin/* (docs/multiplayer/ADMIN.md, daftar lengkap di docs/multiplayer/API.md).
 *
 * Otorisasi: token login (Firebase / dev) diverifikasi LobbyApi lebih dulu, lalu uid harus ada di secret
 * ADMIN_UIDS. Selain admin mendapat 404 (alamat admin tidak terlihat ada). Setiap perubahan dicatat di D1 admin_log.
 */
import { ADMIN_MAX_STARTING_CAPITAL, ADMIN_UID_RE, adminNote, type AdminActionResult, type AdminCreateRoomRequest, type AdminPlayerAction } from '../../../../src/multiplayer/shared/admin';
import { MP_CONFIG } from '../../../../src/multiplayer/shared/config';
import { normalizeRoomName, passwordProblem, roomNameProblem } from '../../../../src/multiplayer/shared/lobby';
import { WORLD_CONFIG } from '../../../../src/multiplayer/shared/world/worldConfig';
import type { ServerConfig } from '../config';
import { hashPassword } from '../crypto/password';
import { HttpError, json, readJson } from '../http';
import type { LobbyStore } from '../lobby/LobbyStore';
import type { RoomGateway } from './LobbyApi';

export interface AdminDeps {
  config: ServerConfig;
  store: LobbyStore;
  rooms: RoomGateway;
  now: () => number;
}

const ROOM = '([a-z0-9]{10})';

export class AdminApi {
  constructor(private readonly deps: AdminDeps) {}

  isAdmin(uid: string): boolean {
    return this.deps.config.adminUids.has(uid);
  }

  async route(req: Request, me: { uid: string; username: string }, path: string, url: URL): Promise<Response> {
    if (!this.isAdmin(me.uid)) throw new HttpError(404, 'not_found', 'Tidak ditemukan.');
    const m = req.method;
    const sub = path.slice('/api/admin'.length);
    let match: RegExpExecArray | null;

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
    if ((match = new RegExp(`^/rooms/${ROOM}/players/([^/]+)$`).exec(sub))) {
      const roomId = match[1]!;
      const target = decodeURIComponent(match[2]!);
      if (!ADMIN_UID_RE.test(target)) throw new HttpError(400, 'bad_request', 'UID pemain tidak valid.');
      if (m === 'GET') return this.forward(roomId, 'GET', `player/${target}`, me.uid);
      if (m === 'POST') return this.playerAction(req, me.uid, roomId, target);
    }
    throw new HttpError(404, 'not_found', 'Alamat API admin tidak dikenal.');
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
    if (res.status === 501) throw new HttpError(501, 'server_error', 'Pemulihan titik-waktu hanya tersedia di Cloudflare (bukan server lokal).');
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
