/**
 * AdNetworkAdapter: cara game mengambil konfigurasi & file materi iklan lewat jaringan.
 *
 * Milestone 2 memakai satu sumber HTTP (`HttpAdSource`): GET konfigurasi (JSON) lalu GET tiap gambar.
 * Sumbernya backend iklan (Milestone 3, alamat dari VITE_ADS_CONFIG_URL) atau berkas demo lokal
 * (public/ads-demo, hanya dengan ?adsdemo). Adapter jaringan iklan pihak ketiga (AdProviderAdapter)
 * berada di backend Milestone 3, bukan di game, supaya kredensial tidak pernah ada di frontend.
 *
 * Aturan jaringan: tiap permintaan punya batas waktu, ukuran dibatasi, tanpa cookie/kredensial,
 * tidak mengikuti redirect ke asal lain, dan jumlah permintaan per jam dibatasi.
 */
import type { AdCreative } from './AdTypes';

export interface AdSource {
  /** Ambil konfigurasi mentah (divalidasi AdValidator). */
  fetchConfig(timeoutMs: number): Promise<unknown>;
  /** Ambil isi file materi (divalidasi AdValidator). */
  fetchCreative(creative: AdCreative, timeoutMs: number, maxBytes: number): Promise<{ bytes: Uint8Array; contentType: string | null }>;
  /**
   * Kirim laporan ke backend (POST /api/ads/request & /api/ads/impression). Tidak ada di sumber demo statis.
   */
  report?(endpoint: 'request' | 'impression', body: unknown, timeoutMs: number): Promise<void>;
}

export class AdNetworkError extends Error {
  constructor(
    message: string,
    /** true = layak dicoba lagi nanti (jaringan/timeout/5xx). */
    readonly retryable: boolean,
  ) {
    super(message);
  }
}

/** Jeda coba ulang konfigurasi setelah gagal ke-n (ms). null = berhenti sampai jaringan kembali. */
export function retryDelayMs(attempt: number): number | null {
  const steps = [5_000, 15_000, 45_000, 120_000, 300_000];
  return attempt < steps.length ? (steps[attempt] as number) : null;
}

/** Penjatah permintaan: maksimal `limit` per jendela waktu bergeser. */
export class RequestBudget {
  private stamps: number[] = [];
  constructor(
    private readonly limit = 40,
    private readonly windowMs = 3_600_000,
  ) {}
  take(now: number): boolean {
    this.stamps = this.stamps.filter((t) => now - t < this.windowMs);
    if (this.stamps.length >= this.limit) return false;
    this.stamps.push(now);
    return true;
  }
}

async function fetchWithTimeout(url: string, timeoutMs: number, accept: string): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', headers: { Accept: accept } });
    if (!res.ok) throw new AdNetworkError(`HTTP ${res.status}`, res.status >= 500 || res.status === 429);
    return res;
  } catch (e) {
    if (e instanceof AdNetworkError) throw e;
    throw new AdNetworkError(ctrl.signal.aborted ? 'batas waktu habis' : 'jaringan gagal', true);
  } finally {
    clearTimeout(timer);
  }
}

/** Baca isi respons dengan batas ukuran (berhenti segera bila melebihi). */
async function readLimited(res: Response, maxBytes: number): Promise<Uint8Array> {
  const declared = Number(res.headers.get('Content-Length'));
  if (Number.isFinite(declared) && declared > maxBytes) throw new AdNetworkError('file terlalu besar', false);
  if (!res.body) {
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.length > maxBytes) throw new AdNetworkError('file terlalu besar', false);
    return buf;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) {
      await reader.cancel();
      throw new AdNetworkError('file terlalu besar', false);
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

export class HttpAdSource implements AdSource {
  /** Konfigurasi JSON maks 256 KB. */
  static readonly MAX_CONFIG_BYTES = 256 * 1024;
  readonly configUrl: string;
  /** Alamat dasar API backend (…/api/ads/); null = sumber statis tanpa laporan. */
  readonly apiBase: string | null;
  readonly report?: AdSource['report'];

  constructor(configUrl: string, apiBase: string | null = null) {
    this.configUrl = configUrl;
    this.apiBase = apiBase;
    if (apiBase) this.report = (endpoint, body, timeoutMs) => this.post(endpoint, body, timeoutMs);
  }

  private async post(endpoint: 'request' | 'impression', body: unknown, timeoutMs: number): Promise<void> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(new URL(endpoint, this.apiBase as string).href, {
        method: 'POST',
        body: JSON.stringify(body),
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
      });
      if (!res.ok) throw new AdNetworkError(`HTTP ${res.status}`, res.status >= 500 || res.status === 429);
    } catch (e) {
      if (e instanceof AdNetworkError) throw e;
      throw new AdNetworkError('jaringan gagal', true);
    } finally {
      clearTimeout(timer);
    }
  }

  async fetchConfig(timeoutMs: number): Promise<unknown> {
    const res = await fetchWithTimeout(this.configUrl, timeoutMs, 'application/json');
    const bytes = await readLimited(res, HttpAdSource.MAX_CONFIG_BYTES);
    try {
      return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
    } catch {
      throw new AdNetworkError('konfigurasi bukan JSON', false);
    }
  }

  async fetchCreative(creative: AdCreative, timeoutMs: number, maxBytes: number): Promise<{ bytes: Uint8Array; contentType: string | null }> {
    const res = await fetchWithTimeout(creative.url, timeoutMs, creative.mime);
    return { bytes: await readLimited(res, maxBytes), contentType: res.headers.get('Content-Type') };
  }
}
