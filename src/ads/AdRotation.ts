/**
 * AdRotation: memilih materi untuk tiap billboard dan kapan berganti. Murni (waktu dimasukkan dari luar).
 *
 * - Hanya materi yang kampanyenya aktif, slotnya cocok, dan gambarnya SUDAH siap (ada di cache).
 * - Urutan: prioritas tertinggi dulu; materi berprioritas sama bergiliran sesuai bobot.
 * - Interval dari konfigurasi, tidak pernah di bawah minRotationSeconds (dan batas keras 10 detik).
 * - Gambar pengganti belum siap → materi lama tetap tampil, dicoba lagi sebentar kemudian.
 * - Billboard bertetangga mulai dari giliran berbeda (offset dari id billboard) agar tidak kembar.
 */
import { hashString } from '../utils/random';
import type { AdCreative } from './AdTypes';
import { isCreativeLive, LIMITS } from './AdValidator';

export interface RotationState {
  /** Materi yang sedang tampil (null = placeholder). */
  current: string | null;
  /** Waktu (ms) paling cepat boleh berganti lagi. */
  nextAt: number;
  /** Posisi giliran dalam daftar berbobot. */
  cursor: number;
}

/** Jeda coba lagi bila materi berikutnya belum siap (ms). */
export const NOT_READY_RETRY_MS = 5000;

export function rotationIntervalMs(rotationSeconds: number, minRotationSeconds: number): number {
  return Math.max(rotationSeconds, minRotationSeconds, LIMITS.minRotationFloor) * 1000;
}

/** Daftar giliran: prioritas tertinggi saja, tiap materi diulang sebanyak bobotnya (urutan stabil). */
export function rotationQueue(creatives: readonly AdCreative[], slot: string, now: number): AdCreative[] {
  const live = creatives.filter((c) => c.slot === slot && isCreativeLive(c, now));
  if (!live.length) return [];
  const top = Math.max(...live.map((c) => c.priority));
  const best = live.filter((c) => c.priority === top).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const queue: AdCreative[] = [];
  const maxW = Math.max(...best.map((c) => c.weight));
  // Selang-seling per putaran (A B A B A) alih-alih blok (A A A B B) supaya pergantian merata.
  for (let round = 0; round < maxW; round++) for (const c of best) if (c.weight > round) queue.push(c);
  return queue;
}

export function initialRotation(billboardId: string): RotationState {
  return { current: null, nextAt: 0, cursor: hashString(billboardId) };
}

/**
 * Satu langkah rotasi. Mengembalikan state baru (objek baru; input tidak diubah).
 * `isReady(id)` = gambar materi sudah ada di cache & bisa langsung dipasang.
 */
export function stepRotation(
  state: RotationState,
  queue: readonly AdCreative[],
  now: number,
  intervalMs: number,
  isReady: (creativeId: string) => boolean,
): RotationState {
  const stillValid = state.current !== null && queue.some((c) => c.id === state.current) && isReady(state.current);
  if (stillValid && now < state.nextAt) return state;
  if (!queue.length) return { ...state, current: null, nextAt: now + NOT_READY_RETRY_MS };
  // Cari materi siap berikutnya mulai dari cursor (lewati yang belum siap).
  for (let k = 0; k < queue.length; k++) {
    const idx = (state.cursor + k) % queue.length;
    const c = queue[idx] as AdCreative;
    if (!isReady(c.id)) continue;
    if (c.id === state.current) {
      // Hanya materi ini yang siap: tetap tayang, cek lagi sebentar lagi (pengganti mungkin sudah siap).
      if (queue.some((x) => x.id !== c.id && isReady(x.id))) continue;
      return { ...state, nextAt: now + NOT_READY_RETRY_MS };
    }
    return { current: c.id, nextAt: now + intervalMs, cursor: idx + 1 };
  }
  // Tidak ada yang siap: pertahankan materi lama bila masih sah, kalau tidak kembali ke placeholder.
  return { ...state, current: stillValid ? state.current : null, nextAt: now + NOT_READY_RETRY_MS };
}
