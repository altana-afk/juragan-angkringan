/**
 * Aturan angkringan pribadi Multiplayer (M3) — dipakai server (perhitungan) & client (tampilan).
 *
 * Katalog dibaca dari data Single-player yang SAMA (resep, bahan, upgrade, lokasi) → satu sumber angka.
 * Simulasi Single-player (fase, SalesController) TIDAK dipakai: penjualan dihitung server 24 jam.
 * Angka di STALL_CONFIG sementara dan boleh disetel tanpa mengubah logika.
 */
import ingredientsJson from '../../../data/ingredients.json';
import locationsJson from '../../../data/locations.json';
import recipesJson from '../../../data/recipes.json';
import upgradesJson from '../../../data/upgrades.json';

export interface MpRecipe {
  id: string;
  name: string;
  category: string;
  salePrice: number;
  ingredients: Record<string, number>;
  unlock: { type: string; min?: number; chapter?: number };
  shelfLifeDays: number;
}
export interface MpUpgrade {
  id: string;
  category: string;
  name: string;
  cost: number;
  requires?: { day?: number; popularity?: number; upgrades?: string[] };
  effects: Record<string, unknown>;
}
export interface MpLocation {
  id: string;
  mapId: string;
  name: string;
  rent: number;
  moveCost: number;
  weekday: number[];
}

export const MP_RECIPES: readonly MpRecipe[] = (recipesJson as unknown as { recipes: MpRecipe[] }).recipes;
export const MP_UPGRADES: readonly MpUpgrade[] = (upgradesJson as unknown as { upgrades: MpUpgrade[] }).upgrades;
export const MP_LOCATIONS: readonly MpLocation[] = (locationsJson as unknown as { locations: MpLocation[] }).locations;
const INGREDIENTS = new Map((ingredientsJson as unknown as { ingredients: { id: string; basePrice: number; packSize: number }[] }).ingredients.map((i) => [i.id, i]));
export const RECIPE_BY_ID = new Map(MP_RECIPES.map((r) => [r.id, r]));
export const UPGRADE_BY_ID = new Map(MP_UPGRADES.map((u) => [u.id, u]));
export const LOCATION_BY_ID = new Map(MP_LOCATIONS.map((l) => [l.id, l]));

export const STALL_CONFIG = {
  defaultLocation: 'main-street',
  startPopularity: 10,
  /** Rata-rata pelanggan per jam game pada pengali 1. */
  baseCustomersPerHour: 2.5,
  /** Pola permintaan 24 jam (angkringan ramai malam). Indeks = jam game. */
  hourCurve: [0.15, 0.15, 0.15, 0.15, 0.15, 0.2, 0.35, 0.35, 0.35, 0.35, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.8, 0.8, 1.4, 1.4, 1.4, 1.4, 1.4, 0.9],
  /** Pelanggan terlayani maksimal per jam (kursi) sebelum upgrade `seats`. */
  baseSeatsPerHour: 6,
  /** Porsi maksimal sekali masak sebelum upgrade `maxCookPortions`. */
  baseMaxCook: 10,
  /** Harga boleh 50%–200% harga jual dasar. */
  priceMin: 0.5,
  priceMax: 2,
  /** Batas pemrosesan offline sekali jalan (jam game) — sisanya diproses pada akses berikutnya. */
  maxCatchUpHours: 24 * 7,
} as const;

/** Harga satu satuan bahan di pasar NPC (tanpa pembulatan). 0 jika bahan tidak dikenal. */
export function ingredientUnitCost(id: string): number {
  const ing = INGREDIENTS.get(id);
  return ing ? ing.basePrice / Math.max(1, ing.packSize) : 0;
}

export function unitCost(recipe: MpRecipe): number {
  let sum = 0;
  for (const [id, qty] of Object.entries(recipe.ingredients)) {
    const ing = INGREDIENTS.get(id);
    if (ing) sum += (ing.basePrice / Math.max(1, ing.packSize)) * qty;
  }
  return Math.ceil(sum);
}

export function priceBounds(recipe: MpRecipe): { min: number; max: number } {
  const round = (n: number) => Math.round(n / 500) * 500;
  return { min: Math.max(500, round(recipe.salePrice * STALL_CONFIG.priceMin)), max: round(recipe.salePrice * STALL_CONFIG.priceMax) };
}

/** Daya tarik harga: lebih murah dari harga dasar sedikit menaikkan minat, lebih mahal menurunkan. */
export function priceFactor(price: number, recipe: MpRecipe): number {
  const ratio = price / recipe.salePrice;
  if (ratio > STALL_CONFIG.priceMax) return 0;
  return Math.min(1.3, ratio ** -1.5);
}

export function popularityFactor(popularity: number): number {
  return 0.6 + Math.max(0, Math.min(100, popularity)) / 25;
}

/** Jumlahkan efek numerik dari daftar upgrade yang dimiliki. */
export function upgradeEffect(upgrades: readonly string[], key: string): number {
  let sum = 0;
  for (const id of upgrades) {
    const v = UPGRADE_BY_ID.get(id)?.effects[key];
    if (typeof v === 'number') sum += v;
  }
  return sum;
}

export function businessLevel(upgrades: readonly string[]): number {
  let lvl = 1;
  for (const id of upgrades) {
    const v = UPGRADE_BY_ID.get(id)?.effects.businessLevel;
    if (typeof v === 'number') lvl = Math.max(lvl, v);
  }
  return lvl;
}

export interface StallFacts {
  upgrades: readonly string[];
  popularity: number;
  balance: number;
  /** Hari game sejak angkringan dibuka (mulai 1). */
  daysOpen: number;
}

/** Resep yang terbuka (syarat yang sama dengan Single-player; resep cerita tidak tersedia di Multiplayer). */
export function recipeUnlocked(recipe: MpRecipe, f: StallFacts): boolean {
  const u = recipe.unlock;
  switch (u.type) {
    case 'start':
      return true;
    case 'popularity':
      return f.popularity >= (u.min ?? 0);
    case 'level':
      return businessLevel(f.upgrades) >= (u.min ?? 1);
    case 'money':
      return f.balance >= (u.min ?? 0);
    default:
      return false;
  }
}

/** Alasan upgrade belum bisa dibeli, atau null jika boleh. */
export function upgradeBlock(up: MpUpgrade, f: StallFacts): 'owned' | 'day' | 'popularity' | 'requires' | 'funds' | null {
  if (f.upgrades.includes(up.id)) return 'owned';
  const r = up.requires ?? {};
  if (r.day && f.daysOpen < r.day) return 'day';
  if (r.popularity && f.popularity < r.popularity) return 'popularity';
  if (r.upgrades && !r.upgrades.every((id) => f.upgrades.includes(id))) return 'requires';
  if (f.balance < up.cost) return 'funds';
  return null;
}

/** Umur porsi siap jual (hari game). 0 di data = habis hari itu → 1 hari game. */
export function portionShelfDays(recipe: MpRecipe, upgrades: readonly string[]): number {
  return Math.max(1, recipe.shelfLifeDays) + upgradeEffect(upgrades, 'productShelfDays');
}

/** Efek upgrade yang dipakai Multiplayer M3 (lainnya baru visual — lihat dokumentasi). */
export const MP_UPGRADE_EFFECTS_USED = ['arrivalBonus', 'satisfaction', 'seats', 'maxCookPortions', 'businessLevel', 'productShelfDays', 'variants'] as const;

/** RNG deterministik kecil (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
