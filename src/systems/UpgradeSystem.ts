import upgradesJsonBase from '../data/upgrades.json';
import upgradesJsonEn from '../i18n/en/data/upgrades.json';
import type { GameState } from '../core/GameState';
import { formatRupiah } from '../utils/formatting';
import { GameRuleError } from './rules';
import { VOUCHERS } from '../config/premiumConfig';
import { localizeData, tr } from '../i18n/i18n';

// Teks data dalam bahasa aktif (tumpangan terjemahan Inggris di src/i18n/en/data/).
const upgradesJson = localizeData(upgradesJsonBase, upgradesJsonEn);

export type UpgradeCategory = 'gerobak' | 'peralatan' | 'kapasitas' | 'lingkungan' | 'online';

/** Efek upgrade. Semua angka dijumlahkan dari upgrade yang dimiliki; `variants` mengganti tampilan objek peta. */
export interface UpgradeEffects {
  /** Level usaha (diambil nilai tertinggi): membuka menu "level". */
  businessLevel?: number;
  /** + skor kepuasan per rombongan. */
  satisfaction?: number;
  /** + kedatangan (0,05 = +5%). */
  arrivalBonus?: number;
  newCustomerBonus?: number;
  /** + menit kesabaran menunggu tempat. */
  patience?: number;
  /** Pengurangan waktu memesan (0,35 = 35% lebih cepat). */
  serviceSpeed?: number;
  /** + porsi maksimum sekali masak. */
  maxCookPortions?: number;
  /** + hari umur simpan produk matang. */
  productShelfDays?: number;
  /** + hari umur simpan bahan yang bisa basi. */
  ingredientShelfDays?: number;
  /** + hari umur simpan minuman matang (kulkas). */
  drinkShelfDays?: number;
  /** + hari umur simpan bahan dingin: es batu, air, susu (kulkas). */
  chilledShelfDays?: number;
  /** + kepuasan saat panas terik (kipas angin). */
  heatComfort?: number;
  /** + kepuasan saat hujan (terpal). */
  rainComfort?: number;
  /** Mengurangi penurunan pengunjung saat hujan (0,15 = +15 poin dari 75%). */
  rainShelter?: number;
  /** + kapasitas gudang bahan (satuan). */
  storage?: number;
  /** + kursi (lewat objek & kursi berpersyaratan di peta). */
  seats?: number;
  /** + minat terhadap minuman (0,25 = +25%). */
  drinkAppeal?: number;
  /** + batas pesanan online per hari (sistem pemesanan). */
  onlineLimit?: number;
  /** Perjalanan kurir sendiri lebih cepat (0,25 = 25%). */
  courierSpeed?: number;
  /** + menit makanan tetap hangat saat diantar kurir sendiri (kotak termos). */
  thermal?: number;
  /** Kucing peliharaan: mencegah kucing liar mencuri dagangan (0.18.0). */
  petCat?: number;
  /** id objek peta → varian tampilan */
  variants?: Record<string, string>;
}

export interface UpgradeDef {
  readonly id: string;
  readonly category: UpgradeCategory;
  readonly name: string;
  readonly cost: number;
  readonly requires: { readonly upgrades?: readonly string[]; readonly popularity?: number; readonly day?: number };
  readonly effects: UpgradeEffects;
  readonly description: string;
}

export const UPGRADE_CATEGORIES: readonly { id: UpgradeCategory; label: string }[] = [
  { id: 'gerobak', label: tr('Gerobak') },
  { id: 'peralatan', label: tr('Peralatan') },
  { id: 'kapasitas', label: tr('Kapasitas') },
  { id: 'lingkungan', label: tr('Lingkungan') },
  { id: 'online', label: tr('Pesanan online') },
];

