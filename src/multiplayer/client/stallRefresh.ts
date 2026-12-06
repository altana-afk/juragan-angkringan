/**
 * Penyegaran tampilan angkringan (perbaikan 6 Des): server menghitung penjualan & kerja Asisten Angkringan di akhir setiap
 * jam game, jadi tampilan diminta ulang tepat setelah batas jam (bukan tiap 20 detik acak) — papan Siap Dijual berubah
 * segera setelah porsi benar-benar terjual/dimasak. Fungsi murni agar bisa diuji.
 */
import { MS_PER_GAME_HOUR } from '../shared/worldClock';

/** Jeda nyata (ms) sampai jam game berikutnya selesai + margin kecil agar server sudah melewatinya. */
export function msUntilNextSettle(gameMs: number, scale: number, marginMs = 800): number {
  const next = (Math.floor(gameMs / MS_PER_GAME_HOUR) + 1) * MS_PER_GAME_HOUR;
  const real = (next - gameMs) / Math.max(1, scale);
  return Math.max(500, Math.ceil(real + marginMs));
}

/** Perubahan porsi per menu dibanding tampilan sebelumnya (hanya yang berubah). `prev` null = tampilan pertama. */
export function stockDeltas(prev: ReadonlyMap<string, number> | null, next: ReadonlyMap<string, number>): Map<string, number> {
  const out = new Map<string, number>();
  if (!prev) return out;
  for (const [id, qty] of next) {
    const d = qty - (prev.get(id) ?? 0);
    if (d !== 0) out.set(id, d);
  }
  return out;
}
