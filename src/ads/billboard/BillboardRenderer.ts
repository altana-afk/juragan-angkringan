/**
 * BillboardRenderer: menggambar isi area iklan di atas sprite billboard (bingkai digambar WorldBuilder
 * sebagai objek peta biasa, jadi depth sorting & alas mengikuti sistem yang sudah ada).
 *
 * - Gambar datar (placeholder, atau materi iklan dari AdManager bila sudah siap) digeser per kolom
 *   (shear.ts) lalu dijadikan satu tekstur kanvas — berjalan sama di WebGL dan Canvas 2D, tanpa interpolasi.
 * - Tekstur dipakai bersama antar-billboard (kunci = sumber + arah + kualitas) dan dibuang saat tidak dipakai.
 * - Area iklan di luar kamera disembunyikan; porsi terlihat dicatat ke BillboardManager.
 * - Materi iklan hanya ditukar saat gambarnya sudah siap (tidak pernah kosong/gambar rusak); bila iklan
 *   tidak tersedia, kembali ke placeholder. Catatan render & keterlihatan masuk AdAnalytics (diagnostik).
 * - Tidak mengubah konfigurasi global Phaser.
 */
import type * as Phaser from 'phaser';
import { GRAPHICS } from '../../config/graphicsSettings';
import { getArtInfo, hasArt } from '../../graphics/TextureFactory';
import { tileToWorld } from '../../iso/IsoMath';
import { objectDepth } from '../../world/depth';
import { objectTextureKey, objectType } from '../../world/objectTypes';
import type { AdManager } from '../AdManager';
import { meetsVisibility, visibleRatio, type Box } from '../AdVisibility';
import type { BillboardManager, BillboardRecord } from './BillboardManager';
import { halveNearest, shearRgba, type AdSurface, type RgbaImage } from './shear';

/** Jeda antar-pemeriksaan kamera (ms). */
const CULL_INTERVAL = 200;
/** Area iklan digambar sedikit di atas bingkainya sendiri. */
const SURFACE_DEPTH_BIAS = 0.05;

interface Placed {
  readonly rec: BillboardRecord;
  readonly image: Phaser.GameObjects.Image;
  readonly rect: Box;
  readonly surface: AdSurface;
  readonly quality: 'full' | 'low';
  textureKey: string;
  /** Materi iklan yang sedang tampil (null = placeholder). */
  creativeId: string | null;
  visible: boolean;
}

/** Jumlah pemakai tiap tekstur area iklan (tekstur dibagi antar-billboard & antar-scene). */
const textureUsers = new Map<string, number>();

function acquire(key: string): void {
  textureUsers.set(key, (textureUsers.get(key) ?? 0) + 1);
}

function release(textures: Phaser.Textures.TextureManager, key: string): void {
  const n = (textureUsers.get(key) ?? 0) - 1;
  if (n > 0) {
    textureUsers.set(key, n);
    return;
  }
  textureUsers.delete(key);
  if (textures.exists(key)) textures.remove(key);
}

/** Baca piksel sumber (frame atlas) ke buffer RGBA. */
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

/** Buat (atau pakai ulang) tekstur area iklan dari placeholder atlas. */
function surfaceTexture(textures: Phaser.Textures.TextureManager, sourceKey: string, surface: AdSurface, quality: 'full' | 'low'): string | null {
  const key = `bbad:${sourceKey}:${surface.skew}:${quality}`;
  if (textures.exists(key)) return key;
  const src = readArtPixels(textures, sourceKey);
  return src ? imageTexture(textures, key, src, surface, quality) : null;
}

/** Tekstur dari gambar RGBA ukuran area iklan (placeholder atau materi iklan yang sudah diperkecil). */
function imageTexture(textures: Phaser.Textures.TextureManager, key: string, src: RgbaImage, surface: AdSurface, quality: 'full' | 'low'): string | null {
  if (textures.exists(key)) return key;
  if (src.width !== surface.w || src.height !== surface.h) {
    console.warn(`[Billboard] gambar ${src.width}×${src.height} tidak cocok dengan area iklan ${surface.w}×${surface.h}`);
    return null;
  }
  let out = shearRgba(src, surface.skew);
  if (quality === 'low') out = halveNearest(out);
  const tex = textures.createCanvas(key, out.width, out.height);
  if (!tex) return null;
  const ctx = tex.getContext();
  const data = ctx.createImageData(out.width, out.height);
  data.data.set(out.data);
  ctx.putImageData(data, 0, 0);
  tex.refresh();
  return key;
}

