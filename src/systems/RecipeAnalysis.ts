import { FLAVOR_AXES, type Catalog, type FlavorAxis, type IngredientDef, type RecipeCategory, type RecipeDef } from '../data/catalog';
import { PRICE_RULES } from './PricingSystem';
import { clamp } from '../utils/formatting';

/**
 * Analisis resep Food Lab: profil rasa, mutu komposisi, kategori, tag, dan harga wajar.
 * Semua fungsi murni & deterministik: komposisi yang sama selalu memberi hasil yang sama.
 * Angka pembanding (pasangan bahan, harga wajar) dibaca dari resep bawaan di katalog, bukan ditulis tangan.
 * Rumus lengkap: docs/FOOD-LAB.md.
 */

export type Composition = Readonly<Record<string, number>>;
export type FlavorProfile = Readonly<Record<FlavorAxis, number>>;

export const FLAVOR_MAX = 10;
/** Nilai rasa bahan 1–3 → skala profil 0–10. */
const FLAVOR_SCALE = 2;
/** Di atas ini satu rasa dianggap berlebihan. */
export const FLAVOR_EXTREME = 8;

interface Part {
  readonly def: IngredientDef;
  readonly qty: number;
}

function partsOf(catalog: Catalog, comp: Composition): Part[] {
  return Object.entries(comp).map(([id, qty]) => ({ def: catalog.ingredient(id), qty }));
}

/** Satuan "badan" masakan/minuman yang mengencerkan rasa: karbohidrat, lauk, dan cairan. */
function bodyUnits(parts: readonly Part[]): number {
  return parts.reduce((n, p) => n + (['pokok', 'tusuk', 'isian', 'cair'].includes(p.def.role) ? p.qty : 0), 0);
}

const sum = (list: readonly number[]): number => list.reduce((s, n) => s + n, 0);

/** Profil rasa 0–10: jumlah rasa semua bahan dibagi badan resep, jadi nasi/air menambah porsi sekaligus mengencerkan bumbu. */
export function flavorProfile(catalog: Catalog, comp: Composition): FlavorProfile {
  const parts = partsOf(catalog, comp);
  const body = Math.max(1, bodyUnits(parts));
  const out = {} as Record<FlavorAxis, number>;
  for (const axis of FLAVOR_AXES) {
    const total = sum(parts.map((p) => (p.def.flavor[axis] ?? 0) * p.qty));
    out[axis] = Math.min(FLAVOR_MAX, Math.round(((total * FLAVOR_SCALE) / body) * 10) / 10);
  }
  return out;
}

/** Rasa dari yang paling kuat (hanya yang terasa). */
export function dominantFlavors(profile: FlavorProfile, limit = 3): FlavorAxis[] {
  return FLAVOR_AXES.filter((a) => profile[a] >= 1)
    .sort((a, b) => profile[b] - profile[a])
    .slice(0, limit);
}

// ---------- kategori & tag ----------

/** Kategori dari komposisi. Aturannya cocok dengan semua resep bawaan (diuji di tests/recipeAnalysis.test.ts). */
export function inferCategory(catalog: Catalog, comp: Composition): RecipeCategory {
  const roles = new Set(partsOf(catalog, comp).map((p) => p.def.role));
  if (roles.has('pokok')) return 'makanan';
  const solid = roles.has('tusuk') || roles.has('isian');
  if (!solid) return roles.has('cair') || roles.has('minuman') ? 'minuman' : 'gorengan';
  if ('arang' in comp) return 'sate';
  if ('minyak' in comp) return 'gorengan';
  return roles.has('tusuk') ? 'sate' : 'gorengan';
}

export function inferTags(catalog: Catalog, comp: Composition, category: RecipeCategory, fairPrice: number): string[] {
  const roles = new Set(partsOf(catalog, comp).map((p) => p.def.role));
  const tags: string[] = [];
  const cold = 'es_batu' in comp || 'air_mineral' in comp;
  if (cold) tags.push('dingin');
  else if (category === 'minuman' || 'arang' in comp || 'minyak' in comp || (roles.has('pokok') && 'air_minum' in comp)) tags.push('hangat');
  const heartyBase = partsOf(catalog, comp).some((p) => p.def.role === 'pokok' && (p.def.flavor.gurih ?? 0) >= 2);
  if (heartyBase || (roles.has('pokok') && (roles.has('tusuk') || roles.has('isian')))) tags.push('mengenyangkan');
  if (category !== 'minuman' && fairPrice <= 4000) tags.push('murah');
  return tags;
}

