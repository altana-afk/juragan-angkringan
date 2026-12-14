/**
 * Memuat atlas pixel art (src/assets/atlas) ke Phaser: frame, sprite berkunci, animasi, dan lantai peta.
 * Atlas yang belum ada atau rusak tidak menghentikan game: aset lama tetap dipakai sebagai cadangan.
 */
import type * as Phaser from 'phaser';
import type { MapData } from '../../world/MapData';
import { bakeGroundHd, GROUND_DENSITY, type TileSheet } from '../art/groundHd';
import { registerAtlasSprite, registerGround } from '../TextureFactory';
import { frameDurations, validateAtlas, type AtlasDoc, type AtlasLight } from './atlas';
import type { ArtMeta } from '../art/types';

const DOCS = import.meta.glob<unknown>('../../assets/atlas/*.json', { eager: true, import: 'default' });
const URLS = import.meta.glob<string>('../../assets/atlas/*.png', { eager: true, query: '?url', import: 'default' });

const textureKey = (group: string): string => `atlas_${group}`;
/** Kunci tekstur Phaser untuk satu lembar atlas (dipakai penukar lembar tema season). */
export const atlasTextureKey = textureKey;
/** Kunci animasi Phaser untuk nama animasi atlas (mis. "customers/ojol_0/walk_se"). */
export const animKey = (name: string): string => `a:${name}`;

const atlases = new Map<string, AtlasDoc>();
const problems: string[] = [];

function loadDocs(): void {
  if (atlases.size || problems.length) return;
  for (const [path, raw] of Object.entries(DOCS)) {
    try {
      const doc = validateAtlas(raw);
      atlases.set(doc.group, doc);
    } catch (err) {
      problems.push(`${path}: ${(err as Error).message}`);
    }
  }
}

/** Antrikan gambar atlas (panggil di preload()). */
export function queueAtlases(load: Phaser.Loader.LoaderPlugin): void {
  loadDocs();
  for (const doc of atlases.values()) {
    const url = Object.entries(URLS).find(([p]) => p.endsWith(`/${doc.image}`))?.[1];
    if (url) load.image(textureKey(doc.group), url);
    else problems.push(`Gambar ${doc.image} tidak ditemukan`);
  }
}

function hexColor(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

function toMeta(meta: AtlasDoc['sprites'][string]['meta']): ArtMeta {
  if (!meta) return {};
  return {
    ...(meta.lights ? { lights: meta.lights.map((l: AtlasLight) => ({ ...l, color: hexColor(l.color) })) } : {}),
    ...(meta.smoke ? { smoke: meta.smoke } : {}),
    ...(meta.cableAnchors ? { cableAnchors: meta.cableAnchors } : {}),
    ...(meta.adSurface ? { adSurface: meta.adSurface } : {}),
  };
}

/**
 * Daftarkan frame, sprite, dan animasi atlas. Dipanggil setelah aset lama dibuat:
 * sprite atlas dengan kunci yang sama menggantikan aset lama.
 */
export function registerAtlases(textures: Phaser.Textures.TextureManager, anims: Phaser.Animations.AnimationManager): void {
  loadDocs();
  for (const doc of atlases.values()) {
    const key = textureKey(doc.group);
    if (!textures.exists(key)) {
      problems.push(`Atlas ${doc.group} gagal dimuat; aset lama dipakai`);
      continue;
    }
    const tex = textures.get(key);
    for (const [name, [x, y, w, h]] of Object.entries(doc.frames)) if (!tex.has(name)) tex.add(name, 0, x, y, w, h);
    const scale = 1 / doc.density;
    for (const [spriteKey, s] of Object.entries(doc.sprites)) {
      const [, , w, h] = doc.frames[s.frame] as readonly [number, number, number, number];
      registerAtlasSprite(textures, { key: spriteKey, texture: key, frame: s.frame, width: w, height: h, anchorX: s.anchor[0], anchorY: s.anchor[1], scale, meta: toMeta(s.meta) });
    }
    for (const [name, a] of Object.entries(doc.animations)) {
      const k = animKey(name);
      if (anims.exists(k)) continue;
      const durations = frameDurations(a);
      anims.create({ key: k, frames: a.frames.map((f, i) => ({ key, frame: f, duration: durations[i] })), repeat: a.loop ? -1 : 0 });
    }
  }
}

export function hasAtlasAnim(anims: Phaser.Animations.AnimationManager, name: string): boolean {
  return anims.exists(animKey(name));
}

/** Panggang lantai peta dari ubin pixel art. Mengembalikan false jika atlas tanah tidak tersedia (pakai lantai lama). */
export function bakeAtlasGround(textures: Phaser.Textures.TextureManager, groundKey: string, map: MapData): boolean {
  loadDocs();
  const doc = atlases.get('terrain');
  const key = textureKey('terrain');
  if (!doc?.terrain || !textures.exists(key)) return false;
  const img = textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.drawImage(img, 0, 0);
  const sheet: TileSheet = { width: img.width, data: ctx.getImageData(0, 0, img.width, img.height).data, frames: doc.frames, terrain: doc.terrain };
  try {
    registerGround(textures, groundKey, bakeGroundHd(map, sheet), GROUND_DENSITY);
    return true;
  } catch (err) {
    problems.push(`Lantai ${map.id}: ${(err as Error).message}`);
    return false;
  }
}

/** Masalah pemuatan atlas (ditampilkan di panel debug). */
export function atlasProblems(): readonly string[] {
  return problems;
}
