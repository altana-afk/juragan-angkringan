/**
 * Lantai peta pixel art baru (density 2). Ubin digambar tangan di src/assets/art/terrain/tiles.png;
 * fungsi ini hanya menyusunnya sesuai data peta (pilih varian, tempel marka jalan, tutup sisi tegak).
 * Murni (tanpa Phaser) sehingga bisa diuji di Node dengan PNG yang di-decode.
 */
import paletteJson from '../../assets/palette/cozy-night.json';
import type { TerrainInfo } from '../assets/atlas';
import { maxElevation, terrainAt, type MapData } from '../../world/MapData';
import { TERRAINS } from '../../world/terrain';
import { hashNoise } from '../../utils/random';
import { PixelCanvas } from '../PixelCanvas';
import { GROUND_BASE_DEPTH, type GroundArt } from './ground';

export const GROUND_DENSITY = 2;
const HW = 16 * GROUND_DENSITY;
const HH = 8 * GROUND_DENSITY;

export interface TileSheet {
  readonly width: number;
  readonly data: ArrayLike<number>;
  readonly frames: Readonly<Record<string, readonly [number, number, number, number]>>;
  readonly terrain: TerrainInfo;
}

const RGB: Record<string, [number, number, number]> = Object.fromEntries(
  (paletteJson as { colors: { name: string; hex: string }[] }).colors.map((c) => [c.name, [1, 3, 5].map((i) => parseInt(c.hex.slice(i, i + 2), 16)) as [number, number, number]]),
);

function rgb(name: string): [number, number, number] {
  const c = RGB[name];
  if (!c) throw new Error(`Warna palet "${name}" tidak ada`);
  return c;
}

function put(out: PixelCanvas, x: number, y: number, c: readonly [number, number, number]): void {
  if (x < 0 || y < 0 || x >= out.width || y >= out.height) return;
  const i = (y * out.width + x) * 4;
  out.data[i] = c[0];
  out.data[i + 1] = c[1];
  out.data[i + 2] = c[2];
  out.data[i + 3] = 255;
}

/** Tempel frame (hanya piksel tidak transparan). */
function blit(out: PixelCanvas, sheet: TileSheet, frame: string, dx: number, dy: number): void {
  const r = sheet.frames[frame];
  if (!r) throw new Error(`Frame ubin "${frame}" tidak ada`);
  const [fx, fy, fw, fh] = r;
  for (let y = 0; y < fh; y++) {
    for (let x = 0; x < fw; x++) {
      const si = ((fy + y) * sheet.width + fx + x) * 4;
      if ((sheet.data[si + 3] ?? 0) === 0) continue;
      const ox = dx + x;
      const oy = dy + y;
      if (ox < 0 || oy < 0 || ox >= out.width || oy >= out.height) continue;
      const oi = (oy * out.width + ox) * 4;
      out.data[oi] = sheet.data[si] ?? 0;
      out.data[oi + 1] = sheet.data[si + 1] ?? 0;
      out.data[oi + 2] = sheet.data[si + 2] ?? 0;
      out.data[oi + 3] = 255;
    }
  }
}

/** Baris paling bawah yang terisi untuk tiap kolom frame (untuk menyambung sisi tegak). */
function bottomEdge(sheet: TileSheet, frame: string): number[] {
  const [fx, fy, fw, fh] = sheet.frames[frame] as readonly [number, number, number, number];
  const out: number[] = [];
  for (let x = 0; x < fw; x++) {
    let b = -1;
    for (let y = 0; y < fh; y++) if ((sheet.data[((fy + y) * sheet.width + fx + x) * 4 + 3] ?? 0) > 0) b = y;
    out.push(b);
  }
  return out;
}

export function bakeGroundHd(map: MapData, sheet: TileSheet): GroundArt {
  const D = GROUND_DENSITY;
  const maxElev = maxElevation(map) * D;
  const base = GROUND_BASE_DEPTH * D;
  const width = (map.width + map.height) * HW;
  const height = (map.width + map.height) * HH + maxElev + base + 4;
  const originX = map.height * HW;
  const originY = maxElev + 2;
  const out = new PixelCanvas(width, height);
  const t = sheet.terrain;
  const edgeCache = new Map<string, number[]>();
  const edgeOf = (frame: string): number[] => edgeCache.get(frame) ?? edgeCache.set(frame, bottomEdge(sheet, frame)).get(frame) ?? [];
  const elevAt = (x: number, y: number): number | null => {
    const tr = terrainAt(map, x, y);
    return tr ? tr.elevation * D : null;
  };
  const isRoad = (x: number, y: number): boolean => {
    const tr = terrainAt(map, x, y);
    return tr === null ? true : tr.road;
  };

  for (let s = 0; s <= map.width + map.height - 2; s++) {
    for (let tx = Math.max(0, s - map.height + 1); tx <= Math.min(map.width - 1, s); tx++) {
      const ty = s - tx;
      const id = map.terrain[ty]?.[tx];
      if (!id) continue;
      const e = TERRAINS[id].elevation * D;
      const variants = t.tiles[id];
      if (!variants?.length) throw new Error(`Tidak ada ubin untuk terrain "${id}"`);
      const frame = variants[Math.floor(hashNoise(tx, ty, 101) * variants.length) % variants.length] as string;
      const left = originX + (tx - ty) * HW - HW;
      const top = originY + (tx + ty) * HH - e;

      // Sisi tegak: kiri (y+, terkena cahaya) & kanan (x+, teduh).
      const sides = t.sides[id] ?? ['stone2', 'stone1'];
      const edge = edgeOf(frame);
      const faces = [
        { from: 0, to: HW, neighbor: elevAt(tx, ty + 1), lit: true },
        { from: HW, to: HW * 2, neighbor: elevAt(tx + 1, ty), lit: false },
      ];
      for (const f of faces) {
        const mapEdge = f.neighbor === null;
        const drop = mapEdge ? e + base : e - (f.neighbor ?? 0);
        if (drop <= 0) continue;
        const band = mapEdge ? e + 2 * D : drop;
        for (let c = f.from; c < f.to; c++) {
          const y0 = top + (edge[c] ?? 0) + 1;
          for (let k = 0; k < drop; k++) {
            let col: string;
            if (k < band) col = k === 0 && f.lit ? sides[0] : sides[1];
            else {
              const layer = Math.min(t.soil.length - 1, Math.floor((k - band) / (3 * D)) + (f.lit ? 0 : 1));
              col = t.soil[layer] ?? 'dirt0';
            }
            put(out, left + c, y0 + k, rgb(col));
          }
        }
      }

      blit(out, sheet, frame, left, top);
      if (id === 'asphalt' || id === 'asphaltCenter') {
        if (!isRoad(tx - 1, ty)) blit(out, sheet, t.overlays.edgeU0, left, top);
        if (!isRoad(tx + 1, ty)) blit(out, sheet, t.overlays.edgeU1, left, top);
        if (!isRoad(tx, ty - 1)) blit(out, sheet, t.overlays.edgeV0, left, top);
        if (!isRoad(tx, ty + 1)) blit(out, sheet, t.overlays.edgeV1, left, top);
        if (id === 'asphaltCenter') blit(out, sheet, t.overlays.center, left, top);
      }
    }
  }
  return { canvas: out, originX, originY };
}
