/**
 * Durable Object "RoomDO": satu instance = satu room (ID dari nama room → idFromName(roomId)).
 *
 * - WebSocket memakai Hibernation API: room boleh "tidur" saat sepi tanpa memutus pemain,
 *   dan durasi tidur tidak dihitung biaya.
 * - Heartbeat dijawab otomatis lewat setWebSocketAutoResponse (tidak membangunkan room).
 * - Data room disimpan di SQLite milik objek ini (ctx.storage.sql), jadi tetap ada walaupun
 *   semua pemain offline, room hibernasi, atau server di-restart.
 *
 * Objek ini hanya bisa dihubungi lewat Worker (binding ROOM), bukan langsung dari internet.
 */
import { DurableObject } from 'cloudflare:workers';
import { MP_CONFIG } from '../../../../src/multiplayer/shared/config';
import type { RoomStorageLike, SqlLike } from '../db/types';
import { LobbyStore } from '../lobby/LobbyStore';
import type { Env } from '../env';
import { isBotUid, RoomAdmin } from './RoomAdmin';
import { RoomCore, type ConnState, type RoomConn, type RoomInit } from './RoomCore';
import { parseWriteBudget, WriteMeter, type WriteBudget } from './WriteMeter';
import { addBot, deleteBot, hasBots, kickBot, listBots, removeBot, runBots, setBotPaused, updateBotPersona } from './BotRunner';

function wrap(ws: WebSocket): RoomConn {
  return {
    send: (text) => ws.send(text),
    close: (code, reason) => ws.close(code, reason),
    getState: () => (ws.deserializeAttachment() as ConnState | null) ?? null,
    setState: (state) => ws.serializeAttachment(state),
  };
}

