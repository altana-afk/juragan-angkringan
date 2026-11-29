import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MOTION, MOTION_PROFILES, parseMotion, resolveMotion } from '../src/config/motionSettings';
import { CATALOG } from '../src/data/catalog';
import { flickerFactor } from '../src/world/flicker';

describe('pengaturan Animasi', () => {
  it('mode tersimpan dibaca aman; "Ikuti perangkat" mengikuti prefers-reduced-motion', () => {
    expect(parseMotion('kurangi')).toBe('kurangi');
    expect(parseMotion('aneh')).toBe('auto');
    expect(parseMotion(null)).toBe('auto');
    expect(resolveMotion('auto', true)).toBe('kurangi');
    expect(resolveMotion('auto', false)).toBe('normal');
    expect(resolveMotion('minimal', true)).toBe('minimal');
  });

  it('kurangi gerak: efek ≤ 25%, tanpa kedip, tanpa gelembung naik-turun, kamera langsung, penjual & kucing tenang', () => {
    const p = MOTION_PROFILES.kurangi;
    expect(p.particles).toBeLessThanOrEqual(0.25);
    expect(p).toMatchObject({ flicker: false, bob: false, cameraTween: false, calmLife: true });
    expect(MOTION_PROFILES.normal).toMatchObject({ particles: 1, flicker: true, bob: true, cameraTween: true, calmLife: false });
  });

  it('lampu tidak berkedip di mode kurangi gerak', () => {
    const light = { flicker: 0.3, seed: 7 };
    const prev = MOTION.active;
    MOTION.active = 'normal';
    const values = new Set([0, 130, 260, 390, 520].map((t) => flickerFactor(light, t).toFixed(3)));
    expect(values.size).toBeGreaterThan(1);
    MOTION.active = 'kurangi';
    for (const t of [0, 130, 260]) expect(flickerFactor(light, t)).toBe(1);
    MOTION.active = prev;
  });

  it('CSS mematikan transisi saat <html class="reduce-motion">', () => {
    const css = readFileSync(join(__dirname, '..', 'src', 'styles', 'main.css'), 'utf8');
    expect(css).toContain('html.reduce-motion *');
  });
});

describe('ikon pixel art Milestone 6', () => {
  const atlas = JSON.parse(readFileSync(join(__dirname, '..', 'src', 'assets', 'atlas', 'fx.json'), 'utf8')) as { sprites: Record<string, unknown> };
  it('setiap menu punya ikon gelembung pesanan, plus 6 emosi, gelembung, asap, kursor', () => {
    for (const r of CATALOG.recipes) expect(atlas.sprites[`item_${r.id}`], r.id).toBeDefined();
    for (const e of ['wait', 'talk', 'happy', 'ok', 'alert', 'angry']) expect(atlas.sprites[`emote_${e}`], e).toBeDefined();
    for (const k of ['fx_bubble', 'fx_smoke', 'fx_tile_cursor']) expect(atlas.sprites[k], k).toBeDefined();
  });
});
