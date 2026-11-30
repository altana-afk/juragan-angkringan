/**
 * AdCache: menyimpan file materi iklan yang SUDAH divalidasi, terpisah dari save pemain.
 *
 * - Isi file di Cache Storage browser (atau memori bila tidak tersedia); indeks kecil di localStorage
 *   dengan kunci sendiri ("ja_ad_cache_v1"), tidak pernah di save game.
 * - Masa berlaku = min(saat diunduh + TTL, akhir kampanye). Kedaluwarsa → tidak dipakai & dibuang.
 * - Batas jumlah & total ukuran; yang paling lama tidak dipakai dibuang lebih dulu (LRU).
 * - Gambar yang sudah dibuka (RGBA ukuran area iklan) disimpan di memori untuk dipakai ulang tanpa decode ulang.
 */
import type { StorageLike } from '../systems/SaveSystem';
import type { RgbaImage } from './billboard/shear';
import type { AdCreative } from './AdTypes';

export const AD_CACHE_INDEX_KEY = 'ja_ad_cache_v1';
export const AD_CACHE_MAX_ENTRIES = 40;
export const AD_CACHE_MAX_BYTES = 8 * 1024 * 1024;

/** Penyimpanan isi file (Cache Storage di browser, Map di test). */
export interface AdBlobStore {
  get(id: string): Promise<Uint8Array | null>;
  put(id: string, bytes: Uint8Array, mime: string): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface AdCacheEntry {
  readonly creative: AdCreative;
  readonly bytes: number;
  readonly fetchedAt: number;
  readonly expiresAt: number;
  lastUsed: number;
}

export class MemoryBlobStore implements AdBlobStore {
  readonly files = new Map<string, Uint8Array>();
  async get(id: string): Promise<Uint8Array | null> {
    return this.files.get(id) ?? null;
  }
  async put(id: string, bytes: Uint8Array): Promise<void> {
    this.files.set(id, bytes);
  }
  async delete(id: string): Promise<void> {
    this.files.delete(id);
  }
}

/** Cache Storage browser. Kunci = URL palsu di asal yang sama (tidak pernah diminta ke jaringan). */
export class CacheStorageBlobStore implements AdBlobStore {
  private static readonly NAME = 'ja-ad-creatives-v1';
  private key(id: string): string {
    return new URL(`/__ad-cache/${encodeURIComponent(id)}`, location.origin).href;
  }
  async get(id: string): Promise<Uint8Array | null> {
    const res = await (await caches.open(CacheStorageBlobStore.NAME)).match(this.key(id));
    return res ? new Uint8Array(await res.arrayBuffer()) : null;
  }
  async put(id: string, bytes: Uint8Array, mime: string): Promise<void> {
    const body = bytes.slice().buffer;
    await (await caches.open(CacheStorageBlobStore.NAME)).put(this.key(id), new Response(body, { headers: { 'Content-Type': mime } }));
  }
  async delete(id: string): Promise<void> {
    await (await caches.open(CacheStorageBlobStore.NAME)).delete(this.key(id));
  }
}

export function defaultBlobStore(): AdBlobStore {
  try {
    if (typeof caches !== 'undefined' && typeof location !== 'undefined' && location.protocol !== 'file:') return new CacheStorageBlobStore();
  } catch {
    /* Cache Storage tidak tersedia (mis. mode privat) */
  }
  return new MemoryBlobStore();
}

export class AdCache {
  private readonly entries = new Map<string, AdCacheEntry>();
  private readonly images = new Map<string, RgbaImage>();

  constructor(
    private readonly blobs: AdBlobStore,
    private readonly index: StorageLike | null,
    private readonly maxEntries = AD_CACHE_MAX_ENTRIES,
    private readonly maxBytes = AD_CACHE_MAX_BYTES,
  ) {
    this.load();
  }

  private load(): void {
    try {
      const raw = this.index?.getItem(AD_CACHE_INDEX_KEY);
      const list = raw ? (JSON.parse(raw) as AdCacheEntry[]) : [];
      if (Array.isArray(list)) for (const e of list) if (e?.creative?.id) this.entries.set(e.creative.id, e);
    } catch {
      this.entries.clear(); // indeks rusak: mulai dari kosong (file lama dibuang saat prune)
    }
  }

  private persist(): void {
    try {
      this.index?.setItem(AD_CACHE_INDEX_KEY, JSON.stringify([...this.entries.values()]));
    } catch {
      /* penyimpanan penuh: cache tetap jalan di memori */
    }
  }

  /** Entri yang masih berlaku (belum kedaluwarsa & kampanye belum berakhir). */
  valid(now: number): AdCacheEntry[] {
    return [...this.entries.values()].filter((e) => e.expiresAt > now && e.creative.endsAt > now);
  }

  has(id: string, now: number): boolean {
    const e = this.entries.get(id);
    return !!e && e.expiresAt > now && e.creative.endsAt > now;
  }

  async put(creative: AdCreative, bytes: Uint8Array, now: number, ttlSeconds: number): Promise<void> {
    await this.blobs.put(creative.id, bytes, creative.mime);
    this.entries.set(creative.id, {
      creative,
      bytes: bytes.length,
      fetchedAt: now,
      expiresAt: Math.min(now + ttlSeconds * 1000, creative.endsAt),
      lastUsed: now,
    });
    await this.prune(now);
    this.persist();
  }

  async read(id: string, now: number): Promise<Uint8Array | null> {
    if (!this.has(id, now)) return null;
    const bytes = await this.blobs.get(id);
    if (!bytes) {
      this.entries.delete(id);
      this.persist();
      return null;
    }
    return bytes;
  }

  /** Gambar siap pakai (sudah dibuka & diperkecil) di memori. */
  image(key: string): RgbaImage | null {
    return this.images.get(key) ?? null;
  }

  setImage(key: string, img: RgbaImage): void {
    this.images.set(key, img);
  }

  touch(id: string, now: number): void {
    const e = this.entries.get(id);
    if (e) e.lastUsed = now;
  }

  /** Buang yang kedaluwarsa, lalu yang paling lama tidak dipakai sampai di bawah batas. */
  async prune(now: number): Promise<string[]> {
    const removed: string[] = [];
    const drop = async (id: string): Promise<void> => {
      this.entries.delete(id);
      for (const k of [...this.images.keys()]) if (k.startsWith(`${id}@`)) this.images.delete(k);
      removed.push(id);
      await this.blobs.delete(id).catch(() => undefined);
    };
    for (const e of [...this.entries.values()]) if (e.expiresAt <= now || e.creative.endsAt <= now) await drop(e.creative.id);
    const byAge = [...this.entries.values()].sort((a, b) => a.lastUsed - b.lastUsed);
    let total = byAge.reduce((s, e) => s + e.bytes, 0);
    while (byAge.length && (byAge.length > this.maxEntries || total > this.maxBytes)) {
      const e = byAge.shift() as AdCacheEntry;
      total -= e.bytes;
      await drop(e.creative.id);
    }
    if (removed.length) this.persist();
    return removed;
  }

  size(): { entries: number; bytes: number } {
    let bytes = 0;
    for (const e of this.entries.values()) bytes += e.bytes;
    return { entries: this.entries.size, bytes };
  }
}
