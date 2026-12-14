import { MONTHLY_POINTS, MONTHLY_SEASON, PAID_TRACK } from '../../../src/config/monthlyPassConfig';
import { claimKey, claimableSeasons, pointsFor, seasonAt, seasonInfo, SETTLEMENT_ID_RE, type MonthlySeasonView, type MonthlyView, type SettleResult } from '../../../src/premium/monthly';
import { wibDayNo } from '../../../src/premium/profile';
import { monthlyPassEntitlement } from './catalog';
import type { PaymentRepo } from './repo';
import { PaymentError } from './service';

/**
 * MONTHLY PASS di server (0.27.0). Server yang memutuskan: season (jam server UTC), poin, batas harian,
 * kepemilikan Paid Track per season, dan klaim (lewat dompet akun, src/premium/ops.ts → mp_claim).
 *
 * Batasan jujur: laporan harian dihitung di browser, jadi server tidak bisa membuktikan angka pendapatan/laba itu
 * asli. Yang dijaga server: satu hari game (runId:hari) hanya dihitung sekali, poin per hari game dibatasi,
 * hanya MONTHLY_POINTS.settlementsPerRealDay hari game per hari WIB yang memberi poin, dan ada jeda minimum.
 * Kecurangan paling jauh = poin maksimum harian, tidak lebih.
 */

/** Versi konfigurasi yang dicatat di mp_seasons (ubah saat angka poin/hadiah diubah di tengah season). */
export const MONTHLY_CONFIG_VERSION = '2027.1';

/** Level hadiah lencana di Paid Track (dipakai untuk daftar lencana akun). */
export const BADGE_LEVEL = PAID_TRACK.findIndex((r) => r.kind === 'badge') + 1;

const MAX_REVENUE = 1_000_000_000;

function num(v: unknown, min: number, max: number): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null;
}

export class MonthlyService {
  private readonly now: () => number;

  constructor(
    private readonly repo: PaymentRepo,
    now: () => number = Date.now,
  ) {
    this.now = now;
  }

  /** Status satu season untuk akun (dipakai juga oleh dompet akun untuk memeriksa klaim). */
  async seasonState(uid: string, season: number): Promise<MonthlySeasonView> {
    const [points, claims, ownsPaid] = await Promise.all([this.repo.mpPoints(uid, season), this.repo.mpClaims(uid, season), this.repo.ownsProduct(uid, monthlyPassEntitlement(season))]);
    return {
      info: seasonInfo(season),
      season,
      points,
      ownsPaid,
      claimed: claims.map((c) => claimKey(c.level, c.track as 'free' | 'paid')),
    };
  }

  private async ensureSeason(season: number, now: number): Promise<void> {
    const info = seasonInfo(season);
    await this.repo.ensureSeason({ season, starts_at: info.startsAt, ends_at: info.endsAt, claim_until: info.claimUntil, config_version: MONTHLY_CONFIG_VERSION, created_at: now });
  }

  async view(uid: string): Promise<MonthlyView> {
    const now = this.now();
    const seasons = claimableSeasons(now);
    const cur = seasonAt(now);
    if (cur >= 1) await this.ensureSeason(cur, now);
    const [current, previous, stats, badges] = await Promise.all([
      cur >= 1 ? this.seasonState(uid, cur) : Promise.resolve(null),
      seasons.includes(cur - 1) ? this.seasonState(uid, cur - 1) : Promise.resolve(null),
      this.repo.mpDayStats(uid, wibDayNo(now)),
      BADGE_LEVEL > 0 ? this.repo.mpClaimSeasons(uid, BADGE_LEVEL, 'paid') : Promise.resolve([]),
    ]);
    return { serverNow: now, current, previous, today: { counted: stats.counted, limit: MONTHLY_POINTS.settlementsPerRealDay }, badges };
  }

  /**
   * Catat satu penutupan hari game. Idempoten per ID "runId:hari": dikirim ulang → status `duplicate`, poin tidak
   * bertambah. Snapshot angka disimpan apa adanya; poin tidak dihitung ulang dari laporan yang berubah.
   */
  async settle(uid: string, body: Record<string, unknown>): Promise<SettleResult> {
    const id = typeof body.id === 'string' ? body.id : '';
    if (!SETTLEMENT_ID_RE.test(id)) throw new PaymentError('bad_settlement', 400);
    const day = num(body.day, 1, 9_999_999);
    const revenue = num(body.revenue, 0, MAX_REVENUE);
    const netProfit = num(body.netProfit, -MAX_REVENUE, MAX_REVENUE);
    const satisfaction = num(body.satisfaction, 0, 100);
    if (day === null || revenue === null || netProfit === null || satisfaction === null || !id.endsWith(`:${day}`)) throw new PaymentError('bad_settlement', 400);
    const now = this.now();
    const season = seasonAt(now);
    const done = async (status: SettleResult['status'], points: number, breakdown: SettleResult['breakdown']): Promise<SettleResult> => ({ status, points, breakdown, view: await this.view(uid) });

    const prev = await this.repo.getSettlement(uid, id);
    if (prev) return done('duplicate', 0, null);
    if (season < 1) return done('no_season', 0, null);
    await this.ensureSeason(season, now);

    const wibDay = wibDayNo(now);
    const stats = await this.repo.mpDayStats(uid, wibDay);
    const tooSoon = stats.lastCountedAt !== null && now - stats.lastCountedAt < MONTHLY_POINTS.minSecondsBetween * 1000;
    const capped = stats.counted >= MONTHLY_POINTS.settlementsPerRealDay || tooSoon;
    const tampered = body.tampered === true;
    const breakdown = pointsFor({ revenue, netProfit, satisfaction });
    const points = capped || tampered ? 0 : breakdown.total;
    const status: SettleResult['status'] = tampered ? 'tampered' : capped ? 'capped' : 'counted';
    const inserted = await this.repo.insertSettlement({
      uid,
      settlement_id: id,
      season,
      wib_day: wibDay,
      game_day: day,
      revenue: Math.round(revenue),
      net_profit: Math.round(netProfit),
      satisfaction,
      points,
      status,
      at: now,
    });
    if (!inserted) return done('duplicate', 0, null);
    return done(status, points, breakdown);
  }
}

/** Untuk pesanan: Monthly Pass boleh dibeli selama season berjalan (tampilkan tanggal berakhir sebelum bayar). */
export function currentSeasonForPurchase(now: number): number {
  const s = seasonAt(now);
  if (s < 1 || now >= seasonInfo(s).endsAt) return 0;
  return s;
}

export { MONTHLY_SEASON };
