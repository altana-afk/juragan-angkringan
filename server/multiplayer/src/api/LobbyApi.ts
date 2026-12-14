/**
 * HTTP API lobby (Worker): login → profil → daftar/buat/gabung room → tiket WebSocket.
 *
 * Tidak bergantung pada tipe Cloudflare: semua akses luar lewat `LobbyDeps`, sehingga
 * alur lengkap bisa diuji dengan SQLite asli dan token dev.
 */
import { MP_CONFIG } from '../../../../src/multiplayer/shared/config';
import {
  clampCapacity,
  isRoomId,
  normalizeRoomName,
  passwordProblem,
  roomNameProblem,
  type CreateRoomRequest,
  type JoinRoomRequest,
  type JoinRoomResponse,
  type MeResponse,
  type RoomListResponse,
} from '../../../../src/multiplayer/shared/lobby';
import { AuthError, issueDevToken, verifyDevToken, type VerifiedUser } from '../auth/identity';
import { issueTicket, verifyTicket } from '../auth/ticket';
import { USERNAME_TTL_MS, type UsernameFetcher } from '../auth/username';
import type { ServerConfig } from '../config';
import { hashPassword, verifyPassword } from '../crypto/password';
import { corsHeaders, errorResponse, HttpError, json, RateLimiter, readJson } from '../http';
import { LobbyStore } from '../lobby/LobbyStore';
import { AdminApi } from './AdminApi';
import type { AdminServerInfo } from '../../../../src/multiplayer/shared/admin';
import type { BotActivityManager } from '../bot/activity/manager';

/** Akses ke Durable Object room (di produksi lewat binding ROOM). */
export interface RoomGateway {
  init(roomId: string, info: { id: string; name: string; capacity: number; ownerUid: string; ownerName: string; timeScale: number; startingCapital?: number }): Promise<void>;
  /** Teruskan permintaan WebSocket ke room beserta identitas yang sudah diverifikasi. */
  connect(roomId: string, req: Request, who: { uid: string; username: string; nonce: string }): Promise<Response>;
  usage(roomId: string): Promise<unknown>;
  /** Beri tahu room ada anggota baru (agar tampil di daftar pemain walau belum pernah masuk). */
  registerMember(roomId: string, who: { uid: string; username: string }): Promise<void>;
  /** Perintah admin ke room (uid admin sudah diverifikasi Worker). */
  admin(roomId: string, method: 'GET' | 'POST', op: string, adminUid: string, body?: unknown): Promise<{ status: number; data: unknown }>;
}

export interface LobbyDeps {
  config: ServerConfig;
  store: LobbyStore;
  rooms: RoomGateway;
  verifyFirebase: (token: string) => Promise<VerifiedUser>;
  fetchUsername: UsernameFetcher;
  now?: () => number;
  /** Info tempat server berjalan untuk panel admin. */
  serverInfo?: () => AdminServerInfo;
  /** Global Bot Activity Manager (hanya server VPS). */
  botActivity?: BotActivityManager | null;
}

interface Authed {
  uid: string;
  username: string;
}

export class LobbyApi {
  private readonly now: () => number;
  private readonly limiter = new RateLimiter(120, 60_000);
  private readonly createLimiter = new RateLimiter(5, 60 * 60_000);
  private readonly joinLimiter = new RateLimiter(20, 60_000);

  readonly admin: AdminApi;

  constructor(private readonly deps: LobbyDeps) {
    this.now = deps.now ?? Date.now;
    this.admin = new AdminApi({ config: deps.config, store: deps.store, rooms: deps.rooms, now: this.now, serverInfo: deps.serverInfo, activity: deps.botActivity ?? null });
  }

