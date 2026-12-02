/**
 * Tiket masuk room: token HS256 berumur pendek (60 detik) yang dibuat Worker setelah
 * memverifikasi login + keanggotaan room. Client memakainya di alamat WebSocket supaya
 * token login Firebase tidak pernah ditaruh di URL (URL bisa tercatat di log).
 *
 * Tiket hanya berlaku untuk SATU room dan SATU akun. Durable Object tidak bisa dihubungi
 * langsung dari internet — hanya lewat Worker — jadi data identitas yang diteruskan Worker
 * ke room bisa dipercaya.
 */
import { MP_CONFIG } from '../../../../src/multiplayer/shared/config';
import { signHs256, verifyHs256 } from './jwt';
import { AuthError } from './identity';

export interface RoomTicket {
  uid: string;
  username: string;
  roomId: string;
  exp: number;
  /** Nomor sekali pakai: room menolak tiket yang sama dipakai dua kali. */
  nonce: string;
}

export async function issueTicket(t: Omit<RoomTicket, 'exp' | 'nonce'>, secret: string, nowMs: number = Date.now()): Promise<{ token: string; exp: number }> {
  const exp = Math.floor(nowMs / 1000) + MP_CONFIG.net.ticketTtlSeconds;
  const token = await signHs256({ typ: 'room', uid: t.uid, username: t.username, room: t.roomId, exp, n: crypto.randomUUID() }, secret);
  return { token, exp };
}

export async function verifyTicket(token: string, roomId: string, secret: string, nowMs: number = Date.now()): Promise<RoomTicket> {
  let p;
  try {
    p = await verifyHs256(token, secret);
  } catch {
    throw new AuthError('ticket_signature');
  }
  if (p.typ !== 'room') throw new AuthError('ticket_typ');
  if (typeof p.exp !== 'number' || p.exp < Math.floor(nowMs / 1000)) throw new AuthError('ticket_expired');
  if (p.room !== roomId) throw new AuthError('ticket_room');
  if (typeof p.uid !== 'string' || typeof p.username !== 'string' || typeof p.n !== 'string') throw new AuthError('ticket_body');
  return { uid: p.uid, username: p.username, roomId, exp: p.exp, nonce: p.n };
}
