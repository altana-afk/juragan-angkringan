/**
 * Penyimpanan backend iklan: satu file JSON, ditulis atomik (tulis file sementara lalu rename).
 * Cukup untuk skala game indie; bisa diganti database tanpa mengubah routes.
 *
 * Daftar billboard diambil dari peta game (src/data/maps/*.json) setiap server mulai; pengaturan dashboard
 * (override aktif/nonaktif, nama) dipertahankan per id.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { BillboardRow, DailyStat, ProviderRow, SlotDef, StoreData } from './types.ts';
import { BILLBOARD_ID, day } from './validate.ts';

const KIND: Record<string, BillboardRow['kind']> = {
  billboard_small: 'small',
  billboard_large: 'large',
  billboard_wide: 'large',
  billboard_digital: 'digital',
  wall_ad: 'wall',
  wall_ad_long: 'wall',
};

const DEFAULT_SLOT: Record<string, string> = {
  billboard_small: 'papan-2x1',
  billboard_large: 'papan-2x1',
  billboard_wide: 'papan-3x1',
  billboard_digital: 'layar-16x9',
  wall_ad: 'papan-2x1',
  wall_ad_long: 'papan-3x1',
};

export function defaultData(): StoreData {
  return {
    version: 1,
    settings: {
      game: {
        enabled: true,
        rotationSeconds: 30,
        minRotationSeconds: 15,
        cacheTtlSeconds: 86400,
        maxCreativeBytes: 512 * 1024,
        allowedMimes: ['image/png', 'image/jpeg', 'image/webp'],
        timeoutMs: 8000,
        offlineFallback: true,
        refreshSeconds: 900,
      },
      activeProvider: 'mock',
      logging: true,
      collectDiagnostics: true,
      requireConsent: false,
      retentionDays: 90,
    },
    slots: [],
    billboards: [],
    providers: [
      { id: 'mock', name: 'MockAdProvider (DEMO)', adapter: 'mock', enabled: true, config: {}, credentials: null, updatedAt: 0, lastTest: null },
    ],
    stats: [],
    nonces: {},
  };
}

/** Billboard dari peta game. */
export function readMapBillboards(mapsDir: string): Omit<BillboardRow, 'override' | 'name' | 'updatedAt'>[] {
  const out: Omit<BillboardRow, 'override' | 'name' | 'updatedAt'>[] = [];
  for (const f of readdirSync(mapsDir).filter((n) => n.endsWith('.json')).sort()) {
    const map = JSON.parse(readFileSync(join(mapsDir, f), 'utf8')) as { id: string; objects?: Record<string, unknown>[] };
    for (const o of map.objects ?? []) {
      if (typeof o.id !== 'string' || !BILLBOARD_ID.test(o.id) || typeof o.type !== 'string') continue;
      const base = o.type.replace(/_[xy]$/, '');
      const kind = KIND[base];
      if (!kind) continue;
      const ad = (o.ad ?? {}) as Record<string, unknown>;
      // Peta tidak lagi menyimpan konfigurasi "ad": slot diturunkan dari jenis billboard.
      const slot = typeof ad.slot === 'string' ? ad.slot : DEFAULT_SLOT[base] ?? '';
      out.push({ id: o.id, mapId: map.id, type: o.type, kind, slot, mapEnabled: ad.enabled !== false });
    }
  }
  return out;
}

export function readSlots(slotsFile: string): SlotDef[] {
  const raw = JSON.parse(readFileSync(slotsFile, 'utf8')) as { slots: { id: string; name: string; aspect: SlotDef['aspect'] }[] };
  return raw.slots.map((s) => ({ id: s.id, name: s.name, aspect: s.aspect, priority: 50 }));
}

export class Store {
  data: StoreData;
  private readonly file: string;

  constructor(dataDir: string, mapsDir: string, slotsFile: string, now: number) {
    mkdirSync(dataDir, { recursive: true });
    this.file = join(dataDir, 'store.json');
    this.data = existsSync(this.file) ? (JSON.parse(readFileSync(this.file, 'utf8')) as StoreData) : defaultData();
    // Sinkron dengan peta & slot game.
    const known = new Map(this.data.billboards.map((b) => [b.id, b]));
    this.data.billboards = readMapBillboards(mapsDir).map((b) => {
      const prev = known.get(b.id);
      return { ...b, override: prev?.override ?? null, name: prev?.name ?? b.id, updatedAt: prev?.updatedAt ?? now };
    });
    const prevSlots = new Map(this.data.slots.map((s) => [s.id, s]));
    this.data.slots = readSlots(slotsFile).map((s) => ({ ...s, priority: prevSlots.get(s.id)?.priority ?? s.priority }));
    for (const p of defaultData().providers) if (!this.data.providers.some((x) => x.id === p.id)) this.data.providers.push(p);
    this.prune(now);
    this.save();
  }

  save(): void {
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.data, null, 1));
    renameSync(tmp, this.file);
  }

  /** Billboard aktif secara efektif (override dashboard menang atas peta). */
  isActive(b: BillboardRow): boolean {
    return b.override ?? b.mapEnabled;
  }

  provider(id: string): ProviderRow | null {
    return this.data.providers.find((p) => p.id === id) ?? null;
  }

  /** Baris statistik harian (dibuat bila belum ada). */
  stat(billboardId: string, mapId: string, t: number): DailyStat {
    const d = day(t);
    let s = this.data.stats.find((x) => x.day === d && x.billboardId === billboardId);
    if (!s) {
      s = { day: d, billboardId, mapId, requests: 0, filled: 0, renders: 0, visible: 0, offlineOrDemo: 0, providerImpressions: 0, errors: 0 };
      this.data.stats.push(s);
    }
    return s;
  }

  /** Buang statistik lama & nonce kedaluwarsa. */
  prune(now: number): void {
    const cutoff = day(now - this.data.settings.retentionDays * 86400_000);
    this.data.stats = this.data.stats.filter((s) => s.day >= cutoff);
    for (const [k, exp] of Object.entries(this.data.nonces)) if (exp <= now) delete this.data.nonces[k];
  }
}
