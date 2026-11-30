/**
 * Placeholder dekoratif untuk area iklan bila tidak ada materi iklan yang valid
 * (Milestone 1: selalu; Milestone 2: saat offline / iklan gagal / cache kosong). Murni.
 *
 * Placeholder adalah iklan fiktif kampung yang digambar di tools/pixel-art/billboards.py (atlas props,
 * kunci "adph_<w>x<h>_<desain>"). Billboard nonaktif selalu menampilkan "DISEWAKAN".
 * Teks di dalam dunia game tetap bahasa Indonesia, sama seperti papan nama lain.
 */
import { hashString } from '../utils/random';
import { surfaceSizes } from './billboard/billboardTypes';

/** Harus sama dengan DESIGNS di tools/pixel-art/billboards.py. */
export const PLACEHOLDER_DESIGNS = ['sedot_wc', 'kopi_jos', 'les_privat', 'servis_hp', 'jamu'] as const;
export const VACANT_DESIGN = 'disewakan';

export function placeholderKey(w: number, h: number, design: string): string {
  return `adph_${w}x${h}_${design}`;
}

/** Placeholder untuk sebuah billboard: tetap sama untuk id yang sama (tidak berkedip saat peta dimuat ulang). */
export function placeholderFor(billboardId: string, surface: { w: number; h: number }, enabled: boolean): string {
  if (!enabled) return placeholderKey(surface.w, surface.h, VACANT_DESIGN);
  const design = PLACEHOLDER_DESIGNS[hashString(billboardId) % PLACEHOLDER_DESIGNS.length] as string;
  return placeholderKey(surface.w, surface.h, design);
}

/** Semua kunci placeholder yang dipakai game (untuk test atlas). */
export const BILLBOARD_PLACEHOLDER_KEYS: readonly string[] = surfaceSizes().flatMap((s) =>
  [...PLACEHOLDER_DESIGNS, VACANT_DESIGN].map((d) => placeholderKey(s.w, s.h, d)),
);
