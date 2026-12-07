/**
 * Perencana tindakan bot. Murni: dari keadaan yang sudah dibaca, menghasilkan daftar aksi
 * (bentuk yang sama dengan pesan `act` dari client). Eksekusinya dilakukan runner lewat
 * jalur perintah room, sehingga validator & aturan berlaku sama seperti pemain biasa.
 *
 * Rutinitas jualan: menetapkan harga menu, belanja bahan, dan masak ulang untuk resep favorit
 * serta resep sendiri bot. Langkah strategis lain (tanah, pasar, saham, kelompok, pegawai, …)
 * ada di `strategy.ts`.
 */
import { RECIPE_BY_ID, hashString, ingredientUnitCost, priceBounds, rng, type MpRecipe } from '../../../../src/multiplayer/shared/stall/stallRules';
import type { BotPersona } from './persona';

export type PlannedAct =
  | { a: 'setPrice'; recipe: string; price: number }
  | { a: 'buyGoods'; item: string; qty: number }
  | { a: 'cook'; recipe: string; qty: number };

export interface PlanInput {
  persona: BotPersona;
  /** Resep yang sudah terbuka untuk stall ini. */
  unlocked: readonly string[];
  /** Harga menu saat ini (resep → harga). Resep tidak ada = belum dijual. */
  menuPrice: ReadonlyMap<string, number>;
  /** Porsi siap jual per resep. */
  stockOf: (recipe: string) => number;
  /** Bahan di gudang per item. */
  pantryOf: (item: string) => number;
  /** Saldo saat ini (Rp). */
  balance: number;
  /** Resep sendiri bot yang ikut dijual (sudah dalam bentuk resep lengkap). */
  own?: readonly MpRecipe[];
  /** Sisa kapasitas gudang (satuan). Tidak diisi = tidak dibatasi. */
  storageFree?: number;
  /**
   * Resep pemain lain yang sudah dilisensi bot. Bahannya rahasia pemilik (bot hanya tahu yang terlihat semua
   * pemain: harga dasar, modal per porsi, biaya lisensi), jadi bot memasaknya langsung: server membeli bahan
   * yang kurang dari pasar NPC saat memasak.
   */
  licensed?: readonly { id: string; salePrice: number; unitCost: number; fee: number }[];
  /** Porsi maksimal sekali masak (aturan server, naik dengan upgrade). Tidak diisi = tidak dibatasi. */
  maxCook?: number;
  /** Hari WIB, untuk variasi harga harian (`priceJitter`). Tidak diisi = harga tanpa variasi. */
  day?: number;
}

/**
 * Batas aksi rutin per tick. Batas laju server 16 pesan sekaligus; sisa 2 untuk langkah strategis,
 * jadi bot tidak pernah ditolak karena terlalu cepat.
 */
export const MAX_ACTS_PER_TICK = 14;
const PRICE_STEP = 500;

function roundPrice(n: number): number {
  return Math.round(n / PRICE_STEP) * PRICE_STEP;
}

/** Faktor harga harian per resep: sama sepanjang hari, berganti esok hari (orang tidak menghitung harga tiap menit). */
function dayFactor(p: BotPersona, recipeId: string, day: number | undefined): number {
  const j = p.priceJitter ?? 0;
  if (!j || day === undefined) return 1;
  return 1 + (rng(hashString(`${p.seed}:${day}:${recipeId}:price`))() * 2 - 1) * j;
}

/** Harga target bot untuk sebuah resep: harga dasar × markup persona (± variasi harian), dibatasi aturan harga. */
export function targetPrice(p: BotPersona, recipe: MpRecipe, day?: number): number {
  const b = priceBounds(recipe);
  return Math.min(b.max, Math.max(b.min, roundPrice(recipe.salePrice * p.markup * dayFactor(p, recipe.id, day))));
}

export function planTurn(input: PlanInput): PlannedAct[] {
  const { persona: p } = input;
  const acts: PlannedAct[] = [];
  // Sisa saldo yang diperkirakan selama tindakan tick ini (biaya bahan dikurangi di sini).
  let budget = input.balance * (p.spendShare ?? 0.3);
  const batch = Math.max(1, Math.min(p.batch, input.maxCook ?? p.batch));

  const active: MpRecipe[] = [];
  for (const id of p.favorites) {
    const recipe = RECIPE_BY_ID.get(id);
    if (recipe && input.unlocked.includes(id)) active.push(recipe);
  }
  for (const r of input.own ?? []) active.push(r);

  for (const recipe of active) {
    const id = recipe.id;

    const want = targetPrice(p, recipe, input.day);
    const current = input.menuPrice.get(id);
    if (current !== want) acts.push({ a: 'setPrice', recipe: id, price: want });

    if (input.stockOf(id) >= p.restockBelow) continue;

    // Satu aksi masak saja: server memakai bahan di gudang lebih dulu lalu membeli kekurangannya dari pasar NPC
    // (sama seperti pemain yang memasak tanpa belanja dulu). Ini jauh lebih hemat tulisan database daripada
    // membeli tiap bahan dengan aksi terpisah. Biaya bahan yang kurang diperkirakan +30% untuk event harga.
    let cost = 0;
    for (const [item, perPortion] of Object.entries(recipe.ingredients)) {
      const missing = perPortion * batch - input.pantryOf(item);
      if (missing > 0) cost += ingredientUnitCost(item) * missing * 1.3;
    }
    if (cost > budget) continue;
    budget -= cost;
    acts.push({ a: 'cook', recipe: id, qty: batch });
  }

  for (const l of input.licensed ?? []) {
    const b = priceBounds({ salePrice: l.salePrice } as MpRecipe);
    const want = Math.min(b.max, Math.max(b.min, roundPrice(l.salePrice * p.markup * dayFactor(p, l.id, input.day))));
    if (input.menuPrice.get(l.id) !== want) acts.push({ a: 'setPrice', recipe: l.id, price: want });
    if (input.stockOf(l.id) >= p.restockBelow) continue;
    // Modal per porsi bisa naik saat event kelangkaan: beri ruang 30%.
    const cost = Math.ceil((l.unitCost * 1.3 + l.fee) * batch);
    if (cost > budget) continue;
    budget -= cost;
    acts.push({ a: 'cook', recipe: l.id, qty: batch });
  }

  return acts.slice(0, MAX_ACTS_PER_TICK);
}
