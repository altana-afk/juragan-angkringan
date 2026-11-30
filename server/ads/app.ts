/**
 * Backend iklan Juragan Angkringan (Milestone 3). Terpisah dari game: game hanya membaca /api/ads/*.
 *
 * Publik (dipakai game):
 *   GET  /api/ads/config            konfigurasi + materi aktif (format src/ads/AdTypes.ts)
 *   GET  /api/ads/creatives/:id     file materi (dilayani backend; provider tidak dihubungi game langsung)
 *   GET  /api/ads/placements        slot & billboard
 *   POST /api/ads/request           game memuat peta → permintaan slot per billboard (dasar fill rate)
 *   POST /api/ads/impression        diagnostik render/visible dari game (anti-replay; BUKAN impresi berbayar)
 * Admin (token Bearer; viewer = baca saja):
 *   POST /api/admin/login · GET /api/admin/me
 *   GET  /api/admin/overview · /billboards · /providers · /analytics · /settings · /slots
 *   PUT  /api/admin/billboards/:id · /providers/:id · /settings · /slots/:id   (admin)
 *   POST /api/admin/providers/:id/test                                          (admin)
 *   GET  /api/admin/creatives      materi yang sedang tayang dari provider aktif (viewer)
 * Dashboard (Milestone 5): GET /admin/ → file statis hasil `npm run admin:build` (server/ads/dashboard-dist).
 *
 * Keamanan: CORS allowlist, rate limit per IP, batas body 32 KB, validasi semua input, header keamanan,
 * timeout, HTTPS wajib di produksi (di belakang proxy TLS), kredensial provider terenkripsi & tidak pernah dikirim balik.
 */
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import type { AdProviderAdapter } from './providers/AdProviderAdapter.ts';
import { ADAPTERS } from './providers/registry.ts';
import { encryptSecret, hashPassword, maskIp, RateLimiter, readSession, signSession, verifyPassword, type Session } from './security.ts';
import { Store } from './store.ts';
import type { Creative, DailyStat, Role } from './types.ts';
import { BadRequest, BILLBOARD_ID, bool, day, ID, int, isRecord, obj, onlyKeys, parseDay, patchSettings, str } from './validate.ts';

export interface AdsServerOptions {
  dataDir: string;
  mapsDir: string;
  slotsFile: string;
  demoDir: string;
  /** Folder hasil build dashboard admin (opsional; tanpa folder ini /admin/ menjawab 404). */
  adminDir?: string;
  /** Asal (origin) yang boleh memanggil API dari browser. */
  corsOrigins: string[];
  sessionSecret: string;
  /** Kunci enkripsi kredensial provider. */
  secretKey: string;
  users: { name: string; role: Role; passwordHash: string }[];
  /** Tolak permintaan non-HTTPS (dibaca dari X-Forwarded-Proto bila trustProxy). */
  requireHttps: boolean;
  trustProxy: boolean;
  now?: () => number;
  log?: (line: string) => void;
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const MAX_BODY = 32 * 1024;
/** Jenis file yang boleh dilayani dari folder dashboard. */
const ADMIN_MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};
/** CSP dashboard: hanya skrip, gaya, gambar & API dari asal yang sama. */
const ADMIN_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const PROVIDER_TIMEOUT_MS = 5000;
const SESSION_MS = 8 * 3600_000;
const REPLAY_WINDOW_MS = 10 * 60_000;
const NONCE_TTL_MS = 24 * 3600_000;
/** Hash palsu untuk nama pengguna yang tidak ada (waktu verifikasi tetap sama). */
const DUMMY_HASH = hashPassword('tidak-ada-pengguna');

