/**
 * MockAdProvider: provider tiruan untuk pengujian. Memakai materi DEMO fiktif di public/ads-demo.
 *
 * - Selalu ditandai demo; dashboard memberi label "DEMO DATA".
 * - TIDAK menghasilkan pendapatan dan TIDAK pernah mengonfirmasi impresi berbayar.
 * - Tidak memerlukan kredensial.
 */
import { readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import type { Creative, Mime } from '../types.ts';
import { ID } from '../validate.ts';
import type { AdProviderAdapter, AdRequestContext, ImpressionReport, ImpressionResult, ProviderStatus } from './AdProviderAdapter.ts';

const MIMES: Mime[] = ['image/png', 'image/jpeg', 'image/webp'];
const ASPECTS = ['2:1', '3:1', '16:9'];

export class MockAdProvider implements AdProviderAdapter {
  readonly id = 'mock';
  readonly demo = true;
  private creatives: Creative[] = [];
  private files = new Map<string, string>();
  private ready = false;
  private error = '';
  private readonly demoDir: string;

  constructor(demoDir: string) {
    this.demoDir = demoDir;
  }

  async initialize(): Promise<void> {
    try {
      const raw = JSON.parse(readFileSync(join(this.demoDir, 'config.json'), 'utf8')) as { creatives?: unknown };
      this.creatives = this.validateResponse(raw.creatives);
      for (const c of (raw.creatives as Record<string, unknown>[]) ?? []) {
        if (typeof c.id === 'string' && typeof c.url === 'string') this.files.set(c.id, basename(c.url));
      }
      this.ready = true;
      this.error = '';
    } catch (e) {
      this.ready = false;
      this.error = (e as Error).message;
    }
  }

  validateResponse(raw: unknown): Creative[] {
    if (!Array.isArray(raw)) throw new Error('daftar materi demo tidak valid');
    return raw.map((r: Record<string, unknown>) => {
      const ok =
        typeof r.id === 'string' && ID.test(r.id) &&
        typeof r.campaignId === 'string' && ID.test(r.campaignId) &&
        typeof r.slot === 'string' && ID.test(r.slot) &&
        ASPECTS.includes(r.aspect as string) && MIMES.includes(r.mime as Mime) &&
        Number.isInteger(r.width) && Number.isInteger(r.height) && Number.isInteger(r.bytes);
      if (!ok) throw new Error(`materi demo ${String(r.id)} tidak valid`);
      return {
        id: r.id as string,
        campaignId: r.campaignId as string,
        slot: r.slot as string,
        aspect: r.aspect as Creative['aspect'],
        mime: r.mime as Mime,
        width: r.width as number,
        height: r.height as number,
        bytes: r.bytes as number,
        startsAt: Date.parse(String(r.startsAt)),
        endsAt: Date.parse(String(r.endsAt)),
        priority: Number(r.priority ?? 0),
        weight: Number(r.weight ?? 1),
        status: (r.status as Creative['status']) ?? 'active',
        label: `${r.id as string} (DEMO)`,
      };
    });
  }

  async requestAd(ctx: AdRequestContext): Promise<Creative[]> {
    return this.creatives.filter((c) => c.slot === ctx.slot && c.status === 'active' && ctx.now >= c.startsAt && ctx.now < c.endsAt);
  }

  async getCreative(id: string): Promise<{ bytes: Buffer; mime: Mime } | null> {
    const c = this.creatives.find((x) => x.id === id);
    const file = this.files.get(id);
    if (!c || !file) return null;
    return { bytes: readFileSync(join(this.demoDir, file)), mime: c.mime };
  }

  async reportImpression(_r: ImpressionReport): Promise<ImpressionResult> {
    return { confirmed: false, reason: 'MockAdProvider tidak pernah mengonfirmasi impresi berbayar (DEMO).' };
  }

  getProviderStatus(): ProviderStatus {
    return this.ready
      ? { ok: true, state: 'connected', message: `${this.creatives.length} materi demo`, demo: true }
      : { ok: false, state: 'error', message: this.error || 'belum dimulai', demo: true };
  }

  async dispose(): Promise<void> {
    this.ready = false;
  }
}
