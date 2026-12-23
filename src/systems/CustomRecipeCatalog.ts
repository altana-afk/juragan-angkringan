import type { CustomRecipe } from '../core/GameState';
import type { Catalog, RecipeDef } from '../data/catalog';
import { closestBuiltin, fairPrice, flavorProfile, inferCategory, inferTags, recipeQuality } from './RecipeAnalysis';

/**
 * Menyatukan resep kustom Food Lab ke `Catalog` yang sudah dipakai semua sistem (masak, permintaan, harga,
 * penjualan, cabang, pesanan online, laporan). Sistem lain tidak perlu tahu dari mana resep berasal.
 */

/** Hanya status "menu" yang terdaftar; resep lain tetap bisa dicari lewat id (stok, laporan lama). */
export type CustomRecipeSource = Readonly<Pick<CustomRecipe, 'id' | 'name' | 'ingredients' | 'status'>>;

export const CUSTOM_RECIPE_PREFIX = 'racikan_';

export function buildCustomRecipe(base: Catalog, src: Pick<CustomRecipeSource, 'id' | 'name' | 'ingredients'>): RecipeDef {
  const category = inferCategory(base, src.ingredients);
  const salePrice = fairPrice(base, src.ingredients);
  const model = closestBuiltin(base, src.ingredients);
  return {
    id: src.id,
    name: src.name,
    category,
    salePrice,
    ingredients: src.ingredients,
    unlock: { type: 'lab' },
    shelfLifeDays: 0,
    tags: inferTags(base, src.ingredients, category, salePrice),
    icon: model.icon,
    custom: { flavor: flavorProfile(base, src.ingredients), quality: recipeQuality(base, src.ingredients).score, iconOf: model.id },
  };
}

/** Hasil analisis per komposisi + nama, supaya katalog hidup tidak menghitung ulang setiap menit permainan. */
const defCache = new Map<string, RecipeDef>();
const CACHE_LIMIT = 300;

function cachedRecipe(base: Catalog, src: CustomRecipeSource): RecipeDef {
  const key = JSON.stringify([src.id, src.name, src.ingredients]);
  const hit = defCache.get(key);
  if (hit) return hit;
  if (defCache.size >= CACHE_LIMIT) defCache.clear();
  const def = buildCustomRecipe(base, src);
  defCache.set(key, def);
  return def;
}

/** Katalog gabungan → katalog bawaannya, supaya resep kustom tidak pernah ditumpuk dua kali. */
const baseCatalogs = new WeakMap<Catalog, Catalog>();

/** Katalog bawaan + resep kustom. `sources` dibaca setiap kali dipakai, jadi satu objek katalog selalu mutakhir. */
export function withCustomRecipes(catalog: Catalog, sources: () => readonly CustomRecipeSource[]): Catalog {
  const base = baseCatalogs.get(catalog) ?? catalog;
  const find = (id: string): CustomRecipeSource | undefined => (id.startsWith(CUSTOM_RECIPE_PREFIX) ? sources().find((r) => r.id === id) : undefined);
  const merged: Catalog = {
    ingredients: base.ingredients,
    get recipes() {
      const listed = sources().filter((r) => r.status === 'menu');
      return listed.length ? [...base.recipes, ...listed.map((r) => cachedRecipe(base, r))] : base.recipes;
    },
    ingredient: base.ingredient,
    recipe: (id) => {
      const own = find(id);
      return own ? cachedRecipe(base, own) : base.recipe(id);
    },
    hasIngredient: base.hasIngredient,
    hasRecipe: (id) => base.hasRecipe(id) || find(id) !== undefined,
  };
  baseCatalogs.set(merged, base);
  return merged;
}
