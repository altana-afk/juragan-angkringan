/**
 * Pasar lahan antar pemain (M13) — aturan bersama server & client.
 *
 * Angka disetujui Altana 6 Des 2026 (docs/multiplayer/BALANCE-M11.md §3):
 * - nilai buku = harga plot + biaya bangun + biaya naik level yang sudah dibayar (bangunan yang ikut dijual);
 * - harga penawaran 50%–300% nilai buku (mencegah memberi aset murah / "menyuntik" uang ke akun lain);
 * - komisi 5% dipotong dari penjual (uang keluar dari ekonomi);
 * - maks. 3 penawaran aktif per pemain (= batas plot).
 * Keputusan lain: bangunan yang masih dibangun tidak boleh dijual; kelompok usaha tidak membeli lahan.
 */
import { investedCost } from '../world/demolishRules';
import { BUILDING_BY_ID } from '../world/buildings';
import { PLOT_BY_ID, plotPrice } from '../world/worldConfig';

export type LandOfferKind = 'plot' | 'plot_building';

export const LAND_CONFIG = {
  minPriceRatio: 0.5,
  maxPriceRatio: 3,
  commission: 0.05,
  maxOffersPerSeller: 3,
} as const;

/** Nilai buku penawaran. `building` null = plot saja. */
export function landBookValue(plotId: string, building: { type: string; level: number } | null): number {
  const def = PLOT_BY_ID.get(plotId);
  if (!def) return 0;
  let v = plotPrice(def);
  const type = building ? BUILDING_BY_ID.get(building.type) : undefined;
  if (building && type) v += investedCost(type, building.level);
  return v;
}

/** Batas harga yang diizinkan (dibulatkan ke Rp1.000). */
export function landPriceBounds(bookValue: number): { min: number; max: number } {
  return {
    min: Math.ceil((bookValue * LAND_CONFIG.minPriceRatio) / 1000) * 1000,
    max: Math.floor((bookValue * LAND_CONFIG.maxPriceRatio) / 1000) * 1000,
  };
}

/** Komisi & uang bersih yang diterima penjual. */
export function landProceeds(price: number): { commission: number; net: number } {
  const commission = Math.floor(price * LAND_CONFIG.commission);
  return { commission, net: price - commission };
}
