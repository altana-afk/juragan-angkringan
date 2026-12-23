import { FLAVOR_AXES, type Catalog, type FlavorAxis, type RecipeDef } from '../data/catalog';
import { clamp } from '../utils/formatting';
import { SeededRandom } from '../utils/random';
import type { CustomerPlan } from './DemandSystem';
import { FLAVOR_MAX, flavorProfile, type FlavorProfile } from './RecipeAnalysis';

/**
 * Selera individual pelanggan untuk resep kustom Food Lab.
 *
 * - Suka (preference, −1..1) dan batas (tolerance, 0–10) adalah dua hal terpisah: orang bisa suka pedas
 *   tetapi cepat kepedasan.
 * - Pelanggan bernama: selera dihitung dari menu favorit & yang tidak disukai di data cerita.
 * - Pelanggan umum: selera tetap per orang (tipe + nama + urutan di rombongan), jadi Raka hari ini sama
 *   dengan Raka besok. Tidak disimpan di save karena selalu bisa dihitung ulang.
 *
 * Resep bawaan tidak dipengaruhi selera ini, supaya keseimbangan ekonominya tidak berubah.
 */

export interface TasteProfile {
  readonly preference: Readonly<Record<FlavorAxis, number>>;
  readonly tolerance: Readonly<Record<FlavorAxis, number>>;
}

export interface TasteMatch {
  /** 0–100: perkiraan kecocokan, bukan jaminan membeli. */
  readonly score: number;
  readonly likes: readonly FlavorAxis[];
  readonly dislikes: readonly FlavorAxis[];
  /** Rasa yang melewati batas orang ini (walaupun disukai). */
  readonly over: readonly FlavorAxis[];
}

/** Identitas yang cukup untuk mengenali selera satu orang. */
export interface TasteIdentity {
  readonly id: string;
  readonly favorites: readonly string[];
  readonly dislikes: readonly string[];
}

const build = (f: (axis: FlavorAxis) => number): Record<FlavorAxis, number> =>
  Object.fromEntries(FLAVOR_AXES.map((a) => [a, f(a)])) as Record<FlavorAxis, number>;

const personCache = new Map<string, TasteProfile>();

/** Selera pelanggan umum. `member` = urutan di rombongan (0 = yang namanya tampil). */
export function personTaste(typeId: string, name: string, member = 0): TasteProfile {
  const key = `${typeId}:${name}:${member}`;
  let taste = personCache.get(key);
  if (!taste) {
    const rng = new SeededRandom(`selera:${key}`);
    const preference = build(() => rng.range(-1, 1));
    const tolerance = build(() => rng.range(3.5, FLAVOR_MAX));
    personCache.set(key, (taste = { preference, tolerance }));
  }
  return taste;
}

const averageProfile = (profiles: readonly FlavorProfile[]): Record<FlavorAxis, number> =>
  build((a) => profiles.reduce((s, p) => s + p[a], 0) / Math.max(1, profiles.length));

/** Porsi tiap rasa (jumlah = 1), supaya menu berbumbu kuat tidak otomatis dianggap lebih disukai daripada yang ringan. */
function shares(profile: FlavorProfile): Record<FlavorAxis, number> {
  const total = FLAVOR_AXES.reduce((s, a) => s + profile[a], 0);
  return build((a) => (total > 0 ? profile[a] / total : 0));
}

/** Selisih porsi rasa sebesar ini sudah dianggap suka/tidak suka penuh. */
const FULL_PREFERENCE_SHARE = 0.25;

