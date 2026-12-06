/**
 * Katalog bangunan produksi (data-driven). Menambah fasilitas baru = menambah entri di sini
 * (dan asetnya), tanpa mengubah logika server.
 *
 * M4: produksi berjalan. Barang input/output memakai ID bahan Single-player (`ingredients.json`) agar hasil
 * panen/pabrik langsung bisa dimasak di angkringan, plus bahan mentah Multiplayer (gabah, kedelai, daging)
 * — lihat `production/productionRules.ts`.
 */
import type { PlotSize, PlotZone } from './worldConfig';

export interface BuildingTypeDef {
  id: string;
  /** Nama (bahasa Indonesia; terjemahan lewat i18n di UI). */
  name: string;
  zone: PlotZone;
  /** Ukuran plot yang diizinkan. */
  sizes: readonly PlotSize[];
  /** Biaya bangun (Rp). */
  buildCost: number;
  /** Lama konstruksi (menit game). Dengan skala 96: 60 menit game = 37,5 detik nyata. */
  buildMinutes: number;
  /** Produksi per siklus pada level 1 (`opCost` = biaya operasional per siklus, Rp). null = bukan bangunan produksi. */
  production: { inputs: Record<string, number>; outputs: Record<string, number>; cycleMinutes: number; opCost: number } | null;
  /** Biaya perawatan per hari game (gudang & cold storage). */
  dailyUpkeep: number;
  /** Warna dasar visual sementara (hex) sebelum aset pixel art final. */
  color: number;
}

export const BUILDING_TYPES: readonly BuildingTypeDef[] = [
  { id: 'sawah', name: 'Sawah', zone: 'farm', sizes: ['large', 'medium'], buildCost: 250_000, buildMinutes: 240, production: { inputs: {}, outputs: { gabah: 40 }, cycleMinutes: 1440, opCost: 6_000 }, dailyUpkeep: 0, color: 0x7fb04a },
  { id: 'kebun_sayur', name: 'Kebun sayur', zone: 'farm', sizes: ['large', 'medium'], buildCost: 180_000, buildMinutes: 180, production: { inputs: {}, outputs: { cabai: 20, bawang: 20 }, cycleMinutes: 720, opCost: 3_000 }, dailyUpkeep: 0, color: 0x5d9e47 },
  { id: 'peternakan_ayam', name: 'Peternakan ayam', zone: 'livestock', sizes: ['medium', 'small'], buildCost: 300_000, buildMinutes: 240, production: { inputs: {}, outputs: { telur: 32, ayam: 12 }, cycleMinutes: 720, opCost: 12_000 }, dailyUpkeep: 0, color: 0xd9a86c },
  { id: 'penggilingan_padi', name: 'Penggilingan padi', zone: 'industry', sizes: ['medium', 'small'], buildCost: 350_000, buildMinutes: 300, production: { inputs: { gabah: 20 }, outputs: { beras: 16 }, cycleMinutes: 240, opCost: 2_000 }, dailyUpkeep: 0, color: 0xb9b2a4 },
  { id: 'pabrik_tahu', name: 'Pabrik tahu', zone: 'industry', sizes: ['medium', 'small'], buildCost: 320_000, buildMinutes: 300, production: { inputs: { kedelai: 10 }, outputs: { tahu: 40 }, cycleMinutes: 360, opCost: 4_000 }, dailyUpkeep: 0, color: 0xe8dcc0 },
  { id: 'pabrik_tempe', name: 'Pabrik tempe', zone: 'industry', sizes: ['medium', 'small'], buildCost: 320_000, buildMinutes: 300, production: { inputs: { kedelai: 10 }, outputs: { tempe: 40 }, cycleMinutes: 720, opCost: 3_000 }, dailyUpkeep: 0, color: 0xc7a46a },
  { id: 'olahan_daging', name: 'Pengolahan daging', zone: 'industry', sizes: ['medium'], buildCost: 450_000, buildMinutes: 360, production: { inputs: { daging: 10 }, outputs: { sosis: 20, bakso: 20 }, cycleMinutes: 360, opCost: 6_000 }, dailyUpkeep: 0, color: 0xb96a5e },
  { id: 'gudang', name: 'Gudang', zone: 'logistics', sizes: ['small'], buildCost: 200_000, buildMinutes: 180, production: null, dailyUpkeep: 2_000, color: 0x8a7a68 },
  { id: 'cold_storage', name: 'Cold storage', zone: 'logistics', sizes: ['small'], buildCost: 400_000, buildMinutes: 240, production: null, dailyUpkeep: 6_000, color: 0x7fa9c9 },
];

export const BUILDING_BY_ID: ReadonlyMap<string, BuildingTypeDef> = new Map(BUILDING_TYPES.map((b) => [b.id, b]));

/** Jenis bangunan yang boleh didirikan di plot (zona & ukuran cocok). */
export function buildingsForPlot(zone: PlotZone, size: PlotSize): BuildingTypeDef[] {
  return BUILDING_TYPES.filter((b) => b.zone === zone && b.sizes.includes(size));
}
