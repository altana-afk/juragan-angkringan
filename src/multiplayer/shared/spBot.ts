/**
 * Bot single player (docs/multiplayer/SP_BOT.md): persona, jadwal istirahat, dan template.
 *
 * Dipakai bersama oleh Worker (membuat & mengubah bot), panel admin (form persona), dan runner di VPS
 * (memainkan game). Murni TypeScript tanpa ketergantungan supaya bisa dipakai di ketiga tempat.
 *
 * Persona menentukan dua hal:
 * - cara bermain (keahlian, harga, stok, keberanian upgrade) — dibatasi supaya bot tidak terlalu jago;
 * - kapan bermain (jam bangun & tidur, jumlah & lama sesi, jeda antarhari, hari libur) — bot tidak pernah 24/7.
 */

export const SP_DAY_MS = 86_400_000;
const WIB_MS = 7 * 3_600_000;

/** Hari WIB (bilangan bulat) untuk sebuah waktu. */
export function spWibDay(now: number): number {
  return Math.floor((now + WIB_MS) / SP_DAY_MS);
}

/** Pengacak deterministik (mulberry32). */
export function spRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function mix(a: number, b: number): number {
  return (Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35)) >>> 0;
}

export interface SpBotPersona {
  seed: number;
  /** Template asal (hanya label; nilai di bawah yang dipakai). */
  template?: string;
  // ---- cara bermain ----
  /** 0.2–0.9. Makin tinggi makin tepat memperkirakan pembeli & makin sering mengambil keputusan bagus. */
  skill: number;
  /** Pengali harga jual dari harga normal (0.85–1.25). */
  priceFactor: number;
  /** Kecenderungan masak lebih banyak / sedikit dari perkiraan (0.7–1.3). */
  stockBias: number;
  /** 0–1. Seberapa cepat membeli upgrade saat uang cukup. */
  upgradeAppetite: number;
  /** Uang yang selalu disisakan sebelum upgrade (Rp). */
  cashReserve: number;
  // ---- kapan bermain ----
  /** Jam bangun WIB (5–12). Sesi tidak dimulai sebelum jam ini. */
  wakeHour: number;
  /** Jam tidur WIB (20–26; 25 = jam 01.00 dini hari). Sesi selesai sebelum jam ini. */
  sleepHour: number;
  /** Rata-rata sesi bermain per hari (1–4). Setiap hari diacak ±1. */
  sessionsPerDay: number;
  /** Rata-rata lama satu sesi (menit, 15–150). */
  sessionMinutes: number;
  /** Rata-rata waktu nyata untuk satu hari permainan (menit, 4–15). Manusia butuh ±6 menit per hari. */
  dayPaceMinutes: number;
  /** Peluang rehat sebentar (2–15 menit) di antara dua hari permainan (0–0.6). */
  breakChance: number;
  /** Rata-rata hari libur (tidak bermain sama sekali) per minggu (0–4). */
  restDaysPerWeek: number;
  /** Batas hari permainan per hari nyata (2–40). Rem utama supaya bot tidak melesat di leaderboard. */
  maxDaysPerRealDay: number;
}

/** Batas nilai persona yang boleh diatur admin. `int` = bilangan bulat. */
export const SP_PERSONA_LIMITS = {
  skill: { min: 0.2, max: 0.9, int: false, label: 'Keahlian', hint: 'Ketepatan memperkirakan pembeli & mengambil keputusan.' },
  priceFactor: { min: 0.85, max: 1.25, int: false, label: 'Pengali harga jual', hint: '1 = harga normal.' },
  stockBias: { min: 0.7, max: 1.3, int: false, label: 'Kecenderungan stok', hint: '<1 sering kehabisan, >1 sering sisa.' },
  upgradeAppetite: { min: 0, max: 1, int: false, label: 'Semangat upgrade', hint: '0 jarang upgrade, 1 langsung beli.' },
  cashReserve: { min: 0, max: 2_000_000, int: true, label: 'Uang cadangan (Rp)', hint: 'Disisakan sebelum membeli upgrade.' },
  wakeHour: { min: 5, max: 12, int: true, label: 'Jam bangun (WIB)', hint: '' },
  sleepHour: { min: 20, max: 26, int: true, label: 'Jam tidur (WIB, 25 = 01.00)', hint: '' },
  sessionsPerDay: { min: 1, max: 4, int: true, label: 'Sesi per hari', hint: 'Diacak ±1 setiap hari.' },
  sessionMinutes: { min: 15, max: 150, int: true, label: 'Lama sesi (menit)', hint: 'Rata-rata; diacak setiap sesi.' },
  dayPaceMinutes: { min: 4, max: 15, int: true, label: 'Menit nyata per hari permainan', hint: 'Manusia ±6 menit.' },
  breakChance: { min: 0, max: 0.6, int: false, label: 'Peluang rehat antarhari', hint: 'Rehat 2–15 menit.' },
  restDaysPerWeek: { min: 0, max: 4, int: true, label: 'Hari libur per minggu', hint: 'Rata-rata, tidak bermain sama sekali.' },
  maxDaysPerRealDay: { min: 2, max: 40, int: true, label: 'Maks. hari permainan per hari nyata', hint: 'Rem supaya tidak terlalu jago.' },
} as const satisfies Record<string, { min: number; max: number; int: boolean; label: string; hint: string }>;