/** Selera pelanggan bernama dari menu favorit & yang tidak disukainya. */
export function namedTaste(catalog: Catalog, who: TasteIdentity): TasteProfile {
  const profileOf = (id: string): FlavorProfile => flavorProfile(catalog, catalog.recipe(id).ingredients);
  const fav = who.favorites.filter((id) => catalog.hasRecipe(id)).map(profileOf);
  const bad = who.dislikes.filter((id) => catalog.hasRecipe(id)).map(profileOf);
  const builtin = catalog.recipes.filter((r) => !r.custom).map((r) => flavorProfile(catalog, r.ingredients));
  const usual = averageProfile(builtin);
  const typical = averageProfile(builtin.map(shares));
  const liked = fav.length ? averageProfile(fav.map(shares)) : typical;
  const avoided = bad.length ? averageProfile(bad.map(shares)) : typical;
  const rng = new SeededRandom(`selera:bernama:${who.id}`);
  return {
    preference: build((a) => clamp((liked[a] - avoided[a]) / FULL_PREFERENCE_SHARE, -1, 1)),
    // Yang biasa ia makan pasti masih di bawah batasnya.
    tolerance: build((a) => Math.min(FLAVOR_MAX, Math.max(usual[a], ...fav.map((p) => p[a])) + rng.range(1, 3))),
  };
}

const SCORE_BASE = 55;
const SCORE_SPREAD = 70;
/** Potongan nilai per tingkat rasa di atas batas. */
const OVER_PENALTY = 12;

export function matchTaste(profile: FlavorProfile, taste: TasteProfile): TasteMatch {
  const total = FLAVOR_AXES.reduce((s, a) => s + profile[a], 0);
  const felt = FLAVOR_AXES.filter((a) => profile[a] >= 1);
  const over = felt.filter((a) => profile[a] > taste.tolerance[a]);
  if (total <= 0) return { score: SCORE_BASE - 25, likes: [], dislikes: [], over: [] };
  const liking = FLAVOR_AXES.reduce((s, a) => s + profile[a] * taste.preference[a], 0) / total;
  // Rasa yang nyaris hambar tidak bisa sangat disukai maupun dibenci.
  const strength = Math.min(1, total / 6);
  const penalty = over.reduce((s, a) => s + (profile[a] - taste.tolerance[a]) * OVER_PENALTY, 0);
  const strongest = (list: FlavorAxis[]): FlavorAxis[] => list.sort((a, b) => Math.abs(taste.preference[b]) * profile[b] - Math.abs(taste.preference[a]) * profile[a]);
  return {
    score: Math.round(clamp(SCORE_BASE - 25 * (1 - strength) + SCORE_SPREAD * liking * strength - penalty, 0, 100)),
    likes: strongest(felt.filter((a) => taste.preference[a] >= 0.25)),
    dislikes: strongest(felt.filter((a) => taste.preference[a] <= -0.25)),
    over,
  };
}

/** Pengali minat resep kustom (±1 untuk resep bermutu baik & selera netral). Resep bawaan selalu 1. */
export function customAppeal(recipe: RecipeDef, taste: TasteProfile): number {
  if (!recipe.custom) return 1;
  return (0.5 + 0.006 * recipe.custom.quality) * (0.4 + 0.012 * matchTaste(recipe.custom.flavor, taste).score);
}

/** Selera setiap anggota rombongan. */
export function partyTastes(catalog: Catalog, plan: Pick<CustomerPlan, 'typeId' | 'name' | 'partySize' | 'namedId'>, named?: TasteIdentity): TasteProfile[] {
  if (plan.namedId && named) return [namedTaste(catalog, named)];
  return Array.from({ length: plan.partySize }, (_, i) => personTaste(plan.typeId, plan.name, i));
}

/** Tambahan/pengurangan kepuasan dari satu porsi resep kustom (rata-rata rombongan). Resep bawaan = 0. */
export function customSatisfaction(recipe: RecipeDef, tastes: readonly TasteProfile[]): number {
  const traits = recipe.custom;
  if (!traits || tastes.length === 0) return 0;
  const match = tastes.reduce((s, t) => s + matchTaste(traits.flavor, t).score, 0) / tastes.length;
  return (match - SCORE_BASE) * 0.2 + (traits.quality - 70) * 0.2;
}