export class RoomDO extends DurableObject<Env> {
  private readonly core: RoomCore;
  private readonly admin: RoomAdmin;
  private pending: Promise<unknown>[] = [];
  private readonly meter: WriteMeter;
  private readonly budget: WriteBudget;
  /** Cache uid bot yang punya slot di D1 (dibaca tiap 5 menit, bukan tiap alarm). */
  private assignedCache: { at: number; uids: Set<string> } | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.meter = new WriteMeter(ctx.storage as unknown as RoomStorageLike);
    this.budget = parseWriteBudget(env as unknown as Record<string, string | undefined>);
    const storage = this.meter.storage;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(MP_CONFIG.net.heartbeatRequest, MP_CONFIG.net.heartbeatResponse));
    this.core = new RoomCore(storage, () => ctx.getWebSockets().map(wrap), Date.now, {
      onOnlineChange: (online) => {
        const roomId = this.core.roomInfo().id;
        if (!roomId) return;
        this.pending.push(new LobbyStore(env.DB).setOnline(roomId, online, Date.now()).catch((e) => console.error('online_update_failed', e)));
      },
    });
    this.admin = new RoomAdmin(this.core, storage);
  }

  private sqlStore(): SqlLike {
    return this.meter.storage.sql;
  }

  /**
   * Pastikan alarm bot terjadwal bila room punya bot. Alarm bisa hilang setelah room diarsipkan lalu dipulihkan,
   * pemulihan titik-waktu, atau alarm yang gagal berulang kali; tanpa ini bot berhenti selamanya.
   */
  private async ensureBotAlarm(): Promise<void> {
    if (!this.core.isInitialized() || this.core.isArchived() || !hasBots(this.sqlStore())) return;
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + 1000);
  }

  private async settle(): Promise<void> {
    if (this.pending.length) await Promise.allSettled(this.pending.splice(0));
  }

  override async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (req.method === 'POST' && url.pathname === '/init') {
      const info = (await req.json()) as RoomInit;
      const result = this.core.init(info);
      return Response.json(result);
    }
    if (req.method === 'POST' && url.pathname === '/member') {
      const body = (await req.json()) as { uid: string; username: string };
      return Response.json(this.core.registerMember(body.uid, body.username));
    }
    if (req.method === 'GET' && url.pathname === '/usage') {
      return Response.json({ room: this.core.roomInfo(), online: this.core.onlineCount(), worldNow: this.core.worldNow(), usage: this.core.usageReport(14) });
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
    if (url.pathname === '/connect') {
      if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('expected websocket', { status: 426 });
      const uid = req.headers.get('X-MP-Uid') ?? '';
      const username = req.headers.get('X-MP-Username') ?? '';
      const nonce = req.headers.get('X-MP-Nonce') ?? '';
      if (!uid || !username || !nonce) return new Response('missing identity', { status: 400 });
      const admitted = this.core.admit(nonce, uid);
      if (admitted !== 'ok') return new Response(admitted, { status: admitted === 'room_missing' ? 404 : 403 });
      const pair = new WebSocketPair();
      const [client, server] = [pair[0], pair[1]];
      this.ctx.acceptWebSocket(server);
      this.core.accept(wrap(server), { uid, username });
      await this.ensureBotAlarm();
      await this.settle();
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('not found', { status: 404 });
  }

  /** Perintah admin dari Worker (uid admin sudah diverifikasi di sana, dikirim lewat X-MP-Admin). */
  private async adminRoute(req: Request, url: URL): Promise<Response> {
    const adminUid = req.headers.get('X-MP-Admin') ?? '';
    if (!adminUid) return new Response('missing admin', { status: 400 });
    if (url.pathname === '/admin/purge') {
      // Hapus permanen seluruh data room (dipanggil setelah 7 hari diarsipkan).
      for (const ws of this.ctx.getWebSockets()) {
        try {
          ws.close(4010, 'room_closed');
        } catch {
          /* abaikan */
        }
      }
      await this.ctx.storage.deleteAll();
      return Response.json({ ok: true });
    }
    if (url.pathname === '/admin/rewind') {
      // Pemulihan titik-waktu (PITR) database room — maks. 30 hari ke belakang (fitur Durable Object SQLite).
      // Bookmark sekarang dikembalikan agar pemulihan bisa dibatalkan (pulihkan ke bookmark itu).
      const body = (await req.json().catch(() => ({}))) as { at?: unknown };
      const at = Number(body.at);
      if (!Number.isFinite(at) || at > Date.now() || at < Date.now() - 30 * 24 * 3600_000) return Response.json({ ok: false, error: 'bad_time' }, { status: 400 });
      const storage = this.ctx.storage as unknown as {
        getCurrentBookmark?: () => Promise<string>;
        getBookmarkForTime?: (t: number) => Promise<string>;
        onNextSessionRestoreBookmark?: (b: string) => Promise<string>;
      };
      if (!storage.getBookmarkForTime || !storage.onNextSessionRestoreBookmark || !storage.getCurrentBookmark) {
        return Response.json({ ok: false, error: 'unsupported' }, { status: 501 });
      }
      try {
        const undo = await storage.getCurrentBookmark();
        const target = await storage.getBookmarkForTime(at);
        await storage.onNextSessionRestoreBookmark(target);
        for (const ws of this.ctx.getWebSockets()) {
          try {
            ws.close(4011, 'room_restored');
          } catch {
            /* abaikan */
          }
        }
        // Mulai ulang objek → database dipulihkan saat bangun berikutnya.
        setTimeout(() => this.ctx.abort('pitr_restore'), 50);
        return Response.json({ ok: true, undoBookmark: undo });
      } catch (e) {
        console.error('pitr_failed', e);
        return Response.json({ ok: false, error: 'failed' }, { status: 500 });
      }
    }
    if (!this.core.isInitialized()) return new Response('room_missing', { status: 404 });
    const body = req.method === 'POST' ? ((await req.json().catch(() => ({}))) as Record<string, unknown>) : {};
    const path = url.pathname.slice('/admin/'.length);
    if (req.method === 'GET' && path === 'players') return Response.json(this.admin.players());
    if (req.method === 'GET' && path === 'events') return Response.json(this.admin.events());
    if (req.method === 'POST' && path === 'events') return Response.json(this.admin.eventAction(adminUid, body));
    if (req.method === 'POST' && path === 'archive') return Response.json(this.admin.archive(adminUid));
    if (req.method === 'POST' && path === 'restore') {
      this.admin.restore(adminUid);
      await this.ensureBotAlarm();
      return Response.json({ ok: true });
    }
    // Bot (docs/multiplayer/BOT.md). Slot D1 sudah dipastikan Worker sebelum operasi ini dipanggil.
    if (req.method === 'GET' && path === 'bots') {
      await this.ensureBotAlarm();
      const u = this.meter.snapshot();
      return Response.json({
        bots: listBots(this.sqlStore(), Date.now()),
        budget: { botWrites: u.bot, limit: this.budget.botDaily, roomWrites: u.total, guard: this.budget.roomGuard, exhausted: !this.meter.botAllowed(this.budget) },
      });
    }
    if (req.method === 'POST' && path.startsWith('bot/')) this.assignedCache = null;
    if (req.method === 'POST' && path === 'bot/add') {
      const b = body as { uid?: unknown; username?: unknown; seed?: unknown; startingCapital?: unknown; template?: unknown; persona?: unknown };
      if (typeof b.uid !== 'string' || typeof b.username !== 'string' || typeof b.seed !== 'number') return Response.json({ ok: false, code: 'bad_request' }, { status: 400 });
      const capital = typeof b.startingCapital === 'number' && Number.isInteger(b.startingCapital) && b.startingCapital >= 0 ? b.startingCapital : undefined;
      const persona = addBot(this.core, this.sqlStore(), { uid: b.uid, username: b.username, seed: b.seed, startingCapital: capital, template: typeof b.template === 'string' ? b.template : undefined, persona: b.persona && typeof b.persona === 'object' ? (b.persona as Record<string, unknown>) : undefined }, Date.now());
      // Alarm segera: runBots akan menjadwalkan sesi berikutnya.
      await this.ctx.storage.setAlarm(Date.now() + 1000);
      return Response.json({ ok: true, persona });
    }
    if (req.method === 'POST' && path === 'bot/remove') {
      const b = body as { uid?: unknown };
      if (typeof b.uid !== 'string') return Response.json({ ok: false, code: 'bad_request' }, { status: 400 });
      return Response.json({ ok: removeBot(this.core, this.sqlStore(), b.uid, Date.now()) });
    }
    if (req.method === 'POST' && path === 'bot/delete') {
      // Hapus bot dari room: keluar (bila masih bot aktif), progres direset, lalu baris pemain & dompetnya dihapus.
      const b = body as { uid?: unknown };
      if (typeof b.uid !== 'string' || !isBotUid(b.uid)) return Response.json({ ok: false, code: 'bad_request' }, { status: 400 });
      const uid = b.uid;
      return Response.json({ ok: deleteBot(this.core, this.sqlStore(), uid, Date.now(), () => this.admin.act(adminUid, uid, { action: 'reset' })) });
    }
    if (req.method === 'POST' && path === 'bot/pause') {
      const b = body as { uid?: unknown; paused?: unknown };
      if (typeof b.uid !== 'string' || typeof b.paused !== 'boolean') return Response.json({ ok: false, code: 'bad_request' }, { status: 400 });
      const ok = setBotPaused(this.core, this.sqlStore(), b.uid, b.paused, Date.now());
      if (ok && !b.paused) await this.ctx.storage.setAlarm(Date.now() + 1000);
      return Response.json({ ok });
    }
    if (req.method === 'POST' && path === 'bot/persona') {
      const b = body as { uid?: unknown; patch?: unknown };
      if (typeof b.uid !== 'string' || !b.patch || typeof b.patch !== 'object') return Response.json({ ok: false, code: 'bad_request' }, { status: 400 });
      const res = updateBotPersona(this.sqlStore(), b.uid, b.patch as Record<string, unknown>, Date.now());
      // Jadwal sesi bisa berubah → alarm dihitung ulang segera.
      if (res.ok) await this.ctx.storage.setAlarm(Date.now() + 1000);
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
      if (result.ok && body.action === 'kick') kickBot(this.core, this.sqlStore(), uid);
      return Response.json(result);
    }
    return new Response('not found', { status: 404 });
  }

  /** Alarm: menjalankan bot yang sudah waktunya (sesi online / tindakan) lalu menjadwalkan alarm berikutnya. */
  override async alarm(): Promise<void> {
    if (!this.core.isInitialized()) return;
    const now = Date.now();
    const roomId = this.core.roomInfo().id;
    // Gagal membaca D1 (gangguan sementara / kuota) tidak boleh membuat bot terhapus: anggap semua masih punya slot.
    let isAssigned: (uid: string) => boolean = () => true;
    try {
      if (!this.assignedCache || now - this.assignedCache.at > 5 * 60_000) {
        this.assignedCache = { at: now, uids: await new LobbyStore(this.env.DB).assignedBotUids(roomId) };
      }
      const assigned = this.assignedCache.uids;
      isAssigned = (uid) => assigned.has(uid);
    } catch (e) {
      console.error('bot_slots_read_failed', e);
    }
    let next: number | null;
    try {
      next = this.meter.asBot(() => runBots(this.core, this.sqlStore(), now, isAssigned, () => this.meter.botAllowed(this.budget)));
    } catch (e) {
      // Alarm yang terus melempar error dihentikan Cloudflare setelah beberapa kali coba; jadwalkan ulang sendiri.
      console.error('bot_run_failed', e);
      next = now + 5 * 60_000;
    }
    try {
      this.meter.save();
    } catch (e) {
      console.error('write_meter_save_failed', e);
    }
    if (next !== null) await this.ctx.storage.setAlarm(Math.max(next, now + 1000));
    await this.settle();
  }

  override async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    this.core.message(wrap(ws), message);
    await this.settle();
  }

  override async webSocketClose(ws: WebSocket, code: number, reason: string): Promise<void> {
    this.core.closed(wrap(ws));
    try {
      ws.serializeAttachment(null);
    } catch {
      /* sudah tertutup */
    }
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, reason);
    } catch {
      /* sudah tertutup */
    }
    await this.settle();
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    this.core.closed(wrap(ws));
    try {
      ws.serializeAttachment(null);
    } catch {
      /* abaikan */
    }
    await this.settle();
  }
}
