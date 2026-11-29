import * as Phaser from 'phaser';
import type { ArtEntry, ArtMeta } from './art/types';
import type { GroundArt } from './art/ground';
import type { PixelCanvas } from './PixelCanvas';

/**
 * Registri semua tekstur dunia berdasarkan kunci (mis. "obj_cart_basic").
 *
 * Dua sumber:
 * - legacy: aset prosedural lama (kanvas per kunci, skala 1).
 * - atlas:  pixel art baru dari src/assets/atlas (frame di dalam atlas, digambar 2x → skala 1/2).
 * Sprite atlas dengan kunci yang sama menggantikan aset lama; kode gameplay tidak perlu tahu sumbernya.
 */
export type ArtSource = 'legacy' | 'atlas';

export interface ArtInfo {
  readonly key: string;
  /** Kunci tekstur Phaser (kunci aset sendiri untuk legacy, kunci atlas untuk aset baru). */
  readonly texture: string;
  /** Nama frame di dalam tekstur atlas (undefined = seluruh tekstur). */
  readonly frame?: string;
  /** Ukuran & jangkar dalam piksel tekstur. */
  readonly width: number;
  readonly height: number;
  readonly anchorX: number;
  readonly anchorY: number;
  /** Skala tampil di dunia (1 untuk legacy, 1/density untuk atlas). */
  readonly scale: number;
  readonly source: ArtSource;
  readonly meta: ArtMeta;
}

const artRegistry = new Map<string, ArtInfo>();

function putCanvas(textures: Phaser.Textures.TextureManager, key: string, canvas: PixelCanvas): void {
  if (textures.exists(key)) textures.remove(key);
  const texture = textures.createCanvas(key, canvas.width, canvas.height);
  if (!texture) throw new Error(`Gagal membuat tekstur "${key}"`);
  const ctx = texture.getContext();
  const imageData = ctx.createImageData(canvas.width, canvas.height);
  imageData.data.set(canvas.data);
  ctx.putImageData(imageData, 0, 0);
  texture.refresh();
}

/** Daftarkan aset prosedural lama ke Phaser + catat titik jangkar & metadata-nya. Dilewati bila kunci sudah diganti atlas. */
export function registerArt(textures: Phaser.Textures.TextureManager, entry: ArtEntry): void {
  if (artRegistry.get(entry.key)?.source === 'atlas') return;
  putCanvas(textures, entry.key, entry.art.canvas);
  artRegistry.set(entry.key, {
    key: entry.key,
    texture: entry.key,
    width: entry.art.canvas.width,
    height: entry.art.canvas.height,
    anchorX: entry.art.anchorX,
    anchorY: entry.art.anchorY,
    scale: 1,
    source: 'legacy',
    meta: entry.meta ?? {},
  });
}

/** Daftarkan sprite dari atlas pixel art. Tekstur lama dengan kunci yang sama dibuang dari memori. */
export function registerAtlasSprite(
  textures: Phaser.Textures.TextureManager,
  info: Omit<ArtInfo, 'source'>,
): void {
  const prev = artRegistry.get(info.key);
  if (prev?.source === 'legacy' && textures.exists(prev.texture) && prev.texture === info.key) textures.remove(prev.texture);
  artRegistry.set(info.key, { ...info, source: 'atlas' });
}

/** Lantai peta: kanvas legacy (skala 1) atau hasil panggang pixel art baru (density 2). */
export function registerGround(textures: Phaser.Textures.TextureManager, key: string, ground: GroundArt, density = 1): void {
  putCanvas(textures, key, ground.canvas);
  artRegistry.set(key, {
    key,
    texture: key,
    width: ground.canvas.width,
    height: ground.canvas.height,
    anchorX: ground.originX,
    anchorY: ground.originY,
    scale: 1 / density,
    source: density > 1 ? 'atlas' : 'legacy',
    meta: {},
  });
}

export function hasArt(key: string): boolean {
  return artRegistry.has(key);
}

export function getArtInfo(key: string): ArtInfo {
  const info = artRegistry.get(key);
  if (!info) throw new Error(`Aset "${key}" belum dibuat. Pastikan LoadingScene sudah berjalan.`);
  return info;
}

/** Tinggi tampil sprite di atas titik jangkarnya (unit dunia). */
export function artHeightAboveAnchor(key: string): number {
  const info = getArtInfo(key);
  return info.anchorY * info.scale;
}

/** Atur origin & skala game object agar titik jangkar aset berada di posisi (x, y)-nya. */
export function applyAnchor(object: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, key: string): void {
  const info = getArtInfo(key);
  object.setOrigin(info.anchorX / info.width, info.anchorY / info.height);
  object.setScale(info.scale);
}

/** Ganti gambar sebuah game object ke aset berkunci `key` (legacy atau atlas). */
export function setArt(object: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, key: string): void {
  const info = getArtInfo(key);
  object.setTexture(info.texture, info.frame);
  object.setOrigin(info.anchorX / info.width, info.anchorY / info.height);
  object.setScale(info.scale);
}

export function addArtImage(scene: Phaser.Scene, x: number, y: number, key: string): Phaser.GameObjects.Image {
  const info = getArtInfo(key);
  const img = scene.add.image(x, y, info.texture, info.frame);
  applyAnchor(img, key);
  return img;
}

export function addArtSprite(scene: Phaser.Scene, x: number, y: number, key: string): Phaser.GameObjects.Sprite {
  const info = getArtInfo(key);
  const spr = scene.add.sprite(x, y, info.texture, info.frame);
  applyAnchor(spr, key);
  return spr;
}

/** Referensi frame untuk animasi Phaser. */
export function artFrame(key: string): { key: string; frame?: string } {
  const info = getArtInfo(key);
  return info.frame === undefined ? { key: info.texture } : { key: info.texture, frame: info.frame };
}

/** Ringkasan sumber aset (untuk panel debug & laporan redesign). */
export function artSummary(): { legacy: string[]; atlas: string[] } {
  const legacy: string[] = [];
  const atlas: string[] = [];
  for (const info of artRegistry.values()) (info.source === 'atlas' ? atlas : legacy).push(info.key);
  return { legacy: legacy.sort(), atlas: atlas.sort() };
}
