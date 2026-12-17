/**
 * KONFIGURASI MONTHLY PASS (0.27.0). Semua angka Monthly Pass ada di file ini: season, rumus poin,
 * kebutuhan poin per level, dan 60 + 60 hadiah. Dipakai game DAN server pembayaran (server yang memutuskan).
 *
 * Cara mengubah:
 * - Ubah angka di sini, lalu jalankan `npm test` (tests/monthlyPass.test.ts memeriksa aturan dasar) dan
 *   `npx tsx tools/monthly-pass-sim/sim.ts` (simulasi bot: berapa level yang dicapai tiap jenis pemain).
 * - Deploy ulang server pembayaran agar server memakai angka yang sama.
 *
 * Angka poin & level diturunkan dari simulasi ekonomi (docs/premium/MONTHLY-PASS.md §4), bukan tebakan.
 */
import type { ItemId, ThemeId } from './premiumConfig';

// ---------------------------------------------------------------- season

export const MONTHLY_SEASON = {
  /**
   * Awal Season 1: 1 Januari 2027 00.00 WIB (= 31 Des 2026 17.00 UTC). Season ke-N mulai
   * epoch + (N − 1) × 30 hari. Semua perhitungan memakai waktu SERVER (UTC); tampilan memakai WIB.
   */
  epochMs: Date.UTC(2026, 11, 13, 17, 0, 0),
  /** Lama satu season (hari dunia nyata, 24 jam). */
  days: 30,
  /**
   * Hadiah yang belum diklaim pindah ke Kotak Surat saat season berakhir dan masih bisa diklaim sekian hari
   * (0.29.0, keputusan D2; sebelumnya 7 hari di menu Monthly Pass), lalu hangus.
   */
  claimGraceDays: 30,
  maxLevel: 60,
} as const;

// ---------------------------------------------------------------- poin

/**
 * Poin per hari game yang selesai (laporan harian final) = Poin Pendapatan + Poin Laba + Poin Kepuasan.
 *
 * - Pendapatan & laba memakai skala logaritma: naik cepat di awal, makin landai, dan dibatasi `cap`.
 *   Pemain baru tetap maju; pemain late-game tetap untung tetapi tidak tak terbatas.
 * - Laba bersih ≤ 0 → 0 poin laba (tidak ada bonus dari rugi).
 * - Kepuasan rata-rata (skala 0–100 yang dipakai game) di atas `from` memberi poin linear sampai `weight`.
 *
 * poin(x) = min(cap, round(weight × log2(1 + x / scale)))
 */
export const MONTHLY_POINTS = {
  revenue: { scale: 100_000, weight: 6, cap: 24 },
  profit: { scale: 50_000, weight: 5, cap: 20 },
  satisfaction: { from: 40, weight: 16 },
  /** Hanya sekian hari game PERTAMA per hari WIB (waktu server) yang memberi poin. */
  settlementsPerRealDay: 50,
  /** Jeda minimum antar penutupan hari yang dihitung (detik nyata). Satu hari game tercepat ±2 menit. */
  minSecondsBetween: 60,
} as const;

/** Poin maksimum satu hari game (dipakai server sebagai batas). */
export const MONTHLY_MAX_POINTS_PER_DAY = MONTHLY_POINTS.revenue.cap + MONTHLY_POINTS.profit.cap + MONTHLY_POINTS.satisfaction.weight;

// ---------------------------------------------------------------- level

/** Poin untuk naik dari level L−1 ke L = base + step × (L − 1). */
export const MONTHLY_LEVELS = { base: 30, step: 3 } as const;

// ---------------------------------------------------------------- hadiah

export type MpReward =
  | { readonly kind: 'cash'; readonly amount: number }
  | { readonly kind: 'diamonds'; readonly amount: number }
  | { readonly kind: 'item'; readonly item: ItemId; readonly qty: number }
  | { readonly kind: 'theme'; readonly themeId: ThemeId }
  /** Lencana "Juragan Bulanan" season itu (tampil di Monthly Pass & panel Akun). */
  | { readonly kind: 'badge' };

export type MpTrack = 'free' | 'paid';

/**
 * HADIAH DASAR. Dipakai setiap season; hadiah khusus per season (mis. tema baru) ditulis di monthlySeasons.ts.
 * Hadiah FREE TRACK level 1–60 (semua pemain yang login).
 */
