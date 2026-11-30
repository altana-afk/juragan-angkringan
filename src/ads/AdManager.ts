/**
 * AdManager: mengatur alur iklan dinamis tanpa pernah menahan permainan.
 *
 *   1. minta konfigurasi ke sumber iklan (latar belakang, setelah dunia game tampil)
 *   2. validasi metadata (AdValidator)   3. unduh gambar yang dibutuhkan peta (maks 2 sekaligus)
 *   4. validasi file (tanda tangan, ukuran) → simpan di AdCache   5. buka & perkecil ke ukuran area iklan
 *   6. BillboardRenderer menanyakan materi tiap billboard (AdRotation) dan menukar tekstur bila sudah siap
 *
 * Gagal jaringan → materi cache yang masih berlaku (bila offlineFallback), selain itu placeholder.
 * Coba ulang bertahap (5 dtk → 5 mnt), lalu menunggu event "online" + jeda acak. Permintaan dijatah per jam.
 * Tidak ada yang di sini mengubah uang, stok, waktu, atau save permainan.
 */
import type { StorageLike } from '../systems/SaveSystem';
import { AdAnalytics } from './AdAnalytics';
import { AdCache } from './AdCache';
import { AdNetworkError, RequestBudget, retryDelayMs, type AdSource } from './AdNetworkAdapter';
import { initialRotation, rotationIntervalMs, rotationQueue, stepRotation, type RotationState } from './AdRotation';
import type { AdClientConfig, AdCreative, AdMime, AdSystemStatus } from './AdTypes';
import { DEFAULT_CLIENT_CONFIG, isCreativeLive, validateConfigResponse, validateCreativeBytes, validateDecodedSize } from './AdValidator';
import type { RgbaImage } from './billboard/shear';
import { downsampleArea } from './imageScale';

/** Buka file gambar menjadi RGBA (browser: createImageBitmap). */
export type ImageDecoder = (bytes: Uint8Array, mime: AdMime) => Promise<RgbaImage>;

export interface AdManagerDeps {
  readonly source: AdSource;
  readonly cache: AdCache;
  readonly analytics: AdAnalytics;
  readonly decode: ImageDecoder;
  readonly origin: string;
  /** Alamat konfigurasi (dasar URL relatif materi). Bawaan = origin. */
  readonly baseUrl?: string;
  readonly now?: () => number;
  readonly isOnline?: () => boolean;
  readonly schedule?: (fn: () => void, ms: number) => unknown;
  readonly random?: () => number;
  readonly log?: (msg: string) => void;
}

export interface BillboardAdRequest {
  readonly id: string;
  readonly mapId: string;
  readonly slot: string;
  readonly enabled: boolean;
  readonly surface: { readonly w: number; readonly h: number };
}

export interface AdPick {
  readonly creativeId: string;
  readonly image: RgbaImage;
}

/** Interval kirim diagnostik (ms). */
const DIAG_FLUSH_MS = 60_000;

const imageKey = (id: string, w: number, h: number): string => `${id}@${w}x${h}`;

export class AdManager {
  private status: AdSystemStatus = 'off';
  private config: AdClientConfig = DEFAULT_CLIENT_CONFIG;
  private creatives: AdCreative[] = [];
  private demo = false;
  private started = false;
  private failures = 0;
  private waitingForOnline = false;
  private readonly rotations = new Map<string, RotationState>();
  private readonly preparing = new Set<string>();
  private readonly downloading = new Set<string>();
  private readonly failedCreatives = new Set<string>();
  private readonly neededSlots = new Set<string>();
  private readonly budget = new RequestBudget();
  private active = 0;
  private lastError = '';
  /** Backend mematikan sistem iklan (config.enabled = false): cache juga tidak dipakai. */
  private disabledByConfig = false;
  /** Billboard yang dimatikan dari dashboard. */
  private disabledBillboards = new Set<string>();
  private readonly reportedMaps = new Set<string>();
  private readonly now: () => number;
  private readonly isOnline: () => boolean;
  private readonly schedule: (fn: () => void, ms: number) => unknown;
  private readonly random: () => number;
  private readonly log: (msg: string) => void;

