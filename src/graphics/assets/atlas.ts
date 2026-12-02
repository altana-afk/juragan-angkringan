/**
 * Format atlas sprite pixel art (hasil `npm run assets:pack`). Murni data, tanpa Phaser,
 * supaya bisa divalidasi di test Node.
 *
 * Satu atlas = satu PNG + satu JSON per grup (characters, props, terrain).
 * - frames:     nama frame → [x, y, w, h] di PNG atlas.
 * - sprites:    kunci tekstur game (mis. "obj_cart_basic", "cust_ojol_0_1") → frame + titik jangkar.
 *               Kunci yang sama dengan aset lama menggantikan aset lama itu tanpa mengubah gameplay.
 * - animations: nama animasi (mis. "customers/ojol_0/walk_se") → urutan frame & durasi.
 *
 * Semua aset atlas digambar dengan density 2 (1 ubin = 64x32 piksel seni) dan ditampilkan
 * pada skala 1/2 di dunia game (1 ubin = 32x16 unit dunia).
 */

import { isAdSurface, type AdSurface } from '../../world/billboard/shear';

export const ATLAS_VERSION = 1;

export interface AtlasLight {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
  /** Warna lampu "#rrggbb". */
  readonly color: string;
  readonly intensity: number;
  readonly flicker?: number;
  readonly glow?: boolean;
  readonly glowScale?: number;
}

export interface AtlasSpriteMeta {
  readonly lights?: readonly AtlasLight[];
  /** Titik asap (unit dunia relatif alas objek). */
  readonly smoke?: { readonly x: number; readonly y: number; readonly z: number };
  readonly cableAnchors?: readonly { readonly x: number; readonly y: number; readonly z: number }[];
  /** Area iklan billboard (piksel seni relatif jangkar), lihat src/world/billboard/shear.ts. */
  readonly adSurface?: AdSurface;
}

export interface AtlasSprite {
  readonly frame: string;
  /** Titik jangkar dalam piksel seni, relatif kiri-atas frame (boleh di luar frame yang sudah dipotong). */
  readonly anchor: readonly [number, number];
  readonly meta?: AtlasSpriteMeta;
}

export interface AtlasAnimation {
  readonly frames: readonly string[];
  /** Durasi per frame (ms). Jika kosong dipakai frameMs. */
  readonly durations?: readonly number[];
  readonly frameMs?: number;
  readonly loop: boolean;
}

export interface TerrainInfo {
  /** Jenis terrain → daftar frame ubin (varian dipilih per ubin). */
  readonly tiles: Readonly<Record<string, readonly string[]>>;
  /** Tempelan marka jalan. */
  readonly overlays: Readonly<Record<'edgeU0' | 'edgeU1' | 'edgeV0' | 'edgeV1' | 'center', string>>;
  /** Warna sisi tegak per terrain: [pinggir atas, isi] (nama palet). */
  readonly sides: Readonly<Record<string, readonly [string, string]>>;
  /** Lapisan tanah di bawah tepi diorama (nama palet, dari atas ke bawah). */
  readonly soil: readonly string[];
}

export interface AtlasDoc {
  readonly version: number;
  readonly group: string;
  readonly image: string;
  readonly width: number;
  readonly height: number;
  readonly density: number;
  readonly palette: string;
  readonly frames: Readonly<Record<string, readonly [number, number, number, number]>>;
  readonly sprites: Readonly<Record<string, AtlasSprite>>;
  readonly animations: Readonly<Record<string, AtlasAnimation>>;
  readonly terrain?: TerrainInfo;
  /** Sidik berkas induk (src/assets/art) saat atlas dibuat; test memeriksa atlas tidak basi. */
  readonly sourceHash: string;
}

class AtlasError extends Error {
  constructor(group: string, message: string) {
    super(`[Atlas "${group}"] ${message}`);
    this.name = 'AtlasError';
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Periksa atlas: semua frame di dalam gambar, sprite & animasi menunjuk frame yang ada. Melempar error deskriptif. */
export function validateAtlas(raw: unknown): AtlasDoc {
  if (!isRecord(raw)) throw new AtlasError('?', 'atlas harus berupa objek');
  const doc = raw as unknown as AtlasDoc;
  const g = typeof doc.group === 'string' ? doc.group : '?';
  if (doc.version !== ATLAS_VERSION) throw new AtlasError(g, `versi ${String(doc.version)} tidak dikenal`);
  if (!Number.isInteger(doc.width) || !Number.isInteger(doc.height) || doc.width <= 0 || doc.height <= 0) throw new AtlasError(g, 'ukuran gambar tidak valid');
  if (doc.density !== 2) throw new AtlasError(g, 'density harus 2');
  if (!isRecord(doc.frames) || !isRecord(doc.sprites) || !isRecord(doc.animations)) throw new AtlasError(g, 'frames/sprites/animations hilang');
  for (const [name, rect] of Object.entries(doc.frames)) {
    if (!Array.isArray(rect) || rect.length !== 4 || !rect.every((n) => Number.isInteger(n))) throw new AtlasError(g, `frame "${name}" tidak valid`);
    const [x, y, w, h] = rect;
    if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > doc.width || y + h > doc.height) throw new AtlasError(g, `frame "${name}" keluar dari gambar`);
  }
  for (const [key, s] of Object.entries(doc.sprites)) {
    const rect = doc.frames[s.frame];
    if (!rect) throw new AtlasError(g, `sprite "${key}" menunjuk frame "${s.frame}" yang tidak ada`);
    // Jangkar boleh di luar frame: frame diam dipotong ke area bergambar, sedangkan jangkar tetap di alas objek.
    const [ax, ay] = s.anchor;
    if (!Number.isFinite(ax) || !Number.isFinite(ay)) throw new AtlasError(g, `jangkar sprite "${key}" tidak valid`);
    if (s.meta?.adSurface !== undefined && !isAdSurface(s.meta.adSurface)) throw new AtlasError(g, `adSurface sprite "${key}" tidak valid`);
  }
  for (const [name, a] of Object.entries(doc.animations)) {
    if (!a.frames.length) throw new AtlasError(g, `animasi "${name}" tanpa frame`);
    for (const f of a.frames) if (!doc.frames[f]) throw new AtlasError(g, `animasi "${name}" memakai frame "${f}" yang tidak ada`);
    if (a.durations && a.durations.length !== a.frames.length) throw new AtlasError(g, `animasi "${name}": jumlah durasi ≠ jumlah frame`);
    if (!a.durations && !(typeof a.frameMs === 'number' && a.frameMs > 0)) throw new AtlasError(g, `animasi "${name}" tanpa frameMs`);
  }
  if (doc.terrain) {
    for (const [t, list] of Object.entries(doc.terrain.tiles)) for (const f of list) if (!doc.frames[f]) throw new AtlasError(g, `ubin ${t}: frame "${f}" tidak ada`);
    for (const f of Object.values(doc.terrain.overlays)) if (!doc.frames[f]) throw new AtlasError(g, `tempelan "${f}" tidak ada`);
  }
  return doc;
}

/** Durasi tiap frame animasi (ms). */
export function frameDurations(a: AtlasAnimation): number[] {
  return a.frames.map((_, i) => a.durations?.[i] ?? a.frameMs ?? 100);
}
