/**
 * Bot single player (docs/multiplayer/SP_BOT.md).
 *
 * Worker hanya pusat kendali: daftar bot, persona, status, dan laporan terakhir. Yang memainkan game & menulis
 * leaderboard Firestore adalah runner di VPS. Runner masuk lewat /api/sp-runner/* dengan SP_BOT_SECRET
 * (bukan login pemain); admin mengatur bot lewat /api/admin/sp-bots*.
 *
 * Hapus bot dua langkah: admin menandai `deleting`, runner menghapus akun Firestore & save di VPS, lalu
 * melapor; baru baris D1 dihapus. Jadi bot tidak pernah tertinggal setengah terhapus di leaderboard.
 */
import {
  applySpPatch,
  normalizeSpPersona,
  spNextSession,
  spPersonaFromTemplate,
  spSessionsOn,
  spUsername,
  spUsernameOk,
  spWibDay,
  SP_BOT_TEMPLATE_BY_ID,
  type AdminSpBot,
  type SpBotPersona,
  type SpBotReport,
} from '../../../../src/multiplayer/shared/spBot';
import { HttpError, json, readJson } from '../http';
import type { LobbyStore, SpBotRow } from '../lobby/LobbyStore';

/** Maks. bot yang boleh ditambahkan sekali klik, dan total bot. */
export const SP_BOT_ADD_MAX = 50;
export const SP_BOT_TOTAL_MAX = 500;

