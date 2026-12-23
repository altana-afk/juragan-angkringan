import { CUSTOM_RECIPE_PREFIX, withCustomRecipes } from './CustomRecipeCatalog';
import { cookSample } from './CookingSystem';
import { totalQty } from './InventorySystem';
import { flavorProfile, sameComposition, type Composition } from './RecipeAnalysis';
import { GameRuleError } from './rules';
import { matchTaste, namedTaste, type TasteMatch } from './TasteSystem';
import type { CustomRecipe, GameState } from '../core/GameState';
import type { Catalog } from '../data/catalog';
import { NAMED_CUSTOMERS } from '../data/story';
import { tr } from '../i18n/i18n';

/**
 * Food Lab: siklus hidup resep racikan pemain (draft → teruji → menu).
 * Memasak, stok, harga, permintaan, dan penjualan tetap ditangani sistem yang sudah ada lewat `Catalog`.
 */

export const LAB_RULES = {
  /** Racikan tersimpan (tanpa arsip); menjaga ukuran save tetap kecil. */
  maxRecipes: 40,
  /** Takaran maksimum satu bahan per porsi (mencegah salah ketik). */
  maxQty: 20,
  maxName: 28,
} as const;

export interface RecipeInput {
  /** null = racikan baru. */
  readonly id: string | null;
  readonly name: string;
  readonly ingredients: Composition;
}

export interface SampleReaction {
  readonly who: string;
  readonly name: string;
  readonly match: TasteMatch;
}

export interface SampleResult {
  readonly recipe: CustomRecipe;
  readonly cost: number;
  readonly reactions: readonly SampleReaction[];
}

/** Katalog yang mengenali racikan di state/draft ini. */
export function catalogOf(state: Readonly<GameState>, catalog: Catalog): Catalog {
  return withCustomRecipes(catalog, () => state.foodLab.recipes);
}

/** Racikan yang tampil di Food Lab. */
export function labRecipes(state: Readonly<GameState>): CustomRecipe[] {
  return state.foodLab.recipes.filter((r) => r.status !== 'arsip');
}

export function labRecipe(state: Readonly<GameState>, id: string): CustomRecipe {
  const r = state.foodLab.recipes.find((x) => x.id === id && x.status !== 'arsip');
  if (!r) throw new GameRuleError('lab-missing', tr('Racikan itu tidak ditemukan.'));
  return r;
}


function checkComposition(catalog: Catalog, comp: Composition): Record<string, number> {
  const parts = Object.entries(comp);
  if (parts.length === 0) throw new GameRuleError('lab-empty', tr('Pilih minimal satu bahan.'));
  for (const [id, qty] of parts) {
    if (!catalog.hasIngredient(id)) throw new GameRuleError('lab-ingredient', tr('Bahan tidak dikenal.'));
    if (!Number.isInteger(qty) || qty < 1 || qty > LAB_RULES.maxQty) {
      throw new GameRuleError('qty-invalid', tr('Takaran {name} harus 1 sampai {max}.', { name: catalog.ingredient(id).name, max: LAB_RULES.maxQty }));
    }
  }
  return Object.fromEntries(parts);
}

/** Porsi matang, pesanan online, atau borongan yang masih menunggu racikan ini. */
function inUse(state: Readonly<GameState>, id: string): boolean {
  if (totalQty(state.inventory.products[id]) > 0) return true;
  if (state.branches.list.some((b) => totalQty(b.stock[id]) > 0)) return true;
  if (state.event?.bulk?.recipeId === id && state.event.bulk.status === 'menunggu') return true;
  return state.online.orders.some((o) => ['menunggu', 'diterima', 'diantar'].includes(o.status) && o.items.some((l) => l.recipeId === id));
}

function takeOffMenu(draft: GameState, r: CustomRecipe): void {
  r.status = 'teruji';
  draft.unlockedRecipes = draft.unlockedRecipes.filter((id) => id !== r.id);
  delete draft.prices[r.id];
  delete draft.online.prices[r.id];
}

