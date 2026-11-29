/**
 * Arah hadap karakter isometrik (4 arah). Murni, tanpa Phaser.
 *   se = menghadap kanan-bawah layar (gambar "depan"), sw = cermin se,
 *   ne = menghadap kanan-atas (gambar "belakang"),     nw = cermin ne.
 */
export type Facing = 'se' | 'sw' | 'ne' | 'nw';

/** Arah dari perpindahan dalam koordinat ubin. Perpindahan nol mempertahankan arah sebelumnya. */
export function facingFromDelta(dx: number, dy: number, prev: Facing = 'se'): Facing {
  const sx = dx - dy; // kanan layar positif
  const sy = dx + dy; // bawah layar positif
  const eps = 1e-4;
  if (Math.abs(sx) < eps && Math.abs(sy) < eps) return prev;
  const front = Math.abs(sy) < eps ? prev === 'se' || prev === 'sw' : sy > 0;
  const left = Math.abs(sx) < eps ? prev === 'sw' || prev === 'nw' : sx < 0;
  if (front) return left ? 'sw' : 'se';
  return left ? 'nw' : 'ne';
}

/** Arah gambar di lembar sprite + apakah perlu dicerminkan. */
export function sheetFacing(f: Facing): { dir: 'se' | 'ne'; flip: boolean } {
  return { dir: f === 'se' || f === 'sw' ? 'se' : 'ne', flip: f === 'sw' || f === 'nw' };
}
