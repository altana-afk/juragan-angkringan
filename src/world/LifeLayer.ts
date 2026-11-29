import * as Phaser from 'phaser';
import { MOTION } from '../config/motionSettings';
import { tileToWorld, type Point } from '../iso/IsoMath';
import { animKey } from '../graphics/assets/AtlasLoader';
import { addArtSprite, getArtInfo, hasArt } from '../graphics/TextureFactory';
import { objectTextureKey } from './objectTypes';
import { catKey } from '../graphics/art/customers';
import { SeededRandom } from '../utils/random';
import { buildNavGrid, NAV_CELL, type NavGrid, type Occluder } from '../systems/life/NavGrid';
import { PetBrain, type PetAction } from '../systems/life/PetBrain';
import { VendorBrain, type CookStyle, type VendorAction } from '../systems/life/VendorBrain';
import { vendorStations } from '../systems/life/stations';
import { activeObjects, terrainAt, type MapData } from './MapData';
import { CharacterAnimator } from './CharacterAnimator';
import { objectType } from './objectTypes';
import { DEPTH, entityDepth } from './depth';

export interface LifeContext {
  readonly busy: boolean;
  readonly clock: number;
  readonly emptySeats: readonly Point[];
}

/**
 * Penjual & Si Belang yang hidup (Milestone 4). Tampilan saja: otak murni di `systems/life/`,
 * lapisan ini hanya menaruh sprite & memutar animasi. Tidak menyentuh state permainan.
 */
