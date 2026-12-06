/**
 * Aturan produksi & gudang Multiplayer (M4), dipakai server DAN client agar angka yang tampil = angka server.
 *
 * - Barang = bahan Single-player (`ingredients.json`, harga satuan = basePrice / packSize) + bahan mentah
 *   produksi (gabah, kedelai, daging) yang hanya ada di Multiplayer.
 * - Setiap pemain punya satu gudang pribadi (inventaris) dengan kapasitas: dasar + per bangunan Gudang/Cold storage.
 * - Barang punya umur simpan (hari game). Cold storage memperpanjang umur barang mudah basi yang MASUK
 *   setelah cold storage selesai dibangun.
 * - Bangunan produksi berjalan per siklus; tiap siklus butuh bahan input + biaya operasional.
 *   Pajak lahan (per plot) dan biaya perawatan gudang dibayar per hari game.
 */
import ingredientsJson from '../../../data/ingredients.json';
import { BUILDING_BY_ID, type BuildingTypeDef } from '../world/buildings';

interface IngredientJson {
  id: string;
  name: string;
  packSize: number;
  basePrice: number;
}

export interface GoodDef {
  id: string;
  name: string;
  /** Harga beli satuan dari pasar NPC (Rp). */
  unitPrice: number;
  /** Umur simpan normal (hari game). */
  shelfDays: number;
  /** true = mudah basi → umurnya diperpanjang cold storage. */
  perishable: boolean;
  /** true = bahan mentah khusus Multiplayer (bukan bahan resep). */
  raw: boolean;
}

export const PRODUCTION_CONFIG = {
  /** Kapasitas gudang pribadi tanpa bangunan (satuan barang). */
  baseCapacity: 200,
  capacityPerWarehouse: 600,
  capacityPerColdStorage: 300,
  /** Pengali umur simpan barang mudah basi bila punya cold storage. */
  coldShelfMultiplier: 3,
  /** Harga jual ke pasar NPC = persentase harga beli (pasar antar pemain di M5). */
  npcSellRatio: 0.6,
  /** Maks. jumlah satu kali beli/jual. */
  maxTrade: 500,
  maxLevel: 3,
  /** Biaya naik level = buildCost × faktor × level sekarang. */
  upgradeCostFactor: 0.6,
  /** Tambahan hasil (dan kebutuhan input) per level di atas 1. */
  outputPerLevel: 0.5,
  /** Batas hari game yang dihitung sekali proses (sisanya pada akses berikutnya). */
  maxCatchUpDays: 7,
} as const;

/** Umur simpan (hari) & sifat mudah basi untuk bahan Single-player; yang tidak disebut = 30 hari, awet. */
const SHELF: Record<string, [number, boolean]> = {
  telur: [10, true],
  tahu: [3, true],
  tempe: [3, true],
  ayam: [2, true],
  ati_ampela: [2, true],
  usus: [2, true],
  sosis: [7, true],
  bakso: [5, true],
  cabai: [5, true],
  bawang: [14, true],
  pisang: [5, true],
  jagung: [4, true],
  jeruk: [7, true],
  susu: [14, true],
  roti: [4, true],
  es_batu: [1, true],
};

const RAW_GOODS: GoodDef[] = [
  { id: 'gabah', name: 'Gabah', unitPrice: 900, shelfDays: 60, perishable: false, raw: true },
  { id: 'kedelai', name: 'Kedelai', unitPrice: 1_200, shelfDays: 60, perishable: false, raw: true },
  { id: 'daging', name: 'Daging', unitPrice: 2_800, shelfDays: 2, perishable: true, raw: true },
];

export const GOODS: readonly GoodDef[] = [
  ...(ingredientsJson as unknown as { ingredients: IngredientJson[] }).ingredients.map((i) => {
    const [shelfDays, perishable] = SHELF[i.id] ?? [30, false];
    return { id: i.id, name: i.name, unitPrice: Math.ceil(i.basePrice / Math.max(1, i.packSize)), shelfDays, perishable, raw: false };
  }),
  ...RAW_GOODS,
];
export const GOOD_BY_ID: ReadonlyMap<string, GoodDef> = new Map(GOODS.map((g) => [g.id, g]));

export function goodShelfDays(good: GoodDef, hasCold: boolean): number {
  return good.perishable && hasCold ? good.shelfDays * PRODUCTION_CONFIG.coldShelfMultiplier : good.shelfDays;
}

export function sellPrice(good: GoodDef): number {
  return Math.max(1, Math.floor(good.unitPrice * PRODUCTION_CONFIG.npcSellRatio));
}

/** Kapasitas gudang dari jumlah Gudang & Cold storage yang SUDAH selesai dibangun. */
export function storageCapacity(warehouses: number, colds: number): number {
  return PRODUCTION_CONFIG.baseCapacity + warehouses * PRODUCTION_CONFIG.capacityPerWarehouse + colds * PRODUCTION_CONFIG.capacityPerColdStorage;
}

export function levelMultiplier(level: number): number {
  return 1 + PRODUCTION_CONFIG.outputPerLevel * (Math.max(1, level) - 1);
}

/** Input & output satu siklus pada level tertentu (dibulatkan ke bawah, minimal 1). */
export function cycleRecipe(type: BuildingTypeDef, level: number): { inputs: Record<string, number>; outputs: Record<string, number>; cycleMinutes: number; opCost: number } | null {
  if (!type.production) return null;
  const m = levelMultiplier(level);
  const scale = (r: Record<string, number>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Math.max(1, Math.floor(v * m))]));
  return { inputs: scale(type.production.inputs), outputs: scale(type.production.outputs), cycleMinutes: type.production.cycleMinutes, opCost: Math.ceil(type.production.opCost * m) };
}

export function upgradeCost(type: BuildingTypeDef, level: number): number | null {
  if (level >= PRODUCTION_CONFIG.maxLevel) return null;
  return Math.round(type.buildCost * PRODUCTION_CONFIG.upgradeCostFactor * level);
}

/** Biaya harian satu bangunan (perawatan gudang/cold storage). Bangunan produksi membayar per siklus. */
export function dailyUpkeep(typeId: string): number {
  return BUILDING_BY_ID.get(typeId)?.dailyUpkeep ?? 0;
}

/** Alasan bangunan berhenti (ditampilkan di UI). */
/** 'assist' = dijeda Asisten Produksi karena hasilnya sudah melebihi batas gudang (M17); dilanjutkan otomatis olehnya. */
export type HaltReason = 'paused' | 'inputs' | 'storage' | 'funds' | 'assist';
