import { VOUCHERS, themeById, type BoosterPassKind, type ItemId, type ThemeId } from '../config/premiumConfig';
import { tr } from '../i18n/i18n';

/**
 * Nama item, booster, dan tema untuk tampilan. Dipisah dari PremiumService supaya modul bersama
 * (mis. src/premium/offers.ts yang juga dipakai server pembayaran) tidak ikut memuat kode permainan.
 */

export function boosterPassName(kind: BoosterPassKind): string {
  switch (kind) {
    case 'income':
      return tr('Booster Income Pass');
    case 'customers':
      return tr('Booster Customers Pass');
    case 'storage':
      return tr('Booster Storage Pass');
  }
}

export function itemName(id: ItemId): string {
  switch (id) {
    case 'booster_customer':
      return tr('Booster Customers Pass (1 hari)');
    case 'booster_revenue':
      return tr('Booster Income Pass (1 hari)');
    case 'booster_storage':
      return tr('Booster Storage Pass (1 hari)');
    case 'lucky_box':
      return tr('Lucky Box');
    case 'lucky_box_special':
      return tr('Lucky Box Spesial');
    case 'lucky_box_premium':
      return tr('Lucky Box Premium');
    case 'ingredient_pack':
      return tr('Paket Bahan Baku');
    case 'ingredient_pack_premium':
      return tr('Paket Bahan Eksklusif');
    case 'voucher_upgrade':
      return tr('Voucher Upgrade −{pct}%', { pct: Math.round(VOUCHERS.upgrade.discount * 100) });
    case 'voucher_branch':
      return tr('Voucher Ekspansi Cabang −{pct}%', { pct: Math.round(VOUCHERS.branch.discount * 100) });
  }
}

/** "Tema X" / "Lingkungan X" / "Event X" menurut jenis tema. */
export function themeLabel(themeId: ThemeId | string): string {
  const t = themeById(themeId as ThemeId);
  const name = t?.name ?? themeId;
  if (t?.category === 'lingkungan') return tr('Lingkungan {name}', { name });
  if (t?.category === 'event') return tr('Event {name}', { name });
  return tr('Tema {name}', { name });
}
