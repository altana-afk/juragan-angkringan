/**
 * Hash password room dengan PBKDF2-SHA256 + salt acak (Web Crypto).
 *
 * Jumlah iterasi sengaja moderat: paket Workers Free hanya memberi ±10 ms CPU per request,
 * dan password room bukan password akun (akun tetap dijaga Firebase). Percobaan salah
 * dibatasi oleh penguncian di LobbyStore, jadi tebak-tebakan massal tetap tidak praktis.
 * Format tersimpan: "pbkdf2$<iterasi>$<salt base64url>$<hash base64url>".
 */
import { base64UrlDecode, base64UrlEncode, timingSafeEqual } from '../auth/jwt';

export const PBKDF2_ITERATIONS = 10_000;

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPassword(password: string, iterations: number = PBKDF2_ITERATIONS): Promise<string> {
  const salt = new Uint8Array(new ArrayBuffer(16));
  crypto.getRandomValues(salt);
  const hash = await derive(password, salt, iterations);
  return `pbkdf2$${iterations}$${base64UrlEncode(salt)}$${base64UrlEncode(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 1000 || iterations > 1_000_000) return false;
  const hash = await derive(password, base64UrlDecode(parts[2]!), iterations);
  return timingSafeEqual(base64UrlEncode(hash), parts[3]!);
}
