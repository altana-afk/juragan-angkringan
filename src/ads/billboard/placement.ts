/**
 * Pemeriksaan penempatan billboard pada peta. Murni; dipakai tab Cek editor peta dan test.
 *
 * Billboard adalah objek panjang & tinggi. Urutan gambar objek memakai titik tengah alas, jadi
 * karakter yang lewat di dekat ujung billboard bisa tergambar salah (di depan padahal di belakang).
 * Karena itu jalur pelanggan diperiksa: setiap titik yang tumpang-tindih dengan billboard di layar
 * harus punya urutan gambar yang benar. Selain itu billboard tidak boleh menutup jalur, kursi, antrean,
 * jalan (pengantar ojol), atau area kerja penjual & Si Belang di sekitar gerobak.
 */
import type { Point } from '../../iso/IsoMath';
import { cartCenter } from '../../world/seating';
import { terrainAt, type MapData, type MapObjectData } from '../../world/MapData';
import { objectType } from '../../world/objectTypes';
import { billboardInfo, isBillboardType } from './billboardTypes';

export interface PlacementIssue {
  readonly billboardId: string;
  readonly level: 'error' | 'warning';
  readonly message: string;
}

/** Jarak minimal tengah billboard dari tengah gerobak (ubin): area jalan penjual & kucing ±3,5 ubin. */
export const MIN_CART_DISTANCE = 4.5;
/** Ukuran kasar sprite karakter di layar (piksel dunia). */
const CHAR_HALF_W = 8;
const CHAR_H = 30;
const SAMPLE_STEP = 0.1;

interface Foot {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function footOf(o: MapObjectData): Foot {
  const def = objectType(o.type);
  return { x0: o.x, y0: o.y, x1: o.x + def.footprint.w / 16, y1: o.y + def.footprint.d / 16 };
}

const overlap = (a: Foot, b: Foot, pad = 0): boolean => a.x0 < b.x1 + pad && b.x0 < a.x1 + pad && a.y0 < b.y1 + pad && b.y0 < a.y1 + pad;
const inside = (f: Foot, p: Point, pad: number): boolean => p.x > f.x0 - pad && p.x < f.x1 + pad && p.y > f.y0 - pad && p.y < f.y1 + pad;

/** Titik-titik di sepanjang semua jalur pelanggan (jalur datang, jalur kursi, kursi, antrean, pintu masuk). */
export function customerSamples(map: MapData): Point[] {
  const c = map.customers;
  if (!c) return [];
  const out: Point[] = [];
  const walk = (pts: readonly Point[]): void => {
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i] as Point;
      out.push(a);
      const b = pts[i + 1];
      if (!b) continue;
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / SAMPLE_STEP);
      for (let k = 1; k < n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
    }
  };
  for (const s of c.spawns) walk(s.path);
  for (const s of c.seats) walk([c.lotEntry, ...s.approach, { x: s.x, y: s.y }]);
  walk(c.queue);
  out.push(c.lotEntry);
  return out;
}

/**
 * Urutan gambar karakter di titik p terhadap billboard benar? null = tidak tumpang-tindih di layar
 * (urutan tidak berpengaruh). Karakter memakai depth (x + y); billboard memakai titik tengah alasnya.
 */
export function depthOrderOk(o: MapObjectData, p: Point): boolean | null {
  const f = footOf(o);
  const height = billboardInfo(o.type).height;
  // Kotak layar billboard & karakter (piksel dunia, z = 0 di tanah).
  const bx0 = (f.x0 - f.y1) * 16;
  const bx1 = (f.x1 - f.y0) * 16;
  const by0 = (f.x0 + f.y0) * 8 - height;
  const by1 = (f.x1 + f.y1) * 8;
  const px = (p.x - p.y) * 16;
  const py = (p.x + p.y) * 8;
  if (px + CHAR_HALF_W <= bx0 || px - CHAR_HALF_W >= bx1 || py <= by0 || py - CHAR_H >= by1) return null;
  const front = p.x >= f.x1 || p.y >= f.y1;
  const behind = p.x <= f.x0 || p.y <= f.y0;
  if (front === behind) return front ? null : false; // di dalam alas = pasti salah; di sudut diagonal = tidak bertumpuk
  const center = (f.x0 + f.x1) / 2 + (f.y0 + f.y1) / 2;
  const charDepth = p.x + p.y;
  return front ? charDepth > center : charDepth < center;
}

export function billboardPlacementIssues(map: MapData): PlacementIssue[] {
  const issues: PlacementIssue[] = [];
  const billboards = map.objects.filter((o) => isBillboardType(o.type));
  if (!billboards.length) return issues;
  const samples = customerSamples(map);
  const cart = cartCenter(map.objects);
  for (const b of billboards) {
    const f = footOf(b);
    const add = (level: PlacementIssue['level'], message: string): void => void issues.push({ billboardId: b.id, level, message });

    const blockers = map.objects.filter((o) => o !== b && objectType(o.type).blocking && objectType(o.type).footprint.w > 0 && overlap(f, footOf(o)));
    if (blockers.length) add('warning', `menumpuk ${objectType(blockers[0]!.type).label}${blockers.length > 1 ? ` (+${blockers.length - 1})` : ''}`);

    if (samples.some((p) => inside(f, p, 0.25))) add('error', 'menghalangi jalur, kursi, atau antrean pelanggan');
    else if (samples.some((p) => depthOrderOk(b, p) === false)) add('error', 'pelanggan yang lewat akan tergambar di urutan yang salah (geser billboard menjauhi jalur)');

    let road = false;
    for (let y = Math.floor(f.y0); y < Math.ceil(f.y1) && !road; y++) {
      for (let x = Math.floor(f.x0); x < Math.ceil(f.x1); x++) if (terrainAt(map, x, y)?.road) road = true;
    }
    if (road) add('warning', 'berdiri di atas jalan (jalur ojol & kendaraan)');

    if (cart) {
      const d = Math.hypot((f.x0 + f.x1) / 2 - cart.x, (f.y0 + f.y1) / 2 - cart.y);
      if (d < MIN_CART_DISTANCE) add('warning', `terlalu dekat gerobak (${d.toFixed(1)} ubin): area jalan penjual & Si Belang`);
    }
  }
  return issues;
}
