/**
 * Scene Phaser Dunia Produksi Bersama. Hanya MENAMPILKAN WorldModel (data server) dan meneruskan
 * ketukan plot ke UI; tidak ada simulasi produksi atau ekonomi di sini.
 *
 * Dipakai ulang dari Single-player: IsoMath, CameraController (geser/cubit/zoom bilangan bulat),
 * paintIsoSprite + registerArt (pembuat sprite isometrik), DEPTH. Single-player tidak diubah.
 * Visual bangunan di sini adalah bentuk sementara per jenis (warna & tinggi berbeda) sampai aset
 * pixel art bangunan produksi dibuat lewat pipeline tools/pixel-art (M4/M10).
 */
import { formatRupiah } from '../../utils/formatting';
import * as Phaser from 'phaser';
import { boxColors, paintIsoSprite } from '../../graphics/IsoPainter';
import { MOTION } from '../../config/motionSettings';
import { addArtImage, hasArt, registerArt } from '../../graphics/TextureFactory';
import { tileToWorld, worldToTile } from '../../iso/IsoMath';
import { CameraController } from '../../world/CameraController';
import { BUILDING_BY_ID } from '../shared/world/buildings';
import { PLOTS, plotTiles, WORLD_CONFIG, type PlotDef, type PlotZone } from '../shared/world/worldConfig';
import type { BuildingState } from '../shared/protocol';
import type { WorldModel } from './WorldModel';
import { mpBuildingKey } from './buildingArt';

export const MP_WORLD_SCENE = 'MpWorldScene';

export interface MpWorldSceneData {
  model: WorldModel;
  onSelectPlot: (plotId: string | null) => void;
}

const ZONE_SOIL: Record<PlotZone, number> = { farm: 0x6b5233, livestock: 0x7a6242, industry: 0x5f5d5a, logistics: 0x6d6a63 };
const GRASS = [0x3f5f34, 0x43663a, 0x3b5a31];
const COLOR_MINE = 0xf2b544;
const COLOR_OTHER = 0x7fb6e8;
const COLOR_FREE = 0xe8e0d0;

function hash(x: number, y: number): number {
  return ((x * 73856093) ^ (y * 19349663)) >>> 0;
}

function diamond(x: number, y: number, w: number, h: number): Phaser.Math.Vector2[] {
  const a = tileToWorld(x, y);
  const b = tileToWorld(x + w, y);
  const c = tileToWorld(x + w, y + h);
  const d = tileToWorld(x, y + h);
  return [new Phaser.Math.Vector2(a.x, a.y), new Phaser.Math.Vector2(b.x, b.y), new Phaser.Math.Vector2(c.x, c.y), new Phaser.Math.Vector2(d.x, d.y)];
}

/** Sprite sementara per jenis bangunan & ukuran plot (dibuat sekali, di-cache sebagai tekstur). */
function buildingArtKey(textures: Phaser.Textures.TextureManager, type: string, tiles: number, building: boolean): string {
  const key = mpBuildingKey(type, tiles, building);
  if (hasArt(key)) return key;
  const def = BUILDING_BY_ID.get(type);
  const color = def?.color ?? 0x999999;
  const foot = tiles * 16 - 8;
  const tall = def?.zone === 'farm' ? 6 : def?.zone === 'logistics' ? 22 : 18 + tiles * 2;
  const art = paintIsoSprite({ footW: foot, footD: foot, height: tall + 16 }, (p) => {
    if (building) {
      // Konstruksi: fondasi + rangka setengah tinggi.
      p.box(0, 0, 0, foot, foot, 3, boxColors(0x8a8078));
      for (const [x, y] of [[0, 0], [foot - 2, 0], [0, foot - 2], [foot - 2, foot - 2]] as const) p.box(x, y, 3, 2, 2, Math.max(6, tall * 0.6), boxColors(0xc9a46a));
      return;
    }
    if (def?.zone === 'farm') {
      p.box(0, 0, 0, foot, foot, tall, boxColors(color));
      for (let i = 2; i < foot; i += 5) p.box(i, 1, tall, 1, foot - 2, 1, boxColors(0x9cc95f));
      return;
    }
    p.box(0, 0, 0, foot, foot, tall, boxColors(color));
    p.box(-1, -1, tall, foot + 2, foot + 2, 3, boxColors(0x8c4a3a)); // atap
    p.box(foot / 2 - 3, foot, 0, 6, 1, 9, boxColors(0x3a2a24)); // pintu
  });
  registerArt(textures, { key, art });
  return key;
}

