/**
 * Persona "kehidupan" bot untuk Global Bot Activity Manager (docs/multiplayer/BOT_ACTIVITY.md).
 *
 * Persona ini TIDAK mengatur cara bermain (itu urusan persona SP / persona MP yang sudah ada), melainkan
 * keputusan hidup: mau main single player, multiplayer, atau istirahat; berapa lama; seberapa suka pindah room.
 *
 * Dibangkitkan deterministik dari seed (hash bot_id) + arketipe. Arketipe hanya memberi RENTANG nilai, jadi dua bot
 * dengan arketipe sama tetap berbeda. Admin bisa menimpa nilai mana pun (disimpan di bot_identities.life_json).
 * Dipakai server (decision engine) dan panel admin (form), murni TypeScript tanpa ketergantungan.
 */

export const BOT_LIFE_KEYS = [
  'singlePlayerPreference',
  'multiplayerPreference',
  'socialPreference',
  'competitionPreference',
  'activityFrequency',
  'restPreference',
  'sessionDurationPreference',
  'roomExplorationPreference',
  'modeSwitchPreference',
] as const;
export type BotLifeKey = (typeof BOT_LIFE_KEYS)[number];

export interface BotLifePersona extends Record<BotLifeKey, number> {
  seed: number;
  archetype: string;
}

export const BOT_LIFE_LABELS: Record<BotLifeKey, { label: string; hint: string }> = {
  singlePlayerPreference: { label: 'Suka single player', hint: 'Bobot memilih main sendiri.' },
  multiplayerPreference: { label: 'Suka multiplayer', hint: 'Bobot memilih masuk room.' },
  socialPreference: { label: 'Suka bersosialisasi', hint: 'Tertarik room yang ramai pemain asli.' },
  competitionPreference: { label: 'Suka bersaing', hint: 'Tertarik room dengan ekonomi & persaingan aktif.' },
  activityFrequency: { label: 'Frekuensi main', hint: 'Makin tinggi makin jarang melewatkan waktu luang.' },
  restPreference: { label: 'Kecenderungan istirahat', hint: 'Lama & seringnya istirahat di antara sesi.' },
  sessionDurationPreference: { label: 'Durasi sesi', hint: '0 = sesi singkat (±15 menit), 1 = sesi panjang (±2,5 jam).' },
  roomExplorationPreference: { label: 'Suka menjelajah room', hint: 'Mengunjungi room berbeda / room baru.' },
  modeSwitchPreference: { label: 'Suka ganti mode', hint: 'Langsung pindah mode/room setelah sesi, tanpa istirahat.' },
};

export interface BotLifeArchetype {
  id: string;
  name: string;
  description: string;
  /** Rentang nilai [min, max] per sifat; sifat yang tidak disebut memakai 0.3–0.7. */
  ranges: Partial<Record<BotLifeKey, readonly [number, number]>>;
  /** Bobot kemunculan saat arketipe dipilih acak dari seed. */
  weight: number;
}

