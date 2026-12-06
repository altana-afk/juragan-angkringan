/**
 * Kualitas, kesegaran & resep sendiri Multiplayer (M6) — dipakai server (perhitungan) & client (pratinjau).
 *
 * Kualitas (0–100) melekat pada setiap batch barang & porsi:
 * - Pasar NPC: 50 (standar). Bangunan produksi bahan mentah: 60 + 10/level. Pengolahan (penggilingan, pabrik):
 *   rata-rata kualitas bahan masuk + 5/level. Barang yang dijual antar pemain membawa kualitasnya.
 * - Kesegaran: kualitas efektif turun pelan seiring umur barang (maks. −35% di akhir umur simpan). Cold storage
 *   memperpanjang umur simpan → turunnya juga lebih lambat.
 * - Porsi = rata-rata kualitas bahan yang dipakai (berbobot jumlah) + bonus resep sendiri.
 * - Pelanggan lebih memilih porsi berkualitas & popularitas naik lebih cepat (faktor 0,7–1,3).
 *
 * Resep sendiri = resep dasar yang sudah terbuka + 1–3 bahan tambahan. Kecocokan dihitung dari profil rasa
 * (lebih banyak bahan ≠ lebih baik). Uji coba memakai bahan sungguhan untuk 1 porsi.
 * Angka di QUALITY_CONFIG sementara dan boleh disetel tanpa mengubah logika.
 */
import { GOOD_BY_ID } from '../production/productionRules';
import { ingredientUnitCost, type MpRecipe, priceBounds, RECIPE_BY_ID } from '../stall/stallRules';

export const QUALITY_CONFIG = {
  npc: 50,
  rawBase: 60,
  rawPerLevel: 10,
  processPerLevel: 5,
  /** Bagian kualitas yang hilang di akhir umur simpan. */
  freshnessLoss: 0.35,
  maxExtras: 3,
  maxOwnRecipes: 50,
  nameMin: 3,
  nameMax: 24,
  /** Lisensi: maks. resep orang lain yang dipakai, & batas bayaran per porsi (bagian dari harga dasar resep). */
  maxLicenses: 5,
  maxFeeRatio: 0.3,
  /** Minigame racik: bonus mutu jika urutan benar semua / sebagian. */
  orderBonusFull: 5,
  orderBonusPartial: 2,
} as const;

export const clampQ = (q: number): number => Math.max(0, Math.min(100, Math.round(q)));

/** Kualitas hasil bangunan bahan mentah (sawah, kebun, peternakan). */
export function rawOutputQuality(level: number): number {
  return clampQ(QUALITY_CONFIG.rawBase + QUALITY_CONFIG.rawPerLevel * (Math.max(1, level) - 1));
}

/** Kualitas hasil pengolahan dari rata-rata kualitas input. */
export function processedQuality(avgInput: number, level: number): number {
  return clampQ(avgInput + QUALITY_CONFIG.processPerLevel * Math.max(1, level));
}

/** Kualitas efektif setelah kesegaran berkurang. `made` 0 = tidak diketahui (data lama) → tanpa penurunan. */
export function effectiveQuality(quality: number, made: number, expires: number, now: number): number {
  if (!made || expires <= made) return clampQ(quality);
  const age = Math.max(0, Math.min(1, (now - made) / (expires - made)));
  return clampQ(quality * (1 - QUALITY_CONFIG.freshnessLoss * age));
}

/** Rata-rata berbobot jumlah. */
export function weightedQuality(parts: readonly { qty: number; quality: number }[]): number {
  let n = 0;
  let s = 0;
  for (const p of parts) {
    n += p.qty;
    s += p.qty * p.quality;
  }
  return n > 0 ? clampQ(s / n) : QUALITY_CONFIG.npc;
}

/** Pengaruh kualitas porsi pada pilihan pelanggan & kepuasan (50 = 1,0). */
export function qualityFactor(q: number): number {
  return 0.7 + (0.6 * clampQ(q)) / 100;
}