function withTimeout<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new HttpError(504, `${what}: batas waktu habis`)), ms);
    p.then((v) => (clearTimeout(t), resolve(v)), (e: unknown) => (clearTimeout(t), reject(e)));
  });
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const type = (req.headers['content-type'] ?? '').split(';')[0]?.trim();
  if (type !== 'application/json') throw new HttpError(415, 'Content-Type harus application/json');
  const declared = Number(req.headers['content-length']);
  if (Number.isFinite(declared) && declared > MAX_BODY) throw new HttpError(413, 'body terlalu besar');
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > MAX_BODY) throw new HttpError(413, 'body terlalu besar');
    chunks.push(c as Buffer);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } catch {
    throw new BadRequest('body bukan JSON valid');
  }
}

export interface AdsApp {
  server: Server;
  store: Store;
  ready: Promise<void>;
  close(): Promise<void>;
}

export function createAdsApp(opts: AdsServerOptions): AdsApp {
  const now = opts.now ?? (() => Date.now());
  const log = opts.log ?? ((l: string) => console.log(l));
  const store = new Store(opts.dataDir, opts.mapsDir, opts.slotsFile, now());
  const adapters = new Map<string, AdProviderAdapter>();
  const limits = {
    public: new RateLimiter(120, 120),
    write: new RateLimiter(20, 30),
    login: new RateLimiter(5, 5),
    admin: new RateLimiter(120, 240),
  };

  async function initProviders(): Promise<void> {
    for (const p of store.data.providers) {
      const make = ADAPTERS[p.adapter];
      if (!make) continue;
      const a = make({ demoDir: opts.demoDir });
      await a.initialize(p.config, null).catch(() => undefined);
      adapters.set(p.id, a);
    }
  }
  const ready = initProviders();

  function activeAdapter(): AdProviderAdapter | null {
    const row = store.provider(store.data.settings.activeProvider);
    return row?.enabled ? (adapters.get(row.id) ?? null) : null;
  }

  async function liveCreatives(t: number): Promise<Creative[]> {
    const a = activeAdapter();
    if (!a || !store.data.settings.game.enabled) return [];
    const out: Creative[] = [];
    for (const s of store.data.slots) {
      const list = await withTimeout(a.requestAd({ slot: s.id, aspect: s.aspect, billboardId: '*', mapId: '*', now: t }), PROVIDER_TIMEOUT_MS, 'provider');
      out.push(...list.filter((c) => c.aspect === s.aspect && store.data.settings.game.allowedMimes.includes(c.mime) && c.bytes <= store.data.settings.game.maxCreativeBytes));
    }
    return out;
  }

  // ---------------------------------------------------------------- HTTP dasar

  function clientIp(req: IncomingMessage): string {
    const fwd = opts.trustProxy ? String(req.headers['x-forwarded-for'] ?? '').split(',')[0]?.trim() : '';
    return fwd || req.socket.remoteAddress || 'unknown';
  }

  /** Asal server ini sendiri (dashboard di /admin/ memanggil API dari asal yang sama). */
  function selfOrigin(req: IncomingMessage): string {
    const host = opts.trustProxy ? String(req.headers['x-forwarded-host'] ?? req.headers.host ?? '') : String(req.headers.host ?? '');
    return `${isHttps(req) ? 'https' : 'http'}://${host.split(',')[0]?.trim()}`;
  }

  function isHttps(req: IncomingMessage): boolean {
    if (opts.trustProxy && req.headers['x-forwarded-proto'] === 'https') return true;
    return 'encrypted' in req.socket && Boolean((req.socket as { encrypted?: boolean }).encrypted);
  }

  function baseHeaders(req: IncomingMessage, res: ServerResponse): void {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    if (opts.requireHttps) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    const origin = req.headers.origin;
    if (origin && opts.corsOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
      res.setHeader('Access-Control-Max-Age', '600');
    }
  }

  function send(res: ServerResponse, status: number, body: unknown, cache = 'no-store'): void {
    const text = JSON.stringify(body);
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache, 'Content-Length': Buffer.byteLength(text) });
    res.end(text);
  }

  function auth(req: IncomingMessage, need: Role): Session {
    const h = String(req.headers.authorization ?? '');
    const s = readSession(h.startsWith('Bearer ') ? h.slice(7) : undefined, opts.sessionSecret, now());
    if (!s) throw new HttpError(401, 'perlu login');
    if (need === 'admin' && s.role !== 'admin') throw new HttpError(403, 'hanya admin');
    return s;
  }

  // ---------------------------------------------------------------- handler

  type Handler = (req: IncomingMessage, url: URL, params: string[]) => Promise<{ status?: number; body: unknown; cache?: string } | { raw: Buffer; mime: string; cache: string }>;
  const routes: { method: string; pattern: RegExp; group: keyof typeof limits; handler: Handler }[] = [];
  const route = (method: string, pattern: RegExp, group: keyof typeof limits, handler: Handler): void => void routes.push({ method, pattern, group, handler });

  // --- publik

  route('GET', /^\/api\/ads\/config$/, 'public', async () => {
    const t = now();
    const s = store.data.settings;
    const provider = store.provider(s.activeProvider);
    const creatives = await liveCreatives(t);
    const disabled = store.data.billboards.filter((b) => !store.isActive(b)).map((b) => b.id);
    return {
      cache: 'public, max-age=60',
      body: {
        demo: provider?.adapter === 'mock',
        config: { ...s.game, allowedHosts: [] },
        creatives: creatives.map((c) => ({
          id: c.id,
          campaignId: c.campaignId,
          slot: c.slot,
          aspect: c.aspect,
          url: `creatives/${c.id}`,
          mime: c.mime,
          width: c.width,
          height: c.height,
          bytes: c.bytes,
          startsAt: new Date(c.startsAt).toISOString(),
          endsAt: new Date(c.endsAt).toISOString(),
          priority: c.priority,
          weight: c.weight,
          status: c.status,
        })),
        disabledBillboards: disabled,
      },
    };
  });

  route('GET', /^\/api\/ads\/creatives\/([a-z0-9][a-z0-9_-]{0,63})$/i, 'public', async (_req, _url, [id]) => {
    const a = activeAdapter();
    const live = (await liveCreatives(now())).some((c) => c.id === id);
    const file = a && live ? await withTimeout(a.getCreative(id as string), PROVIDER_TIMEOUT_MS, 'provider') : null;
    if (!file) throw new HttpError(404, 'materi tidak ada');
    return { raw: file.bytes, mime: file.mime, cache: 'public, max-age=3600' };
  });

  route('GET', /^\/api\/ads\/placements$/, 'public', async () => ({
    cache: 'public, max-age=300',
    body: {
      slots: store.data.slots.map((s) => ({ id: s.id, aspect: s.aspect })),
      billboards: store.data.billboards.map((b) => ({ id: b.id, mapId: b.mapId, kind: b.kind, slot: b.slot, active: store.isActive(b) })),
    },
  }));

  route('POST', /^\/api\/ads\/request$/, 'write', async (req) => {
    const o = obj(await readJson(req));
    onlyKeys(o, ['mapId', 'billboardIds']);
    const mapId = str(o.mapId, 'mapId', 64, ID);
    if (!Array.isArray(o.billboardIds) || o.billboardIds.length > 50) throw new BadRequest('billboardIds harus array (maks 50)');
    const t = now();
    const creatives = await liveCreatives(t).catch(() => null);
    const fills: Record<string, boolean> = {};
    for (const raw of o.billboardIds) {
      const id = str(raw, 'billboardIds[]', 80, BILLBOARD_ID);
      const b = store.data.billboards.find((x) => x.id === id && x.mapId === mapId);
      if (!b) continue; // id tak dikenal diabaikan (tidak membuat baris statistik palsu)
      const s = store.stat(b.id, b.mapId, t);
      s.requests++;
      if (creatives === null) s.errors++;
      const filled = store.isActive(b) && !!creatives?.some((c) => c.slot === b.slot);
      if (filled) s.filled++;
      fills[b.id] = filled;
    }
    store.save();
    return { body: { fills } };
  });

  route('POST', /^\/api\/ads\/impression$/, 'write', async (req) => {
    const o = obj(await readJson(req));
    onlyKeys(o, ['nonce', 'sentAt', 'events']);
    const nonce = str(o.nonce, 'nonce', 64, /^[A-Za-z0-9_-]{16,64}$/);
    const sentAt = int(o.sentAt, 'sentAt', 0, Number.MAX_SAFE_INTEGER);
    const t = now();
    if (Math.abs(t - sentAt) > REPLAY_WINDOW_MS) throw new HttpError(409, 'sentAt di luar jendela waktu');
    if (store.data.nonces[nonce]) throw new HttpError(409, 'nonce sudah dipakai (replay)');
    if (!Array.isArray(o.events) || o.events.length > 100) throw new BadRequest('events harus array (maks 100)');
    store.data.nonces[nonce] = t + NONCE_TTL_MS;
    const seen = new Set<string>();
    let accepted = 0;
    let rejected = 0;
    const a = activeAdapter();
    for (const raw of o.events) {
      try {
        const e = obj(raw, 'event');
        onlyKeys(e, ['kind', 'billboardId', 'mapId', 'creativeId', 'at', 'offline', 'demo'], 'event');
        const kind = e.kind === 'render' || e.kind === 'visible' ? e.kind : (() => { throw new BadRequest('kind'); })();
        const billboardId = str(e.billboardId, 'billboardId', 80, BILLBOARD_ID);
        const creativeId = str(e.creativeId, 'creativeId', 64, ID);
        const at = int(e.at, 'at', 0, Number.MAX_SAFE_INTEGER);
        if (at > t + REPLAY_WINDOW_MS || at < t - 7 * 86400_000) throw new BadRequest('at');
        const offline = bool(e.offline, 'offline');
        const demo = bool(e.demo, 'demo');
        const b = store.data.billboards.find((x) => x.id === billboardId);
        const key = `${kind}|${billboardId}|${creativeId}|${at}`;
        if (!b || seen.has(key)) throw new BadRequest('duplikat/tidak dikenal');
        seen.add(key);
        accepted++;
        if (!store.data.settings.collectDiagnostics) continue;
        const s = store.stat(b.id, b.mapId, at);
        if (offline || demo) {
          s.offlineOrDemo++;
          continue;
        }
        if (kind === 'render') s.renders++;
        else {
          s.visible++;
          // Hanya provider yang boleh mengonfirmasi impresi berbayar.
          const r = a ? await withTimeout(a.reportImpression({ creativeId, billboardId, at }), PROVIDER_TIMEOUT_MS, 'provider').catch(() => null) : null;
          if (r?.confirmed) s.providerImpressions++;
        }
      } catch {
        rejected++;
      }
    }
    store.save();
    return { status: 202, body: { accepted, rejected } };
  });

  // --- admin

  route('POST', /^\/api\/admin\/login$/, 'login', async (req) => {
    const o = obj(await readJson(req));
    onlyKeys(o, ['username', 'password']);
    const username = str(o.username, 'username', 64);
    const password = typeof o.password === 'string' && o.password.length <= 256 ? o.password : '';
    const user = opts.users.find((u) => u.name === username);
    // Selalu hitung scrypt agar waktu respons tidak membocorkan nama pengguna yang ada.
    const ok = verifyPassword(password, user?.passwordHash ?? DUMMY_HASH) && !!user;
    if (!ok || !user) throw new HttpError(401, 'nama pengguna atau kata sandi salah');
    const exp = now() + SESSION_MS;
    return { body: { token: signSession({ user: user.name, role: user.role, exp }, opts.sessionSecret), role: user.role, expiresAt: exp } };
  });

  route('GET', /^\/api\/admin\/me$/, 'admin', async (req) => {
    const s = auth(req, 'viewer');
    return { body: { user: s.user, role: s.role, expiresAt: s.exp } };
  });

  const sum = (rows: DailyStat[]): Omit<DailyStat, 'day' | 'billboardId' | 'mapId'> =>
    rows.reduce(
      (a, r) => ({
        requests: a.requests + r.requests,
        filled: a.filled + r.filled,
        renders: a.renders + r.renders,
        visible: a.visible + r.visible,
        offlineOrDemo: a.offlineOrDemo + r.offlineOrDemo,
        providerImpressions: a.providerImpressions + r.providerImpressions,
        errors: a.errors + r.errors,
      }),
      { requests: 0, filled: 0, renders: 0, visible: 0, offlineOrDemo: 0, providerImpressions: 0, errors: 0 },
    );

  /** eCPM hanya dari isian admin berdasarkan laporan resmi provider; provider demo tidak pernah punya eCPM. */
  function ecpmOf(providerId: string): number | null {
    const p = store.provider(providerId);
    if (!p || p.adapter === 'mock') return null;
    const v = p.config.ecpm;
    return typeof v === 'number' && v >= 0 ? v : null;
  }

  function metrics(rows: DailyStat[]): Record<string, unknown> {
    const t = sum(rows);
    const ecpm = ecpmOf(store.data.settings.activeProvider);
    return {
      ...t,
      fillRate: t.requests ? (t.filled / t.requests) * 100 : null,
      errorRate: t.requests ? (t.errors / t.requests) * 100 : null,
      validImpressions: t.providerImpressions,
      estimatedRevenue: ecpm === null ? null : (t.providerImpressions / 1000) * ecpm,
      providerReportedRevenue: null, // dari laporan resmi provider (Milestone 4/6)
    };
  }

  function range(url: URL): { from: string; to: string } {
    const to = url.searchParams.get('to') ? parseDay(url.searchParams.get('to'), 'to') : day(now());
    const from = url.searchParams.get('from') ? parseDay(url.searchParams.get('from'), 'from') : day(Date.parse(`${to}T00:00:00Z`) - 29 * 86400_000);
    if (from > to) throw new BadRequest('from harus sebelum to');
    return { from, to };
  }

  route('GET', /^\/api\/admin\/overview$/, 'admin', async (req, url) => {
    auth(req, 'viewer');
    const { from, to } = range(url);
    const rows = store.data.stats.filter((s) => s.day >= from && s.day <= to);
    const days = [...new Set(rows.map((r) => r.day))].sort();
    const active = store.data.billboards.filter((b) => store.isActive(b)).length;
    const pid = store.data.settings.activeProvider;
    return {
      body: {
        demo: store.provider(pid)?.adapter === 'mock',
        range: { from, to },
        billboards: { total: store.data.billboards.length, active, inactive: store.data.billboards.length - active },
        totals: metrics(rows),
        provider: { id: pid, ...(adapters.get(pid)?.getProviderStatus() ?? { ok: false, state: 'not_configured', message: 'adapter tidak ada', demo: false }) },
        daily: days.map((d) => ({ day: d, ...metrics(rows.filter((r) => r.day === d)) })),
      },
    };
  });

  route('GET', /^\/api\/admin\/billboards$/, 'admin', async (req, url) => {
    auth(req, 'viewer');
    const q = (url.searchParams.get('q') ?? '').toLowerCase().slice(0, 64);
    const map = url.searchParams.get('map');
    const kind = url.searchParams.get('kind');
    const status = url.searchParams.get('status');
    const list = store.data.billboards.filter(
      (b) =>
        (!q || b.id.includes(q) || b.name.toLowerCase().includes(q)) &&
        (!map || b.mapId === map) &&
        (!kind || b.kind === kind) &&
        (!status || (status === 'active') === store.isActive(b)),
    );
    const creatives = await liveCreatives(now()).catch(() => []);
    return {
      body: {
        billboards: list.map((b) => ({ ...b, active: store.isActive(b), creatives: creatives.filter((c) => c.slot === b.slot).map((c) => c.id) })),
      },
    };
  });

  route('PUT', /^\/api\/admin\/billboards\/(bb-[a-z0-9-]+)$/, 'admin', async (req, _url, [id]) => {
    auth(req, 'admin');
    const b = store.data.billboards.find((x) => x.id === id);
    if (!b) throw new HttpError(404, 'billboard tidak ada');
    const o = obj(await readJson(req));
    onlyKeys(o, ['override', 'name']);
    if ('override' in o) b.override = o.override === null ? null : bool(o.override, 'override');
    if ('name' in o) b.name = str(o.name, 'name', 80);
    b.updatedAt = now();
    store.save();
    return { body: { billboard: { ...b, active: store.isActive(b) } } };
  });

  const providerView = (id: string): Record<string, unknown> => {
    const p = store.provider(id);
    if (!p) throw new HttpError(404, 'provider tidak ada');
    const { credentials, ...rest } = p;
    return {
      ...rest,
      hasCredentials: credentials !== null, // kredensial tidak pernah dikirim balik
      demo: p.adapter === 'mock',
      status: adapters.get(p.id)?.getProviderStatus() ?? null,
      active: store.data.settings.activeProvider === p.id,
    };
  };

  route('GET', /^\/api\/admin\/providers$/, 'admin', async (req) => {
    auth(req, 'viewer');
    return { body: { providers: store.data.providers.map((p) => providerView(p.id)) } };
  });

  route('PUT', /^\/api\/admin\/providers\/([a-z0-9_-]+)$/, 'admin', async (req, _url, [id]) => {
    auth(req, 'admin');
    const p = store.provider(id as string);
    if (!p) throw new HttpError(404, 'provider tidak ada');
    const o = obj(await readJson(req));
    onlyKeys(o, ['enabled', 'config', 'credentials']);
    if ('enabled' in o) p.enabled = bool(o.enabled, 'enabled');
    if ('config' in o) {
      const c = obj(o.config, 'config');
      onlyKeys(c, ['ecpm', 'currency', 'note'], 'config');
      if ('ecpm' in c) {
        if (p.adapter === 'mock' && c.ecpm !== null) throw new BadRequest('MockAdProvider tidak punya eCPM (DEMO)');
        if (c.ecpm !== null && (typeof c.ecpm !== 'number' || c.ecpm < 0 || c.ecpm > 1000)) throw new BadRequest('config.ecpm harus 0–1000 atau null');
        p.config.ecpm = c.ecpm as number | null;
      }
      if ('currency' in c) p.config.currency = str(c.currency, 'config.currency', 3, /^[A-Z]{3}$/);
      if ('note' in c) p.config.note = str(c.note, 'config.note', 200);
    }
    if ('credentials' in o) {
      if (o.credentials === null) p.credentials = null;
      else p.credentials = encryptSecret(str(o.credentials, 'credentials', 4096), opts.secretKey);
    }
    p.updatedAt = now();
    store.save();
    return { body: { provider: providerView(p.id) } };
  });

  route('POST', /^\/api\/admin\/providers\/([a-z0-9_-]+)\/test$/, 'admin', async (req, _url, [id]) => {
    auth(req, 'admin');
    const p = store.provider(id as string);
    const a = adapters.get(id as string);
    if (!p || !a) throw new HttpError(404, 'provider tidak ada');
    let ok = false;
    let message: string;
    try {
      await withTimeout(a.initialize(p.config, null), PROVIDER_TIMEOUT_MS, 'provider');
      const st = a.getProviderStatus();
      ok = st.ok;
      message = st.message;
    } catch (e) {
      message = (e as Error).message;
    }
    p.lastTest = { at: now(), ok, message };
    store.save();
    return { body: { ok, message } };
  });

  route('GET', /^\/api\/admin\/analytics$/, 'admin', async (req, url) => {
    auth(req, 'viewer');
    const { from, to } = range(url);
    const rows = store.data.stats.filter((s) => s.day >= from && s.day <= to);
    const group = (key: (r: DailyStat) => string): Record<string, unknown>[] =>
      [...new Set(rows.map(key))].sort().map((k) => ({ key: k, ...metrics(rows.filter((r) => key(r) === k)) }));
    return {
      body: {
        demo: store.provider(store.data.settings.activeProvider)?.adapter === 'mock',
        range: { from, to },
        totals: metrics(rows),
        byBillboard: group((r) => r.billboardId),
        byMap: group((r) => r.mapId),
        byDate: group((r) => r.day),
        notes: {
          validImpressions: 'Hanya impresi yang dikonfirmasi provider. Diagnostik game (render/visible) bukan impresi berbayar.',
          estimatedRevenue: 'Impresi valid / 1000 × eCPM dari laporan resmi provider. Kosong bila eCPM belum diisi atau provider demo.',
        },
      },
    };
  });

  route('GET', /^\/api\/admin\/settings$/, 'admin', async (req) => {
    auth(req, 'viewer');
    return { body: { settings: store.data.settings, providers: store.data.providers.map((p) => p.id) } };
  });

  route('PUT', /^\/api\/admin\/settings$/, 'admin', async (req) => {
    auth(req, 'admin');
    store.data.settings = patchSettings(store.data.settings, await readJson(req), store.data.providers.map((p) => p.id));
    store.prune(now());
    store.save();
    return { body: { settings: store.data.settings } };
  });

  route('GET', /^\/api\/admin\/slots$/, 'admin', async (req) => {
    auth(req, 'viewer');
    return { body: { slots: store.data.slots.map((s) => ({ ...s, billboards: store.data.billboards.filter((b) => b.slot === s.id).map((b) => b.id) })) } };
  });

  route('PUT', /^\/api\/admin\/slots\/([a-z0-9_-]+)$/, 'admin', async (req, _url, [id]) => {
    auth(req, 'admin');
    const s = store.data.slots.find((x) => x.id === id);
    if (!s) throw new HttpError(404, 'slot tidak ada');
    const o = obj(await readJson(req));
    onlyKeys(o, ['priority', 'name']);
    if ('priority' in o) s.priority = int(o.priority, 'priority', 0, 100);
    if ('name' in o) s.name = str(o.name, 'name', 80);
    store.save();
    return { body: { slot: s } };
  });

  route('GET', /^\/api\/admin\/creatives$/, 'admin', async (req) => {
    auth(req, 'viewer');
    const pid = store.data.settings.activeProvider;
    const row = store.provider(pid);
    let creatives: Creative[] = [];
    let error: string | null = null;
    try {
      creatives = await liveCreatives(now());
    } catch (e) {
      error = (e as Error).message;
    }
    return {
      body: {
        demo: row?.adapter === 'mock',
        provider: { id: pid, enabled: row?.enabled ?? false },
        gameEnabled: store.data.settings.game.enabled,
        creatives,
        error,
      },
    };
  });

  /** File dashboard dari opts.adminDir. Hanya jenis file di ADMIN_MIME, tidak bisa keluar dari folder. */
  async function serveAdmin(pathname: string, res: ServerResponse): Promise<number> {
    if (!opts.adminDir) throw new HttpError(404, 'dashboard tidak diaktifkan');
    let rel: string;
    try {
      rel = decodeURIComponent(pathname.slice('/admin/'.length));
    } catch {
      throw new BadRequest('alamat tidak valid');
    }
    if (rel === '') rel = 'index.html';
    if (rel.includes('\0')) throw new BadRequest('alamat tidak valid');
    const base = resolve(opts.adminDir);
    const file = resolve(base, rel);
    const mime = ADMIN_MIME[extname(file).toLowerCase()];
    if (!file.startsWith(base + sep) || !mime) throw new HttpError(404, 'tidak ditemukan');
    let data: Buffer;
    try {
      data = await readFile(file);
    } catch {
      throw new HttpError(404, rel === 'index.html' ? 'dashboard belum dibangun (npm run admin:build)' : 'tidak ditemukan');
    }
    res.setHeader('Content-Security-Policy', ADMIN_CSP);
    // File di assets/ bernama hash dari Vite → aman disimpan lama; index.html selalu segar.
    const cache = rel.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-store';
    res.writeHead(200, { 'Content-Type': mime, 'Content-Length': data.length, 'Cache-Control': cache });
    res.end(data);
    return 200;
  }

  // ---------------------------------------------------------------- server

  const server = createServer(async (req, res) => {
    const started = now();
    let status = 500;
    try {
      baseHeaders(req, res);
      const url = new URL(req.url ?? '/', 'http://localhost');
      if (opts.requireHttps && !isHttps(req)) throw new HttpError(403, 'HTTPS wajib');
      if (req.method === 'OPTIONS') {
        status = req.headers.origin && opts.corsOrigins.includes(req.headers.origin) ? 204 : 403;
        res.writeHead(status).end();
        return;
      }
      if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
        if (req.method !== 'GET') throw new HttpError(405, 'hanya GET');
        if (!limits.public.take(`public|${clientIp(req)}`, now())) throw new HttpError(429, 'terlalu banyak permintaan');
        if (url.pathname === '/admin') {
          status = 301;
          res.writeHead(301, { Location: '/admin/' }).end();
          return;
        }
        status = await serveAdmin(url.pathname, res);
        return;
      }
      const r = routes.find((x) => x.method === req.method && x.pattern.test(url.pathname));
      if (!r) throw new HttpError(routes.some((x) => x.pattern.test(url.pathname)) ? 405 : 404, 'tidak ditemukan');
      if (!limits[r.group].take(`${r.group}|${clientIp(req)}`, now())) {
        res.setHeader('Retry-After', '30');
        throw new HttpError(429, 'terlalu banyak permintaan');
      }
      if (r.method !== 'GET' && req.headers.origin && !opts.corsOrigins.includes(req.headers.origin) && req.headers.origin !== selfOrigin(req)) throw new HttpError(403, 'origin tidak diizinkan');
      await ready;
      const params = (r.pattern.exec(url.pathname) ?? []).slice(1);
      const out = await r.handler(req, url, params);
      if ('raw' in out) {
        status = 200;
        res.writeHead(200, { 'Content-Type': out.mime, 'Content-Length': out.raw.length, 'Cache-Control': out.cache });
        res.end(out.raw);
      } else {
        status = out.status ?? 200;
        send(res, status, out.body, out.cache);
      }
    } catch (e) {
      status = e instanceof HttpError || e instanceof BadRequest ? e.status : 500;
      // Pesan internal tidak dibocorkan untuk error 500.
      if (!res.headersSent) send(res, status, { error: status === 500 ? 'kesalahan server' : (e as Error).message });
      if (status === 500) log(`[iklan] error ${(e as Error).stack ?? String(e)}`);
    } finally {
      if (store.data.settings.logging) {
        const path = (req.url ?? '').split('?')[0];
        log(JSON.stringify({ t: new Date(started).toISOString(), m: req.method, p: path, s: status, ms: now() - started, ip: maskIp(clientIp(req)) }));
      }
    }
  });
  server.requestTimeout = 10_000;
  server.headersTimeout = 8_000;
  server.keepAliveTimeout = 5_000;

  return {
    server,
    store,
    ready,
    close: () =>
      new Promise<void>((resolve) => {
        for (const a of adapters.values()) void a.dispose();
        server.close(() => resolve());
        server.closeAllConnections?.();
      }),
  };
}

export { HttpError, isRecord };
