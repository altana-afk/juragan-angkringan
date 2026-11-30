/**
 * AdValidator: validasi semua data iklan dari luar. Murni (tanpa DOM), mudah dites.
 *
 * - Respons konfigurasi: tipe, batas angka aman (interval, TTL, ukuran, timeout), daftar materi.
 * - Metadata materi: id, slot & rasio, URL (https atau asal yang sama, domain diizinkan, tanpa kredensial,
 *   bukan alamat lokal/privat), MIME yang diizinkan, ukuran, masa berlaku, status kampanye.
 * - File: tanda tangan (magic bytes) harus sesuai MIME; ukuran tidak melebihi batas.
 *
 * Materi iklan hanya boleh berupa gambar PNG/JPEG/WebP. HTML, JavaScript, SVG, dan iframe tidak pernah dimuat.
 */
import type { AdAspect } from './billboard/billboardTypes';
import type { AdClientConfig, AdConfigResponse, AdCreative, AdMime } from './AdTypes';

export const ALL_MIMES: readonly AdMime[] = ['image/png', 'image/jpeg', 'image/webp'];
const ASPECTS: readonly AdAspect[] = ['2:1', '3:1', '16:9'];
const ASPECT_VALUE: Record<AdAspect, number> = { '2:1': 2, '3:1': 3, '16:9': 16 / 9 };
const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/i;

/** Batas keras yang tidak bisa dilonggarkan backend. */
export const LIMITS = {
  minRotationFloor: 10,
  rotationMax: 3600,
  cacheTtlMin: 60,
  cacheTtlMax: 7 * 24 * 3600,
  maxCreativeBytesCeil: 2 * 1024 * 1024,
  timeoutMin: 1000,
  timeoutMax: 20000,
  refreshMin: 120,
  refreshMax: 24 * 3600,
  maxCreatives: 100,
  maxDimension: 4096,
  aspectTolerance: 0.03,
} as const;

export const DEFAULT_CLIENT_CONFIG: AdClientConfig = {
  enabled: true,
  rotationSeconds: 30,
  minRotationSeconds: 15,
  cacheTtlSeconds: 24 * 3600,
  maxCreativeBytes: 512 * 1024,
  allowedMimes: ALL_MIMES,
  allowedHosts: [],
  timeoutMs: 8000,
  offlineFallback: true,
  refreshSeconds: 15 * 60,
};

export class AdValidationError extends Error {}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const fail = (msg: string): never => {
  throw new AdValidationError(msg);
};

function num(v: unknown, name: string, min: number, max: number, fallback: number): number {
  if (v === undefined) return fallback;
  if (typeof v !== 'number' || !Number.isFinite(v)) return fail(`${name} harus angka`);
  if (v < min || v > max) return fail(`${name} harus ${min}–${max}`);
  return v;
}

function bool(v: unknown, name: string, fallback: boolean): boolean {
  if (v === undefined) return fallback;
  if (typeof v !== 'boolean') return fail(`${name} harus true/false`);
  return v;
}

function hostname(h: unknown): string {
  if (typeof h !== 'string' || !/^[a-z0-9.-]{1,253}$/i.test(h) || h.startsWith('.') || h.endsWith('.')) return fail(`allowedHosts berisi domain tidak valid`);
  return h.toLowerCase();
}

export function validateClientConfig(raw: unknown): AdClientConfig {
  if (!isRecord(raw)) return fail('config harus objek');
  const d = DEFAULT_CLIENT_CONFIG;
  const minRotation = num(raw.minRotationSeconds, 'minRotationSeconds', LIMITS.minRotationFloor, LIMITS.rotationMax, d.minRotationSeconds);
  const rotation = num(raw.rotationSeconds, 'rotationSeconds', LIMITS.minRotationFloor, LIMITS.rotationMax, d.rotationSeconds);
  let mimes: AdMime[] = [...d.allowedMimes];
  if (raw.allowedMimes !== undefined) {
    if (!Array.isArray(raw.allowedMimes) || !raw.allowedMimes.length) return fail('allowedMimes harus array tidak kosong');
    mimes = raw.allowedMimes.map((m) => (ALL_MIMES.includes(m as AdMime) ? (m as AdMime) : fail(`MIME "${String(m)}" tidak diizinkan (hanya PNG, JPEG, WebP)`)));
  }
  let hosts: string[] = [];
  if (raw.allowedHosts !== undefined) {
    if (!Array.isArray(raw.allowedHosts) || raw.allowedHosts.length > 20) return fail('allowedHosts harus array (maks 20)');
    hosts = raw.allowedHosts.map(hostname);
  }
  return {
    enabled: bool(raw.enabled, 'enabled', d.enabled),
    rotationSeconds: Math.max(rotation, minRotation),
    minRotationSeconds: minRotation,
    cacheTtlSeconds: num(raw.cacheTtlSeconds, 'cacheTtlSeconds', LIMITS.cacheTtlMin, LIMITS.cacheTtlMax, d.cacheTtlSeconds),
    maxCreativeBytes: num(raw.maxCreativeBytes, 'maxCreativeBytes', 1024, LIMITS.maxCreativeBytesCeil, d.maxCreativeBytes),
    allowedMimes: mimes,
    allowedHosts: hosts,
    timeoutMs: num(raw.timeoutMs, 'timeoutMs', LIMITS.timeoutMin, LIMITS.timeoutMax, d.timeoutMs),
    offlineFallback: bool(raw.offlineFallback, 'offlineFallback', d.offlineFallback),
    refreshSeconds: num(raw.refreshSeconds, 'refreshSeconds', LIMITS.refreshMin, LIMITS.refreshMax, d.refreshSeconds),
  };
}

