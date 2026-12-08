/**
 * Decision Engine bot (docs/multiplayer/BOT_ACTIVITY.md): menentukan apa yang ingin dilakukan bot sekarang —
 * single player, multiplayer (di room mana), melanjutkan sesi, berganti mode/room, atau istirahat.
 *
 * Murni: tidak membaca database, tidak menulis apa pun. Semua keadaan masuk lewat `DecisionContext`, jadi keputusan
 * bisa diuji dan ditelusuri. Pengacak deterministik: seed = hash(bot_id, menit keputusan) — keputusan yang sama
 * bisa dihitung ulang saat debugging (seed dicatat di `trace`).
 *
 * Yang dipertimbangkan: persona kehidupan (preferensi), jadwal (jendela sesi dari persona SP & MP yang sudah ada),
 * riwayat (mode/room terakhir, lama sesi terakhir, alasan berakhir), waktu istirahat, batas harian single player,
 * ketersediaan & kondisi room.
 */
import { lifeHash, lifeRng, type BotActivityMode, type BotLifePersona } from '../../../../../src/multiplayer/shared/botLife';

const MIN = 60_000;
const HOUR = 60 * MIN;

export interface ActivityWindow {
  start: number;
  end: number;
  /** Jadwal asal jendela ini. */
  source: 'sp' | 'mp';
}

export interface RoomCandidate {
  id: string;
  name: string;
  capacity: number;
  members: number;
  /** Jumlah online menurut lobby (pemain asli + bot). */
  online: number;
  /** Bot lain yang sedang aktif di room ini menurut registry. */
  botsActive: number;
  hasPassword: boolean;
  archived: boolean;
  /** Bot sudah punya slot (anggota) di room ini. */
  isMember: boolean;
  /** Bot dijeda admin khusus di room ini. */
  botPaused?: boolean;
  visits: number;
  lastVisitAt: number | null;
}

export interface DecisionLimits {
  /** Maks. bot aktif bersamaan di satu room. */
  maxBotsPerRoom: number;
  /** Slot yang selalu disisakan untuk pemain asli saat bot masuk room baru. */
  reserveSlots: number;
  /** Maks. room yang boleh menjadi keanggotaan bot (jelajah room baru dibatasi). */
  maxMemberships: number;
}

export interface DecisionContext {
  now: number;
  botId: string;
  life: BotLifePersona;
  caps: { sp: boolean; mp: boolean; /** boleh bergabung ke room yang belum pernah dimasuki */ explore: boolean };
  /** Sesi yang sedang berjalan (null = IDLE). */
  current: { mode: Exclude<BotActivityMode, 'IDLE'>; roomId: string | null; startedAt: number; plannedEnd: number } | null;
  last: { mode: BotActivityMode | null; roomId: string | null; sessionStart: number | null; sessionEnd: number | null; endReason: string | null } | null;
  /** Jendela jadwal yang sedang berlangsung (gabungan jadwal SP & MP), atau null bila bot sedang tidur/libur. */
  window: ActivityWindow | null;
  nextWindowStart: number | null;
  /** Batas maxDaysPerRealDay single player hari ini sudah tercapai. */
  spDailyLimit: boolean;
  rooms: RoomCandidate[];
  memberships: number;
  limits: DecisionLimits;
  /** Rencana lanjutan dari keputusan sebelumnya (mis. ganti mode setelah sesi SP dilepas runner). */
  plan: { mode?: BotActivityMode; roomId?: string | null } | null;
}

export type Decision =
  | { kind: 'START'; mode: 'SINGLE_PLAYER' | 'MULTIPLAYER'; roomId?: string; join?: boolean; plannedEnd: number; switched: 'mode' | 'room' | null; reason: string }
  | { kind: 'CONTINUE'; plannedEnd: number; reason: string }
  | { kind: 'SWITCH_ROOM'; roomId: string; join: boolean; plannedEnd: number; reason: string }
  | { kind: 'END'; then: { mode: 'SINGLE_PLAYER' | 'MULTIPLAYER'; roomId?: string | null } | null; restUntil: number; reason: string }
  | { kind: 'WAIT'; until: number; reason: string };

export interface DecisionTrace {
  seed: number;
  weights?: Record<string, number>;
  rooms?: { id: string; score: number }[];
}

