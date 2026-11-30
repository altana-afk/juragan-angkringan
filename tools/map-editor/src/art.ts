/**
 * Aset visual editor: memakai generator pixel art yang sama dengan game
 * (src/graphics/art), lalu disalin ke <canvas> biasa. Tampilan editor = tampilan game.
 */
import { ART_JOBS } from '../../../src/graphics/art/catalog';
import { bakeGround } from '../../../src/graphics/art/ground';
import type { ArtMeta } from '../../../src/graphics/art/types';
import { PixelCanvas, PixelCanvas as PixelCanvasCtor } from '../../../src/graphics/PixelCanvas';
import type { MapData, MapObjectData } from '../../../src/world/MapData';
import { objectType, objectTextureKey, type ObjectTypeId } from '../../../src/world/objectTypes';
import type { TerrainId } from '../../../src/world/terrain';
import type { EditorMap, EObject } from './model';
import { cartCenter, seatingKeys } from '../../../src/world/seating';
import { validateAtlas, type AtlasDoc } from '../../../src/graphics/assets/atlas';
import { placeholderFor } from '../../../src/ads/AdFallback';
import { isBillboardType, billboardInfo } from '../../../src/ads/billboard/billboardTypes';
import { shearRgba } from '../../../src/ads/billboard/shear';

