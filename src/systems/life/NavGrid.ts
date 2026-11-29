import { tileToWorld, type Point } from '../../iso/IsoMath';
import { activeObjects, type MapData, type ZoneRect } from '../../world/MapData';
import { objectType } from '../../world/objectTypes';
import { TERRAINS } from '../../world/terrain';
import type { SeededRandom } from '../../utils/random';

/**
 * Navigasi ringan untuk penjual & kucing (Milestone 4). Murni (tanpa Phaser) supaya bisa diuji di Node.
 *
 * - Grid 0,25 ubin. Sel terhalang = alas objek `blocking` (+ sedikit jarak) atau di luar peta.
 * - Dua zona: `staff` (area kerja penjual di belakang gerobak) dan `pet` (area main kucing di sekitar lapak).
 *   Zona diambil dari `zones` di JSON peta jika ada, kalau tidak diturunkan otomatis dari posisi gerobak & penjual.
 * - Zona staf tidak menyentuh kursi, antrean, dan jalur pelanggan; tidak ada yang berjalan di aspal.
 */
export const NAV_CELL = 0.25;
export type ZoneId = 'staff' | 'pet';

const OBJECT_MARGIN = 0.08;
const STAFF_RADIUS = 2.1;
const PET_RADIUS = 3.6;
const CUSTOMER_CLEARANCE = 0.32;
const MAX_NODES = 6000;

const DIRS: readonly (readonly [number, number, number])[] = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
];

export class NavGrid {
  readonly cols: number;
  readonly rows: number;
  readonly blocked: Uint8Array;
  private readonly zones: Record<ZoneId, Uint8Array>;
  private readonly zoneLists: Record<ZoneId, number[]>;

  constructor(
    readonly width: number,
    readonly height: number,
    blocked: Uint8Array,
    zones: Record<ZoneId, Uint8Array>,
    /** Titik awal penjual (ubin). */
    readonly home: Point,
    /** Titik tengah gerobak (ubin). */
    readonly cart: Point,
  ) {
    this.cols = Math.round(width / NAV_CELL);
    this.rows = Math.round(height / NAV_CELL);
    this.blocked = blocked;
    this.zones = zones;
    this.zoneLists = { staff: listOf(zones.staff), pet: listOf(zones.pet) };
  }

  cellAt(p: Point): number {
    const cx = Math.floor(p.x / NAV_CELL);
    const cy = Math.floor(p.y / NAV_CELL);
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return -1;
    return cy * this.cols + cx;
  }

  center(cell: number): Point {
    return { x: ((cell % this.cols) + 0.5) * NAV_CELL, y: (Math.floor(cell / this.cols) + 0.5) * NAV_CELL };
  }

  inZone(cell: number, zone: ZoneId): boolean {
    return cell >= 0 && this.zones[zone][cell] === 1 && this.blocked[cell] === 0;
  }

  /** Jumlah sel di zona (0 = zona tidak tersedia di peta ini). */
  zoneSize(zone: ZoneId): number {
    return this.zoneLists[zone].length;
  }

  zoneCells(zone: ZoneId): readonly number[] {
    return this.zoneLists[zone];
  }

