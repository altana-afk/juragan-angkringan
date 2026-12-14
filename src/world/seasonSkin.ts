import type { SeasonSheet, SeasonWorldInput } from '../config/seasonThemes';

/**
 * Efek dunia dari tema yang sedang aktif (0.27.1). Diisi ThemeManager setiap tema berganti; dibaca oleh
 * SeasonFx (latar, warna, partikel), CustomerLayer (pelanggan hantu), flicker.ts (kedip lampu), dan sheetSwap.
 */
export interface CustomerSkin {
  readonly ghost: boolean;
  readonly tint: number | null;
  readonly alpha: number;
}

let world: SeasonWorldInput | null = null;
let version = 0;

export function setWorldSkin(next: SeasonWorldInput | null | undefined): void {
  world = next ?? null;
  version++;
}

export function worldSkin(): SeasonWorldInput | null {
  return world;
}

/** Naik setiap tema berganti (untuk menyegarkan tampilan yang menyimpan cache). */
export function worldSkinVersion(): number {
  return version;
}

export function customerSkin(): CustomerSkin {
  const c = world?.customers;
  if (!c || c.style === 'normal') return { ghost: false, tint: c?.tint ? hexToNumber(c.tint) : null, alpha: 1 };
  return { ghost: true, tint: hexToNumber(c.tint ?? '#cfe8ff'), alpha: clamp(c.alpha ?? 0.6, 0.15, 1) };
}

export function skinFlicker(): number {
  return clamp(world?.flicker ?? 0, 0, 1);
}

export function skinSheets(): Partial<Record<SeasonSheet, string>> {
  return world?.sprites ?? {};
}

/** Path gambar tema → URL (path relatif dari public/, atau data: URL dari pratinjau Studio). */
export function assetUrl(path: string): string {
  if (/^(data:|blob:|https?:)/.test(path)) return path;
  const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  return `${base.replace(/\/?$/, '/')}${path.replace(/^\/+/, '')}`;
}

export function hexToNumber(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  return m ? parseInt(m[1]!, 16) : 0xffffff;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
}
