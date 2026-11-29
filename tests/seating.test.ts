import { describe, expect, it } from 'vitest';
import upgrades from '../src/data/upgrades.json';
import { activeObjects } from '../src/world/MapData';
import { getMap, listMapIds } from '../src/world/maps';
import { objectType } from '../src/world/objectTypes';
import { benchBackSide, cartCenter, seatFacing, seatingKeys } from '../src/world/seating';
import type { Facing } from '../src/world/facing';

const ALL = (upgrades as { upgrades: { id: string }[] }).upgrades.map((u) => u.id);
/** Arah hadap → vektor ubin (x, y). se = +x, sw = +y, ne = -y, nw = -x. */
const VEC: Record<Facing, [number, number]> = { se: [1, 0], sw: [0, 1], ne: [0, -1], nw: [-1, 0] };
const dot = (f: Facing, dx: number, dy: number): number => VEC[f][0] * dx + VEC[f][1] * dy;

describe('arah tempat duduk (menghadap angkringan)', () => {
  it.each(listMapIds().filter((id) => getMap(id).customers))('%s: pelanggan di bangku menghadap gerobak, di meja menghadap meja', (id) => {
    const map = getMap(id);
    const objects = activeObjects(map.objects, ALL);
    const cart = cartCenter(objects)!;
    for (const seat of map.customers!.seats) {
      const f = seatFacing(seat, objects, cart);
      const bench = objects.find((o) => (o.type === 'bench_x' || o.type === 'bench_y') && seat.x >= o.x - 0.2 && seat.x <= o.x + objectType(o.type).footprint.w / 16 + 0.2 && seat.y >= o.y - 0.2 && seat.y <= o.y + objectType(o.type).footprint.d / 16 + 0.2);
      if (bench) {
        expect(dot(f, cart.x - seat.x, cart.y - seat.y), `${seat.id} ${f}`).toBeGreaterThan(0);
      } else {
        // Tikar, meja payung, kursi plastik: menghadap meja terdekat (atau gerobak).
        const tables = objects.filter((o) => ['low_table', 'umbrella_table', 'plastic_chairs'].includes(o.type));
        const near = tables
          .map((o) => ({ x: o.x + objectType(o.type).footprint.w / 32, y: o.y + objectType(o.type).footprint.d / 32 }))
          .sort((a, b) => Math.hypot(a.x - seat.x, a.y - seat.y) - Math.hypot(b.x - seat.x, b.y - seat.y))[0];
        const target = near && Math.hypot(near.x - seat.x, near.y - seat.y) < 1.5 ? near : cart;
        expect(dot(f, target.x - seat.x, target.y - seat.y), `${seat.id} ${f}`).toBeGreaterThan(0);
      }
    }
  });

  it('sandaran bangku premium selalu di belakang punggung (sisi menjauhi gerobak)', () => {
    for (const id of listMapIds()) {
      const objects = activeObjects(getMap(id).objects, ALL, { bench_x: 'premium', bench_y: 'premium' });
      const cart = cartCenter(objects);
      if (!cart) continue;
      for (const o of objects.filter((x) => x.type === 'bench_x' || x.type === 'bench_y')) {
        const side = benchBackSide(o, cart);
        const c = { x: o.x + objectType(o.type).footprint.w / 32, y: o.y + objectType(o.type).footprint.d / 32 };
        // 'near' = selatan (bangku x) / timur (bangku y); gerobak harus di sisi sebaliknya.
        if (o.type === 'bench_x') expect(side === 'near' ? cart.y < c.y : cart.y >= c.y, `${id} ${o.id}`).toBe(true);
        else expect(side === 'near' ? cart.x < c.x : cart.x >= c.x, `${id} ${o.id}`).toBe(true);
        const keys = seatingKeys(o, cart);
        expect(keys.front !== null).toBe(side === 'near');
      }
    }
  });

  it('bangku kayu tanpa sandaran memakai satu gambar; kursi plastik punya sandaran depan', () => {
    const cart = { x: 9, y: 10.4 };
    expect(seatingKeys({ id: 'a', type: 'bench_x', x: 8, y: 11.3, variant: 'wood' }, cart)).toEqual({ main: 'obj_bench_x_wood', front: null });
    expect(seatingKeys({ id: 'b', type: 'bench_x', x: 8, y: 11.3, variant: 'premium' }, cart)).toEqual({ main: 'obj_bench_x_premium_s', front: 'obj_bench_x_premium_s_front' });
    expect(seatingKeys({ id: 'c', type: 'bench_y', x: 7, y: 9.6, variant: 'premium' }, cart)).toEqual({ main: 'obj_bench_y_premium', front: null });
    expect(seatingKeys({ id: 'd', type: 'plastic_chairs', x: 8, y: 14.5, variant: 'red' }, cart).front).toBe('obj_plastic_chairs_red_front');
  });
});
