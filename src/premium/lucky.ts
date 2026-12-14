import { LUCKY_BOX_TABLE, type ItemId, type LuckyBoxId, type LuckyPrize } from '../config/premiumConfig';
import { SeededRandom } from '../utils/random';

/** Modul murni (tanpa state game): dipakai game dan server pembayaran (dompet akun). */
export type LuckyResult = { kind: 'cash'; amount: number } | { kind: 'diamonds'; amount: number } | { kind: 'item'; item: ItemId; qty: number };

/** Undi isi Lucky Box dengan benih tetap (hasil yang sama untuk benih yang sama → muat ulang tidak mengubah hasil). */
export function rollLuckyBox(box: LuckyBoxId, seed: number): LuckyResult {
  const rng = new SeededRandom(`lucky-${box}-${seed}`);
  const prize: LuckyPrize = rng.weightedPick(LUCKY_BOX_TABLE[box].map((p) => ({ item: p, weight: p.weight })));
  if (prize.kind === 'cash') return { kind: 'cash', amount: Math.round(rng.int(prize.min, prize.max) / 5000) * 5000 };
  if (prize.kind === 'diamonds') return { kind: 'diamonds', amount: rng.int(prize.min, prize.max) };
  return { kind: 'item', item: prize.item, qty: prize.qty };
}