export function decisionSeed(botId: string, now: number): number {
  return lifeHash(`${botId}:${Math.floor(now / MIN)}`);
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Lama sesi yang diinginkan (ms): 15 menit (durasi 0) sampai ±2,5 jam (durasi 1), diacak ±30%. */
export function wantedDuration(life: BotLifePersona, r: () => number): number {
  return Math.round((15 + life.sessionDurationPreference * 135) * (0.7 + r() * 0.6) * MIN);
}

/** Lama istirahat setelah sesi (ms): sebanding dengan lama sesi & kecenderungan istirahat, minimal 3 menit. */
export function restDuration(life: BotLifePersona, lastSessionMs: number, r: () => number): number {
  const len = clamp(lastSessionMs, 5 * MIN, 4 * HOUR);
  return Math.round(len * (0.15 + life.restPreference * 1.1) * (0.7 + r() * 0.6) + 3 * MIN);
}

/** Pilih room menurut preferensi; null bila tidak ada room yang memenuhi syarat. */
export function chooseRoom(ctx: DecisionContext, r: () => number, exclude: string | null = null): { room: RoomCandidate; join: boolean; ranked: { id: string; score: number }[] } | null {
  const L = ctx.life;
  const eligible = ctx.rooms.filter((x) => {
    if (x.archived || x.botPaused || x.id === exclude) return false;
    if (x.botsActive >= ctx.limits.maxBotsPerRoom) return false;
    if (x.isMember) return true;
    // Room baru: bot harus boleh menjelajah, belum terlalu banyak keanggotaan, tanpa password (bot tidak tahu
    // password), dan masih menyisakan slot untuk pemain asli.
    return ctx.caps.explore && L.roomExplorationPreference > 0.05 && ctx.memberships < ctx.limits.maxMemberships && !x.hasPassword && x.members < x.capacity - ctx.limits.reserveSlots;
  });
  if (!eligible.length) return null;
  const day = 24 * HOUR;
  const ranked = eligible.map((x) => {
    const humans = Math.max(0, x.online - x.botsActive);
    let s = 0.2;
    s += L.socialPreference * Math.min(1, humans / 4) * 1.2;
    s += L.competitionPreference * Math.min(1, (x.online + x.members * 0.3) / 8);
    s += x.isMember ? (1 - L.roomExplorationPreference) * (0.6 + (Math.min(x.visits, 10) / 10) * 0.3) : L.roomExplorationPreference * 0.8;
    if (x.lastVisitAt === null || ctx.now - x.lastVisitAt > day) s += L.roomExplorationPreference * 0.4;
    if (ctx.last?.roomId === x.id) s -= L.roomExplorationPreference * 0.5;
    return { room: x, score: Math.max(0.02, Math.round(s * 1000) / 1000) };
  });
  const total = ranked.reduce((a, b) => a + b.score * b.score, 0);
  let roll = r() * total;
  let pick = ranked[ranked.length - 1]!;
  for (const c of ranked) {
    if ((roll -= c.score * c.score) < 0) {
      pick = c;
      break;
    }
  }
  return { room: pick.room, join: !pick.room.isMember, ranked: ranked.map((c) => ({ id: c.room.id, score: c.score })) };
}

function weighted<T extends string>(w: Record<T, number>, r: () => number): T | null {
  const keys = (Object.keys(w) as T[]).filter((k) => w[k] > 0);
  const total = keys.reduce((s, k) => s + w[k], 0);
  if (total <= 0) return null;
  let x = r() * total;
  for (const k of keys) if ((x -= w[k]) < 0) return k;
  return keys[keys.length - 1]!;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Keputusan utama. */
export function decide(ctx: DecisionContext): { decision: Decision; trace: DecisionTrace } {
  const seed = decisionSeed(ctx.botId, ctx.now);
  const r = lifeRng(seed);
  const trace: DecisionTrace = { seed };
  const decision = ctx.current ? decideActive(ctx, r, trace) : decideIdle(ctx, r, trace);
  return { decision, trace };
}

function sleepUntil(ctx: DecisionContext): number {
  return clamp(ctx.nextWindowStart ?? ctx.now + 6 * HOUR, ctx.now + 5 * MIN, ctx.now + 6 * HOUR);
}

function decideIdle(ctx: DecisionContext, r: () => number, trace: DecisionTrace): Decision {
  const { now, life: L, window: w } = ctx;
  if (!ctx.caps.sp && !ctx.caps.mp) return { kind: 'WAIT', until: now + 6 * HOUR, reason: 'Tidak punya mode yang bisa dimainkan (tidak ada akun SP / slot MP).' };
  if (!w) return { kind: 'WAIT', until: sleepUntil(ctx), reason: 'Di luar jadwal (tidur / libur).' };

  // Istirahat setelah sesi sebelumnya, kecuali bot memilih langsung berganti mode/room.
  const last = ctx.last;
  let quickSwitch = false;
  if (last?.sessionEnd && last.sessionStart) {
    const sinceEnd = now - last.sessionEnd;
    const endedNormally = last.endReason === 'planned' || last.endReason === 'switch' || last.endReason === 'daily_limit';
    quickSwitch = ctx.plan !== null || (sinceEnd < 3 * MIN && endedNormally && r() < L.modeSwitchPreference * 0.6);
    const rest = restDuration(L, last.sessionEnd - last.sessionStart, r);
    if (!quickSwitch && sinceEnd < rest) return { kind: 'WAIT', until: last.sessionEnd + rest, reason: `Istirahat ${Math.round(rest / MIN)} menit setelah sesi ${modeName(last.mode)}.` };
  }
  // Waktu luang tidak selalu dipakai main (frekuensi rendah → lebih sering melewatkan).
  if (!quickSwitch && r() < (1 - L.activityFrequency) * 0.45) {
    const until = now + Math.round((15 + 45 * r()) * (0.5 + L.restPreference) * MIN);
    return { kind: 'WAIT', until: Math.min(until, Math.max(w.end, now + 5 * MIN)), reason: 'Memilih bersantai dulu walau sedang ada waktu luang.' };
  }

  const spOk = ctx.caps.sp && !ctx.spDailyLimit;
  const switchRoom = quickSwitch && last?.mode === 'MULTIPLAYER' && r() < L.roomExplorationPreference;
  const room = ctx.caps.mp ? chooseRoom(ctx, r, switchRoom ? last!.roomId : null) ?? (switchRoom ? chooseRoom(ctx, r) : null) : null;
  if (room) trace.rooms = room.ranked;
  const mpOk = room !== null;
  if (!spOk && !mpOk) {
    const why = ctx.caps.sp && ctx.spDailyLimit ? 'batas hari permainan SP hari ini tercapai' : 'tidak ada room yang memenuhi syarat';
    return { kind: 'WAIT', until: Math.min(now + 30 * MIN, Math.max(w.end, now + 5 * MIN)), reason: `Tidak ada aktivitas tersedia: ${why}.` };
  }
  const weights = {
    sp: spOk ? Math.max(0.05, 0.15 + L.singlePlayerPreference - L.socialPreference * 0.2) : 0,
    mp: mpOk ? Math.max(0.05, 0.15 + L.multiplayerPreference * 0.8 + L.socialPreference * 0.25 + L.competitionPreference * 0.15) : 0,
  };
  if (quickSwitch && last?.mode) {
    // Ganti mode: mode terakhir kurang menarik (kecuali pindah room di multiplayer).
    if (last.mode === 'SINGLE_PLAYER') weights.sp *= 1 - L.modeSwitchPreference;
    if (last.mode === 'MULTIPLAYER' && !switchRoom) weights.mp *= 1 - L.modeSwitchPreference;
  }
  let choice = weighted(weights, r);
  const planned = ctx.plan?.mode === 'SINGLE_PLAYER' ? 'sp' : ctx.plan?.mode === 'MULTIPLAYER' ? 'mp' : null;
  if (planned && weights[planned] > 0) choice = planned;
  trace.weights = { sp: r2(weights.sp), mp: r2(weights.mp) };
  if (!choice) return { kind: 'WAIT', until: now + 15 * MIN, reason: 'Tidak ada pilihan.' };

  const plannedEnd = Math.min(now + wantedDuration(L, r), w.end);
  if (plannedEnd - now < 8 * MIN) return { kind: 'WAIT', until: sleepUntil({ ...ctx, nextWindowStart: ctx.nextWindowStart }), reason: 'Sisa waktu luang terlalu pendek untuk satu sesi.' };
  const recent = last?.sessionEnd !== null && last?.sessionEnd !== undefined && now - last.sessionEnd < 10 * MIN;
  if (choice === 'sp') {
    const switched = recent && last?.mode === 'MULTIPLAYER' ? 'mode' : null;
    return { kind: 'START', mode: 'SINGLE_PLAYER', plannedEnd, switched, reason: `Ingin main single player (bobot SP ${r2(weights.sp)} vs MP ${r2(weights.mp)}).` };
  }
  const target = (ctx.plan?.roomId && ctx.rooms.find((x) => x.id === ctx.plan!.roomId && !x.archived)) || null;
  const pick = target && room && room.room.id !== target.id ? { room: target, join: !target.isMember } : room!;
  const switched = recent ? (last?.mode === 'SINGLE_PLAYER' ? 'mode' : last?.mode === 'MULTIPLAYER' && last.roomId !== pick.room.id ? 'room' : null) : null;
  return {
    kind: 'START',
    mode: 'MULTIPLAYER',
    roomId: pick.room.id,
    join: pick.join,
    plannedEnd,
    switched,
    reason: `Ingin main multiplayer di "${pick.room.name}"${pick.join ? ' (room baru)' : ''} (bobot MP ${r2(weights.mp)} vs SP ${r2(weights.sp)}).`,
  };
}

function decideActive(ctx: DecisionContext, r: () => number, trace: DecisionTrace): Decision {
  const { now, life: L, window: w } = ctx;
  const cur = ctx.current!;
  const restUntil = now + 3 * MIN;
  if (!w) return { kind: 'END', then: null, restUntil: sleepUntil(ctx), reason: 'Jadwal habis, waktunya tidur.' };
  if (cur.mode === 'SINGLE_PLAYER' && ctx.spDailyLimit) return { kind: 'END', then: null, restUntil, reason: 'Batas hari permainan SP hari ini tercapai.' };
  const elapsed = now - cur.startedAt;
  const maxLen = (30 + L.sessionDurationPreference * 210) * MIN;
  const left = w.end - now;
  if (left > 10 * MIN && elapsed < maxLen && r() < 0.15 + L.sessionDurationPreference * 0.35) {
    const plannedEnd = Math.min(now + Math.round((10 + 30 * r()) * MIN), w.end);
    return { kind: 'CONTINUE', plannedEnd, reason: `Masih betah, lanjut ${Math.round((plannedEnd - now) / MIN)} menit lagi.` };
  }
  if (left > 15 * MIN && r() < L.modeSwitchPreference * 0.5) {
    if (cur.mode === 'MULTIPLAYER' && r() < L.roomExplorationPreference) {
      const alt = chooseRoom(ctx, r, cur.roomId);
      if (alt) {
        trace.rooms = alt.ranked;
        return { kind: 'SWITCH_ROOM', roomId: alt.room.id, join: alt.join, plannedEnd: Math.min(now + wantedDuration(L, r), w.end), reason: `Penasaran dengan room "${alt.room.name}", pindah room.` };
      }
    }
    if (cur.mode === 'MULTIPLAYER' && ctx.caps.sp && !ctx.spDailyLimit) return { kind: 'END', then: { mode: 'SINGLE_PLAYER' }, restUntil: now, reason: 'Selesai di room, ganti main single player.' };
    if (cur.mode === 'SINGLE_PLAYER' && ctx.caps.mp) {
      const room = chooseRoom(ctx, r);
      if (room) return { kind: 'END', then: { mode: 'MULTIPLAYER', roomId: room.room.id }, restUntil: now, reason: `Bosan main sendiri, ganti ke multiplayer di "${room.room.name}".` };
    }
  }
  return { kind: 'END', then: null, restUntil, reason: `Sesi ${modeName(cur.mode)} selesai (${Math.round(elapsed / MIN)} menit).` };
}

export function modeName(m: BotActivityMode | null | undefined): string {
  return m === 'SINGLE_PLAYER' ? 'single player' : m === 'MULTIPLAYER' ? 'multiplayer' : 'istirahat';
}
