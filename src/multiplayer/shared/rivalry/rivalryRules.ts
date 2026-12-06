/**
 * Persaingan & reputasi Multiplayer (M8) — aturan bersama server & client.
 *
 * - Reputasi (0–100, awal 50) dinilai setiap akhir hari game dari tiga hal yang bisa dikendalikan pemain:
 *   pelayanan (porsi terjual dibanding pelanggan yang pulang kecewa), mutu porsi, dan kewajaran harga.
 *   Reputasi bergerak 20% menuju nilai hari itu → naik-turun pelan, tidak bisa "dipompa" dalam sehari.
 * - Angkringan di lokasi yang sama saling berebut pelanggan. Makin banyak pesaing → pelanggan per angkringan
 *   berkurang; reputasi yang lebih baik dari rata-rata pesaing merebut bagian lebih besar (dan sebaliknya).
 * - Papan peringkat room: reputasi, omzet 7 hari terakhir, porsi terjual 7 hari terakhir.
 */
export const RIVALRY_CONFIG = {
  startReputation: 50,
  /** Porsi pergerakan harian menuju nilai hari itu. */
  dailyPull: 0.2,
  weights: { service: 0.4, quality: 0.35, price: 0.25 },
  /** Pengurangan pelanggan per pesaing di lokasi yang sama. */
  crowdPenalty: 0.15,
  /** Batas pengaruh selisih reputasi terhadap pelanggan. */
  standingMin: 0.75,
  standingMax: 1.25,
  /** Selisih reputasi 100 poin = ±50% (sebelum dibatasi). */
  standingDivisor: 200,
  rankDays: 7,
  rankLimit: 25,
} as const;

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** Nilai harga 0–1: harga ≤ harga dasar = 1; makin mahal makin rendah (2× harga dasar = 0). */
export function priceScore(avgPriceRatio: number): number {
  if (!Number.isFinite(avgPriceRatio) || avgPriceRatio <= 1) return 1;
  return clamp(2 - avgPriceRatio, 0, 1);
}

/** Nilai reputasi satu hari (0–100). */
export function dayReputation(day: { sold: number; lost: number; avgQuality: number; avgPriceRatio: number }): number {
  const served = day.sold + day.lost > 0 ? day.sold / (day.sold + day.lost) : 1;
  const w = RIVALRY_CONFIG.weights;
  return clamp(100 * (w.service * served + w.quality * clamp(day.avgQuality, 0, 100) / 100 + w.price * priceScore(day.avgPriceRatio)), 0, 100);
}

/** Reputasi baru setelah satu hari. Hari tanpa pelanggan tidak mengubah reputasi. */
export function nextReputation(current: number, day: { customers: number; sold: number; lost: number; avgQuality: number; avgPriceRatio: number }): number {
  if (day.customers <= 0) return current;
  const target = dayReputation(day);
  return Math.round(clamp(current + (target - current) * RIVALRY_CONFIG.dailyPull, 0, 100) * 100) / 100;
}

/** Pengali kedatangan pelanggan karena persaingan di lokasi yang sama. */
export function competitionFactor(myReputation: number, rivals: readonly number[]): number {
  if (!rivals.length) return 1;
  const crowd = 1 / (1 + RIVALRY_CONFIG.crowdPenalty * rivals.length);
  const avg = rivals.reduce((a, b) => a + b, 0) / rivals.length;
  const standing = clamp(1 + (myReputation - avg) / RIVALRY_CONFIG.standingDivisor, RIVALRY_CONFIG.standingMin, RIVALRY_CONFIG.standingMax);
  return crowd * standing;
}

export type ReputationTier = 'legend' | 'great' | 'good' | 'fair' | 'poor';
export function reputationTier(rep: number): ReputationTier {
  if (rep >= 85) return 'legend';
  if (rep >= 70) return 'great';
  if (rep >= 55) return 'good';
  if (rep >= 40) return 'fair';
  return 'poor';
}
