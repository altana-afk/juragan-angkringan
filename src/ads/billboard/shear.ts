/**
 * Geser (shear) gambar iklan datar agar menempel pada muka billboard isometrik 2:1.
 * Murni (tanpa DOM/Phaser): bekerja pada buffer RGBA. Rumusnya sama persis dengan
 * tools/pixel-art/billboards.py (shear_top) sehingga gambar pas piksel demi piksel dengan bingkai.
 *
 * Tidak ada interpolasi: setiap kolom hanya dipindah turun bilangan bulat piksel (pixel art tetap tajam).
 */

export type ShearSkew = 'down' | 'up';

/** Area iklan pada sprite billboard (piksel seni, relatif jangkar sprite). */
export interface AdSurface {
  /** Kiri-atas kotak pembatas area yang sudah digeser. */
  readonly x: number;
  readonly y: number;
  /** Ukuran gambar iklan sebelum digeser. */
  readonly w: number;
  readonly h: number;
  readonly skew: ShearSkew;
}

export interface RgbaImage {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

/** Turunnya kolom j (piksel) untuk area selebar w. */
export function shearOffset(j: number, w: number, skew: ShearSkew): number {
  return skew === 'down' ? j >> 1 : (w - 1 - j) >> 1;
}

/** Tinggi kotak pembatas setelah digeser. */
export function shearedHeight(w: number, h: number): number {
  return h + ((w - 1) >> 1);
}

/** Geser gambar w×h → (w × shearedHeight). Piksel di luar area tetap transparan. */
export function shearRgba(src: RgbaImage, skew: ShearSkew): RgbaImage {
  const { width: w, height: h } = src;
  const H = shearedHeight(w, h);
  const out = new Uint8ClampedArray(w * H * 4);
  for (let x = 0; x < w; x++) {
    const off = shearOffset(x, w, skew);
    for (let y = 0; y < h; y++) {
      const s = (y * w + x) * 4;
      const d = ((y + off) * w + x) * 4;
      out[d] = src.data[s] ?? 0;
      out[d + 1] = src.data[s + 1] ?? 0;
      out[d + 2] = src.data[s + 2] ?? 0;
      out[d + 3] = src.data[s + 3] ?? 0;
    }
  }
  return { width: w, height: H, data: out };
}

/**
 * Perkecil ½ dengan mengambil piksel kiri-atas tiap blok 2×2 (tanpa rata-rata → warna tetap dari palet).
 * Dipakai untuk kualitas "low": tekstur ¼ ukuran, tampil dengan piksel 2× lebih besar.
 */
export function halveNearest(src: RgbaImage): RgbaImage {
  const w = Math.max(1, src.width >> 1);
  const h = Math.max(1, src.height >> 1);
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const s = (y * 2 * src.width + x * 2) * 4;
      const d = (y * w + x) * 4;
      for (let k = 0; k < 4; k++) out[d + k] = src.data[s + k] ?? 0;
    }
  }
  return { width: w, height: h, data: out };
}

/** Validasi bentuk metadata adSurface dari atlas. */
export function isAdSurface(v: unknown): v is AdSurface {
  if (typeof v !== 'object' || v === null) return false;
  const s = v as Record<string, unknown>;
  const int = (n: unknown): boolean => typeof n === 'number' && Number.isInteger(n);
  return int(s.x) && int(s.y) && int(s.w) && int(s.h) && (s.w as number) > 0 && (s.h as number) > 0 && (s.skew === 'down' || s.skew === 'up');
}
