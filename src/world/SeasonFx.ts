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
  /** Indeks warna di palet partikel. */
  tone: number;
}

type Shape = 'dot' | 'glow' | 'ellipse' | 'line' | 'ring' | 'rect' | 'star' | 'lantern';

interface ParticleDef {
  count: number;
  colors: readonly number[];
  alpha: number;
  size: [number, number];
  vx: [number, number];
  vy: [number, number];
  shape: Shape;
  /** Goyang ke samping (daun, salju, kelopak, konfeti). */
  sway?: number;
  /** Berkedip/berdenyut (kunang-kunang, bintang, kilau). */
  pulse?: boolean;
  /** Ukuran dalam piksel layar (kabut) atau piksel dunia. */
  screen?: boolean;
  /** Hanya di bagian atas layar (bintang). */
  top?: number;
}

/** Bentuk & gerak tiap jenis partikel (tanpa gambar: digambar langsung). */
const PARTICLES: Record<Exclude<SeasonParticles, 'none'>, ParticleDef> = {
  fog: { count: 16, colors: [0xd6dde6], alpha: 0.09, size: [60, 140], vx: [0.006, 0.018], vy: [-0.002, 0.002], shape: 'dot', screen: true },
  fireflies: { count: 40, colors: [0xd9ff7a, 0xfff38a], alpha: 0.85, size: [1.2, 2.2], vx: [-0.02, 0.02], vy: [-0.02, 0.02], shape: 'glow', pulse: true, sway: 0.01 },
  embers: { count: 50, colors: [0xff8a3d, 0xffc24a, 0xff5a2a], alpha: 0.8, size: [1, 2], vx: [-0.01, 0.01], vy: [-0.08, -0.03], shape: 'dot', sway: 0.004 },
  snow: { count: 90, colors: [0xffffff, 0xe6f2ff], alpha: 0.8, size: [1, 2.4], vx: [-0.01, 0.01], vy: [0.03, 0.08], shape: 'dot', sway: 0.004 },
  petals: { count: 45, colors: [0xffb3cf, 0xffd1e3, 0xff8fb8], alpha: 0.85, size: [2.5, 4], vx: [-0.03, 0.01], vy: [0.03, 0.06], shape: 'ellipse', sway: 0.006 },
  wisps: { count: 22, colors: [0xbfe8ff, 0xc8ffe6], alpha: 0.75, size: [3, 5.5], vx: [-0.01, 0.01], vy: [-0.015, -0.004], shape: 'glow', pulse: true, sway: 0.004 },
  rain: { count: 140, colors: [0xcfe0ff], alpha: 0.45, size: [8, 16], vx: [-0.18, -0.14], vy: [0.9, 1.5], shape: 'line' },
  leaves: { count: 40, colors: [0xe07b2a, 0xc9461f, 0xe8b23a, 0x9a5a2a], alpha: 0.9, size: [3.5, 6], vx: [-0.04, -0.01], vy: [0.03, 0.06], shape: 'ellipse', sway: 0.012 },
  stars: { count: 70, colors: [0xffffff, 0xfff3c4, 0xcfe4ff], alpha: 0.9, size: [0.6, 1.6], vx: [0, 0], vy: [0, 0], shape: 'star', pulse: true, top: 0.55 },
  bubbles: { count: 35, colors: [0xbfefff, 0x9fe3ff], alpha: 0.6, size: [3, 7], vx: [-0.005, 0.005], vy: [-0.07, -0.03], shape: 'ring', sway: 0.006 },
  confetti: { count: 80, colors: [0xff4d4d, 0xffd84d, 0x4dd2ff, 0x7dff8a, 0xff8ae0, 0xffffff], alpha: 0.95, size: [2.5, 4.5], vx: [-0.02, 0.02], vy: [0.06, 0.12], shape: 'rect', sway: 0.01 },
  sparkles: { count: 45, colors: [0xffe58a, 0xffffff], alpha: 0.95, size: [2, 3.5], vx: [-0.004, 0.004], vy: [-0.006, 0.006], shape: 'star', pulse: true },
  lanterns: { count: 16, colors: [0xff9a3c, 0xffc14d, 0xff6a3c], alpha: 0.9, size: [5, 8], vx: [-0.006, 0.006], vy: [-0.025, -0.012], shape: 'lantern', sway: 0.003, pulse: true },
  ash: { count: 60, colors: [0x9a9a9a, 0x6e6e6e, 0xbdbdbd], alpha: 0.6, size: [0.8, 1.8], vx: [-0.015, 0.01], vy: [0.015, 0.035], shape: 'dot', sway: 0.006 },
  dust: { count: 50, colors: [0xffe9c4, 0xfff6e0], alpha: 0.45, size: [0.6, 1.4], vx: [0.004, 0.015], vy: [-0.004, 0.004], shape: 'dot', pulse: true, sway: 0.003 },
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
  private destroyed = false;
  /**
   * Kamera disimpan saat dibuat. Saat scene ditutup (kembali ke menu, pindah lokasi), Phaser mematikan kamera
   * LEBIH DULU daripada handler SHUTDOWN kita (scene.cameras.main sudah undefined), jadi jangan pernah membaca
   * scene.cameras di destroy().
   */
  private readonly cam: Phaser.Cameras.Scene2D.Camera;

  constructor(private readonly scene: Phaser.Scene) {
    this.cam = scene.cameras.main;
    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(1e9 - 1);
    this.refresh();
  }

  private get fx(): Phaser.GameObjects.Components.FX | null {
    return (this.cam as unknown as { postFX?: Phaser.GameObjects.Components.FX } | undefined)?.postFX ?? null;
  }

  refresh(): void {
    if (this.destroyed) return;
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
      // Gambar selesai dimuat setelah scene ditutup / tema berganti: abaikan.
      if (this.destroyed || this.backdropPath !== path || !this.scene.sys?.isActive()) return;
      this.backdrop = this.scene.add.image(0, 0, key).setScrollFactor(0).setDepth(-1e9).setOrigin(0.5);
    };
    if (this.scene.textures.exists(key)) place();
    else {
      const img = new Image();
      img.onload = () => {
        if (this.destroyed) return;
        if (!this.scene.textures.exists(key)) this.scene.textures.addImage(key, img);
        place();
      };
      img.onerror = () => console.warn('[tema season] latar gagal dimuat:', path.slice(0, 80));
      img.src = assetUrl(path);
    }
  }

  private setGrade(g: { brightness?: number; saturation?: number; contrast?: number; hue?: number } | null): void {
    const fx = this.fx;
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
    for (let i = 0; i < p.count; i++) this.bits.push({ u: Math.random(), v: Math.random() * (p.top ?? 1), vx: rand(...p.vx), vy: rand(...p.vy), size: rand(...p.size), phase: Math.random() * 10, tone: Math.floor(Math.random() * p.colors.length) });
  }

  update(deltaMs: number, cam: Phaser.Cameras.Scene2D.Camera | undefined): void {
    if (this.destroyed || !cam) return;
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
    if (p.shape === 'line') g.lineStyle(1 / z, p.colors[0]!, p.alpha).beginPath();
    for (let i = 0; i < active && i < this.bits.length; i++) {
      const b = this.bits[i]!;
      const sway = p.sway ? Math.sin(this.time * 0.002 + b.phase) * p.sway : 0;
      b.u += (b.vx + sway) * dt;
      b.v += b.vy * dt;
      if (b.u < -0.1) b.u += 1.2;
      if (b.u > 1.1) b.u -= 1.2;
      if (b.v < -0.1) b.v += 1.2;
      if (b.v > 1.1) b.v -= 1.2;
      const x = x0 + b.u * vw;
      const y = y0 + b.v * vh;
      const color = p.colors[b.tone] ?? p.colors[0]!;
      const pulse = p.pulse ? 0.3 + 0.7 * Math.abs(Math.sin(this.time * 0.0015 + b.phase)) : 1;
      const r = p.screen ? b.size : b.size / z;
      const a = p.alpha * pulse;
      switch (p.shape) {
        case 'line':
          g.moveTo(x, y);
          g.lineTo(x - r * 0.25, y + r);
          break;
        case 'glow':
          g.fillStyle(color, a * 0.25);
          g.fillCircle(x, y, r * 3);
          g.fillStyle(color, a);
          g.fillCircle(x, y, r);
          break;
        case 'ellipse': {
          const spin = Math.abs(Math.sin(this.time * 0.003 + b.phase));
          g.fillStyle(color, a);
          g.fillEllipse(x, y, r * 2, r * (0.4 + spin * 0.8));
          break;
        }
        case 'ring':
          g.lineStyle(Math.max(0.6, r * 0.3), color, a);
          g.strokeCircle(x, y, r);
          g.fillStyle(0xffffff, a * 0.6);
          g.fillCircle(x - r * 0.35, y - r * 0.35, r * 0.25);
          break;
        case 'rect': {
          const flip = Math.abs(Math.cos(this.time * 0.006 + b.phase));
          g.fillStyle(color, a);
          g.fillRect(x - r, y - r * 0.5 * flip, r * 2, Math.max(0.4 / z, r * flip));
          break;
        }
        case 'star':
          g.fillStyle(color, a);
          g.fillRect(x - r * 2, y - r * 0.3, r * 4, r * 0.6);
          g.fillRect(x - r * 0.3, y - r * 2, r * 0.6, r * 4);
          g.fillCircle(x, y, r * 0.6);
          break;
        case 'lantern':
          g.fillStyle(color, a * 0.22);
          g.fillCircle(x, y, r * 3.2);
          g.fillStyle(color, a);
          g.fillRoundedRect(x - r * 0.7, y - r, r * 1.4, r * 2, r * 0.4);
          g.fillStyle(0x3a1a08, a);
          g.fillRect(x - r * 0.75, y - r * 1.05, r * 1.5, r * 0.25);
          break;
        default:
          g.fillStyle(color, a);
          g.fillCircle(x, y, r);
      }
    }
    if (p.shape === 'line') g.strokePath();
  }

  /** Aman dipanggil kapan saja (juga berkali-kali, dan setelah kamera scene dimatikan). */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    try {
      const fx = this.fx;
      if (this.grade && fx) fx.remove(this.grade as unknown as Phaser.FX.Controller);
    } catch {
      // Kamera sudah dibongkar Phaser: efeknya ikut hilang bersama kamera.
    }
    this.grade = null;
    this.bits = [];
    this.gfx.destroy();
    this.backdrop?.destroy();
    this.backdrop = null;
  }
}