const ATLAS_DOCS = import.meta.glob<unknown>('../../../src/assets/atlas/*.json', { eager: true, import: 'default' });
const ATLAS_URLS = import.meta.glob<string>('../../../src/assets/atlas/*.png', { eager: true, query: '?url', import: 'default' });

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Gagal memuat ${url}`));
    img.src = url;
  });
}

/**
 * Sprite pixel art baru (atlas density 2) diperkecil ½ ke skala editor (1 ubin = 32x16),
 * menggantikan gambar prosedural lama dengan kunci yang sama — sama seperti di game.
 */
async function loadAtlasSprites(onProgress: (label: string) => void): Promise<void> {
  for (const raw of Object.values(ATLAS_DOCS)) {
    let doc: AtlasDoc;
    try {
      doc = validateAtlas(raw);
    } catch {
      continue;
    }
    const url = Object.entries(ATLAS_URLS).find(([path]) => path.endsWith(`/${doc.image}`))?.[1];
    if (!url) continue;
    onProgress(`atlas ${doc.group}`);
    const img = await loadImage(url);
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d');
    if (!ctx) continue;
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, img.width, img.height).data;
    for (const [key, s] of Object.entries(doc.sprites)) {
      if (key.startsWith('adph_')) {
        // Placeholder area iklan: simpan resolusi penuh (digeser & diperkecil saat digambar, sama seperti game).
        const [fx, fy, fw, fh] = doc.frames[s.frame] as readonly [number, number, number, number];
        adSources.set(key, { width: fw, height: fh, data: copyRect(data, img.width, fx, fy, fw, fh) });
        continue;
      }
      if (!key.startsWith('obj_')) continue;
      const [fx, fy, fw, fh] = doc.frames[s.frame] as readonly [number, number, number, number];
      const ox = ((s.anchor[0] % 2) + 2) % 2;
      const oy = ((s.anchor[1] % 2) + 2) % 2;
      const w = Math.ceil((fw + ox) / 2);
      const h = Math.ceil((fh + oy) / 2);
      const pc = new PixelCanvasCtor(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          // Ambil piksel pertama yang tidak transparan di blok 2x2 (sejajar dengan jangkar).
          for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
            const sx = x * 2 + dx - ox;
            const sy = y * 2 + dy - oy;
            if (sx < 0 || sy < 0 || sx >= fw || sy >= fh) continue;
            const i = ((fy + sy) * img.width + fx + sx) * 4;
            if ((data[i + 3] ?? 0) === 0) continue;
            pc.data.set([data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0, data[i + 3] ?? 0], (y * w + x) * 4);
            break;
          }
        }
      }
      const meta: ArtMeta = s.meta?.lights ? { lights: s.meta.lights.map((l) => ({ ...l, color: parseInt(l.color.replace('#', ''), 16) })) } : {};
      sprites.set(key, { canvas: toCanvas(pc), pixels: pc, anchorX: (s.anchor[0] + ox) / 2, anchorY: (s.anchor[1] + oy) / 2, meta: { ...(s.meta ?? {}), ...meta } as ArtMeta });
    }
  }
}

export interface Sprite {
  canvas: HTMLCanvasElement;
  /** Data piksel asli untuk uji klik (alpha). */
  pixels: PixelCanvas;
  anchorX: number;
  anchorY: number;
  meta: ArtMeta;
}

const sprites = new Map<string, Sprite>();
/** Gambar datar placeholder iklan (resolusi penuh atlas). */
const adSources = new Map<string, { width: number; height: number; data: Uint8ClampedArray }>();
const adSheared = new Map<string, HTMLCanvasElement>();

function copyRect(data: Uint8ClampedArray, stride: number, x: number, y: number, w: number, h: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let j = 0; j < h; j++) out.set(data.subarray(((y + j) * stride + x) * 4, ((y + j) * stride + x + w) * 4), j * w * 4);
  return out;
}

/**
 * Isi area iklan billboard untuk pratinjau editor (placeholder yang sama dengan game, digeser sama persis).
 * Koordinat di skala editor (1 ubin = 32×16), relatif posisi alas objek. null jika bukan billboard / atlas belum ada.
 */
export function billboardSurface(o: EObject): { canvas: HTMLCanvasElement; dx: number; dy: number; w: number; h: number } | null {
  if (!isBillboardType(o.type) || !o.id) return null;
  const surface = sprites.get(objectTextureKey(o.type, o.variant))?.meta.adSurface;
  if (!surface) return null;
  const key = placeholderFor(o.id, billboardInfo(o.type).surface, o.ad?.enabled ?? true);
  const cacheKey = `${key}:${surface.skew}`;
  let canvas = adSheared.get(cacheKey);
  if (!canvas) {
    const src = adSources.get(key);
    if (!src || src.width !== surface.w || src.height !== surface.h) return null;
    const out = shearRgba(src, surface.skew);
    canvas = document.createElement('canvas');
    canvas.width = out.width;
    canvas.height = out.height;
    canvas.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(out.data), out.width, out.height), 0, 0);
    adSheared.set(cacheKey, canvas);
  }
  return { canvas, dx: surface.x / 2, dy: surface.y / 2, w: canvas.width / 2, h: canvas.height / 2 };
}

export function toCanvas(pc: PixelCanvas): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = pc.width;
  canvas.height = pc.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia');
  ctx.putImageData(new ImageData(new Uint8ClampedArray(pc.data), pc.width, pc.height), 0, 0);
  return canvas;
}

/** Bangun semua sprite objek. Dipanggil sekali saat editor dibuka (±0,2 detik). */
export async function loadSprites(onProgress: (label: string) => void): Promise<void> {
  for (const job of ART_JOBS) {
    onProgress(job.label);
    await new Promise((r) => setTimeout(r, 0));
    for (const entry of job.build()) {
      if (!entry.key.startsWith('obj_')) continue;
      sprites.set(entry.key, {
        canvas: toCanvas(entry.art.canvas),
        pixels: entry.art.canvas,
        anchorX: entry.art.anchorX,
        anchorY: entry.art.anchorY,
        meta: entry.meta ?? {},
      });
    }
  }
  try {
    await loadAtlasSprites(onProgress);
  } catch (err) {
    console.warn('[editor] atlas pixel art tidak dimuat; memakai gambar lama', err);
  }
}

/** Sprite yang dipakai game untuk objek ini (penjual memakai frame 0). */
export function spriteFor(type: ObjectTypeId, variant: string): Sprite | null {
  const key = type === 'seller' ? objectTextureKey(type, variant, 0) : objectTextureKey(type, variant);
  return sprites.get(key) ?? null;
}

/**
 * Sprite objek di peta, termasuk arah otomatis bangku premium (sandaran di belakang pelanggan yang
 * menghadap gerobak) dan bagian depan kursi — sama persis dengan WorldBuilder di game.
 */
export function spritesForObject(o: EObject, objects: readonly EObject[]): { main: Sprite | null; front: Sprite | null } {
  const keys = seatingKeys(o as unknown as MapObjectData, cartCenter(objects as unknown as MapObjectData[]));
  const main = sprites.get(keys.main) ?? spriteFor(o.type, o.variant);
  return { main, front: keys.front ? sprites.get(keys.front) ?? null : null };
}

/** Api anglo (frame 0) digambar di atas anglo, sama seperti di game. */
export function fireSprite(): Sprite | null {
  return sprites.get(objectTextureKey('stove', 'anglo', 0)) ?? null;
}

export interface GroundImage {
  canvas: HTMLCanvasElement;
  originX: number;
  originY: number;
}

/** MapData minimal untuk generator lantai (objek tidak dipakai). */
export function asMapData(map: EditorMap): MapData {
  return {
    id: map.id,
    name: map.name,
    width: map.width,
    height: map.height,
    terrain: map.terrain,
    objects: [],
    anchors: { cameraHome: map.cameraHome },
    customers: null,
  };
}

export function bakeGroundImage(map: EditorMap): GroundImage {
  const g = bakeGround(asMapData(map));
  return { canvas: toCanvas(g.canvas), originX: g.originX, originY: g.originY };
}

const swatches = new Map<TerrainId, HTMLCanvasElement>();

/** Contoh satu ubin terrain (untuk palet & pratinjau cepat saat mengecat). */
export function terrainSwatch(t: TerrainId): HTMLCanvasElement {
  let c = swatches.get(t);
  if (!c) {
    c = bakeGroundImage({
      id: 'swatch',
      name: '',
      width: 1,
      height: 1,
      terrain: [[t]],
      objects: [],
      cameraHome: { x: 0, y: 0 },
      customers: { lotEntry: null, spawns: [], seats: [], queue: [] },
      zones: { staff: [], pet: [] },
    }).canvas;
    swatches.set(t, c);
  }
  return c;
}

/** Gambar kecil objek untuk palet. */
export function objectThumb(type: ObjectTypeId, variant: string, size: number): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const sprite = spriteFor(type, variant) ?? spriteFor(type, objectType(type).variants[0] as string);
  const ctx = out.getContext('2d');
  if (!sprite || !ctx) return out;
  const { width: w, height: h } = sprite.canvas;
  const scale = Math.min(size / w, size / h);
  const s = scale >= 1 ? Math.floor(scale) : scale;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite.canvas, Math.round((size - w * s) / 2), Math.round((size - h * s) / 2), w * s, h * s);
  return out;
}

/** Daftarkan / ganti sprite objek kustom (frame pertama dipakai di kanvas peta). */
export function registerCustomSprite(
  def: { id: string; anchorX: number; anchorY: number; frameWidth: number; frameHeight: number },
  frame0: Uint8ClampedArray,
): void {
  const pc = new PixelCanvasCtor(def.frameWidth, def.frameHeight);
  pc.data.set(frame0);
  sprites.set(objectTextureKey(def.id as ObjectTypeId, 'default'), { canvas: toCanvas(pc), pixels: pc, anchorX: def.anchorX, anchorY: def.anchorY, meta: {} });
}

export function removeCustomSprite(id: string): void {
  sprites.delete(objectTextureKey(id as ObjectTypeId, 'default'));
}
