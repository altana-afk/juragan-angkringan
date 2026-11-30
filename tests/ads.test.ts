/**
 * Milestone 2 — iklan dinamis: validasi, rotasi, cache, fallback offline, keterlihatan, analitik, error handling.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AD_DIAG_MAX, AdAnalytics, VISIBLE_DWELL_MS } from '../src/ads/AdAnalytics';
import { AD_CACHE_INDEX_KEY, AdCache, MemoryBlobStore } from '../src/ads/AdCache';
import { AdManager, type ImageDecoder } from '../src/ads/AdManager';
import { AdNetworkError, RequestBudget, retryDelayMs, type AdSource } from '../src/ads/AdNetworkAdapter';
import { initialRotation, rotationIntervalMs, rotationQueue, stepRotation } from '../src/ads/AdRotation';
import type { AdCreative } from '../src/ads/AdTypes';
import {
  DEFAULT_CLIENT_CONFIG,
  isCreativeLive,
  isPrivateHost,
  sniffMime,
  validateClientConfig,
  validateConfigResponse,
  validateCreativeBytes,
  validateCreativeUrl,
} from '../src/ads/AdValidator';
import { downsampleArea } from '../src/ads/imageScale';
import { MemoryStorage } from '../src/systems/SaveSystem';

const ORIGIN = 'https://game.example';
const T0 = Date.parse('2027-03-01T00:00:00Z');
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16]);
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);

function creative(over: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
  return {
    id: 'c1',
    campaignId: 'k1',
    slot: 'papan-2x1',
    aspect: '2:1',
    url: 'https://cdn.iklan.example/c1.png',
    mime: 'image/png',
    width: 600,
    height: 300,
    bytes: 4000,
    startsAt: '2027-01-01T00:00:00Z',
    endsAt: '2027-12-31T00:00:00Z',
    priority: 1,
    weight: 1,
    status: 'active',
    ...over,
  };
}
const cfg = { ...DEFAULT_CLIENT_CONFIG, allowedHosts: ['cdn.iklan.example'] };
const valid = (over: Partial<Record<string, unknown>> = {}): AdCreative =>
  validateConfigResponse({ config: { allowedHosts: ['cdn.iklan.example'] }, creatives: [creative(over)] }, ORIGIN).response.creatives[0]!;

describe('AdValidator', () => {
  it('konfigurasi: nilai bawaan & batas keras', () => {
    expect(validateClientConfig({})).toEqual(DEFAULT_CLIENT_CONFIG);
    expect(() => validateClientConfig({ minRotationSeconds: 3 })).toThrow(/minRotationSeconds/);
    expect(() => validateClientConfig({ maxCreativeBytes: 50 * 1024 * 1024 })).toThrow(/maxCreativeBytes/);
    expect(() => validateClientConfig({ allowedMimes: ['image/svg+xml'] })).toThrow(/tidak diizinkan/);
    expect(() => validateClientConfig({ allowedMimes: ['text/html'] })).toThrow();
    expect(validateClientConfig({ rotationSeconds: 12, minRotationSeconds: 30 }).rotationSeconds).toBe(30);
  });

  it('URL: HTTPS, domain diizinkan, tanpa kredensial, bukan alamat privat (SSRF)', () => {
    expect(validateCreativeUrl('https://cdn.iklan.example/a.png', cfg, ORIGIN)).toBe('https://cdn.iklan.example/a.png');
    expect(() => validateCreativeUrl('http://cdn.iklan.example/a.png', cfg, ORIGIN)).toThrow(/HTTPS/);
    expect(() => validateCreativeUrl('https://lain.example/a.png', cfg, ORIGIN)).toThrow(/allowedHosts/);
    expect(() => validateCreativeUrl('https://user:pw@cdn.iklan.example/a.png', cfg, ORIGIN)).toThrow(/kredensial/);
    expect(() => validateCreativeUrl('https://127.0.0.1/a.png', { ...cfg, allowedHosts: ['127.0.0.1'] }, ORIGIN)).toThrow(/privat/);
    expect(() => validateCreativeUrl('javascript:alert(1)', cfg, ORIGIN)).toThrow();
    expect(() => validateCreativeUrl('data:image/png;base64,AAAA', cfg, ORIGIN)).toThrow();
    // Relatif = asal yang sama (sumber demo), diselesaikan terhadap alamat konfigurasi.
    expect(validateCreativeUrl('a.png', cfg, ORIGIN, `${ORIGIN}/game/ads-demo/config.json`)).toBe(`${ORIGIN}/game/ads-demo/a.png`);
    for (const h of ['localhost', '10.1.2.3', '192.168.0.9', '172.20.1.1', '169.254.169.254', '::1', 'mesin.internal']) expect(isPrivateHost(h), h).toBe(true);
    for (const h of ['cdn.iklan.example', '8.8.8.8', 'fcbank.example']) expect(isPrivateHost(h), h).toBe(false);
  });

  it('metadata materi: rasio, ukuran, MIME, masa berlaku', () => {
    expect(valid().endsAt).toBe(Date.parse('2027-12-31T00:00:00Z'));
    const bad = (over: Record<string, unknown>): string[] =>
      validateConfigResponse({ config: { allowedHosts: ['cdn.iklan.example'] }, creatives: [creative(over)] }, ORIGIN).rejected;
    expect(bad({ width: 600, height: 600 })[0]).toMatch(/rasio/);
    expect(bad({ mime: 'image/gif' })[0]).toMatch(/MIME/);
    expect(bad({ bytes: 10 * 1024 * 1024 })[0]).toMatch(/bytes/);
    expect(bad({ endsAt: '2026-01-01T00:00:00Z' })[0]).toMatch(/endsAt/);
    expect(bad({ id: '../../etc' })[0]).toMatch(/id/);
    // Satu materi rusak tidak menggagalkan yang lain.
    const r = validateConfigResponse({ creatives: [creative({ url: 'http://x' }), creative({ id: 'c2' }), creative({ id: 'c2' })], config: { allowedHosts: ['cdn.iklan.example'] } }, ORIGIN);
    expect(r.response.creatives.map((c) => c.id)).toEqual(['c2']);
    expect(r.rejected).toHaveLength(2);
    expect(() => validateConfigResponse('<html>', ORIGIN)).toThrow();
  });

  it('periode kampanye & status', () => {
    const c = valid();
    expect(isCreativeLive(c, T0)).toBe(true);
    expect(isCreativeLive(c, Date.parse('2026-06-01'))).toBe(false);
    expect(isCreativeLive({ ...c, status: 'paused' }, T0)).toBe(false);
  });

  it('isi file: tanda tangan sesuai MIME, ukuran, Content-Type', () => {
    expect(sniffMime(PNG)).toBe('image/png');
    expect(sniffMime(JPG)).toBe('image/jpeg');
    expect(sniffMime(WEBP)).toBe('image/webp');
    expect(sniffMime(new TextEncoder().encode('<svg onload=alert(1)>'))).toBeNull();
    const c = valid();
    expect(() => validateCreativeBytes(PNG, c, cfg, 'image/png')).not.toThrow();
    expect(() => validateCreativeBytes(JPG, c, cfg)).toThrow(/bukan image\/png/);
    expect(() => validateCreativeBytes(new TextEncoder().encode('<script>'), c, cfg)).toThrow();
    expect(() => validateCreativeBytes(PNG, c, cfg, 'text/html')).toThrow(/Content-Type/);
    expect(() => validateCreativeBytes(new Uint8Array(5000).fill(1), c, cfg)).toThrow(/melebihi/);
  });

  it('konfigurasi demo bawaan valid', () => {
    const raw = JSON.parse(readFileSync(join(__dirname, '../public/ads-demo/config.json'), 'utf8'));
    const { response, rejected } = validateConfigResponse(raw, ORIGIN, `${ORIGIN}/ads-demo/config.json`);
    expect(rejected).toEqual([]);
    expect(response.demo).toBe(true);
    expect(new Set(response.creatives.map((c) => c.aspect))).toEqual(new Set(['2:1', '3:1', '16:9']));
    for (const c of response.creatives) {
      const bytes = new Uint8Array(readFileSync(join(__dirname, '../public/ads-demo', c.url.split('/').pop()!)));
      expect(() => validateCreativeBytes(bytes, c, response.config)).not.toThrow();
    }
  });
});

describe('AdRotation', () => {
  const a = valid({ id: 'a' });
  const b = valid({ id: 'b', weight: 2 });
  const hi = valid({ id: 'hi', priority: 5 });

  it('prioritas tertinggi dulu, bobot bergiliran merata, slot & periode disaring', () => {
    expect(rotationQueue([a, b], 'papan-2x1', T0).map((c) => c.id)).toEqual(['a', 'b', 'b']);
    expect(rotationQueue([a, b, hi], 'papan-2x1', T0).map((c) => c.id)).toEqual(['hi']);
    expect(rotationQueue([a, b], 'layar-16x9', T0)).toEqual([]);
    expect(rotationQueue([{ ...a, status: 'ended' }], 'papan-2x1', T0)).toEqual([]);
  });

  it('interval tidak pernah di bawah batas', () => {
    expect(rotationIntervalMs(30, 15)).toBe(30_000);
    expect(rotationIntervalMs(5, 5)).toBe(10_000);
  });

  it('berganti sesuai interval & tidak berganti ke gambar yang belum siap', () => {
    const queue = rotationQueue([a, b], 'papan-2x1', T0);
    const ready = new Set(['a']);
    let s = stepRotation({ current: null, nextAt: 0, cursor: 0 }, queue, T0, 20_000, (id) => ready.has(id));
    expect(s.current).toBe('a');
    s = stepRotation(s, queue, T0 + 5_000, 20_000, (id) => ready.has(id));
    expect(s.current).toBe('a'); // belum waktunya
    s = stepRotation(s, queue, T0 + 21_000, 20_000, (id) => ready.has(id));
    expect(s.current).toBe('a'); // b belum siap → tetap a
    ready.add('b');
    s = stepRotation(s, queue, T0 + 27_000, 20_000, (id) => ready.has(id));
    expect(s.current).toBe('b');
    expect(s.nextAt).toBe(T0 + 47_000);
  });

  it('tanpa materi siap → placeholder; billboard berbeda mulai dari giliran berbeda', () => {
    expect(stepRotation(initialRotation('bb-x-1'), [], T0, 20_000, () => true).current).toBeNull();
    const many = ['a', 'b', 'c', 'd', 'e'].map((id) => valid({ id }));
    const q = rotationQueue(many, 'papan-2x1', T0);
    const first = new Set(['bb-a-1', 'bb-a-2', 'bb-a-3', 'bb-b-1'].map((id) => stepRotation(initialRotation(id), q, T0, 20_000, () => true).current));
    expect(first.size).toBeGreaterThan(1);
  });
});

describe('AdCache', () => {
  it('simpan, baca, kedaluwarsa (TTL & akhir kampanye), indeks terpisah dari save', async () => {
    const storage = new MemoryStorage();
    const blobs = new MemoryBlobStore();
    const cache = new AdCache(blobs, storage);
    const c = valid();
    await cache.put(c, PNG, T0, 3600);
    expect(cache.has(c.id, T0 + 1000)).toBe(true);
    expect(await cache.read(c.id, T0)).toEqual(PNG);
    expect(cache.has(c.id, T0 + 3600_001)).toBe(false);
    expect(storage.getItem(AD_CACHE_INDEX_KEY)).toContain('"c1"');
    // Indeks dibaca ulang setelah game dimuat ulang (offline).
    const again = new AdCache(blobs, storage);
    expect(again.valid(T0 + 10).map((e) => e.creative.id)).toEqual(['c1']);
    // Kampanye berakhir lebih cepat dari TTL.
    const short = valid({ id: 'short', endsAt: '2027-03-01T00:10:00Z' });
    await cache.put(short, PNG, T0, 86400);
    expect(cache.has('short', T0 + 11 * 60_000)).toBe(false);
    expect(await cache.prune(T0 + 2 * 3600_000)).toEqual(expect.arrayContaining(['c1', 'short']));
    expect(blobs.files.size).toBe(0);
  });

  it('batas jumlah & ukuran: buang yang paling lama tidak dipakai', async () => {
    const cache = new AdCache(new MemoryBlobStore(), null, 2, 1_000_000);
    for (const [i, id] of ['x', 'y', 'z'].entries()) await cache.put(valid({ id }), PNG, T0 + i, 3600);
    expect(cache.valid(T0 + 10).map((e) => e.creative.id).sort()).toEqual(['y', 'z']);
  });

  it('indeks rusak tidak membuat game gagal', () => {
    const storage = new MemoryStorage();
    storage.setItem(AD_CACHE_INDEX_KEY, '{rusak');
    expect(new AdCache(new MemoryBlobStore(), storage).size().entries).toBe(0);
  });
});

describe('perkecil gambar', () => {
  it('rata-rata luas, ukuran tujuan tepat', () => {
    const src = { width: 4, height: 2, data: new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 0, 0, 255, 0, 0, 255, 255, 0, 0, 0, 255, 0, 0, 0, 255]) };
    const out = downsampleArea(src, 2, 1);
    expect([out.width, out.height]).toEqual([2, 1]);
    expect(Array.from(out.data)).toEqual([128, 0, 128, 255, 0, 0, 0, 255]);
  });
});

describe('AdAnalytics (diagnostik, bukan impresi berbayar)', () => {
  it('render sekali per penayangan, terlihat setelah 1 detik terus-menerus', () => {
    const a = new AdAnalytics(new MemoryStorage());
    const f = { offline: false, demo: false };
    a.rendered('bb-1', 'kampus', 'c1', T0, f);
    a.visibility('bb-1', true, 600, T0, f);
    a.visibility('bb-1', false, 200, T0, f); // terputus → hitung ulang
    a.visibility('bb-1', true, 600, T0, f);
    expect(a.summary()).toEqual({ render: 1, visible: 0 });
    a.visibility('bb-1', true, VISIBLE_DWELL_MS, T0, f);
    a.visibility('bb-1', true, 5000, T0, f);
    expect(a.summary()).toEqual({ render: 1, visible: 1 });
    a.rendered('bb-1', 'kampus', null, T0, f); // placeholder tidak dicatat
    a.visibility('bb-1', true, 5000, T0, f);
    expect(a.summary()).toEqual({ render: 1, visible: 1 });
  });

  it('tanda offline & demo ikut tercatat; antrean dibatasi', () => {
    const a = new AdAnalytics(null);
    a.rendered('bb-1', 'm', 'c1', T0, { offline: true, demo: true });
    expect(a.list()[0]).toMatchObject({ offline: true, demo: true });
    for (let i = 0; i < AD_DIAG_MAX + 50; i++) a.rendered(`bb-${i}`, 'm', 'c1', T0, { offline: false, demo: false });
    expect(a.list()).toHaveLength(AD_DIAG_MAX);
    expect(a.drain()).toHaveLength(AD_DIAG_MAX);
    expect(a.list()).toHaveLength(0);
  });
});

describe('jaringan', () => {
  it('coba ulang bertahap lalu berhenti', () => {
    expect([0, 1, 2, 3, 4].map(retryDelayMs)).toEqual([5_000, 15_000, 45_000, 120_000, 300_000]);
    expect(retryDelayMs(5)).toBeNull();
  });
  it('jatah permintaan per jam', () => {
    const b = new RequestBudget(3, 1000);
    expect([b.take(0), b.take(1), b.take(2), b.take(3)]).toEqual([true, true, true, false]);
    expect(b.take(1001)).toBe(true);
  });
});

// ------------------------------------------------------------------ AdManager end-to-end (tanpa browser)

class FakeSource implements AdSource {
  config: unknown = null;
  files = new Map<string, Uint8Array>();
  configCalls = 0;
  fileCalls = 0;
  down = false;
  async fetchConfig(): Promise<unknown> {
    this.configCalls++;
    if (this.down) throw new AdNetworkError('jaringan gagal', true);
    return this.config;
  }
  async fetchCreative(c: AdCreative): Promise<{ bytes: Uint8Array; contentType: string | null }> {
    this.fileCalls++;
    if (this.down) throw new AdNetworkError('jaringan gagal', true);
    const f = this.files.get(c.id);
    if (!f) throw new AdNetworkError('HTTP 404', false);
    return { bytes: f, contentType: c.mime };
  }
}

function harness(storage = new MemoryStorage(), blobs = new MemoryBlobStore()) {
  let now = T0;
  const timers: { at: number; fn: () => void }[] = [];
  const source = new FakeSource();
  const decode: ImageDecoder = async (bytes) => {
    if (bytes[0] === 0xff) throw new Error('rusak');
    return { width: 600, height: 300, data: new Uint8ClampedArray(600 * 300 * 4).fill(200) };
  };
  let online = true;
  const mgr = new AdManager({
    source,
    cache: new AdCache(blobs, storage),
    analytics: new AdAnalytics(storage),
    decode,
    origin: ORIGIN,
    now: () => now,
    isOnline: () => online,
    schedule: (fn, ms) => timers.push({ at: now + ms, fn }),
    random: () => 0,
    log: () => undefined,
  });
  const flush = async (): Promise<void> => {
    for (let i = 0; i < 20; i++) await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
    for (let i = 0; i < 20; i++) await Promise.resolve();
  };
  const advance = async (ms: number): Promise<void> => {
    now += ms;
    for (const t of timers.splice(0).sort((x, y) => x.at - y.at)) {
      if (t.at <= now) t.fn();
      else timers.push(t);
    }
    await flush();
  };
  const bb = { id: 'bb-kampus-1', mapId: 'kampus', slot: 'papan-2x1', enabled: true, surface: { w: 96, h: 48 } };
  return { mgr, source, flush, advance, bb, timers, setOnline: (v: boolean) => (online = v), storage, blobs };
}

const cfgResponse = (creatives: Record<string, unknown>[], config: Record<string, unknown> = {}) => ({
  demo: false,
  config: { allowedHosts: ['cdn.iklan.example'], rotationSeconds: 20, minRotationSeconds: 15, ...config },
  creatives,
});

describe('AdManager', () => {
  it('memuat konfigurasi, mengunduh, memvalidasi, menyimpan, lalu menayangkan & merotasi', async () => {
    const h = harness();
    h.source.config = cfgResponse([creative({ id: 'a' }), creative({ id: 'b' })]);
    h.source.files.set('a', PNG);
    h.source.files.set('b', PNG);
    h.mgr.setNeededSlots(['papan-2x1']);
    h.mgr.start();
    await h.flush();
    expect(h.mgr.getStatus()).toBe('online');
    expect(h.mgr.pick(h.bb)).toBeNull(); // gambar sedang disiapkan → placeholder dulu
    await h.flush();
    const first = h.mgr.pick(h.bb);
    expect(first?.image.width).toBe(96);
    expect(first?.image.height).toBe(48);
    await h.advance(5_000);
    expect(h.mgr.pick(h.bb)?.creativeId).toBe(first?.creativeId);
    await h.advance(20_000);
    expect(h.mgr.pick(h.bb)?.creativeId).not.toBe(first?.creativeId);
    // Tidak meminta ulang file yang sudah di cache.
    expect(h.source.fileCalls).toBe(2);
  });

  it('billboard nonaktif tidak pernah menayangkan iklan', async () => {
    const h = harness();
    h.source.config = cfgResponse([creative({ id: 'a' })]);
    h.source.files.set('a', PNG);
    h.mgr.setNeededSlots(['papan-2x1']);
    h.mgr.start();
    await h.flush();
    await h.flush();
    expect(h.mgr.pick({ ...h.bb, enabled: false })).toBeNull();
  });

  it('file berbahaya / rusak ditolak, tidak dicoba terus-menerus', async () => {
    const h = harness();
    h.source.config = cfgResponse([creative({ id: 'a' })]);
    h.source.files.set('a', new TextEncoder().encode('<script>alert(1)</script>'));
    h.mgr.setNeededSlots(['papan-2x1']);
    h.mgr.start();
    await h.flush();
    for (let i = 0; i < 5; i++) {
      h.mgr.pick(h.bb);
      await h.flush();
    }
    expect(h.mgr.pick(h.bb)).toBeNull();
    expect(h.source.fileCalls).toBe(1);
  });

  it('offline: memakai cache yang masih berlaku, ditandai offline; coba ulang bertahap lalu berhenti', async () => {
    const storage = new MemoryStorage();
    const blobs = new MemoryBlobStore();
    // Sesi pertama online: materi masuk cache.
    const h1 = harness(storage, blobs);
    h1.source.config = cfgResponse([creative({ id: 'a' })]);
    h1.source.files.set('a', PNG);
    h1.mgr.setNeededSlots(['papan-2x1']);
    h1.mgr.start();
    await h1.flush();
    // Sesi kedua: server mati.
    const h2 = harness(storage, blobs);
    h2.source.down = true;
    h2.mgr.setNeededSlots(['papan-2x1']);
    h2.mgr.start();
    await h2.flush();
    expect(h2.mgr.getStatus()).toBe('offline');
    expect(h2.mgr.isOffline()).toBe(true);
    h2.mgr.pick(h2.bb);
    await h2.flush();
    expect(h2.mgr.pick(h2.bb)?.creativeId).toBe('a');
    for (let i = 0; i < 10; i++) await h2.advance(400_000);
    expect(h2.source.configCalls).toBe(6); // 1 + 5 coba ulang, lalu menunggu event "online"
    h2.source.down = false;
    h2.source.config = cfgResponse([creative({ id: 'a' })]);
    h2.mgr.notifyOnline();
    await h2.advance(2_000);
    expect(h2.mgr.getStatus()).toBe('online');
  });

  it('offline tanpa cache → placeholder; perangkat offline tidak meminta ke jaringan', async () => {
    const h = harness();
    h.setOnline(false);
    h.mgr.start();
    await h.flush();
    expect(h.source.configCalls).toBe(0);
    expect(h.mgr.pick(h.bb)).toBeNull();
  });

  it('offlineFallback mati → cache tidak dipakai saat gagal', async () => {
    const storage = new MemoryStorage();
    const blobs = new MemoryBlobStore();
    const h1 = harness(storage, blobs);
    h1.source.config = cfgResponse([creative({ id: 'a' })], { offlineFallback: false });
    h1.source.files.set('a', PNG);
    h1.mgr.setNeededSlots(['papan-2x1']);
    h1.mgr.start();
    await h1.flush();
    // Konfigurasi terakhir (offlineFallback=false) belum diketahui sesi baru → bawaan; tapi sesi yang sama:
    h1.source.down = true;
    await h1.advance(900_000); // refresh gagal
    expect(h1.mgr.getStatus()).toBe('offline');
    expect(h1.mgr.pick(h1.bb)).toBeNull();
  });

  it('backend mematikan iklan → semua kembali ke placeholder', async () => {
    const h = harness();
    h.source.config = cfgResponse([creative({ id: 'a' })], { enabled: false });
    h.source.files.set('a', PNG);
    h.mgr.setNeededSlots(['papan-2x1']);
    h.mgr.start();
    await h.flush();
    expect(h.mgr.getStatus()).toBe('off');
    expect(h.mgr.pick(h.bb)).toBeNull();
    expect(h.source.fileCalls).toBe(0);
  });

  it('respons rusak tidak membuat game gagal', async () => {
    const h = harness();
    h.source.config = '<html>bukan json</html>';
    h.mgr.start();
    await h.flush();
    expect(h.mgr.getStatus()).toBe('offline');
    expect(h.mgr.pick(h.bb)).toBeNull();
    expect(h.mgr.info().lastError).not.toBe('');
  });

  it('gambar yang ukurannya tidak sesuai metadata ditolak', async () => {
    const h = harness();
    h.source.config = cfgResponse([creative({ id: 'a', width: 800, height: 400 })]);
    h.source.files.set('a', PNG);
    h.mgr.setNeededSlots(['papan-2x1']);
    h.mgr.start();
    await h.flush();
    h.mgr.pick(h.bb);
    await h.flush();
    expect(h.mgr.pick(h.bb)).toBeNull();
  });
});

describe('AdManager ↔ backend (Milestone 3)', () => {
  it('billboard dimatikan dashboard tidak menayangkan iklan', async () => {
    const h = harness();
    h.source.config = { ...cfgResponse([creative({ id: 'a' })]), disabledBillboards: ['bb-kampus-1'] };
    h.source.files.set('a', PNG);
    h.mgr.setNeededSlots(['papan-2x1']);
    h.mgr.start();
    await h.flush();
    const other = { ...h.bb, id: 'bb-kampus-2' };
    h.mgr.pick(h.bb);
    h.mgr.pick(other);
    await h.flush();
    expect(h.mgr.pick(h.bb)).toBeNull();
    expect(h.mgr.pick(other)?.creativeId).toBe('a');
  });

  it('laporan permintaan sekali per peta & diagnostik dikirim tiap menit (gagal → antre lagi)', async () => {
    const h = harness();
    const sent: { endpoint: string; body: Record<string, unknown> }[] = [];
    let failNext = false;
    (h.source as AdSource).report = async (endpoint, body) => {
      if (failNext) {
        failNext = false;
        throw new AdNetworkError('HTTP 503', true);
      }
      sent.push({ endpoint, body: body as Record<string, unknown> });
    };
    h.source.config = cfgResponse([creative({ id: 'a' })]);
    h.mgr.start();
    await h.flush();
    h.mgr.reportPlacements('kampus', ['bb-kampus-1', 'bb-kampus-2']);
    h.mgr.reportPlacements('kampus', ['bb-kampus-1']);
    await h.flush();
    expect(sent.filter((s) => s.endpoint === 'request')).toHaveLength(1);
    h.mgr.analytics.rendered('bb-kampus-1', 'kampus', 'a', T0, { offline: false, demo: false });
    failNext = true;
    await h.advance(60_000);
    expect(h.mgr.analytics.list()).toHaveLength(1); // gagal → dikembalikan
    await h.advance(60_000);
    const imp = sent.find((s) => s.endpoint === 'impression');
    expect((imp?.body.events as unknown[]).length).toBe(1);
    expect(String(imp?.body.nonce)).toMatch(/^[a-z0-9]{24}$/);
    expect(h.mgr.analytics.list()).toHaveLength(0);
  });

  it('URL materi dari backend iklan (asal alamat konfigurasi, HTTPS) dipercaya', () => {
    expect(validateCreativeUrl('creatives/a', cfg, ORIGIN, 'https://iklan.example/api/ads/config')).toBe('https://iklan.example/api/ads/creatives/a');
    expect(() => validateCreativeUrl('creatives/a', cfg, ORIGIN, 'http://iklan.example/api/ads/config')).toThrow(/HTTPS/);
  });
});
