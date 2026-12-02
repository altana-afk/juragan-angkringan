/**
 * Format pesan WebSocket antara client dan room (Durable Object), plus validasi input.
 *
 * Aturan:
 * - Semua pesan berupa JSON dengan field `t` (tipe).
 * - Server TIDAK mempercayai identitas di dalam pesan: siapa pengirimnya ditentukan dari
 *   koneksi yang sudah diverifikasi saat masuk (tiket room).
 * - Pesan dari client divalidasi ketat dengan `parseClientMessage`; yang tidak dikenal ditolak.
 */
import { MP_CONFIG, PLAYER_STATUSES, type PlayerStatus } from './config';
import type { ClockAnchor } from './worldClock';

// ---------------------------------------------------------------------------
// Client → server
// ---------------------------------------------------------------------------

/** Minta jam server (sinkronisasi jam tampilan). */
export interface PingMsg {
  t: 'ping';
  /** Jam client saat mengirim (ms). Dikembalikan apa adanya. */
  c: number;
}
/** Ganti status singkat pemain (dari daftar tetap). */
export interface StatusMsg {
  t: 'status';
  status: PlayerStatus;
}
/** Avatar berjalan ke titik tujuan (ubin). Animasi berjalan dihitung lokal di tiap client. */
export interface MoveMsg {
  t: 'move';
  x: number;
  y: number;
}
/** Minta snapshot ulang (mis. setelah tab tertidur lama). */
export interface ResyncMsg {
  t: 'resync';
}

export type ClientMessage = PingMsg | StatusMsg | MoveMsg | ResyncMsg;

// ---------------------------------------------------------------------------
// Server → client
// ---------------------------------------------------------------------------

/** Data publik seorang pemain di room (tanpa saldo / data pribadi). */
export interface PublicPlayer {
  uid: string;
  username: string;
  online: boolean;
  status: PlayerStatus;
  x: number;
  y: number;
  /** Jam server (ms) pertama kali bergabung ke room. */
  joinedAt: number;
  /** Jam server (ms) terakhir terlihat online. */
  lastSeenAt: number;
}

export interface RoomInfo {
  id: string;
  name: string;
  capacity: number;
  ownerUid: string;
}

export interface WelcomeMsg {
  t: 'welcome';
  protocol: number;
  you: string;
  room: RoomInfo;
  clock: ClockAnchor;
  serverNow: number;
  players: PublicPlayer[];
  /** true jika ini koneksi pertama pemain di room ini (baru bergabung). */
  firstVisit: boolean;
}

export interface PlayerUpdateMsg {
  t: 'player';
  player: PublicPlayer;
}
export interface PongMsg {
  t: 'pong';
  c: number;
  s: number;
}
export interface ClockMsg {
  t: 'clock';
  clock: ClockAnchor;
  serverNow: number;
}
export interface ErrorMsg {
  t: 'error';
  code: ErrorCode;
  message: string;
}

export type ServerMessage = WelcomeMsg | PlayerUpdateMsg | PongMsg | ClockMsg | ErrorMsg;

export type ErrorCode = 'bad_message' | 'rate_limited' | 'too_large' | 'not_member' | 'room_missing' | 'replaced' | 'protocol';

/** Kode penutupan WebSocket khusus game (4000–4999). */
export const CLOSE_CODES = {
  /** Koneksi digantikan koneksi baru dari akun yang sama (tab/perangkat lain). */
  replaced: 4001,
  /** Melanggar batas pesan berulang kali. */
  abuse: 4008,
  /** Bukan anggota room / room tidak ada. */
  forbidden: 4003,
  /** Pemain menutup room secara sengaja. */
  leaving: 4000,
} as const;

// ---------------------------------------------------------------------------
// Validasi
// ---------------------------------------------------------------------------

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Validasi pesan mentah dari client. Teks yang terlalu besar ditolak sebelum di-parse. */
export function parseClientMessage(raw: string | ArrayBuffer): ParseResult<ClientMessage> {
  if (typeof raw !== 'string') return { ok: false, error: 'binary_not_supported' };
  if (raw.length > MP_CONFIG.net.maxClientMessageBytes) return { ok: false, error: 'too_large' };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'invalid_json' };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'not_object' };
  const msg = data as Record<string, unknown>;
  switch (msg.t) {
    case 'ping':
      if (!isFiniteNumber(msg.c)) return { ok: false, error: 'ping_c' };
      return { ok: true, value: { t: 'ping', c: msg.c } };
    case 'status':
      if (typeof msg.status !== 'string' || !(PLAYER_STATUSES as readonly string[]).includes(msg.status)) return { ok: false, error: 'status_value' };
      return { ok: true, value: { t: 'status', status: msg.status as PlayerStatus } };
    case 'move': {
      if (!isFiniteNumber(msg.x) || !isFiniteNumber(msg.y)) return { ok: false, error: 'move_xy' };
      const { width, height } = MP_CONFIG.world;
      if (msg.x < 0 || msg.y < 0 || msg.x > width || msg.y > height) return { ok: false, error: 'move_bounds' };
      // Dibulatkan ke 1/4 ubin: cukup untuk tampilan, menghemat ukuran pesan.
      return { ok: true, value: { t: 'move', x: Math.round(msg.x * 4) / 4, y: Math.round(msg.y * 4) / 4 } };
    }
    case 'resync':
      return { ok: true, value: { t: 'resync' } };
    default:
      return { ok: false, error: 'unknown_type' };
  }
}

/** Parse pesan dari server di client (longgar: hanya memastikan bentuk dasar). */
export function parseServerMessage(raw: unknown): ServerMessage | null {
  if (typeof raw !== 'string') return null;
  try {
    const data = JSON.parse(raw) as { t?: unknown };
    if (!data || typeof data !== 'object' || typeof data.t !== 'string') return null;
    if (!['welcome', 'player', 'pong', 'clock', 'error'].includes(data.t)) return null;
    return data as ServerMessage;
  } catch {
    return null;
  }
}
