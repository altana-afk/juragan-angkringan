import {
  BOOSTER_PASS_EFFECTS,
  LEGACY_BOOSTER_EFFECTS,
  PASS_EFFECT_SET,
  PERMANENT_BOOSTER_EFFECTS,
  type BoosterPassKind,
  type EffectSet,
} from '../config/premiumConfig';
import type { GameState, PremiumBooster } from '../core/GameState';

/**
 * SATU SUMBER PERHITUNGAN untuk semua pengubah premium (0.27.0).
 *
 * Sumber efek:
 *   - Angkringan Pass                 (state.premium.passActive, disalin dari akun)
 *   - Booster Pass PERMANEN           (state.premium.perms, disalin dari akun)
 *   - Booster Pass SEMENTARA          (state.premium.dayBoosters, dihitung dari dompet saat hari game dimulai)
 *   - booster hari-game lama (0.26.x) (state.premium.boosters, dibiarkan selesai)
 *
 * ATURAN STACKING (docs/premium/BOOSTER-PASS.md §3):
 *   - Semua persentase DIJUMLAHKAN dari nilai DASAR (aditif): Pass 35% + Income sementara 20% + Income permanen
 *     20% = +75% dari pendapatan dasar. Tidak pernah dikalikan dengan hasil yang sudah dinaikkan.
 *   - Booster sementara yang sama dibeli dua kali tidak menambah persentase (durasinya yang bertambah).
 *   - Porsi gratis: tiap sumber dihitung sekali per hari game (claim ledger di freeStock.ts).
 *   - Kapasitas gudang & porsi/masak: persen dari kapasitas/porsi DASAR (tanpa bonus premium).
 *   - Kepuasan cuaca: hanya saat hujan atau panas.
 * Sistem lain hanya memanggil fungsi di sini, jadi angka tidak ditulis ulang di tempat lain.
 *
 * Komponen pendapatan yang mendapat bonus: NILAI PENJUALAN MENU (pembeli di tempat, pesanan online, cabang).
 * Tidak mendapat bonus: ongkir, bunga deposito, pesanan borongan event, hadiah pencapaian/harian.
 * Bonus dicatat terpisah (`premiumBonus`) sehingga omzet, HPP, dan laba kotor di laporan tetap angka asli.
 */

export type EffectKey = keyof EffectSet;

/** Satu sumber efek yang aktif (untuk perhitungan & tampilan "efek aktif"). */
export interface EffectSource {
  /** Id stabil, dipakai juga sebagai kunci claim ledger porsi gratis. */
  id: string;
  kind: 'pass' | 'perm' | 'temp' | 'legacy';
  booster?: BoosterPassKind;
  effects: EffectSet;
}

export function passActive(state: Readonly<GameState>): boolean {
  return state.premium?.passActive === true;
}

/** Booster hari-game lama (0.26.x) yang masih berlaku pada hari game ini. */
export function activeBoosters(state: Readonly<GameState>, day = state.calendar.day): PremiumBooster[] {
  return (state.premium?.boosters ?? []).filter((b) => b.fromDay <= day && day <= b.untilDay);
}

/** Booster Pass sementara yang berlaku pada hari game ini. */
export function dayBoosterKinds(state: Readonly<GameState>): BoosterPassKind[] {
  const db = state.premium?.dayBoosters;
  return db && db.day === state.calendar.day ? db.kinds : [];
}

/** Semua sumber efek premium yang berlaku sekarang (hari game ini). */
export function effectSources(state: Readonly<GameState>): EffectSource[] {
  const out: EffectSource[] = [];
  if (passActive(state)) out.push({ id: 'pass', kind: 'pass', effects: PASS_EFFECT_SET });
  for (const k of state.premium?.perms ?? []) out.push({ id: `perm_${k}`, kind: 'perm', booster: k, effects: PERMANENT_BOOSTER_EFFECTS[k] });
  for (const k of dayBoosterKinds(state)) out.push({ id: `temp_${k}`, kind: 'temp', booster: k, effects: BOOSTER_PASS_EFFECTS[k] });
  // Booster lama sejenis tidak ditumpuk: yang terbesar saja.
  for (const kind of ['customer', 'revenue'] as const) {
    const best = activeBoosters(state).filter((b) => b.kind === kind).reduce((m, b) => Math.max(m, b.bonus), 0);
    if (best > 0) out.push({ id: `legacy_${kind}`, kind: 'legacy', effects: kind === 'customer' ? { customerGroup: best } : { revenue: best } });
  }
  return out;
}

/** Jumlah satu efek dari semua sumber (aditif). */
export function effectTotal(state: Readonly<GameState>, key: EffectKey): number {
  return effectSources(state).reduce((s, src) => s + (src.effects[key] ?? 0), 0);
}

/**
 * Pengali peluang datangnya rombongan pelanggan (angkringan utama).
 * Dipakai di DemandSystem.arrivalChancePerMinute → mengubah undian kedatangan per menit,
 * bukan angka pelanggan di layar.
 */
export function customerGroupMultiplier(state: Readonly<GameState>): number {
  return 1 + effectTotal(state, 'customerGroup');
}

/** Tambahan pendapatan menu (0,35 = +35%) dari semua sumber. */
export function revenueBonusRate(state: Readonly<GameState>): number {
  return effectTotal(state, 'revenue');
}

/** Bonus Rupiah untuk nilai penjualan menu tertentu (dibulatkan ke Rupiah terdekat). */
export function revenueBonus(state: Readonly<GameState>, salesValue: number): number {
  if (salesValue <= 0) return 0;
  return Math.round(salesValue * revenueBonusRate(state));
}

/** Tambahan batas pesanan online per hari (dihitung ulang, tidak disimpan, jadi tidak bisa menumpuk). */
export function onlineLimitBonus(state: Readonly<GameState>): number {
  return effectTotal(state, 'onlineOrders');
}

/** Tambahan kapasitas gudang (satuan) dari kapasitas DASAR (tanpa bonus premium). */
export function storageBonusUnits(state: Readonly<GameState>, baseCapacity: number): number {
  return Math.floor(baseCapacity * effectTotal(state, 'storage'));
}

/** Tambahan porsi maksimum sekali masak dari porsi DASAR. */
export function cookPortionsBonus(state: Readonly<GameState>, basePortions: number): number {
  return Math.floor(basePortions * effectTotal(state, 'cookPortions'));
}

/** Tambahan kepuasan pelanggan (poin, skala 0–100). Hanya saat hujan atau panas. */
export function weatherSatisfactionBonus(state: Readonly<GameState>): number {
  return state.weather === 'hujan' || state.weather === 'panas' ? effectTotal(state, 'weatherSatisfaction') : 0;
}

/**
 * Bonus hadiah harian dari semua sumber yang aktif saat klaim (dibaca dari dompet/kepemilikan, bukan save,
 * karena hadiah harian diklaim di dunia nyata): Pass + Booster Pass permanen + Booster Pass sementara aktif.
 */
export function dailyRewardRate(src: { pass: boolean; perms: readonly BoosterPassKind[]; boosters: readonly BoosterPassKind[] }): number {
  let rate = src.pass ? PASS_EFFECT_SET.dailyReward ?? 0 : 0;
  for (const k of src.perms) rate += PERMANENT_BOOSTER_EFFECTS[k].dailyReward ?? 0;
  for (const k of src.boosters) rate += BOOSTER_PASS_EFFECTS[k].dailyReward ?? 0;
  return Math.round(rate * 1000) / 1000;
}

/** Untuk tampilan: efek lama (hari game) dalam bentuk EffectSet. */
export { LEGACY_BOOSTER_EFFECTS };
