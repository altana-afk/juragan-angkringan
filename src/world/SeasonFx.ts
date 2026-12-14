import * as Phaser from 'phaser';
import { GRAPHICS } from '../config/graphicsSettings';
import { MOTION } from '../config/motionSettings';
import type { SeasonParticles } from '../config/seasonThemes';
import { assetUrl, clamp, hexToNumber, worldSkin, worldSkinVersion } from './seasonSkin';

interface Bit {
  u: number;
  v: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

/** Bentuk & gerak tiap jenis partikel (tanpa gambar: digambar langsung). */
const PARTICLES: Record<Exclude<SeasonParticles, 'none'>, { count: number; color: number; alpha: number; size: [number, number]; vx: [number, number]; vy: [number, number] }> = {
  fog: { count: 16, color: 0xd6dde6, alpha: 0.09, size: [60, 140], vx: [0.006, 0.018], vy: [-0.002, 0.002] },
  fireflies: { count: 40, color: 0xd9ff7a, alpha: 0.85, size: [1.2, 2.2], vx: [-0.02, 0.02], vy: [-0.02, 0.02] },
  embers: { count: 50, color: 0xff8a3d, alpha: 0.8, size: [1, 2], vx: [-0.01, 0.01], vy: [-0.08, -0.03] },
  snow: { count: 90, color: 0xffffff, alpha: 0.8, size: [1, 2.4], vx: [-0.01, 0.01], vy: [0.03, 0.08] },
  petals: { count: 45, color: 0xffb3cf, alpha: 0.85, size: [1.5, 3], vx: [-0.03, 0.01], vy: [0.03, 0.06] },
  wisps: { count: 22, color: 0xbfe8ff, alpha: 0.75, size: [3, 5.5], vx: [-0.01, 0.01], vy: [-0.015, -0.004] },
  rain: { count: 140, color: 0xcfe0ff, alpha: 0.45, size: [8, 16], vx: [-0.18, -0.14], vy: [0.9, 1.5] },
};

const rand = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);

/**
 * Efek dunia tema season (0.27.1): gambar latar di belakang peta, warna dunia (color grade), lapisan warna,
 * dan partikel layar. Mengikuti tema aktif; berganti saat `refresh()` dipanggil (event theme:changed).
 */
