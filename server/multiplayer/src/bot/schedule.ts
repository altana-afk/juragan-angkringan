/**
 * Jadwal online/offline bot (jam WIB, UTC+7). Murni & deterministik dari persona + hari.
 *
 * - Bot tidur (offline) dari tengah malam sampai `wakeHour`.
 * - Setelah bangun, hari dibagi menjadi `sessionsPerDay` slot; tiap slot berisi satu sesi online
 *   yang mulai di posisi acak dalam slot. Sesi tidak pernah saling tumpang tindih dan tidak
 *   melewati tengah malam.
 * - Di luar sesi, bot tidak melakukan apa pun dan tidak memakai alarm (tidak ada biaya).
 */
import { hashString, rng } from '../../../../src/multiplayer/shared/stall/stallRules';
import type { BotPersona } from './persona';

export const DAY_MS = 86_400_000;
const WIB_MS = 7 * 3_600_000;
const MIN_MS = 60_000;

export interface BotSession {
  start: number;
  end: number;
}

/** Indeks hari WIB untuk sebuah timestamp (UTC ms). */
export function wibDay(ms: number): number {
  return Math.floor((ms + WIB_MS) / DAY_MS);
}

/** Sesi online pada hari WIB tertentu, urut waktu. */
export function sessionsOn(p: BotPersona, day: number): BotSession[] {
  const dayStart = day * DAY_MS - WIB_MS;
  const r = rng(hashString(`${p.seed}:${day}`));
  const awakeFrom = p.wakeHour * 60;
  const slot = (24 * 60 - awakeFrom) / p.sessionsPerDay;
  const out: BotSession[] = [];
  for (let i = 0; i < p.sessionsPerDay; i++) {
    const len = Math.round(p.sessionMinutes * (0.8 + 0.4 * r()));
    const room = Math.max(0, slot - len);
    const startMin = awakeFrom + i * slot + r() * room;
    const start = dayStart + Math.floor(startMin) * MIN_MS;
    const end = Math.min(start + len * MIN_MS, dayStart + DAY_MS - MIN_MS);
    out.push({ start, end });
  }
  return out;
}

/** Sesi online yang sedang berlangsung pada waktu `now`, atau null jika bot offline. */
export function sessionAt(p: BotPersona, now: number): BotSession | null {
  for (const s of sessionsOn(p, wibDay(now))) if (now >= s.start && now < s.end) return s;
  return null;
}

/** Awal sesi online berikutnya setelah `now` (dicari sampai dua hari ke depan). */
export function nextSessionStart(p: BotPersona, now: number): number {
  const day = wibDay(now);
  for (let d = day; d <= day + 2; d++) {
    for (const s of sessionsOn(p, d)) if (s.start > now) return s.start;
  }
  throw new Error('no_session_found');
}

/** Jarak antar tindakan bot saat online (ms). */
export function tickMs(p: BotPersona): number {
  return p.tickMinutes * MIN_MS;
}