  /** Titik zona terdekat dari `p` (dibulatkan ke tengah sel), atau null jika zona kosong. */
  nearest(p: Point, zone: ZoneId): Point | null {
    let best = -1;
    let bestD = Infinity;
    for (const c of this.zoneLists[zone]) {
      const q = this.center(c);
      const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best < 0 ? null : this.center(best);
  }

  /** Titik acak di zona, opsional dalam radius dari `near`. */
  randomPoint(zone: ZoneId, rng: SeededRandom, near?: Point, radius = Infinity): Point | null {
    const list = near
      ? this.zoneLists[zone].filter((c) => {
          const q = this.center(c);
          return Math.hypot(q.x - near.x, q.y - near.y) <= radius;
        })
      : this.zoneLists[zone];
    if (list.length === 0) return null;
    return this.center(rng.pick(list));
  }

  /**
   * Jalur A* 8 arah di dalam zona (tanpa memotong sudut terhalang), lalu dirapikan dengan garis pandang.
   * Mengembalikan titik-titik setelah `from` sampai `to` (berakhir tepat di tengah sel tujuan), atau null.
   */
  findPath(from: Point, to: Point, zone: ZoneId): Point[] | null {
    let start = this.cellAt(from);
    let goal = this.cellAt(to);
    if (!this.inZone(start, zone)) {
      const s = this.nearest(from, zone);
      if (!s) return null;
      start = this.cellAt(s);
    }
    if (!this.inZone(goal, zone)) {
      const g = this.nearest(to, zone);
      if (!g) return null;
      goal = this.cellAt(g);
    }
    if (start === goal) return [this.center(goal)];
    const n = this.cols * this.rows;
    const g = new Float64Array(n).fill(Infinity);
    const came = new Int32Array(n).fill(-1);
    const closed = new Uint8Array(n);
    const gx = goal % this.cols;
    const gy = Math.floor(goal / this.cols);
    const h = (c: number): number => {
      const dx = Math.abs((c % this.cols) - gx);
      const dy = Math.abs(Math.floor(c / this.cols) - gy);
      return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
    };
    const open = new MinHeap();
    g[start] = 0;
    open.push(start, h(start));
    let expanded = 0;
    while (open.size > 0) {
      const cur = open.pop();
      if (closed[cur]) continue;
      if (cur === goal) break;
      closed[cur] = 1;
      if (++expanded > MAX_NODES) return null;
      const cx = cur % this.cols;
      const cy = Math.floor(cur / this.cols);
      for (const [dx, dy, cost] of DIRS) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows) continue;
        const nc = ny * this.cols + nx;
        if (closed[nc] || !this.inZone(nc, zone)) continue;
        if (dx !== 0 && dy !== 0 && (!this.inZone(cy * this.cols + nx, zone) || !this.inZone(ny * this.cols + cx, zone))) continue;
        const ng = (g[cur] as number) + cost;
        if (ng < (g[nc] as number)) {
          g[nc] = ng;
          came[nc] = cur;
          open.push(nc, ng + h(nc));
        }
      }
    }
    if (came[goal] === -1) return null;
    const cells: number[] = [];
    for (let c = goal; c !== start; c = came[c] as number) cells.push(c);
    cells.reverse();
    return this.smooth(start, cells, zone).map((c) => this.center(c));
  }

  /** Buang titik antara yang bisa dilewati lurus (garis pandang di dalam zona). */
  private smooth(start: number, cells: number[], zone: ZoneId): number[] {
    const out: number[] = [];
    let anchor = start;
    for (let i = 0; i < cells.length; i++) {
      const next = cells[i + 1];
      if (next !== undefined && this.clearLine(anchor, next, zone)) continue;
      out.push(cells[i] as number);
      anchor = cells[i] as number;
    }
    return out;
  }

  clearLine(a: number, b: number, zone: ZoneId): boolean {
    const p = this.center(a);
    const q = this.center(b);
    const steps = Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (NAV_CELL / 3));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (!this.inZone(this.cellAt({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }), zone)) return false;
    }
    return true;
  }
}

function listOf(mask: Uint8Array): number[] {
  const out: number[] = [];
  mask.forEach((v, i) => {
    if (v) out.push(i);
  });
  return out;
}

class MinHeap {
  private readonly items: number[] = [];
  private readonly keys: number[] = [];
  get size(): number {
    return this.items.length;
  }
  push(item: number, key: number): void {
    this.items.push(item);
    this.keys.push(key);
    let i = this.items.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if ((this.keys[p] as number) <= key) break;
      this.swap(i, p);
      i = p;
    }
  }
  pop(): number {
    const top = this.items[0] as number;
    const lastItem = this.items.pop() as number;
    const lastKey = this.keys.pop() as number;
    if (this.items.length > 0) {
      this.items[0] = lastItem;
      this.keys[0] = lastKey;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < this.items.length && (this.keys[l] as number) < (this.keys[m] as number)) m = l;
        if (r < this.items.length && (this.keys[r] as number) < (this.keys[m] as number)) m = r;
        if (m === i) break;
        this.swap(i, m);
        i = m;
      }
    }
    return top;
  }
  private swap(a: number, b: number): void {
    [this.items[a], this.items[b]] = [this.items[b] as number, this.items[a] as number];
    [this.keys[a], this.keys[b]] = [this.keys[b] as number, this.keys[a] as number];
  }
}

function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len));
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