export class BillboardRenderer {
  private placed: Placed[] = [];
  private nextCull = 0;
  private lastCull = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    readonly manager: BillboardManager,
    private readonly ads: AdManager | null = null,
  ) {
    for (const rec of manager.list()) this.place(rec);
    const enabled = manager.list().filter((r) => r.ad.enabled);
    ads?.setNeededSlots(enabled.map((r) => r.ad.slot));
    if (enabled[0]) ads?.reportPlacements(enabled[0].mapId, enabled.map((r) => r.id));
  }

  private place(rec: BillboardRecord): void {
    const frameKey = objectTextureKey(rec.type, rec.variant);
    if (!hasArt(frameKey) || !hasArt(rec.placeholder)) return; // atlas gagal dimuat: billboard tampil tanpa isi
    const art = getArtInfo(frameKey);
    const surface = art.meta.adSurface;
    if (!surface) return;
    const quality = this.manager.effectiveQuality(rec.id, GRAPHICS.lowPower);
    const textureKey = surfaceTexture(this.scene.textures, rec.placeholder, surface, quality);
    if (!textureKey) return;
    acquire(textureKey);
    const pos = tileToWorld(rec.x, rec.y);
    const x = pos.x + surface.x * art.scale;
    const y = pos.y + surface.y * art.scale;
    const pixel = quality === 'low' ? art.scale * 2 : art.scale;
    const image = this.scene.add
      .image(x, y, textureKey)
      .setOrigin(0, 0)
      .setScale(pixel)
      .setDepth(objectDepth(objectType(rec.type), rec.x, rec.y) + SURFACE_DEPTH_BIAS);
    this.placed.push({ rec, image, textureKey, surface, quality, creativeId: null, visible: false, rect: { x, y, width: image.displayWidth, height: image.displayHeight } });
  }

  /** Panggil dari update() scene. Ringan: pemeriksaan kamera & rotasi dibatasi 5× per detik. */
  update(camera: Phaser.Cameras.Scene2D.Camera, time: number): void {
    if (time < this.nextCull) return;
    const dt = this.lastCull ? Math.min(1000, time - this.lastCull) : 0;
    this.lastCull = time;
    this.nextCull = time + CULL_INTERVAL;
    const view = camera.worldView;
    const pageVisible = typeof document === 'undefined' || document.visibilityState !== 'hidden';
    for (const p of this.placed) {
      const ratio = visibleRatio(p.rect, view);
      this.manager.setVisibleRatio(p.rec.id, ratio);
      p.visible = ratio > 0;
      p.image.setVisible(p.visible);
      if (!this.ads) continue;
      try {
        this.syncCreative(p, time);
        const flags = { offline: this.ads.isOffline(), demo: this.ads.isDemo() };
        this.ads.analytics.visibility(p.rec.id, pageVisible && meetsVisibility(ratio, p.rec.ad.visibility.minRatio), dt, Date.now(), flags);
      } catch (err) {
        console.warn('[Billboard] iklan dilewati', err); // kegagalan iklan tidak boleh mengganggu permainan
      }
    }
  }

  /** Tukar isi area iklan ke materi pilihan AdRotation (hanya bila gambarnya sudah siap). */
  private syncCreative(p: Placed, _time: number): void {
    const ads = this.ads as AdManager;
    const pick = ads.pick({ id: p.rec.id, mapId: p.rec.mapId, slot: p.rec.ad.slot, enabled: p.rec.ad.enabled, surface: p.rec.surface });
    const want = pick?.creativeId ?? null;
    if (want === p.creativeId) return;
    if (!p.visible && p.creativeId !== null && want !== null) return; // di luar kamera: tunda pergantian
    const textures = this.scene.textures;
    const key = pick
      ? imageTexture(textures, `bbad:cr:${pick.creativeId}:${p.surface.w}x${p.surface.h}:${p.surface.skew}:${p.quality}`, pick.image, p.surface, p.quality)
      : surfaceTexture(textures, p.rec.placeholder, p.surface, p.quality);
    if (!key) return;
    acquire(key);
    p.image.setTexture(key);
    release(textures, p.textureKey);
    p.textureKey = key;
    p.creativeId = want;
    ads.analytics.rendered(p.rec.id, p.rec.mapId, want, Date.now(), { offline: ads.isOffline(), demo: ads.isDemo() });
  }

  /** Isi tiap billboard saat ini (debug & test): materi iklan atau null = placeholder. */
  states(): { id: string; creativeId: string | null; visible: boolean }[] {
    return this.placed.map((p) => ({ id: p.rec.id, creativeId: p.creativeId, visible: p.visible }));
  }

  /** Jumlah area iklan yang sedang digambar (untuk panel debug & test). */
  count(): number {
    return this.placed.length;
  }

  destroy(): void {
    for (const p of this.placed) {
      p.image.destroy();
      release(this.scene.textures, p.textureKey);
    }
    this.placed = [];
  }
}
