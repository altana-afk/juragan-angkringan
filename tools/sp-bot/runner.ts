/**
 * Runner bot single player: menjalankan banyak bot dalam satu proses (VPS), satu langkah setiap `tick()`.
 *
 * Setiap bot:
 * - hanya bermain di dalam sesinya (spSessionAt) — di luar itu tidur/istirahat/libur, persis jadwal di panel;
 * - satu hari permainan memakan `dayPaceMinutes` menit nyata (±30%), kadang diselingi rehat 2–15 menit;
 * - berhenti bila sudah `maxDaysPerRealDay` hari permainan hari ini (rem supaya tidak terlalu jago);
 * - setelah tiap hari, rekornya dikirim ke leaderboard (hanya bila naik, seperti game asli);
 * - bangkrut → mulai permainan baru (rekor leaderboard tetap, karena rekor tidak pernah turun).
 *
 * Bergantung pada antarmuka kecil (kontrol, leaderboard, penyimpanan) supaya bisa dites tanpa Firebase/VPS.
 */
import { GameContext } from '../../src/core/GameContext';
import { spRng, spSessionAt, spWibDay, type SpBotPersona, type SpBotReport } from '../../src/multiplayer/shared/spBot';
import type { StorageLike } from '../../src/systems/SaveSystem';
import { playDay, skipTutorial } from './brain';

export interface RunnerBot {
  id: string;
  firebaseUid: string;
  username: string;
  status: 'active' | 'paused' | 'deleting';
  persona: SpBotPersona;
}

export interface ScoreDoc {
  username: string;
  longestDay: number;
  bestDayRevenue: number;
  bestDayProfit: number;
  worstDayLoss: number;
  peakMoney: number;
}

/** Leaderboard Firestore (firebase-admin di VPS; palsu di tes). */
export interface Leaderboard {
  /** Pasang username (users + usernames). Mengembalikan false bila username sudah dipakai akun lain. */
  claim(uid: string, username: string): Promise<boolean>;
  getScore(uid: string): Promise<ScoreDoc | null>;
  setScore(uid: string, score: ScoreDoc): Promise<void>;
  /** Hapus semua jejak bot: users, usernames, scores, saves. */
  remove(uid: string, username: string): Promise<void>;
}

/** Pusat kendali (Worker). */
export interface Control {
  bots(): Promise<RunnerBot[]>;
  report(body: { reports: { id: string; report: SpBotReport }[]; deleted: string[]; renamed: { id: string; username: string }[] }): Promise<void>;
}

/** Penyimpanan per bot (save game + memori runner). */
export interface BotDisk {
  storage(botId: string): StorageLike;
  readMemory(botId: string): Memory | null;
  writeMemory(botId: string, m: Memory): void;
  remove(botId: string): void;
}

export interface Memory {
  /** Username yang sudah dipasang di Firestore. */
  claimed: string | null;
  wibDay: number;
  daysToday: number;
  /** Paling cepat kapan hari permainan berikutnya boleh dimainkan. */
  nextPlayAt: number;
  /** Sedang rehat sampai waktu ini (untuk laporan). */
  breakUntil: number;
  lastPlayedAt: number | null;
  /** Rekor terbaik yang sudah dikirim (tidak pernah turun, juga setelah bangkrut). */
  best: Omit<ScoreDoc, 'username'> | null;
  /** Hitungan permainan (bertambah setiap mulai baru setelah bangkrut). */
  run: number;
  error?: string;
}

const emptyMemory = (): Memory => ({ claimed: null, wibDay: 0, daysToday: 0, nextPlayAt: 0, breakUntil: 0, lastPlayedAt: null, best: null, run: 0 });

function mergeBest(a: Memory['best'], b: NonNullable<Memory['best']>): NonNullable<Memory['best']> {
  if (!a) return b;
  return {
    longestDay: Math.max(a.longestDay, b.longestDay),
    bestDayRevenue: Math.max(a.bestDayRevenue, b.bestDayRevenue),
    bestDayProfit: Math.max(a.bestDayProfit, b.bestDayProfit),
    worstDayLoss: Math.max(a.worstDayLoss, b.worstDayLoss),
    peakMoney: Math.max(a.peakMoney, b.peakMoney),
  };
}

