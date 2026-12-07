/**
 * Durable Object "RoomDO": satu instance = satu room (ID dari nama room → idFromName(roomId)).
 *
 * - WebSocket memakai Hibernation API: room boleh "tidur" saat sepi tanpa memutus pemain,
 *   dan durasi tidur tidak dihitung biaya.
 * - Heartbeat dijawab otomatis lewat setWebSocketAutoResponse (tidak membangunkan room).
 * - Data room disimpan di SQLite milik objek ini (ctx.storage.sql), jadi tetap ada walaupun
 *   semua pemain offline, room hibernasi, atau server di-restart.
 *
 * Logika room ada di RoomHost (dipakai juga server Node/VPS); file ini hanya pembungkus Cloudflare.
 * Objek ini hanya bisa dihubungi lewat Worker (binding ROOM), bukan langsung dari internet.
 */
import { DurableObject } from 'cloudflare:workers';
import { MP_CONFIG } from '../../../../src/multiplayer/shared/config';
import type { RoomStorageLike } from '../db/types';
import { LobbyStore } from '../lobby/LobbyStore';
import type { Env } from '../env';
import type { ConnState, RoomConn } from './RoomCore';
import { RoomHost } from './RoomHost';

function wrap(ws: WebSocket): RoomConn {
  return {
    send: (text) => ws.send(text),
    close: (code, reason) => ws.close(code, reason),
    getState: () => (ws.deserializeAttachment() as ConnState | null) ?? null,
    setState: (state) => ws.serializeAttachment(state),
  };
}

export class RoomDO extends DurableObject<Env> {
  private readonly host: RoomHost;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(MP_CONFIG.net.heartbeatRequest, MP_CONFIG.net.heartbeatResponse));
    this.host = new RoomHost({
      storage: ctx.storage as unknown as RoomStorageLike,
      lobby: () => new LobbyStore(env.DB),
      sockets: () => ctx.getWebSockets().map(wrap),
      getAlarm: () => ctx.storage.getAlarm(),
      setAlarm: (at) => ctx.storage.setAlarm(at),
      deleteAll: () => ctx.storage.deleteAll(),
      env: env as unknown as Record<string, string | undefined>,
    });
  }

  override async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/connect') {
      const who = this.host.admitSocket(req.headers);
      if (who instanceof Response) return who;
      const pair = new WebSocketPair();
      const [client, server] = [pair[0], pair[1]];
      this.ctx.acceptWebSocket(server);
      await this.host.socketAccepted(wrap(server), who);
      return new Response(null, { status: 101, webSocket: client });
    }
    if (url.pathname === '/admin/rewind') {
      if (!req.headers.get('X-MP-Admin')) return new Response('missing admin', { status: 400 });
      const res = await this.rewind(req);
      await this.host.settle();
      return res;
    }
    return this.host.handle(req, url);
  }

  /**
   * Pemulihan titik-waktu (PITR) database room — maks. 30 hari ke belakang (fitur Durable Object SQLite).
   * Bookmark sekarang dikembalikan agar pemulihan bisa dibatalkan (pulihkan ke bookmark itu).
   */
  private async rewind(req: Request): Promise<Response> {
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

  override async alarm(): Promise<void> {
    await this.host.alarm();
  }

  override async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    await this.host.socketMessage(wrap(ws), message);
  }

  override async webSocketClose(ws: WebSocket, code: number, reason: string): Promise<void> {
    this.host.core.closed(wrap(ws));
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
    await this.host.settle();
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    this.host.core.closed(wrap(ws));
    try {
      ws.serializeAttachment(null);
    } catch {
      /* abaikan */
    }
    await this.host.settle();
  }
}
