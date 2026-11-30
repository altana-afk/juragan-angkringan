/**
 * Jenis billboard iklan. Murni (tanpa Phaser) supaya bisa dipakai game, editor peta, dan test.
 *
 * Setiap billboard adalah objek peta biasa (src/world/objectTypes.ts) dengan blok `ad` tambahan, jadi
 * depth sorting, alas, editor (pilih/seret/hapus) dan navigasi penjual memakai sistem yang sudah ada.
 * Arah & ukuran mengubah alas objek, sehingga masing-masing punya id jenis sendiri (seperti bench_x / bench_y).
 */
import type { ObjectTypeId } from '../../world/objectTypes';

export type BillboardKind = 'small' | 'large' | 'digital' | 'wall';
export type BillboardSize = 'standar' | 'lebar' | 'panjang';
/** x = papan di sumbu x (muka menghadap kiri-bawah layar), y = papan di sumbu y (muka menghadap kanan-bawah). */
export type BillboardAxis = 'x' | 'y';
export type BillboardFacing = 'sw' | 'se';
/** Rasio materi iklan yang cocok untuk area iklan. */
export type AdAspect = '2:1' | '3:1' | '16:9';

export interface BillboardTypeInfo {
  readonly type: ObjectTypeId;
  readonly kind: BillboardKind;
  readonly size: BillboardSize;
  readonly axis: BillboardAxis;
  readonly facing: BillboardFacing;
  /** Ukuran area iklan dalam piksel seni (density 2), sebelum digeser isometrik. */
  readonly surface: { readonly w: number; readonly h: number };
  readonly aspect: AdAspect;
  /** Tinggi sprite di atas tanah (piksel dunia), untuk pemeriksaan tumpang-tindih di layar. */
  readonly height: number;
}

interface Family {
  readonly base: string;
  readonly kind: BillboardKind;
  readonly size: BillboardSize;
  readonly surface: { readonly w: number; readonly h: number };
  readonly aspect: AdAspect;
  readonly height: number;
}

/** Harus sama dengan tools/pixel-art/billboards.py (SURFACE_SIZES & ukuran tiap jenis). */
const FAMILIES: readonly Family[] = [
  { base: 'billboard_small', height: 30, kind: 'small', size: 'standar', surface: { w: 48, h: 24 }, aspect: '2:1' },
  { base: 'billboard_large', height: 68, kind: 'large', size: 'standar', surface: { w: 96, h: 48 }, aspect: '2:1' },
  { base: 'billboard_wide', height: 68, kind: 'large', size: 'lebar', surface: { w: 144, h: 48 }, aspect: '3:1' },
  { base: 'billboard_digital', height: 54, kind: 'digital', size: 'standar', surface: { w: 64, h: 36 }, aspect: '16:9' },
  { base: 'wall_ad', height: 30, kind: 'wall', size: 'standar', surface: { w: 56, h: 28 }, aspect: '2:1' },
  { base: 'wall_ad_long', height: 31, kind: 'wall', size: 'panjang', surface: { w: 96, h: 32 }, aspect: '3:1' },
];

export const BILLBOARD_KINDS: readonly BillboardKind[] = ['small', 'large', 'digital', 'wall'];

const INFOS = new Map<string, BillboardTypeInfo>();
for (const f of FAMILIES) {
  for (const axis of ['x', 'y'] as const) {
    const type = `${f.base}_${axis}` as ObjectTypeId;
    INFOS.set(type, { type, kind: f.kind, size: f.size, axis, facing: axis === 'x' ? 'sw' : 'se', surface: f.surface, aspect: f.aspect, height: f.height });
  }
}

export const BILLBOARD_TYPE_IDS: readonly ObjectTypeId[] = [...INFOS.keys()] as ObjectTypeId[];

export function isBillboardType(type: string): boolean {
  return INFOS.has(type);
}

export function billboardInfo(type: string): BillboardTypeInfo {
  const info = INFOS.get(type);
  if (!info) throw new Error(`"${type}" bukan jenis billboard`);
  return info;
}

/** Ukuran yang tersedia untuk sebuah jenis (urutan = urutan tampil di editor). */
export function sizesFor(kind: BillboardKind): BillboardSize[] {
  return FAMILIES.filter((f) => f.kind === kind).map((f) => f.size);
}

/** Id jenis objek dari kombinasi jenis + ukuran + arah, atau null jika kombinasinya tidak ada. */
export function billboardTypeId(kind: BillboardKind, size: BillboardSize, axis: BillboardAxis): ObjectTypeId | null {
  const f = FAMILIES.find((x) => x.kind === kind && x.size === size);
  return f ? (`${f.base}_${axis}` as ObjectTypeId) : null;
}

export function axisForFacing(facing: BillboardFacing): BillboardAxis {
  return facing === 'sw' ? 'x' : 'y';
}

/** Semua ukuran area iklan yang dipakai (untuk placeholder & test). */
export function surfaceSizes(): { w: number; h: number }[] {
  const seen = new Map<string, { w: number; h: number }>();
  for (const f of FAMILIES) seen.set(`${f.surface.w}x${f.surface.h}`, f.surface);
  return [...seen.values()];
}
