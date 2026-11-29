import type { Point } from '../../iso/IsoMath';
import type { SeededRandom } from '../../utils/random';
import type { NavGrid } from './NavGrid';

/**
 * Otak Si Belang (Milestone 4). Murni & kosmetik. Kegiatan dipilih acak berbobot menurut jam:
 * awal malam lebih banyak berjalan & mendekati penjual, lewat 23.00 lebih sering duduk dan tidur.
 * Saat kucing liar datang, `alert()` menyela semuanya: lari ke titik itu lalu mendesis.
 */
export type PetAction = 'sit' | 'walk' | 'run' | 'sleep' | 'groom' | 'stretch' | 'hiss';

export interface PetView {
  readonly x: number;
  readonly y: number;
  readonly action: PetAction;
  /** true = menghadap kiri layar (sprite dicerminkan). */
  readonly faceLeft: boolean;
  readonly activity: string;
}

export interface PetContext {
  readonly clock: number;
  /** Posisi penjual (untuk mendekat). */
  readonly vendor: Point;
  /** Kursi kosong (kucing suka duduk di dekatnya). */
  readonly emptySeats: readonly Point[];
  /** Pengaturan "Kurangi gerak": lebih banyak duduk & tidur. */
  readonly calm?: boolean;
}

type Activity = 'rest' | 'wander' | 'follow' | 'seat' | 'groom' | 'sleep' | 'stretch' | 'alert';

const WALK = 0.9;
const RUN = 3.2;

export function petWeights(clock: number): Record<Exclude<Activity, 'alert'>, number> {
  const late = clock >= 23 * 60 || clock < 4 * 60;
  const evening = clock < 21 * 60 && clock >= 12 * 60;
  if (late) return { rest: 0.22, wander: 0.08, follow: 0.08, seat: 0.07, groom: 0.1, sleep: 0.4, stretch: 0.05 };
  if (evening) return { rest: 0.2, wander: 0.3, follow: 0.17, seat: 0.12, groom: 0.13, sleep: 0.03, stretch: 0.05 };
  return { rest: 0.27, wander: 0.2, follow: 0.13, seat: 0.12, groom: 0.13, sleep: 0.1, stretch: 0.05 };
}

export class PetBrain {
  x: number;
  y: number;
  private action: PetAction = 'sit';
  private faceLeft = false;
  private activity: Activity = 'rest';
  private path: Point[] = [];
  private timer: number;
  private speed = WALK;
  /** Aksi setelah sampai tujuan. */
  private arrive: { action: PetAction; seconds: number } = { action: 'sit', seconds: 3 };

  constructor(
    private readonly nav: NavGrid,
    private readonly rng: SeededRandom,
    start?: Point,
  ) {
    const p = (start && nav.nearest(start, 'pet')) ?? nav.randomPoint('pet', rng, nav.cart, 2) ?? nav.cart;
    this.x = p.x;
    this.y = p.y;
    this.timer = rng.range(2, 5);
  }

  get view(): PetView {
    return { x: this.x, y: this.y, action: this.action, faceLeft: this.faceLeft, activity: this.activity };
  }

  /** Kucing liar mendekat ke `at`: lari ke sana lalu mendesis. */
  alert(at: Point): void {
    const target = this.nav.nearest(at, 'pet') ?? at;
    this.activity = 'alert';
    this.speed = RUN;
    this.path = this.nav.findPath({ x: this.x, y: this.y }, target, 'pet') ?? [];
    this.arrive = { action: 'hiss', seconds: 1.8 };
    if (this.path.length === 0) this.settle();
  }

  /** Pelanggan baru datang: kalau sedang diam, menoleh ke arahnya. */
  noticeArrival(at: Point): void {
    if (this.path.length || this.action === 'sleep' || this.activity === 'alert') return;
    this.faceLeft = at.x - at.y < this.x - this.y;
  }

  update(dt: number, ctx: PetContext): PetView {
    if (dt <= 0) return this.view;
    if (this.path.length) {
      this.move(dt);
      if (!this.path.length) this.settle();
      return this.view;
    }
    this.timer -= dt;
    if (this.timer <= 0) this.choose(ctx);
    return this.view;
  }

  private settle(): void {
    this.action = this.arrive.action;
    this.timer = this.arrive.seconds;
    this.speed = WALK;
  }

  private choose(ctx: PetContext): void {
    if (this.activity === 'alert') this.activity = 'rest';
    const base = petWeights(ctx.clock);
    const w = ctx.calm ? { ...base, wander: base.wander * 0.3, follow: base.follow * 0.5, stretch: 0, rest: base.rest * 1.5, sleep: base.sleep * 1.5 } : base;
    const activity = this.rng.weightedPick(Object.entries(w).map(([item, weight]) => ({ item: item as Activity, weight })));
    this.activity = activity;
    const here = { x: this.x, y: this.y };
    switch (activity) {
      case 'wander':
        this.go(this.nav.randomPoint('pet', this.rng, here, 2.5), { action: 'sit', seconds: this.rng.range(3, 6) });
        break;
      case 'follow': {
        const near = this.nav.randomPoint('pet', this.rng, ctx.vendor, 0.9);
        this.go(near, { action: 'sit', seconds: this.rng.range(4, 8) });
        break;
      }
      case 'seat': {
        const seat = ctx.emptySeats.length ? this.rng.pick(ctx.emptySeats) : null;
        const spot = seat ? this.nearSeat(seat) : null;
        this.go(spot, { action: this.rng.chance(0.5) ? 'groom' : 'sit', seconds: this.rng.range(4, 9) });
        break;
      }
      case 'groom':
        this.stay('groom', this.rng.range(3, 5));
        break;
      case 'sleep':
        this.stay('sleep', this.rng.range(10, 20));
        break;
      case 'stretch':
        this.stay('stretch', 1.9);
        break;
      default:
        this.stay('sit', this.rng.range(4, 9));
    }
  }

  /** Titik zona kucing dekat kursi tetapi tidak tepat di dudukannya. */
  private nearSeat(seat: Point): Point | null {
    for (let i = 0; i < 6; i++) {
      const p = this.nav.randomPoint('pet', this.rng, seat, 0.9);
      if (p && Math.hypot(p.x - seat.x, p.y - seat.y) > 0.35) return p;
    }
    return null;
  }

  private stay(action: PetAction, seconds: number): void {
    this.action = action;
    this.timer = seconds;
  }

  private go(target: Point | null, then: { action: PetAction; seconds: number }): void {
    const path = target ? this.nav.findPath({ x: this.x, y: this.y }, target, 'pet') : null;
    this.arrive = then;
    if (!path || path.length === 0) {
      this.stay(then.action, then.seconds);
      return;
    }
    this.path = path;
    this.action = 'walk';
  }

  private move(dt: number): void {
    this.action = this.speed > WALK ? 'run' : 'walk';
    let budget = this.speed * dt;
    while (budget > 0 && this.path.length) {
      const t = this.path[0] as Point;
      const dx = t.x - this.x;
      const dy = t.y - this.y;
      const d = Math.hypot(dx, dy);
      if (Math.abs(dx - dy) > 1e-3) this.faceLeft = dx - dy < 0;
      if (d <= budget) {
        this.x = t.x;
        this.y = t.y;
        this.path.shift();
        budget -= d;
      } else {
        this.x += (dx / d) * budget;
        this.y += (dy / d) * budget;
        budget = 0;
      }
    }
  }
}