export type QualityLabel = 'Istimewa' | 'Bagus' | 'Standar' | 'Kurang' | 'Buruk';
export function qualityLabel(q: number): QualityLabel {
  if (q >= 85) return 'Istimewa';
  if (q >= 70) return 'Bagus';
  if (q >= 50) return 'Standar';
  if (q >= 30) return 'Kurang';
  return 'Buruk';
}

// ------------------------------------------------------------------------------------------- rasa

export const FLAVOR_KEYS = ['gurih', 'manis', 'pedas', 'aroma', 'tekstur', 'kaya'] as const;
type Vec = readonly [number, number, number, number, number, number];

/** Profil rasa tiap bahan: gurih, manis, pedas, aroma, tekstur, kaya (0–3). */
const FLAVOR: Record<string, Vec> = {
  beras: [1, 1, 0, 0, 2, 1],
  telur: [2, 0, 0, 1, 2, 2],
  sosis: [3, 1, 0, 1, 2, 2],
  tempe: [2, 0, 0, 1, 3, 1],
  tahu: [2, 0, 0, 0, 2, 1],
  ati_ampela: [3, 0, 0, 2, 2, 3],
  ayam: [3, 0, 0, 1, 2, 2],
  usus: [3, 0, 0, 2, 3, 2],
  bakso: [3, 0, 0, 1, 2, 2],
  mi_instan: [3, 0, 1, 1, 2, 1],
  cabai: [1, 0, 3, 2, 0, 0],
  bawang: [2, 1, 0, 3, 0, 1],
  kecap: [2, 3, 0, 2, 0, 2],
  minyak: [1, 0, 0, 1, 1, 2],
  gula: [0, 3, 0, 0, 0, 1],
  teh: [0, 0, 0, 3, 0, 1],
  kopi: [0, 0, 0, 3, 0, 2],
  sirup: [0, 3, 0, 2, 0, 0],
  air_minum: [0, 0, 0, 0, 0, 0],
  air_mineral: [0, 0, 0, 0, 0, 0],
  es_batu: [0, 0, 0, 0, 1, 0],
  jahe: [0, 1, 2, 3, 0, 1],
  susu: [0, 3, 0, 1, 1, 3],
  arang: [1, 0, 0, 3, 0, 1],
  pisang: [0, 2, 0, 1, 2, 1],
  jagung: [1, 2, 0, 1, 2, 1],
  kacang: [2, 1, 0, 1, 3, 2],
  roti: [1, 1, 0, 1, 2, 1],
  bihun: [1, 0, 0, 0, 2, 1],
  jeruk: [0, 2, 0, 3, 0, 0],
  cokelat: [0, 3, 0, 2, 1, 3],
};

/** Bahan khusus minuman (tidak cocok masuk makanan) dan bahan lauk (tidak cocok masuk minuman). */
const DRINK_ONLY = new Set(['teh', 'kopi', 'sirup', 'air_mineral', 'es_batu', 'jeruk']);
const SAVORY = new Set(['telur', 'sosis', 'tempe', 'tahu', 'ati_ampela', 'ayam', 'usus', 'bakso', 'mi_instan', 'bihun', 'beras', 'bawang', 'kecap', 'minyak', 'cabai']);
/** Pasangan yang bertabrakan rasanya. */
const CLASH: readonly [string, string][] = [
  ['susu', 'jeruk'],
  ['susu', 'cabai'],
  ['cokelat', 'cabai'],
  ['cokelat', 'bawang'],
  ['cokelat', 'kecap'],
  ['sirup', 'kecap'],
  ['jeruk', 'kopi'],
  ['gula', 'bawang'],
];

export const RECIPE_EXTRA_CHOICES: readonly string[] = Object.keys(FLAVOR).filter((id) => id !== 'air_minum' && id !== 'air_mineral' && id !== 'arang');

