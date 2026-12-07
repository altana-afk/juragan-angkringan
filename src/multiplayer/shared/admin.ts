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
  /** Akun bot (hanya terlihat admin; pemain lain tidak pernah menerima tanda ini). */
  bot?: boolean;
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

/** Bot di room (docs/multiplayer/BOT.md). Tampilan admin saja; persona lengkap tidak ditampilkan. */
export interface AdminBotSummary {
  uid: string;
  username: string;
  online: boolean;
  /** Akhir sesi online berjalan (ms), 0 bila sedang offline. */
  sessionEnd: number;
  /** Resep favorit (id resep). */
  favorites: string[];
  sessionsPerDay: number;
  /** Jam WIB bot mulai bangun. */
  wakeHour: number;
  /** Dijeda admin: tidak online sampai dilanjutkan. */
  paused: boolean;
  /** Persona lengkap (null untuk slot `missing`). */
  persona: AdminBotPersona | null;
  /** Sesi online hari ini (WIB) menurut jadwal; di luar sesi bot memang offline. */
  schedule: { start: number; end: number }[];
  /** Awal sesi berikutnya (null bila dijeda). */
  nextSession: number | null;
  /** Slot bot ada di lobby (D1) tetapi data bot tidak ada di room; hanya bisa dikeluarkan. */
  missing?: boolean;
}

/** Bidang minat bot (sama dengan server/multiplayer/src/bot/persona.ts). */
export const ADMIN_BOT_INTERESTS = ['upgrade', 'move', 'recipe', 'land', 'market', 'shares', 'group', 'staff'] as const;

/** Persona bot yang bisa dilihat & diubah admin. */
export interface AdminBotPersona {
  seed: number;
  markup: number;
  favorites: string[];
  restockBelow: number;
  batch: number;
  wakeHour: number;
  sessionsPerDay: number;
  sessionMinutes: number;
  tickMinutes: number;
  ambition: number;
  risk: number;
  interests: Record<(typeof ADMIN_BOT_INTERESTS)[number], number>;
  maxPlots: number;
  maxOwnRecipes: number;
  maxLicenses: number;
  template?: string;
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

/** Tempat server multiplayer berjalan, untuk panel admin (GET /api/admin/server). */
export interface AdminServerInfo {
  platform: 'vps' | 'cloudflare';
  /** Pemulihan titik-waktu per room (hanya Durable Object Cloudflare). */
  rewind: boolean;
  /** Waktu proses server mulai (VPS). */
  startedAt?: number;
  /** Mis. "Node v22.11.0". */
  runtime?: string;
  /** Backup harian di VPS; null bila folder backup tidak terbaca. */
  backup?: { latestAt: number | null; count: number; keepDays: number } | null;
}

/** Pemakaian kuota tulis database room hari ini (UTC) oleh room & bot-botnya. */
export interface AdminBotBudget {
  botWrites: number;
  limit: number;
  roomWrites: number;
  guard: number;
  exhausted: boolean;
}

/** Bot di storage: disimpan sekali, bisa dimasukkan ke banyak room dengan persona & modal yang sama. */
export interface AdminLibraryBot {
  uid: string;
  username: string;
  persona: AdminBotPersona;
  /** Modal awal saat masuk room; null = modal awal room. */
  startingCapital: number | null;
  /** Room tempat bot ini sedang dipakai. */
  rooms: string[];
  createdAt: number;
  updatedAt: number;
}
