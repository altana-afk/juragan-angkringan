/**
 * Logika satu room yang tidak bergantung pada platform: rute HTTP internal (init, anggota, admin, bot),
 * penerimaan WebSocket, dan "alarm" bot. Dipakai oleh dua pembungkus:
 *
 * - `RoomDO` (Cloudflare Durable Object): soket Hibernation API, alarm DO, storage DO.
 * - `NodeRoom` (server VPS, src/node/rooms.ts): soket `ws`, alarm = timer, SQLite per room (better-sqlite3).
 *
 * Pembungkus menyediakan `RoomPlatform`; semua aturan room tetap di sini agar kedua server berperilaku sama.
 */
import { dumpSync, type RoomDump } from '../db/dump';
import type { RoomStorageLike, SqlLike } from '../db/types';
import type { LobbyStore } from '../lobby/LobbyStore';
import type { BotActivityStore } from '../bot/activity/registry';
import type { BotPersona } from '../bot/persona';
import {
  addBot,
  botInfo,
  clearManagedSession,
  deleteBot,
  endManagedSession,
  extendManagedSession,
  globalSessionOf,
  hasBots,
  kickBot,
  listBots,
  managedOutbox,
  managedSessions,
  removeBot,
  runBots,
  setBotPaused,
  startManagedSession,
  updateBotPersona,
  type ManagedRun,
  type ManagedStart,
} from './BotRunner';
import { isBotUid, RoomAdmin } from './RoomAdmin';
import { RoomCore, type RoomConn, type RoomInit } from './RoomCore';
import { DEFAULT_WRITE_BUDGET, parseWriteBudget, WriteMeter, type WriteBudget } from './WriteMeter';

export interface RoomPlatform {
  /** Penyimpanan SQL milik room ini. */
  storage: RoomStorageLike;
  /** Database global (lobby). */
  lobby: () => LobbyStore;
  /** Semua koneksi WebSocket room yang masih terbuka. */
  sockets(): RoomConn[];
  getAlarm(): Promise<number | null>;
  setAlarm(at: number): Promise<void>;
  /** Hapus permanen seluruh data room (soket sudah ditutup sebelumnya). */
  deleteAll(): Promise<void>;
  /** Variabel lingkungan untuk jatah tulis bot (BOT_DAILY_WRITES, ROOM_WRITE_GUARD). */
  env: Record<string, string | undefined>;
  /** Jatah tulis bot bila env tidak diisi; null = tanpa batas (VPS). Default: kuota gratis Cloudflare. */
  defaultWriteBudget?: WriteBudget | null;
  /**
   * Global Bot Activity Manager (VPS). Ada → mode terkelola: room tidak memulai sesi bot sendiri, hanya menjalankan
   * sesi yang dikunci scheduler pusat (lease di lobby). Tidak ada → perilaku lama (jadwal per room, Cloudflare).
   */
  activity?: { store: BotActivityStore; leaseMs: number } | null;
}

export interface SocketIdentity {
  uid: string;
  username: string;
}

export class RoomHost {
  readonly core: RoomCore;
  private readonly admin: RoomAdmin;
  private pending: Promise<unknown>[] = [];
  private readonly meter: WriteMeter;
  /** null = bot tidak dibatasi jumlah tulisan (VPS). */
  private readonly budget: WriteBudget | null;
  /** Cache uid bot yang punya slot di database lobby (dibaca tiap 5 menit, bukan tiap alarm). */
  private assignedCache: { at: number; uids: Set<string> } | null = null;

  constructor(private readonly p: RoomPlatform) {
    this.meter = new WriteMeter(p.storage);
    this.budget = parseWriteBudget(p.env, p.defaultWriteBudget === undefined ? DEFAULT_WRITE_BUDGET : p.defaultWriteBudget);
    const storage = this.meter.storage;
    this.core = new RoomCore(storage, () => p.sockets(), Date.now, {
      onOnlineChange: (online) => {
        const roomId = this.core.roomInfo().id;
        if (!roomId) return;
        this.pending.push(
          p
            .lobby()
            .setOnline(roomId, online, Date.now())
            .catch((e) => console.error('online_update_failed', e)),
        );
      },
    });
    this.admin = new RoomAdmin(this.core, storage);
  }

  private sqlStore(): SqlLike {
    return this.meter.storage.sql;
  }