export type SpPersonaKey = keyof typeof SP_PERSONA_LIMITS;
export const SP_PERSONA_KEYS = Object.keys(SP_PERSONA_LIMITS) as SpPersonaKey[];

const round2 = (v: number) => Math.round(v * 100) / 100;

/** Persona acak dari seed: pemain "biasa", tidak terlalu jago. */
export function makeSpPersona(seed: number): SpBotPersona {
  const r = spRng(seed);
  const between = (a: number, b: number) => a + r() * (b - a);
  return {
    seed,
    skill: round2(between(0.3, 0.7)),
    priceFactor: round2(between(0.92, 1.12)),
    stockBias: round2(between(0.85, 1.15)),
    upgradeAppetite: round2(between(0.2, 0.7)),
    cashReserve: Math.round(between(50_000, 400_000) / 10_000) * 10_000,
    wakeHour: 6 + Math.floor(r() * 4),
    sleepHour: 22 + Math.floor(r() * 3),
    sessionsPerDay: 1 + Math.floor(r() * 3),
    sessionMinutes: 25 + Math.floor(r() * 60),
    dayPaceMinutes: 5 + Math.floor(r() * 5),
    breakChance: round2(between(0.1, 0.35)),
    restDaysPerWeek: Math.floor(r() * 3),
    maxDaysPerRealDay: 6 + Math.floor(r() * 10),
  };
}

export interface SpBotTemplate {
  id: string;
  name: string;
  description: string;
  patch: Partial<Record<SpPersonaKey, number>>;
}

/** Gaya pemain yang umum. Hanya menimpa sebagian sifat; sisanya tetap acak dari seed. */
export const SP_BOT_TEMPLATES: readonly SpBotTemplate[] = [
  { id: 'acak', name: 'Acak (pemain biasa)', description: 'Semua sifat diacak dari seed, kemampuan sedang.', patch: {} },
  { id: 'santai', name: 'Pemain santai', description: 'Main sebentar sekali-dua kali sehari, sering rehat, jarang upgrade.', patch: { skill: 0.35, sessionsPerDay: 1, sessionMinutes: 30, breakChance: 0.4, upgradeAppetite: 0.25, maxDaysPerRealDay: 5, restDaysPerWeek: 2 } },
  { id: 'pekerja', name: 'Pekerja kantoran', description: 'Main malam setelah pulang kerja, libur akhir pekan tidak menentu.', patch: { wakeHour: 12, sleepHour: 24, sessionsPerDay: 1, sessionMinutes: 70, maxDaysPerRealDay: 10, restDaysPerWeek: 1 } },
  { id: 'mahasiswa', name: 'Mahasiswa', description: 'Bangun siang, main beberapa kali sampai larut malam.', patch: { wakeHour: 10, sleepHour: 26, sessionsPerDay: 3, sessionMinutes: 45, skill: 0.5, maxDaysPerRealDay: 15 } },
  { id: 'pensiunan', name: 'Pensiunan teliti', description: 'Bangun pagi, main pelan & hati-hati, uang cadangan besar.', patch: { wakeHour: 5, sleepHour: 21, dayPaceMinutes: 11, cashReserve: 1_000_000, upgradeAppetite: 0.3, skill: 0.6, maxDaysPerRealDay: 8 } },
  { id: 'ambisius', name: 'Pemain ambisius', description: 'Sering main dan cepat upgrade, tapi tetap ada batas harian.', patch: { skill: 0.75, sessionsPerDay: 3, sessionMinutes: 80, upgradeAppetite: 0.85, dayPaceMinutes: 5, maxDaysPerRealDay: 22, restDaysPerWeek: 0 } },
  { id: 'pedagang-mahal', name: 'Pedagang harga tinggi', description: 'Pasang harga di atas normal, stok pas-pasan.', patch: { priceFactor: 1.18, stockBias: 0.85 } },
  { id: 'murah-meriah', name: 'Murah meriah', description: 'Harga di bawah normal, masak banyak.', patch: { priceFactor: 0.9, stockBias: 1.2 } },
  { id: 'pemula', name: 'Pemula', description: 'Masih belajar: sering salah hitung stok, jarang upgrade.', patch: { skill: 0.22, upgradeAppetite: 0.15, maxDaysPerRealDay: 6 } },
  { id: 'begadang', name: 'Si begadang', description: 'Main malam sampai dini hari, sesi panjang.', patch: { wakeHour: 12, sleepHour: 26, sessionsPerDay: 2, sessionMinutes: 110 } },
  { id: 'akhir-pekan', name: 'Main seminggu sekali-dua', description: 'Sering libur, sekali main lama.', patch: { restDaysPerWeek: 4, sessionsPerDay: 2, sessionMinutes: 120, maxDaysPerRealDay: 18 } },
];
export const SP_BOT_TEMPLATE_BY_ID = new Map(SP_BOT_TEMPLATES.map((t) => [t.id, t]));

