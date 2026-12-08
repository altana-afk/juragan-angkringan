/**
 * Room di server Node (pengganti Durable Object). Satu `NodeRoom` = satu file SQLite `rooms/<id>.sqlite`
 * + soket WebSocket pemainnya + satu timer (pengganti alarm DO).
 *
 * - Alarm disimpan di tabel `_host_alarm` milik room, jadi bot tetap jalan setelah server restart
 *   (saat start, semua room yang punya alarm dimuat ulang).
 * - Seperti DO, satu proses menangani semua room; JavaScript berjalan satu-utas, jadi urutan event
 *   per room tetap terjaga tanpa kunci tambahan.
 * - Room tanpa soket dan tanpa alarm ditutup dari memori setelah lama menganggur (file tetap ada).
 */
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { WebSocket } from 'ws';
import { MP_CONFIG } from '../../../../src/multiplayer/shared/config';
import type { RoomGateway } from '../api/LobbyApi';
import type { RoomDirectory } from '../bot/activity/manager';
import type { BotActivityStore } from '../bot/activity/registry';
import { LobbyStore } from '../lobby/LobbyStore';
import type { ConnState, RoomConn } from '../room/RoomCore';
import { RoomHost, type SocketIdentity } from '../room/RoomHost';
import { openDb, RoomDb, type Db, type LobbyDb } from './sqlite';

/** setTimeout di Node maksimal ~24,8 hari; alarm lebih jauh dicek ulang. */
const MAX_TIMER_MS = 2 ** 31 - 1;
/** Soket yang buffer kirimnya menumpuk sebesar ini (klien macet) diputus. */
const MAX_BUFFERED_BYTES = 4 * 1024 * 1024;
const ROOM_ID = /^[A-Za-z0-9_-]{1,64}$/;

export interface RoomManagerOptions {
  dataDir: string;
  lobby: LobbyDb;
  env: Record<string, string | undefined>;
  /** Room menganggur (tanpa soket & alarm) dilepas dari memori setelah ini. */
  idleMs?: number;
  /** Global Bot Activity Manager: room berjalan dalam mode terkelola (lihat RoomPlatform.activity). */
  activity?: { store: BotActivityStore; leaseMs: number } | null;
}

/**
 * Respons "101" dari gateway.connect: LobbyApi meneruskannya apa adanya (status 101), lalu main.ts
 * menyelesaikan upgrade WebSocket dengan soket mentah Node.
 */
export class PendingUpgrade {
  readonly status = 101;
  constructor(readonly complete: (ws: WebSocket) => void) {}
}

class NodeRoom {
  readonly host: RoomHost;
  private readonly db: Db;
  private readonly conns = new Map<WebSocket, RoomConn>();
  private readonly states = new Map<WebSocket, ConnState | null>();
  private timer: NodeJS.Timeout | null = null;
  private alarmAt: number | null = null;
  private alarmRunning = false;
  private failures = 0;
  lastActive = Date.now();
  closed = false;

  constructor(
    readonly id: string,
    private readonly file: string,
    private readonly mgr: RoomManager,
  ) {
    this.db = openDb(file, { foreignKeys: false });
    this.db.exec('CREATE TABLE IF NOT EXISTS _host_alarm (id INTEGER PRIMARY KEY CHECK (id = 1), at INTEGER NOT NULL)');
    const row = this.db.prepare('SELECT at FROM _host_alarm WHERE id = 1').get() as { at: number } | undefined;
    this.host = new RoomHost({
      storage: new RoomDb(this.db),
      lobby: () => mgr.lobbyStore,
      sockets: () => [...this.conns.values()],
      getAlarm: async () => this.alarmAt,
      setAlarm: async (at) => this.setAlarm(at),
      deleteAll: async () => this.deleteAll(),
      env: mgr.env,
      // SQLite lokal tidak punya kuota tulis harian seperti Cloudflare: bot tidak dibatasi kecuali env diisi.
      defaultWriteBudget: null,
      activity: mgr.activity,
    });
    // Alarm tersimpan bisa ditunda jauh oleh aturan lama (mis. jatah tulis habis → tunggu 00:00 UTC, warisan
    // Cloudflare). Saat dimuat, jalankan segera: runBots menghitung ulang jadwal yang benar dari keadaan sekarang.
    if (row) this.setAlarm(Math.min(row.at, Date.now() + 5_000));
  }

  get socketCount(): number {
    return this.conns.size;
  }

  get hasAlarm(): boolean {
    return this.alarmAt !== null;
  }

