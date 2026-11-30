/**
 * Keamanan backend: kata sandi admin (scrypt), token sesi bertanda tangan (HMAC), enkripsi kredensial
 * provider (AES-256-GCM), pembatas laju, dan anti-replay.
 */
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Role } from './types.ts';

// ------------------------------------------------------------------ kata sandi

/** Format "scrypt$<salt hex>$<hash hex>". Buat dengan: npm run ads:hash-password -- "<sandi>" */
export function hashPassword(password: string, salt = randomBytes(16)): string {
  return `scrypt$${salt.toString('hex')}$${scryptSync(password, salt, 32).toString('hex')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [alg, saltHex, hashHex] = stored.split('$');
  if (alg !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

// ------------------------------------------------------------------ sesi

export interface Session {
  user: string;
  role: Role;
  exp: number;
}

const b64 = (b: Buffer | string): string => Buffer.from(b).toString('base64url');

export function signSession(s: Session, secret: string): string {
  const body = b64(JSON.stringify(s));
  return `${body}.${b64(createHmac('sha256', secret).update(body).digest())}`;
}

export function readSession(token: string | undefined, secret: string, now: number): Session | null {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', secret).update(body).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const s = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Session;
    return typeof s.exp === 'number' && s.exp > now && (s.role === 'admin' || s.role === 'viewer') ? s : null;
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------ kredensial provider

function key32(secret: string): Buffer {
  return createHash('sha256').update(secret).digest();
}

export function encryptSecret(plain: string, secret: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key32(secret), iv);
  const enc = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return `v1.${b64(iv)}.${b64(c.getAuthTag())}.${b64(enc)}`;
}

export function decryptSecret(token: string, secret: string): string {
  const [v, iv, tag, enc] = token.split('.');
  if (v !== 'v1' || !iv || !tag || !enc) throw new Error('format kredensial tidak dikenal');
  const d = createDecipheriv('aes-256-gcm', key32(secret), Buffer.from(iv, 'base64url'));
  d.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([d.update(Buffer.from(enc, 'base64url')), d.final()]).toString('utf8');
}

// ------------------------------------------------------------------ pembatas laju

/** Token bucket per kunci (mis. IP + kelompok endpoint). */
export class RateLimiter {
  private readonly buckets = new Map<string, { tokens: number; at: number }>();
  private readonly capacity: number;
  private readonly perSecond: number;

  constructor(capacity: number, perMinute: number) {
    this.capacity = capacity;
    this.perSecond = perMinute / 60;
  }

  take(key: string, now: number): boolean {
    const b = this.buckets.get(key) ?? { tokens: this.capacity, at: now };
    b.tokens = Math.min(this.capacity, b.tokens + ((now - b.at) / 1000) * this.perSecond);
    b.at = now;
    const ok = b.tokens >= 1;
    if (ok) b.tokens -= 1;
    this.buckets.set(key, b);
    if (this.buckets.size > 10_000) for (const [k, v] of this.buckets) if (now - v.at > 600_000) this.buckets.delete(k);
    return ok;
  }
}

/** IP disamarkan untuk log (IPv4: /24, IPv6: /48). */
export function maskIp(ip: string): string {
  if (ip.includes('.')) return ip.split('.').slice(0, 3).concat('0').join('.');
  return ip.split(':').slice(0, 3).join(':') + '::';
}
