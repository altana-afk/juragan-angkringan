import type { Point } from '../iso/IsoMath';
import { facingFromDelta, type Facing } from './facing';
import type { MapObjectData } from './MapData';
import { objectTextureKey, objectType } from './objectTypes';

/**
 * Arah tempat duduk (0.23.0). Pelanggan yang duduk selalu menghadap angkringan (atau meja di depannya),
 * dan sandaran bangku premium selalu berada di belakang punggungnya.
 *
 * Kamera melihat dari sisi x+ / y+ (selatan-timur). Sandaran di sisi dekat kamera digambar sebagai sprite
 * terpisah (`…_front`) di atas pelanggan, supaya punggung pelanggan tertutup sandaran dengan benar.
 */

/** Objek tempat makan yang dihadapi pelanggan di dekatnya. */
const TABLE_TYPES = new Set(['low_table', 'umbrella_table', 'plastic_chairs']);
const TABLE_RANGE = 1.5;

function center(o: MapObjectData): Point {
  const def = objectType(o.type);
  return { x: o.x + def.footprint.w / 32, y: o.y + def.footprint.d / 32 };
}

export function cartCenter(objects: readonly MapObjectData[]): Point | null {
  const cart = objects.find((o) => o.type === 'cart');
  return cart ? center(cart) : null;
}

/** Sandaran bangku premium: 'near' = sisi dekat kamera (selatan untuk bangku x, timur untuk bangku y). */
export function benchBackSide(obj: MapObjectData, cart: Point): 'far' | 'near' {
  const c = center(obj);
  // Pelanggan menghadap gerobak; sandaran di sisi sebaliknya.
  if (obj.type === 'bench_x') return cart.y < c.y ? 'near' : 'far';
  return cart.x < c.x ? 'near' : 'far';
}

/** Suffix tekstur dudukan bangku premium yang sandarannya di sisi dekat kamera. */
const NEAR_SUFFIX: Readonly<Record<string, string>> = { bench_x: '_s', bench_y: '_e' };

/** Kunci tekstur dudukan & (opsional) bagian depan yang digambar di atas pelanggan. */
export function seatingKeys(obj: MapObjectData, cart: Point | null): { main: string; front: string | null } {
  const base = objectTextureKey(obj.type, obj.variant);
  if ((obj.type === 'bench_x' || obj.type === 'bench_y') && obj.variant === 'premium' && cart && benchBackSide(obj, cart) === 'near') {
    const main = `${base}${NEAR_SUFFIX[obj.type]}`;
    return { main, front: `${main}_front` };
  }
  if (obj.type === 'plastic_chairs') return { main: base, front: `${base}_front` };
  return { main: base, front: null };
}

/** Semua kunci tambahan (untuk test aset). */
export const SEATING_EXTRA_KEYS: readonly string[] = [
  'obj_bench_x_premium_s',
  'obj_bench_x_premium_s_front',
  'obj_bench_y_premium_e',
  'obj_bench_y_premium_e_front',
  'obj_plastic_chairs_red_front',
];

function inside(p: Point, o: MapObjectData, pad: number): boolean {
  const def = objectType(o.type);
  return p.x >= o.x - pad && p.x <= o.x + def.footprint.w / 16 + pad && p.y >= o.y - pad && p.y <= o.y + def.footprint.d / 16 + pad;
}

/**
 * Arah hadap pelanggan yang duduk di `seat`.
 * - Bangku panjang: tegak lurus bangku, ke sisi gerobak.
 * - Kursi plastik: ke meja di tengahnya.
 * - Tempat lain (tikar, sekitar meja payung): ke meja terdekat, kalau tidak ada ke gerobak.
 */
export function seatFacing(seat: Point, objects: readonly MapObjectData[], cart: Point | null): Facing {
  const fallback: Facing = 'se';
  for (const o of objects) {
    if (!objectType(o.type).seat || !inside(seat, o, 0.2)) continue;
    const c = center(o);
    if (o.type === 'bench_x' && cart) return facingFromDelta(0, cart.y < c.y ? -1 : 1, fallback);
    if (o.type === 'bench_y' && cart) return facingFromDelta(cart.x < c.x ? -1 : 1, 0, fallback);
    if (o.type === 'plastic_chairs') return facingFromDelta(c.x - seat.x, c.y - seat.y, fallback);
  }
  let best: Point | null = null;
  let bestD = TABLE_RANGE;
  for (const o of objects) {
    if (!TABLE_TYPES.has(o.type)) continue;
    const c = center(o);
    const d = Math.hypot(c.x - seat.x, c.y - seat.y);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  const target = best ?? cart;
  return target ? facingFromDelta(target.x - seat.x, target.y - seat.y, fallback) : fallback;
}
