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
import type { RoomStorageLike } from '../db/types';
import { LobbyStore } from '../lobby/LobbyStore';
import type { Env } from '../env';
import { RoomCore, type ConnState, type RoomConn, type RoomInit } from './RoomCore';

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
  private pending: Promise<unknown>[] = [];

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(MP_CONFIG.net.heartbeatRequest, MP_CONFIG.net.heartbeatResponse));
    this.core = new RoomCore(ctx.storage as unknown as RoomStorageLike, () => ctx.getWebSockets().map(wrap), Date.now, {
      onOnlineChange: (online) => {
        const roomId = this.core.roomInfo().id;
        if (!roomId) return;
        this.pending.push(new LobbyStore(env.DB).setOnline(roomId, online, Date.now()).catch((e) => console.error('online_update_failed', e)));
      },
    });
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
    if (url.pathname === '/connect') {
      if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('expected websocket', { status: 426 });
      const uid = req.headers.get('X-MP-Uid') ?? '';
      const username = req.headers.get('X-MP-Username') ?? '';
      const nonce = req.headers.get('X-MP-Nonce') ?? '';
      if (!uid || !username || !nonce) return new Response('missing identity', { status: 400 });
      const admitted = this.core.admit(nonce);
      if (admitted !== 'ok') return new Response(admitted, { status: admitted === 'room_missing' ? 404 : 403 });
      const pair = new WebSocketPair();
      const [client, server] = [pair[0], pair[1]];
      this.ctx.acceptWebSocket(server);
      this.core.accept(wrap(server), { uid, username });
      await this.settle();
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('not found', { status: 404 });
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