  // ---- alarm (pengganti ctx.storage.setAlarm) ------------------------------

  private setAlarm(at: number): void {
    if (this.closed) return;
    this.alarmAt = at;
    this.db.prepare('INSERT INTO _host_alarm (id, at) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET at = excluded.at').run(at);
    this.arm();
  }

  private clearAlarm(): void {
    this.alarmAt = null;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (!this.closed) this.db.prepare('DELETE FROM _host_alarm WHERE id = 1').run();
  }

  private arm(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.alarmAt === null || this.closed || this.alarmRunning) return;
    const delay = Math.min(Math.max(this.alarmAt - Date.now(), 0), MAX_TIMER_MS);
    this.timer = setTimeout(() => void this.fire(), delay);
  }

  private async fire(): Promise<void> {
    this.timer = null;
    if (this.closed || this.alarmAt === null) return;
    if (this.alarmAt > Date.now()) return this.arm();
    const scheduled = this.alarmAt;
    // Seperti DO: alarm dihapus sebelum handler jalan; handler boleh menjadwalkan yang baru.
    this.alarmRunning = true;
    this.alarmAt = null;
    try {
      await this.host.alarm();
      this.failures = 0;
    } catch (e) {
      console.error('alarm_failed', this.id, e);
      // Seperti DO: dicoba ulang dengan jeda bertambah bila handler melempar error.
      this.failures++;
      if (this.alarmAt === null && this.failures <= 6) this.alarmAt = Date.now() + Math.min(2 ** this.failures * 1000, 5 * 60_000);
    } finally {
      this.alarmRunning = false;
    }
    if (this.closed) return;
    if (this.alarmAt === null) this.clearAlarm();
    else if (this.alarmAt !== scheduled) this.setAlarm(this.alarmAt);
    else this.arm();
    this.lastActive = Date.now();
  }

  // ---- soket ---------------------------------------------------------------

  admit(headers: Headers): SocketIdentity | Response {
    this.lastActive = Date.now();
    return this.host.admitSocket(headers);
  }

  attach(ws: WebSocket, who: SocketIdentity): void {
    if (this.closed) {
      ws.close(1012, 'server_restart');
      return;
    }
    const conn: RoomConn = {
      send: (text) => {
        if (ws.readyState !== ws.OPEN) return;
        if (ws.bufferedAmount > MAX_BUFFERED_BYTES) {
          ws.terminate();
          return;
        }
        ws.send(text);
      },
      close: (code, reason) => ws.close(code, reason),
      getState: () => this.states.get(ws) ?? null,
      setState: (state) => void this.states.set(ws, state),
    };
    this.conns.set(ws, conn);
    this.states.set(ws, null);
    this.lastActive = Date.now();
    ws.on('message', (data, isBinary) => {
      if (this.closed) return;
      this.lastActive = Date.now();
      const text = isBinary ? null : data.toString();
      // Pengganti setWebSocketAutoResponse: heartbeat dijawab tanpa menyentuh logika room.
      if (text === MP_CONFIG.net.heartbeatRequest) {
        conn.send(MP_CONFIG.net.heartbeatResponse);
        return;
      }
      const payload = text ?? toArrayBuffer(data);
      this.host.socketMessage(conn, payload).catch((e) => console.error('ws_message_failed', this.id, e));
    });
    ws.on('close', () => this.detach(ws));
    ws.on('error', (e) => console.error('ws_error', this.id, e.message));
    this.host.socketAccepted(conn, who).catch((e) => {
      console.error('ws_accept_failed', this.id, e);
      ws.close(1011, 'server_error');
    });
  }

  private detach(ws: WebSocket): void {
    const conn = this.conns.get(ws);
    if (!conn) return;
    this.conns.delete(ws);
    this.lastActive = Date.now();
    if (this.closed) return;
    this.host
      .socketClosed(conn)
      .catch((e) => console.error('ws_close_failed', this.id, e))
      .finally(() => this.states.delete(ws));
  }

  // ---- siklus hidup --------------------------------------------------------

  private async deleteAll(): Promise<void> {
    for (const ws of this.conns.keys()) ws.terminate();
    this.conns.clear();
    this.states.clear();
    this.shutdownTimer();
    this.closed = true;
    this.db.close();
    for (const suffix of ['', '-wal', '-shm']) rmSync(this.file + suffix, { force: true });
    this.mgr.forget(this);
  }

  private shutdownTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  /** Tutup dari memori (room menganggur / server berhenti). Data pemain online disimpan dulu. */
  async close(code = 1001, reason = 'server_restart'): Promise<void> {
    if (this.closed) return;
    for (const [ws, conn] of [...this.conns]) {
      this.conns.delete(ws);
      try {
        this.host.core.closed(conn);
      } catch (e) {
        console.error('ws_close_save_failed', this.id, e);
      }
      ws.close(code, reason);
    }
    await this.host.settle();
    this.shutdownTimer();
    this.closed = true;
    this.states.clear();
    this.db.close();
  }
}

