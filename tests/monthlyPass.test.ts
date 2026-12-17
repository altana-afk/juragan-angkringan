import { describe, expect, it } from 'vitest';
import { FREE_TRACK, MONTHLY_MAX_POINTS_PER_DAY, MONTHLY_POINTS, MONTHLY_SEASON, PAID_TRACK } from '../src/config/monthlyPassConfig';
import { BOOSTER_PASS_EFFECTS, PASS_EFFECT_SET, PERMANENT_BOOSTER_EFFECTS, REAL_DAY_MS, VOUCHERS } from '../src/config/premiumConfig';
import { createInitialState } from '../src/core/GameState';
import { availableRewards, claimProblem, claimableSeasons, levelFor, pointsFor, pointsForLevel, rewardStatus, seasonAt, seasonInfo, settlementId, SETTLEMENT_ID_RE } from '../src/premium/monthly';
import { customerGroupMultiplier, dailyRewardRate, effectTotal, storageBonusUnits, weatherSatisfactionBonus } from '../src/premium/modifiers';
import { activateBoosterPass, activeBoosterPasses, createBoosterWallet } from '../src/premium/profile';
import { setDayBoosters } from '../src/premium/effects';
import { UPGRADES, upgradePrice } from '../src/systems/UpgradeSystem';
import { MemoryRepo } from '../server/payments/src/repo';
import { MonthlyService } from '../server/payments/src/monthly';
import { AccountService } from '../server/payments/src/account';
import { monthlyPassEntitlement } from '../server/payments/src/catalog';

const S1 = MONTHLY_SEASON.epochMs;
const MIN = 60_000;

describe('Monthly Pass: aturan murni', () => {
  it('season 30 hari berurutan, masa klaim 7 hari', () => {
    expect(seasonAt(S1 - 1)).toBe(0);
    expect(seasonAt(S1)).toBe(1);
    expect(seasonAt(S1 + 30 * REAL_DAY_MS)).toBe(2);
    const s1 = seasonInfo(1);
    expect(s1.endsAt - s1.startsAt).toBe(30 * REAL_DAY_MS);
    // 0.29.0 (D2): hadiah season lalu bisa diklaim 30 hari lewat Kotak Surat.
    expect(s1.claimUntil - s1.endsAt).toBe(30 * REAL_DAY_MS);
    expect(claimableSeasons(s1.endsAt + REAL_DAY_MS)).toEqual([2, 1]);
    expect(claimableSeasons(s1.claimUntil - 1)).toEqual([2, 1]);
    expect(claimableSeasons(s1.claimUntil + 1)).toEqual([3, 2]);
  });

  it('60 hadiah per track, tidak ada yang kosong', () => {
    expect(FREE_TRACK).toHaveLength(60);
    expect(PAID_TRACK).toHaveLength(60);
    for (const r of [...FREE_TRACK, ...PAID_TRACK]) expect(r).toBeTruthy();
  });

  it('poin harian dibatasi dan tidak negatif', () => {
    expect(pointsFor({ revenue: 0, netProfit: -1e9, satisfaction: 0 }).total).toBe(0);
    expect(pointsFor({ revenue: 1e12, netProfit: 1e12, satisfaction: 100 }).total).toBe(MONTHLY_MAX_POINTS_PER_DAY);
    const a = pointsFor({ revenue: 300_000, netProfit: 100_000, satisfaction: 70 }).total;
    const b = pointsFor({ revenue: 3_000_000, netProfit: 1_000_000, satisfaction: 95 }).total;
    expect(b).toBeGreaterThan(a);
  });

  it('level naik bertahap sampai maks 60', () => {
    expect(levelFor(0).level).toBe(0);
    expect(levelFor(pointsForLevel(1)).level).toBe(1);
    expect(levelFor(pointsForLevel(1) - 1).level).toBe(0);
    expect(levelFor(pointsForLevel(60) + 10_000)).toMatchObject({ level: 60, maxed: true });
    // Level 60 harus bisa dicapai dalam satu season dengan batas harian (8 hari game × 30 hari × poin maks).
    expect(MONTHLY_POINTS.settlementsPerRealDay * MONTHLY_SEASON.days * MONTHLY_MAX_POINTS_PER_DAY).toBeGreaterThanOrEqual(pointsForLevel(60));
    // Kebutuhan poin per level naik terus.
    for (let l = 2; l <= 60; l++) expect(pointsForLevel(l) - pointsForLevel(l - 1)).toBeGreaterThan(pointsForLevel(l - 1) - pointsForLevel(l - 2));
  });

  it('status klaim: terkunci / bisa / sudah; Paid butuh kepemilikan; season tertutup ditolak', () => {
    const st = { season: 1, points: pointsForLevel(3), ownsPaid: false, claimed: ['1:free'] };
    expect(rewardStatus(st, 1, 'free')).toBe('claimed');
    expect(rewardStatus(st, 2, 'free')).toBe('available');
    expect(rewardStatus(st, 4, 'free')).toBe('locked');
    expect(rewardStatus(st, 2, 'paid')).toBe('locked');
    expect(claimProblem(st, 1, 'free', S1)).toBe('claimed');
    expect(claimProblem(st, 2, 'paid', S1)).toBe('paid_locked');
    expect(claimProblem(st, 61, 'free', S1)).toBe('bad_level');
    expect(claimProblem(st, 2, 'free', seasonInfo(1).claimUntil + 1)).toBe('season_closed');
    // Membeli Paid di tengah season: hadiah Paid level yang sudah dicapai langsung terbuka (retroaktif).
    expect(availableRewards({ ...st, ownsPaid: true })).toHaveLength(2 + 3);
  });

  it('ID penutupan hari unik per run & hari', () => {
    expect(settlementId('abcdefgh12', 5)).toBe('abcdefgh12:5');
    expect(SETTLEMENT_ID_RE.test('abcdefgh12:5')).toBe(true);
    expect(SETTLEMENT_ID_RE.test('x:5')).toBe(false);
  });
});