export type Tier = 'sangat_cocok' | 'cocok' | 'cukup' | 'kurang' | 'tidak';
export const TIER_LABEL: Record<Tier, string> = { sangat_cocok: 'Sangat cocok', cocok: 'Cocok', cukup: 'Cukup cocok', kurang: 'Kurang cocok', tidak: 'Tidak dapat diproses' };
/** Bonus kualitas porsi per tingkat kecocokan. */
export const TIER_BONUS: Record<Exclude<Tier, 'tidak'>, number> = { sangat_cocok: 15, cocok: 8, cukup: 3, kurang: -5 };

function cosine(a: Vec, b: readonly number[]): number {
  let ab = 0;
  let aa = 0;
  let bb = 0;
  for (let i = 0; i < 6; i++) {
    ab += a[i]! * b[i]!;
    aa += a[i]! * a[i]!;
    bb += b[i]! * b[i]!;
  }
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}

export interface Compatibility {
  tier: Tier;
  score: number;
  /** Penjelasan singkat untuk pemain (bahasa Indonesia; diterjemahkan di UI). */
  notes: string[];
}

/** Nilai kecocokan resep dasar + bahan tambahan. Deterministik (server & client menghasilkan angka sama). */
export function compatibility(base: MpRecipe, extras: readonly string[]): Compatibility {
  const notes: string[] = [];
  if (extras.length < 1 || extras.length > QUALITY_CONFIG.maxExtras || new Set(extras).size !== extras.length) return { tier: 'tidak', score: 0, notes: ['jumlah'] };
  if (extras.some((e) => !FLAVOR[e] || !RECIPE_EXTRA_CHOICES.includes(e) || base.ingredients[e] !== undefined)) return { tier: 'tidak', score: 0, notes: ['bahan'] };
  const sum = [0, 0, 0, 0, 0, 0];
  for (const [id, qty] of Object.entries(base.ingredients)) {
    const v = FLAVOR[id];
    if (v) for (let i = 0; i < 6; i++) sum[i] = (sum[i] ?? 0) + v[i]! * qty;
  }
  let score = extras.reduce((a, e) => a + cosine(FLAVOR[e]!, sum), 0) / extras.length;
  const all = [...Object.keys(base.ingredients), ...extras];
  const clashes = CLASH.filter(([a, b]) => all.includes(a) && all.includes(b) && (extras.includes(a) || extras.includes(b))).length;
  if (clashes) notes.push('tabrakan');
  score -= 0.35 * clashes;
  const drink = base.category === 'minuman';
  const wrongDomain = extras.filter((e) => (drink ? SAVORY.has(e) : DRINK_ONLY.has(e))).length;
  if (wrongDomain) notes.push(drink ? 'lauk_di_minuman' : 'minuman_di_makanan');
  score -= 0.5 * wrongDomain;
  if (extras.length > 1) notes.push('banyak_bahan');
  score -= 0.08 * (extras.length - 1);
  score = Math.round(score * 1000) / 1000;
  const tier: Tier = score >= 0.85 ? 'sangat_cocok' : score >= 0.68 ? 'cocok' : score >= 0.5 ? 'cukup' : score >= 0.33 ? 'kurang' : 'tidak';
  return { tier, score, notes };
}

/** Bahan lengkap resep sendiri (resep dasar + 1 satuan tiap bahan tambahan). */
export function ownIngredients(base: MpRecipe, extras: readonly string[]): Record<string, number> {
  const out: Record<string, number> = { ...base.ingredients };
  for (const e of extras) out[e] = (out[e] ?? 0) + 1;
  return out;
}

/** Harga jual dasar resep sendiri: harga resep dasar + 2× biaya bahan tambahan, dibulatkan Rp500. */
export function ownSalePrice(base: MpRecipe, extras: readonly string[]): number {
  const extra = extras.reduce((a, e) => a + ingredientUnitCost(e), 0);
  return Math.max(500, Math.round((base.salePrice + 2 * extra) / 500) * 500);
}