export class MpWorldScene extends Phaser.Scene {
  private model!: WorldModel;
  private onSelect!: (id: string | null) => void;
  private camera!: CameraController;
  private plotLayer!: Phaser.GameObjects.Graphics;
  private objects: Phaser.GameObjects.GameObject[] = [];
  private selected: string | null = null;
  private off: () => void = () => undefined;
  private lastStatusKey = '';

  constructor() {
    super(MP_WORLD_SCENE);
  }

  create(data: MpWorldSceneData): void {
    this.model = data.model;
    this.onSelect = data.onSelectPlot;
    this.cameras.main.setBackgroundColor(0x24301f);

    const W = WORLD_CONFIG.mapWidth;
    const H = WORLD_CONFIG.mapHeight;
    // Tanah rumput statis: satu Graphics untuk seluruh peta.
    const ground = this.add.graphics().setDepth(-10);
    for (let x = 0; x < W; x++)
      for (let y = 0; y < H; y++) {
        ground.fillStyle(GRASS[hash(x, y) % GRASS.length]!, 1);
        ground.fillPoints(diamond(x, y, 1, 1), true);
      }
    this.plotLayer = this.add.graphics().setDepth(-5);

    const left = tileToWorld(0, H).x;
    const right = tileToWorld(W, 0).x;
    const bottom = tileToWorld(W, H).y;
    const center = tileToWorld(W / 2, H / 2);
    this.camera = new CameraController(this, { bounds: { x: left - 32, y: -48, width: right - left + 64, height: bottom + 96 }, home: center });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.camera.isDragging() || pointer.getDistance() > 10) return;
      const t = worldToTile(pointer.worldX, pointer.worldY);
      const plot = PLOTS.find((p) => t.x >= p.x && t.x < p.x + plotTiles(p) && t.y >= p.y && t.y < p.y + plotTiles(p));
      this.select(plot?.id ?? null);
      this.onSelect(plot?.id ?? null);
    });

    this.off = this.model.onChange(() => this.redraw());
    // Status konstruksi bergantung jam dunia → periksa tiap 2 detik, gambar ulang hanya bila berubah.
    this.time.addEvent({ delay: 2000, loop: true, callback: () => this.refreshStatus() });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.off();
      this.camera.destroy();
    });
    this.redraw();
  }

  override update(_t: number, delta: number): void {
    this.camera?.update(delta);
  }

  select(plotId: string | null): void {
    this.selected = plotId;
    this.redraw();
  }

  /** Pindahkan kamera ke plot (mis. dari daftar "Plot saya"). */
  focusPlot(plotId: string): void {
    const p = PLOTS.find((x) => x.id === plotId);
    if (!p) return;
    const s = plotTiles(p);
    const c = tileToWorld(p.x + s / 2, p.y + s / 2);
    this.cameras.main.centerOn(c.x, c.y);
    this.select(plotId);
  }

  private statusKey(): string {
    return [...this.model.buildings.values()].map((b) => (this.model.underConstruction(b) ? 'c' : b.running ? (b.halt ?? 'r') : 'off')).join('');
  }

  private refreshStatus(): void {
    const key = this.statusKey();
    if (key !== this.lastStatusKey) this.redraw();
  }

  private redraw(): void {
    this.lastStatusKey = this.statusKey();
    for (const o of this.objects) {
      this.tweens.killTweensOf(o);
      o.destroy();
    }
    this.objects = [];
    const g = this.plotLayer;
    g.clear();
    const you = this.model.you();
    for (const p of PLOTS) {
      const state = this.model.plots.get(p.id);
      const s = plotTiles(p);
      g.fillStyle(ZONE_SOIL[p.zone], 1);
      g.fillPoints(diamond(p.x, p.y, s, s), true);
      const owner = state?.ownerUid ?? null;
      const color = owner === null ? COLOR_FREE : owner === you ? COLOR_MINE : COLOR_OTHER;
      g.lineStyle(this.selected === p.id ? 2 : 1, color, owner === null ? 0.45 : 0.95);
      g.strokePoints(diamond(p.x, p.y, s, s), true);
      this.drawPlotObjects(p, owner, color);
    }
  }

  /**
   * Kehidupan dunia produksi (M10, tampilan saja): asap & pekerja di bangunan yang berproduksi, ikon status bila
   * berhenti, palu saat dibangun. Mengikuti pengaturan "Kurangi gerak" (tanpa partikel & pekerja diam).
   */
  private drawLife(p: PlotDef, b: BuildingState, s: number, depth: number): void {
    const top = tileToWorld(p.x + s / 2, p.y + s / 2);
    const motion = MOTION.profile;
    const icon = (text: string) => {
      const t = this.add.text(top.x, top.y - 34 - s * 4, text, { fontFamily: 'sans-serif', fontSize: '11px', resolution: 8 }).setOrigin(0.5).setDepth(depth + 6);
      if (motion.bob) this.tweens.add({ targets: t, y: t.y - 3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.objects.push(t);
    };
    if (this.model.underConstruction(b)) {
      icon('🔨');
      return;
    }
    const def = BUILDING_BY_ID.get(b.type);
    if (!def?.production) return;
    if (!b.running) {
      icon('💤');
      return;
    }
    if (b.halt) {
      icon(b.halt === 'funds' ? '💸' : b.halt === 'storage' ? '📦' : '⚠️');
      return;
    }
    // Berproduksi: asap dari atap (bukan untuk ladang) + pekerja mondar-mandir di depan bangunan.
    if (def.zone !== 'farm' && motion.particles > 0) {
      const puff = this.time.addEvent({
        delay: Math.round(900 / motion.particles),
        loop: true,
        callback: () => {
          const c = this.add.circle(top.x + 4, top.y - 26 - s * 3, 2.5, 0xe8e4dc, 0.7).setDepth(depth + 4);
          this.tweens.add({ targets: c, y: c.y - 14, x: c.x + 4, alpha: 0, scale: 2, duration: 1600, onComplete: () => c.destroy() });
        },
      });
      this.objects.push({ destroy: () => puff.remove() } as unknown as Phaser.GameObjects.GameObject);
    }
    const from = tileToWorld(p.x + 0.4, p.y + s - 0.3);
    const to = tileToWorld(p.x + s - 0.3, p.y + s - 0.3);
    const worker = this.add.container(from.x, from.y).setDepth(depth + 3);
    worker.add([this.add.rectangle(0, -5, 3, 5, def.zone === 'farm' ? 0x4f7f3a : 0x3b5f8c), this.add.circle(0, -9, 1.6, 0xe0b48c)]);
    if (!motion.calmLife) {
      this.tweens.add({ targets: worker, x: to.x, y: to.y, duration: 2600 + (hash(p.x, p.y) % 1200), yoyo: true, repeat: -1, ease: 'Sine.easeInOut', hold: 600, repeatDelay: 600 });
      this.tweens.add({ targets: worker, scaleY: 0.92, duration: 220, yoyo: true, repeat: -1 });
    }
    this.objects.push(worker);
  }

  private drawPlotObjects(p: PlotDef, owner: string | null, color: number): void {
    const s = plotTiles(p);
    const b = this.model.buildings.get(p.id);
    const depth = (p.x + p.y + s * 2) * 10;
    if (b) {
      const key = buildingArtKey(this.textures, b.type, s, this.model.underConstruction(b));
      const at = tileToWorld(p.x + 0.25, p.y + 0.25);
      this.objects.push(addArtImage(this, at.x, at.y, key).setDepth(depth));
      this.drawLife(p, b, s, depth);
    }
    if (owner) {
      // Papan nama pemilik di sudut depan plot.
      const ps = this.model.plots.get(p.id);
      // M13: plot yang sedang dijual diberi label harga (terlihat semua pemain).
      const name = ps?.forSale ? `${ps.ownerName ?? '?'} · 🏷️ ${formatRupiah(ps.forSale.price)}` : (ps?.ownerName ?? '?');
      const at = tileToWorld(p.x + s, p.y + s);
      const label = this.add
        .text(at.x, at.y + 2, name, { fontFamily: 'monospace', fontSize: '7px', color: '#' + color.toString(16).padStart(6, '0'), backgroundColor: '#1b1220cc', padding: { x: 2, y: 1 }, resolution: 8 })
        .setOrigin(0.5, 0)
        .setDepth(depth + 5);
      this.objects.push(label);
    } else {
      // Patok "dijual" di plot kosong.
      const at = tileToWorld(p.x + s / 2, p.y + s / 2);
      this.objects.push(this.add.text(at.x, at.y - 4, '•', { fontFamily: 'monospace', fontSize: '8px', color: '#e8e0d0', resolution: 8 }).setOrigin(0.5).setAlpha(0.6).setDepth(depth));
    }
  }
}
