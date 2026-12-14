/**
 * Titik masuk runner bot single player di VPS (docs/multiplayer/SP_BOT.md).
 *
 * Variabel lingkungan (file .env di folder deploy, lihat tools/sp-bot/deploy/sp-bot.env.example):
 *   SP_BOT_API        alamat Worker multiplayer, mis. https://juragan-mp-dev.<akun>.workers.dev
 *   SP_BOT_SECRET     sama dengan secret SP_BOT_SECRET di Worker (≥ 32 karakter)
 *   GOOGLE_APPLICATION_CREDENTIALS  path file kunci akun layanan Firebase (JSON)
 *   SP_BOT_DATA       folder save & memori bot (default ./data)
 *   SP_BOT_TICK_MS    jeda antarputaran (default 20000)
 *   SP_BOT_DRY_RUN=1  uji coba: leaderboard tidak ditulis, hanya dicetak ke log (tanpa Firebase)
 *   SP_BOT_RUNNER_ID  identitas pemilik lease aktivitas global (default hostname; harus stabil antar-restart)
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { hostname } from 'node:os';
import { join } from 'node:path';
import type { StorageLike } from '../../src/systems/SaveSystem';
import { SpBotRunner, type ActivityResponse, type BotDisk, type Control, type Leaderboard, type Memory, type RunnerBot, type ScoreDoc } from './runner';

const VERSION = 'sp-bot 1.2';

function env(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === '') throw new Error(`Variabel ${name} wajib diisi.`);
  return v;
}

/** Tulis file secara atomik (tulis ke .tmp lalu rename) supaya save tidak rusak saat listrik padam. */
function writeAtomic(path: string, text: string): void {
  writeFileSync(`${path}.tmp`, text);
  renameSync(`${path}.tmp`, path);
}

class FileDisk implements BotDisk {
  constructor(private readonly root: string) {
    mkdirSync(root, { recursive: true });
  }
  private dir(id: string): string {
    if (!/^sp_[a-z0-9]{12}$/.test(id)) throw new Error('bad_bot_id');
    const d = join(this.root, id);
    mkdirSync(d, { recursive: true });
    return d;
  }
  storage(id: string): StorageLike {
    const file = (key: string) => join(this.dir(id), `${key.replace(/[^a-z0-9_-]/gi, '_')}.json`);
    return {
      getItem: (k) => (existsSync(file(k)) ? readFileSync(file(k), 'utf8') : null),
      setItem: (k, v) => writeAtomic(file(k), v),
      removeItem: (k) => rmSync(file(k), { force: true }),
    };
  }
  readMemory(id: string): Memory | null {
    const f = join(this.dir(id), 'memory.json');
    return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as Memory) : null;
  }
  writeMemory(id: string, m: Memory): void {
    writeAtomic(join(this.dir(id), 'memory.json'), JSON.stringify(m));
  }
  remove(id: string): void {
    rmSync(this.dir(id), { recursive: true, force: true });
  }
}

