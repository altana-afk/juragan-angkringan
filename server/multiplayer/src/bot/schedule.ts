/**
 * Jadwal online/offline bot (jam WIB, UTC+7). Murni & deterministik dari persona + hari.
 *
 * - Bot tidur (offline) di luar jam `wakeHour`–`sleepHour`.
 * - Waktu bangun dibagi menjadi `sessionsPerDay` slot (`weekendSessions` pada Sabtu & Minggu); tiap slot berisi
 *   satu sesi online yang mulai di posisi acak dalam slot. Sesi tidak tumpang tindih dan tidak melewati jam tidur.
 * - Seperti orang sungguhan, kadang bot tidak main seharian (`skipDayChance`).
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
/** Sabtu atau Minggu (WIB). Hari ke-0 (1 Jan 1970) adalah Kamis. */
export function isWeekend(day: number): boolean {
  const dow = (((day + 4) % 7) + 7) % 7;
  return dow === 0 || dow === 6;
}

export function sessionsOn(p: BotPersona, day: number): BotSession[] {
  const count = isWeekend(day) ? (p.weekendSessions ?? p.sessionsPerDay) : p.sessionsPerDay;
  if (count <= 0) return [];
  // Aliran acak terpisah untuk "libur hari ini", supaya jam sesi hari biasa tetap sama seperti sebelumnya.
  if ((p.skipDayChance ?? 0) > 0 && rng(hashString(`${p.seed}:${day}:skip`))() < p.skipDayChance) return [];
  const dayStart = day * DAY_MS - WIB_MS;
  const r = rng(hashString(`${p.seed}:${day}`));
  const awakeFrom = p.wakeHour * 60;
  const sleep = p.sleepHour && p.sleepHour > p.wakeHour ? p.sleepHour : 24;
  const awakeTo = sleep * 60;
  const slot = (awakeTo - awakeFrom) / count;
  const out: BotSession[] = [];
  for (let i = 0; i < count; i++) {
    const len = Math.max(1, Math.min(Math.round(p.sessionMinutes * (0.8 + 0.4 * r())), Math.floor(slot)));
    const room = Math.max(0, slot - len);
    const startMin = awakeFrom + i * slot + r() * room;
    const start = dayStart + Math.floor(startMin) * MIN_MS;
    const end = Math.min(start + len * MIN_MS, dayStart + awakeTo * MIN_MS - MIN_MS, dayStart + DAY_MS - MIN_MS);
    if (end > start) out.push({ start, end });
  }
  return out;
}

/** Sesi online yang sedang berlangsung pada waktu `now`, atau null jika bot offline. */
export function sessionAt(p: BotPersona, now: number): BotSession | null {
  for (const s of sessionsOn(p, wibDay(now))) if (now >= s.start && now < s.end) return s;
  return null;
}

/**
 * Awal sesi online berikutnya setelah `now` (dicari sampai dua minggu ke depan: hari libur & akhir pekan tanpa
 * sesi bisa beruntun). Tanpa sesi sama sekali (mis. 0 sesi setiap hari) → dicek lagi besok.
 */
export function nextSessionStart(p: BotPersona, now: number): number {
  const day = wibDay(now);
  for (let d = day; d <= day + 14; d++) {
    for (const s of sessionsOn(p, d)) if (s.start > now) return s.start;
  }
  return now + DAY_MS;
}

/** Jarak antar tindakan bot saat online (ms). */
export function tickMs(p: BotPersona): number {
  return p.tickMinutes * MIN_MS;
}