describe('Monthly Pass: server', () => {
  const body = (day: number, extra: Record<string, unknown> = {}) => ({ id: `run12345:${day}`, day, revenue: 2_000_000, netProfit: 800_000, satisfaction: 95, ...extra });

  it('poin dicatat sekali per hari game; kirim ulang = duplicate', async () => {
    const clock = { t: S1 + 10 * MIN };
    const svc = new MonthlyService(new MemoryRepo(), () => clock.t);
    const a = await svc.settle('u1', body(1));
    expect(a.status).toBe('counted');
    expect(a.points).toBeGreaterThan(0);
    clock.t += 5 * MIN;
    const b = await svc.settle('u1', body(1));
    expect(b.status).toBe('duplicate');
    expect(b.view.current!.points).toBe(a.points);
  });

  it('batas hari game per hari WIB, jeda minimum, dan save yang diubah tidak memberi poin', async () => {
    const clock = { t: S1 + 10 * MIN };
    const svc = new MonthlyService(new MemoryRepo(), () => clock.t);
    expect((await svc.settle('u1', body(1))).status).toBe('counted');
    clock.t += 10_000;
    expect((await svc.settle('u1', body(2))).status).toBe('capped'); // terlalu cepat
    for (let d = 3; d < 3 + MONTHLY_POINTS.settlementsPerRealDay - 1; d++) {
      clock.t += 3 * MIN;
      expect((await svc.settle('u1', body(d))).status).toBe('counted');
    }
    clock.t += 3 * MIN;
    expect((await svc.settle('u1', body(1000))).status).toBe('capped');
    clock.t += REAL_DAY_MS;
    expect((await svc.settle('u1', body(1001, { tampered: true }))).points).toBe(0);
    expect((await svc.settle('u1', body(1002))).status).toBe('counted');
  });

  it('penutupan sebelum season pertama tidak memberi poin', async () => {
    const svc = new MonthlyService(new MemoryRepo(), () => S1 - MIN);
    expect((await svc.settle('u1', body(1))).status).toBe('no_season');
  });

  it('klaim lewat dompet akun: Free, Paid setelah memiliki, tidak bisa ganda, tema masuk kepemilikan', async () => {
    const clock = { t: S1 + MIN };
    const repo = new MemoryRepo();
    const mon = new MonthlyService(repo, () => clock.t);
    const acc = new AccountService(repo, () => clock.t);
    for (let d = 1; pointsForLevel(30) > (await mon.view('u1')).current!.points; d++) {
      clock.t += 3 * MIN;
      const r = await mon.settle('u1', body(d));
      if (r.status === 'capped') clock.t += REAL_DAY_MS;
    }
    const before = (await acc.snapshot('u1')).wallet.diamonds;
    const free = await acc.run('u1', 'mp-claim-1f', { type: 'mp_claim', season: 1, level: 1, track: 'free' });
    expect(free.outcome.mpReward).toBeTruthy();
    await expect(acc.run('u1', 'mp-claim-1f-again', { type: 'mp_claim', season: 1, level: 1, track: 'free' })).rejects.toThrow();
    await expect(acc.run('u1', 'mp-claim-30p', { type: 'mp_claim', season: 1, level: 30, track: 'paid' })).rejects.toThrow();
    const order = { order_id: 'ORD-MP-1', uid: 'u1', product_id: 'monthly_pass', amount: 129_000, status: 'pending' as const, mode: 'sandbox' as const, idem_key: 'buy-mp-0001', qr_string: null, qr_url: null, gateway_tx_id: null, created_at: clock.t, expires_at: clock.t + 900_000, paid_at: null, updated_at: clock.t };
    await repo.insertOrder(order);
    await repo.markPaidAndGrant(
      order,
      clock.t,
      { entitlement: true, entitlementId: monthlyPassEntitlement(1) },
      null,
    );
    const paid = await acc.run('u1', 'mp-claim-30p-2', { type: 'mp_claim', season: 1, level: 30, track: 'paid' });
    expect(paid.outcome.theme).toBe('senja_kopi');
    expect(paid.account.themes).toContain('senja_kopi');
    // Klaim ulang dengan kunci yang sama = jawaban yang sama, tidak menambah hadiah.
    const replay = await acc.run('u1', 'mp-claim-1f', { type: 'mp_claim', season: 1, level: 1, track: 'free' });
    expect(replay.replay).toBe(true);
    expect((await acc.snapshot('u1')).wallet.diamonds).toBeGreaterThanOrEqual(before);
  });
});