/** Daftar arketipe. Tambah arketipe baru cukup di sini (server & panel ikut). */
export const BOT_LIFE_ARCHETYPES: readonly BotLifeArchetype[] = [
  {
    id: 'solo',
    name: 'Pemain solo',
    description: 'Lebih suka single player, jarang masuk room, sering istirahat, sesi panjang.',
    weight: 2,
    ranges: { singlePlayerPreference: [0.75, 0.95], multiplayerPreference: [0.05, 0.3], socialPreference: [0.05, 0.3], competitionPreference: [0.1, 0.5], activityFrequency: [0.3, 0.6], restPreference: [0.55, 0.85], sessionDurationPreference: [0.6, 0.9], roomExplorationPreference: [0.05, 0.3], modeSwitchPreference: [0.05, 0.25] },
  },
  {
    id: 'sosial',
    name: 'Pemain sosial',
    description: 'Lebih suka multiplayer, suka mengunjungi room berbeda dan berinteraksi, sesi panjang.',
    weight: 2,
    ranges: { singlePlayerPreference: [0.1, 0.35], multiplayerPreference: [0.7, 0.95], socialPreference: [0.7, 0.95], competitionPreference: [0.2, 0.6], activityFrequency: [0.5, 0.8], restPreference: [0.2, 0.5], sessionDurationPreference: [0.6, 0.9], roomExplorationPreference: [0.55, 0.9], modeSwitchPreference: [0.1, 0.35] },
  },
  {
    id: 'kasual',
    name: 'Pemain kasual',
    description: 'Main kedua mode tanpa preferensi kuat, sesi singkat, sering istirahat.',
    weight: 3,
    ranges: { singlePlayerPreference: [0.35, 0.65], multiplayerPreference: [0.35, 0.65], socialPreference: [0.3, 0.6], competitionPreference: [0.1, 0.4], activityFrequency: [0.3, 0.6], restPreference: [0.6, 0.9], sessionDurationPreference: [0.1, 0.35], roomExplorationPreference: [0.2, 0.6], modeSwitchPreference: [0.3, 0.6] },
  },
  {
    id: 'kompetitif',
    name: 'Pemain kompetitif',
    description: 'Suka multiplayer di room dengan ekonomi & persaingan aktif, sering main.',
    weight: 2,
    ranges: { singlePlayerPreference: [0.2, 0.45], multiplayerPreference: [0.7, 0.95], socialPreference: [0.3, 0.6], competitionPreference: [0.75, 0.98], activityFrequency: [0.7, 0.95], restPreference: [0.1, 0.35], sessionDurationPreference: [0.5, 0.85], roomExplorationPreference: [0.3, 0.6], modeSwitchPreference: [0.1, 0.3] },
  },
  {
    id: 'penjelajah',
    name: 'Penjelajah',
    description: 'Sering berganti room dan mode, penasaran dengan room baru.',
    weight: 1,
    ranges: { singlePlayerPreference: [0.3, 0.6], multiplayerPreference: [0.5, 0.8], socialPreference: [0.5, 0.8], competitionPreference: [0.3, 0.6], activityFrequency: [0.5, 0.8], restPreference: [0.3, 0.6], sessionDurationPreference: [0.3, 0.6], roomExplorationPreference: [0.8, 0.98], modeSwitchPreference: [0.4, 0.7] },
  },
  {
    id: 'seimbang',
    name: 'Seimbang',
    description: 'Semua sifat sedang; perilaku paling "rata-rata".',
    weight: 2,
    ranges: { singlePlayerPreference: [0.4, 0.6], multiplayerPreference: [0.4, 0.6], socialPreference: [0.4, 0.6], competitionPreference: [0.4, 0.6], activityFrequency: [0.4, 0.65], restPreference: [0.4, 0.6], sessionDurationPreference: [0.4, 0.6], roomExplorationPreference: [0.35, 0.6], modeSwitchPreference: [0.2, 0.45] },
  },
];
export const BOT_LIFE_ARCHETYPE_BY_ID = new Map(BOT_LIFE_ARCHETYPES.map((a) => [a.id, a]));

/** Hash string → uint32 (FNV-1a), untuk seed dari bot_id. */
export function lifeHash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Pengacak deterministik (mulberry32). */
export function lifeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const round2 = (v: number) => Math.round(v * 100) / 100;

/** Persona kehidupan dari seed. Arketipe tidak disebut → dipilih dari seed sesuai bobotnya. */
export function makeBotLife(seed: number, archetypeId?: string): BotLifePersona {
  const r = lifeRng(seed ^ 0x3c6ef372);
  let arch = archetypeId ? BOT_LIFE_ARCHETYPE_BY_ID.get(archetypeId) : undefined;
  const pickRoll = r();
  if (!arch) {
    const total = BOT_LIFE_ARCHETYPES.reduce((s, a) => s + a.weight, 0);
    let x = pickRoll * total;
    arch = BOT_LIFE_ARCHETYPES[BOT_LIFE_ARCHETYPES.length - 1]!;
    for (const a of BOT_LIFE_ARCHETYPES) {
      if ((x -= a.weight) < 0) {
        arch = a;
        break;
      }
    }
  }
  const out = { seed, archetype: arch.id } as BotLifePersona;
  for (const k of BOT_LIFE_KEYS) {
    const [lo, hi] = arch.ranges[k] ?? [0.3, 0.7];
    out[k] = round2(lo + r() * (hi - lo));
  }
  return out;
}