  async handle(req: Request): Promise<Response> {
    const origin = req.headers.get('Origin');
    const cors = corsHeaders(origin, this.deps.config.allowedOrigins);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      const res = await this.route(req);
      if (res.status === 101) return res;
      // Respons dari room (Durable Object) punya header tidak bisa diubah → salin dulu.
      const out = new Response(res.body, { status: res.status, statusText: res.statusText, headers: new Headers(res.headers) });
      for (const [k, v] of Object.entries(cors)) out.headers.set(k, v);
      return out;
    } catch (e) {
      if (e instanceof HttpError) return errorResponse(e, cors);
      if (e instanceof AuthError) return errorResponse(new HttpError(401, 'unauthorized', 'Sesi login tidak valid. Silakan masuk lagi.'), cors);
      console.error('lobby_error', e);
      return errorResponse(new HttpError(500, 'server_error', 'Terjadi kesalahan di server.'), cors);
    }
  }

  private async route(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '');
    const m = req.method;

    if (m === 'GET' && path === '/api/health') return json({ ok: true, environment: this.deps.config.environment, protocol: MP_CONFIG.protocolVersion, serverNow: this.now() });
    if (m === 'GET' && path === '/api/time') return json({ serverNow: this.now() });
    if (m === 'POST' && path === '/api/dev/token') return this.devToken(req);
    // Runner bot single player di VPS (SP_BOT_SECRET, bukan login pemain).
    const runner = await this.admin.sp.runner(req, path);
    if (runner) return runner;

    const wsMatch = /^\/api\/rooms\/([a-z0-9]{10})\/ws$/.exec(path);
    if (m === 'GET' && wsMatch) return this.websocket(req, wsMatch[1]!, url);

    const me = await this.authenticate(req);
    if (!this.limiter.allow(me.uid, this.now())) throw new HttpError(429, 'rate_limited', 'Terlalu banyak permintaan. Tunggu sebentar.');

    if (m === 'GET' && path === '/api/me') return this.meInfo(me);
    if (m === 'GET' && path === '/api/rooms') return this.list(me);
    if (m === 'POST' && path === '/api/rooms') return this.create(req, me);
    const joinMatch = /^\/api\/rooms\/([a-z0-9]{10})\/join$/.exec(path);
    if (m === 'POST' && joinMatch) return this.join(req, me, joinMatch[1]!, url);
    // Kontrol admin (docs/multiplayer/ADMIN.md): selain uid di ADMIN_UIDS mendapat 404.
    if (path === '/api/admin' || path.startsWith('/api/admin/')) return this.admin.route(req, me, path, url);
    throw new HttpError(404, 'not_found', 'Alamat API tidak dikenal.');
  }

  // ---------------------------------------------------------------------------

  private async devToken(req: Request): Promise<Response> {
    const { config } = this.deps;
    if (config.authMode !== 'dev' || config.environment !== 'development') throw new HttpError(404, 'not_found', 'Tidak ditemukan.');
    const body = await readJson<{ name: string }>(req);
    try {
      return json({ token: await issueDevToken(String(body.name ?? ''), config.devAuthSecret, this.now()) });
    } catch {
      throw new HttpError(400, 'bad_request', 'Nama dev harus 3–16 huruf/angka/garis bawah.');
    }
  }

  private async authenticate(req: Request): Promise<Authed> {
    const header = req.headers.get('Authorization') ?? '';
    const token = /^Bearer (.+)$/.exec(header)?.[1];
    if (!token) throw new HttpError(401, 'unauthorized', 'Silakan masuk (login) dulu.');
    const { config, store } = this.deps;
    const user = config.authMode === 'dev' ? await verifyDevToken(token, config.devAuthSecret, this.now()) : await this.deps.verifyFirebase(token);
    const now = this.now();
    const profile = await store.getProfile(user.uid);
    if (user.devName) {
      if (!profile || profile.username !== user.devName) await store.upsertProfile(user.uid, user.devName, now);
      return { uid: user.uid, username: user.devName };
    }
    if (profile && now - profile.username_checked_at < USERNAME_TTL_MS) return { uid: user.uid, username: profile.username };
    let username: string | null;
    try {
      username = await this.deps.fetchUsername(user.uid);
    } catch {
      // Firestore sedang bermasalah: pakai nama tersimpan jika ada.
      if (profile) return { uid: user.uid, username: profile.username };
      throw new HttpError(503, 'server_error', 'Profil akun belum bisa dibaca. Coba lagi sebentar.');
    }
    if (!username) throw new HttpError(403, 'no_username', 'Buat username di menu Akun dulu sebelum bermain Multiplayer.');
    await store.upsertProfile(user.uid, username, now);
    return { uid: user.uid, username };
  }

  private async meInfo(me: Authed): Promise<Response> {
    const profile = await this.deps.store.getProfile(me.uid);
    const body: MeResponse = { uid: me.uid, username: me.username, lastRoomId: profile?.last_room_id ?? null, rooms: await this.deps.store.myRoomIds(me.uid) };
    return json(body);
  }

  private async list(me: Authed): Promise<Response> {
    const body: RoomListResponse = { rooms: await this.deps.store.listRooms(me.uid), serverNow: this.now() };
    return json(body);
  }

  private async create(req: Request, me: Authed): Promise<Response> {
    const body = await readJson<CreateRoomRequest>(req);
    const name = normalizeRoomName(String(body.name ?? ''));
    const nameIssue = roomNameProblem(name);
    if (nameIssue) throw new HttpError(400, 'bad_request', nameIssue === 'chars' ? 'Nama room memakai karakter yang tidak diizinkan.' : `Nama room harus ${MP_CONFIG.room.nameMin}–${MP_CONFIG.room.nameMax} karakter.`);
    const password = typeof body.password === 'string' && body.password.length > 0 ? body.password : null;
    if (password !== null && passwordProblem(password)) throw new HttpError(400, 'bad_request', `Password room harus ${MP_CONFIG.room.passwordMin}–${MP_CONFIG.room.passwordMax} karakter.`);
    if (!this.createLimiter.allow(me.uid, this.now())) throw new HttpError(429, 'rate_limited', 'Terlalu sering membuat room. Coba lagi nanti.');
    const capacity = clampCapacity(body.capacity);
    const now = this.now();
    const result = await this.deps.store.createRoom({
      ownerUid: me.uid,
      name,
      passwordHash: password ? await hashPassword(password) : null,
      capacity,
      timeScale: this.deps.config.timeScale,
      now,
      maxActiveRooms: this.deps.config.maxActiveRooms,
    });
    if (!result.ok) {
      if (result.reason === 'too_many_rooms') throw new HttpError(409, 'too_many_rooms', `Satu akun maksimal punya ${MP_CONFIG.room.maxOwnedPerUser} room aktif.`);
      throw new HttpError(503, 'server_room_limit', 'Server sedang penuh (batas jumlah room tercapai). Gabung room yang ada dulu.');
    }
    try {
      await this.deps.rooms.init(result.id, { id: result.id, name, capacity, ownerUid: me.uid, ownerName: me.username, timeScale: this.deps.config.timeScale });
    } catch (e) {
      await this.deps.store.deleteRoomRow(result.id);
      throw e;
    }
    return json({ roomId: result.id }, 201);
  }

  private async join(req: Request, me: Authed, roomId: string, url: URL): Promise<Response> {
    if (!isRoomId(roomId)) throw new HttpError(404, 'not_found', 'Room tidak ditemukan.');
    const now = this.now();
    if (!this.joinLimiter.allow(me.uid, now)) throw new HttpError(429, 'rate_limited', 'Terlalu sering mencoba masuk. Tunggu sebentar.');
    const body = await readJson<JoinRoomRequest>(req);
    const { store } = this.deps;
    const room = await store.getRoom(roomId);
    if (!room || room.status !== 'active') throw new HttpError(404, 'not_found', 'Room tidak ditemukan.');

    if (!(await store.isMember(roomId, me.uid))) {
      if (room.password_hash) {
        if (await store.lockedOut(roomId, me.uid, now)) throw new HttpError(429, 'locked_out', 'Terlalu banyak password salah. Coba lagi 15 menit lagi.');
        const ok = typeof body.password === 'string' && body.password.length <= MP_CONFIG.room.passwordMax && (await verifyPassword(body.password, room.password_hash));
        if (!ok) {
          await store.recordFailure(roomId, me.uid, now);
          throw new HttpError(403, 'wrong_password', 'Password room salah.');
        }
        await store.clearFailures(roomId, me.uid);
      }
      let added = await store.addMember(roomId, me.uid, now);
      if (added === 'full') {
        // Slot bot dilepas agar pemain asli bisa masuk (docs/multiplayer/BOT.md).
        const released = await store.releaseOneBot(roomId, now);
        if (released !== null) {
          added = await store.addMember(roomId, me.uid, now);
          // Bot yang dilepas langsung keluar dari room. Jika gagal, alarm room membersihkannya (slot D1 sudah dilepas).
          await this.deps.rooms.admin(roomId, 'POST', 'bot/remove', 'system', { uid: released }).catch((e) => console.error('bot_release_notify_failed', e));
        }
      }
      if (added === 'full') throw new HttpError(409, 'room_full', 'Room sudah penuh.');
      if (added === 'missing') throw new HttpError(404, 'not_found', 'Room tidak ditemukan.');
      if (added === 'joined') {
        try {
          await this.deps.rooms.registerMember(roomId, { uid: me.uid, username: me.username });
        } catch (e) {
          // Tidak fatal: data pemain dibuat saat pertama kali masuk room.
          console.error('register_member_failed', e);
        }
      }
    }
    await store.setLastRoom(me.uid, roomId, now);
    const ticket = await issueTicket({ uid: me.uid, username: me.username, roomId }, this.deps.config.ticketSecret, now);
    const wsProto = url.protocol === 'https:' ? 'wss:' : 'ws:';
    const body2: JoinRoomResponse = {
      roomId,
      wsUrl: `${wsProto}//${url.host}/api/rooms/${roomId}/ws?ticket=${encodeURIComponent(ticket.token)}`,
      ticketExpiresAt: ticket.exp * 1000,
    };
    return json(body2);
  }

  private async websocket(req: Request, roomId: string, url: URL): Promise<Response> {
    if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') throw new HttpError(426, 'bad_request', 'Butuh koneksi WebSocket.');
    const token = url.searchParams.get('ticket') ?? '';
    const ticket = await verifyTicket(token, roomId, this.deps.config.ticketSecret, this.now());
    return this.deps.rooms.connect(roomId, req, { uid: ticket.uid, username: ticket.username, nonce: ticket.nonce });
  }
}