export class LifeLayer {
  private nav: NavGrid;
  private vendor: VendorBrain;
  private vendorSprite: Phaser.GameObjects.Sprite | null = null;
  private animator: CharacterAnimator | null = null;
  private pet: PetBrain | null = null;
  private petSprite: Phaser.GameObjects.Sprite | null = null;
  private petAnim = '';
  private readonly rng: SeededRandom;
  private debug: Phaser.GameObjects.Graphics | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly map: MapData,
    owned: readonly string[],
    variants: Readonly<Record<string, string>>,
    seed: string,
  ) {
    this.rng = new SeededRandom(`hidup-${seed}`);
    this.nav = buildNavGrid(map, owned, variants, occludersOf(map, owned, variants));
    this.vendor = new VendorBrain(this.nav, vendorStations(this.nav, activeObjects(map.objects, owned, variants)), this.rng);
    const key = objectTextureKey('seller', 'default', 0);
    if (hasArt(key)) {
      this.vendorSprite = addArtSprite(scene, 0, 0, key);
      this.animator = scene.anims.exists(animKey('player/idle_se')) ? new CharacterAnimator(this.vendorSprite, 'player/') : null;
    }
    this.place();
  }

  /** Upgrade baru (objek baru menghalangi / meja minuman muncul): bangun ulang navigasi, posisi tetap. */
  refresh(owned: readonly string[], variants: Readonly<Record<string, string>>): void {
    this.nav = buildNavGrid(this.map, owned, variants, occludersOf(this.map, owned, variants));
    const from = { x: this.vendor.x, y: this.vendor.y };
    this.vendor = new VendorBrain(this.nav, vendorStations(this.nav, activeObjects(this.map.objects, owned, variants)), this.rng, from);
    if (this.pet) this.pet = new PetBrain(this.nav, this.rng, { x: this.pet.x, y: this.pet.y });
    if (this.debug) this.drawDebug();
  }

  get navGrid(): NavGrid {
    return this.nav;
  }

  /** Posisi penjual (ubin) — untuk test & debug. */
  get vendorView(): ReturnType<VendorBrain['update']> {
    return this.vendor.view;
  }

  get petView(): ReturnType<PetBrain['update']> | null {
    return this.pet?.view ?? null;
  }

  onOrder(at: Point, drink: boolean): void {
    this.vendor.notifyOrder(at, drink);
  }

  onCook(styles: readonly CookStyle[], portions: number): void {
    this.vendor.notifyCook(styles, portions);
  }

  /** Pemain membuka obrolan dengan pelanggan di `at`: penjual menghadap & berbicara. */
  talk(at: Point): void {
    this.vendor.notifyTalk(at, 600);
  }

  endTalk(): void {
    this.vendor.endTalk();
  }

  onArrival(at: Point): void {
    this.pet?.noticeArrival(at);
  }

  /** Kucing liar datang ke `at`: Si Belang berlari menghadang. Mengembalikan false jika tidak punya kucing. */
  petAlert(at: Point): boolean {
    if (!this.pet) return false;
    this.pet.alert(at);
    return true;
  }

  syncPet(owned: boolean): void {
    if (owned && !this.pet) {
      this.pet = new PetBrain(this.nav, this.rng, { x: this.nav.cart.x - 1.4, y: this.nav.cart.y + 0.4 });
      this.petSprite = addArtSprite(this.scene, 0, 0, catKey('belang', 0));
      this.petAnim = '';
    } else if (!owned && this.pet) {
      this.petSprite?.destroy();
      this.petSprite = null;
      this.pet = null;
    }
  }

  /** `deltaMs` = waktu terlihat (0 saat jeda). */
  update(deltaMs: number, ctx: LifeContext, timeScale = 1): void {
    const dt = Math.min(deltaMs, 100) / 1000;
    const calm = MOTION.profile.calmLife;
    this.vendor.update(dt, { busy: ctx.busy, clock: ctx.clock, calm });
    this.pet?.update(dt, { clock: ctx.clock, vendor: { x: this.vendor.x, y: this.vendor.y }, emptySeats: ctx.emptySeats, calm });
    this.animator?.setTimeScale(deltaMs > 0 ? timeScale : 0);
    if (this.petSprite) this.petSprite.anims.timeScale = deltaMs > 0 ? timeScale : 0;
    this.place();
  }

  private worldPos(x: number, y: number): { x: number; y: number } {
    const elev = terrainAt(this.map, Math.floor(x), Math.floor(y))?.elevation ?? 0;
    const p = tileToWorld(x, y, elev);
    return { x: Math.round(p.x), y: Math.round(p.y) };
  }

  private place(): void {
    const v = this.vendor.view;
    if (this.vendorSprite) {
      const p = this.worldPos(v.x, v.y);
      this.vendorSprite.setPosition(p.x, p.y).setDepth(entityDepth(v.x, v.y));
      this.animator?.set(poseOf(v.action), v.facing);
    }
    const pet = this.pet?.view;
    if (pet && this.petSprite) {
      const p = this.worldPos(pet.x, pet.y);
      this.petSprite.setPosition(p.x, p.y).setDepth(entityDepth(pet.x, pet.y)).setFlipX(pet.faceLeft);
      const key = animKey(`cats/belang/${petAnimOf(pet.action)}`);
      if (key !== this.petAnim && this.scene.anims.exists(key)) {
        this.petAnim = key;
        this.petSprite.play(key);
      }
    }
  }

  /** Gambar zona (debug): hijau = area penjual, biru = area kucing. */
  setDebug(on: boolean): void {
    if (!on) {
      this.debug?.destroy();
      this.debug = null;
      return;
    }
    this.debug ??= this.scene.add.graphics().setDepth(DEPTH.debug);
    this.drawDebug();
  }

  private drawDebug(): void {
    const g = this.debug;
    if (!g) return;
    g.clear();
    for (const [zone, color] of [['pet', 0x4aa3ff], ['staff', 0x5fd38a]] as const) {
      g.fillStyle(color, 0.28);
      for (const c of this.nav.zoneCells(zone)) {
        const p = this.nav.center(c);
        const h = NAV_CELL / 2;
        const pts = [tileToWorld(p.x - h, p.y - h), tileToWorld(p.x + h, p.y - h), tileToWorld(p.x + h, p.y + h), tileToWorld(p.x - h, p.y + h)];
        g.fillPoints(pts.map((q) => new Phaser.Math.Vector2(q.x, q.y)), true);
      }
    }
  }

  destroy(): void {
    this.vendorSprite?.destroy();
    this.petSprite?.destroy();
    this.debug?.destroy();
  }
}

function poseOf(action: VendorAction): Parameters<CharacterAnimator['set']>[0] {
  return action;
}

function petAnimOf(action: PetAction): string {
  return action;
}

/** Kotak gambar objek di sekitar lapak (dari ukuran aset sungguhan) untuk menghindari posisi tertutup. */
function occludersOf(map: MapData, owned: readonly string[], variants: Readonly<Record<string, string>>): Occluder[] {
  const out: Occluder[] = [];
  for (const o of activeObjects(map.objects, owned, variants)) {
    if (o.type === 'seller') continue;
    const key = objectTextureKey(o.type, o.variant);
    if (!hasArt(key)) continue;
    const def = objectType(o.type);
    if (def.depthMode === 'ground') continue;
    const info = getArtInfo(key);
    const p = tileToWorld(o.x, o.y);
    out.push({
      x0: p.x - info.anchorX * info.scale,
      y0: p.y - info.anchorY * info.scale,
      x1: p.x + (info.width - info.anchorX) * info.scale,
      y1: p.y + (info.height - info.anchorY) * info.scale,
      depth: o.x + def.footprint.w / 32 + o.y + def.footprint.d / 32,
    });
  }
  return out;
}