describe('Booster Pass & penumpukan efek', () => {
  it('perpanjangan menambah waktu setelah masa aktif, maksimal 30 hari ke depan', () => {
    const w = { boosters: createBoosterWallet() };
    const t = 1_000_000;
    activateBoosterPass(w, 'income', 3, t, 'shop');
    activateBoosterPass(w, 'income', 1, t + REAL_DAY_MS, 'shop');
    expect(w.boosters.until.income).toBe(t + 4 * REAL_DAY_MS);
    expect(activeBoosterPasses(w.boosters, t + 4 * REAL_DAY_MS - 1)).toEqual(['income']);
    expect(activeBoosterPasses(w.boosters, t + 4 * REAL_DAY_MS)).toEqual([]);
    for (let i = 0; i < 4; i++) activateBoosterPass(w, 'storage', 7, t, 'shop');
    expect(() => activateBoosterPass(w, 'storage', 7, t, 'shop')).toThrow();
  });

  it('efek dijumlahkan dari nilai dasar: Pass + permanen + sementara', () => {
    const s = createInitialState();
    s.premium.passActive = true;
    s.premium.perms = ['customers'];
    setDayBoosters(s, ['customers']);
    const want = (PASS_EFFECT_SET.customerGroup ?? 0) + (PERMANENT_BOOSTER_EFFECTS.customers.customerGroup ?? 0) + (BOOSTER_PASS_EFFECTS.customers.customerGroup ?? 0);
    expect(effectTotal(s, 'customerGroup')).toBeCloseTo(want);
    expect(customerGroupMultiplier(s)).toBeCloseTo(1 + want);
    expect(dailyRewardRate({ pass: true, perms: ['customers'], boosters: ['customers'] })).toBeCloseTo(
      (PASS_EFFECT_SET.dailyReward ?? 0) + (PERMANENT_BOOSTER_EFFECTS.customers.dailyReward ?? 0) + (BOOSTER_PASS_EFFECTS.customers.dailyReward ?? 0),
    );
  });

  it('booster yang habis di tengah hari game tetap aktif sampai hari itu selesai', () => {
    const s = createInitialState();
    setDayBoosters(s, ['storage']);
    setDayBoosters(s, []); // dipanggil lagi di hari yang sama setelah kedaluwarsa
    expect(s.premium.dayBoosters.kinds).toEqual(['storage']);
    s.calendar.day += 1;
    setDayBoosters(s, []);
    expect(s.premium.dayBoosters.kinds).toEqual([]);
  });

  it('gudang & cuaca dari Booster Storage', () => {
    const s = createInitialState();
    setDayBoosters(s, ['storage']);
    expect(storageBonusUnits(s, 500)).toBe(Math.floor(500 * BOOSTER_PASS_EFFECTS.storage.storage!));
    s.weather = 'hujan' as never;
    expect(weatherSatisfactionBonus(s)).toBe(BOOSTER_PASS_EFFECTS.storage.weatherSatisfaction);
  });

  it('voucher upgrade memotong harga sesuai batas', () => {
    const s = createInitialState();
    const u = UPGRADES.find((x) => x.cost > 0)!;
    expect(upgradePrice(s, u, true)).toBe(u.cost);
    s.premium.vouchers.upgrade = 1;
    expect(upgradePrice(s, u, false)).toBe(u.cost);
    expect(upgradePrice(s, u, true)).toBe(u.cost - Math.min(VOUCHERS.upgrade.maxCash, Math.round(u.cost * VOUCHERS.upgrade.discount)));
  });
});
