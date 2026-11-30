/**
 * Ukuran keterlihatan billboard di layar. Murni.
 * Milestone 1: dipakai untuk tidak menggambar area iklan yang di luar kamera.
 * Milestone 2: dipakai untuk diagnostik keterlihatan (bukan bukti impresi berbayar).
 */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Porsi luas `rect` yang berada di dalam `view` (0–1). */
export function visibleRatio(rect: Box, view: Box): number {
  const area = rect.width * rect.height;
  if (area <= 0) return 0;
  const w = Math.min(rect.x + rect.width, view.x + view.width) - Math.max(rect.x, view.x);
  const h = Math.min(rect.y + rect.height, view.y + view.height) - Math.max(rect.y, view.y);
  return w <= 0 || h <= 0 ? 0 : Math.min(1, (w * h) / area);
}

/** Terlihat menurut ambang billboard (minRatio dari konfigurasi). */
export function meetsVisibility(ratio: number, minRatio: number): boolean {
  return ratio > 0 && ratio + 1e-9 >= minRatio;
}