// ---------- mutu komposisi ----------

export type QualityFactorId = 'rasa' | 'takaran' | 'padu' | 'dominasi';

export interface QualityFactor {
  readonly id: QualityFactorId;
  readonly score: number;
  readonly weight: number;
  /** Alasan utama nilai faktor ini (teksnya disusun UI). */
  readonly reason: QualityReason;
  /** Bahan yang paling memengaruhi alasan. */
  readonly ingredients: readonly string[];
  readonly axis?: FlavorAxis;
}

export type QualityReason =
  | 'hambar' | 'satu-rasa' | 'seimbang'
  | 'tanpa-badan' | 'kurang-bumbu' | 'terlalu-banyak-bumbu' | 'porsi-besar' | 'takaran-pas'
  | 'bahan-tunggal' | 'bentrok' | 'padu' | 'cukup-padu'
  | 'rasa-ekstrem' | 'bahan-dominan' | 'tidak-dominan';

export interface RecipeQuality {
  readonly score: number;
  readonly factors: readonly QualityFactor[];
}

const QUALITY_WEIGHTS: Record<QualityFactorId, number> = { rasa: 0.3, takaran: 0.2, padu: 0.3, dominasi: 0.2 };

/** Pasangan bahan yang sudah terbukti dipakai bersama di resep bawaan. */
const pairCache = new WeakMap<Catalog, Set<string>>();
const pairKey = (a: string, b: string): string => (a < b ? `${a}+${b}` : `${b}+${a}`);

function provenPairs(catalog: Catalog): Set<string> {
  let pairs = pairCache.get(catalog);
  if (!pairs) {
    pairs = new Set();
    for (const r of catalog.recipes) {
      if (r.custom) continue;
      const ids = Object.keys(r.ingredients);
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.add(pairKey(ids[i]!, ids[j]!));
    }
    pairCache.set(catalog, pairs);
  }
  return pairs;
}

const isSavory = (d: IngredientDef): boolean => d.role !== 'bumbu' && (d.flavor.gurih ?? 0) >= 2;
const isSweet = (d: IngredientDef): boolean => (d.flavor.manis ?? 0) >= 2 && (d.flavor.gurih ?? 0) < 2;

/** Kecocokan dua bahan 0–100: terbukti di resep bawaan 100, lauk gurih dengan perasa manis/minuman 15, lainnya 65. */
function pairScore(pairs: Set<string>, a: IngredientDef, b: IngredientDef): number {
  if (pairs.has(pairKey(a.id, b.id))) return 100;
  const clash = (x: IngredientDef, y: IngredientDef): boolean => isSavory(x) && (y.role === 'minuman' || isSweet(y));
  return clash(a, b) || clash(b, a) ? 15 : 65;
}

function flavorBalance(profile: FlavorProfile): QualityFactor {
  const values = FLAVOR_AXES.map((a) => profile[a]);
  const total = sum(values);
  const axis = dominantFlavors(profile, 1)[0];
  const base = { id: 'rasa' as const, weight: QUALITY_WEIGHTS.rasa, ingredients: [], ...(axis ? { axis } : {}) };
  if (total < 1) return { ...base, score: 0, reason: 'hambar' };
  const top = Math.max(...values) / total;
  const active = values.filter((v) => v >= 1).length;
  const strength = Math.min(1, total / 6);
  const evenness = clamp(1 - Math.max(0, top - 0.5) / 0.5, 0, 1);
  const variety = 0.55 + 0.15 * Math.min(3, active);
  const score = Math.round(100 * strength * evenness * variety);
  return { ...base, score, reason: strength < 1 ? 'hambar' : evenness < 0.8 ? 'satu-rasa' : 'seimbang' };
}