export const FREE_TRACK: readonly MpReward[] = [
  /*  1 */ { kind: 'diamonds', amount: 10 },
  /*  2 */ { kind: 'cash', amount: 15000 },
  /*  3 */ { kind: 'diamonds', amount: 10 },
  /*  4 */ { kind: 'cash', amount: 15000 },
  /*  5 */ { kind: 'item', item: 'booster_customer', qty: 1 },
  /*  6 */ { kind: 'diamonds', amount: 15 },
  /*  7 */ { kind: 'item', item: 'ingredient_pack', qty: 1 },
  /*  8 */ { kind: 'cash', amount: 15000 },
  /*  9 */ { kind: 'diamonds', amount: 15 },
  /* 10 */ { kind: 'item', item: 'lucky_box', qty: 1 },
  /* 11 */ { kind: 'cash', amount: 35000 },
  /* 12 */ { kind: 'diamonds', amount: 15 },
  /* 13 */ { kind: 'cash', amount: 35000 },
  /* 14 */ { kind: 'item', item: 'ingredient_pack', qty: 1 },
  /* 15 */ { kind: 'item', item: 'booster_revenue', qty: 1 },
  /* 16 */ { kind: 'diamonds', amount: 15 },
  /* 17 */ { kind: 'cash', amount: 35000 },
  /* 18 */ { kind: 'diamonds', amount: 15 },
  /* 19 */ { kind: 'cash', amount: 35000 },
  /* 20 */ { kind: 'item', item: 'voucher_upgrade', qty: 1 },
  /* 21 */ { kind: 'diamonds', amount: 18 },
  /* 22 */ { kind: 'cash', amount: 45000 },
  /* 23 */ { kind: 'cash', amount: 50000 },
  /* 24 */ { kind: 'diamonds', amount: 18 },
  /* 25 */ { kind: 'item', item: 'booster_storage', qty: 1 },
  /* 26 */ { kind: 'cash', amount: 45000 },
  /* 27 */ { kind: 'diamonds', amount: 18 },
  /* 28 */ { kind: 'item', item: 'ingredient_pack', qty: 1 },
  /* 29 */ { kind: 'cash', amount: 50000 },
  /* 30 */ { kind: 'diamonds', amount: 30 },
  /* 31 */ { kind: 'cash', amount: 65000 },
  /* 32 */ { kind: 'cash', amount: 60000 },
  /* 33 */ { kind: 'diamonds', amount: 22 },
  /* 34 */ { kind: 'cash', amount: 60000 },
  /* 35 */ { kind: 'item', item: 'booster_customer', qty: 1 },
  /* 36 */ { kind: 'diamonds', amount: 22 },
  /* 37 */ { kind: 'cash', amount: 65000 },
  /* 38 */ { kind: 'cash', amount: 60000 },
  /* 39 */ { kind: 'diamonds', amount: 22 },
  /* 40 */ { kind: 'item', item: 'lucky_box', qty: 1 },
  /* 41 */ { kind: 'cash', amount: 80000 },
  /* 42 */ { kind: 'diamonds', amount: 26 },
  /* 43 */ { kind: 'cash', amount: 80000 },
  /* 44 */ { kind: 'cash', amount: 75000 },
  /* 45 */ { kind: 'item', item: 'booster_revenue', qty: 1 },
  /* 46 */ { kind: 'cash', amount: 75000 },
  /* 47 */ { kind: 'cash', amount: 80000 },
  /* 48 */ { kind: 'diamonds', amount: 26 },
  /* 49 */ { kind: 'item', item: 'ingredient_pack', qty: 1 },
  /* 50 */ { kind: 'item', item: 'voucher_upgrade', qty: 1 },
  /* 51 */ { kind: 'diamonds', amount: 30 },
  /* 52 */ { kind: 'cash', amount: 90000 },
  /* 53 */ { kind: 'cash', amount: 95000 },
  /* 54 */ { kind: 'diamonds', amount: 30 },
  /* 55 */ { kind: 'item', item: 'booster_storage', qty: 1 },
  /* 56 */ { kind: 'item', item: 'ingredient_pack', qty: 1 },
  /* 57 */ { kind: 'diamonds', amount: 30 },
  /* 58 */ { kind: 'cash', amount: 90000 },
  /* 59 */ { kind: 'cash', amount: 95000 },
  /* 60 */ { kind: 'item', item: 'lucky_box_special', qty: 1 },
];

