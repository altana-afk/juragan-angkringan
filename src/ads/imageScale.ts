/**
 * Perkecil gambar materi iklan ke ukuran area iklan billboard (mis. 1200×600 → 96×48). Murni.
 *
 * Memakai rata-rata luas (box filter): setiap piksel hasil = rata-rata piksel asli yang tertutupinya.
 * Ini memperkecil sekali saat materi masuk cache — hasilnya lalu ditampilkan piksel-per-piksel (nearest)
 * tanpa interpolasi, jadi tetap tajam seperti pixel art lain. Transparansi dihitung premultiplied.
 */
import type { RgbaImage } from './billboard/shear';

export function downsampleArea(src: RgbaImage, w: number, h: number): RgbaImage {
  if (w <= 0 || h <= 0) throw new Error('ukuran tujuan tidak valid');
  const out = new Uint8ClampedArray(w * h * 4);
  const sx = src.width / w;
  const sy = src.height / h;
  for (let y = 0; y < h; y++) {
    const y0 = y * sy;
    const y1 = y0 + sy;
    for (let x = 0; x < w; x++) {
      const x0 = x * sx;
      const x1 = x0 + sx;
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let area = 0;
      for (let py = Math.floor(y0); py < Math.ceil(y1) && py < src.height; py++) {
        const wy = Math.min(py + 1, y1) - Math.max(py, y0);
        for (let px = Math.floor(x0); px < Math.ceil(x1) && px < src.width; px++) {
          const wgt = wy * (Math.min(px + 1, x1) - Math.max(px, x0));
          const i = (py * src.width + px) * 4;
          const al = (src.data[i + 3] ?? 0) / 255;
          r += (src.data[i] ?? 0) * al * wgt;
          g += (src.data[i + 1] ?? 0) * al * wgt;
          b += (src.data[i + 2] ?? 0) * al * wgt;
          a += al * wgt;
          area += wgt;
        }
      }
      const o = (y * w + x) * 4;
      if (a > 0) {
        out[o] = Math.round(r / a);
        out[o + 1] = Math.round(g / a);
        out[o + 2] = Math.round(b / a);
      }
      out[o + 3] = area > 0 ? Math.round((a / area) * 255) : 0;
    }
  }
  return { width: w, height: h, data: out };
}
