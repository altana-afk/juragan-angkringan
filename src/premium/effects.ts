import { BOOSTER_PASS_KINDS, DIAMOND_SHOP, INGREDIENT_PACK, INGREDIENT_PACK_PREMIUM, type BoosterPassKind, type VoucherKind } from '../config/premiumConfig';
import type { GameState } from '../core/GameState';
import type { Catalog } from '../data/catalog';
import { eraseLoan, loanOutstanding } from '../systems/BankSystem';
import { storageCapacity, storedUnits } from '../systems/EconomySystem';
import { addStock } from '../systems/InventorySystem';
import { effectsOf } from '../systems/UpgradeSystem';
import { GameRuleError } from '../systems/rules';
import { addFreePortionsMain, previewFreePortions } from './freeStock';
import { tr } from '../i18n/i18n';

/**
 * Efek premium pada SAVE (GameState). Semua fungsi murni terhadap draft & melempar GameRuleError
 * sebelum mengubah apa pun jika syarat tidak terpenuhi. Pemotongan diamond/item dilakukan PremiumService
 * dalam transaksi yang sama, jadi transaksi gagal tidak mengurangi saldo.
 */

function requireActive(draft: GameState): void {
  if (draft.bankrupt) throw new GameRuleError('bankrupt', tr('Usaha sudah bangkrut. Mulai permainan baru.'));
}

/** Uang kas dari diamond / hadiah: masuk kas, dicatat di luar laba usaha. */
export function addPremiumCash(draft: GameState, cash: number): void {
  requireActive(draft);
  if (!Number.isInteger(cash) || cash < 0) throw new GameRuleError('amount-invalid', tr('Jumlah uang tidak valid.'));
  if (!cash) return;
  draft.player.money += cash;
  draft.ledger.premiumCash = (draft.ledger.premiumCash ?? 0) + cash;
}

// ---------------------------------------------------------------- Debt Eraser

/** Harga Debt Eraser dalam diamond untuk utang saat ini (0 = tidak ada utang). */
export function debtEraserCost(state: Readonly<GameState>): number {
  const debt = loanOutstanding(state.bank.loan);
  if (debt <= 0) return 0;
  return Math.max(DIAMOND_SHOP.debtEraserMinDiamonds, Math.ceil(debt / DIAMOND_SHOP.debtEraserCashPerDiamond));
}

export function applyDebtEraser(draft: GameState): number {
  requireActive(draft);
  return eraseLoan(draft);
}

// ---------------------------------------------------------------- Mass Food Stock

export function massStockPreview(state: Readonly<GameState>): Record<string, number> {
  return previewFreePortions(state, state.inventory.products, DIAMOND_SHOP.massStockPortions);
}

export function applyMassStock(draft: GameState, catalog: Catalog): Record<string, number> {
  requireActive(draft);
  if (draft.phase === 'evaluasi') throw new GameRuleError('wrong-phase', tr('Angkringan sudah tutup. Pakai Mass Food Stock saat persiapan atau berjualan.'));
  const added = addFreePortionsMain(draft, catalog, DIAMOND_SHOP.massStockPortions);
  if (!Object.keys(added).length) throw new GameRuleError('stock-full', tr('Semua menu sudah mencapai batas stok. Tidak ada porsi yang bisa ditambahkan.'));
  return added;
}

// ---------------------------------------------------------------- Booster Pass (0.27.0)

/**
 * Tetapkan Booster Pass sementara yang berlaku pada hari game ini, dari dompet (waktu nyata).
 * - Hari game baru → daftar diganti dengan booster yang aktif saat ini.
 * - Hari game yang sama → booster aktif DITAMBAHKAN, tidak pernah dikurangi (booster yang habis di tengah hari game
 *   tetap berlaku sampai hari game itu selesai, supaya laporan harian konsisten).
 * Mengembalikan true bila ada yang berubah.
 */
export function setDayBoosters(draft: GameState, activeNow: readonly BoosterPassKind[]): boolean {
  const day = draft.calendar.day;
  const cur = draft.premium.dayBoosters;
  const kinds = cur.day === day ? [...new Set([...cur.kinds, ...activeNow])] : [...new Set(activeNow)];
  const sorted = BOOSTER_PASS_KINDS.filter((k) => kinds.includes(k));
  if (cur.day === day && sorted.length === cur.kinds.length) return false;
  draft.premium.dayBoosters = { day, kinds: sorted };
  return true;
}

/** Salin kepemilikan Booster Pass permanen ke save (sumber: akun). Mengembalikan true bila berubah. */
export function setPermBoosters(draft: GameState, owned: readonly BoosterPassKind[]): boolean {
  const next = BOOSTER_PASS_KINDS.filter((k) => owned.includes(k));
  if (next.length === draft.premium.perms.length && next.every((k, i) => draft.premium.perms[i] === k)) return false;
  draft.premium.perms = next;
  return true;
}

// ---------------------------------------------------------------- voucher (0.27.0)

/** Pindahkan voucher dari dompet ke save (siap dipakai saat membeli upgrade / membuka cabang). */
export function addVoucher(draft: GameState, kind: VoucherKind): void {
  requireActive(draft);
  draft.premium.vouchers[kind] += 1;
}

// ---------------------------------------------------------------- paket bahan

/** Satuan bahan dalam paket yang benar-benar dikenal katalog. */
export function ingredientPackUnits(catalog: Catalog, contents: Readonly<Record<string, number>> = INGREDIENT_PACK): number {
  return Object.entries(contents).filter(([id]) => catalog.hasIngredient(id)).reduce((s, [, n]) => s + n, 0);
}

/** Buka paket bahan (biasa, atau Paket Bahan Eksklusif dengan `premium`). */
export function applyIngredientPack(draft: GameState, catalog: Catalog, packs = 1, premium = false): number {
  requireActive(draft);
  const contents = premium ? INGREDIENT_PACK_PREMIUM : INGREDIENT_PACK;
  const units = ingredientPackUnits(catalog, contents) * packs;
  const stored = storedUnits(draft);
  const capacity = storageCapacity(draft);
  if (stored + units > capacity) {
    throw new GameRuleError('storage-full', tr('Gudang tidak muat: terisi {stored}/{capacity}, paket ini {units} satuan. Pakai atau buang bahan dulu.', { stored, capacity, units }));
  }
  const fx = effectsOf(draft);
  const day = draft.calendar.day;
  for (const [id, per] of Object.entries(contents)) {
    if (!catalog.hasIngredient(id)) continue;
    const def = catalog.ingredient(id);
    const expires = def.shelfLifeDays === null ? null : day + def.shelfLifeDays + fx.ingredientShelfDays + (def.chilled ? fx.chilledShelfDays : 0) - 1;
    addStock(draft.inventory.ingredients, id, per * packs, expires, 0);
  }
  return units;
}

// ---------------------------------------------------------------- Lucky Box

export { rollLuckyBox, type LuckyResult } from './lucky';
