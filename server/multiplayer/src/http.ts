/** Helper HTTP: JSON, error, CORS, pembacaan body dengan batas ukuran, pembatas frekuensi. */
import { MP_CONFIG } from '../../../src/multiplayer/shared/config';
import type { ApiErrorCode } from '../../../src/multiplayer/shared/lobby';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export function corsHeaders(origin: string | null, allowed: readonly string[]): Record<string, string> {
  const ok = origin !== null && (allowed.includes(origin) || allowed.includes('*'));
  return ok
    ? {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
      }
    : { Vary: 'Origin' };
}

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
}

export function errorResponse(e: HttpError, headers: Record<string, string> = {}): Response {
  return json({ error: e.code, message: e.message }, e.status, headers);
}

/** Baca body JSON; tolak jika lebih besar dari batas atau bukan objek. */
export async function readJson<T extends object>(req: Request, maxBytes: number = MP_CONFIG.net.maxHttpBodyBytes): Promise<Partial<T>> {
  const declared = Number(req.headers.get('content-length') ?? 0);
  if (declared > maxBytes) throw new HttpError(413, 'payload_too_large', 'Data terlalu besar.');
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, 'payload_too_large', 'Data terlalu besar.');
  if (!text) return {};
  try {
    const data = JSON.parse(text) as unknown;
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error();
    return data as Partial<T>;
  } catch {
    throw new HttpError(400, 'bad_request', 'Format data tidak valid.');
  }
}

/**
 * Pembatas frekuensi sederhana di memori isolate (jendela geser).
 * Best-effort: tiap isolate Cloudflare punya hitungan sendiri. Batas penting (jumlah room,
 * kapasitas, penguncian password) tetap dijaga database.
 */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  allow(key: string, now: number): boolean {
    const list = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (list.length >= this.limit) {
      this.hits.set(key, list);
      return false;
    }
    list.push(now);
    this.hits.set(key, list);
    if (this.hits.size > 5000) this.hits.delete(this.hits.keys().next().value as string);
    return true;
  }
}
