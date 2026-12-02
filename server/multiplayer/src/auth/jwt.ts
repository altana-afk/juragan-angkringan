/**
 * Utilitas JWT minimal berbasis Web Crypto (tersedia di Cloudflare Workers, browser, dan Node 22).
 * Hanya algoritma yang dipakai: RS256 (token Firebase) dan HS256 (token dev & tiket room).
 */

const enc = new TextEncoder();
const dec = new TextDecoder();

export function base64UrlEncode(data: Uint8Array | string): string {
  const bytes = typeof data === 'string' ? enc.encode(data) : data;
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlDecode(text: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('base64url');
  const pad = text.length % 4 === 0 ? '' : '='.repeat(4 - (text.length % 4));
  const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export interface JwtParts {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signingInput: Uint8Array<ArrayBuffer>;
  signature: Uint8Array<ArrayBuffer>;
}

/** Pecah token tanpa memverifikasi. Melempar error jika bentuknya salah. */
export function decodeJwt(token: string): JwtParts {
  if (token.length > 8192) throw new Error('token_too_long');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('token_format');
  const [h, p, s] = parts as [string, string, string];
  const header = JSON.parse(dec.decode(base64UrlDecode(h))) as Record<string, unknown>;
  const payload = JSON.parse(dec.decode(base64UrlDecode(p))) as Record<string, unknown>;
  if (!header || typeof header !== 'object' || !payload || typeof payload !== 'object') throw new Error('token_json');
  const signingInput = new Uint8Array(new ArrayBuffer(h.length + 1 + p.length));
  signingInput.set(enc.encode(`${h}.${p}`));
  return { header, payload, signingInput, signature: base64UrlDecode(s) };
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

/** Buat token HS256. */
export async function signHs256(payload: Record<string, unknown>, secret: string): Promise<string> {
  const head = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(`${head}.${body}`)));
  return `${head}.${body}.${base64UrlEncode(sig)}`;
}

/** Verifikasi token HS256; kembalikan payload jika tanda tangan cocok. Waktu kedaluwarsa diperiksa pemanggil. */
export async function verifyHs256(token: string, secret: string): Promise<Record<string, unknown>> {
  const parts = decodeJwt(token);
  if (parts.header.alg !== 'HS256') throw new Error('alg');
  const ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), parts.signature, parts.signingInput);
  if (!ok) throw new Error('signature');
  return parts.payload;
}

export interface RsaJwk {
  kid: string;
  kty: 'RSA';
  n: string;
  e: string;
  alg?: string;
  use?: string;
}

const rsaKeyCache = new Map<string, Promise<CryptoKey>>();

function importRsa(jwk: RsaJwk): Promise<CryptoKey> {
  const cacheKey = `${jwk.kid}:${jwk.n.slice(0, 32)}`;
  let p = rsaKeyCache.get(cacheKey);
  if (!p) {
    p = crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    rsaKeyCache.set(cacheKey, p);
    if (rsaKeyCache.size > 32) rsaKeyCache.delete(rsaKeyCache.keys().next().value as string);
  }
  return p;
}

/** Verifikasi tanda tangan RS256 dengan kunci publik JWK. */
export async function verifyRs256Signature(parts: JwtParts, jwk: RsaJwk): Promise<boolean> {
  if (parts.header.alg !== 'RS256') return false;
  const key = await importRsa(jwk);
  return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, parts.signature, parts.signingInput);
}

/** Bandingkan dua string tanpa bocor waktu (untuk token/ID pendek). */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