function proportion(parts: readonly Part[]): QualityFactor {
  const base = { id: 'takaran' as const, weight: QUALITY_WEIGHTS.takaran, ingredients: [] };
  const body = bodyUnits(parts);
  if (body === 0) return { ...base, score: 10, reason: 'tanpa-badan' };
  const seasoning = sum(parts.map((p) => p.qty)) - body;
  const ratio = seasoning / body;
  // Rentang 0,75–3 takaran bumbu per satuan badan = rentang resep bawaan.
  if (body > 5) return { ...base, score: Math.max(0, 100 - (body - 5) * 20), reason: 'porsi-besar' };
  if (ratio < 0.75) return { ...base, score: Math.round(40 + 80 * ratio), reason: 'kurang-bumbu' };
  if (ratio > 3) return { ...base, score: Math.round(Math.max(0, 100 - (ratio - 3) * 30)), reason: 'terlalu-banyak-bumbu' };
  return { ...base, score: 100, reason: 'takaran-pas' };
}

function compatibility(catalog: Catalog, parts: readonly Part[]): QualityFactor {
  const base = { id: 'padu' as const, weight: QUALITY_WEIGHTS.padu };
  if (parts.length < 2) return { ...base, score: 50, reason: 'bahan-tunggal', ingredients: parts.map((p) => p.def.id) };
  const pairs = provenPairs(catalog);
  const scores: number[] = [];
  let worst: { score: number; ids: string[] } = { score: 101, ids: [] };
  for (let i = 0; i < parts.length; i++) {
    for (let j = i + 1; j < parts.length; j++) {
      const a = parts[i]!.def;
      const b = parts[j]!.def;
      const score = pairScore(pairs, a, b);
      scores.push(score);
      if (score < worst.score) worst = { score, ids: [a.id, b.id] };
    }
  }
  const clash = worst.score < 50;
  const average = sum(scores) / scores.length;
  // Satu pasangan bentrok tidak tertutup oleh banyaknya pasangan lain yang cocok.
  const score = Math.round(clash ? (average + worst.score) / 2 : average);
  return { ...base, score, reason: clash ? 'bentrok' : score >= 85 ? 'padu' : 'cukup-padu', ingredients: clash ? worst.ids : [] };
}

function dominance(profile: FlavorProfile, parts: readonly Part[]): QualityFactor {
  const base = { id: 'dominasi' as const, weight: QUALITY_WEIGHTS.dominasi };
  const total = sum(parts.map((p) => p.qty));
  const top = [...parts].sort((a, b) => b.qty - a.qty)[0];
  const share = top ? top.qty / total : 1;
  const extreme = FLAVOR_AXES.filter((a) => profile[a] > FLAVOR_EXTREME).sort((a, b) => profile[b] - profile[a]);
  const flavorPenalty = sum(extreme.map((a) => (profile[a] - FLAVOR_EXTREME) * 25));
  const sharePenalty = Math.max(0, share - 0.5) * 200;
  const score = Math.round(clamp(100 - flavorPenalty - sharePenalty, 0, 100));
  if (flavorPenalty > 0 && flavorPenalty >= sharePenalty) return { ...base, score, reason: 'rasa-ekstrem', ingredients: [], axis: extreme[0]! };
  return { ...base, score, reason: sharePenalty > 0 ? 'bahan-dominan' : 'tidak-dominan', ingredients: sharePenalty > 0 && top ? [top.def.id] : [] };
}

/** Mutu komposisi 0–100. Tidak melihat harga bahan maupun selera pelanggan mana pun. */
export function recipeQuality(catalog: Catalog, comp: Composition): RecipeQuality {
  const parts = partsOf(catalog, comp);
  if (parts.length === 0) return { score: 0, factors: [] };
  const profile = flavorProfile(catalog, comp);
  const factors = [flavorBalance(profile), proportion(parts), compatibility(catalog, parts), dominance(profile, parts)];
  const average = sum(factors.map((f) => f.score * f.weight));
  // Faktor terlemah menarik nilai akhir turun (sampai −40%): masakan gagal di satu sisi tetap terasa gagal.
  const weakest = Math.min(...factors.map((f) => f.score));
  return { score: Math.round(average * (0.6 + 0.004 * weakest)), factors };
}

// ---------- harga wajar ----------