class HttpControl implements Control {
  constructor(
    private readonly base: string,
    private readonly secret: string,
  ) {}
  private async call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${this.base}${path}`, {
      method,
      // X-SP-Runner-Gbam: runner ini memegang lease aktivitas global sebelum bermain (server GBAM menjeda runner lama).
      headers: { Authorization: `Bearer ${this.secret}`, 'X-SP-Runner-Gbam': '1', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`control_${res.status}`);
    return (await res.json()) as T;
  }
  async bots(): Promise<RunnerBot[]> {
    return (await this.call<{ bots: RunnerBot[] }>('GET', '/api/sp-runner/bots')).bots;
  }
  async report(body: Parameters<Control['report']>[0]): Promise<void> {
    await this.call('POST', '/api/sp-runner/report', { runner: { version: VERSION, host: hostname() }, ...body });
  }
  async activity(body: Parameters<NonNullable<Control['activity']>>[0]): Promise<ActivityResponse> {
    return this.call<ActivityResponse>('POST', '/api/sp-runner/activity', body);
  }
}

/** Leaderboard lewat firebase-admin: dokumen yang sama dengan yang ditulis game (users, usernames, scores). */
async function firestoreLeaderboard(): Promise<Leaderboard> {
  // Dimuat dinamis: paket hanya dipasang di VPS (tools/sp-bot/deploy/package.json), bukan di game.
  const appMod = (await import('firebase-admin/app' as string)) as { initializeApp: (o?: unknown) => unknown; applicationDefault: () => unknown };
  const fsMod = (await import('firebase-admin/firestore' as string)) as { getFirestore: () => any; FieldValue: { serverTimestamp: () => unknown } };
  appMod.initializeApp({ credential: appMod.applicationDefault() });
  const db = fsMod.getFirestore();
  const ts = () => fsMod.FieldValue.serverTimestamp();
  // Setiap operasi diberi label supaya log menunjukkan langkah mana yang ditolak.
  const tag = async (op: string, fn: () => Promise<any>): Promise<any> => {
    try {
      return await fn();
    } catch (e) {
      throw new Error(`firestore ${op}: ${(e as Error).message ?? String(e)}`);
    }
  };
  // Cek izin saat mulai: gagal di sini = kunci/izin IAM salah, bukan bug bot.
  await tag('cek izin baca', () => db.collection('scores').limit(1).get());
  return {
    async claim(uid, username) {
      const lower = username.toLowerCase();
      const ref = db.doc(`usernames/${lower}`);
      // Tanpa transaksi: create() gagal (ALREADY_EXISTS) bila nama sudah diambil, jadi tetap aman dari tabrakan.
      const snap = await tag('baca username', () => ref.get());
      if (snap.exists) {
        if (snap.data()?.uid !== uid) return false;
      } else {
        try {
          await tag('pasang username', () => ref.create({ uid }));
        } catch (e) {
          if (!/ALREADY_EXISTS/.test((e as Error).message)) throw e;
          const again = await tag('baca username', () => ref.get());
          if (again.data()?.uid !== uid) return false;
        }
      }
      await tag('tulis profil', () => db.doc(`users/${uid}`).set({ username, usernameLower: lower, changedAt: ts() }));
      return true;
    },
    async getScore(uid) {
      const snap = await tag('baca rekor', () => db.doc(`scores/${uid}`).get());
      return snap.exists ? (snap.data() as ScoreDoc) : null;
    },
    async setScore(uid, score) {
      await tag('tulis rekor', () => db.doc(`scores/${uid}`).set({ ...score, updatedAt: ts() }));
    },
    async remove(uid, username) {
      const lower = username.toLowerCase();
      const owner = await tag('baca username', () => db.doc(`usernames/${lower}`).get());
      const batch = db.batch();
      if (owner.exists && owner.data().uid === uid) batch.delete(db.doc(`usernames/${lower}`));
      batch.delete(db.doc(`users/${uid}`));
      batch.delete(db.doc(`scores/${uid}`));
      batch.delete(db.doc(`saves/${uid}`));
      await tag('hapus akun', () => batch.commit());
    },
  };
}

/** Mode uji coba: tidak menyentuh Firebase, rekor hanya dicetak. */
function dryRunLeaderboard(): Leaderboard {
  const say = (msg: string) => console.log(new Date().toISOString(), '[uji coba]', msg);
  return {
    claim: async (uid, username) => (say(`pasang username ${username} (${uid.slice(0, 6)}…)`), true),
    getScore: async () => null,
    setScore: async (_uid, s) => say(`rekor ${s.username}: hari ${s.longestDay}, pendapatan terbaik ${s.bestDayRevenue}, uang tertinggi ${s.peakMoney}`),
    remove: async (_uid, username) => say(`hapus ${username} dari leaderboard`),
  };
}

async function main(): Promise<void> {
  const control = new HttpControl(env('SP_BOT_API').replace(/\/+$/, ''), env('SP_BOT_SECRET'));
  const dryRun = process.env.SP_BOT_DRY_RUN === '1';
  const runner = new SpBotRunner({
    control,
    leaderboard: dryRun ? dryRunLeaderboard() : await firestoreLeaderboard(),
    disk: new FileDisk(env('SP_BOT_DATA', './data')),
    log: (msg) => console.log(new Date().toISOString(), msg),
    runnerId: process.env.SP_BOT_RUNNER_ID || hostname(),
  });
  const tickMs = Math.max(5_000, Number(process.env.SP_BOT_TICK_MS ?? 20_000));
  let lastSync = 0;
  let lastFlush = 0;
  let stopping = false;
  const stop = () => (stopping = true);
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  console.log(`${VERSION} jalan${dryRun ? ' (UJI COBA, leaderboard tidak ditulis)' : ''}, putaran tiap ${tickMs / 1000} detik`);
  while (!stopping) {
    const now = Date.now();
    try {
      // Daftar bot (& perubahan persona/jeda/hapus) dibaca ulang tiap menit; laporan dikirim tiap 5 menit.
      if (now - lastSync > 60_000) {
        await runner.sync();
        lastSync = now;
      }
      await runner.tick();
      // Laporan rutin tiap 5 menit; perubahan status (bot baru, mulai main, error, dihapus) dikirim segera, maks. tiap 20 detik.
      if ((runner.hasUrgent && now - lastFlush > 20_000) || now - lastFlush > 5 * 60_000) {
        await runner.flush();
        lastFlush = now;
      }
    } catch (e) {
      console.error(new Date().toISOString(), 'putaran gagal:', (e as Error).message);
    }
    await new Promise((r) => setTimeout(r, tickMs));
  }
  // Lepas sesi single player yang dipegang supaya scheduler pusat tidak menunggu lease habis.
  await runner.releaseAll('shutdown').catch(() => undefined);
  await runner.flush().catch(() => undefined);
  console.log('berhenti');
}

void main().catch((e) => {
  console.error(e);
  process.exit(1);
});