/** Simpan racikan baru atau perbarui yang lama. Mengubah komposisi berarti harus diuji lagi. */
export function saveRecipe(draft: GameState, catalog: Catalog, input: RecipeInput): CustomRecipe {
  const name = input.name.trim().replace(/\s+/g, ' ');
  if (!name) throw new GameRuleError('lab-name', tr('Beri nama racikanmu dulu.'));
  if (name.length > LAB_RULES.maxName) throw new GameRuleError('lab-name', tr('Nama racikan maksimal {max} huruf.', { max: LAB_RULES.maxName }));
  const ingredients = checkComposition(catalog, input.ingredients);
  const taken = [...catalogOf(draft, catalog).recipes, ...labRecipes(draft)].some((r) => r.id !== input.id && r.name.toLowerCase() === name.toLowerCase());
  if (taken) throw new GameRuleError('lab-name', tr('Sudah ada menu bernama {name}.', { name }));

  if (input.id === null) {
    if (labRecipes(draft).length >= LAB_RULES.maxRecipes) throw new GameRuleError('lab-full', tr('Buku racikan penuh ({max}). Hapus salah satu dulu.', { max: LAB_RULES.maxRecipes }));
    const recipe: CustomRecipe = { id: `${CUSTOM_RECIPE_PREFIX}${draft.foodLab.nextId++}`, name, ingredients, status: 'draft', createdDay: draft.calendar.day, testedDay: null };
    draft.foodLab.recipes.push(recipe);
    return recipe;
  }
  const recipe = labRecipe(draft, input.id);
  if (!sameComposition(recipe.ingredients, ingredients)) {
    // Porsi yang sudah matang dibuat dari takaran lama, jadi isinya tidak boleh ikut berubah.
    if (inUse(draft, recipe.id)) throw new GameRuleError('lab-in-use', tr('Masih ada porsi atau pesanan {name}. Turunkan dari menu dan tunggu porsinya habis sebelum mengubah bahannya.', { name: recipe.name }));
    if (recipe.status === 'menu') takeOffMenu(draft, recipe);
    recipe.ingredients = ingredients;
    recipe.status = 'draft';
    recipe.testedDay = null;
  }
  recipe.name = name;
  return recipe;
}

/** Kecocokan racikan dengan pelanggan bernama yang sudah dikenal pemain, dari yang paling cocok. */
export function namedReactions(state: Readonly<GameState>, catalog: Catalog, comp: Composition): SampleReaction[] {
  const profile = flavorProfile(catalog, comp);
  // Hendra baru muncul lewat cerita (aturan yang sama dengan daftar kenalan di StoryPanel).
  const known = NAMED_CUSTOMERS.filter((c) => c.id !== 'hendra' || state.story.news.hendra_tawaran);
  return known.map((c) => ({ who: c.id, name: c.name, match: matchTaste(profile, namedTaste(catalog, c)) })).sort((a, b) => b.match.score - a.match.score);
}

/** Masak satu porsi untuk dicicipi. Bahannya benar-benar terpakai. */
export function testRecipe(draft: GameState, catalog: Catalog, id: string): SampleResult {
  const recipe = labRecipe(draft, id);
  const cost = cookSample(draft, catalogOf(draft, catalog), id);
  recipe.testedDay = draft.calendar.day;
  if (recipe.status === 'draft') recipe.status = 'teruji';
  return { recipe: { ...recipe }, cost: Math.round(cost), reactions: namedReactions(draft, catalog, recipe.ingredients) };
}

export function publishRecipe(draft: GameState, id: string): CustomRecipe {
  const recipe = labRecipe(draft, id);
  if (recipe.status === 'menu') throw new GameRuleError('lab-on-menu', tr('{name} sudah ada di menu.', { name: recipe.name }));
  if (recipe.status !== 'teruji') throw new GameRuleError('lab-untested', tr('Uji {name} dulu sebelum dijual.', { name: recipe.name }));
  recipe.status = 'menu';
  draft.unlockedRecipes.push(id);
  return recipe;
}

/** Turunkan dari menu. Porsi yang sudah matang tetap ada sampai kedaluwarsa. */
export function withdrawRecipe(draft: GameState, id: string): CustomRecipe {
  const recipe = labRecipe(draft, id);
  if (recipe.status !== 'menu') throw new GameRuleError('lab-off-menu', tr('{name} tidak ada di menu.', { name: recipe.name }));
  takeOffMenu(draft, recipe);
  return recipe;
}

/** Id racikan yang masih disebut di luar Food Lab: stok, buku harian, laporan, riwayat, cabang, pesanan. */
function referencedText(state: Readonly<GameState>): string {
  return JSON.stringify({ ...state, foodLab: null });
}

/** Hapus racikan. Yang masih disebut laporan atau stok diarsipkan supaya namanya tetap terbaca. */
export function deleteRecipe(draft: GameState, id: string): CustomRecipe {
  const recipe = labRecipe(draft, id);
  if (recipe.status === 'menu') takeOffMenu(draft, recipe);
  recipe.status = 'arsip';
  purgeArchive(draft);
  return recipe;
}

/** Buang arsip yang sudah tidak disebut di mana pun (dipanggil juga setiap ganti hari). */
export function purgeArchive(draft: GameState): void {
  if (!draft.foodLab.recipes.some((r) => r.status === 'arsip')) return;
  const text = referencedText(draft);
  draft.foodLab.recipes = draft.foodLab.recipes.filter((r) => r.status !== 'arsip' || text.includes(`"${r.id}"`));
}