  get managed(): boolean {
    return !!this.p.activity;
  }

  // ---------------------------------------------------------------------------------- Global Bot Activity Manager

  /** Eksekutor: buat bot online dengan sesi global yang sudah dikunci scheduler. */
  async startBotSession(uid: string, sessionId: string, hardEnd: number): Promise<ManagedStart> {
    if (!this.core.isInitialized()) return { ok: false, code: 'not_in_room' };
    const now = Date.now();
    const res = this.meter.asBot(() => startManagedSession(this.core, this.sqlStore(), uid, sessionId, hardEnd, now));
    if (res.ok) {
      // Tindakan pertama segera (next_tick = sekarang).
      const cur = await this.p.getAlarm();
      if (cur === null || cur > now + 1000) await this.p.setAlarm(now + 1000);
    }
    await this.settle();
    return res;
  }

  /** Eksekutor: buat bot offline (sesi ini saja; '*' = sesi apa pun). Pelepasan kunci global oleh pemanggil. */
  async endBotSession(uid: string, sessionId: string): Promise<boolean> {
    if (!this.core.isInitialized()) return false;
    const res = this.meter.asBot(() => endManagedSession(this.core, this.sqlStore(), uid, sessionId));
    await this.settle();
    return res;
  }

  extendBotSession(uid: string, sessionId: string, hardEnd: number): boolean {
    return this.core.isInitialized() && extendManagedSession(this.sqlStore(), uid, sessionId, hardEnd);
  }

  botInfo(uid: string): { persona: BotPersona; paused: boolean } | null {
    return this.core.isInitialized() ? botInfo(this.sqlStore(), uid) : null;
  }

  managedSessions(): { uid: string; sessionId: string | null; online: boolean }[] {
    return this.core.isInitialized() ? managedSessions(this.sqlStore(), Date.now()) : [];
  }

  /**
   * Lepas di registry semua sesi yang sudah berakhir di room ini (outbox: batas sesi, larangan, jeda, arsip, kick,
   * bot dikeluarkan). Gagal menulis registry → dicoba lagi di alarm berikutnya (lease tetap menjaga keamanan).
   */
  async flushBotOutbox(extra: string[] = []): Promise<void> {
    const act = this.p.activity;
    if (!act || !this.core.isInitialized()) return;
    const now = Date.now();
    const items = [...managedOutbox(this.sqlStore()), ...extra.map((sessionId) => ({ uid: '', sessionId }))];
    for (const it of items) {
      try {
        await act.store.release(it.sessionId, now, 'room_ended', now);
        if (it.uid) clearManagedSession(this.sqlStore(), it.uid, it.sessionId);
      } catch (e) {
        console.error('bot_release_failed', it.sessionId, e);
      }
    }
  }

  /** Perpanjang lease bot yang masih online; lease yang hilang → bot keluar dari room. */
  private async renewLeases(sessions: Map<string, { sessionId: string; expiresAt: number }>, now: number): Promise<void> {
    const act = this.p.activity!;
    const roomId = this.core.roomInfo().id;
    for (const m of managedSessions(this.sqlStore(), now)) {
      if (!m.online || !m.sessionId) continue;
      const reg = sessions.get(m.uid);
      if (reg && reg.sessionId === m.sessionId && reg.expiresAt - now > (act.leaseMs * 2) / 3) continue;
      const row = await act.store.renew(m.sessionId, `room:${roomId}`, now, act.leaseMs);
      if (!row) this.meter.asBot(() => endManagedSession(this.core, this.sqlStore(), m.uid, m.sessionId!));
    }
  }

  /**
   * Pastikan alarm bot terjadwal bila room punya bot. Alarm bisa hilang setelah room diarsipkan lalu dipulihkan,
   * pemulihan titik-waktu, atau alarm yang gagal berulang kali; tanpa ini bot berhenti selamanya.
   */
  async ensureBotAlarm(): Promise<void> {
    if (!this.core.isInitialized() || this.core.isArchived() || !hasBots(this.sqlStore())) return;
    if ((await this.p.getAlarm()) === null) await this.p.setAlarm(Date.now() + 1000);
  }

  /** Tunggu tulisan ke database lobby yang dipicu event room (status online). */
  async settle(): Promise<void> {
    if (this.pending.length) await Promise.allSettled(this.pending.splice(0));
  }