interface PriceFit {
  readonly base: number;
  readonly slope: number;
  readonly minCost: number;
  readonly maxCost: number;
}

const fitCache = new WeakMap<Catalog, Map<RecipeCategory, PriceFit>>();

/** Modal per porsi pada harga dasar (tanpa inflasi & event), supaya harga wajar tidak berubah tiap hari. */
export function baseCost(catalog: Catalog, comp: Composition): number {
  return sum(partsOf(catalog, comp).map((p) => (p.def.basePrice / p.def.packSize) * p.qty));
}

/** Garis kuadrat terkecil modal → harga jual resep bawaan sekategori. */
function priceFit(catalog: Catalog, category: RecipeCategory): PriceFit {
  let fits = fitCache.get(catalog);
  if (!fits) fitCache.set(catalog, (fits = new Map()));
  const cached = fits.get(category);
  if (cached) return cached;
  const builtin = catalog.recipes.filter((r) => !r.custom);
  const same = builtin.filter((r) => r.category === category);
  const points = (same.length >= 2 ? same : builtin).map((r) => ({ x: baseCost(catalog, r.ingredients), y: r.salePrice }));
  const mx = sum(points.map((p) => p.x)) / points.length;
  const my = sum(points.map((p) => p.y)) / points.length;
  const varX = sum(points.map((p) => (p.x - mx) ** 2));
  const slope = varX > 0 ? sum(points.map((p) => (p.x - mx) * (p.y - my))) / varX : 1;
  const xs = points.map((p) => p.x);
  const fit: PriceFit = { slope, base: my - slope * mx, minCost: Math.min(...xs), maxCost: Math.max(...xs) };
  fits.set(category, fit);
  return fit;
}

export const sameComposition = (a: Composition, b: Composition): boolean => {
  const ids = Object.keys(a);
  return ids.length === Object.keys(b).length && ids.every((id) => a[id] === b[id]);
};

/** Resep bawaan dengan bahan & takaran persis sama. */
export function identicalBuiltins(catalog: Catalog, comp: Composition): RecipeDef[] {
  return catalog.recipes.filter((r) => !r.custom && sameComposition(r.ingredients, comp));
}

/**
 * Harga wajar resep kustom: posisi modalnya pada garis harga resep bawaan sekategori × faktor mutu (0,6–1).
 * Di luar rentang modal resep bawaan, modal tambahan hanya diganti sebesar modalnya, jadi menumpuk bahan
 * mahal tidak menambah untung per porsi. Jiplakan persis resep bawaan tidak pernah lebih mahal dari aslinya.
 */
export function fairPrice(catalog: Catalog, comp: Composition): number {
  const cost = baseCost(catalog, comp);
  if (cost <= 0) return PRICE_RULES.step;
  const fit = priceFit(catalog, inferCategory(catalog, comp));
  const at = (c: number): number => fit.base + fit.slope * c;
  const raw = cost < fit.minCost ? (at(fit.minCost) * cost) / fit.minCost : at(Math.min(cost, fit.maxCost)) + Math.max(0, cost - fit.maxCost);
  const priced = raw * (0.6 + 0.004 * recipeQuality(catalog, comp).score);
  const rounded = Math.max(PRICE_RULES.step, Math.round(priced / PRICE_RULES.step) * PRICE_RULES.step);
  return Math.min(rounded, ...identicalBuiltins(catalog, comp).map((r) => r.salePrice));
}

// ---------- ikon ----------

/** Resep bawaan sekategori dengan bahan paling mirip (indeks Jaccard); ikonnya dipakai resep kustom. */
export function closestBuiltin(catalog: Catalog, comp: Composition): RecipeDef {
  const category = inferCategory(catalog, comp);
  const mine = new Set(Object.keys(comp));
  let best: RecipeDef | null = null;
  let bestScore = -1;
  for (const r of catalog.recipes) {
    if (r.custom || r.category !== category) continue;
    const ids = Object.keys(r.ingredients);
    const shared = ids.filter((id) => mine.has(id)).length;
    const score = shared / (mine.size + ids.length - shared);
    if (score > bestScore) [best, bestScore] = [r, score];
  }
  return best ?? (catalog.recipes[0] as RecipeDef);
}
