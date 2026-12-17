import { LUCKY_BOX_TABLE, type ItemId, type LuckyBoxId, type LuckyPrize } from '../config/premiumConfig';
import { EXCLUSIVE_DUPLICATE_DIAMONDS, LUCKY_EXCLUSIVES, type ExclusiveRarity } from '../config/luckyExclusives';
import { SeededRandom } from '../utils/random';

/** Modul murni (tanpa state game): dipakai game dan server pembayaran (dompet akun). */
export type LuckyResult =
  | { kind: 'cash'; amount: number }
  /** `fromExclusive` = pengganti hadiah khas karena koleksi sudah lengkap. */
  | { kind: 'diamonds'; amount: number; fromExclusive?: ExclusiveRarity }
  | { kind: 'item'; item: ItemId; qty: number }
  | { kind: 'exclusive'; id: string };

/**
 * Undi isi Lucky Box dengan benih tetap (hasil yang sama untuk benih yang sama → muat ulang tidak mengubah hasil).
 * Hadiah khas memilih yang belum dimiliki (`owned`): utamakan kelangkaan yang diundi, lalu kelangkaan lain.
 */
export function rollLuckyBox(box: LuckyBoxId, seed: number, owned: readonly string[] = []): LuckyResult {
  const rng = new SeededRandom(`lucky-${box}-${seed}`);
  const prize: LuckyPrize = rng.weightedPick(LUCKY_BOX_TABLE[box].map((p) => ({ item: p, weight: p.weight })));
  if (prize.kind === 'cash') return { kind: 'cash', amount: Math.round(rng.int(prize.min, prize.max) / 5000) * 5000 };
  if (prize.kind === 'diamonds') return { kind: 'diamonds', amount: rng.int(prize.min, prize.max) };
  if (prize.kind === 'item') return { kind: 'item', item: prize.item, qty: prize.qty };
  const missing = LUCKY_EXCLUSIVES.filter((e) => !owned.includes(e.id));
  const pool = missing.some((e) => e.rarity === prize.rarity) ? missing.filter((e) => e.rarity === prize.rarity) : missing;
  if (!pool.length) return { kind: 'diamonds', amount: EXCLUSIVE_DUPLICATE_DIAMONDS[prize.rarity], fromExclusive: prize.rarity };
  return { kind: 'exclusive', id: rng.pick(pool).id };
}

/** Peluang tiap kelompok hadiah dalam persen (dari bobot), untuk ditampilkan ke pemain. */
export function luckyOdds(box: LuckyBoxId): { prize: LuckyPrize; pct: number }[] {
  const table = LUCKY_BOX_TABLE[box];
  const total = table.reduce((s, p) => s + p.weight, 0);
  return table.map((prize) => ({ prize, pct: (prize.weight / total) * 100 }));
}

/** Tingkat kejutan untuk animasi buka kotak: biasa, besar (jackpot kas/diamond), atau khas. */
export type LuckyTier = 'biasa' | 'besar' | ExclusiveRarity;

export function luckyTier(r: LuckyResult): LuckyTier {
  if (r.kind === 'exclusive') return LUCKY_EXCLUSIVES.find((e) => e.id === r.id)?.rarity ?? 'langka';
  if (r.kind === 'diamonds') return r.amount >= 100 ? 'besar' : 'biasa';
  if (r.kind === 'cash') return r.amount >= 500_000 ? 'besar' : 'biasa';
  return 'biasa';
}
