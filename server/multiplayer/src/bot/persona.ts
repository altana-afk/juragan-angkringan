/**
 * Persona bot Multiplayer: konfigurasi perilaku yang dibangkitkan dari seed (deterministik).
 *
 * Bot adalah pemain biasa di sisi server. Persona hanya mengatur KEPUTUSAN (harga, resep,
 * belanja, jam aktif), bukan aturan. Semua aksi tetap lewat jalur perintah & validator yang sama.
 */
import { MP_RECIPES, rng } from '../../../../src/multiplayer/shared/stall/stallRules';
import { BOT_TEMPLATE_BY_ID } from '../../../../src/multiplayer/shared/botTemplates';
import { ADMIN_PERSONA_FRACTIONS, ADMIN_PERSONA_LIMITS, ADMIN_PERSONA_MAX_FAVORITES } from '../../../../src/multiplayer/shared/admin';

export interface BotPersona {
  seed: number;
  /** Harga jual relatif terhadap harga dasar resep (0.9–1.25). */
  markup: number;
  /** Resep yang sering dijual, urut prioritas (dua resep awal yang sudah terbuka). */
  favorites: string[];
  /** Stok (porsi) di bawah angka ini memicu masak ulang. */
  restockBelow: number;
  /** Porsi sekali masak. */
  batch: number;
  /** Jam WIB bot mulai bangun (5–7). Sebelum jam ini bot offline. */
  wakeHour: number;
  /** Jumlah sesi online per hari (2–3). */
  sessionsPerDay: number;
  /** Panjang rata-rata sesi online, menit (25–60). */
  sessionMinutes: number;
  /** Jeda antar tindakan saat online, menit (2–4). */
  tickMinutes: number;
  /** Peluang mencoba satu langkah strategis per tick (0.2–0.6). */
  ambition: number;
  /** Bagian saldo yang berani dipakai untuk satu investasi besar (0.2–0.5). */
  risk: number;
  /** Minat per bidang (0–1): makin besar makin sering dipilih. */
  interests: Record<BotInterest, number>;
  /** Jumlah plot maksimal yang ingin dimiliki (0–2). */
  maxPlots: number;
  /** Jumlah resep sendiri yang ingin dibuat (0–2). */
  maxOwnRecipes: number;
  /** Jumlah resep berlisensi milik pemain lain yang ingin dipakai (0–2). */
  maxLicenses: number;
  /** Jam WIB bot berhenti main (1–24). Tidak ada sesi setelah jam ini. */
  sleepHour: number;
  /** Peluang bot tidak main sama sekali pada suatu hari. */
  skipDayChance: number;
  /** Jumlah sesi pada Sabtu & Minggu (0 = tidak main di akhir pekan). */
  weekendSessions: number;
  /** Peluang bot diam (AFK) pada satu giliran saat online. */
  idleChance: number;
  /** Variasi acak jeda antar tindakan (0–0.9 = ±0–90%). */
  tickJitter: number;
  /** Variasi harga harian per menu (±, dari harga target). */
  priceJitter: number;
  /** Bagian saldo yang dipakai belanja bahan per giliran. */
  spendShare: number;
  /** Template yang dipakai saat bot dibuat (hanya informasi untuk admin). */
  template?: string;
}

export const BOT_INTERESTS = ['upgrade', 'move', 'recipe', 'land', 'market', 'shares', 'group', 'staff'] as const;
export type BotInterest = (typeof BOT_INTERESTS)[number];

/** Nama depan & belakang dipilih dari daftar umum, dipakai untuk username yang terlihat seperti pemain. */
const FIRST_NAMES = ['rina', 'budi', 'sari', 'dimas', 'wahyu', 'ayu', 'fajar', 'nadia', 'rizky', 'lestari', 'yoga', 'putri', 'agus', 'dewi', 'hendra', 'tika', 'bayu', 'nisa', 'andi', 'wulan'];
const SUFFIXES = ['', '_', '.id', '07', '99', '_jaya', '_ar', 'ku'];

