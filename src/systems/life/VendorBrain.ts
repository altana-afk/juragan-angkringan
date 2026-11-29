import type { Point } from '../../iso/IsoMath';
import { facingFromDelta, type Facing } from '../../world/facing';
import type { SeededRandom } from '../../utils/random';
import type { NavGrid } from './NavGrid';

/**
 * Otak penjual (Milestone 4). Murni & kosmetik: hanya membaca kejadian, tidak pernah mengubah ekonomi,
 * waktu layanan, kursi, atau stok. Perilaku dipilih dengan prioritas:
 *   Mengobrol (4) > Melayani (3) > Memasak (2) > Kembali ke gerobak (1) > Santai (0).
 * Tugas berprioritas lebih tinggi menyela tugas yang lebih rendah; memasak yang disela dilanjutkan.
 */
export type VendorAction = 'idle' | 'walk' | 'serve' | 'pour' | 'fry' | 'grill' | 'wipe' | 'stretch' | 'talk';
export type CookStyle = 'fry' | 'grill' | 'pour';

export interface VendorView {
  readonly x: number;
  readonly y: number;
  readonly action: VendorAction;
  readonly facing: Facing;
  /** Prioritas tugas yang sedang berjalan (untuk debug & test). Label tugas = id pendek (debug). */
  readonly priority: number;
  readonly task: string;
}

/** Titik kerja: tempat berdiri + arah menghadap (target). */
export interface Station {
  readonly stand: Point;
  readonly face: Point;
}

export interface VendorStations {
  /** Titik berdiri di balik gerobak, menghadap pelanggan. */
  readonly counter: Station;
  readonly grill: Station;
  readonly fry: Station;
  readonly pour: Station;
}

export interface VendorContext {
  /** Ada pelanggan menunggu/memesan: penjual berjaga di gerobak, tidak jalan santai. */
  readonly busy: boolean;
  /** Menit jam permainan (0 = 00:00). */
  readonly clock: number;
  /** Pengaturan "Kurangi gerak": jarang jalan santai, tanpa meregang. */
  readonly calm?: boolean;
}

interface Step {
  readonly action: VendorAction;
  readonly seconds: number;
}

interface Task {
  readonly kind: 'talk' | 'serve' | 'cook' | 'return' | 'wander' | 'chore';
  readonly priority: number;
  readonly stand: Point;
  readonly face: Point | null;
  steps: Step[];
  /** Detik tersisa pada langkah pertama. */
  left: number;
  started: boolean;
  readonly label: string;
}

const WALK_SPEED = 1.7; // ubin per detik
const MAX_SERVE = 4;
const MAX_COOK_SECONDS = 9;

export const PRIORITY = { wander: 0, chore: 0, return: 1, cook: 2, serve: 3, talk: 4 } as const;

export class VendorBrain {
  x: number;
  y: number;
  private facing: Facing = 'sw';
  private action: VendorAction = 'idle';
  private path: Point[] = [];
  private current: Task | null = null;
  private readonly serveQueue: Task[] = [];
  private cookQueue: Task[] = [];
  private talkTask: Task | null = null;
  private idleTimer: number;

  constructor(
    private readonly nav: NavGrid,
    private readonly stations: VendorStations,
    private readonly rng: SeededRandom,
    from?: Point,
  ) {
    const start = nav.nearest(from ?? stations.counter.stand, 'staff') ?? stations.counter.stand;
    this.x = start.x;
    this.y = start.y;
    this.facing = facingFromDelta(stations.counter.face.x - start.x, stations.counter.face.y - start.y, 'sw');
    this.idleTimer = rng.range(3, 7);
  }

  /** Pelanggan baru saja memesan di `at` (posisi kursi). */
  notifyOrder(at: Point, drink: boolean): void {
    const stand = this.nav.nearest(at, 'staff') ?? this.stations.counter.stand;
    const steps: Step[] = drink ? [{ action: 'pour', seconds: 1.1 }, { action: 'serve', seconds: 0.9 }] : [{ action: 'serve', seconds: 1.4 }];
    const task = this.task('serve', stand, at, steps, 'serve');
    if (this.serveQueue.length >= MAX_SERVE) this.serveQueue.shift();
    this.serveQueue.push(task);
  }

  /** Pemain memasak: satu tugas per gaya (goreng/bakar/tuang), berurutan. */
  notifyCook(styles: readonly CookStyle[], portions: number): void {
    const unique = [...new Set(styles)];
    if (unique.length === 0) return;
    const total = Math.min(MAX_COOK_SECONDS, 2.5 + portions * 0.35);
    const each = Math.max(2, total / unique.length);
    this.cookQueue = unique.map((style) => {
      const st = this.stations[style];
      return this.task('cook', st.stand, st.face, [{ action: style, seconds: each }], `cook:${style}`);
    });
  }

  /** Mengobrol dengan seseorang di `at` selama `seconds` (dipakai NPC sosial di Milestone 5). */
  notifyTalk(at: Point, seconds: number): void {
    const stand = this.nav.nearest(at, 'staff') ?? { x: this.x, y: this.y };
    this.talkTask = this.task('talk', stand, at, [{ action: 'talk', seconds }], 'talk');
  }

  endTalk(): void {
    this.talkTask = null;
    if (this.current?.kind === 'talk') this.current = null;
  }

  get view(): VendorView {
    return { x: this.x, y: this.y, action: this.action, facing: this.facing, priority: this.current?.priority ?? -1, task: this.current?.label ?? 'none' };
  }

