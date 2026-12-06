/**
 * Penghancuran bangunan produksi (M12) — aturan bersama server & client.
 *
 * Angka disetujui Altana 6 Des 2026 (docs/multiplayer/BALANCE-M11.md §3):
 * - tanpa biaya bongkar;
 * - pengembalian 40% dari biaya bangun + seluruh biaya naik level yang sudah dibayar;
 * - membatalkan bangunan yang masih dibangun: 80%;
 * - tidak ada material sisa.
 * Karena pengembalian < 100%, bangun → bongkar berulang selalu rugi (tidak bisa jadi sumber uang).
 * Pajak lahan, biaya operasional & perawatan yang sudah dibayar tidak dikembalikan.
 */
import { PRODUCTION_CONFIG, storageCapacity, upgradeCost } from '../production/productionRules';
import type { BuildingTypeDef } from './buildings';

export const DEMOLISH_CONFIG = {
  /** Biaya bongkar (Rp). */
  cost: 0,
  /** Bagian modal yang kembali untuk bangunan yang sudah berdiri. */
  refundRatio: 0.4,
  /** Bagian modal yang kembali bila pembangunan dibatalkan sebelum selesai. */
  cancelRefundRatio: 0.8,
} as const;

/** Total yang sudah dibayar untuk bangunan ini: biaya bangun + biaya naik level 1→…→level. */
export function investedCost(type: BuildingTypeDef, level: number): number {
  let sum = type.buildCost;
  for (let l = 1; l < Math.min(level, PRODUCTION_CONFIG.maxLevel); l++) sum += upgradeCost(type, l) ?? 0;
  return sum;
}

/** Uang yang kembali ke pemilik saat bangunan dihancurkan (sudah dikurangi biaya bongkar, minimal 0). */
export function demolishRefund(type: BuildingTypeDef, level: number, underConstruction: boolean): number {
  const ratio = underConstruction ? DEMOLISH_CONFIG.cancelRefundRatio : DEMOLISH_CONFIG.refundRatio;
  return Math.max(0, Math.floor(investedCost(type, level) * ratio) - DEMOLISH_CONFIG.cost);
}

/** Kapasitas yang hilang bila bangunan ini (sudah selesai) dibongkar. 0 untuk bangunan selain gudang/cold storage. */
export function capacityLoss(typeId: string, underConstruction: boolean): number {
  if (underConstruction) return 0;
  if (typeId === 'gudang') return storageCapacity(1, 0) - storageCapacity(0, 0);
  if (typeId === 'cold_storage') return storageCapacity(0, 1) - storageCapacity(0, 0);
  return 0;
}

/** Progres siklus produksi yang akan hilang (0–1). */
export function cycleProgress(cycleStartGameMs: number, cycleMinutes: number, nowGameMs: number): number {
  const len = cycleMinutes * 60_000;
  if (len <= 0 || nowGameMs <= cycleStartGameMs) return 0;
  return Math.min(1, (nowGameMs - cycleStartGameMs) / len);
}
