/**
 * Investasi & kelompok usaha Multiplayer (M7) — aturan bersama server & client.
 *
 * - Setiap angkringan = 10.000 basis poin (bp; 100 bp = 1%). Pemilik memegang sisanya secara otomatis dan WAJIB
 *   menyimpan minimal 51% (hak kelola tidak pernah berpindah).
 * - Saham dijual lewat penawaran (harga per 1%). Pembeli bisa pemain atau kelompok usaha. Pemegang saham boleh
 *   menjual lagi (pasar sekunder); pemilik boleh membeli kembali (buyback).
 * - Bagi hasil setiap 17.00 waktu dunia untuk laba bersih hari game sebelumnya:
 *   penjualan − biaya masak (bahan & lisensi) − sewa. Rugi = tidak ada pembagian (tidak ada tagihan ke investor).
 * - Kelompok usaha: maks. 5 anggota, kas bersama dari setoran. Ketua membeli saham atas nama kelompok; dividen masuk kas.
 *   Kas dibagikan ke anggota sesuai porsi setoran. Keluar kelompok = menerima bagian kas sesuai porsi setoran.
 */
export const INVEST_CONFIG = {
  totalBp: 10_000,
  /** Bagian minimal yang tetap dipegang pemilik angkringan. */
  ownerMinBp: 5_100,
  /** Kelipatan jual-beli saham (1%). */
  stepBp: 100,
  /** Harga per 1% yang diizinkan (Rp). */
  minPricePerPct: 1_000,
  maxPricePerPct: 50_000_000,
  maxOffersPerSeller: 5,
  /** Jam game bagi hasil. */
  dividendHour: 17,
  /** Batas hari yang dibagikan sekali proses (sisanya pada akses berikutnya). */
  maxCatchUpDays: 7,
  groupMaxMembers: 5,
  groupNameMin: 3,
  groupNameMax: 24,
  maxDeposit: 1_000_000_000,
} as const;

export const pct = (bp: number): number => Math.round(bp) / 100;

/** Harga sejumlah bp pada harga per 1%. */
export function sharePrice(bp: number, pricePerPct: number): number {
  return Math.round((bp / INVEST_CONFIG.stepBp) * pricePerPct);
}

/** Bagian dividen tiap pemegang (dibulatkan ke bawah; sisa pembulatan tetap di pemilik). */
export function dividendShares(profit: number, holders: readonly { holder: string; bp: number }[]): { holder: string; amount: number }[] {
  if (profit <= 0) return [];
  return holders.map((h) => ({ holder: h.holder, amount: Math.floor((profit * h.bp) / INVEST_CONFIG.totalBp) })).filter((x) => x.amount > 0);
}

/** Bagikan kas ke anggota sesuai porsi setoran (dibulatkan ke bawah; sisa tetap di kas). */
export function splitByContribution(kas: number, members: readonly { uid: string; contributed: number }[]): { uid: string; amount: number }[] {
  if (kas <= 0 || !members.length) return [];
  const total = members.reduce((a, m) => a + m.contributed, 0);
  // Belum ada setoran sama sekali (kas hanya dari dividen) → dibagi rata.
  const weight = (m: { contributed: number }) => (total > 0 ? m.contributed : 1);
  const sum = total > 0 ? total : members.length;
  return members.map((m) => ({ uid: m.uid, amount: Math.floor((kas * weight(m)) / sum) })).filter((x) => x.amount > 0);
}

export function normalizeGroupName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}
export function groupNameOk(name: string): boolean {
  return name.length >= INVEST_CONFIG.groupNameMin && name.length <= INVEST_CONFIG.groupNameMax && /^[\p{L}\p{N} '\-]+$/u.test(name);
}

/** Pemegang saham bertipe kelompok usaha memakai ID berawalan `grp_`. */
export const isGroupId = (id: string): boolean => id.startsWith('grp_');