export function parseUpgrades(raw: unknown): UpgradeDef[] {
  const list = (raw as { upgrades?: unknown }).upgrades;
  if (!Array.isArray(list)) throw new Error('[Data upgrade] upgrades.json harus berisi "upgrades"');
  const ids = new Set<string>();
  const out = list.map((u: Record<string, unknown>, i) => {
    if (typeof u.id !== 'string' || ids.has(u.id)) throw new Error(`[Data upgrade] id #${i} tidak valid/ganda`);
    ids.add(u.id);
    if (!UPGRADE_CATEGORIES.some((c) => c.id === u.category)) throw new Error(`[Data upgrade] ${u.id}: kategori tidak dikenal`);
    if (typeof u.cost !== 'number' || u.cost <= 0 || !Number.isInteger(u.cost)) throw new Error(`[Data upgrade] ${u.id}: cost tidak valid`);
    return u as unknown as UpgradeDef;
  });
  for (const u of out) for (const r of u.requires.upgrades ?? []) if (!ids.has(r)) throw new Error(`[Data upgrade] ${u.id} butuh upgrade tak dikenal ${r}`);
  return out;
}

export const UPGRADES: readonly UpgradeDef[] = parseUpgrades(upgradesJson);

export function upgradeById(id: string): UpgradeDef {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u) throw new GameRuleError('upgrade-unknown', tr('Upgrade "{id}" tidak dikenal', { id }));
  return u;
}

export interface TotalEffects extends Required<Omit<UpgradeEffects, 'variants'>> {
  variants: Record<string, string>;
}

/** Jumlahkan efek semua upgrade yang dimiliki (urutan pembelian menentukan varian yang menang). */
export function totalEffects(owned: readonly string[]): TotalEffects {
  const t: TotalEffects = {
    businessLevel: 1, satisfaction: 0, arrivalBonus: 0, newCustomerBonus: 0, patience: 0, serviceSpeed: 0,
    maxCookPortions: 0, productShelfDays: 0, ingredientShelfDays: 0, drinkShelfDays: 0, chilledShelfDays: 0, heatComfort: 0, rainComfort: 0, rainShelter: 0, storage: 0, seats: 0, drinkAppeal: 0, onlineLimit: 0, courierSpeed: 0, thermal: 0, petCat: 0, variants: {},
  };
  for (const id of owned) {
    const e = upgradeById(id).effects;
    t.businessLevel = Math.max(t.businessLevel, e.businessLevel ?? 1);
    for (const k of ['satisfaction', 'arrivalBonus', 'newCustomerBonus', 'patience', 'serviceSpeed', 'maxCookPortions', 'productShelfDays', 'ingredientShelfDays', 'drinkShelfDays', 'chilledShelfDays', 'heatComfort', 'rainComfort', 'rainShelter', 'storage', 'seats', 'drinkAppeal', 'onlineLimit', 'courierSpeed', 'thermal', 'petCat'] as const) {
      t[k] += e[k] ?? 0;
    }
    Object.assign(t.variants, e.variants ?? {});
  }
  t.serviceSpeed = Math.min(0.7, t.serviceSpeed);
  return t;
}

export const effectsOf = (state: Readonly<GameState>): TotalEffects => totalEffects(state.upgrades);

/** Potongan Voucher Upgrade untuk harga ini (0 bila tidak ada voucher). */
export function upgradeVoucherDiscount(state: Readonly<GameState>, cost: number): number {
  if ((state.premium?.vouchers?.upgrade ?? 0) <= 0) return 0;
  return Math.min(VOUCHERS.upgrade.maxCash, Math.round(cost * VOUCHERS.upgrade.discount));
}

/** Harga upgrade yang dibayar (dengan Voucher Upgrade bila dipakai). */
export function upgradePrice(state: Readonly<GameState>, u: UpgradeDef, useVoucher = false): number {
  return u.cost - (useVoucher ? upgradeVoucherDiscount(state, u.cost) : 0);
}

/** Alasan upgrade belum bisa dibeli (kosong = bisa). */
export function upgradeBlockers(state: Readonly<GameState>, u: UpgradeDef, useVoucher = false): string[] {
  const reasons: string[] = [];
  if (state.upgrades.includes(u.id)) return [tr('Sudah dimiliki')];
  for (const r of u.requires.upgrades ?? []) if (!state.upgrades.includes(r)) reasons.push(tr('Butuh {name}', { name: upgradeById(r).name }));
  if (u.requires.popularity !== undefined && state.player.popularity < u.requires.popularity) reasons.push(tr('Popularitas ≥ {popularity}', { popularity: u.requires.popularity }));
  if (u.requires.day !== undefined && state.calendar.day < u.requires.day) reasons.push(tr('Mulai Hari {day}', { day: u.requires.day }));
  const price = upgradePrice(state, u, useVoucher);
  if (state.player.money < price) reasons.push(tr('Kurang {0}', { 0: formatRupiah(price - state.player.money) }));
  return reasons;
}