const USERNAME_RE = /^[a-z][a-z0-9_.]{2,19}$/i;

/** Username yang boleh dipakai bot: format seperti pemain biasa dan tidak mengandung kata "bot". */
export function isHumanLikeUsername(name: string): boolean {
  return USERNAME_RE.test(name) && !/bot/i.test(name);
}

/** Username acak yang terlihat seperti pemain sungguhan (belum tentu unik; pemanggil mengecek). */
export function generateUsername(seed: number): string {
  const r = rng(seed);
  const first = FIRST_NAMES[Math.floor(r() * FIRST_NAMES.length)]!;
  const digits = r() < 0.5 ? '' : String(10 + Math.floor(r() * 89));
  const suffix = SUFFIXES[Math.floor(r() * SUFFIXES.length)]!;
  return `${first}${digits}${suffix}`.slice(0, 20);
}

/** Membangkitkan persona dari seed. Urutan pengacakan tetap, jadi seed yang sama selalu menghasilkan persona yang sama. */
export function makePersona(seed: number): BotPersona {
  const r = rng(seed >>> 0);
  const starters = MP_RECIPES.filter((x) => x.unlock.type === 'start').map((x) => x.id);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
  const first = pick(starters);
  let second = pick(starters);
  if (second === first) second = starters[(starters.indexOf(first) + 1) % starters.length]!;
  const base = {
    seed,
    markup: Math.round((0.9 + r() * 0.35) * 100) / 100,
    favorites: [first, second],
    restockBelow: 3 + Math.floor(r() * 5),
    batch: 4 + Math.floor(r() * 5),
    wakeHour: 5 + Math.floor(r() * 3),
    sessionsPerDay: 2 + Math.floor(r() * 2),
    sessionMinutes: 25 + Math.floor(r() * 36),
    tickMinutes: 2 + Math.floor(r() * 3),
    ...strategyTraits(seed),
  };
  return { ...base, ...humanTraits(seed, base.sessionsPerDay) };
}

/**
 * Kebiasaan yang membuat bot terasa seperti orang: jam tidur, kadang tidak main, akhir pekan berbeda, kadang diam
 * saat online, jeda dan harga yang tidak selalu sama. Aliran acak sendiri, jadi sifat lama dari seed tidak berubah.
 */
function humanTraits(seed: number, sessionsPerDay: number): Pick<BotPersona, 'sleepHour' | 'skipDayChance' | 'weekendSessions' | 'idleChance' | 'tickJitter' | 'priceJitter' | 'spendShare'> {
  const r = rng((seed ^ 0x27d4eb2f) >>> 0);
  const round = (x: number) => Math.round(x * 100) / 100;
  return {
    sleepHour: 21 + Math.floor(r() * 4),
    skipDayChance: round(r() * 0.15),
    weekendSessions: Math.max(1, sessionsPerDay - 1 + Math.floor(r() * 3)),
    idleChance: round(0.05 + r() * 0.2),
    tickJitter: round(0.2 + r() * 0.3),
    priceJitter: round(r() * 0.06),
    spendShare: round(0.2 + r() * 0.25),
  };
}

/**
 * Sifat strategi dipakai dengan aliran acak terpisah (seed turunan), supaya persona lama tetap sama
 * untuk field yang sudah ada dan hanya mendapat field baru.
 */
function strategyTraits(seed: number): Pick<BotPersona, 'ambition' | 'risk' | 'interests' | 'maxPlots' | 'maxOwnRecipes' | 'maxLicenses'> {
  const r = rng((seed ^ 0x5bd1e995) >>> 0);
  const interests = {} as Record<BotInterest, number>;
  for (const k of BOT_INTERESTS) interests[k] = Math.round((0.2 + r() * 0.8) * 100) / 100;
  return {
    ambition: Math.round((0.2 + r() * 0.4) * 100) / 100,
    risk: Math.round((0.2 + r() * 0.3) * 100) / 100,
    interests,
    maxPlots: Math.floor(r() * 3),
    maxOwnRecipes: Math.floor(r() * 3),
    // Ditambahkan paling akhir agar sifat lain dari seed yang sama tidak berubah.
    maxLicenses: Math.floor(r() * 3),
  };
}

