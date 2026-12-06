/**
 * Bentuk data HTTP lobby (daftar room, buat, gabung) + validasi input yang sama di client & server.
 * Client memvalidasi untuk umpan balik cepat; server tetap memvalidasi ulang (sumber kebenaran).
 */
import { MP_CONFIG } from './config';

export interface RoomListItem {
  id: string;
  name: string;
  hasPassword: boolean;
  capacity: number;
  memberCount: number;
  onlineCount: number;
  ownerName: string;
  createdAt: number;
  lastActiveAt: number;
  /** Pemain yang meminta daftar sudah menjadi anggota room ini. */
  isMember: boolean;
}

export interface MeResponse {
  uid: string;
  username: string;
  lastRoomId: string | null;
  /** Room yang diikuti (maks. beberapa). */
  rooms: string[];
}

export interface RoomListResponse {
  rooms: RoomListItem[];
  serverNow: number;
}

export interface CreateRoomRequest {
  name: string;
  password?: string;
  capacity?: number;
}

export interface JoinRoomRequest {
  password?: string;
}

export interface JoinRoomResponse {
  roomId: string;
  /** Alamat WebSocket room (sudah berisi tiket sekali pakai berumur pendek). */
  wsUrl: string;
  ticketExpiresAt: number;
}

export interface ApiErrorBody {
  error: ApiErrorCode;
  message: string;
}

export type ApiErrorCode =
  | 'unauthorized'
  | 'no_username'
  | 'bad_request'
  | 'not_found'
  | 'wrong_password'
  | 'room_full'
  | 'too_many_rooms'
  | 'server_room_limit'
  | 'locked_out'
  | 'rate_limited'
  | 'payload_too_large'
  | 'not_member'
  | 'banned'
  | 'conflict'
  | 'server_error';

/** Rapikan nama room: buang spasi berlebih & karakter kontrol. */
export function normalizeRoomName(name: string): string {
  return name
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Alasan nama room ditolak (kode), atau null jika boleh. */
export function roomNameProblem(name: string): 'too_short' | 'too_long' | 'chars' | null {
  const n = normalizeRoomName(name);
  if (n.length < MP_CONFIG.room.nameMin) return 'too_short';
  if (n.length > MP_CONFIG.room.nameMax) return 'too_long';
  // Huruf (termasuk huruf beraksen), angka, spasi, dan sedikit tanda baca.
  if (!/^[\p{L}\p{N} '._\-!?&()#]+$/u.test(n)) return 'chars';
  return null;
}

export function passwordProblem(password: string): 'too_short' | 'too_long' | null {
  if (password.length < MP_CONFIG.room.passwordMin) return 'too_short';
  if (password.length > MP_CONFIG.room.passwordMax) return 'too_long';
  return null;
}

export function clampCapacity(capacity: unknown): number {
  const n = typeof capacity === 'number' && Number.isFinite(capacity) ? Math.round(capacity) : MP_CONFIG.room.defaultCapacity;
  return Math.min(MP_CONFIG.room.maxCapacity, Math.max(MP_CONFIG.room.minCapacity, n));
}

/** ID room: 10 karakter huruf kecil/angka tanpa yang mirip (0/o, 1/l). */
export const ROOM_ID_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';
export function isRoomId(id: string): boolean {
  return /^[a-km-np-z2-9]{10}$/.test(id);
}
