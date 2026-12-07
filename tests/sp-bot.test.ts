import { describe, expect, it } from 'vitest';
import {
  applySpPatch,
  makeSpPersona,
  spPersonaFromTemplate,
  spSessionAt,
  spSessionsOn,
  spUsername,
  spUsernameOk,
  spWibDay,
  SP_BOT_TEMPLATES,
  SP_DAY_MS,
} from '../src/multiplayer/shared/spBot';
import { MemoryStorage, type StorageLike } from '../src/systems/SaveSystem';
import { SpBotRunner, type BotDisk, type Leaderboard, type Memory, type RunnerBot, type ScoreDoc } from '../tools/sp-bot/runner';

describe('persona & jadwal bot single player', () => {
  it('semua template valid dan username terlihat manusia', () => {
    for (const t of SP_BOT_TEMPLATES) expect(spPersonaFromTemplate(1234, t.id), t.id).not.toBeNull();
    for (let s = 0; s < 300; s++) expect(spUsernameOk(spUsername(s)), spUsername(s)).toBe(true);
  });

  it('patch di luar batas ditolak', () => {
    const p = makeSpPersona(7);
    expect(applySpPatch(p, { skill: 0.95 }).ok).toBe(false);
    expect(applySpPatch(p, { wakeHour: 13 }).ok).toBe(false);
    expect(applySpPatch(p, { tickMinutes: 1 } as never).ok).toBe(true);
    expect(applySpPatch(p, { skill: 0.5, maxDaysPerRealDay: 3 })).toMatchObject({ ok: true, persona: { skill: 0.5, maxDaysPerRealDay: 3 } });
  });

  it('sesi selalu di antara jam bangun & tidur, tidak bertumpuk, dan ada hari libur', () => {
    let rest = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const p = { ...makeSpPersona(seed), restDaysPerWeek: 2 };
      for (let d = 20_000; d < 20_028; d++) {
        const ss = spSessionsOn(p, d);
        if (!ss.length) rest++;
        const dayStart = d * SP_DAY_MS - 7 * 3_600_000;
        for (let i = 0; i < ss.length; i++) {
          expect(ss[i]!.start).toBeGreaterThanOrEqual(dayStart + (p.wakeHour - 1) * 3_600_000);
          expect(ss[i]!.end).toBeLessThanOrEqual(dayStart + (p.sleepHour + 1) * 3_600_000);
          if (i) expect(ss[i]!.start).toBeGreaterThanOrEqual(ss[i - 1]!.end);
        }
      }
    }
    // ±2/7 hari libur dari 1120 hari.
    expect(rest).toBeGreaterThan(200);
    expect(rest).toBeLessThan(460);
  });
});

function fakes() {
  const scores = new Map<string, ScoreDoc[]>();
  const names = new Map<string, string>();
  const leaderboard: Leaderboard = {
    async claim(uid, username) {
      const owner = names.get(username.toLowerCase());
      if (owner && owner !== uid) return false;
      names.set(username.toLowerCase(), uid);
      return true;
    },
    async getScore(uid) {
      return scores.get(uid)?.at(-1) ?? null;
    },
    async setScore(uid, score) {
      scores.set(uid, [...(scores.get(uid) ?? []), score]);
    },
    async remove(uid, username) {
      scores.delete(uid);
      if (names.get(username.toLowerCase()) === uid) names.delete(username.toLowerCase());
    },
  };
  const storages = new Map<string, StorageLike>();
  const memories = new Map<string, Memory>();
  const disk: BotDisk = {
    storage: (id) => storages.get(id) ?? (storages.set(id, new MemoryStorage()), storages.get(id)!),
    readMemory: (id) => (memories.has(id) ? structuredClone(memories.get(id)!) : null),
    writeMemory: (id, m) => void memories.set(id, structuredClone(m)),
    remove: (id) => void (storages.delete(id), memories.delete(id)),
  };
  return { scores, names, leaderboard, disk, memories };
}