/** Persona tersimpan (ubahan admin) dilengkapi nilai dari seed; nilai rusak diabaikan. */
export function normalizeBotLife(seed: number, stored: unknown): BotLifePersona {
  const raw = stored && typeof stored === 'object' ? (stored as Record<string, unknown>) : {};
  const base = makeBotLife(seed, typeof raw.archetype === 'string' ? raw.archetype : undefined);
  for (const k of BOT_LIFE_KEYS) {
    const v = raw[k];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1) base[k] = round2(v);
  }
  return base;
}

/**
 * Terapkan ubahan admin. Semua sifat 0–1; `archetype` mengganti arketipe (nilai dibangkitkan ulang dari seed,
 * lalu sifat lain di patch yang sama tetap ditimpa). Mengembalikan objek yang disimpan di life_json.
 */
export function applyBotLifePatch(current: BotLifePersona, patch: Record<string, unknown>): { ok: true; persona: BotLifePersona } | { ok: false; field: string } {
  let out: BotLifePersona = { ...current };
  if ('archetype' in patch) {
    if (typeof patch.archetype !== 'string' || !BOT_LIFE_ARCHETYPE_BY_ID.has(patch.archetype)) return { ok: false, field: 'archetype' };
    out = makeBotLife(current.seed, patch.archetype);
  }
  for (const k of BOT_LIFE_KEYS) {
    if (!(k in patch)) continue;
    const v = patch[k];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1) return { ok: false, field: k };
    out[k] = round2(v);
  }
  return { ok: true, persona: out };
}

// ------------------------------------------------------------------------------------- data admin

export type BotActivityMode = 'IDLE' | 'SINGLE_PLAYER' | 'MULTIPLAYER';
export type BotActivityStatus = 'idle' | 'pending' | 'active';

export interface AdminBotActivity {
  botId: string;
  username: string;
  mpUid: string | null;
  spId: string | null;
  paused: boolean;
  mode: BotActivityMode;
  status: BotActivityStatus;
  roomId: string | null;
  roomName: string | null;
  sessionId: string | null;
  owner: string | null;
  sessionStartedAt: number | null;
  plannedEnd: number | null;
  leaseExpiresAt: number | null;
  endRequestedAt: number | null;
  lastMode: BotActivityMode | null;
  lastRoomId: string | null;
  lastSessionEnd: number | null;
  lastEndReason: string | null;
  nextDecisionAt: number;
  nextPlan: { mode?: BotActivityMode; roomId?: string | null; reason?: string } | null;
  lastDecisionAt: number | null;
  lastReason: string | null;
  life: BotLifePersona;
  /** Lock global: none = tidak ada sesi; held = lease berlaku; expired = lease lewat, menunggu dibersihkan. */
  lock: 'none' | 'held' | 'expired';
  version: number;
}

export interface AdminBotActivityStats {
  total: number;
  idle: number;
  singlePlayer: number;
  multiplayer: number;
  paused: number;
  perRoom: { roomId: string; roomName: string | null; bots: number }[];
  counters: Record<string, number>;
}

export interface AdminBotActivityLogEntry {
  id: number;
  at: number;
  botId: string;
  event: string;
  mode: string | null;
  roomId: string | null;
  sessionId: string | null;
  detail: string | null;
}

export interface AdminBotActivityOverview {
  enabled: boolean;
  serverNow: number;
  scheduler: { lastTickAt: number | null; lastTickMs: number | null; intervalMs: number } | null;
  stats: AdminBotActivityStats;
  bots: AdminBotActivity[];
}