export class SeasonFx {
  private readonly gfx: Phaser.GameObjects.Graphics;
  private backdrop: Phaser.GameObjects.Image | null = null;
  private backdropPath: string | null = null;
  private grade: Phaser.FX.ColorMatrix | null = null;
  private bits: Bit[] = [];
  private kind: SeasonParticles = 'none';
  private applied = -1;
  private time = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(1e9 - 1);
    this.refresh();
  }

  refresh(): void {
    if (this.applied === worldSkinVersion()) return;
    this.applied = worldSkinVersion();
    const w = worldSkin();
    this.setBackdrop(w?.backdrop ?? null);
    this.setGrade(w?.grade ?? null);
    this.setParticles(w?.particles ?? 'none');
    if (!w?.overlay && this.kind === 'none') this.gfx.clear();
  }

  private setBackdrop(path: string | null): void {
    if (path === this.backdropPath) return;
    this.backdropPath = path;
    this.backdrop?.destroy();
    this.backdrop = null;
    if (!path) return;
    const key = `season-backdrop:${path.length > 200 ? path.slice(0, 64) + path.length : path}`;
    const place = (): void => {
      if (this.backdropPath !== path || !this.scene.sys.isActive()) return;
      this.backdrop = this.scene.add.image(0, 0, key).setScrollFactor(0).setDepth(-1e9).setOrigin(0.5);
    };
    if (this.scene.textures.exists(key)) place();
    else {
      const img = new Image();
      img.onload = () => {
        if (!this.scene.textures.exists(key)) this.scene.textures.addImage(key, img);
        place();
      };
      img.src = assetUrl(path);
    }
  }

  private setGrade(g: { brightness?: number; saturation?: number; contrast?: number; hue?: number } | null): void {
    const cam = this.scene.cameras.main;
    const fx = (cam as unknown as { postFX?: Phaser.GameObjects.Components.FX }).postFX;
    if (this.grade && fx) fx.remove(this.grade as unknown as Phaser.FX.Controller);
    this.grade = null;
    if (!g || !fx || this.scene.sys.game.renderer.type !== Phaser.WEBGL) return;
    const cm = fx.addColorMatrix();
    cm.brightness(1 + clamp(g.brightness ?? 0, -1, 1) * 0.6, true);
    cm.saturate(clamp(g.saturation ?? 0, -1, 1), true);
    cm.contrast(clamp(g.contrast ?? 0, -1, 1) * 0.6, true);
    if (g.hue) cm.hue(clamp(g.hue, -180, 180), true);
    this.grade = cm;
  }

  private setParticles(kind: SeasonParticles): void {
    this.kind = kind;
    this.bits = [];
    if (kind === 'none') return;
    const p = PARTICLES[kind];
    for (let i = 0; i < p.count; i++) this.bits.push({ u: Math.random(), v: Math.random(), vx: rand(...p.vx), vy: rand(...p.vy), size: rand(...p.size), phase: Math.random() * 10 });
  }

  update(deltaMs: number, cam: Phaser.Cameras.Scene2D.Camera): void {
    this.refresh();
    const w = worldSkin();
    const z = cam.zoom;
    const vw = cam.width / z;
    const vh = cam.height / z;
    const cx = cam.width * cam.originX;
    const cy = cam.height * cam.originY;
    if (this.backdrop) {
      // Selalu menutup layar (seperti background-size: cover).
      const s = Math.max(vw / this.backdrop.width, vh / this.backdrop.height);
      this.backdrop.setPosition(cx, cy).setScale(s);
    }
    const overlay = w?.overlay;
    if (!overlay && this.kind === 'none') return;
    const g = this.gfx;
    g.clear();
    const x0 = cx - vw / 2;
    const y0 = cy - vh / 2;
    if (overlay) {
      g.fillStyle(hexToNumber(overlay.color), clamp(overlay.alpha, 0, 0.6));
      g.fillRect(x0, y0, vw, vh);
    }
    if (this.kind === 'none') return;
    this.time += deltaMs;
    const p = PARTICLES[this.kind];
    const dt = Math.min(0.05, deltaMs / 1000);
    const active = Math.max(4, Math.round((GRAPHICS.lowPower ? p.count / 2 : p.count) * MOTION.profile.particles));
    if (this.kind === 'rain') g.lineStyle(1 / z, p.color, p.alpha).beginPath();
    for (let i = 0; i < active && i < this.bits.length; i++) {
      const b = this.bits[i]!;
      const sway = this.kind === 'petals' || this.kind === 'snow' ? Math.sin(this.time * 0.002 + b.phase) * 0.004 : 0;
      const wander = this.kind === 'fireflies' ? Math.sin(this.time * 0.001 + b.phase) * 0.01 : 0;
      b.u += (b.vx + sway + wander) * dt;
      b.v += b.vy * dt;
      if (b.u < -0.1) b.u += 1.2;
      if (b.u > 1.1) b.u -= 1.2;
      if (b.v < -0.1) b.v += 1.2;
      if (b.v > 1.1) b.v -= 1.2;
      const x = x0 + b.u * vw;
      const y = y0 + b.v * vh;
      if (this.kind === 'rain') {
        const len = b.size / z;
        g.moveTo(x, y);
        g.lineTo(x - len * 0.25, y + len);
        continue;
      }
      const pulse = this.kind === 'fireflies' || this.kind === 'wisps' ? 0.35 + 0.65 * Math.abs(Math.sin(this.time * 0.0015 + b.phase)) : 1;
      const r = (this.kind === 'fog' ? b.size : b.size) / (this.kind === 'fog' ? 1 : z);
      if (this.kind === 'wisps' || this.kind === 'fireflies') {
        g.fillStyle(p.color, p.alpha * pulse * 0.25);
        g.fillCircle(x, y, r * 3);
      }
      g.fillStyle(p.color, p.alpha * pulse);
      if (this.kind === 'petals') g.fillEllipse(x, y, r * 2, r);
      else g.fillCircle(x, y, r);
    }
    if (this.kind === 'rain') g.strokePath();
  }

  destroy(): void {
    const fx = (this.scene.cameras.main as unknown as { postFX?: Phaser.GameObjects.Components.FX }).postFX;
    if (this.grade && fx) fx.remove(this.grade as unknown as Phaser.FX.Controller);
    this.gfx.destroy();
    this.backdrop?.destroy();
  }
}