/** Alamat yang tidak boleh dihubungi (lokal / jaringan privat / metadata cloud). */
export function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (h === '::1' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80')) return h.includes(':');
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

/**
 * Periksa URL gambar. `origin` = asal halaman game; `base` = alamat konfigurasi (path relatif diselesaikan
 * terhadapnya dan hanya boleh berakhir di asal yang sama). Mengembalikan URL absolut yang aman dipakai fetch.
 */
export function validateCreativeUrl(url: unknown, config: AdClientConfig, origin: string, base: string = origin): string {
  if (typeof url !== 'string' || !url || url.length > 2048) return fail('url materi kosong/terlalu panjang');
  let u: URL;
  try {
    u = new URL(url, base);
  } catch {
    return fail('url materi tidak valid');
  }
  if (u.username || u.password) return fail('url materi tidak boleh berisi kredensial');
  const sameOrigin = u.origin === new URL(origin).origin;
  if (sameOrigin) return u.href; // sumber demo lokal / backend di domain yang sama
  // Backend iklan sendiri (asal alamat konfigurasi) dipercaya, asal HTTPS.
  if (u.origin === new URL(base).origin && u.protocol === 'https:' && !isPrivateHost(u.hostname)) return u.href;
  if (u.protocol !== 'https:') return fail('url materi harus HTTPS');
  if (isPrivateHost(u.hostname)) return fail('url materi menuju alamat lokal/privat');
  if (!config.allowedHosts.includes(u.hostname.toLowerCase())) return fail(`domain "${u.hostname}" tidak ada di allowedHosts`);
  return u.href;
}

export function aspectMatches(width: number, height: number, aspect: AdAspect): boolean {
  return Math.abs(width / height / ASPECT_VALUE[aspect] - 1) <= LIMITS.aspectTolerance;
}

export function validateCreative(raw: unknown, config: AdClientConfig, origin: string, base: string = origin): AdCreative {
  if (!isRecord(raw)) return fail('materi harus objek');
  const id = typeof raw.id === 'string' && ID.test(raw.id) ? raw.id : fail('id materi tidak valid');
  const where = (m: string): string => `materi ${id}: ${m}`;
  const wrap = <T>(f: () => T): T => {
    try {
      return f();
    } catch (e) {
      return fail(where((e as Error).message));
    }
  };
  const campaignId = typeof raw.campaignId === 'string' && ID.test(raw.campaignId) ? raw.campaignId : fail(where('campaignId tidak valid'));
  const slot = typeof raw.slot === 'string' && ID.test(raw.slot) ? raw.slot : fail(where('slot tidak valid'));
  const aspect = ASPECTS.includes(raw.aspect as AdAspect) ? (raw.aspect as AdAspect) : fail(where('aspect tidak valid'));
  const url = wrap(() => validateCreativeUrl(raw.url, config, origin, base));
  const mime = config.allowedMimes.includes(raw.mime as AdMime) ? (raw.mime as AdMime) : fail(where(`MIME "${String(raw.mime)}" tidak diizinkan`));
  const width = wrap(() => num(raw.width, 'width', 16, LIMITS.maxDimension, NaN));
  const height = wrap(() => num(raw.height, 'height', 8, LIMITS.maxDimension, NaN));
  if (!Number.isInteger(width) || !Number.isInteger(height)) return fail(where('ukuran harus bilangan bulat'));
  if (!aspectMatches(width, height, aspect)) return fail(where(`ukuran ${width}×${height} tidak sesuai rasio ${aspect}`));
  const bytes = wrap(() => num(raw.bytes, 'bytes', 1, config.maxCreativeBytes, NaN));
  const time = (v: unknown, name: string): number => {
    const t = typeof v === 'string' ? Date.parse(v) : typeof v === 'number' ? v : NaN;
    return Number.isFinite(t) ? t : fail(where(`${name} bukan tanggal`));
  };
  const startsAt = time(raw.startsAt, 'startsAt');
  const endsAt = time(raw.endsAt, 'endsAt');
  if (endsAt <= startsAt) return fail(where('endsAt harus setelah startsAt'));
  const priority = wrap(() => num(raw.priority, 'priority', 0, 100, 0));
  const weight = wrap(() => num(raw.weight, 'weight', 1, 10, 1));
  const status = raw.status === undefined ? 'active' : ['active', 'paused', 'ended'].includes(raw.status as string) ? (raw.status as AdCreative['status']) : fail(where('status tidak valid'));
  return { id, campaignId, slot, aspect, url, mime, width, height, bytes, startsAt, endsAt, priority: Math.round(priority), weight: Math.round(weight), status };
}

/**
 * Validasi respons konfigurasi. Materi yang tidak valid dibuang satu per satu (dilaporkan di `rejected`)
 * supaya satu materi rusak tidak mematikan semua iklan; struktur respons yang rusak = error.
 */
export function validateConfigResponse(raw: unknown, origin: string, base: string = origin): { response: AdConfigResponse; rejected: string[] } {
  if (!isRecord(raw)) return fail('respons iklan harus objek');
  const config = validateClientConfig(raw.config ?? {});
  if (raw.creatives !== undefined && !Array.isArray(raw.creatives)) return fail('creatives harus array');
  const list = (raw.creatives as unknown[] | undefined) ?? [];
  if (list.length > LIMITS.maxCreatives) return fail(`terlalu banyak materi (maks ${LIMITS.maxCreatives})`);
  const creatives: AdCreative[] = [];
  const rejected: string[] = [];
  const seen = new Set<string>();
  for (const c of list) {
    try {
      const v = validateCreative(c, config, origin, base);
      if (seen.has(v.id)) throw new AdValidationError(`materi ${v.id}: id ganda`);
      seen.add(v.id);
      creatives.push(v);
    } catch (e) {
      rejected.push((e as Error).message);
    }
  }
  let disabledBillboards: string[] = [];
  if (raw.disabledBillboards !== undefined) {
    if (!Array.isArray(raw.disabledBillboards) || raw.disabledBillboards.length > 500) return fail('disabledBillboards harus array (maks 500)');
    disabledBillboards = raw.disabledBillboards.filter((id): id is string => typeof id === 'string' && /^bb-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id));
  }
  return { response: { config, creatives, demo: raw.demo === true, disabledBillboards }, rejected };
}