function toArrayBuffer(data: unknown): ArrayBuffer {
  const parts = Array.isArray(data) ? (data as Buffer[]) : [data as Buffer | ArrayBuffer];
  const buf = Buffer.concat(parts.map((p) => (p instanceof ArrayBuffer ? Buffer.from(p) : p)));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

export class RoomManager {
  readonly lobbyStore: LobbyStore;
  readonly env: Record<string, string | undefined>;
  readonly activity: { store: BotActivityStore; leaseMs: number } | null;
  private readonly rooms = new Map<string, NodeRoom>();
  private readonly dir: string;
  private readonly idleMs: number;
  private sweeper: NodeJS.Timeout | null = null;
  private stopping = false;

  constructor(opts: RoomManagerOptions) {
    this.dir = join(opts.dataDir, 'rooms');
    this.lobbyStore = new LobbyStore(opts.lobby);
    this.env = opts.env;
    this.idleMs = opts.idleMs ?? 15 * 60_000;
    this.activity = opts.activity ?? null;
  }

  /** Room sudah ada (dimuat atau punya file) — tanpa membuat file baru. */
  private exists(id: string): boolean {
    return this.rooms.has(id) || (ROOM_ID.test(id) && existsSync(this.fileOf(id)));
  }

  private fileOf(id: string): string {
    if (!ROOM_ID.test(id)) throw new Error(`invalid_room_id ${id}`);
    return join(this.dir, `${id}.sqlite`);
  }

  room(id: string): NodeRoom {
    if (this.stopping) throw new Error('server_stopping');
    let r = this.rooms.get(id);
    if (!r) {
      r = new NodeRoom(id, this.fileOf(id), this);
      this.rooms.set(id, r);
    }
    return r;
  }

  forget(r: NodeRoom): void {
    if (this.rooms.get(r.id) === r) this.rooms.delete(r.id);
  }

  /** Muat room yang punya alarm tersimpan (bot) agar timer berjalan lagi setelah restart. */
  start(): { loaded: number; withAlarm: number } {
    let loaded = 0;
    let withAlarm = 0;
    if (existsSync(this.dir)) {
      for (const f of readdirSync(this.dir)) {
        const m = /^(.+)\.sqlite$/.exec(f);
        if (!m || !ROOM_ID.test(m[1]!)) continue;
        try {
          const r = this.room(m[1]!);
          loaded++;
          if (r.hasAlarm) withAlarm++;
        } catch (e) {
          console.error('room_load_failed', m[1], e);
        }
      }
    }
    this.sweeper = setInterval(() => void this.sweep(), 60_000);
    this.sweeper.unref();
    return { loaded, withAlarm };
  }

  private async sweep(): Promise<void> {
    const now = Date.now();
    for (const r of [...this.rooms.values()]) {
      if (r.socketCount === 0 && !r.hasAlarm && now - r.lastActive > this.idleMs) {
        this.forget(r);
        await r.close().catch((e) => console.error('room_idle_close_failed', r.id, e));
      }
    }
  }

  stats(): { rooms: number; sockets: number; alarms: number } {
    let sockets = 0;
    let alarms = 0;
    for (const r of this.rooms.values()) {
      sockets += r.socketCount;
      if (r.hasAlarm) alarms++;
    }
    return { rooms: this.rooms.size, sockets, alarms };
  }

  async stop(): Promise<void> {
    this.stopping = true;
    if (this.sweeper) clearInterval(this.sweeper);
    const all = [...this.rooms.values()];
    this.rooms.clear();
    await Promise.allSettled(all.map((r) => r.close(1012, 'server_restart')));
  }

  /**
   * Eksekutor multiplayer untuk Global Bot Activity Manager: semua room berada di proses ini, jadi perintah
   * scheduler (masuk/keluar room) berjalan langsung tanpa jaringan.
   */
  directory(): RoomDirectory {
    return {
      startSession: async (roomId, uid, sessionId, hardEnd) => {
        if (this.stopping) return { ok: false, code: 'server_stopping' };
        if (!this.exists(roomId)) return { ok: false, code: 'room_missing' };
        return this.room(roomId).host.startBotSession(uid, sessionId, hardEnd);
      },
      endSession: async (roomId, uid, sessionId) => {
        if (this.stopping || !this.exists(roomId)) return false;
        return this.room(roomId).host.endBotSession(uid, sessionId);
      },
      extendSession: async (roomId, uid, sessionId, hardEnd) => (this.exists(roomId) ? this.room(roomId).host.extendBotSession(uid, sessionId, hardEnd) : false),
      botInfo: async (roomId, uid) => (this.exists(roomId) ? this.room(roomId).host.botInfo(uid) : null),
      join: async (roomId, uid) => this.joinBot(roomId, uid),
      managedSessions: async (include = []) => {
        const out: { roomId: string; uid: string; sessionId: string | null; online: boolean }[] = [];
        if (!this.stopping) for (const id of include) if (ROOM_ID.test(id) && this.exists(id)) this.room(id);
        for (const r of this.rooms.values()) if (!r.closed) for (const m of r.host.managedSessions()) out.push({ roomId: r.id, ...m });
        return out;
      },
    };
  }

  /**
   * Bot masuk room baru atas keputusannya sendiri: slot lobby (kapasitas dijaga database seperti pemain biasa), lalu
   * baris bot di room dengan persona & modal awal dari storage bot. Gagal di room → slot dikembalikan.
   */
  private async joinBot(roomId: string, uid: string): Promise<boolean> {
    if (this.stopping || !this.exists(roomId)) return false;
    const lib = await this.lobbyStore.libraryBot(uid);
    if (!lib) return false;
    const now = Date.now();
    const assigned = await this.lobbyStore.assignBot(roomId, uid, now);
    if (assigned !== 'joined' && assigned !== 'already') return false;
    // Sudah punya baris bot di room: jangan ditambah ulang (modal awal akan menimpa saldo).
    if (this.room(roomId).host.botInfo(uid)) return true;
    const persona = JSON.parse(lib.persona_json) as { seed: number };
    const res = await this.room(roomId).host.handle(
      new Request('http://room/admin/bot/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-MP-Admin': 'gbam' },
        body: JSON.stringify({ uid, username: lib.username, seed: persona.seed, persona, ...(lib.starting_capital !== null ? { startingCapital: lib.starting_capital } : {}) }),
      }),
      new URL('http://room/admin/bot/add'),
    );
    if (!res.ok) {
      if (assigned === 'joined') await this.lobbyStore.unassignBot(roomId, uid, now);
      return false;
    }
    if (assigned === 'joined') await this.lobbyStore.audit(now, uid, roomId, 'bot_autojoin');
    return true;
  }

  /** Pengganti binding ROOM (stub Durable Object) untuk LobbyApi. */
  gateway(): RoomGateway {
    const call = async (id: string, method: 'GET' | 'POST', path: string, body?: unknown, headers: Record<string, string> = {}): Promise<Response> => {
      const req = new Request(`http://room${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        ...(method === 'POST' ? { body: JSON.stringify(body ?? {}) } : {}),
      });
      return this.room(id).host.handle(req, new URL(req.url));
    };
    return {
      init: async (roomId, info) => {
        const res = await call(roomId, 'POST', '/init', info);
        if (!res.ok) throw new Error(`room_init_${res.status}`);
      },
      registerMember: async (roomId, who) => {
        const res = await call(roomId, 'POST', '/member', who);
        if (!res.ok) throw new Error(`room_member_${res.status}`);
      },
      usage: async (roomId) => (await call(roomId, 'GET', '/usage')).json(),
      admin: async (roomId, method, op, adminUid, body) => {
        const res = await call(roomId, method, `/admin/${op}`, body, { 'X-MP-Admin': adminUid });
        const text = await res.text();
        let data: unknown = null;
        try {
          data = text ? JSON.parse(text) : null;
        } catch {
          data = { raw: text.slice(0, 200) };
        }
        return { status: res.status, data };
      },
      connect: async (roomId, req, who) => {
        const room = this.room(roomId);
        const headers = new Headers(req.headers);
        headers.set('X-MP-Uid', who.uid);
        headers.set('X-MP-Username', who.username);
        headers.set('X-MP-Nonce', who.nonce);
        const admitted = room.admit(headers);
        if (admitted instanceof Response) return admitted;
        return new PendingUpgrade((ws) => room.attach(ws, admitted)) as unknown as Response;
      },
    };
  }
}