  /** Rute internal selain `/connect` dan `/admin/rewind` (keduanya khusus platform). */
  async handle(req: Request, url: URL): Promise<Response> {
    if (req.method === 'POST' && url.pathname === '/init') {
      const info = (await req.json()) as RoomInit;
      return Response.json(this.core.init(info));
    }
    if (req.method === 'POST' && url.pathname === '/member') {
      const body = (await req.json()) as { uid: string; username: string };
      return Response.json(this.core.registerMember(body.uid, body.username));
    }
    if (req.method === 'GET' && url.pathname === '/usage') {
      return Response.json({ room: this.core.roomInfo(), online: this.core.onlineCount(), worldNow: this.core.worldNow(), usage: this.core.usageReport(14) });
    }
    if (req.method === 'GET' && url.pathname === '/export') {
      // Pindah server (lobby → MigrationApi). Dibaca sekaligus tanpa jeda → snapshot konsisten.
      if (!this.core.isInitialized()) return new Response('room_missing', { status: 404 });
      const raw = this.p.storage.sql;
      const dump = dumpSync((q) => raw.exec<Record<string, unknown>>(q).toArray());
      const body: RoomDump = { ...dump, alarm: await this.p.getAlarm() };
      return Response.json(body, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (req.method === 'GET' && url.pathname === '/ban') {
      const ban = this.core.isInitialized() ? this.core.banOf(url.searchParams.get('uid') ?? '') : null;
      return Response.json({ ban, archived: this.core.isArchived() });
    }
    if (url.pathname.startsWith('/admin/')) {
      const res = await this.adminRoute(req, url);
      await this.settle();
      return res;
    }
    return new Response('not found', { status: 404 });
  }

  /**
   * Periksa permintaan WebSocket (identitas sudah diverifikasi lobby, dikirim lewat header X-MP-*).
   * Mengembalikan identitas bila boleh masuk, atau Response penolakan.
   */
  admitSocket(headers: Headers): SocketIdentity | Response {
    if (headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('expected websocket', { status: 426 });
    const uid = headers.get('X-MP-Uid') ?? '';
    const username = headers.get('X-MP-Username') ?? '';
    const nonce = headers.get('X-MP-Nonce') ?? '';
    if (!uid || !username || !nonce) return new Response('missing identity', { status: 400 });
    const admitted = this.core.admit(nonce, uid);
    if (admitted !== 'ok') return new Response(admitted, { status: admitted === 'room_missing' ? 404 : 403 });
    return { uid, username };
  }

  /** Soket sudah diterima platform → daftarkan ke room. */
  async socketAccepted(conn: RoomConn, who: SocketIdentity): Promise<void> {
    this.core.accept(conn, who);
    await this.ensureBotAlarm();
    await this.settle();
  }

  async socketMessage(conn: RoomConn, message: string | ArrayBuffer): Promise<void> {
    this.core.message(conn, message);
    await this.settle();
  }

  async socketClosed(conn: RoomConn): Promise<void> {
    this.core.closed(conn);
    await this.settle();
  }

  /** Perintah admin dari lobby (uid admin sudah diverifikasi di sana, dikirim lewat X-MP-Admin). */
  private async adminRoute(req: Request, url: URL): Promise<Response> {
    const adminUid = req.headers.get('X-MP-Admin') ?? '';
    if (!adminUid) return new Response('missing admin', { status: 400 });
    if (url.pathname === '/admin/purge') {
      // Hapus permanen seluruh data room (dipanggil setelah 7 hari diarsipkan).
      for (const ws of this.p.sockets()) {
        try {
          ws.close(4010, 'room_closed');
        } catch {
          /* abaikan */
        }
      }
      await this.p.deleteAll();
      return Response.json({ ok: true });
    }
    if (url.pathname === '/admin/rewind') return Response.json({ ok: false, error: 'unsupported' }, { status: 501 });
    if (!this.core.isInitialized()) return new Response('room_missing', { status: 404 });
    const body = req.method === 'POST' ? ((await req.json().catch(() => ({}))) as Record<string, unknown>) : {};
    const path = url.pathname.slice('/admin/'.length);
    if (req.method === 'GET' && path === 'players') return Response.json(this.admin.players());
    if (req.method === 'GET' && path === 'events') return Response.json(this.admin.events());
    if (req.method === 'POST' && path === 'events') return Response.json(this.admin.eventAction(adminUid, body));
    if (req.method === 'POST' && path === 'archive') {
      const res = this.admin.archive(adminUid);
      if (this.managed) {
        // Room ditutup: bot terkelola keluar sekarang & kunci globalnya dilepas (tidak menunggu alarm).
        this.meter.asBot(() => runBots(this.core, this.sqlStore(), Date.now(), () => true, () => true, { valid: null, orphaned: [], renewEveryMs: 60_000 }));
        await this.flushBotOutbox();
      }
      return Response.json(res);
    }
    if (req.method === 'POST' && path === 'restore') {
      this.admin.restore(adminUid);
      await this.ensureBotAlarm();
      return Response.json({ ok: true });
    }
    // Bot (docs/multiplayer/BOT.md). Slot di database lobby sudah dipastikan sebelum operasi ini dipanggil.
    if (req.method === 'GET' && path === 'bots') {
      await this.ensureBotAlarm();
      const u = this.meter.snapshot();
      return Response.json({
        bots: listBots(this.sqlStore(), Date.now()),
        budget: { botWrites: u.bot, limit: this.fin(this.budget?.botDaily), roomWrites: u.total, guard: this.fin(this.budget?.roomGuard), exhausted: !this.botBudgetOk() },
      });
    }
    if (req.method === 'POST' && path.startsWith('bot/')) this.assignedCache = null;
    if (req.method === 'POST' && path === 'bot/add') {
      const b = body as { uid?: unknown; username?: unknown; seed?: unknown; startingCapital?: unknown; template?: unknown; persona?: unknown };
      if (typeof b.uid !== 'string' || typeof b.username !== 'string' || typeof b.seed !== 'number') return Response.json({ ok: false, code: 'bad_request' }, { status: 400 });
      const capital = typeof b.startingCapital === 'number' && Number.isInteger(b.startingCapital) && b.startingCapital >= 0 ? b.startingCapital : undefined;
      const persona = addBot(this.core, this.sqlStore(), { uid: b.uid, username: b.username, seed: b.seed, startingCapital: capital, template: typeof b.template === 'string' ? b.template : undefined, persona: b.persona && typeof b.persona === 'object' ? (b.persona as Record<string, unknown>) : undefined }, Date.now());
      // Alarm segera: runBots akan menjadwalkan sesi berikutnya.
      await this.p.setAlarm(Date.now() + 1000);
      return Response.json({ ok: true, persona });
    }
    if (req.method === 'POST' && path === 'bot/remove') {
      const b = body as { uid?: unknown };
      if (typeof b.uid !== 'string') return Response.json({ ok: false, code: 'bad_request' }, { status: 400 });
      const held = globalSessionOf(this.sqlStore(), b.uid);
      const ok = removeBot(this.core, this.sqlStore(), b.uid, Date.now());
      await this.flushBotOutbox(held ? [held] : []);
      return Response.json({ ok });
    }
    if (req.method === 'POST' && path === 'bot/delete') {
      // Hapus bot dari room: keluar (bila masih bot aktif), progres direset, lalu baris pemain & dompetnya dihapus.
      const b = body as { uid?: unknown };
      if (typeof b.uid !== 'string' || !isBotUid(b.uid)) return Response.json({ ok: false, code: 'bad_request' }, { status: 400 });
      const uid = b.uid;
      const held = globalSessionOf(this.sqlStore(), uid);
      const ok = deleteBot(this.core, this.sqlStore(), uid, Date.now(), () => this.admin.act(adminUid, uid, { action: 'reset' }));
      await this.flushBotOutbox(held ? [held] : []);
      return Response.json({ ok });
    }
    if (req.method === 'POST' && path === 'bot/pause') {
      const b = body as { uid?: unknown; paused?: unknown };
      if (typeof b.uid !== 'string' || typeof b.paused !== 'boolean') return Response.json({ ok: false, code: 'bad_request' }, { status: 400 });
      const ok = setBotPaused(this.core, this.sqlStore(), b.uid, b.paused, Date.now());
      if (ok && b.paused) await this.flushBotOutbox();
      if (ok && !b.paused && !this.managed) await this.p.setAlarm(Date.now() + 1000);
      return Response.json({ ok });
    }
    if (req.method === 'POST' && path === 'bot/persona') {
      const b = body as { uid?: unknown; patch?: unknown };
      if (typeof b.uid !== 'string' || !b.patch || typeof b.patch !== 'object') return Response.json({ ok: false, code: 'bad_request' }, { status: 400 });
      const res = updateBotPersona(this.sqlStore(), b.uid, b.patch as Record<string, unknown>, Date.now());
      // Jadwal sesi bisa berubah → alarm dihitung ulang segera.
      if (res.ok) await this.p.setAlarm(Date.now() + 1000);
      return Response.json(res);
    }
    const player = /^player\/([A-Za-z0-9_-]{1,128})$/.exec(path);
    if (player) {
      const uid = player[1]!;
      if (req.method === 'GET') {
        const detail = this.admin.player(uid);
        return detail ? Response.json(detail) : new Response('no_player', { status: 404 });
      }
      const result = this.admin.act(adminUid, uid, body);
      // Bot tidak punya soket, jadi `disconnect` tidak menyentuhnya: akhiri sesinya di sini (larangan dicek runner).
      if (result.ok && body.action === 'kick') {
        kickBot(this.core, this.sqlStore(), uid);
        await this.flushBotOutbox();
      }
      return Response.json(result);
    }
    return new Response('not found', { status: 404 });
  }

  private botBudgetOk(): boolean {
    return this.budget === null || this.meter.botAllowed(this.budget);
  }

  /** Batas tak hingga dikirim ke panel admin sebagai null (JSON tidak punya Infinity). */
  private fin(n: number | undefined): number | null {
    return n === undefined || !Number.isFinite(n) ? null : n;
  }

  /** Alarm: menjalankan bot yang sudah waktunya (sesi online / tindakan) lalu menjadwalkan alarm berikutnya. */
  async alarm(): Promise<void> {
    if (!this.core.isInitialized()) return;
    const now = Date.now();
    const roomId = this.core.roomInfo().id;
    // Gagal membaca database lobby (gangguan sementara / kuota) tidak boleh membuat bot terhapus: anggap semua masih punya slot.
    let isAssigned: (uid: string) => boolean = () => true;
    try {
      if (!this.assignedCache || now - this.assignedCache.at > 5 * 60_000) {
        this.assignedCache = { at: now, uids: await this.p.lobby().assignedBotUids(roomId) };
      }
      const assigned = this.assignedCache.uids;
      isAssigned = (uid) => assigned.has(uid);
    } catch (e) {
      console.error('bot_slots_read_failed', e);
    }
    let next: number | null;
    // Mode terkelola: hanya sesi dengan lease sah di registry yang boleh tetap online.
    const act = this.p.activity;
    let managed: ManagedRun | null = null;
    let regSessions = new Map<string, { sessionId: string; expiresAt: number }>();
    if (act) {
      let valid: ManagedRun['valid'] = null;
      try {
        const list = await act.store.sessionsInRoom(roomId);
        regSessions = new Map(list.map((x) => [x.uid, { sessionId: x.sessionId, expiresAt: x.expiresAt }]));
        valid = (uid, sid) => {
          const r = regSessions.get(uid);
          return !!r && r.sessionId === sid && r.expiresAt > now;
        };
      } catch (e) {
        // Registry tidak terbaca sementara: jangan memutus sesi yang mungkin masih sah (lease tetap berlaku).
        console.error('bot_registry_read_failed', e);
      }
      managed = { valid, orphaned: [], renewEveryMs: Math.max(60_000, Math.floor(act.leaseMs / 3)) };
    }
    try {
      next = this.meter.asBot(() => runBots(this.core, this.sqlStore(), now, isAssigned, () => this.botBudgetOk(), managed));
    } catch (e) {
      // Alarm yang terus melempar error dihentikan Cloudflare setelah beberapa kali coba; jadwalkan ulang sendiri.
      console.error('bot_run_failed', e);
      next = now + 5 * 60_000;
    }
    if (act && managed) {
      try {
        await this.flushBotOutbox(managed.orphaned);
        if (managed.valid) await this.renewLeases(regSessions, now);
      } catch (e) {
        console.error('bot_lease_sync_failed', e);
      }
    }
    try {
      this.meter.save();
    } catch (e) {
      console.error('write_meter_save_failed', e);
    }
    if (next !== null) await this.p.setAlarm(Math.max(next, now + 1000));
    await this.settle();
  }
}