/** Titik tengah gerobak & titik awal penjual pada peta (fallback ke fokus kamera). */
export function stallPoints(map: MapData): { cart: Point; home: Point } {
  const cart = map.objects.find((o) => o.type === 'cart');
  const seller = map.objects.find((o) => o.type === 'seller');
  const def = cart ? objectType('cart') : null;
  const cartCenter = cart && def ? { x: cart.x + def.footprint.w / 32, y: cart.y + def.footprint.d / 32 } : map.anchors.cameraHome;
  const home = seller ? { x: seller.x, y: seller.y } : { x: cartCenter.x + 1.2, y: cartCenter.y - 0.8 };
  return { cart: cartCenter, home };
}

/**
 * Gambar objek di layar (piksel dunia) + kunci kedalamannya. Dipakai agar penjual tidak bekerja di tempat
 * yang tertutup gerobak/tenda: sel staf yang badannya >45% tertutup objek di depannya dibuang.
 */
export interface Occluder {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  /** depthKey (x + y ubin) titik tengah alas objek. */
  readonly depth: number;
}

/** Ukuran badan penjual di layar (piksel dunia) relatif terhadap kaki. */
const BODY = { halfW: 6, h: 26 };
const OCCLUDED = 0.45;
const MIN_VISIBLE_STAFF = 10;

export function occludedFraction(p: Point, occluders: readonly Occluder[]): number {
  const feet = tileToWorld(p.x, p.y);
  const bx0 = feet.x - BODY.halfW;
  const bx1 = feet.x + BODY.halfW;
  const by0 = feet.y - BODY.h;
  const by1 = feet.y;
  const area = (bx1 - bx0) * (by1 - by0);
  // Gabungan kasar: ambil tutupan terbesar dari satu objek + sebagian objek lain (cukup untuk memilih sel).
  let covered = 0;
  for (const o of occluders) {
    if (o.depth <= p.x + p.y) continue;
    const w = Math.min(bx1, o.x1) - Math.max(bx0, o.x0);
    const h = Math.min(by1, o.y1) - Math.max(by0, o.y0);
    if (w > 0 && h > 0) covered = Math.max(covered, (w * h) / area);
  }
  return covered;
}