/** Hadiah PAID TRACK level 1–60 (pemilik Monthly Pass season itu). */
export const PAID_TRACK: readonly MpReward[] = [
  /*  1 */ { kind: 'diamonds', amount: 50 },
  /*  2 */ { kind: 'cash', amount: 50000 },
  /*  3 */ { kind: 'diamonds', amount: 50 },
  /*  4 */ { kind: 'item', item: 'ingredient_pack_premium', qty: 1 },
  /*  5 */ { kind: 'item', item: 'booster_customer', qty: 2 },
  /*  6 */ { kind: 'diamonds', amount: 50 },
  /*  7 */ { kind: 'item', item: 'voucher_upgrade', qty: 1 },
  /*  8 */ { kind: 'item', item: 'ingredient_pack_premium', qty: 1 },
  /*  9 */ { kind: 'diamonds', amount: 50 },
  /* 10 */ { kind: 'item', item: 'lucky_box_premium', qty: 1 },
  /* 11 */ { kind: 'cash', amount: 80000 },
  /* 12 */ { kind: 'item', item: 'ingredient_pack_premium', qty: 1 },
  /* 13 */ { kind: 'diamonds', amount: 80 },
  /* 14 */ { kind: 'cash', amount: 80000 },
  /* 15 */ { kind: 'item', item: 'voucher_branch', qty: 1 },
  /* 16 */ { kind: 'diamonds', amount: 80 },
  /* 17 */ { kind: 'cash', amount: 80000 },
  /* 18 */ { kind: 'diamonds', amount: 80 },
  /* 19 */ { kind: 'cash', amount: 80000 },
  /* 20 */ { kind: 'item', item: 'lucky_box_premium', qty: 1 },
  /* 21 */ { kind: 'diamonds', amount: 80 },
  /* 22 */ { kind: 'item', item: 'voucher_upgrade', qty: 1 },
  /* 23 */ { kind: 'diamonds', amount: 80 },
  /* 24 */ { kind: 'item', item: 'ingredient_pack_premium', qty: 1 },
  /* 25 */ { kind: 'item', item: 'booster_storage', qty: 2 },
  /* 26 */ { kind: 'cash', amount: 110000 },
  /* 27 */ { kind: 'diamonds', amount: 120 },
  /* 28 */ { kind: 'item', item: 'ingredient_pack_premium', qty: 1 },
  /* 29 */ { kind: 'cash', amount: 110000 },
  /* 30 */ { kind: 'diamonds', amount: 150 }, // season biasanya mengganti ini dengan tema (monthlySeasons.ts)
  /* 31 */ { kind: 'cash', amount: 140000 },
  /* 32 */ { kind: 'item', item: 'ingredient_pack_premium', qty: 1 },
  /* 33 */ { kind: 'diamonds', amount: 120 },
  /* 34 */ { kind: 'cash', amount: 140000 },
  /* 35 */ { kind: 'item', item: 'booster_customer', qty: 2 },
  /* 36 */ { kind: 'diamonds', amount: 120 },
  /* 37 */ { kind: 'item', item: 'voucher_upgrade', qty: 1 },
  /* 38 */ { kind: 'cash', amount: 140000 },
  /* 39 */ { kind: 'diamonds', amount: 120 },
  /* 40 */ { kind: 'item', item: 'lucky_box_premium', qty: 1 },
  /* 41 */ { kind: 'cash', amount: 170000 },
  /* 42 */ { kind: 'diamonds', amount: 140 },
  /* 43 */ { kind: 'cash', amount: 170000 },
  /* 44 */ { kind: 'item', item: 'ingredient_pack_premium', qty: 1 },
  /* 45 */ { kind: 'item', item: 'voucher_branch', qty: 1 },
  /* 46 */ { kind: 'diamonds', amount: 140 },
  /* 47 */ { kind: 'cash', amount: 170000 },
  /* 48 */ { kind: 'item', item: 'ingredient_pack_premium', qty: 1 },
  /* 49 */ { kind: 'cash', amount: 170000 },
  /* 50 */ { kind: 'badge' },
  /* 51 */ { kind: 'diamonds', amount: 140 },
  /* 52 */ { kind: 'item', item: 'ingredient_pack_premium', qty: 1 },
  /* 53 */ { kind: 'cash', amount: 200000 },
  /* 54 */ { kind: 'diamonds', amount: 160 },
  /* 55 */ { kind: 'item', item: 'booster_storage', qty: 2 },
  /* 56 */ { kind: 'item', item: 'ingredient_pack_premium', qty: 1 },
  /* 57 */ { kind: 'diamonds', amount: 160 },
  /* 58 */ { kind: 'cash', amount: 200000 },
  /* 59 */ { kind: 'diamonds', amount: 250 },
  /* 60 */ { kind: 'diamonds', amount: 300 }, // season biasanya mengganti ini dengan tema (monthlySeasons.ts)
];
