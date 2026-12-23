import { effectsOf } from './UpgradeSystem';
import { cookPortionsBonus } from '../premium/modifiers';
import type { GameState } from '../core/GameState';
import type { Catalog } from '../data/catalog';
import { addStock, consumeStock } from './InventorySystem';
import { aggregateRequirements, findShortages, type CookOrder, type Shortage } from './RecipeSystem';
import { GameRuleError } from './rules';
import { tr } from '../i18n/i18n';

export interface PreparedLine {
  readonly recipeId: string;
  readonly portions: number;
  readonly unitCost: number;
}

export interface CookResult {
  readonly lines: readonly PreparedLine[];
  readonly totalCost: number;
  readonly totalPortions: number;
}

/** Porsi maksimum per produk sekali masak tanpa upgrade (wajan, kompor & gerobak menambah). */
export const BASE_MAX_PORTIONS = 40;

/** Porsi maksimum sekali masak tanpa bonus premium (40 + upgrade wajan/kompor/gerobak). */
export function baseMaxPortionsPerOrder(state: Readonly<GameState>): number {
  return BASE_MAX_PORTIONS + effectsOf(state).maxCookPortions;
}

/** Porsi maksimum sekali masak. Bonus Booster Storage Pass (+20%) dihitung dari porsi DASAR. */
export function maxPortionsPerOrder(state: Readonly<GameState>): number {
  const base = baseMaxPortionsPerOrder(state);
  return base + cookPortionsBonus(state, base);
}

/** Tolak bila bahan kurang (tanpa mengubah stok). */
function requireIngredients(draft: Readonly<GameState>, catalog: Catalog, orders: readonly CookOrder[]): void {
  const shortages: Shortage[] = findShortages(draft, aggregateRequirements(catalog, orders));
  if (shortages.length === 0) return;
  const names = shortages.map((s) => tr('{name} (kurang {missing})', { name: catalog.ingredient(s.ingredientId).name, missing: s.missing })).join(', ');
  throw new GameRuleError('ingredients-short', tr('Bahan tidak cukup: {names}.', { names }), shortages);
}

/** Kurangi bahan untuk satu pesanan (FEFO). Mengembalikan total modalnya. */
function useIngredients(draft: GameState, catalog: Catalog, order: CookOrder): number {
  let cost = 0;
  for (const [id, perPortion] of Object.entries(catalog.recipe(order.recipeId).ingredients)) {
    cost += consumeStock(draft.inventory.ingredients, id, perPortion * order.portions);
  }
  return cost;
}

/**
 * Masak satu porsi untuk dicicipi (Food Lab): bahan & aturan stoknya sama dengan memasak biasa, tetapi porsinya
 * habis dicicipi, jadi tidak masuk stok jual. Mengembalikan modal porsi itu.
 */
export function cookSample(draft: GameState, catalog: Catalog, recipeId: string): number {
  const order: CookOrder = { recipeId, portions: 1 };
  requireIngredients(draft, catalog, [order]);
  const cost = useIngredients(draft, catalog, order);
  draft.ledger.cookingCost += cost;
  return cost;
}

/**
 * Masak produk dari bahan mentah (atomik):
 * 1. validasi pesanan & resep terbuka,
 * 2. cek total kebutuhan semua pesanan sekaligus — jika ada yang kurang, tolak tanpa mengubah stok,
 * 3. kurangi bahan TEPAT SEKALI per pesanan (FEFO) dan tambahkan produk matang dengan modalnya.
 */
export function prepareProducts(draft: GameState, catalog: Catalog, orders: readonly CookOrder[]): CookResult {
  const valid = orders.filter((o) => o.portions !== 0);
  if (valid.length === 0) throw new GameRuleError('orders-empty', tr('Belum ada produk yang dipilih untuk dimasak.'));
  for (const o of valid) {
    if (!Number.isInteger(o.portions) || o.portions < 0) throw new GameRuleError('qty-invalid', tr('Jumlah porsi harus bilangan bulat positif.'));
    const max = maxPortionsPerOrder(draft);
    if (o.portions > max) throw new GameRuleError('qty-too-large', tr('Maksimal {max} porsi per produk sekali masak (upgrade wajan/kompor untuk menambah).', { max }));
    if (!draft.unlockedRecipes.includes(o.recipeId)) {
      throw new GameRuleError('recipe-locked', tr('{name} belum terbuka.', { name: catalog.recipe(o.recipeId).name }));
    }
  }
  requireIngredients(draft, catalog, valid);

  const day = draft.calendar.day;
  const shelfBonus = effectsOf(draft).productShelfDays;
  const drinkBonus = effectsOf(draft).drinkShelfDays;
  const lines: PreparedLine[] = [];
  let totalCost = 0;
  for (const order of valid) {
    const recipe = catalog.recipe(order.recipeId);
    const cost = useIngredients(draft, catalog, order);
    const unitCost = cost / order.portions;
    addStock(draft.inventory.products, recipe.id, order.portions, day + recipe.shelfLifeDays + shelfBonus + (recipe.category === 'minuman' ? drinkBonus : 0), unitCost);
    draft.ledger.prepared[recipe.id] = (draft.ledger.prepared[recipe.id] ?? 0) + order.portions;
    draft.stats.totalPortionsPrepared += order.portions;
    totalCost += cost;
    lines.push({ recipeId: recipe.id, portions: order.portions, unitCost });
  }
  draft.ledger.cookingCost += totalCost;
  return { lines, totalCost, totalPortions: lines.reduce((s, l) => s + l.portions, 0) };
}