/** Materi boleh tampil sekarang (kampanye aktif & dalam periode). */
export function isCreativeLive(c: AdCreative, now: number): boolean {
  return c.status === 'active' && now >= c.startsAt && now < c.endsAt;
}

/** MIME dari tanda tangan file (magic bytes), atau null bila bukan PNG/JPEG/WebP. */
export function sniffMime(bytes: Uint8Array): AdMime | null {
  const b = (i: number): number => bytes[i] ?? -1;
  if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47 && b(4) === 0x0d && b(5) === 0x0a && b(6) === 0x1a && b(7) === 0x0a) return 'image/png';
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return 'image/jpeg';
  if (b(0) === 0x52 && b(1) === 0x49 && b(2) === 0x46 && b(3) === 0x46 && b(8) === 0x57 && b(9) === 0x45 && b(10) === 0x42 && b(11) === 0x50) return 'image/webp';
  return null;
}

/** Validasi isi file hasil unduhan terhadap metadata materi & batas konfigurasi. */
export function validateCreativeBytes(bytes: Uint8Array, creative: AdCreative, config: AdClientConfig, contentType?: string | null): void {
  if (bytes.length === 0) fail(`materi ${creative.id}: file kosong`);
  if (bytes.length > Math.min(config.maxCreativeBytes, creative.bytes)) fail(`materi ${creative.id}: file ${bytes.length} byte melebihi batas`);
  const sniffed = sniffMime(bytes);
  if (sniffed !== creative.mime) fail(`materi ${creative.id}: isi file bukan ${creative.mime}`);
  if (contentType) {
    const ct = contentType.split(';')[0]?.trim().toLowerCase();
    if (ct && ct !== creative.mime) fail(`materi ${creative.id}: Content-Type ${ct} tidak sesuai`);
  }
}

/** Ukuran gambar setelah dibuka harus sama dengan metadata. */
export function validateDecodedSize(width: number, height: number, creative: AdCreative): void {
  if (width !== creative.width || height !== creative.height) fail(`materi ${creative.id}: ukuran asli ${width}×${height}, metadata ${creative.width}×${creative.height}`);
}