  get pendingServes(): number {
    return this.serveQueue.length;
  }

  update(dt: number, ctx: VendorContext): VendorView {
    if (dt <= 0) return this.view;
    this.pickTask(ctx);
    const task = this.current;
    if (!task) {
      this.idle(dt, ctx);
      return this.view;
    }
    if (this.path.length > 0) {
      this.walk(dt);
      return this.view;
    }
    // Sampai di tempat: kerjakan langkah demi langkah.
    if (!task.started) {
      task.started = true;
      task.left = task.steps[0]?.seconds ?? 0;
    }
    if (task.face) this.facing = facingFromDelta(task.face.x - this.x, task.face.y - this.y, this.facing);
    const step = task.steps[0];
    if (!step) {
      this.finish(task);
      return this.view;
    }
    this.action = step.action;
    task.left -= dt;
    if (task.left <= 0) {
      task.steps.shift();
      const next = task.steps[0];
      if (next) task.left = next.seconds;
      else this.finish(task);
    }
    return this.view;
  }

  private task(kind: Task['kind'], stand: Point, face: Point | null, steps: Step[], label: string): Task {
    return { kind, priority: PRIORITY[kind], stand, face, steps, left: steps[0]?.seconds ?? 0, started: false, label };
  }

  /** Pilih tugas berprioritas tertinggi; sela tugas berjalan jika ada yang lebih penting. */
  private pickTask(ctx: VendorContext): void {
    const candidate = this.talkTask ?? this.serveQueue[0] ?? this.cookQueue[0] ?? null;
    const cur = this.current;
    if (candidate && (!cur || candidate.priority > cur.priority)) {
      if (cur && cur.kind === 'cook' && !this.cookQueue.includes(cur)) this.cookQueue.unshift(cur);
      this.start(candidate);
      return;
    }
    if (!cur && ctx.busy && this.distanceTo(this.stations.counter.stand) > 0.35) {
      this.start(this.task('return', this.stations.counter.stand, this.stations.counter.face, [{ action: 'idle', seconds: 0.2 }], 'return'));
    } else if (cur && cur.priority === PRIORITY.wander && ctx.busy) {
      // Ada pelanggan: hentikan jalan santai & kembali berjaga.
      this.current = null;
      this.path = [];
    }
  }

  private start(task: Task): void {
    this.current = task;
    task.started = false;
    const path = this.nav.findPath({ x: this.x, y: this.y }, task.stand, 'staff');
    this.path = path ?? [];
  }

  private finish(task: Task): void {
    if (task === this.talkTask) this.talkTask = null;
    const si = this.serveQueue.indexOf(task);
    if (si >= 0) this.serveQueue.splice(si, 1);
    const ci = this.cookQueue.indexOf(task);
    if (ci >= 0) this.cookQueue.splice(ci, 1);
    this.current = null;
    this.action = 'idle';
    this.idleTimer = this.rng.range(4, 12);
  }

  private walk(dt: number): void {
    let budget = WALK_SPEED * dt;
    const x0 = this.x;
    const y0 = this.y;
    while (budget > 0 && this.path.length) {
      const t = this.path[0] as Point;
      const dx = t.x - this.x;
      const dy = t.y - this.y;
      const d = Math.hypot(dx, dy);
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
    this.facing = facingFromDelta(this.x - x0, this.y - y0, this.facing);
    this.action = this.path.length ? 'walk' : 'idle';
  }

  /** Tanpa tugas: berjaga di gerobak saat ramai, jalan santai/beres-beres/meregang saat sepi. */
  private idle(dt: number, ctx: VendorContext): void {
    this.action = 'idle';
    this.idleTimer -= dt;
    if (this.idleTimer > 0) return;
    this.idleTimer = this.rng.range(4, 12) * (ctx.calm ? 2.5 : 1);
    const counter = this.stations.counter;
    if (ctx.busy) {
      this.facing = facingFromDelta(counter.face.x - this.x, counter.face.y - this.y, this.facing);
      return;
    }
    const late = ctx.clock >= 22 * 60 || ctx.clock < 4 * 60;
    const roll = this.rng.next();
    if (ctx.calm && roll >= 0.7) return;
    if (roll < 0.4) {
      const target = this.nav.randomPoint('staff', this.rng, this.nav.home, 1.6);
      if (target) this.start(this.task('wander', target, null, [{ action: 'idle', seconds: this.rng.range(1, 2.5) }], 'wander'));
    } else if (roll < 0.7) {
      this.start(this.task('chore', counter.stand, counter.face, [{ action: 'wipe', seconds: this.rng.range(1.8, 3) }], 'wipe'));
    } else if (roll < (late ? 0.85 : 0.78)) {
      this.start(this.task('chore', { x: this.x, y: this.y }, null, [{ action: 'stretch', seconds: 1.6 }], 'stretch'));
    } else {
      // Menoleh ke arah lain sebentar.
      const dirs: Facing[] = ['se', 'sw', 'ne', 'nw'];
      this.facing = this.rng.pick(dirs.filter((d) => d !== this.facing));
    }
  }

  private distanceTo(p: Point): number {
    return Math.hypot(p.x - this.x, p.y - this.y);
  }
}

/** Gaya memasak menurut kategori resep. */
export function cookStyle(category: string): CookStyle {
  if (category === 'sate') return 'grill';
  if (category === 'minuman') return 'pour';
  return 'fry';
}
