/**
 * Logika satu room — otoritas tunggal untuk room tersebut.
 *
 * Kelas ini tidak bergantung pada API Cloudflare: Durable Object (RoomDO.ts) hanya meneruskan
 * koneksi WebSocket dan pesan ke sini. Karena itu logikanya bisa diuji dengan SQLite asli.
 *
 * Prinsip hemat kuota:
 * - Tidak ada loop/timer per detik. Room hanya bekerja saat ada pesan atau koneksi baru.
 * - Heartbeat dijawab otomatis oleh Cloudflare (tidak membangunkan room).
 * - Posisi avatar hanya disimpan ke database saat pemain keluar (bukan setiap gerak).
 * - Statistik pemakaian ditulis berkelompok (1 tulisan per ±100 pesan).
 */
import { MP_CONFIG, PLAYER_STATUSES, type PlayerStatus } from '../../../../src/multiplayer/shared/config';
import { CLOSE_CODES, parseClientMessage, type ErrorCode, type PublicPlayer, type RoomInfo, type ServerMessage } from '../../../../src/multiplayer/shared/protocol';
import { gameMsAt, initialAnchor, type ClockAnchor } from '../../../../src/multiplayer/shared/worldClock';
import type { RoomStorageLike } from '../db/types';
import { migrateRoom } from './schema';

/** Data yang menempel di tiap koneksi (bertahan saat room hibernasi, maks 16 KB). */
export interface ConnState {
  connId: string;
  uid: string;
  username: string;
  status: PlayerStatus;
  x: number;
  y: number;
  /** Token bucket pembatas pesan. */
  tokens: number;
  refillAt: number;
  lastMoveAt: number;
  strikes: number;
}

/** Koneksi WebSocket yang diabstraksikan (di produksi: WebSocket Durable Object). */
export interface RoomConn {
  send(text: string): void;
  close(code: number, reason: string): void;
  getState(): ConnState | null;
  setState(state: ConnState | null): void;
}

export interface RoomInit {
  id: string;
  name: string;
  capacity: number;
  ownerUid: string;
  ownerName: string;
  timeScale: number;
}

export interface RoomHooks {
  /** Jumlah pemain online berubah (diteruskan ke daftar room di D1). */
  onOnlineChange?(online: number): void;
}

interface PlayerRow {
  uid: string;
  username: string;
  joined_at: number;
  last_seen_at: number;
  status: string;
  pos_x: number;
  pos_y: number;
  visits: number;
}

const MAX_STRIKES = 20;
const USAGE_FLUSH_EVERY = 100;
/** Titik muncul avatar baru: menyebar di sekitar tengah dunia. */
function spawnPoint(uid: string): { x: number; y: number } {
  let h = 0;
  for (let i = 0; i < uid.length; i++) h = (h * 31 + uid.charCodeAt(i)) >>> 0;
  const { width, height } = MP_CONFIG.world;
  return { x: width / 2 - 4 + (h % 9), y: height / 2 - 4 + ((h >>> 8) % 9) };
}

function utcDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export class RoomCore {
  private readonly usedNonces = new Map<string, number>();
  private usage = { wsIn: 0, wsOut: 0, connects: 0, rejected: 0 };

  constructor(
    private readonly storage: RoomStorageLike,
    private readonly conns: () => RoomConn[],
    private readonly now: () => number = Date.now,
    private readonly hooks: RoomHooks = {},
    private readonly newId: () => string = () => crypto.randomUUID(),
  ) {
    this.storage.transactionSync(() => migrateRoom(this.storage.sql));
  }

  // ---------------------------------------------------------------------------
  // Identitas room & jam
  // ---------------------------------------------------------------------------

  private meta(key: string): string | null {
    return this.storage.sql.exec<{ value: string }>('SELECT value FROM meta WHERE key = ?', key).toArray()[0]?.value ?? null;
  }

  private setMeta(key: string, value: string): void {
    this.storage.sql.exec('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
  }

  isInitialized(): boolean {
    return this.meta('room_id') !== null;
  }

  /** Dipanggil Worker sekali saat room dibuat. Aman dipanggil ulang (tidak mengubah apa pun). */
  init(info: RoomInit): { created: boolean } {
    return this.storage.transactionSync(() => {
      if (this.isInitialized()) return { created: false };
      const now = this.now();
      this.setMeta('room_id', info.id);
      this.setMeta('name', info.name);
      this.setMeta('capacity', String(info.capacity));
      this.setMeta('owner_uid', info.ownerUid);
      this.setMeta('created_at', String(now));
      this.setMeta('clock', JSON.stringify(initialAnchor(now, info.timeScale)));
      this.storage.sql.exec('INSERT INTO audit_log (at, uid, action, detail) VALUES (?, ?, ?, ?)', now, info.ownerUid, 'room_init', JSON.stringify({ capacity: info.capacity, scale: info.timeScale }));
      const spawn = spawnPoint(info.ownerUid);
      this.storage.sql.exec(
        "INSERT INTO players (uid, username, joined_at, last_seen_at, status, pos_x, pos_y, visits) VALUES (?, ?, ?, ?, 'idle', ?, ?, 0) ON CONFLICT(uid) DO NOTHING",
        info.ownerUid,
        info.ownerName,
        now,
        now,
        spawn.x,
        spawn.y,
      );
      return { created: true };
    });
  }

  roomInfo(): RoomInfo {
    return {
      id: this.meta('room_id') ?? '',
      name: this.meta('name') ?? '',
      capacity: Number(this.meta('capacity') ?? MP_CONFIG.room.maxCapacity),
      ownerUid: this.meta('owner_uid') ?? '',
    };
  }

  clock(): ClockAnchor {
    const raw = this.meta('clock');
    return raw ? (JSON.parse(raw) as ClockAnchor) : initialAnchor(0);
  }

  /** Waktu dunia sekarang (ms game) menurut jam server. */
  worldNow(): number {
    return gameMsAt(this.clock(), this.now());
  }

  // ---------------------------------------------------------------------------
  // Koneksi
  // ---------------------------------------------------------------------------

  private liveStates(exceptConnId?: string): ConnState[] {
    const out: ConnState[] = [];
    for (const c of this.conns()) {
      const s = c.getState();
      if (s && s.connId !== exceptConnId) out.push(s);
    }
    return out;
  }

  onlineCount(exceptConnId?: string): number {
    return new Set(this.liveStates(exceptConnId).map((s) => s.uid)).size;
  }

  private send(conn: RoomConn, msg: ServerMessage): void {
    try {
      conn.send(JSON.stringify(msg));
      this.usage.wsOut++;
    } catch {
      /* koneksi sudah tertutup */
    }
  }

  private broadcast(msg: ServerMessage, exceptConnId?: string): void {
    const text = JSON.stringify(msg);
    for (const c of this.conns()) {
      const s = c.getState();
      if (!s || s.connId === exceptConnId) continue;
      try {
        c.send(text);
        this.usage.wsOut++;
      } catch {
        /* abaikan */
      }
    }
  }

  private toPublic(row: PlayerRow, live: ConnState | undefined): PublicPlayer {
    return {
      uid: row.uid,
      username: row.username,
      online: Boolean(live),
      status: live?.status ?? ((PLAYER_STATUSES as readonly string[]).includes(row.status) ? (row.status as PlayerStatus) : 'idle'),
      x: live?.x ?? row.pos_x,
      y: live?.y ?? row.pos_y,
      joinedAt: row.joined_at,
      lastSeenAt: live ? this.now() : row.last_seen_at,
    };
  }

  /** Semua pemain room (online & offline) — maksimal 25 baris. */
  players(): PublicPlayer[] {
    const live = new Map(this.liveStates().map((s) => [s.uid, s] as const));
    return this.storage.sql
      .exec<PlayerRow>('SELECT * FROM players ORDER BY joined_at LIMIT 64')
      .toArray()
      .map((row) => this.toPublic(row, live.get(row.uid)));
  }

  private playerRow(uid: string): PlayerRow | undefined {
    return this.storage.sql.exec<PlayerRow>('SELECT * FROM players WHERE uid = ?', uid).toArray()[0];
  }

  private publicOf(uid: string): PublicPlayer | null {
    const row = this.playerRow(uid);
    if (!row) return null;
    const live = this.liveStates().find((s) => s.uid === uid);
    return this.toPublic(row, live);
  }

  /**
   * Catat anggota baru (dipanggil Worker saat pemain bergabung lewat lobby), walaupun pemain itu
   * belum pernah membuka room. Idempotent. Jika gagal, `accept` tetap membuat datanya saat masuk.
   */
  registerMember(uid: string, username: string): { created: boolean } {
    if (!this.isInitialized()) return { created: false };
    if (this.playerRow(uid)) return { created: false };
    const now = this.now();
    const spawn = spawnPoint(uid);
    this.storage.transactionSync(() => {
      this.storage.sql.exec(
        "INSERT INTO players (uid, username, joined_at, last_seen_at, status, pos_x, pos_y, visits) VALUES (?, ?, ?, ?, 'idle', ?, ?, 0) ON CONFLICT(uid) DO NOTHING",
        uid,
        username,
        now,
        now,
        spawn.x,
        spawn.y,
      );
      this.storage.sql.exec('INSERT INTO audit_log (at, uid, action) VALUES (?, ?, ?)', now, uid, 'member_registered');
    });
    const me = this.publicOf(uid);
    if (me) this.broadcast({ t: 'player', player: me });
    return { created: true };
  }

  /**
   * Pemeriksaan sebelum WebSocket diterima: tiket belum pernah dipakai & room sudah ada.
   * Mencatat nonce tiket agar tidak bisa dipakai ulang. Ditolak → Worker membalas HTTP 403.
   */
  admit(nonce: string): 'ok' | 'ticket_reused' | 'room_missing' {
    const now = this.now();
    for (const [n, exp] of this.usedNonces) if (exp < now) this.usedNonces.delete(n);
    if (!this.isInitialized()) {
      this.usage.rejected++;
      return 'room_missing';
    }
    if (this.usedNonces.has(nonce)) {
      this.usage.rejected++;
      return 'ticket_reused';
    }
    this.usedNonces.set(nonce, now + MP_CONFIG.net.ticketTtlSeconds * 1000 + 5000);
    return 'ok';
  }

  /**
   * Pemain masuk lewat tiket yang sudah diverifikasi Worker dan lolos `admit`.
   * Koneksi lama akun yang sama (tab/perangkat lain) ditutup — satu akun satu kehadiran.
   */
  accept(conn: RoomConn, who: { uid: string; username: string }): void {
    const now = this.now();
    const connId = this.newId();
    for (const other of this.conns()) {
      const s = other.getState();
      if (s && s.uid === who.uid) {
        this.send(other, { t: 'error', code: 'replaced', message: 'Akun ini masuk dari tempat lain.' });
        // Lepas identitas: koneksi lama tidak dihitung lagi. Client menutup sendiri setelah pesan
        // "replaced"; jika tidak, pesan berikutnya darinya membuat server menutupnya (lihat message()).
        // (Menutup soket lain dari dalam fetch() tidak andal di runtime lokal, jadi tidak dilakukan di sini.)
        other.setState(null);
      }
    }

    const existing = this.playerRow(who.uid);
    const firstVisit = !existing || existing.visits === 0;
    const spawn = existing ? { x: existing.pos_x, y: existing.pos_y } : spawnPoint(who.uid);
    this.storage.transactionSync(() => {
      if (existing) {
        this.storage.sql.exec('UPDATE players SET username = ?, last_seen_at = ?, visits = visits + 1 WHERE uid = ?', who.username, now, who.uid);
      } else {
        this.storage.sql.exec(
          "INSERT INTO players (uid, username, joined_at, last_seen_at, status, pos_x, pos_y, visits) VALUES (?, ?, ?, ?, 'idle', ?, ?, 1)",
          who.uid,
          who.username,
          now,
          now,
          spawn.x,
          spawn.y,
        );
        this.storage.sql.exec('INSERT INTO audit_log (at, uid, action) VALUES (?, ?, ?)', now, who.uid, 'player_first_join');
      }
    });

    const state: ConnState = {
      connId,
      uid: who.uid,
      username: who.username,
      status: existing && (PLAYER_STATUSES as readonly string[]).includes(existing.status) ? (existing.status as PlayerStatus) : 'idle',
      x: spawn.x,
      y: spawn.y,
      tokens: MP_CONFIG.net.rateLimitBurst,
      refillAt: now,
      lastMoveAt: 0,
      strikes: 0,
    };
    conn.setState(state);
    this.usage.connects++;

    this.send(conn, {
      t: 'welcome',
      protocol: MP_CONFIG.protocolVersion,
      you: who.uid,
      room: this.roomInfo(),
      clock: this.clock(),
      serverNow: now,
      players: this.players(),
      firstVisit,
    });
    const me = this.publicOf(who.uid);
    if (me) this.broadcast({ t: 'player', player: me }, connId);
    this.hooks.onOnlineChange?.(this.onlineCount());
  }

  /** Token bucket: true jika pesan boleh diproses. */
  private allow(state: ConnState, now: number): boolean {
    const { rateLimitPerSecond, rateLimitBurst } = MP_CONFIG.net;
    const elapsed = Math.max(0, now - state.refillAt) / 1000;
    state.tokens = Math.min(rateLimitBurst, state.tokens + elapsed * rateLimitPerSecond);
    state.refillAt = now;
    if (state.tokens < 1) return false;
    state.tokens -= 1;
    return true;
  }

  private reject(conn: RoomConn, state: ConnState, code: ErrorCode, message: string): void {
    state.strikes++;
    this.usage.rejected++;
    conn.setState(state);
    if (state.strikes >= MAX_STRIKES) {
      conn.close(CLOSE_CODES.abuse, 'abuse');
      return;
    }
    this.send(conn, { t: 'error', code, message });
  }

  message(conn: RoomConn, raw: string | ArrayBuffer): void {
    const state = conn.getState();
    if (!state) {
      conn.close(CLOSE_CODES.replaced, 'replaced');
      return;
    }
    this.usage.wsIn++;
    const now = this.now();
    if (!this.allow(state, now)) {
      this.reject(conn, state, 'rate_limited', 'Terlalu banyak pesan.');
      this.maybeFlushUsage();
      return;
    }
    const parsed = parseClientMessage(raw);
    if (!parsed.ok) {
      this.reject(conn, state, parsed.error === 'too_large' ? 'too_large' : 'bad_message', parsed.error);
      this.maybeFlushUsage();
      return;
    }
    const msg = parsed.value;
    switch (msg.t) {
      case 'ping':
        conn.setState(state);
        this.send(conn, { t: 'pong', c: msg.c, s: now });
        break;
      case 'status':
        if (state.status !== msg.status) {
          state.status = msg.status;
          conn.setState(state);
          const me = this.publicOf(state.uid);
          if (me) this.broadcast({ t: 'player', player: me });
        } else conn.setState(state);
        break;
      case 'move':
        if (now - state.lastMoveAt < MP_CONFIG.net.moveMinIntervalMs) {
          conn.setState(state);
          break; // terlalu sering → abaikan diam-diam (client berikutnya akan mengirim titik terbaru)
        }
        state.lastMoveAt = now;
        state.x = msg.x;
        state.y = msg.y;
        conn.setState(state);
        {
          const me = this.publicOf(state.uid);
          if (me) this.broadcast({ t: 'player', player: me }, state.connId);
        }
        break;
      case 'resync':
        conn.setState(state);
        this.send(conn, {
          t: 'welcome',
          protocol: MP_CONFIG.protocolVersion,
          you: state.uid,
          room: this.roomInfo(),
          clock: this.clock(),
          serverNow: now,
          players: this.players(),
          firstVisit: false,
        });
        break;
    }
    this.maybeFlushUsage();
  }

  /** Koneksi tertutup: simpan posisi/status dan umumkan offline jika tidak ada koneksi lain. */
  closed(conn: RoomConn): void {
    const state = conn.getState();
    if (!state) return;
    const now = this.now();
    const stillOnline = this.liveStates(state.connId).some((s) => s.uid === state.uid);
    if (!stillOnline) {
      this.storage.sql.exec('UPDATE players SET last_seen_at = ?, status = ?, pos_x = ?, pos_y = ? WHERE uid = ?', now, state.status, state.x, state.y, state.uid);
      const row = this.playerRow(state.uid);
      if (row) this.broadcast({ t: 'player', player: this.toPublic(row, undefined) }, state.connId);
    }
    const online = this.onlineCount(state.connId);
    this.hooks.onOnlineChange?.(online);
    if (online === 0) this.flushUsage();
  }

  // ---------------------------------------------------------------------------
  // Pemakaian kuota
  // ---------------------------------------------------------------------------

  private maybeFlushUsage(): void {
    const u = this.usage;
    if (u.wsIn + u.wsOut + u.connects + u.rejected >= USAGE_FLUSH_EVERY) this.flushUsage();
  }

  flushUsage(): void {
    const u = this.usage;
    if (u.wsIn + u.wsOut + u.connects + u.rejected === 0) return;
    this.storage.sql.exec(
      `INSERT INTO usage_daily (day, ws_in, ws_out, connects, rejected) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(day) DO UPDATE SET ws_in = ws_in + excluded.ws_in, ws_out = ws_out + excluded.ws_out,
         connects = connects + excluded.connects, rejected = rejected + excluded.rejected`,
      utcDay(this.now()),
      u.wsIn,
      u.wsOut,
      u.connects,
      u.rejected,
    );
    this.usage = { wsIn: 0, wsOut: 0, connects: 0, rejected: 0 };
  }

  usageReport(days = 7): { day: string; ws_in: number; ws_out: number; connects: number; rejected: number }[] {
    this.flushUsage();
    return this.storage.sql.exec<{ day: string; ws_in: number; ws_out: number; connects: number; rejected: number }>('SELECT * FROM usage_daily ORDER BY day DESC LIMIT ?', Math.min(Math.max(days, 1), 60)).toArray();
  }
}
