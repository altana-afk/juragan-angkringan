import type { Point } from '../../iso/IsoMath';
import type { MapObjectData } from '../../world/MapData';
import { objectType } from '../../world/objectTypes';
import type { NavGrid } from './NavGrid';
import type { Station, VendorStations } from './VendorBrain';

function centerOf(o: MapObjectData): Point {
  const def = objectType(o.type);
  return { x: o.x + def.footprint.w / 32, y: o.y + def.footprint.d / 32 };
}

function stationAt(nav: NavGrid, target: Point, fallback: Station): Station {
  const stand = nav.nearest(target, 'staff');
  return stand ? { stand, face: target } : fallback;
}

/**
 * Titik kerja penjual dari objek aktif (setelah upgrade): gerobak (melayani), anglo (bakar),
 * wajan/kompor gas (goreng, cadangan anglo), meja minuman (tuang, cadangan gerobak).
 */
export function vendorStations(nav: NavGrid, objects: readonly MapObjectData[]): VendorStations {
  const cartFace = { x: nav.cart.x, y: nav.cart.y + 2 };
  const counterStand = nav.nearest({ x: nav.cart.x + 0.3, y: nav.cart.y - 0.75 }, 'staff') ?? nav.home;
  const counter: Station = { stand: counterStand, face: cartFace };
  const find = (...types: string[]): MapObjectData | undefined => types.map((t) => objects.find((o) => o.type === t)).find(Boolean);
  const stove = find('stove');
  const grill = stove ? stationAt(nav, centerOf(stove), counter) : counter;
  const fryObj = find('wok_stand', 'gas_stove');
  const fry = fryObj ? stationAt(nav, centerOf(fryObj), grill) : grill;
  const drink = find('drink_station');
  const pour = drink ? stationAt(nav, centerOf(drink), counter) : counter;
  return { counter, grill, fry, pour };
}
