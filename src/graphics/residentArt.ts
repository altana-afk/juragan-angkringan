/**
 * Gambar sendiri untuk warga obrolan: `src/data/residents/<id>.png` (opsional, di sebelah `<id>.json`).
 *
 * Satu baris 12 frame @ 32×56 dengan urutan pose di RESIDENT_POSES. Template ada di
 * `src/data/residents/template/`. Warga tanpa PNG tetap memakai wajah pelanggan dari kolom `look`.
 * Gambar hanya mengubah tampilan pemimpin rombongan; simulasi tidak terpengaruh.
 */
import type * as Phaser from 'phaser';
import { animKey } from './assets/AtlasLoader';
import { registerAtlasSprite, hasArt } from './TextureFactory';

/** Urutan frame di lembar gambar warga (kiri ke kanan), sama dengan baris pelanggan di atlas. */
export const RESIDENT_POSES = [
  'idle_se_0', 'idle_se_1', 'walk_se_0', 'walk_se_1', 'walk_se_2', 'sit_se',
  'idle_ne_0', 'idle_ne_1', 'walk_ne_0', 'walk_ne_1', 'walk_ne_2', 'sit_ne',
] as const;
export const RESIDENT_FRAME = { width: 32, height: 56, anchorX: 16, anchorY: 55, density: 2 } as const;

/** Frame diam untuk kunci sprite `res_<id>_<n>`: diam, langkah, langkah, duduk (sama seperti `cust_…`). */
const STILL_FRAMES = ['idle_se_0', 'walk_se_0', 'walk_se_2', 'sit_se'] as const;

/** Animasi per arah: sama dengan animasi pelanggan di atlas. */
const ANIMS: Record<string, { frames: string[]; durations: number[]; loop: boolean }> = {};
for (const dir of ['se', 'ne']) {
  ANIMS[`idle_${dir}`] = { frames: [`idle_${dir}_0`, `idle_${dir}_1`], durations: [900, 700], loop: true };
  ANIMS[`walk_${dir}`] = { frames: [0, 1, 2, 1].map((i) => `walk_${dir}_${i}`), durations: [140, 140, 140, 140], loop: true };
  ANIMS[`sit_${dir}`] = { frames: [`sit_${dir}`], durations: [1000], loop: true };
}

const IMAGE_URLS = import.meta.glob<string>('../data/residents/*.png', { eager: true, query: '?url', import: 'default' });

const idOf = (path: string): string => path.slice(path.lastIndexOf('/') + 1).replace(/\.png$/, '');
const sourceKey = (id: string): string => `res_src_${id}`;

/** Kunci sprite diam warga (frame 0 = diam menghadap depan). */
export const residentArtKey = (id: string, frame = 0): string => `res_${id}_${frame}`;

/** Id warga yang punya gambar sendiri. */
export function residentArtIds(): string[] {
  return Object.keys(IMAGE_URLS).map(idOf).sort();
}

/** Antrikan pemuatan gambar warga (panggil di preload()). */
export function queueResidentImages(load: Phaser.Loader.LoaderPlugin): void {
  for (const [path, url] of Object.entries(IMAGE_URLS)) load.image(sourceKey(idOf(path)), url);
}

/** Potong gambar warga yang sudah dimuat menjadi frame, kunci sprite, dan animasi. Gambar yang ukurannya salah dilewati. */
export function registerResidentArt(textures: Phaser.Textures.TextureManager, anims: Phaser.Animations.AnimationManager): void {
  const { width: w, height: h, anchorX, anchorY, density } = RESIDENT_FRAME;
  for (const id of residentArtIds()) {
    const key = sourceKey(id);
    if (!textures.exists(key)) continue;
    const tex = textures.get(key);
    const img = tex.getSourceImage() as HTMLImageElement;
    if (img.width !== w * RESIDENT_POSES.length || img.height !== h) {
      console.warn(`[Warga] ${id}.png harus ${w * RESIDENT_POSES.length}×${h} piksel; gambar dilewati.`);
      continue;
    }
    RESIDENT_POSES.forEach((pose, i) => {
      if (!tex.has(pose)) tex.add(pose, 0, i * w, 0, w, h);
    });
    STILL_FRAMES.forEach((pose, n) => {
      registerAtlasSprite(textures, { key: residentArtKey(id, n), texture: key, frame: pose, width: w, height: h, anchorX, anchorY, scale: 1 / density, meta: {} });
    });
    for (const [name, a] of Object.entries(ANIMS)) {
      const k = animKey(`${residentArtPrefix(id)}${name}`);
      if (anims.exists(k)) continue;
      anims.create({ key: k, frames: a.frames.map((f, i) => ({ key, frame: f, duration: a.durations[i] })), repeat: a.loop ? -1 : 0 });
    }
  }
}

/** Awalan animasi warga (dipakai CharacterAnimator). */
export const residentArtPrefix = (id: string): string => `warga/${id}/`;

/** Warga ini punya gambar sendiri yang berhasil dimuat? */
export function hasResidentArt(id: string): boolean {
  return hasArt(residentArtKey(id));
}
