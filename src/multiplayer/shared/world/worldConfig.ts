/**
 * Konfigurasi Dunia Produksi Bersama (dipakai client & server).
 *
 * SEMUA angka di sini sementara (lihat docs/multiplayer/WORLD-INTEGRATION.md §8) dan boleh diubah
 * tanpa menyentuh kode inti. Mengubah tata letak plot pada room yang sudah berjalan: hanya MENAMBAH plot
 * baru (ID baru) — jangan mengganti ID atau posisi plot yang sudah ada karena kepemilikan memakai ID.
 */

export type PlotSize = 'small' | 'medium' | 'large';
export type PlotZone = 'farm' | 'livestock' | 'industry' | 'logistics';

export interface PlotSizeConfig {
  /** Sisi plot dalam ubin (persegi). */
  tiles: number;
  /** Harga beli (Rp). */
  price: number;
  /** Pajak lahan per hari game (Rp) — diberlakukan mulai M4 bersama biaya operasional. */
  dailyTax: number;
}

export const WORLD_CONFIG = {
  /** Versi tata letak; naikkan saat menambah plot baru. */
  layoutVersion: 1,
  /** Modal awal setiap pemain Multiplayer (sama dengan Single-player). */
  startingCapital: 500_000,
  /** Maksimal plot yang boleh dimiliki satu pemain. */
  maxPlotsPerPlayer: 3,
  /** Plot yang hanya boleh dibeli pemain yang belum punya plot (agar pendatang baru tetap kebagian). */
  reservedForNewcomers: 8,
  plotSizes: {
    small: { tiles: 2, price: 150_000, dailyTax: 2_000 },
    medium: { tiles: 3, price: 400_000, dailyTax: 4_000 },
    large: { tiles: 4, price: 900_000, dailyTax: 8_000 },
  } satisfies Record<PlotSize, PlotSizeConfig>,
  /** Ukuran peta produksi (ubin). */
  mapWidth: 44,
  mapHeight: 40,
} as const;

export interface PlotDef {
  /** ID tetap, mis. "F01". Huruf = zona. */
  id: string;
  zone: PlotZone;
  size: PlotSize;
  /** Sudut kiri-atas plot (ubin). */
  x: number;
  y: number;
}

/**
 * Baris plot per zona. Setiap blok: zona, ukuran, jumlah, sudut awal, jarak antarplot (ubin).
 * Jalan selebar 2 ubin memisahkan blok. Total: 20 kecil, 14 sedang, 6 besar = 40 plot.
 */
const BLOCKS: { zone: PlotZone; prefix: string; size: PlotSize; count: number; x: number; y: number; perRow: number }[] = [
  // Pertanian (sawah, kebun) — barat laut, plot besar & sedang
  { zone: 'farm', prefix: 'F', size: 'large', count: 6, x: 2, y: 2, perRow: 3 },
  { zone: 'farm', prefix: 'F', size: 'medium', count: 4, x: 2, y: 14, perRow: 4 },
  // Peternakan — timur laut
  { zone: 'livestock', prefix: 'L', size: 'medium', count: 6, x: 22, y: 2, perRow: 3 },
  { zone: 'livestock', prefix: 'L', size: 'small', count: 4, x: 22, y: 12, perRow: 4 },
  // Industri (pabrik tahu/tempe, pengolahan daging, penggilingan) — barat daya
  { zone: 'industry', prefix: 'I', size: 'medium', count: 4, x: 2, y: 22, perRow: 4 },
  { zone: 'industry', prefix: 'I', size: 'small', count: 8, x: 2, y: 30, perRow: 4 },
  // Logistik (gudang, cold storage) — tenggara
  { zone: 'logistics', prefix: 'G', size: 'small', count: 8, x: 22, y: 22, perRow: 4 },
];

const GAP = 1;

function buildLayout(): PlotDef[] {
  const out: PlotDef[] = [];
  const counters: Record<string, number> = {};
  for (const b of BLOCKS) {
    const side = WORLD_CONFIG.plotSizes[b.size].tiles;
    for (let i = 0; i < b.count; i++) {
      counters[b.prefix] = (counters[b.prefix] ?? 0) + 1;
      const col = i % b.perRow;
      const row = Math.floor(i / b.perRow);
      out.push({
        id: `${b.prefix}${String(counters[b.prefix]).padStart(2, '0')}`,
        zone: b.zone,
        size: b.size,
        x: b.x + col * (side + GAP + 1),
        y: b.y + row * (side + GAP + 1),
      });
    }
  }
  return out;
}

/** Semua plot dunia produksi (urutan tetap). */
export const PLOTS: readonly PlotDef[] = buildLayout();
export const PLOT_BY_ID: ReadonlyMap<string, PlotDef> = new Map(PLOTS.map((p) => [p.id, p]));

export function plotPrice(plot: PlotDef): number {
  return WORLD_CONFIG.plotSizes[plot.size].price;
}

export function plotTiles(plot: PlotDef): number {
  return WORLD_CONFIG.plotSizes[plot.size].tiles;
}
