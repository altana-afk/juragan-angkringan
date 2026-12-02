/**
 * Jam dunia Multiplayer — satu sumber kebenaran waktu untuk semua sistem.
 *
 * Waktu dunia dihitung dari "jangkar" (anchor) yang disimpan server:
 *   gameMs = anchor.gameMs + (realNow − anchor.realMs) × anchor.scale
 *
 * - `realNow` SELALU jam server (Date.now() di Worker/Durable Object). Client hanya memakai
 *   rumus yang sama untuk tampilan, dengan selisih jam yang diukur lewat ping/pong.
 * - Mengganti skala tidak membuat waktu melompat: buat jangkar baru di titik sekarang
 *   (lihat `rescale`).
 * - Semua fungsi murni (tanpa Date.now() tersembunyi) agar mudah diuji dan idempotent.
 */
import { MP_CONFIG } from './config';

export const MS_PER_GAME_MINUTE = 60_000;
export const MS_PER_GAME_HOUR = 60 * MS_PER_GAME_MINUTE;
export const MS_PER_GAME_DAY = 24 * MS_PER_GAME_HOUR;

export interface ClockAnchor {
  /** Jam server (ms epoch) saat jangkar dibuat. */
  readonly realMs: number;
  /** Waktu game (ms sejak awal dunia, 00:00 hari ke-1 = 0) saat jangkar dibuat. */
  readonly gameMs: number;
  /** Berapa ms game per 1 ms nyata. */
  readonly scale: number;
}

export interface WorldDate {
  /** Hari ke-berapa (mulai 1). */
  day: number;
  hour: number;
  minute: number;
  /** Menit sejak 00:00 hari ini (0–1439). */
  minuteOfDay: number;
}

export function clampScale(scale: number): number {
  if (!Number.isFinite(scale)) return MP_CONFIG.time.defaultScale;
  return Math.min(MP_CONFIG.time.maxScale, Math.max(MP_CONFIG.time.minScale, scale));
}

/** Jangkar untuk room baru: dunia mulai jam `startHour` hari ke-1 tepat saat `realNow`. */
export function initialAnchor(realNow: number, scale: number = MP_CONFIG.time.defaultScale): ClockAnchor {
  return { realMs: realNow, gameMs: MP_CONFIG.time.startHour * MS_PER_GAME_HOUR, scale: clampScale(scale) };
}

/** Waktu game (ms) pada jam server `realNow`. Tidak pernah mundur sebelum jangkar. */
export function gameMsAt(anchor: ClockAnchor, realNow: number): number {
  const elapsed = Math.max(0, realNow - anchor.realMs);
  return Math.floor(anchor.gameMs + elapsed * anchor.scale);
}

/** Jam server (ms) saat waktu game mencapai `gameMs` (untuk menjadwalkan alarm). */
export function realMsFor(anchor: ClockAnchor, gameMs: number): number {
  if (gameMs <= anchor.gameMs) return anchor.realMs;
  return anchor.realMs + Math.ceil((gameMs - anchor.gameMs) / anchor.scale);
}

/** Ganti skala tanpa lompatan waktu: jangkar baru = waktu sekarang. */
export function rescale(anchor: ClockAnchor, realNow: number, newScale: number): ClockAnchor {
  return { realMs: realNow, gameMs: gameMsAt(anchor, realNow), scale: clampScale(newScale) };
}

export function toWorldDate(gameMs: number): WorldDate {
  const ms = Math.max(0, Math.floor(gameMs));
  const day = Math.floor(ms / MS_PER_GAME_DAY) + 1;
  const minuteOfDay = Math.floor((ms % MS_PER_GAME_DAY) / MS_PER_GAME_MINUTE);
  return { day, hour: Math.floor(minuteOfDay / 60), minute: minuteOfDay % 60, minuteOfDay };
}

/**
 * Waktu game (ms) berikutnya untuk jam tertentu (mis. 17:00 pembagian keuntungan), SETELAH `fromGameMs`.
 * Jika `fromGameMs` tepat di jam itu, hasilnya hari berikutnya — pemanggil menyimpan "sudah diproses
 * sampai" agar jadwal yang sama tidak dijalankan dua kali.
 */
export function nextGameTimeAtHour(fromGameMs: number, hour: number, minute = 0): number {
  const target = (hour * 60 + minute) * MS_PER_GAME_MINUTE;
  const dayStart = Math.floor(fromGameMs / MS_PER_GAME_DAY) * MS_PER_GAME_DAY;
  const today = dayStart + target;
  return today > fromGameMs ? today : today + MS_PER_GAME_DAY;
}

/**
 * Semua kejadian terjadwal harian pada jam `hour` dalam rentang (fromGameMs, toGameMs].
 * Dibatasi `limit` agar pemrosesan offline yang sangat panjang tetap ringan (catch-up bertahap).
 */
export function dailyOccurrences(fromGameMs: number, toGameMs: number, hour: number, limit = 64): number[] {
  const out: number[] = [];
  let t = nextGameTimeAtHour(fromGameMs, hour);
  while (t <= toGameMs && out.length < limit) {
    out.push(t);
    t += MS_PER_GAME_DAY;
  }
  return out;
}

/**
 * Perkiraan selisih jam client terhadap server dari satu ping/pong (metode NTP sederhana).
 * offset = jamServer − jamClient. Dipakai client HANYA untuk tampilan.
 */
export function estimateClockOffset(clientSentMs: number, serverMs: number, clientReceivedMs: number): { offset: number; rtt: number } {
  const rtt = Math.max(0, clientReceivedMs - clientSentMs);
  return { offset: Math.round(serverMs + rtt / 2 - clientReceivedMs), rtt };
}

export function formatWorldTime(date: WorldDate): string {
  return `${String(date.hour).padStart(2, '0')}:${String(date.minute).padStart(2, '0')}`;
}