/** Rekor dari state game (sama dengan scoreFromSave di game). */
function scoreOf(ctx: GameContext): NonNullable<Memory['best']> {
  const s = ctx.store.get();
  const hist = s.history ?? [];
  return {
    longestDay: Math.max(1, Math.round(s.calendar.day)),
    bestDayRevenue: Math.round(s.stats?.bestDayRevenue ?? Math.max(0, ...hist.map((h) => h.revenue))),
    bestDayProfit: Math.round(Math.max(0, s.stats?.bestDayProfit ?? Math.max(0, ...hist.map((h) => h.netProfit)))),
    worstDayLoss: Math.round(Math.max(0, s.stats?.worstDayLoss ?? Math.max(0, ...hist.map((h) => -h.netProfit)))),
    peakMoney: Math.round(Math.max(s.stats?.peakMoney ?? 0, s.player.money, ...hist.map((h) => h.money))),
  };
}

const sameScore = (a: Memory['best'], b: Memory['best']) => JSON.stringify(a) === JSON.stringify(b);

export class SpBotRunner {
  private bots: RunnerBot[] = [];
  private readonly contexts = new Map<string, GameContext>();
  private readonly reports = new Map<string, SpBotReport>();
  private readonly deleted: string[] = [];
  private readonly renamed: { id: string; username: string }[] = [];
  /** Status terakhir yang sudah terkirim ke Worker; bot baru / status berubah → laporan segera dikirim. */
  private readonly sent = new Map<string, string>();

  constructor(
    private readonly deps: {
      control: Control;
      leaderboard: Leaderboard;
      disk: BotDisk;
      now?: () => number;
      log?: (msg: string) => void;
    },
  ) {}

  private now(): number {
    return (this.deps.now ?? Date.now)();
  }

  private log(msg: string): void {
    this.deps.log?.(msg);
  }

  /** Ambil daftar bot terbaru dari Worker. */
  async sync(): Promise<void> {
    this.bots = await this.deps.control.bots();
    const ids = new Set(this.bots.map((b) => b.id));
    for (const id of [...this.contexts.keys()]) if (!ids.has(id)) this.contexts.delete(id);
    for (const id of [...this.reports.keys()]) if (!ids.has(id)) (this.reports.delete(id), this.sent.delete(id));
  }

  /** Ada penghapusan/ganti nama yang perlu segera dilaporkan. */
  get hasUrgent(): boolean {
    if (this.deleted.length > 0 || this.renamed.length > 0) return true;
    for (const [id, r] of this.reports) if (this.sent.get(id) !== `${r.activity}|${r.error ?? ''}`) return true;
    return false;
  }

  /** Kirim laporan yang terkumpul. */
  async flush(): Promise<void> {
    const body = { reports: [...this.reports].map(([id, report]) => ({ id, report })), deleted: this.deleted.splice(0), renamed: this.renamed.splice(0) };
    if (!body.reports.length && !body.deleted.length && !body.renamed.length) return;
    try {
      await this.deps.control.report(body);
      for (const { id, report } of body.reports) this.sent.set(id, `${report.activity}|${report.error ?? ''}`);
    } catch (e) {
      // Kembalikan supaya dicoba lagi pada flush berikutnya.
      this.deleted.push(...body.deleted);
      this.renamed.push(...body.renamed);
      throw e;
    }
  }

  /** Satu putaran: setiap bot paling banyak memainkan satu hari. */
  async tick(): Promise<void> {
    for (const bot of [...this.bots]) {
      try {
        await this.step(bot);
      } catch (e) {
        const msg = (e as Error).message ?? String(e);
        this.log(`[${bot.username}] gagal: ${msg}`);
        const m = this.deps.disk.readMemory(bot.id) ?? emptyMemory();
        m.error = msg.slice(0, 200);
        // Jangan langsung mencoba lagi (mis. Firestore sedang bermasalah).
        m.nextPlayAt = this.now() + 10 * 60_000;
        this.deps.disk.writeMemory(bot.id, m);
        this.reports.set(bot.id, { ...(this.reports.get(bot.id) ?? this.emptyReport()), activity: 'error', error: m.error });
      }
    }
  }

  private emptyReport(): SpBotReport {
    return { activity: 'sleeping', day: 1, money: 0, bestDayRevenue: 0, peakMoney: 0, daysToday: 0, lastPlayedAt: null };
  }