/** Beli upgrade. `useVoucher` = pakai satu Voucher Upgrade (hadiah Monthly Pass) untuk potongan harga. */
export function buyUpgrade(draft: GameState, id: string, useVoucher = false): UpgradeDef {
  const u = upgradeById(id);
  if (draft.phase !== 'persiapan') throw new GameRuleError('wrong-phase', tr('Upgrade hanya bisa dibeli saat persiapan.'));
  if (useVoucher && draft.premium.vouchers.upgrade <= 0) throw new GameRuleError('no-voucher', tr('Tidak punya Voucher Upgrade.'));
  const blockers = upgradeBlockers(draft, u, useVoucher);
  if (blockers.length) throw new GameRuleError('upgrade-blocked', tr('{name}: {1}.', { name: u.name, 1: blockers.join(', ') }));
  const price = upgradePrice(draft, u, useVoucher);
  if (useVoucher) draft.premium.vouchers.upgrade -= 1;
  draft.player.money -= price;
  draft.upgrades.push(u.id);
  draft.ledger.upgradeCost += price;
  return u;
}

/** Ringkas efek upgrade untuk ditampilkan. */
export function describeEffects(e: UpgradeEffects): string[] {
  const out: string[] = [];
  if (e.businessLevel) out.push(tr('Level usaha {businessLevel}', { businessLevel: e.businessLevel }));
  if (e.seats) out.push(tr('+{seats} kursi', { seats: e.seats }));
  if (e.arrivalBonus) out.push(tr('+{0}% pelanggan', { 0: Math.round(e.arrivalBonus * 100) }));
  if (e.newCustomerBonus) out.push(tr('pelanggan baru ↑'));
  if (e.satisfaction) out.push(tr('+{satisfaction} kepuasan', { satisfaction: e.satisfaction }));
  if (e.patience) out.push(tr('+{patience} mnt kesabaran', { patience: e.patience }));
  if (e.serviceSpeed) out.push(tr('layanan {0}% lebih cepat', { 0: Math.round(e.serviceSpeed * 100) }));
  if (e.maxCookPortions) out.push(tr('+{maxCookPortions} porsi/masak', { maxCookPortions: e.maxCookPortions }));
  if (e.productShelfDays) out.push(tr('produk awet +{productShelfDays} hari', { productShelfDays: e.productShelfDays }));
  if (e.ingredientShelfDays) out.push(tr('bahan awet +{ingredientShelfDays} hari', { ingredientShelfDays: e.ingredientShelfDays }));
  if (e.drinkShelfDays) out.push(tr('minuman awet +{drinkShelfDays} hari', { drinkShelfDays: e.drinkShelfDays }));
  if (e.chilledShelfDays) out.push(tr('es & bahan dingin +{chilledShelfDays} hari', { chilledShelfDays: e.chilledShelfDays }));
  if (e.heatComfort) out.push(tr('+{heatComfort} kepuasan saat panas', { heatComfort: e.heatComfort }));
  if (e.rainComfort) out.push(tr('+{rainComfort} kepuasan saat hujan', { rainComfort: e.rainComfort }));
  if (e.rainShelter) out.push(tr('hujan: pengunjung +{0}%', { 0: Math.round(e.rainShelter * 100) }));
  if (e.storage) out.push(tr('gudang +{storage}', { storage: e.storage }));
  if (e.onlineLimit) out.push(tr('+{onlineLimit} pesanan online/hari', { onlineLimit: e.onlineLimit }));
  if (e.courierSpeed) out.push(tr('kurir {0}% lebih cepat', { 0: Math.round(e.courierSpeed * 100) }));
  if (e.thermal) out.push(tr('antaran hangat +{thermal} mnt', { thermal: e.thermal }));
  if (e.petCat) out.push(tr('menghalau kucing liar'));
  if (e.drinkAppeal) out.push(tr('minuman +{0}% diminati', { 0: Math.round(e.drinkAppeal * 100) }));
  return out;
}
