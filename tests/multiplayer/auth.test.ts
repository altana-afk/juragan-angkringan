import { describe, expect, it } from 'vitest';
import { AuthError, FirebaseVerifier, issueDevToken, verifyDevToken } from '../../server/multiplayer/src/auth/identity';
import { base64UrlEncode, signHs256, verifyHs256, type RsaJwk } from '../../server/multiplayer/src/auth/jwt';
import { issueTicket, verifyTicket } from '../../server/multiplayer/src/auth/ticket';
import { ConfigError, parseConfig } from '../../server/multiplayer/src/config';
import { hashPassword, verifyPassword } from '../../server/multiplayer/src/crypto/password';

const PROJECT = 'juragan-angkringan';
const NOW = Date.UTC(2026, 11, 2, 5, 0, 0);
const SECRET = 'x'.repeat(40);

async function rsaPair(kid: string): Promise<{ jwk: RsaJwk; sign: (payload: Record<string, unknown>, header?: Record<string, unknown>) => Promise<string> }> {
  const pair = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  const pub = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey;
  return {
    jwk: { kid, kty: 'RSA', n: pub.n!, e: pub.e!, alg: 'RS256' },
    async sign(payload, header = { alg: 'RS256', kid, typ: 'JWT' }) {
      const input = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(payload))}`;
      const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(input)));
      return `${input}.${base64UrlEncode(sig)}`;
    },
  };
}

function firebaseClaims(over: Record<string, unknown> = {}): Record<string, unknown> {
  const iat = Math.floor(NOW / 1000) - 60;
  return { iss: `https://securetoken.google.com/${PROJECT}`, aud: PROJECT, sub: 'uid_123', iat, auth_time: iat, exp: iat + 3600, ...over };
}

describe('verifikasi token Firebase (server)', async () => {
  const key = await rsaPair('kunci-1');
  const other = await rsaPair('kunci-2');
  let fetches = 0;
  const verifier = new FirebaseVerifier(
    PROJECT,
    async () => {
      fetches++;
      return { keys: [key.jwk], maxAgeSec: 3600 };
    },
    () => NOW,
  );

  it('token asli diterima, uid diambil dari token', async () => {
    expect(await verifier.verify(await key.sign(firebaseClaims()))).toEqual({ uid: 'uid_123' });
  });

  it('kunci publik di-cache (tidak diambil ulang tiap request)', async () => {
    const before = fetches;
    await verifier.verify(await key.sign(firebaseClaims()));
    await verifier.verify(await key.sign(firebaseClaims()));
    expect(fetches).toBe(before);
  });

  const cases: [string, () => Promise<string>, string][] = [
    ['kedaluwarsa', () => key.sign(firebaseClaims({ exp: Math.floor(NOW / 1000) - 3600 })), 'expired'],
    ['project lain', () => key.sign(firebaseClaims({ aud: 'project-lain' })), 'aud'],
    ['penerbit lain', () => key.sign(firebaseClaims({ iss: 'https://evil.example' })), 'iss'],
    ['tanpa uid', () => key.sign(firebaseClaims({ sub: '' })), 'sub'],
    ['ditandatangani kunci lain (kid sama)', () => other.sign(firebaseClaims(), { alg: 'RS256', kid: 'kunci-1' }), 'signature'],
    ['kid tidak dikenal', () => other.sign(firebaseClaims()), 'unknown_kid'],
    ['alg none', async () => `${base64UrlEncode('{"alg":"none","kid":"kunci-1"}')}.${base64UrlEncode(JSON.stringify(firebaseClaims()))}.`, 'alg'],
    ['bentuk rusak', async () => 'abc.def', 'malformed'],
  ];
  for (const [label, make, reason] of cases) {
    it(`ditolak: ${label}`, async () => {
      await expect(verifier.verify(await make())).rejects.toMatchObject({ reason });
    });
  }

  it('isi token yang diubah setelah ditandatangani ditolak', async () => {
    const token = await key.sign(firebaseClaims());
    const [h, , s] = token.split('.');
    const forged = `${h}.${base64UrlEncode(JSON.stringify(firebaseClaims({ sub: 'admin' })))}.${s}`;
    await expect(verifier.verify(forged)).rejects.toBeInstanceOf(AuthError);
  });
});

