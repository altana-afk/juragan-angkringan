import { PRODUCTS } from '../../../src/config/premiumConfig';
/**
 * KATALOG HARGA SERVER (sumber kebenaran harga & isi produk berbayar).
 * Klien hanya mengirim `productId`; harga & jumlah diamond SELALU diambil dari sini, bukan dari game.
 * Jika harga diubah, samakan juga src/config/premiumConfig.ts (PRODUCTS) supaya tampilan di game cocok.
 * tests/payments.test.ts memeriksa keduanya tetap sama.
 */
export type ServerProductKind = 'theme' | 'diamonds' | 'pass' | 'perm_booster' | 'monthly_pass';

export interface ServerProduct {
  id: string;
  kind: ServerProductKind;
  /** Nama di tagihan pembayaran (maks. 50 karakter untuk Midtrans). */
  name: string;
  price: number;
  diamonds?: number;
  bonusDiamonds?: number;
  /** Hanya didapat sebagai hadiah (Monthly Pass): tidak bisa dibeli, tapi tercatat sebagai kepemilikan. */
  rewardOnly?: boolean;
}

export const SERVER_PRODUCTS: readonly ServerProduct[] = [
  { id: 'theme_modern_urban', kind: 'theme', name: 'Tema Modern Urban', price: 15_000 },
  { id: 'theme_traditional_nusantara', kind: 'theme', name: 'Tema Traditional Nusantara', price: 15_000 },
  { id: 'theme_neon_street', kind: 'theme', name: 'Tema Neon Street', price: 19_000 },
  { id: 'theme_premium_gold', kind: 'theme', name: 'Tema Premium Gold', price: 25_000 },
  { id: 'diamond_starter', kind: 'diamonds', name: 'Starter Diamond (60)', price: 15_000, diamonds: 60 },
  { id: 'diamond_small', kind: 'diamonds', name: 'Small Diamond (130)', price: 29_000, diamonds: 120, bonusDiamonds: 10 },
  { id: 'diamond_medium', kind: 'diamonds', name: 'Medium Diamond (350)', price: 75_000, diamonds: 300, bonusDiamonds: 50 },
  { id: 'diamond_large', kind: 'diamonds', name: 'Large Diamond (750)', price: 149_000, diamonds: 600, bonusDiamonds: 150 },
  { id: 'diamond_ultimate', kind: 'diamonds', name: 'Ultimate Diamond (1600)', price: 299_000, diamonds: 1_200, bonusDiamonds: 400 },
  { id: 'diamond_ultimate_v2', kind: 'diamonds', name: 'Ultimate Diamond (6000)', price: 799_000, diamonds: 5_000, bonusDiamonds: 1_000 },
  { id: 'angkringan_pass', kind: 'pass', name: 'Angkringan Pass', price: 249_000 },
  // 0.27.0
  { id: 'perm_booster_income', kind: 'perm_booster', name: 'Booster Income Pass Permanent', price: 49_000 },
  { id: 'perm_booster_customers', kind: 'perm_booster', name: 'Booster Customers Pass Permanent', price: 49_000 },
  { id: 'perm_booster_storage', kind: 'perm_booster', name: 'Booster Storage Pass Permanent', price: 79_000 },
  { id: 'monthly_pass', kind: 'monthly_pass', name: 'Monthly Pass (1 season)', price: 129_000 },
  // Tema hadiah Monthly Pass: dibuat otomatis dari src/config/seasonThemes.ts (tidak bisa dibeli).
  ...PRODUCTS.filter((p) => p.rewardOnly).map((p): ServerProduct => ({ id: p.id, kind: 'theme', name: p.name, price: 0, rewardOnly: true })),
];

/** Kepemilikan Monthly Pass disimpan per season sebagai product_id ini di tabel entitlements. */
export function monthlyPassEntitlement(season: number): string {
  return `monthly_pass:${season}`;
}

export function serverProduct(id: string): ServerProduct | undefined {
  return SERVER_PRODUCTS.find((p) => p.id === id);
}

/** Produk yang hanya bisa dimiliki sekali (tidak bisa dibeli dua kali). */
export function isNonConsumable(p: ServerProduct): boolean {
  return p.kind === 'theme' || p.kind === 'pass' || p.kind === 'perm_booster';
}
