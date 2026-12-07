import { describe, expect, it } from 'vitest';
import { applyPersonaPatch, makePersona, normalizePersona, personaFromTemplate } from '../../server/multiplayer/src/bot/persona';
import { DAY_MS, isWeekend, nextSessionStart, sessionsOn } from '../../server/multiplayer/src/bot/schedule';
import { targetPrice } from '../../server/multiplayer/src/bot/planner';
import { RECIPE_BY_ID } from '../../src/multiplayer/shared/stall/stallRules';
import { BOT_TEMPLATES } from '../../src/multiplayer/shared/botTemplates';
import { ADMIN_PERSONA_LIMITS } from '../../src/multiplayer/shared/admin';

const HOUR = 3_600_000;
const WIB = 7 * HOUR;

describe('kebiasaan manusia pada bot', () => {
  it('sesi tidak pernah lewat jam tidur', () => {
    const p = { ...makePersona(5), wakeHour: 8, sleepHour: 20, sessionsPerDay: 4, weekendSessions: 4, skipDayChance: 0 };
    for (let day = 20_000; day < 20_014; day++) {
      const dayStart = day * DAY_MS - WIB;
      for (const s of sessionsOn(p, day)) {
        expect(s.start).toBeGreaterThanOrEqual(dayStart + 8 * HOUR);
        expect(s.end).toBeLessThanOrEqual(dayStart + 20 * HOUR);
      }
    }
  });

  it('akhir pekan memakai jumlah sesinya sendiri; 0 sesi = tidak main', () => {
    const p = { ...makePersona(6), sessionsPerDay: 0, weekendSessions: 3, skipDayChance: 0 };
    let weekend = 0;
    for (let day = 20_000; day < 20_014; day++) {
      const n = sessionsOn(p, day).length;
      if (isWeekend(day)) {
        weekend++;
        expect(n).toBe(3);
      } else expect(n).toBe(0);
    }
    expect(weekend).toBe(4);
    // Hari kerja tanpa sesi: sesi berikutnya tetap ditemukan (akhir pekan).
    expect(nextSessionStart(p, 20_000 * DAY_MS)).toBeGreaterThan(20_000 * DAY_MS);
  });

  it('peluang libur membuat sebagian hari tanpa sesi, tetap deterministik', () => {
    const p = { ...makePersona(7), skipDayChance: 0.5, weekendSessions: 2, sessionsPerDay: 2 };
    let off = 0;
    for (let day = 20_000; day < 20_200; day++) {
      const a = sessionsOn(p, day);
      expect(sessionsOn(p, day)).toEqual(a);
      if (a.length === 0) off++;
    }
    expect(off).toBeGreaterThan(60);
    expect(off).toBeLessThan(140);
  });

  it('tanpa sesi sama sekali, jadwal dicek lagi besok (tidak error)', () => {
    const p = { ...makePersona(8), sessionsPerDay: 0, weekendSessions: 0 };
    const now = 20_000 * DAY_MS;
    expect(nextSessionStart(p, now)).toBe(now + DAY_MS);
  });

  it('variasi harga harian: tetap dalam ± priceJitter dan sama sepanjang hari', () => {
    const recipe = RECIPE_BY_ID.get('nasi_goreng')!;
    const p = { ...makePersona(9), markup: 1, priceJitter: 0.2 };
    const prices = new Set<number>();
    for (let day = 20_000; day < 20_030; day++) {
      const price = targetPrice(p, recipe, day);
      expect(targetPrice(p, recipe, day)).toBe(price);
      expect(price).toBeGreaterThanOrEqual(Math.floor((recipe.salePrice * 0.8) / 500) * 500 - 500);
      expect(price).toBeLessThanOrEqual(Math.ceil((recipe.salePrice * 1.2) / 500) * 500 + 500);
      prices.add(price);
    }
    expect(prices.size).toBeGreaterThan(1);
    expect(targetPrice({ ...p, priceJitter: 0 }, recipe, 20_000)).toBe(targetPrice({ ...p, priceJitter: 0 }, recipe));
  });

  it('jam tidur harus setelah jam bangun', () => {
    const p = { ...makePersona(10), wakeHour: 6, sleepHour: 22 };
    expect(applyPersonaPatch(p, { sleepHour: 6 })).toEqual({ ok: false, field: 'sleepHour' });
    expect(applyPersonaPatch(p, { wakeHour: 23 })).toEqual({ ok: false, field: 'sleepHour' });
    const ok = applyPersonaPatch(p, { wakeHour: 14, sleepHour: 24, idleChance: 0.4, spendShare: 0.55 });
    expect(ok.ok && ok.persona).toMatchObject({ wakeHour: 14, sleepHour: 24, idleChance: 0.4, spendShare: 0.55 });
    expect(applyPersonaPatch(p, { idleChance: 0.95 })).toEqual({ ok: false, field: 'idleChance' });
  });

  it('persona lama tanpa kebiasaan baru dilengkapi dari seed, di dalam batas', () => {
    const old = { seed: 12, markup: 1.1, wakeHour: 6, sessionsPerDay: 2 } as Parameters<typeof normalizePersona>[0];
    const p = normalizePersona(old);
    for (const key of ['sleepHour', 'skipDayChance', 'weekendSessions', 'idleChance', 'tickJitter', 'priceJitter', 'spendShare'] as const) {
      const [min, max] = ADMIN_PERSONA_LIMITS[key];
      expect(p[key]).toBeGreaterThanOrEqual(min);
      expect(p[key]).toBeLessThanOrEqual(max);
    }
    expect(p.sleepHour).toBeGreaterThan(p.wakeHour);
  });

  it('semua template menghasilkan persona yang valid, dan id-nya unik', () => {
    expect(new Set(BOT_TEMPLATES.map((t) => t.id)).size).toBe(BOT_TEMPLATES.length);
    for (const t of BOT_TEMPLATES) {
      for (const seed of [1, 2, 3]) {
        const p = personaFromTemplate(seed, t.id);
        expect(p, t.id).not.toBeNull();
        expect(p!.sleepHour, t.id).toBeGreaterThan(p!.wakeHour);
      }
    }
  });
});