/** Terapkan ubahan; nilai di luar batas ditolak (field pertama yang salah dikembalikan). */
export function applySpPatch(p: SpBotPersona, patch: Record<string, unknown>): { ok: true; persona: SpBotPersona } | { ok: false; field: string } {
  const out: SpBotPersona = { ...p };
  for (const key of SP_PERSONA_KEYS) {
    if (!(key in patch)) continue;
    const v = patch[key];
    const lim = SP_PERSONA_LIMITS[key];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < lim.min || v > lim.max || (lim.int && !Number.isInteger(v))) return { ok: false, field: key };
    out[key] = lim.int ? v : round2(v);
  }
  if (out.sleepHour - out.wakeHour < 4) return { ok: false, field: 'sleepHour' };
  return { ok: true, persona: out };
}

/** Persona dari seed + template. Template tidak dikenal → null. */
export function spPersonaFromTemplate(seed: number, templateId?: string): SpBotPersona | null {
  const base = makeSpPersona(seed);
  if (!templateId || templateId === 'acak') return { ...base, template: 'acak' };
  const t = SP_BOT_TEMPLATE_BY_ID.get(templateId);
  if (!t) return null;
  const res = applySpPatch(base, t.patch);
  return res.ok ? { ...res.persona, template: t.id } : null;
}

/** Lengkapi persona yang dibaca dari penyimpanan (field baru diambil dari seed). */
export function normalizeSpPersona(raw: Partial<SpBotPersona> & { seed: number }): SpBotPersona {
  return { ...makeSpPersona(raw.seed), ...raw };
}

// ------------------------------------------------------------------------------------- jadwal

export interface SpSession {
  start: number;
  end: number;
}

/**
 * Sesi bermain pada satu hari WIB. Hari libur → []. Jumlah, jam, dan lama sesi diacak per hari dari seed,
 * jadi jadwal berbeda setiap hari tetapi tetap bisa dihitung ulang (panel admin menampilkan jadwal yang sama
 * dengan yang dijalankan runner).
 */
export function spSessionsOn(p: SpBotPersona, wibDay: number): SpSession[] {
  const r = spRng(mix(p.seed, wibDay));
  if (r() < p.restDaysPerWeek / 7) return [];
  const count = Math.max(1, Math.min(5, p.sessionsPerDay + Math.floor(r() * 3) - 1));
  const dayStart = wibDay * SP_DAY_MS - WIB_MS;
  // Bangun & tidur bergeser ±45 menit setiap hari.
  const wake = dayStart + p.wakeHour * 3_600_000 + Math.round((r() - 0.5) * 90) * 60_000;
  const sleep = dayStart + p.sleepHour * 3_600_000 + Math.round((r() - 0.5) * 90) * 60_000;
  const span = sleep - wake;
  if (span <= 0) return [];
  const sessions: SpSession[] = [];
  // Bagi waktu bangun menjadi `count` petak; satu sesi acak di setiap petak (tidak bertumpuk).
  const slot = span / count;
  for (let i = 0; i < count; i++) {
    const len = Math.min(slot * 0.9, p.sessionMinutes * (0.6 + r() * 0.8) * 60_000);
    const start = wake + i * slot + r() * (slot - len);
    sessions.push({ start: Math.round(start), end: Math.round(start + len) });
  }
  return sessions;
}

