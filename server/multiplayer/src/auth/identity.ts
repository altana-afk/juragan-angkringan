/**
 * Identitas pemain: verifikasi token login.
 *
 * - Produksi: token ID Firebase (yang sama dipakai login game sekarang). Diverifikasi di server
 *   dengan kunci publik Google — userId dari client TIDAK pernah dipercaya.
 * - Pengembangan lokal saja: token dev HS256 (AUTH_MODE=dev) agar dua tab/perangkat bisa diuji
 *   tanpa akun Firebase. Mode ini ditolak keras jika ENVIRONMENT=production (lihat config.ts).
 */
import { decodeJwt, signHs256, verifyHs256, verifyRs256Signature, type RsaJwk } from './jwt';

export interface VerifiedUser {
  uid: string;
  /** Nama dari token (hanya mode dev). Mode Firebase mengambil username dari profil Firestore. */
  devName?: string;
}

export class AuthError extends Error {
  constructor(readonly reason: string) {
    super(reason);
  }
}

export const GOOGLE_JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

export type JwksFetcher = () => Promise<{ keys: RsaJwk[]; maxAgeSec: number }>;

/** Ambil kunci publik Google (dipakai di Worker). */
export const fetchGoogleJwks: JwksFetcher = async () => {
  const res = await fetch(GOOGLE_JWKS_URL);
  if (!res.ok) throw new AuthError('jwks_unavailable');
  const body = (await res.json()) as { keys?: RsaJwk[] };
  const cc = res.headers.get('cache-control') ?? '';
  const maxAge = Number(/max-age=(\d+)/.exec(cc)?.[1] ?? 3600);
  return { keys: Array.isArray(body.keys) ? body.keys : [], maxAgeSec: Math.min(Math.max(maxAge, 60), 6 * 3600) };
};

/** Verifikator token Firebase dengan cache kunci di memori isolate. */
export class FirebaseVerifier {
  private keys: RsaJwk[] = [];
  private expiresAt = 0;
  private loading: Promise<void> | null = null;

  constructor(
    private readonly projectId: string,
    private readonly fetcher: JwksFetcher = fetchGoogleJwks,
    private readonly now: () => number = Date.now,
  ) {
    if (!projectId) throw new Error('FIREBASE_PROJECT_ID kosong');
  }

  private async keyFor(kid: string): Promise<RsaJwk | undefined> {
    const fresh = this.now() < this.expiresAt;
    let key = fresh ? this.keys.find((k) => k.kid === kid) : undefined;
    if (key) return key;
    // Kunci belum ada / kedaluwarsa / Google memutar kunci → ambil ulang sekali.
    this.loading ??= this.fetcher()
      .then(({ keys, maxAgeSec }) => {
        this.keys = keys;
        this.expiresAt = this.now() + maxAgeSec * 1000;
      })
      .finally(() => {
        this.loading = null;
      });
    await this.loading;
    key = this.keys.find((k) => k.kid === kid);
    return key;
  }

  async verify(token: string): Promise<VerifiedUser> {
    let parts;
    try {
      parts = decodeJwt(token);
    } catch {
      throw new AuthError('malformed');
    }
    const { header, payload } = parts;
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw new AuthError('alg');
    const nowSec = Math.floor(this.now() / 1000);
    const skew = 60;
    if (typeof payload.exp !== 'number' || payload.exp + skew < nowSec) throw new AuthError('expired');
    if (typeof payload.iat !== 'number' || payload.iat - skew > nowSec) throw new AuthError('iat');
    if (typeof payload.auth_time === 'number' && payload.auth_time - skew > nowSec) throw new AuthError('auth_time');
    if (payload.aud !== this.projectId) throw new AuthError('aud');
    if (payload.iss !== `https://securetoken.google.com/${this.projectId}`) throw new AuthError('iss');
    if (typeof payload.sub !== 'string' || payload.sub.length === 0 || payload.sub.length > 128) throw new AuthError('sub');
    const jwk = await this.keyFor(header.kid);
    if (!jwk) throw new AuthError('unknown_kid');
    if (!(await verifyRs256Signature(parts, jwk))) throw new AuthError('signature');
    return { uid: payload.sub };
  }
}

// ---------------------------------------------------------------------------
// Mode dev (lokal saja)
// ---------------------------------------------------------------------------

const DEV_NAME_RE = /^[A-Za-z0-9_]{3,16}$/;

export async function issueDevToken(name: string, secret: string, nowMs: number = Date.now()): Promise<string> {
  if (!DEV_NAME_RE.test(name)) throw new AuthError('dev_name');
  const iat = Math.floor(nowMs / 1000);
  return signHs256({ sub: `dev_${name.toLowerCase()}`, name, iat, exp: iat + 3600, typ: 'dev' }, secret);
}

export async function verifyDevToken(token: string, secret: string, nowMs: number = Date.now()): Promise<VerifiedUser> {
  let payload;
  try {
    payload = await verifyHs256(token, secret);
  } catch {
    throw new AuthError('signature');
  }
  if (payload.typ !== 'dev') throw new AuthError('typ');
  if (typeof payload.exp !== 'number' || payload.exp < Math.floor(nowMs / 1000)) throw new AuthError('expired');
  if (typeof payload.sub !== 'string' || typeof payload.name !== 'string' || !DEV_NAME_RE.test(payload.name)) throw new AuthError('sub');
  return { uid: payload.sub, devName: payload.name };
}