describe('runner bot single player', () => {
  it('bermain hanya di dalam sesi, berhenti di batas harian, rekor tidak pernah turun, lalu bisa dihapus penuh', async () => {
    const day = 20_400;
    let now = day * SP_DAY_MS - 7 * 3_600_000; // 00.00 WIB
    const persona = { ...makeSpPersona(99), restDaysPerWeek: 0, sessionsPerDay: 3, sessionMinutes: 90, dayPaceMinutes: 6, breakChance: 0.3, maxDaysPerRealDay: 6 };
    const bots: RunnerBot[] = [{ id: 'sp_aaaaaaaaaaaa', firebaseUid: 'U'.repeat(28), username: 'sari_jkt', status: 'active', persona }];
    const reports: unknown[] = [];
    const deleted: string[] = [];
    const f = fakes();
    // Akun asli sudah memakai username yang sama → bot harus ganti nama & melapor.
    f.names.set('sari_jkt', 'akun-asli');
    const runner = new SpBotRunner({
      control: { bots: async () => bots, report: async (b) => void (reports.push(b), deleted.push(...b.deleted)) },
      leaderboard: f.leaderboard,
      disk: f.disk,
      now: () => now,
    });
    await runner.sync();
    const playedAt: number[] = [];
    const end = now + SP_DAY_MS;
    for (; now < end; now += 60_000) {
      const before = f.memories.get(bots[0]!.id)?.daysToday ?? 0;
      await runner.tick();
      if ((f.memories.get(bots[0]!.id)?.daysToday ?? 0) > before) playedAt.push(now);
    }
    // Semua hari dimainkan di dalam sesi, dan tidak melebihi batas harian.
    expect(playedAt.length).toBeGreaterThan(0);
    expect(playedAt.length).toBeLessThanOrEqual(6);
    for (const t of playedAt) expect(spSessionAt(persona, t), new Date(t).toISOString()).not.toBeNull();
    // Jarak antarhari mengikuti tempo manusia (±6 menit, minimal 0.7×).
    for (let i = 1; i < playedAt.length; i++) expect(playedAt[i]! - playedAt[i - 1]!).toBeGreaterThanOrEqual(4 * 60_000);
    // Rekor leaderboard tidak pernah turun.
    const hist = f.scores.get('U'.repeat(28)) ?? [];
    expect(hist.length).toBeGreaterThan(0);
    for (let i = 1; i < hist.length; i++) {
      expect(hist[i]!.longestDay).toBeGreaterThanOrEqual(hist[i - 1]!.longestDay);
      expect(hist[i]!.peakMoney).toBeGreaterThanOrEqual(hist[i - 1]!.peakMoney);
    }
    expect(hist[0]!.username).not.toBe('sari_jkt');
    await runner.flush();
    expect(JSON.stringify(reports)).toContain('renamed');
    expect(spWibDay(playedAt[0]!)).toBe(day);

    // Hapus penuh: leaderboard & save hilang, Worker diberi tahu.
    bots[0]!.status = 'deleting';
    await runner.tick();
    await runner.flush();
    expect(f.scores.has('U'.repeat(28))).toBe(false);
    expect(f.memories.has(bots[0]!.id)).toBe(false);
    expect(deleted).toEqual(['sp_aaaaaaaaaaaa']);
  }, 120_000);

  it('bot yang dijeda tidak bermain', async () => {
    let now = 20_400 * SP_DAY_MS + 5 * 3_600_000;
    const persona = { ...makeSpPersona(5), restDaysPerWeek: 0 };
    const f = fakes();
    const runner = new SpBotRunner({
      control: { bots: async () => [{ id: 'sp_bbbbbbbbbbbb', firebaseUid: 'V'.repeat(28), username: 'budi77', status: 'paused', persona }], report: async () => undefined },
      leaderboard: f.leaderboard,
      disk: f.disk,
      now: () => now,
    });
    await runner.sync();
    for (let i = 0; i < 24 * 60; i += 5, now += 5 * 60_000) await runner.tick();
    expect(f.memories.get('sp_bbbbbbbbbbbb')?.daysToday ?? 0).toBe(0);
    expect(f.scores.size).toBe(0);
  }, 60_000);
});