/** Sesi yang sedang berjalan (termasuk sesi kemarin yang melewati tengah malam), atau null. */
export function spSessionAt(p: SpBotPersona, now: number): SpSession | null {
  const day = spWibDay(now);
  for (const d of [day - 1, day]) for (const s of spSessionsOn(p, d)) if (s.start <= now && now < s.end) return s;
  return null;
}

/** Awal sesi berikutnya dalam 8 hari ke depan, atau null (mis. libur terus). */
export function spNextSession(p: SpBotPersona, now: number): number | null {
  const day = spWibDay(now);
  for (let d = day; d < day + 8; d++) for (const s of spSessionsOn(p, d)) if (s.start > now) return s.start;
  return null;
}

// ------------------------------------------------------------------------------------- identitas

const NAMES = ['budi', 'sari', 'andi', 'rina', 'dewi', 'agus', 'tono', 'wati', 'eko', 'yanti', 'joko', 'putri', 'bayu', 'nina', 'rizki', 'fajar', 'dimas', 'ayu', 'indra', 'lia', 'reza', 'tika', 'hendra', 'mega', 'arif', 'lestari', 'gilang', 'nadia', 'rudi', 'sinta', 'wahyu', 'yoga', 'intan', 'galih', 'vina', 'kevin', 'citra', 'adit', 'salsa', 'bima'];
const TAILS = ['', '', '_', 'gaming', 'jkt', 'sby', 'id', 'xx', 'kece', 'ganteng', 'manis', 'pro', 'aja', 'nih', 'kun', 'chan'];

/**
 * Username yang terlihat seperti buatan manusia dan lolos aturan leaderboard (3–16 karakter: huruf, angka, _).
 * Tidak pernah mengandung kata "bot".
 */
export function spUsername(seed: number): string {
  const r = spRng(mix(seed, 0x5bd1e995));
  const name = NAMES[Math.floor(r() * NAMES.length)]!;
  const cap = r() < 0.3 ? name[0]!.toUpperCase() + name.slice(1) : name;
  const tail = TAILS[Math.floor(r() * TAILS.length)]!;
  const num = r() < 0.6 ? String(Math.floor(r() * (r() < 0.5 ? 100 : 10000))) : '';
  const joined = r() < 0.5 ? `${cap}${tail}${num}` : `${cap}${num}${tail}`;
  return joined.replace(/[^A-Za-z0-9_]/g, '').slice(0, 16).padEnd(3, '0');
}

export const SP_USERNAME_RE = /^[A-Za-z0-9_]{3,16}$/;
export const spUsernameOk = (name: string): boolean => SP_USERNAME_RE.test(name) && !/bot/i.test(name);

// ------------------------------------------------------------------------------------- data admin

/** Laporan runner tentang satu bot (dikirim berkala ke Worker). */
export interface SpBotReport {
  /** Sedang apa sekarang. */
  activity: 'playing' | 'break' | 'resting' | 'sleeping' | 'paused' | 'error' | 'multiplayer';
  day: number;
  money: number;
  bestDayRevenue: number;
  peakMoney: number;
  /** Hari permainan yang sudah dimainkan hari ini (WIB). */
  daysToday: number;
  /** Kapan bot terakhir memainkan satu hari. */
  lastPlayedAt: number | null;
  error?: string;
}

export interface AdminSpBot {
  id: string;
  username: string;
  status: 'active' | 'paused' | 'deleting';
  persona: SpBotPersona;
  createdAt: number;
  report: SpBotReport | null;
  reportAt: number | null;
  /** Sesi hari ini (WIB) & sesi berikutnya menurut persona. */
  schedule: SpSession[];
  nextSession: number | null;
}

export interface AdminSpRunner {
  /** Terakhir runner menghubungi Worker; null = belum pernah. */
  lastSeenAt: number | null;
  version: string | null;
  host: string | null;
}