/** Lengkapi persona tersimpan (mungkin dari versi lama) dengan nilai bawaan dari seed-nya. */
export function normalizePersona(raw: Partial<BotPersona> & { seed: number }): BotPersona {
  const base = makePersona(raw.seed);
  const p = { ...base, ...raw, interests: { ...base.interests, ...(raw.interests ?? {}) } };
  // Jaga persona lama tetap di dalam batas sekarang (mis. jam tidur sebelum jam bangun).
  p.tickMinutes = Math.max(PERSONA_LIMITS.tickMinutes[0], p.tickMinutes);
  if (p.sleepHour <= p.wakeHour) p.sleepHour = 24;
  return p;
}

/**
 * Persona dari seed + template admin (src/multiplayer/shared/botTemplates.ts). Template tidak dikenal → null.
 * Template hanya menimpa sebagian sifat; sisanya tetap dari seed.
 */
export function personaFromTemplate(seed: number, templateId: string | undefined): BotPersona | null {
  const base = makePersona(seed);
  if (!templateId) return base;
  const t = BOT_TEMPLATE_BY_ID.get(templateId);
  if (!t) return null;
  const res = applyPersonaPatch(base, t.patch as Record<string, unknown>);
  return res.ok ? { ...res.persona, template: t.id } : null;
}

/** Batas nilai persona yang boleh diubah admin (sumber bersama dengan panel admin). */
export const PERSONA_LIMITS = ADMIN_PERSONA_LIMITS;

/**
 * Terapkan perubahan persona dari admin. Nilai di luar batas ditolak (null + alasan).
 * `favorites` harus resep bawaan yang dikenal.
 */
export function applyPersonaPatch(p: BotPersona, patch: Record<string, unknown>): { ok: true; persona: BotPersona } | { ok: false; field: string } {
  const out: BotPersona = { ...p, interests: { ...p.interests } };
  for (const [key, [min, max]] of Object.entries(PERSONA_LIMITS) as [keyof typeof PERSONA_LIMITS, readonly [number, number]][]) {
    if (!(key in patch)) continue;
    const v = patch[key];
    const integer = !ADMIN_PERSONA_FRACTIONS.has(key);
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max || (integer && !Number.isInteger(v))) return { ok: false, field: key };
    (out as unknown as Record<string, number>)[key] = integer ? v : Math.round(v * 100) / 100;
  }
  if ('favorites' in patch) {
    const f = patch.favorites;
    if (!Array.isArray(f) || f.length < 1 || f.length > ADMIN_PERSONA_MAX_FAVORITES || !f.every((id) => typeof id === 'string' && MP_RECIPES.some((r) => r.id === id))) return { ok: false, field: 'favorites' };
    out.favorites = [...new Set(f as string[])];
  }
  if ('interests' in patch) {
    const i = patch.interests;
    if (!i || typeof i !== 'object') return { ok: false, field: 'interests' };
    for (const [k, v] of Object.entries(i)) {
      if (!(BOT_INTERESTS as readonly string[]).includes(k) || typeof v !== 'number' || !(v >= 0 && v <= 1)) return { ok: false, field: 'interests' };
      out.interests[k as BotInterest] = Math.round(v * 100) / 100;
    }
  }
  // Jam tidur harus setelah jam bangun (keduanya bisa diubah bersamaan dalam satu patch).
  if (out.sleepHour <= out.wakeHour) return { ok: false, field: 'sleepHour' };
  return { ok: true, persona: out };
}