/** Bentuk resep sendiri sebagai MpRecipe agar dipakai jalur masak/menu/harga yang sama. */
export function ownAsRecipe(own: { id: string; name: string; base: string; extras: readonly string[] }): MpRecipe | null {
  const base = RECIPE_BY_ID.get(own.base);
  if (!base) return null;
  return { id: own.id, name: own.name, category: base.category, salePrice: ownSalePrice(base, own.extras), ingredients: ownIngredients(base, own.extras), unlock: { type: 'start' }, shelfLifeDays: base.shelfLifeDays };
}

export function ownPriceBounds(own: { id: string; name: string; base: string; extras: readonly string[] }): { min: number; max: number } | null {
  const r = ownAsRecipe(own);
  return r ? priceBounds(r) : null;
}

/** Nama resep: huruf, angka, spasi, tanda hubung & apostrof. */
export function normalizeRecipeName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}
export function recipeNameOk(name: string): boolean {
  return name.length >= QUALITY_CONFIG.nameMin && name.length <= QUALITY_CONFIG.nameMax && /^[\p{L}\p{N} '\-]+$/u.test(name);
}

/** Bahan yang bisa ditambahkan (ada di katalog barang). */
export function extraAllowed(id: string): boolean {
  return RECIPE_EXTRA_CHOICES.includes(id) && GOOD_BY_ID.has(id);
}

// ------------------------------------------------------------------------------------------- lisensi

/** Batas bayaran lisensi per porsi: 0 … 30% harga dasar resep (dibulatkan Rp100). */
export function maxLicenseFee(salePrice: number): number {
  return Math.floor((salePrice * QUALITY_CONFIG.maxFeeRatio) / 100) * 100;
}

// ------------------------------------------------------------------------------------------- minigame racik

/**
 * Urutan memasak: panaskan dulu (minyak/arang), bumbu, bahan utama & lauk, bahan pokok (nasi/mi/roti), cairan,
 * saus & pemanis, terakhir yang dingin/segar. Bahan dengan tahap sama boleh bertukar posisi.
 */
const COOK_STAGE: Record<string, number> = {
  minyak: 0,
  arang: 0,
  bawang: 1,
  cabai: 1,
  jahe: 1,
  telur: 2,
  sosis: 2,
  tempe: 2,
  tahu: 2,
  ati_ampela: 2,
  ayam: 2,
  usus: 2,
  bakso: 2,
  pisang: 2,
  jagung: 2,
  kacang: 2,
  beras: 3,
  mi_instan: 3,
  bihun: 3,
  roti: 3,
  air_minum: 4,
  air_mineral: 4,
  susu: 4,
  teh: 4,
  kopi: 4,
  kecap: 5,
  gula: 5,
  sirup: 5,
  cokelat: 5,
  es_batu: 6,
  jeruk: 6,
};
export const COOK_STAGE_HINT = ['panaskan', 'bumbu', 'bahan utama', 'pokok', 'cairan', 'saus & manis', 'dingin/segar'] as const;

export function cookStage(id: string): number {
  return COOK_STAGE[id] ?? 3;
}

/** Nilai urutan racik → bonus mutu (dihitung server). Urutan harus berisi tepat semua bahan resep. */
export function orderBonus(ingredients: Record<string, number>, order: readonly string[] | undefined): number {
  if (!order) return 0;
  const ids = Object.keys(ingredients);
  if (order.length !== ids.length || new Set(order).size !== order.length || !order.every((o) => ids.includes(o))) return 0;
  if (ids.length < 2) return QUALITY_CONFIG.orderBonusFull;
  let correctPairs = 0;
  for (let i = 1; i < order.length; i++) if (cookStage(order[i - 1]!) <= cookStage(order[i]!)) correctPairs++;
  if (correctPairs === order.length - 1) return QUALITY_CONFIG.orderBonusFull;
  return correctPairs >= Math.ceil((order.length - 1) / 2) ? QUALITY_CONFIG.orderBonusPartial : 0;
}