  constructor(private readonly deps: AdManagerDeps) {
    this.now = deps.now ?? (() => Date.now());
    this.isOnline = deps.isOnline ?? (() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
    this.schedule = deps.schedule ?? ((fn, ms) => setTimeout(fn, ms));
    this.random = deps.random ?? Math.random;
    this.log = deps.log ?? ((m) => console.info(`[Iklan] ${m}`));
  }

  /** Mulai di latar belakang. Aman dipanggil berkali-kali. Tidak pernah melempar. */
  start(): void {
    if (this.started) return;
    this.started = true;
    this.status = 'loading';
    void this.deps.cache.prune(this.now()).catch(() => undefined);
    void this.refresh();
    if (this.deps.source.report) this.schedule(() => this.flushDiagnostics(), DIAG_FLUSH_MS);
  }

  /** Kirim diagnostik ke backend tiap menit (gagal → dikembalikan ke antrean). Tidak pernah melempar. */
  private flushDiagnostics(): void {
    this.schedule(() => this.flushDiagnostics(), DIAG_FLUSH_MS);
    const report = this.deps.source.report;
    if (!report || this.status !== 'online' || !this.analytics.list().length || !this.budget.take(this.now())) return;
    const events = this.analytics.drain().slice(-100);
    const nonce = Array.from({ length: 24 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(this.random() * 36)]).join('');
    report('impression', { nonce, sentAt: this.now(), events }, this.config.timeoutMs).catch((e: unknown) => {
      if (!(e instanceof AdNetworkError) || e.retryable) this.analytics.requeue(events);
    });
  }

  /**
   * Peta dimuat: laporkan permintaan slot billboard aktif ke backend (dasar fill rate). Sekali per peta per sesi.
   */
  reportPlacements(mapId: string, billboardIds: readonly string[]): void {
    const report = this.deps.source.report;
    if (!report || !billboardIds.length || this.reportedMaps.has(mapId) || !this.isOnline()) return;
    if (!this.budget.take(this.now())) return;
    this.reportedMaps.add(mapId);
    report('request', { mapId, billboardIds: billboardIds.slice(0, 50) }, this.config.timeoutMs).catch(() => this.reportedMaps.delete(mapId));
  }

  /** Dipanggil saat koneksi kembali (event "online"): coba lagi setelah jeda acak 2–10 detik. */
  notifyOnline(): void {
    if (!this.waitingForOnline && this.status === 'online') return;
    this.waitingForOnline = false;
    this.failures = 0;
    this.schedule(() => void this.refresh(), 2000 + Math.floor(this.random() * 8000));
  }

  /** Slot yang dipakai billboard di peta aktif (hanya materinya yang diunduh). */
  setNeededSlots(slots: Iterable<string>): void {
    this.neededSlots.clear();
    for (const s of slots) this.neededSlots.add(s);
    if (this.status === 'online') this.downloadMissing();
  }

  getStatus(): AdSystemStatus {
    return this.status;
  }

  isDemo(): boolean {
    return this.demo;
  }

  /** true = materi sedang ditayangkan dari cache tanpa koneksi ke sumber iklan. */
  isOffline(): boolean {
    return this.status !== 'online';
  }

  info(): { status: AdSystemStatus; demo: boolean; creatives: number; cache: { entries: number; bytes: number }; lastError: string } {
    return { status: this.status, demo: this.demo, creatives: this.available(this.now()).length, cache: this.deps.cache.size(), lastError: this.lastError };
  }

  get analytics(): AdAnalytics {
    return this.deps.analytics;
  }

  private async refresh(): Promise<void> {
    if (!this.isOnline()) {
      // Perangkat jelas offline: jangan buang permintaan; tunggu event "online".
      this.status = 'offline';
      this.waitingForOnline = true;
      return;
    }
    if (!this.budget.take(this.now())) return this.retryLater('batas permintaan per jam tercapai');
    try {
      const raw = await this.deps.source.fetchConfig(this.config.timeoutMs);
      const { response, rejected } = validateConfigResponse(raw, this.deps.origin, this.deps.baseUrl ?? this.deps.origin);
      for (const r of rejected) this.log(`materi ditolak: ${r}`);
      this.config = response.config;
      this.demo = response.demo;
      this.disabledBillboards = new Set(response.disabledBillboards);
      this.failures = 0;
      this.disabledByConfig = !response.config.enabled;
      if (!response.config.enabled) {
        this.status = 'off';
        this.creatives = [];
        this.rotations.clear();
      } else {
        this.status = 'online';
        this.creatives = [...response.creatives];
        this.downloadMissing();
      }
      this.lastError = '';
      this.schedule(() => void this.refresh(), this.config.refreshSeconds * 1000);
    } catch (e) {
      this.lastError = (e as Error).message;
      const retryable = !(e instanceof AdNetworkError) || e.retryable;
      this.status = retryable ? 'offline' : 'error';
      this.log(`konfigurasi gagal: ${this.lastError}`);
      if (retryable) this.retryLater(this.lastError);
    }
  }

  private retryLater(reason: string): void {
    const delay = retryDelayMs(this.failures++);
    if (delay === null) {
      this.waitingForOnline = true;
      this.log(`berhenti mencoba (${reason}); menunggu koneksi kembali`);
      return;
    }
    this.schedule(() => void this.refresh(), delay);
  }

  /** Materi yang boleh dipakai sekarang: dari sumber bila online, dari cache bila offline. */
  private available(now: number): AdCreative[] {
    if (this.status === 'online') return this.creatives.filter((c) => isCreativeLive(c, now));
    if (this.disabledByConfig) return [];
    if (!this.config.offlineFallback) return [];
    return this.deps.cache
      .valid(now)
      .map((e) => e.creative)
      .filter((c) => isCreativeLive(c, now));
  }

  private downloadMissing(): void {
    const now = this.now();
    for (const c of this.creatives) {
      if (!this.neededSlots.has(c.slot) || !isCreativeLive(c, now)) continue;
      if (this.deps.cache.has(c.id, now) || this.downloading.has(c.id) || this.failedCreatives.has(c.id)) continue;
      this.downloading.add(c.id);
    }
    this.pump();
  }

  /** Unduh maks 2 sekaligus. */
  private pump(): void {
    while (this.active < 2) {
      const next = [...this.downloading].find((id) => !this.preparing.has(`dl:${id}`));
      if (!next) return;
      const creative = this.creatives.find((c) => c.id === next);
      this.preparing.add(`dl:${next}`);
      if (!creative) {
        this.downloading.delete(next);
        continue;
      }
      this.active++;
      void this.download(creative).finally(() => {
        this.active--;
        this.downloading.delete(creative.id);
        this.preparing.delete(`dl:${creative.id}`);
        this.pump();
      });
    }
  }

  private async download(c: AdCreative): Promise<void> {
    if (!this.budget.take(this.now())) return;
    try {
      const max = Math.min(this.config.maxCreativeBytes, c.bytes);
      const { bytes, contentType } = await this.deps.source.fetchCreative(c, this.config.timeoutMs, max);
      validateCreativeBytes(bytes, c, this.config, contentType);
      await this.deps.cache.put(c, bytes, this.now(), this.config.cacheTtlSeconds);
    } catch (e) {
      // File rusak/berbahaya tidak dicoba lagi sampai konfigurasi berikutnya; gangguan jaringan dicoba saat refresh.
      if (!(e instanceof AdNetworkError) || !e.retryable) this.failedCreatives.add(c.id);
      this.log(`materi ${c.id} gagal: ${(e as Error).message}`);
    }
  }

  /** Siapkan gambar (buka file cache → cek ukuran → perkecil ke area iklan) di latar belakang. */
  private prepare(c: AdCreative, w: number, h: number): void {
    const key = imageKey(c.id, w, h);
    if (this.deps.cache.image(key) || this.preparing.has(key) || this.failedCreatives.has(c.id)) return;
    this.preparing.add(key);
    void (async () => {
      try {
        const bytes = await this.deps.cache.read(c.id, this.now());
        if (!bytes) return;
        const img = await this.deps.decode(bytes, c.mime);
        validateDecodedSize(img.width, img.height, c);
        this.deps.cache.setImage(key, downsampleArea(img, w, h));
      } catch (e) {
        this.failedCreatives.add(c.id);
        this.log(`materi ${c.id} tidak bisa dibuka: ${(e as Error).message}`);
      } finally {
        this.preparing.delete(key);
      }
    })();
  }

  /**
   * Materi yang harus tampil di billboard sekarang, atau null = placeholder.
   * Murah; dipanggil BillboardRenderer beberapa kali per detik.
   */
  pick(b: BillboardAdRequest): AdPick | null {
    if (!b.enabled || this.disabledByConfig || !this.started || this.disabledBillboards.has(b.id)) return null;
    const now = this.now();
    const queue = rotationQueue(this.available(now), b.slot, now);
    for (const c of queue) this.prepare(c, b.surface.w, b.surface.h);
    const ready = (id: string): boolean => !!this.deps.cache.image(imageKey(id, b.surface.w, b.surface.h));
    const prev = this.rotations.get(b.id) ?? initialRotation(b.id);
    const next = stepRotation(prev, queue, now, rotationIntervalMs(this.config.rotationSeconds, this.config.minRotationSeconds), ready);
    this.rotations.set(b.id, next);
    if (!next.current) return null;
    const image = this.deps.cache.image(imageKey(next.current, b.surface.w, b.surface.h));
    if (!image) return null;
    this.deps.cache.touch(next.current, now);
    return { creativeId: next.current, image };
  }
}

/** Dekoder browser: hanya gambar raster; SVG/HTML tidak pernah lolos (sudah ditolak dari tanda tangan file). */
export const browserDecoder: ImageDecoder = async (bytes, mime) => {
  const bitmap = await createImageBitmap(new Blob([bytes.slice().buffer], { type: mime }));
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('kanvas 2D tidak tersedia');
    ctx.drawImage(bitmap, 0, 0);
    const data = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    return { width: data.width, height: data.height, data: data.data };
  } finally {
    bitmap.close();
  }
};

/** Bungkus StorageLike dari localStorage (null jika tidak bisa dipakai). */
export function localStorageOrNull(): StorageLike | null {
  try {
    const s = window.localStorage;
    s.getItem('ja_ad_probe');
    return s;
  } catch {
    return null;
  }
}
