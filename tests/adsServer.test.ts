/**
 * Milestone 3 — backend iklan: API, validasi, keamanan, provider adapter, dan kontrak dengan game.
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { validateConfigResponse, validateCreativeBytes } from '../src/ads/AdValidator';
import { createAdsApp, type AdsApp } from '../server/ads/app';
import { MockAdProvider } from '../server/ads/providers/MockAdProvider';
import { decryptSecret, encryptSecret, hashPassword, maskIp, RateLimiter, readSession, signSession, verifyPassword } from '../server/ads/security';

const ROOT = join(__dirname, '..');
const SECRET = 's'.repeat(40);
const KEY = 'k'.repeat(40);
const ADMIN_HASH = hashPassword('sandi-admin-uji-123');
const VIEWER_HASH = hashPassword('sandi-viewer-uji-123');
const GAME = 'http://game.test';
let T = Date.parse('2027-03-01T10:00:00Z');

let app: AdsApp;
let base: string;
let dir: string;

function start(over: Partial<Parameters<typeof createAdsApp>[0]> = {}): Promise<void> {
  dir = mkdtempSync(join(tmpdir(), 'ads-'));
  app = createAdsApp({
    dataDir: dir,
    mapsDir: join(ROOT, 'src/data/maps'),
    slotsFile: join(ROOT, 'src/data/adSlots.json'),
    demoDir: join(ROOT, 'public/ads-demo'),
    corsOrigins: [GAME],
    sessionSecret: SECRET,
    secretKey: KEY,
    users: [
      { name: 'admin', role: 'admin', passwordHash: ADMIN_HASH },
      { name: 'lihat', role: 'viewer', passwordHash: VIEWER_HASH },
    ],
    requireHttps: false,
    trustProxy: false,
    now: () => T,
    log: () => undefined,
    ...over,
  });
  return new Promise((resolve) => app.server.listen(0, '127.0.0.1', () => {
    base = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;
    resolve();
  }));
}

async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; json: Record<string, unknown>; headers: Headers }> {
  const res = await fetch(base + path, {
    method,
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(text);
  } catch {
    /* bukan JSON */
  }
  return { status: res.status, json, headers: res.headers };
}

async function login(user = 'admin', password = 'sandi-admin-uji-123'): Promise<Record<string, string>> {
  const r = await call('POST', '/api/admin/login', { username: user, password });
  expect(r.status).toBe(200);
  return { Authorization: `Bearer ${r.json.token as string}` };
}

