import { pickLang } from '../config/premiumConfig';
import { SEASON_PLANS, type SeasonPlan } from '../config/monthlySeasons';
import { FREE_TRACK, MONTHLY_LEVELS, MONTHLY_MAX_POINTS_PER_DAY, MONTHLY_POINTS, MONTHLY_SEASON, PAID_TRACK, type MpReward, type MpTrack } from '../config/monthlyPassConfig';
import { REAL_DAY_MS } from '../config/premiumConfig';

/**
 * ATURAN MONTHLY PASS (0.27.0) — modul murni tanpa state game, dipakai game (tampilan & cek cepat) dan
 * server pembayaran (keputusan). Angka di src/config/monthlyPassConfig.ts.
 */

// ---------------------------------------------------------------- season

const SEASON_MS = MONTHLY_SEASON.days * REAL_DAY_MS;
const GRACE_MS = MONTHLY_SEASON.claimGraceDays * REAL_DAY_MS;

export interface SeasonInfo {
  /** Nomor season (1, 2, 3, …). 0 = sebelum season pertama. */
  id: number;
  startsAt: number;
  endsAt: number;
  /** Batas klaim hadiah (akhir season + masa klaim). */
  claimUntil: number;
}

export function seasonInfo(id: number): SeasonInfo {
  const startsAt = MONTHLY_SEASON.epochMs + (id - 1) * SEASON_MS;
  const endsAt = startsAt + SEASON_MS;
  return { id, startsAt, endsAt, claimUntil: endsAt + GRACE_MS };
}

/** Season yang sedang berjalan pada waktu `now` (waktu server). 0 = belum ada season. */
export function seasonAt(now: number): number {
  if (now < MONTHLY_SEASON.epochMs) return 0;
  return Math.floor((now - MONTHLY_SEASON.epochMs) / SEASON_MS) + 1;
}

/** Season yang hadiahnya masih bisa diklaim pada `now`: season berjalan + season sebelumnya selama masa klaim. */
export function claimableSeasons(now: number): number[] {
  const cur = seasonAt(now);
  const out: number[] = [];
  if (cur >= 1) out.push(cur);
  if (cur >= 2 && now < seasonInfo(cur - 1).claimUntil) out.push(cur - 1);
  return out;
}

// ---------------------------------------------------------------- poin

export interface SettlementInput {
  revenue: number;
  netProfit: number;
  /** Kepuasan rata-rata hari itu, skala 0–100. */
  satisfaction: number;
}

export interface PointBreakdown {
  revenue: number;
  profit: number;
  satisfaction: number;
  total: number;
}

const logPoints = (x: number, c: { scale: number; weight: number; cap: number }): number =>
  x <= 0 ? 0 : Math.min(c.cap, Math.round(c.weight * Math.log2(1 + x / c.scale)));

/** Poin satu hari game (sebelum batas harian dunia nyata). */
export function pointsFor(input: SettlementInput): PointBreakdown {
  const revenue = logPoints(Math.max(0, input.revenue), MONTHLY_POINTS.revenue);
  const profit = logPoints(Math.max(0, input.netProfit), MONTHLY_POINTS.profit);
  const s = MONTHLY_POINTS.satisfaction;
  const sat = Math.min(100, Math.max(0, input.satisfaction));
  const satisfaction = sat <= s.from ? 0 : Math.round((s.weight * (sat - s.from)) / (100 - s.from));
  const total = Math.min(MONTHLY_MAX_POINTS_PER_DAY, revenue + profit + satisfaction);
  return { revenue, profit, satisfaction, total };
}

// ---------------------------------------------------------------- level

/** Poin untuk naik ke level L (dari L − 1). */
export function levelCost(level: number): number {
  return MONTHLY_LEVELS.base + MONTHLY_LEVELS.step * (level - 1);
}

/** Total poin untuk mencapai level L (level 0 = 0). */
export function pointsForLevel(level: number): number {
  const n = Math.max(0, Math.min(MONTHLY_SEASON.maxLevel, level));
  return n * MONTHLY_LEVELS.base + (MONTHLY_LEVELS.step * n * (n - 1)) / 2;
}

export interface LevelProgress {
  level: number;
  points: number;
  /** Poin yang sudah terkumpul di level berikutnya. */
  intoLevel: number;
  /** Poin yang dibutuhkan untuk level berikutnya (0 = sudah maksimum). */
  nextCost: number;
  maxed: boolean;
}

export function levelFor(points: number): LevelProgress {
  const p = Math.max(0, Math.floor(points));
  let level = 0;
  while (level < MONTHLY_SEASON.maxLevel && pointsForLevel(level + 1) <= p) level++;
  const maxed = level >= MONTHLY_SEASON.maxLevel;
  return { level, points: p, intoLevel: maxed ? 0 : p - pointsForLevel(level), nextCost: maxed ? 0 : levelCost(level + 1), maxed };
}

// ---------------------------------------------------------------- hadiah & klaim

