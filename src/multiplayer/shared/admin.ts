/**
 * Tipe & aturan bersama Kontrol Admin Multiplayer (server + panel admin).
 * Lihat docs/multiplayer/ADMIN.md.
 */

/** Room dihapus permanen sekian lama setelah diarsipkan. */
import type { WorldEvent } from './events/worldEvents';
export const ADMIN_ARCHIVE_DAYS = 7;
export const ADMIN_ARCHIVE_MS = ADMIN_ARCHIVE_DAYS * 24 * 60 * 60_000;
/** Larangan sementara. */
export const ADMIN_BAN_24H_MS = 24 * 60 * 60_000;
/** Batas modal awal yang boleh diatur admin per room (Rp). */
export const ADMIN_MAX_STARTING_CAPITAL = 1_000_000_000;
/** Batas satu kali ubah saldo (Rp). */
export const ADMIN_MAX_MONEY_DELTA = 1_000_000_000;

/** UID Firebase (huruf/angka) atau uid dev lokal (`dev_<nama>`). */
export const ADMIN_UID_RE = /^[A-Za-z0-9_-]{1,128}$/;

export type KickMode = 'disconnect' | 'ban24h' | 'ban';

export interface AdminRoom {
  id: string;
  name: string;
  ownerUid: string;
  ownerName: string;
  hasPassword: boolean;
  capacity: number;
  memberCount: number;
  onlineCount: number;
  status: 'active' | 'archived';
  createdAt: number;
  lastActiveAt: number;
  archivedAt: number | null;
  /** Kapan room dihapus permanen (hanya room arsip). */
  purgeAt: number | null;
}

export interface AdminBan {
  /** null = permanen. */
  until: number | null;
  reason: string | null;
  by: string;
  at: number;
}

export interface AdminPlayer {
  uid: string;
  username: string;
  online: boolean;
  balance: number;
  plots: number;
  buildings: number;
  joinedAt: number;
  lastSeenAt: number;
  ban: AdminBan | null;
}

export interface AdminPlayerDetail extends AdminPlayer {
  plotList: { id: string; zone: string; size: string; building: { id: string; type: string; level: number } | null }[];
  stall: { locationId: string; popularity: number; menu: number; stock: number } | null;
  inventory: number;
  ledger: { at: number; delta: number; balanceAfter: number; reason: string; ref: string | null }[];
}

export interface AdminRoomPlayers {
  room: { id: string; name: string; capacity: number; ownerUid: string; startingCapital: number; archived: boolean };
  players: AdminPlayer[];
}

export interface AdminLogEntry {
  id: number;
  at: number;
  adminUid: string;
  roomId: string | null;
  targetUid: string | null;
  action: string;
  detail: string | null;
}

export interface AdminCreateRoomRequest {
  name: string;
  capacity: number;
  password?: string;
  startingCapital?: number;
}

export type AdminPlayerAction =
  | { action: 'reset' }
  | { action: 'money'; delta: number; note?: string }
  | { action: 'plot'; op: 'grant' | 'release'; plotId: string }
  | { action: 'building'; op: 'remove' | 'level'; buildingId: string; level?: number }
  | { action: 'kick'; mode: KickMode; reason?: string }
  | { action: 'unban' };

/** Event dunia satu room untuk panel admin (M9). */
export interface AdminRoomEvents {
  auto: boolean;
  gameNow: number;
  custom: WorldEvent[];
  active: WorldEvent[];
  upcoming: WorldEvent[];
}

/** Perintah event admin. */
export type AdminEventAction =
  | { op: 'start'; kind: WorldEvent['kind']; days: number; delayHours: number; item?: string; location?: string }
  | { op: 'stop'; id: string }
  | { op: 'auto'; on: boolean };

/** Hasil aksi admin di room (kode gagal dipetakan ke pesan di panel). */
export type AdminActionCode =
  | 'no_player'
  | 'bad_plot'
  | 'plot_taken'
  | 'not_owner'
  | 'bad_building'
  | 'bad_level'
  | 'bad_amount'
  | 'insufficient_funds'
  | 'bad_request';

export interface AdminActionResult {
  ok: boolean;
  code?: AdminActionCode;
  player?: AdminPlayerDetail;
}

/** Bersihkan teks catatan/alasan admin. */
export function adminNote(text: unknown, max = 120): string | null {
  if (typeof text !== 'string') return null;
  const t = text.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  return t || null;
}
