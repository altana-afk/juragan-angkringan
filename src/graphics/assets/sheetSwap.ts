import * as Phaser from 'phaser';
import { SEASON_SHEETS, type SeasonSheet } from '../../config/seasonThemes';
import { assetUrl } from '../../world/seasonSkin';
import { atlasTextureKey } from './AtlasLoader';

/**
 * Ganti gambar lembar sprite (atlas) sesuai tema season (0.27.1), mis. pelanggan bergaya hantu buatanmu.
 * Gambar baru harus berukuran sama dengan lembar asli (letak setiap frame sama), jadi semua sprite yang
 * sudah tampil langsung berganti tanpa memuat ulang dunia. Tema lain → gambar asli dikembalikan.
 */
const originals = new Map<string, CanvasImageSource>();
const shown = new Map<string, string | null>();
const images = new Map<string, Promise<HTMLImageElement>>();

function load(url: string): Promise<HTMLImageElement> {
  let p = images.get(url);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Gagal memuat ${url.slice(0, 80)}`));
      img.src = url;
    });
    images.set(url, p);
  }
  return p;
}

function upload(game: Phaser.Game, key: string, source: CanvasImageSource): void {
  const tex = game.textures.get(key);
  const src = tex?.source[0];
  if (!src) return;
  if (!originals.has(key)) originals.set(key, src.image as CanvasImageSource);
  const canvas = document.createElement('canvas');
  canvas.width = src.width;
  canvas.height = src.height;
  const c2d = canvas.getContext('2d');
  if (!c2d) return;
  c2d.imageSmoothingEnabled = false;
  c2d.drawImage(source, 0, 0, src.width, src.height);
  const renderer = game.renderer;
  if (renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer && src.glTexture) {
    renderer.canvasToTexture(canvas, src.glTexture, true, false);
  } else {
    (src as unknown as { image: CanvasImageSource }).image = canvas;
  }
}

/** Terapkan lembar sprite tema (kosong = semua asli). Aman dipanggil berulang. */
export async function applySheets(game: Phaser.Game, sheets: Partial<Record<SeasonSheet, string>>): Promise<void> {
  for (const sheet of SEASON_SHEETS) {
    const key = atlasTextureKey(sheet);
    if (!game.textures.exists(key)) continue;
    const want = sheets[sheet] ?? null;
    if ((shown.get(key) ?? null) === want) continue;
    shown.set(key, want);
    try {
      if (want) upload(game, key, await load(assetUrl(want)));
      else if (originals.has(key)) upload(game, key, originals.get(key)!);
    } catch (e) {
      shown.set(key, null);
      console.warn('[tema season]', e);
    }
  }
}
