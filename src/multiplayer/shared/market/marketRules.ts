/**
 * Aturan pasar antar pemain, pengiriman, dan kontrak pemasok (M5) — dipakai server & client.
 *
 * - Penjual memasang barang dari gudangnya (barang langsung dipindah ke "etalase" pasar, tidak bisa dipakai lagi
 *   sampai dibatalkan/kedaluwarsa). Pembeli membayar harga + ongkos kirim; penjual menerima harga − komisi pasar.
 * - Barang dikirim: masuk gudang pembeli setelah waktu tempuh. Umur simpan barang ikut barang aslinya.
 * - Kontrak pemasok: pembeli memesan X barang per hari game selama N hari dengan harga tetap. Uang seluruh kontrak
 *   ditahan di depan (escrow). Tiap hari server mengirim otomatis dari gudang penjual; hari yang gagal (stok kurang)
 *   uangnya dikembalikan ke pembeli di akhir kontrak.
 * - Pasar NPC (M4) tetap ada sebagai penyangga harga.
 */
import { GOOD_BY_ID } from '../production/productionRules';

export const MARKET_CONFIG = {
  /** Komisi pasar dari hasil penjualan (uang keluar dari ekonomi). */
  feeRate: 0.05,
  /** Ongkos kirim per satuan, dibayar pembeli. */
  shippingPerUnit: 20,
  /** Waktu tempuh pengiriman (menit game). */
  deliveryMinutes: 120,
  /** Lama etalase sebelum barang kembali ke penjual (hari game). */
  listingDays: 3,
  maxListingsPerPlayer: 8,
  maxContractsPerPlayer: 4,
  /** Batas harga = pengali harga dasar pasar NPC (mencegah harga konyol / pencucian uang antar akun). */
  minPriceFactor: 0.3,
  maxPriceFactor: 3,
  maxQty: 500,
  contractMaxDays: 14,
  contractMaxPerDay: 200,
  /** Kontrak terbuka yang tidak diambil siapa pun batal sendiri setelah sekian hari game (uang dikembalikan). */
  contractOpenDays: 2,
  /** Batas hari kontrak yang diproses sekali hitung. */
  maxCatchUpDays: 7,
} as const;

export function priceBoundsFor(item: string): { min: number; max: number } | null {
  const g = GOOD_BY_ID.get(item);
  if (!g) return null;
  return { min: Math.max(1, Math.floor(g.unitPrice * MARKET_CONFIG.minPriceFactor)), max: Math.ceil(g.unitPrice * MARKET_CONFIG.maxPriceFactor) };
}

export function validPrice(item: string, price: number): boolean {
  const b = priceBoundsFor(item);
  return !!b && Number.isInteger(price) && price >= b.min && price <= b.max;
}

/** Komisi pasar untuk sejumlah uang (dibulatkan ke atas). */
export function marketFee(amount: number): number {
  return Math.ceil(amount * MARKET_CONFIG.feeRate);
}

export function shippingCost(qty: number): number {
  return qty * MARKET_CONFIG.shippingPerUnit;
}

/** Total uang yang ditahan saat membuat kontrak (harga + ongkos kirim semua hari). */
export function contractEscrow(qtyPerDay: number, unitPrice: number, days: number): number {
  return (qtyPerDay * unitPrice + shippingCost(qtyPerDay)) * days;
}