describe('token dev, HS256, dan tiket room', () => {
  it('HS256: tanda tangan salah ditolak', async () => {
    const t = await signHs256({ a: 1 }, SECRET);
    expect(await verifyHs256(t, SECRET)).toEqual({ a: 1 });
    await expect(verifyHs256(t, 'y'.repeat(40))).rejects.toThrow();
  });

  it('token dev: nama valid saja, kedaluwarsa ditolak', async () => {
    const t = await issueDevToken('budi_01', SECRET, NOW);
    expect(await verifyDevToken(t, SECRET, NOW)).toEqual({ uid: 'dev_budi_01', devName: 'budi_01' });
    await expect(verifyDevToken(t, SECRET, NOW + 2 * 3600_000)).rejects.toMatchObject({ reason: 'expired' });
    await expect(issueDevToken('<script>', SECRET, NOW)).rejects.toBeInstanceOf(AuthError);
  });

  it('tiket hanya berlaku untuk satu room, 60 detik', async () => {
    const { token } = await issueTicket({ uid: 'u1', username: 'budi', roomId: 'abcdefghjk' }, SECRET, NOW);
    const t = await verifyTicket(token, 'abcdefghjk', SECRET, NOW + 30_000);
    expect(t).toMatchObject({ uid: 'u1', username: 'budi', roomId: 'abcdefghjk' });
    expect(t.nonce).toMatch(/[0-9a-f-]{36}/);
    await expect(verifyTicket(token, 'zzzzzzzzzz', SECRET, NOW)).rejects.toMatchObject({ reason: 'ticket_room' });
    await expect(verifyTicket(token, 'abcdefghjk', SECRET, NOW + 120_000)).rejects.toMatchObject({ reason: 'ticket_expired' });
    await expect(verifyTicket(token, 'abcdefghjk', 'z'.repeat(40), NOW)).rejects.toMatchObject({ reason: 'ticket_signature' });
  });
});

describe('konfigurasi server', () => {
  const base = { TICKET_SECRET: SECRET, FIREBASE_PROJECT_ID: PROJECT };
  it('login dev ditolak di produksi/staging', () => {
    expect(() => parseConfig({ ...base, ENVIRONMENT: 'production', AUTH_MODE: 'dev', DEV_AUTH_SECRET: SECRET })).toThrow(ConfigError);
    expect(() => parseConfig({ ...base, ENVIRONMENT: 'staging', AUTH_MODE: 'dev', DEV_AUTH_SECRET: SECRET })).toThrow(ConfigError);
  });
  it('secret tiket wajib panjang', () => {
    expect(() => parseConfig({ ...base, TICKET_SECRET: 'pendek' })).toThrow(ConfigError);
  });
  it('nilai bawaan aman', () => {
    const c = parseConfig({ ...base, ENVIRONMENT: 'production' });
    expect(c.authMode).toBe('firebase');
    expect(c.timeScale).toBe(96);
    expect(c.maxActiveRooms).toBe(10);
  });
});

describe('password room', () => {
  it('di-hash dengan salt, bisa diverifikasi, dan tidak disimpan polos', async () => {
    const h1 = await hashPassword('rahasia1');
    const h2 = await hashPassword('rahasia1');
    expect(h1).not.toContain('rahasia1');
    expect(h1).not.toBe(h2);
    expect(await verifyPassword('rahasia1', h1)).toBe(true);
    expect(await verifyPassword('rahasia2', h1)).toBe(false);
    expect(await verifyPassword('rahasia1', 'format-salah')).toBe(false);
  });
});