beforeEach(async () => {
  T = Date.parse('2027-03-01T10:00:00Z');
  await start();
});
afterEach(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

describe('API publik untuk game', () => {
  it('GET /api/ads/config lolos validator game (kontrak) & berlabel demo', async () => {
    const r = await call('GET', '/api/ads/config');
    expect(r.status).toBe(200);
    const { response, rejected } = validateConfigResponse(r.json, 'https://game.example', 'https://iklan.example/api/ads/config');
    expect(rejected).toEqual([]);
    expect(response.demo).toBe(true);
    expect(response.creatives.length).toBeGreaterThan(0);
    expect(response.creatives[0]!.url).toMatch(/^https:\/\/iklan\.example\/api\/ads\/creatives\//);
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('file materi dilayani & lolos validasi file game', async () => {
    const cfg = await call('GET', '/api/ads/config');
    const { response } = validateConfigResponse(cfg.json, 'https://game.example', 'https://iklan.example/api/ads/config');
    const c = response.creatives[0]!;
    const res = await fetch(`${base}/api/ads/creatives/${c.id}`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(res.headers.get('content-type')).toBe(c.mime);
    expect(() => validateCreativeBytes(bytes, c, response.config, res.headers.get('content-type'))).not.toThrow();
    expect((await fetch(`${base}/api/ads/creatives/tidak-ada`)).status).toBe(404);
    expect((await fetch(`${base}/api/ads/creatives/..%2F..%2Fpackage.json`)).status).toBe(404);
  });

  it('placements memuat billboard dari peta game', async () => {
    const r = await call('GET', '/api/ads/placements');
    const bbs = r.json.billboards as { id: string; mapId: string }[];
    expect(bbs.length).toBeGreaterThanOrEqual(8);
    expect(bbs.every((b) => b.id.startsWith('bb-'))).toBe(true);
  });

  it('POST /api/ads/request menghitung permintaan & fill; id tak dikenal diabaikan', async () => {
    const r = await call('POST', '/api/ads/request', { mapId: 'kampus', billboardIds: ['bb-kampus-1', 'bb-kampus-2', 'bb-palsu-9'] });
    expect(r.status).toBe(200);
    expect(r.json.fills).toEqual({ 'bb-kampus-1': true, 'bb-kampus-2': true });
    const stats = app.store.data.stats;
    expect(stats.map((s) => s.billboardId).sort()).toEqual(['bb-kampus-1', 'bb-kampus-2']);
    expect(stats.every((s) => s.requests === 1 && s.filled === 1)).toBe(true);
  });

  it('diagnostik: anti-replay, offline/demo dipisah, mock tidak pernah mengonfirmasi impresi', async () => {
    const ev = (kind: string, over: Record<string, unknown> = {}) => ({ kind, billboardId: 'bb-kampus-1', mapId: 'kampus', creativeId: 'teh-ndeso', at: T - 1000, offline: false, demo: false, ...over });
    const body = { nonce: 'nonce-unik-0000000001', sentAt: T, events: [ev('render'), ev('visible'), ev('visible', { at: T - 2000, offline: true }), ev('visible')] };
    const r = await call('POST', '/api/ads/impression', body);
    expect(r.status).toBe(202);
    expect(r.json).toEqual({ accepted: 3, rejected: 1 }); // event kembar ditolak
    expect((await call('POST', '/api/ads/impression', body)).status).toBe(409); // nonce dipakai ulang
    expect((await call('POST', '/api/ads/impression', { ...body, nonce: 'nonce-unik-0000000002', sentAt: T - 3600_000 })).status).toBe(409);
    const s = app.store.data.stats.find((x) => x.billboardId === 'bb-kampus-1')!;
    expect([s.renders, s.visible, s.offlineOrDemo, s.providerImpressions]).toEqual([1, 1, 1, 0]);
  });

  it('billboard dimatikan dari dashboard dikirim ke game', async () => {
    const h = await login();
    expect((await call('PUT', '/api/admin/billboards/bb-kampus-1', { override: false }, h)).status).toBe(200);
    const cfg = await call('GET', '/api/ads/config');
    expect(cfg.json.disabledBillboards).toContain('bb-kampus-1');
    const fill = await call('POST', '/api/ads/request', { mapId: 'kampus', billboardIds: ['bb-kampus-1'] });
    expect(fill.json.fills).toEqual({ 'bb-kampus-1': false });
  });

  it('sistem iklan dimatikan → konfigurasi kosong', async () => {
    const h = await login();
    expect((await call('PUT', '/api/admin/settings', { game: { enabled: false } }, h)).status).toBe(200);
    const cfg = await call('GET', '/api/ads/config');
    expect((cfg.json.config as { enabled: boolean }).enabled).toBe(false);
    expect(cfg.json.creatives).toEqual([]);
  });
});

describe('validasi & batas', () => {
  it('menolak kunci asing, tipe salah, body besar, content-type salah', async () => {
    expect((await call('POST', '/api/ads/request', { mapId: 'kampus', billboardIds: [], extra: 1 })).status).toBe(400);
    expect((await call('POST', '/api/ads/request', { mapId: '../x', billboardIds: [] })).status).toBe(400);
    expect((await call('POST', '/api/ads/request', '{rusak')).status).toBe(400);
    expect((await call('POST', '/api/ads/request', { mapId: 'kampus', billboardIds: [] }, { 'Content-Type': 'text/plain' })).status).toBe(415);
    expect((await call('POST', '/api/ads/impression', { nonce: 'a'.repeat(20), sentAt: T, events: [], pad: 'x'.repeat(40_000) })).status).toBe(413);
    expect((await call('POST', '/api/ads/request', { mapId: 'kampus', billboardIds: new Array(51).fill('bb-kampus-1') })).status).toBe(400);
    expect((await call('GET', '/api/tidak-ada')).status).toBe(404);
    expect((await call('DELETE', '/api/ads/config')).status).toBe(405);
  });

  it('pengaturan divalidasi (batas keras sama dengan game)', async () => {
    const h = await login();
    expect((await call('PUT', '/api/admin/settings', { game: { rotationSeconds: 3 } }, h)).status).toBe(400);
    expect((await call('PUT', '/api/admin/settings', { game: { allowedMimes: ['image/svg+xml'] } }, h)).status).toBe(400);
    expect((await call('PUT', '/api/admin/settings', { activeProvider: 'tidak-ada' }, h)).status).toBe(400);
    expect((await call('PUT', '/api/admin/settings', { retentionDays: 3 }, h)).status).toBe(400);
    const ok = await call('PUT', '/api/admin/settings', { game: { rotationSeconds: 45 }, logging: false }, h);
    expect((ok.json.settings as { game: { rotationSeconds: number } }).game.rotationSeconds).toBe(45);
  });
});

describe('keamanan', () => {
  it('admin perlu login; viewer hanya baca; sandi salah ditolak', async () => {
    expect((await call('GET', '/api/admin/overview')).status).toBe(401);
    expect((await call('GET', '/api/admin/overview', undefined, { Authorization: 'Bearer palsu.token' })).status).toBe(401);
    expect((await call('POST', '/api/admin/login', { username: 'admin', password: 'salah' })).status).toBe(401);
    expect((await call('POST', '/api/admin/login', { username: 'tidak-ada', password: 'x' })).status).toBe(401);
    const v = await login('lihat', 'sandi-viewer-uji-123');
    expect((await call('GET', '/api/admin/billboards', undefined, v)).status).toBe(200);
    expect((await call('PUT', '/api/admin/billboards/bb-kampus-1', { override: false }, v)).status).toBe(403);
  });

  it('login dibatasi (brute force)', async () => {
    const codes: number[] = [];
    for (let i = 0; i < 7; i++) codes.push((await call('POST', '/api/admin/login', { username: 'admin', password: 'salah' })).status);
    expect(codes).toContain(429);
  });

  it('sesi kedaluwarsa / dipalsukan ditolak', () => {
    const tok = signSession({ user: 'a', role: 'admin', exp: 2000 }, SECRET);
    expect(readSession(tok, SECRET, 1000)?.role).toBe('admin');
    expect(readSession(tok, SECRET, 3000)).toBeNull();
    expect(readSession(tok, 'rahasia-lain-'.repeat(4), 1000)).toBeNull();
    const [body, sig] = tok.split('.');
    const forged = Buffer.from(JSON.stringify({ user: 'a', role: 'admin', exp: 9e15 })).toString('base64url');
    expect(readSession(`${forged}.${sig}`, SECRET, 1000)).toBeNull();
    expect(body).toBeTruthy();
  });

  it('kredensial provider terenkripsi & tidak pernah dikirim balik', async () => {
    const h = await login();
    const r = await call('PUT', '/api/admin/providers/mock', { credentials: 'API-KEY-SANGAT-RAHASIA' }, h);
    expect(r.status).toBe(200);
    expect(JSON.stringify(r.json)).not.toContain('API-KEY-SANGAT-RAHASIA');
    expect((r.json.provider as { hasCredentials: boolean }).hasCredentials).toBe(true);
    const list = await call('GET', '/api/admin/providers', undefined, h);
    expect(JSON.stringify(list.json)).not.toContain('credentials":"');
    const stored = readFileSync(join(dir, 'store.json'), 'utf8');
    expect(stored).not.toContain('API-KEY-SANGAT-RAHASIA');
    const enc = app.store.provider('mock')!.credentials!;
    expect(decryptSecret(enc, KEY)).toBe('API-KEY-SANGAT-RAHASIA');
    expect(() => decryptSecret(enc, 'kunci-lain-'.repeat(4))).toThrow();
    expect(encryptSecret('x', KEY)).not.toBe(encryptSecret('x', KEY)); // IV acak
  });

  it('CORS allowlist & penolakan origin asing untuk penulisan', async () => {
    const ok = await call('GET', '/api/ads/config', undefined, { Origin: GAME });
    expect(ok.headers.get('access-control-allow-origin')).toBe(GAME);
    const bad = await call('GET', '/api/ads/config', undefined, { Origin: 'https://jahat.example' });
    expect(bad.headers.get('access-control-allow-origin')).toBeNull();
    expect((await call('POST', '/api/ads/request', { mapId: 'kampus', billboardIds: [] }, { Origin: 'https://jahat.example' })).status).toBe(403);
    expect((await fetch(`${base}/api/ads/config`, { method: 'OPTIONS', headers: { Origin: GAME } })).status).toBe(204);
  });

  it('HTTPS wajib di produksi (lewat proxy tepercaya)', async () => {
    await app.close();
    await start({ requireHttps: true, trustProxy: true });
    expect((await call('GET', '/api/ads/config')).status).toBe(403);
    const r = await call('GET', '/api/ads/config', undefined, { 'X-Forwarded-Proto': 'https' });
    expect(r.status).toBe(200);
    expect(r.headers.get('strict-transport-security')).toContain('max-age');
  });

  it('kata sandi, pembatas laju, penyamaran IP', () => {
    expect(verifyPassword('sandi-admin-uji-123', ADMIN_HASH)).toBe(true);
    expect(verifyPassword('salah', ADMIN_HASH)).toBe(false);
    expect(verifyPassword('x', 'md5$abc')).toBe(false);
    const rl = new RateLimiter(2, 60);
    expect([rl.take('a', 0), rl.take('a', 0), rl.take('a', 0), rl.take('a', 1000)]).toEqual([true, true, false, true]);
    expect(maskIp('203.0.113.77')).toBe('203.0.113.0');
  });
});

describe('dashboard API', () => {
  it('overview & analytics: impresi valid hanya dari provider, pendapatan kosong untuk demo', async () => {
    await call('POST', '/api/ads/request', { mapId: 'kampus', billboardIds: ['bb-kampus-1', 'bb-kampus-2'] });
    await call('POST', '/api/ads/impression', { nonce: 'nonce-dashboard-000001', sentAt: T, events: [{ kind: 'visible', billboardId: 'bb-kampus-1', mapId: 'kampus', creativeId: 'teh-ndeso', at: T, offline: false, demo: false }] });
    const h = await login();
    const o = await call('GET', '/api/admin/overview', undefined, h);
    expect(o.json.demo).toBe(true);
    const t = o.json.totals as Record<string, unknown>;
    expect(t.requests).toBe(2);
    expect(t.fillRate).toBe(100);
    expect(t.visible).toBe(1);
    expect(t.validImpressions).toBe(0);
    expect(t.estimatedRevenue).toBeNull();
    expect((o.json.billboards as { total: number }).total).toBeGreaterThan(0);
    const a = await call('GET', '/api/admin/analytics?from=2027-03-01&to=2027-03-01', undefined, h);
    expect((a.json.byMap as { key: string }[]).map((x) => x.key)).toEqual(['kampus']);
    expect((await call('GET', '/api/admin/analytics?from=2027-13-01', undefined, h)).status).toBe(400);
  });

  it('filter billboard & mock tidak bisa diberi eCPM', async () => {
    const h = await login();
    const r = await call('GET', '/api/admin/billboards?map=pasar&kind=wall', undefined, h);
    const list = r.json.billboards as { mapId: string; kind: string }[];
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((b) => b.mapId === 'pasar' && b.kind === 'wall')).toBe(true);
    expect((await call('PUT', '/api/admin/providers/mock', { config: { ecpm: 2.5 } }, h)).status).toBe(400);
    const test = await call('POST', '/api/admin/providers/mock/test', undefined, h);
    expect(test.json.ok).toBe(true);
  });

  it('pengaturan tetap setelah server dimulai ulang', async () => {
    const h = await login();
    await call('PUT', '/api/admin/billboards/bb-pasar-1', { override: false, name: 'Papan pasar' }, h);
    const d = dir;
    await app.close();
    app = createAdsApp({ dataDir: d, mapsDir: join(ROOT, 'src/data/maps'), slotsFile: join(ROOT, 'src/data/adSlots.json'), demoDir: join(ROOT, 'public/ads-demo'), corsOrigins: [], sessionSecret: SECRET, secretKey: KEY, users: [], requireHttps: false, trustProxy: false, log: () => undefined });
    const b = app.store.data.billboards.find((x) => x.id === 'bb-pasar-1')!;
    expect([b.override, b.name]).toEqual([false, 'Papan pasar']);
    dir = d;
  });
});

describe('MockAdProvider', () => {
  it('memuat materi demo, tidak pernah mengonfirmasi impresi', async () => {
    const m = new MockAdProvider(join(ROOT, 'public/ads-demo'));
    await m.initialize();
    expect(m.getProviderStatus()).toMatchObject({ ok: true, demo: true });
    expect((await m.requestAd({ slot: 'layar-16x9', aspect: '16:9', billboardId: '*', mapId: '*', now: T })).length).toBeGreaterThan(0);
    expect((await m.reportImpression({ creativeId: 'teh-ndeso', billboardId: 'bb-kampus-1', at: T })).confirmed).toBe(false);
    expect(await m.getCreative('tidak-ada')).toBeNull();
    expect(() => m.validateResponse([{ id: '../x' }])).toThrow();
    const bad = new MockAdProvider('/folder/tidak/ada');
    await bad.initialize();
    expect(bad.getProviderStatus().ok).toBe(false);
  });
});

describe('Milestone 5 — dukungan dashboard admin', () => {
  it('GET /api/admin/creatives: butuh login, viewer boleh, materi demo ditandai', async () => {
    expect((await call('GET', '/api/admin/creatives')).status).toBe(401);
    const r = await call('GET', '/api/admin/creatives', undefined, await login('lihat', 'sandi-viewer-uji-123'));
    expect(r.status).toBe(200);
    expect(r.json.demo).toBe(true);
    expect(r.json.gameEnabled).toBe(true);
    const list = r.json.creatives as { id: string; slot: string; label: string }[];
    expect(list.length).toBeGreaterThan(0);
    for (const c of list) expect(c.label).toContain('DEMO');
  });

  it('dashboard statis: index, aset ber-CSP, redirect, dan tidak bisa keluar dari folder', async () => {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
    const admin = mkdtempSync(join(tmpdir(), 'admin-'));
    const { mkdirSync, writeFileSync } = await import('node:fs');
    mkdirSync(join(admin, 'assets'));
    writeFileSync(join(admin, 'index.html'), '<!doctype html><title>x</title>');
    writeFileSync(join(admin, 'assets', 'app-1.js'), 'console.log(1)');
    writeFileSync(join(admin, 'rahasia.txt'), 'jangan');
    await start({ adminDir: admin });
    const idx = await fetch(`${base}/admin/`);
    expect(idx.status).toBe(200);
    expect(idx.headers.get('content-type')).toContain('text/html');
    expect(idx.headers.get('content-security-policy')).toContain("script-src 'self'");
    expect(idx.headers.get('cache-control')).toBe('no-store');
    const js = await fetch(`${base}/admin/assets/app-1.js`);
    expect(js.status).toBe(200);
    expect(js.headers.get('cache-control')).toContain('immutable');
    const redirect = await fetch(`${base}/admin`, { redirect: 'manual' });
    expect(redirect.status).toBe(301);
    expect(redirect.headers.get('location')).toBe('/admin/');
    expect((await fetch(`${base}/admin/rahasia.txt`)).status).toBe(404);
    expect((await fetch(`${base}/admin/%2e%2e%2f%2e%2e%2fpackage.json`)).status).toBe(404);
    expect((await fetch(`${base}/admin/..%5c..%5cpackage.json`)).status).toBe(404);
    expect((await fetch(`${base}/admin/%E0%A4%A`)).status).toBe(400);
    expect((await fetch(`${base}/admin/`, { method: 'POST' })).status).toBe(405);
    rmSync(admin, { recursive: true, force: true });
  });

  it('POST dari asal server sendiri (dashboard) diterima, asal asing tetap ditolak', async () => {
    const self = base;
    const ok = await call('POST', '/api/admin/login', { username: 'admin', password: 'sandi-admin-uji-123' }, { Origin: self });
    expect(ok.status).toBe(200);
    const evil = await call('POST', '/api/admin/login', { username: 'admin', password: 'sandi-admin-uji-123' }, { Origin: 'https://jahat.example' });
    expect(evil.status).toBe(403);
    const spoof = await call('POST', '/api/admin/login', { username: 'admin', password: 'sandi-admin-uji-123' }, { Origin: 'https://jahat.example', 'X-Forwarded-Host': 'jahat.example' });
    expect(spoof.status).toBe(403); // X-Forwarded-Host hanya dipercaya bila trustProxy
  });

  it('tanpa adminDir, /admin/ menjawab 404', async () => {
    expect((await fetch(`${base}/admin/`)).status).toBe(404);
  });
});
