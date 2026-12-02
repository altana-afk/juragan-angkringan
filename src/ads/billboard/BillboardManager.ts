/**
 * BillboardManager: daftar billboard pada peta yang sedang dimuat beserta status iklannya. Murni (tanpa Phaser).
 *
 * Sumber data = objek billboard di JSON peta (src/data/maps). Konfigurasi iklan tidak disimpan di save pemain,
 * dan tidak ada yang di sini mengubah uang, stok, waktu, atau statistik permainan.
 */
import { activeObjects, type MapData, type MapObjectData } from '../../world/MapData';
import { objectType } from '../../world/objectTypes';
import { placeholderFor } from '../AdFallback';
import { meetsVisibility } from '../AdVisibility';
import type { BillboardAdConfig } from './BillboardConfig';
import { billboardInfo, isBillboardType, type BillboardTypeInfo } from './billboardTypes';

/**
 * Ketersediaan materi iklan. Milestone 1 hanya placeholder/disabled;
 * Milestone 2 menambah status materi dari jaringan iklan (memuat, cache, tayang, offline).
 */
export type AdAvailability = 'placeholder' | 'disabled';

export interface BillboardRecord extends BillboardTypeInfo {
  readonly id: string;
  readonly mapId: string;
  readonly variant: string;
  /** Posisi sudut alas (ubin). Billboard selalu di permukaan tanah (z = 0); urutan gambar dari alas. */
  readonly x: number;
  readonly y: number;
  readonly z: 0;
  /** Ukuran alas (ubin). */
  readonly footprint: { readonly w: number; readonly d: number };
  readonly ad: BillboardAdConfig;
  readonly availability: AdAvailability;
  /** Kunci placeholder yang ditampilkan saat tidak ada materi iklan. */
  readonly placeholder: string;
}

export function toRecord(mapId: string, o: MapObjectData & { readonly ad?: BillboardAdConfig }): BillboardRecord {
  if (!o.ad) throw new Error(`Billboard ${o.id} tanpa konfigurasi iklan`);
  const info = billboardInfo(o.type);
  const def = objectType(o.type);
  return {
    ...info,
    id: o.id,
    mapId,
    variant: o.variant,
    x: o.x,
    y: o.y,
    z: 0,
    footprint: { w: def.footprint.w / 16, d: def.footprint.d / 16 },
    ad: o.ad,
    availability: o.ad.enabled ? 'placeholder' : 'disabled',
    placeholder: placeholderFor(o.id, info.surface, o.ad.enabled),
  };
}

/** Billboard yang tampil di peta (memperhitungkan objek yang hanya muncul setelah upgrade). */
export function collectBillboards(map: MapData, owned: readonly string[] = []): BillboardRecord[] {
  return activeObjects(map.objects, owned)
    .filter((o) => isBillboardType(o.type))
    .map((o) => toRecord(map.id, o));
}

export class BillboardManager {
  private readonly records: BillboardRecord[];
  private readonly byId = new Map<string, BillboardRecord>();
  private readonly ratios = new Map<string, number>();

  constructor(map: MapData, owned: readonly string[] = []) {
    this.records = collectBillboards(map, owned);
    for (const r of this.records) this.byId.set(r.id, r);
  }

  list(): readonly BillboardRecord[] {
    return this.records;
  }

  get(id: string): BillboardRecord | null {
    return this.byId.get(id) ?? null;
  }

  /** Resolusi tekstur area iklan yang dipakai: auto mengikuti mode hemat baterai. */
  effectiveQuality(id: string, lowPower: boolean): 'full' | 'low' {
    const q = this.get(id)?.ad.quality ?? 'auto';
    return q === 'auto' ? (lowPower ? 'low' : 'full') : q;
  }

  /** Catat porsi area iklan yang terlihat (dari BillboardRenderer). */
  setVisibleRatio(id: string, ratio: number): void {
    this.ratios.set(id, ratio);
  }

  visibleRatio(id: string): number {
    return this.ratios.get(id) ?? 0;
  }

  /** Terlihat menurut ambang visibility.minRatio billboard itu. */
  isVisible(id: string): boolean {
    const r = this.get(id);
    return r ? meetsVisibility(this.visibleRatio(id), r.ad.visibility.minRatio) : false;
  }
}
