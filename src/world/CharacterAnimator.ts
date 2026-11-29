import type * as Phaser from 'phaser';
import { animKey } from '../graphics/assets/AtlasLoader';
import { sheetFacing, type Facing } from './facing';

/** Pose dasar semua karakter; penjual punya pose kerja tambahan (serve, pour, fry, grill, wipe, stretch, talk). */
export type CharacterPose = 'idle' | 'walk' | 'sit' | 'serve' | 'pour' | 'fry' | 'grill' | 'wipe' | 'stretch' | 'talk';

/**
 * Memutar animasi atlas untuk satu sprite karakter: pose × 4 arah (se/ne digambar, sw/nw dicerminkan).
 * Hanya memanggil play() saat pose atau arah berubah, supaya tidak ada kerja per frame yang tidak perlu.
 */
export class CharacterAnimator {
  private current = '';
  private facing: Facing = 'se';

  constructor(
    private readonly sprite: Phaser.GameObjects.Sprite,
    /** Awalan nama animasi, mis. "customers/ojol_0/". */
    private readonly prefix: string,
    private readonly seed = 0,
  ) {}

  get dir(): Facing {
    return this.facing;
  }

  set(pose: CharacterPose, facing: Facing = this.facing): void {
    this.facing = facing;
    const { dir, flip } = sheetFacing(facing);
    const name = `${this.prefix}${pose}_${dir}`;
    if (this.sprite.flipX !== flip) this.sprite.setFlipX(flip);
    if (name === this.current) return;
    this.current = name;
    const key = animKey(name);
    const anim = this.sprite.scene.anims.get(key);
    if (!anim) {
      // Pose kerja belum ada (atlas lama): pakai idle.
      if (pose !== 'idle') this.set('idle', facing);
      return;
    }
    this.sprite.play({ key, startFrame: anim.repeat === 0 ? 0 : this.seed % anim.frames.length });
  }

  /** Kecepatan animasi mengikuti kecepatan permainan (jalan 2× terlihat lebih cepat). */
  setTimeScale(scale: number): void {
    if (this.sprite.anims.timeScale !== scale) this.sprite.anims.timeScale = scale;
  }
}

/** Awalan animasi untuk tipe pelanggan / tokoh, atau null jika belum ada pixel art barunya. */
export function characterPrefix(anims: Phaser.Animations.AnimationManager, typeId: string, palette: number): string | null {
  const candidates = [`customers/${typeId}_${palette}/`, `named/${typeId}/`, `challenge/${typeId}_${palette}/`];
  return candidates.find((p) => anims.exists(animKey(`${p}idle_se`))) ?? null;
}