/** Bangun grid navigasi untuk peta + upgrade yang dimiliki (objek upgrade ikut menghalangi). */
export function buildNavGrid(
  map: MapData,
  owned: readonly string[] = [],
  variants: Readonly<Record<string, string>> = {},
  occluders: readonly Occluder[] = [],
): NavGrid {
  const cols = Math.round(map.width / NAV_CELL);
  const rows = Math.round(map.height / NAV_CELL);
  const n = cols * rows;
  const blocked = new Uint8Array(n);
  const road = new Uint8Array(n);
  const reserved = new Uint8Array(n);
  /** Dudukan kursi: kucing tidak menempati (pelanggan bisa datang kapan saja). */
  const seatSpot = new Uint8Array(n);
  const centerOf = (c: number): Point => ({ x: ((c % cols) + 0.5) * NAV_CELL, y: (Math.floor(c / cols) + 0.5) * NAV_CELL });

  for (let c = 0; c < n; c++) {
    const p = centerOf(c);
    const t = map.terrain[Math.floor(p.y)]?.[Math.floor(p.x)];
    const def = t ? TERRAINS[t] : null;
    if (!def || !def.walkable) blocked[c] = 1;
    else if (def.road) road[c] = 1;
  }
  for (const obj of activeObjects(map.objects, owned, variants)) {
    const def = objectType(obj.type);
    if (!def.blocking || def.footprint.w <= 0 || def.footprint.d <= 0) continue;
    const x0 = obj.x - OBJECT_MARGIN;
    const y0 = obj.y - OBJECT_MARGIN;
    const x1 = obj.x + def.footprint.w / 16 + OBJECT_MARGIN;
    const y1 = obj.y + def.footprint.d / 16 + OBJECT_MARGIN;
    for (let cy = Math.max(0, Math.floor(y0 / NAV_CELL)); cy <= Math.min(rows - 1, Math.floor(y1 / NAV_CELL)); cy++) {
      for (let cx = Math.max(0, Math.floor(x0 / NAV_CELL)); cx <= Math.min(cols - 1, Math.floor(x1 / NAV_CELL)); cx++) {
        const p = centerOf(cy * cols + cx);
        if (p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1) blocked[cy * cols + cx] = 1;
      }
    }
  }

  // Ruang pelanggan: kursi aktif, antrean, pintu masuk, semua jalur datang.
  const customers = map.customers;
  const segments: [Point, Point][] = [];
  const points: Point[] = [];
  if (customers) {
    points.push(customers.lotEntry, ...customers.queue);
    for (let i = 1; i < customers.queue.length; i++) segments.push([customers.queue[i - 1] as Point, customers.queue[i] as Point]);
    segments.push([customers.lotEntry, customers.queue[0] ?? customers.lotEntry]);
    for (const seat of customers.seats) {
      if (seat.requires && !owned.includes(seat.requires)) continue;
      points.push(seat);
      const path = [customers.lotEntry, ...seat.approach, seat];
      for (let i = 1; i < path.length; i++) segments.push([path[i - 1] as Point, path[i] as Point]);
    }
    for (const spawn of customers.spawns) {
      for (let i = 1; i < spawn.path.length; i++) segments.push([spawn.path[i - 1] as Point, spawn.path[i] as Point]);
    }
  }
  for (let c = 0; c < n; c++) {
    if (blocked[c]) continue;
    const p = centerOf(c);
    if (customers?.seats.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < CUSTOMER_CLEARANCE)) seatSpot[c] = 1;
    if (points.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < CUSTOMER_CLEARANCE) || segments.some(([a, b]) => distToSegment(p, a, b) < CUSTOMER_CLEARANCE)) {
      reserved[c] = 1;
    }
  }

  const { cart, home } = stallPoints(map);
  const rects = map.zones;
  const candidate = (zone: ZoneId, center: Point, radius: number, rejectReserved: boolean): Uint8Array => {
    const out = new Uint8Array(n);
    const custom = rects?.[zone];
    for (let c = 0; c < n; c++) {
      if (blocked[c] || road[c]) continue;
      if (rejectReserved && reserved[c]) continue;
      if (seatSpot[c]) continue;
      const p = centerOf(c);
      const inside = custom && custom.length > 0 ? custom.some((r) => inRect(p, r)) : Math.hypot(p.x - center.x, p.y - center.y) <= radius;
      if (inside) out[c] = 1;
    }
    return out;
  };

  const staffCandidates = candidate('staff', home, STAFF_RADIUS, true);
  if (occluders.length) {
    const visible = staffCandidates.map((v, c) => (v && occludedFraction(centerOf(c), occluders) < OCCLUDED ? 1 : 0));
    if (visible.reduce((a, b) => a + b, 0) >= MIN_VISIBLE_STAFF) staffCandidates.set(visible);
  }
  const staff = connected(staffCandidates, cols, rows, home, centerOf);
  // Kucing boleh melintasi jalur pelanggan, tetapi tidak menempati dudukan kursi.
  const petSeed = staff.some((v) => v === 1) ? home : cart;
  const pet = connected(candidate('pet', cart, PET_RADIUS, false), cols, rows, petSeed, centerOf);
  for (let c = 0; c < n; c++) if (staff[c]) pet[c] = 1;
  return new NavGrid(map.width, map.height, blocked, { staff, pet }, home, cart);
}

function inRect(p: Point, r: ZoneRect): boolean {
  return p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h;
}

/** Sisakan hanya sel yang tersambung (8 arah, tanpa potong sudut) dengan sel terdekat dari `seed`. */
function connected(mask: Uint8Array, cols: number, rows: number, seed: Point, centerOf: (c: number) => Point): Uint8Array {
  let start = -1;
  let best = Infinity;
  mask.forEach((v, c) => {
    if (!v) return;
    const p = centerOf(c);
    const d = (p.x - seed.x) ** 2 + (p.y - seed.y) ** 2;
    if (d < best) {
      best = d;
      start = c;
    }
  });
  const out = new Uint8Array(mask.length);
  if (start < 0) return out;
  const stack = [start];
  out[start] = 1;
  while (stack.length) {
    const cur = stack.pop() as number;
    const cx = cur % cols;
    const cy = Math.floor(cur / cols);
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const nc = ny * cols + nx;
      if (out[nc] || !mask[nc]) continue;
      if (dx !== 0 && dy !== 0 && (!mask[cy * cols + nx] || !mask[ny * cols + cx])) continue;
      out[nc] = 1;
      stack.push(nc);
    }
  }
  return out;
}
