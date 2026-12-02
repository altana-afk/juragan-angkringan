/**
 * Poster dekoratif di muka billboard. Murni.
 *
 * Billboard hanya hiasan peta: mukanya menampilkan poster fiktif kampung yang digambar di
 * tools/pixel-art/billboards.py (atlas props, kunci "adph_<w>x<h>_<desain>"). Tidak ada iklan sungguhan,
 * jaringan, atau data yang dikirim ke mana pun. Teks di dunia game tetap bahasa Indonesia.
 */
import { hashString } from '../../utils/random';
import { surfaceSizes } from './billboardTypes';

/** Harus sama dengan DESIGNS (+ papan "DISEWAKAN") di tools/pixel-art/billboards.py. */
export const POSTER_DESIGNS = ['sedot_wc', 'kopi_jos', 'les_privat', 'servis_hp', 'jamu', 'disewakan'] as const;

export function posterKey(w: number, h: number, design: string): string {
  return `adph_${w}x${h}_${design}`;
}

/** Poster untuk sebuah billboard: tetap sama untuk id yang sama (tidak berganti saat peta dimuat ulang). */
export function posterFor(billboardId: string, surface: { w: number; h: number }): string {
  const design = POSTER_DESIGNS[hashString(billboardId) % POSTER_DESIGNS.length] as string;
  return posterKey(surface.w, surface.h, design);
}

/** Semua kunci poster yang dipakai game (untuk test atlas). */
export const BILLBOARD_POSTER_KEYS: readonly string[] = surfaceSizes().flatMap((s) => POSTER_DESIGNS.map((d) => posterKey(s.w, s.h, d)));
