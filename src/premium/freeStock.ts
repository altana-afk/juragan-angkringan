import type { GameState, StockBatch } from '../core/GameState';
import type { Catalog } from '../data/catalog';
import { maxPortionsPerOrder } from '../systems/CookingSystem';
import { effectsOf } from '../systems/UpgradeSystem';
import { addStock, totalQty } from '../systems/InventorySystem';
import { shelfBonus } from '../systems/BranchSupplySystem';
import { effectSources } from './modifiers';

/**
 * Porsi gratis (bonus stok harian dari Angkringan Pass & Booster Pass, dan Mass Food Stock).
 *
 * Aturan:
 * - Hanya menu yang sudah terbuka ("memenuhi syarat"), termasuk racikan Food Lab yang ada di menu.
 * - Batas kapasitas per menu = porsi maksimum sekali masak (40 + upgrade wajan/kompor/gerobak).
 *   Bonus hanya mengisi sampai batas itu, jadi stok tidak menumpuk tanpa batas.
 * - Modal porsi gratis = Rp0 (HPP jujur), kedaluwarsa sama seperti hasil masak hari itu.
 */

/** Batas stok per menu untuk porsi gratis. */
export function stockCapPerMenu(state: Readonly<GameState>): number {
  return maxPortionsPerOrder(state) * 2;
}

/** Hitung porsi yang akan diterima per menu tanpa mengubah state (untuk pratinjau di UI). */
export function previewFreePortions(state: Readonly<GameState>, group: Readonly<Record<string, StockBatch[]>>, perMenu: number): Record<string, number> {
  const cap = stockCapPerMenu(state);
  const out: Record<string, number> = {};
  for (const id of state.unlockedRecipes) {
    const room = Math.max(0, cap - totalQty(group[id]));
    const add = Math.min(perMenu, room);
    if (add > 0) out[id] = add;
  }
  return out;
}

function expiryFor(state: Readonly<GameState>, catalog: Catalog, recipeId: string, extraShelf: number): number {
  const recipe = catalog.recipe(recipeId);
  const fx = effectsOf(state);
  return state.calendar.day + recipe.shelfLifeDays + fx.productShelfDays + (recipe.category === 'minuman' ? fx.drinkShelfDays : 0) + extraShelf;
}

/** Tambahkan porsi gratis ke stok produk angkringan utama. Mengembalikan porsi per menu yang benar-benar ditambahkan. */
export function addFreePortionsMain(draft: GameState, catalog: Catalog, perMenu: number): Record<string, number> {
  const plan = previewFreePortions(draft, draft.inventory.products, perMenu);
  for (const [id, qty] of Object.entries(plan)) addStock(draft.inventory.products, id, qty, expiryFor(draft, catalog, id, 0), 0);
  return plan;
}

export interface PassStockResult {
  main: Record<string, number>;
  /** Slot cabang → porsi per menu. */
  branches: Record<number, Record<string, number>>;
}

const sum = (r: Record<string, number>): number => Object.values(r).reduce((s, n) => s + n, 0);

export function portionsTotal(r: PassStockResult): number {
  return sum(r.main) + Object.values(r.branches).reduce((s, b) => s + sum(b), 0);
}

/**
 * Bonus stok harian dari SEMUA sumber premium yang aktif (Angkringan Pass +10, Booster Income/Customers Pass
 * sementara +5 masing-masing, Booster Income/Customers Pass permanen +5 masing-masing; cabang hanya dari Pass).
 *
 * Aman dipanggil berkali-kali (CLAIM LEDGER): setiap sumber × tujuan (utama / tiap cabang) dicatat dengan hari game
 * terakhir menerima bonus, jadi muat ulang, membuka ulang game, atau memanggil fungsi ini dua kali pada hari yang
 * sama tidak menggandakan bonus. Booster yang baru dibeli saat persiapan langsung memberi bonusnya hari itu.
 * Hanya diberikan saat fase persiapan.
 *
 * Cabang yang memenuhi syarat = cabang yang sedang buka. Cabang baru menerima bonus mulai pergantian hari
 * berikutnya (atau langsung jika dibuka sebelum bonus hari itu dibagikan), sama seperti cabang lain.
 */
export function grantPassDailyStock(draft: GameState, catalog: Catalog): PassStockResult {
  const result: PassStockResult = { main: {}, branches: {} };
  if (draft.phase !== 'persiapan' || draft.bankrupt) return result;
  const day = draft.calendar.day;
  const pm = draft.premium;
  const sources = effectSources(draft);
  for (const src of sources) {
    const per = src.effects.mainStockPerMenu ?? 0;
    if (per <= 0) continue;
    const last = src.id === 'pass' ? pm.passStockDay : pm.stockDays[src.id] ?? 0;
    if (last >= day) continue;
    const added = addFreePortionsMain(draft, catalog, per);
    for (const [id, n] of Object.entries(added)) result.main[id] = (result.main[id] ?? 0) + n;
    if (src.id === 'pass') pm.passStockDay = day;
    else pm.stockDays[src.id] = day;
  }
  const branchPer = sources.reduce((n, src) => n + (src.effects.branchStockPerMenu ?? 0), 0);
  if (branchPer <= 0) return result;
  for (const b of draft.branches.list) {
    if (!b.open || (pm.branchStockDays[b.slot] ?? 0) >= day) continue;
    const plan = previewFreePortions(draft, b.stock, branchPer);
    for (const [id, qty] of Object.entries(plan)) {
      addStock(b.stock, id, qty, expiryFor(draft, catalog, id, shelfBonus(b)), 0);
      // Masuk "stok awal hari" supaya laporan cabang (diterima/terjual/tersisa) tetap seimbang.
      b.dayStart[id] = (b.dayStart[id] ?? 0) + qty;
    }
    pm.branchStockDays[b.slot] = day;
    result.branches[b.slot] = plan;
  }
  return result;
}