  private context(bot: RunnerBot, m: Memory): GameContext {
    let ctx = this.contexts.get(bot.id);
    if (ctx) return ctx;
    ctx = new GameContext({ storage: this.deps.disk.storage(bot.id) });
    const loaded = ctx.continueGame();
    if (!loaded.ok) {
      ctx.startNewGame();
      m.run += 1;
    }
    skipTutorial(ctx);
    this.contexts.set(bot.id, ctx);
    return ctx;
  }

  private async step(bot: RunnerBot): Promise<void> {
    const now = this.now();
    if (bot.status === 'deleting') {
      await this.deps.leaderboard.remove(bot.firebaseUid, this.deps.disk.readMemory(bot.id)?.claimed ?? bot.username);
      this.deps.disk.remove(bot.id);
      this.contexts.delete(bot.id);
      this.reports.delete(bot.id);
      this.deleted.push(bot.id);
      // Jangan diproses lagi sampai daftar dari Worker diperbarui.
      this.bots = this.bots.filter((b) => b.id !== bot.id);
      this.log(`[${bot.username}] dihapus`);
      return;
    }
    const m = this.deps.disk.readMemory(bot.id) ?? emptyMemory();
    const today = spWibDay(now);
    if (m.wibDay !== today) {
      m.wibDay = today;
      m.daysToday = 0;
    }
    // Pasang username di leaderboard sekali (sebelum bot pertama kali main).
    if (m.claimed !== bot.username) {
      let name = bot.username;
      for (let k = 0; !(await this.deps.leaderboard.claim(bot.firebaseUid, name)); k++) {
        if (k >= 5) throw new Error('username_taken');
        name = `${bot.username.slice(0, 13)}${Math.floor(spRng(bot.persona.seed + k)() * 900 + 100)}`;
      }
      if (m.claimed && m.claimed !== name) await this.deps.leaderboard.remove(bot.firebaseUid, m.claimed).catch(() => undefined);
      if (name !== bot.username) this.renamed.push({ id: bot.id, username: name });
      m.claimed = name;
      bot.username = name;
    }

    const ctx = this.context(bot, m);
    const st = ctx.store.get();
    const session = spSessionAt(bot.persona, now);
    let activity: SpBotReport['activity'];
    if (bot.status === 'paused') activity = 'paused';
    else if (!session) activity = new Date(now + 7 * 3_600_000).getUTCHours() >= bot.persona.wakeHour && new Date(now + 7 * 3_600_000).getUTCHours() < Math.min(24, bot.persona.sleepHour) ? 'resting' : 'sleeping';
    else if (m.daysToday >= bot.persona.maxDaysPerRealDay) activity = 'resting';
    else if (now < m.nextPlayAt) activity = now < m.breakUntil ? 'break' : 'playing';
    else {
      // Mainkan satu hari permainan.
      const r = spRng((bot.persona.seed ^ Math.imul(st.calendar.day + m.run * 100_000, 2654435761)) >>> 0);
      const res = playDay(ctx, bot.persona, r);
      m.daysToday += 1;
      m.lastPlayedAt = now;
      const pace = bot.persona.dayPaceMinutes * 60_000 * (0.7 + r() * 0.6);
      m.nextPlayAt = now + pace;
      m.breakUntil = 0;
      if (r() < bot.persona.breakChance) {
        const rest = (2 + r() * 13) * 60_000;
        m.breakUntil = m.nextPlayAt + rest;
        m.nextPlayAt += rest;
      }
      // Rekor ke leaderboard (hanya bila naik).
      const best = mergeBest(m.best, scoreOf(ctx));
      if (!sameScore(best, m.best)) {
        await this.deps.leaderboard.setScore(bot.firebaseUid, { username: m.claimed ?? bot.username, ...best });
        m.best = best;
      }
      if (res.bankrupt) {
        this.log(`[${bot.username}] bangkrut di hari ${res.day}, mulai baru`);
        ctx.startNewGame();
        skipTutorial(ctx);
        m.run += 1;
      }
      delete m.error;
      activity = 'playing';
    }
    this.deps.disk.writeMemory(bot.id, m);
    const s = ctx.store.get();
    this.reports.set(bot.id, {
      activity,
      day: s.calendar.day,
      money: Math.round(s.player.money),
      bestDayRevenue: m.best?.bestDayRevenue ?? 0,
      peakMoney: m.best?.peakMoney ?? 0,
      daysToday: m.daysToday,
      lastPlayedAt: m.lastPlayedAt,
      ...(m.error ? { error: m.error } : {}),
    });
  }
}
