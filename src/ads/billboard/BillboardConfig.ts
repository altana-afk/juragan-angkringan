/**
 * Konfigurasi iklan per billboard (blok `ad` pada objek billboard di JSON peta) + katalog Ad Slot.
 * Murni dan tervalidasi; dipakai parseMapData, editor peta, dan BillboardManager.
 *
 * Contoh di src/data/maps/<peta>.json:
 *   { "type": "billboard_large_x", "x": 1, "y": 19, "id": "bb-main-street-1",
 *     "ad": { "slot": "papan-2x1", "enabled": true, "quality": "auto", "visibility": { "minRatio": 0.5 } } }
 *
 * Konfigurasi iklan tidak pernah masuk save pemain.
 */
import adSlotsJson from '../../data/adSlots.json';
import type { AdAspect } from './billboardTypes';

/**
 * auto = penuh, kecuali mode hemat baterai aktif (setengah resolusi).
 * full = selalu resolusi penuh area iklan. low = selalu setengah resolusi (piksel lebih besar, tekstur ¼).
 */
export type BillboardQuality = 'auto' | 'full' | 'low';

export interface BillboardVisibility {
  /**
   * Porsi minimal area iklan yang harus terlihat di layar (0,1–1) agar billboard dianggap "terlihat"
   * oleh AdVisibility. Di bawah 0 piksel terlihat, gambar iklan tidak digambar sama sekali.
   */
  readonly minRatio: number;
}

export interface BillboardAdConfig {
  /** Id Ad Slot dari src/data/adSlots.json (atau backend). */
  readonly slot: string;
  /** Nonaktif = tidak pernah meminta iklan; papan menampilkan "DISEWAKAN". */
  readonly enabled: boolean;
  readonly quality: BillboardQuality;
  readonly visibility: BillboardVisibility;
}

export interface AdSlotDef {
  readonly id: string;
  readonly name: string;
  readonly aspect: AdAspect;
}

export const BILLBOARD_ID_PATTERN = /^bb-[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const AD_SLOT_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const QUALITIES: readonly BillboardQuality[] = ['auto', 'full', 'low'];
const ASPECTS: readonly AdAspect[] = ['2:1', '3:1', '16:9'];
export const DEFAULT_MIN_VISIBLE_RATIO = 0.5;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Validasi katalog slot; melempar error deskriptif. */
export function parseAdSlots(raw: unknown): AdSlotDef[] {
  if (!isRecord(raw) || !Array.isArray(raw.slots)) throw new Error('adSlots: "slots" harus berupa array');
  const seen = new Set<string>();
  return raw.slots.map((s: unknown, i: number) => {
    if (!isRecord(s)) throw new Error(`adSlots #${i} harus berupa objek`);
    const id = s.id;
    if (typeof id !== 'string' || !AD_SLOT_ID_PATTERN.test(id)) throw new Error(`adSlots #${i}: id tidak valid`);
    if (seen.has(id)) throw new Error(`adSlots: id ganda "${id}"`);
    seen.add(id);
    if (typeof s.name !== 'string' || !s.name.trim()) throw new Error(`adSlots "${id}": name kosong`);
    if (typeof s.aspect !== 'string' || !ASPECTS.includes(s.aspect as AdAspect)) throw new Error(`adSlots "${id}": aspect harus salah satu dari ${ASPECTS.join(', ')}`);
    return { id, name: s.name, aspect: s.aspect as AdAspect };
  });
}

export const AD_SLOTS: readonly AdSlotDef[] = parseAdSlots(adSlotsJson);

export function adSlot(id: string): AdSlotDef | null {
  return AD_SLOTS.find((s) => s.id === id) ?? null;
}

/** Slot bawaan untuk sebuah rasio (slot pertama dengan rasio itu). */
export function defaultSlotFor(aspect: AdAspect): string {
  const s = AD_SLOTS.find((x) => x.aspect === aspect);
  if (!s) throw new Error(`Tidak ada Ad Slot untuk rasio ${aspect}`);
  return s.id;
}

export function slotsFor(aspect: AdAspect): AdSlotDef[] {
  return AD_SLOTS.filter((s) => s.aspect === aspect);
}

export function defaultAdConfig(aspect: AdAspect): BillboardAdConfig {
  return { slot: defaultSlotFor(aspect), enabled: true, quality: 'auto', visibility: { minRatio: DEFAULT_MIN_VISIBLE_RATIO } };
}

/**
 * Baca blok `ad` mentah. `raw` undefined → konfigurasi bawaan. Melempar Error dengan pesan Indonesia
 * (diawali `where`) bila data tidak valid: slot tak dikenal, rasio slot tidak cocok, nilai di luar batas.
 */
export function parseBillboardAd(raw: unknown, aspect: AdAspect, where: string): BillboardAdConfig {
  const base = defaultAdConfig(aspect);
  if (raw === undefined) return base;
  if (!isRecord(raw)) throw new Error(`${where}: "ad" harus berupa objek`);
  const slot = raw.slot === undefined ? base.slot : raw.slot;
  if (typeof slot !== 'string' || !AD_SLOT_ID_PATTERN.test(slot)) throw new Error(`${where}: ad.slot tidak valid`);
  const def = adSlot(slot);
  if (!def) throw new Error(`${where}: Ad Slot "${slot}" tidak ada di adSlots.json`);
  if (def.aspect !== aspect) throw new Error(`${where}: Ad Slot "${slot}" berasio ${def.aspect}, area iklan billboard ini ${aspect}`);
  const enabled = raw.enabled === undefined ? base.enabled : raw.enabled;
  if (typeof enabled !== 'boolean') throw new Error(`${where}: ad.enabled harus true/false`);
  const quality = raw.quality === undefined ? base.quality : raw.quality;
  if (typeof quality !== 'string' || !QUALITIES.includes(quality as BillboardQuality)) throw new Error(`${where}: ad.quality harus auto, full, atau low`);
  let minRatio = base.visibility.minRatio;
  if (raw.visibility !== undefined) {
    if (!isRecord(raw.visibility)) throw new Error(`${where}: ad.visibility harus berupa objek`);
    const r = raw.visibility.minRatio;
    if (r !== undefined) {
      if (typeof r !== 'number' || !Number.isFinite(r) || r < 0.1 || r > 1) throw new Error(`${where}: ad.visibility.minRatio harus 0,1–1`);
      minRatio = r;
    }
  }
  for (const key of Object.keys(raw)) {
    if (!['slot', 'enabled', 'quality', 'visibility'].includes(key)) throw new Error(`${where}: kunci ad.${key} tidak dikenal`);
  }
  return { slot, enabled, quality: quality as BillboardQuality, visibility: { minRatio } };
}

/** Bentuk JSON lengkap (urutan kunci tetap) untuk disimpan editor. */
export function serializeAd(c: BillboardAdConfig): Record<string, unknown> {
  return { slot: c.slot, enabled: c.enabled, quality: c.quality, visibility: { minRatio: c.visibility.minRatio } };
}