const trackCache = new Map<number, { free: readonly MpReward[]; paid: readonly MpReward[] }>();

/** Hadiah lengkap satu season: hadiah dasar + pengganti dari monthlySeasons.ts. */
export function seasonTracks(season: number): { free: readonly MpReward[]; paid: readonly MpReward[] } {
  let t = trackCache.get(season);
  if (!t) {
    const plan = SEASON_PLANS[season];
    const merge = (base: readonly MpReward[], over: SeasonPlan['free']): readonly MpReward[] => base.map((r, i) => over?.[i + 1] ?? r);
    t = { free: merge(FREE_TRACK, plan?.free), paid: merge(PAID_TRACK, plan?.paid) };
    trackCache.set(season, t);
  }
  return t;
}

/** Nama season (null = tidak diberi nama). */
export function seasonTitle(season: number): string | null {
  const t = SEASON_PLANS[season]?.title;
  return t ? pickLang(t) : null;
}

export function rewardAt(level: number, track: MpTrack, season: number): MpReward | null {
  if (!Number.isInteger(level) || level < 1 || level > MONTHLY_SEASON.maxLevel) return null;
  return seasonTracks(season)[track][level - 1] ?? null;
}

export type RewardStatus = 'locked' | 'available' | 'claimed';

export interface MonthlyState {
  season: number;
  points: number;
  ownsPaid: boolean;
  /** Kunci klaim "level:track". */
  claimed: readonly string[];
}

export const claimKey = (level: number, track: MpTrack): string => `${level}:${track}`;

export function rewardStatus(st: MonthlyState, level: number, track: MpTrack): RewardStatus {
  if (st.claimed.includes(claimKey(level, track))) return 'claimed';
  if (levelFor(st.points).level < level) return 'locked';
  if (track === 'paid' && !st.ownsPaid) return 'locked';
  return 'available';
}

/** Alasan klaim ditolak (null = boleh). Dipakai server sebelum memberi hadiah. */
export function claimProblem(st: MonthlyState, level: number, track: MpTrack, now: number): string | null {
  if (!rewardAt(level, track, st.season)) return 'bad_level';
  if (!claimableSeasons(now).includes(st.season)) return 'season_closed';
  if (st.claimed.includes(claimKey(level, track))) return 'claimed';
  if (levelFor(st.points).level < level) return 'level_locked';
  if (track === 'paid' && !st.ownsPaid) return 'paid_locked';
  return null;
}

/** Semua hadiah yang bisa diklaim sekarang (untuk tombol "Klaim semua"). */
export function availableRewards(st: MonthlyState): { level: number; track: MpTrack }[] {
  const out: { level: number; track: MpTrack }[] = [];
  const lvl = levelFor(st.points).level;
  for (let l = 1; l <= lvl; l++) {
    for (const track of ['free', 'paid'] as const) if (rewardStatus(st, l, track) === 'available') out.push({ level: l, track });
  }
  return out;
}

/** ID penutupan hari: satu hari game dari satu permainan hanya dihitung sekali. */
export function settlementId(runId: string, day: number): string {
  return `${runId}:${day}`;
}

export const SETTLEMENT_ID_RE = /^[A-Za-z0-9_-]{8,40}:[1-9][0-9]{0,6}$/;

// ---------------------------------------------------------------- kontrak server ↔ game

/** Status Monthly Pass satu season untuk satu akun (dikirim server). */
export interface MonthlySeasonView extends MonthlyState {
  info: SeasonInfo;
}

/** Jawaban server GET /v1/monthly. */
export interface MonthlyView {
  serverNow: number;
  /** Season berjalan (null = belum ada season). */
  current: MonthlySeasonView | null;
  /** Season sebelumnya selama masa klaim 30 hari, lewat Kotak Surat (null = tidak ada). */
  previous: MonthlySeasonView | null;
  /** Hari game yang sudah memberi poin hari ini (WIB) / batasnya. */
  today: { counted: number; limit: number };
  /** Season yang lencananya dimiliki (hadiah Paid level 50). */
  badges: number[];
}

/** Penutupan hari yang menunggu dikirim ke server (offline / game ditutup). */
export interface PendingSettlement {
  id: string;
  day: number;
  revenue: number;
  netProfit: number;
  satisfaction: number;
  tampered: boolean;
  /** Waktu dibuat (ms perangkat). */
  at: number;
}

/** Jawaban server POST /v1/monthly/settle. */
export interface SettleResult {
  /** counted = poin diberikan; duplicate = ID ini sudah pernah dihitung; capped = batas harian/jeda; no_season. */
  status: 'counted' | 'duplicate' | 'capped' | 'no_season' | 'tampered';
  points: number;
  breakdown: PointBreakdown | null;
  view: MonthlyView;
}

export function isMonthlyView(v: unknown): v is MonthlyView {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as Partial<MonthlyView>;
  return typeof r.serverNow === 'number' && typeof r.today === 'object' && Array.isArray(r.badges);
}