const ID_RE = /^sp_[a-z0-9]{12}$/;
const FB_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function randomId(n: number, chars: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

/** UID 28 karakter seperti UID Firebase Auth (supaya dokumen bot tidak menonjol di leaderboard). */
export const firebaseLikeUid = (): string => randomId(28, FB_CHARS);

function view(row: SpBotRow, now: number): AdminSpBot {
  const persona = normalizeSpPersona(JSON.parse(row.persona_json) as SpBotPersona);
  return {
    id: row.id,
    username: row.username,
    status: row.status,
    persona,
    createdAt: row.created_at,
    report: row.report_json ? (JSON.parse(row.report_json) as SpBotReport) : null,
    reportAt: row.report_at,
    schedule: spSessionsOn(persona, spWibDay(now)),
    nextSession: row.status === 'active' ? spNextSession(persona, now) : null,
  };
}

/** Perbandingan waktu-konstan untuk secret runner. */
function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export class SpBotApi {
  constructor(
    private readonly deps: {
      store: LobbyStore;
      now: () => number;
      /** SP_BOT_SECRET; kosong = runner tidak bisa masuk. */
      runnerSecret: string;
      adminLog: (entry: { at: number; adminUid: string; targetUid: string | null; action: string; detail?: unknown }) => Promise<void>;
    },
  ) {}

  // ------------------------------------------------------------------------------- admin

  async admin(req: Request, adminUid: string, sub: string): Promise<Response | null> {
    const m = req.method;
    let match: RegExpExecArray | null;
    if (m === 'GET' && sub === '/sp-bots') return this.list();
    if (m === 'POST' && sub === '/sp-bots') return this.add(req, adminUid);
    if (m === 'POST' && (match = /^\/sp-bots\/(sp_[a-z0-9]{12})\/pause$/.exec(sub))) return this.pause(req, adminUid, match[1]!);
    if (m === 'POST' && (match = /^\/sp-bots\/(sp_[a-z0-9]{12})\/persona$/.exec(sub))) return this.persona(req, adminUid, match[1]!);
    if (m === 'POST' && (match = /^\/sp-bots\/(sp_[a-z0-9]{12})\/delete$/.exec(sub))) return this.remove(adminUid, match[1]!);
    return null;
  }

  private async list(): Promise<Response> {
    const now = this.deps.now();
    const runner = await this.deps.store.spRunner();
    const info = runner?.info_json ? (JSON.parse(runner.info_json) as { version?: string; host?: string }) : null;
    return json({
      bots: (await this.deps.store.spBots()).map((r) => view(r, now)),
      runner: { lastSeenAt: runner?.last_seen ?? null, version: info?.version ?? null, host: info?.host ?? null },
      serverNow: now,
    });
  }

  private async add(req: Request, adminUid: string): Promise<Response> {
    const body = await readJson<{ count?: unknown; template?: unknown; username?: unknown }>(req);
    const count = body.count === undefined ? 1 : Number(body.count);
    if (!Number.isInteger(count) || count < 1 || count > SP_BOT_ADD_MAX) throw new HttpError(400, 'bad_request', `Jumlah bot 1–${SP_BOT_ADD_MAX} sekali tambah.`);
    const template = typeof body.template === 'string' && body.template !== '' ? body.template : 'acak';
    if (!SP_BOT_TEMPLATE_BY_ID.has(template)) throw new HttpError(400, 'bad_request', 'Template persona tidak dikenal.');
    const custom = typeof body.username === 'string' && body.username.trim() !== '' ? body.username.trim() : null;
    if (custom && count !== 1) throw new HttpError(400, 'bad_request', 'Username manual hanya untuk menambah 1 bot.');
    if (custom && !spUsernameOk(custom)) throw new HttpError(400, 'bad_request', 'Username 3–16 karakter (huruf, angka, _) dan tidak boleh mengandung "bot".');
    const store = this.deps.store;
    if ((await store.spBots()).length + count > SP_BOT_TOTAL_MAX) throw new HttpError(409, 'conflict', `Maksimal ${SP_BOT_TOTAL_MAX} bot single player.`);
    if (custom && (await store.spUsernameTaken(custom))) throw new HttpError(409, 'conflict', 'Username sudah dipakai bot lain.');
    const now = this.deps.now();
    const added: AdminSpBot[] = [];
    for (let i = 0; i < count; i++) {
      const seed = crypto.getRandomValues(new Uint32Array(1))[0]! >>> 1;
      const persona = spPersonaFromTemplate(seed, template)!;
      let username = custom;
      for (let k = 0; username === null && k < 30; k++) {
        const candidate = spUsername(seed + k);
        if (spUsernameOk(candidate) && !(await store.spUsernameTaken(candidate))) username = candidate;
      }
      if (username === null) throw new HttpError(409, 'conflict', 'Tidak menemukan username kosong. Coba lagi.');
      const id = `sp_${randomId(12, 'abcdefghijklmnopqrstuvwxyz0123456789')}`;
      await store.insertSpBot({ id, firebaseUid: firebaseLikeUid(), username, personaJson: JSON.stringify(persona) }, now);
      added.push(view((await store.spBot(id))!, now));
    }
    await this.deps.adminLog({ at: now, adminUid, targetUid: null, action: 'sp_bot_add', detail: { count, template } });
    return json({ ok: true, bots: added });
  }

  private async pause(req: Request, adminUid: string, id: string): Promise<Response> {
    const body = await readJson<{ paused?: unknown }>(req);
    if (typeof body.paused !== 'boolean') throw new HttpError(400, 'bad_request', 'Isi paused true/false.');
    const row = await this.requireBot(id);
    if (row.status === 'deleting') throw new HttpError(409, 'conflict', 'Bot sedang dihapus.');
    await this.deps.store.updateSpBot(id, { status: body.paused ? 'paused' : 'active' }, this.deps.now());
    await this.deps.adminLog({ at: this.deps.now(), adminUid, targetUid: id, action: body.paused ? 'sp_bot_pause' : 'sp_bot_resume' });
    return json({ ok: true });
  }

  private async persona(req: Request, adminUid: string, id: string): Promise<Response> {
    const row = await this.requireBot(id);
    const body = await readJson<{ template?: unknown; patch?: unknown }>(req);
    let persona = normalizeSpPersona(JSON.parse(row.persona_json) as SpBotPersona);
    if (body.template !== undefined) {
      if (typeof body.template !== 'string') throw new HttpError(400, 'bad_request', 'Template persona tidak dikenal.');
      const next = spPersonaFromTemplate(persona.seed, body.template);
      if (!next) throw new HttpError(400, 'bad_request', 'Template persona tidak dikenal.');
      persona = next;
    }
    if (body.patch !== undefined) {
      if (!body.patch || typeof body.patch !== 'object') throw new HttpError(400, 'bad_request', 'Persona tidak valid.');
      const res = applySpPatch(persona, body.patch as Record<string, unknown>);
      if (!res.ok) throw new HttpError(400, 'bad_request', `Nilai "${res.field}" di luar batas.`);
      persona = res.persona;
    }
    const now = this.deps.now();
    await this.deps.store.updateSpBot(id, { personaJson: JSON.stringify(persona) }, now);
    await this.deps.adminLog({ at: now, adminUid, targetUid: id, action: 'sp_bot_persona' });
    return json({ ok: true, bot: view((await this.deps.store.spBot(id))!, now) });
  }

  private async remove(adminUid: string, id: string): Promise<Response> {
    await this.requireBot(id);
    const now = this.deps.now();
    await this.deps.store.updateSpBot(id, { status: 'deleting' }, now);
    await this.deps.adminLog({ at: now, adminUid, targetUid: id, action: 'sp_bot_delete' });
    return json({ ok: true });
  }

  private async requireBot(id: string): Promise<SpBotRow> {
    if (!ID_RE.test(id)) throw new HttpError(400, 'bad_request', 'ID bot tidak valid.');
    const row = await this.deps.store.spBot(id);
    if (!row) throw new HttpError(404, 'not_found', 'Bot tidak ditemukan.');
    return row;
  }

  // ------------------------------------------------------------------------------- runner

  /** Rute runner; null bila bukan rute runner. Tanpa secret yang benar → 404 (tidak membocorkan keberadaan rute). */
  async runner(req: Request, path: string): Promise<Response | null> {
    if (!path.startsWith('/api/sp-runner/')) return null;
    const secret = this.deps.runnerSecret;
    const given = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (secret.length < 32 || !sameSecret(given, secret)) throw new HttpError(404, 'not_found', 'Alamat API tidak dikenal.');
    if (req.method === 'GET' && path === '/api/sp-runner/bots') {
      const rows = await this.deps.store.spBots();
      return json({
        serverNow: this.deps.now(),
        bots: rows.map((r) => ({ id: r.id, firebaseUid: r.firebase_uid, username: r.username, status: r.status, persona: normalizeSpPersona(JSON.parse(r.persona_json) as SpBotPersona) })),
      });
    }
    if (req.method === 'POST' && path === '/api/sp-runner/report') return this.report(req);
    throw new HttpError(404, 'not_found', 'Alamat API tidak dikenal.');
  }

  private async report(req: Request): Promise<Response> {
    const body = await readJson<{ runner?: { version?: unknown; host?: unknown }; reports?: unknown; deleted?: unknown; renamed?: unknown }>(req);
    const store = this.deps.store;
    const now = this.deps.now();
    const rows = new Map((await store.spBots()).map((r) => [r.id, r]));
    const reports = Array.isArray(body.reports) ? body.reports : [];
    const valid = reports
      .filter((x): x is { id: string; report: SpBotReport } => !!x && typeof x === 'object' && typeof (x as { id?: unknown }).id === 'string' && rows.has((x as { id: string }).id))
      .slice(0, SP_BOT_TOTAL_MAX)
      .map((x) => ({ id: x.id, json: JSON.stringify(x.report).slice(0, 2000) }));
    const info = JSON.stringify({ version: String(body.runner?.version ?? '').slice(0, 40), host: String(body.runner?.host ?? '').slice(0, 60) });
    await store.saveSpReports(valid, info, now);
    // Bot yang sudah dibersihkan runner (Firestore & save) baru dihapus dari D1.
    for (const id of Array.isArray(body.deleted) ? body.deleted : []) if (typeof id === 'string' && rows.get(id)?.status === 'deleting') await store.deleteSpBotRow(id);
    // Username diganti runner bila ternyata sudah dipakai akun asli di Firestore.
    for (const r of Array.isArray(body.renamed) ? body.renamed : []) {
      const x = r as { id?: unknown; username?: unknown };
      if (typeof x.id === 'string' && rows.has(x.id) && typeof x.username === 'string' && spUsernameOk(x.username)) await store.updateSpBot(x.id, { username: x.username }, now);
    }
    return json({ ok: true });
  }
}
