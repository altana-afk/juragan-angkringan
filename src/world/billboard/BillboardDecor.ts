/**
 * BillboardDecor: menempelkan poster dekoratif di muka billboard. Bingkai billboard digambar WorldBuilder
 * sebagai objek peta biasa; di sini hanya poster yang digeser per kolom (shear.ts) agar pas dengan bidang
 * isometrik, lalu dijadikan tekstur kanvas sekali saja. Statis: tidak ada pembaruan per frame.
 */
import type * as Phaser from 'phaser';
import { GRAPHICS } from '../../config/graphicsSettings';
import { getArtInfo, hasArt } from '../../graphics/TextureFactory';
import { tileToWorld } from '../../iso/IsoMath';
import { objectDepth } from '../depth';
import { activeObjects, type MapData } from '../MapData';
import { objectTextureKey, objectType } from '../objectTypes';
import { billboardInfo, isBillboardType } from './billboardTypes';
import { posterFor } from './posters';
import { halveNearest, shearRgba, type AdSurface, type RgbaImage } from './shear';

/** Poster digambar sedikit di atas bingkainya sendiri. */
const SURFACE_DEPTH_BIAS = 0.05;

/** Jumlah pemakai tiap tekstur poster (dibagi antar-billboard & antar-scene). */
const textureUsers = new Map<string, number>();

function release(textures: Phaser.Textures.TextureManager, key: string): void {
  const n = (textureUsers.get(key) ?? 0) - 1;
  if (n > 0) {
    textureUsers.set(key, n);
    return;
  }
  textureUsers.delete(key);
  if (textures.exists(key)) textures.remove(key);
}

function readArtPixels(textures: Phaser.Textures.TextureManager, artKey: string): RgbaImage | null {
  const info = getArtInfo(artKey);
  const frame = textures.getFrame(info.texture, info.frame);
  if (!frame) return null;
  const canvas = document.createElement('canvas');
  canvas.width = frame.cutWidth;
  canvas.height = frame.cutHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, 0, 0, frame.cutWidth, frame.cutHeight);
  const img = ctx.getImageData(0, 0, frame.cutWidth, frame.cutHeight);
  return { width: img.width, height: img.height, data: img.data };
}

function posterTexture(textures: Phaser.Textures.TextureManager, posterKey: string, surface: AdSurface, low: boolean): string | null {
  const key = `bbposter:${posterKey}:${surface.skew}:${low ? 'low' : 'full'}`;
  if (textures.exists(key)) return key;
  const src = readArtPixels(textures, posterKey);
  if (!src || src.width !== surface.w || src.height !== surface.h) return null;
  let out = shearRgba(src, surface.skew);
  if (low) out = halveNearest(out);
  const tex = textures.createCanvas(key, out.width, out.height);
  if (!tex) return null;
  const ctx = tex.getContext();
  const data = ctx.createImageData(out.width, out.height);
  data.data.set(out.data);
  ctx.putImageData(data, 0, 0);
  tex.refresh();
  return key;
}

export class BillboardDecor {
  private images: { image: Phaser.GameObjects.Image; key: string }[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    map: MapData,
    owned: readonly string[] = [],
  ) {
    for (const o of activeObjects(map.objects, owned)) {
      if (!isBillboardType(o.type)) continue;
      const frameKey = objectTextureKey(o.type, o.variant);
      const poster = posterFor(o.id, billboardInfo(o.type).surface);
      if (!hasArt(frameKey) || !hasArt(poster)) continue; // atlas gagal dimuat: billboard tampil tanpa poster
      const art = getArtInfo(frameKey);
      const surface = art.meta.adSurface;
      if (!surface) continue;
      const key = posterTexture(scene.textures, poster, surface, GRAPHICS.lowPower);
      if (!key) continue;
      textureUsers.set(key, (textureUsers.get(key) ?? 0) + 1);
      const pos = tileToWorld(o.x, o.y);
      const image = scene.add
        .image(pos.x + surface.x * art.scale, pos.y + surface.y * art.scale, key)
        .setOrigin(0, 0)
        .setScale(GRAPHICS.lowPower ? art.scale * 2 : art.scale)
        .setDepth(objectDepth(objectType(o.type), o.x, o.y) + SURFACE_DEPTH_BIAS);
      this.images.push({ image, key });
    }
  }

  /** Jumlah poster yang digambar (untuk test). */
  count(): number {
    return this.images.length;
  }

  destroy(): void {
    for (const p of this.images) {
      p.image.destroy();
      release(this.scene.textures, p.key);
    }
    this.images = [];
  }
}
