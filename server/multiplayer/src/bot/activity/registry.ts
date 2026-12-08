/**
 * Global Activity Registry (docs/multiplayer/BOT_ACTIVITY.md) — sumber kebenaran aktivitas setiap bot, di lobby.sqlite
 * (atau D1 di Cloudflare; antarmukanya sama).
 *
 * Aturan inti: SATU baris per bot. Setiap perubahan adalah SATU pernyataan UPDATE bersyarat yang atomik di SQLite:
 * - claim    : hanya berhasil bila baris masih `IDLE` (dan bot tidak dijeda) → dua proses yang berebut, satu menang.
 * - start / renew / release / transfer / extend : wajib menyebut `session_id` yang sedang berlaku, jadi proses lama
 *   (sesi yang sudah kedaluwarsa / sudah diganti) tidak bisa mengubah atau melepas sesi milik pemegang baru.
 * - renew menolak lease yang sudah lewat: sesi kedaluwarsa tidak bisa "dihidupkan lagi", harus dibersihkan dulu.
 * Tidak ada pola "baca → cek di JavaScript → tulis".
 */
import type { D1Like } from '../../db/types';
import type { AdminBotActivityLogEntry, BotActivityMode, BotActivityStatus } from '../../../../../src/multiplayer/shared/botLife';

export type ActivityEventName =
  | 'BOT_DECISION'
  | 'BOT_ACTIVITY_CLAIMED'
  | 'BOT_ACTIVITY_REJECTED'
  | 'BOT_SP_STARTED'
  | 'BOT_MP_JOINED'
  | 'BOT_MP_LEFT'
  | 'BOT_MODE_SWITCH'
  | 'BOT_ROOM_SWITCH'
  | 'BOT_ACTIVITY_RELEASED'
  | 'BOT_SESSION_RECOVERED'
  | 'BOT_SESSION_EXPIRED'
  | 'BOT_ADMIN';

export interface ActivityEvent {
  event: ActivityEventName;
  at: number;
  botId: string;
  sessionId?: string | null;
  mode?: BotActivityMode | null;
  roomId?: string | null;
  reason?: string;
  detail?: Record<string, unknown>;
}

/** Tujuan log terstruktur selain SQLite (default: satu baris JSON di stdout → journald di VPS). */
export type ActivitySink = (e: ActivityEvent) => void;
export const consoleSink: ActivitySink = (e) => console.log(JSON.stringify({ ...e, ts: new Date(e.at).toISOString() }));

export const COUNTERS = ['sp_sessions', 'mp_sessions', 'rejected', 'room_switches', 'mode_switches', 'recovered', 'expired'] as const;
export type CounterKey = (typeof COUNTERS)[number];

export interface ActivityRow {
  bot_id: string;
  activity_mode: BotActivityMode;
  activity_status: BotActivityStatus;
  active_room_id: string | null;
  session_id: string | null;
  owner: string | null;
  session_started_at: number | null;
  session_expires_at: number | null;
  planned_end: number | null;
  end_requested_at: number | null;
  last_activity_at: number | null;
  last_mode: BotActivityMode | null;
  last_room_id: string | null;
  last_session_start: number | null;
  last_session_end: number | null;
  last_end_reason: string | null;
  next_decision_at: number;
  next_plan_json: string | null;
  last_decision_at: number | null;
  last_reason: string | null;
  updated_at: number;
  version: number;
}

export interface IdentityRow {
  bot_id: string;
  mp_uid: string | null;
  sp_id: string | null;
  username: string;
  life_json: string | null;
  paused: number;
  created_at: number;
  updated_at: number;
}

export type BotState = ActivityRow & Pick<IdentityRow, 'mp_uid' | 'sp_id' | 'username' | 'life_json' | 'paused'>;

export interface ClaimInput {
  botId: string;
  mode: Exclude<BotActivityMode, 'IDLE'>;
  roomId?: string | null;
  owner: string;
  /** pending = dikunci untuk eksekutor yang belum mulai; active = langsung berjalan. */
  status: 'pending' | 'active';
  now: number;
  leaseMs: number;
  plannedEnd: number;
  /** Untuk audit; default: sesi baru acak. */
  sessionId?: string;
  reason: string;
}

export type ClaimResult =
  | { ok: true; row: ActivityRow }
  | { ok: false; code: 'busy' | 'paused' | 'missing'; current: ActivityRow | null };

export interface RoomSession {
  uid: string;
  botId: string;
  sessionId: string;
  status: BotActivityStatus;
  expiresAt: number;
  plannedEnd: number | null;
}

export function newSessionId(): string {
  return `s_${crypto.randomUUID().replace(/-/g, '')}`;
}

const STATE_SELECT = `SELECT a.*, i.mp_uid, i.sp_id, i.username, i.life_json, i.paused FROM bot_global_activity a JOIN bot_identities i ON i.bot_id = a.bot_id`;

export class BotActivityStore {
  constructor(
    private readonly db: D1Like,
    private readonly sink: ActivitySink = consoleSink,
  ) {}

  // ------------------------------------------------------------------------------------- identitas

  /**
   * Pastikan setiap bot yang dikenal lobby punya identitas global + baris aktivitas (bot baru dari admin / storage /
   * single player), dan rapikan rujukan ke bot yang sudah dihapus. Idempotent; hanya baris IDLE yang dihapus.
   */
  async syncIdentities(now: number): Promise<{ added: number; removed: number }> {
    const res = await this.db.batch([
      this.db.prepare(
        `INSERT OR IGNORE INTO bot_identities (bot_id, mp_uid, sp_id, username, created_at, updated_at)
         SELECT l.uid, l.uid, NULL, l.username, ?1, ?1 FROM bot_library l
         WHERE NOT EXISTS (SELECT 1 FROM bot_identities i WHERE i.mp_uid = l.uid OR i.bot_id = l.uid)`,
      ).bind(now),
      this.db.prepare(
        `INSERT OR IGNORE INTO bot_identities (bot_id, mp_uid, sp_id, username, created_at, updated_at)
         SELECT rb.uid, rb.uid, NULL, COALESCE(p.username, rb.uid), ?1, ?1
         FROM (SELECT DISTINCT uid FROM room_bots) rb LEFT JOIN mp_profiles p ON p.uid = rb.uid
         WHERE NOT EXISTS (SELECT 1 FROM bot_identities i WHERE i.mp_uid = rb.uid OR i.bot_id = rb.uid)`,
      ).bind(now),
      this.db.prepare(
        `INSERT OR IGNORE INTO bot_identities (bot_id, mp_uid, sp_id, username, created_at, updated_at)
         SELECT s.id, NULL, s.id, s.username, ?1, ?1 FROM sp_bots s
         WHERE s.status <> 'deleting' AND NOT EXISTS (SELECT 1 FROM bot_identities i WHERE i.sp_id = s.id OR i.bot_id = s.id)`,
      ).bind(now),
      this.db.prepare('INSERT OR IGNORE INTO bot_global_activity (bot_id, updated_at) SELECT bot_id, ?1 FROM bot_identities').bind(now),
    ]);
    const added = res.slice(0, 3).reduce((s, r) => s + (r.meta.changes ?? 0), 0);
    // Bot yang sumbernya sudah hilang (sp dihapus / profil mp dihapus) dan tidak sedang aktif.
    const gone = await this.db
      .prepare(
        `SELECT i.bot_id, i.mp_uid, i.sp_id,
                (i.mp_uid IS NOT NULL AND EXISTS (SELECT 1 FROM mp_profiles p WHERE p.uid = i.mp_uid)) AS mp_ok,
                (i.sp_id IS NOT NULL AND EXISTS (SELECT 1 FROM sp_bots s WHERE s.id = i.sp_id AND s.status <> 'deleting')) AS sp_ok
         FROM bot_identities i JOIN bot_global_activity a ON a.bot_id = i.bot_id
         WHERE a.activity_mode = 'IDLE'
           AND ((i.mp_uid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mp_profiles p WHERE p.uid = i.mp_uid))
             OR (i.sp_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sp_bots s WHERE s.id = i.sp_id AND s.status <> 'deleting')))
         LIMIT 200`,
      )
      .all<{ bot_id: string; mp_uid: string | null; sp_id: string | null; mp_ok: number; sp_ok: number }>();
    let removed = 0;
    for (const g of gone.results) {
      if (!g.mp_ok && !g.sp_ok) {
        await this.db.batch([
          this.db.prepare("DELETE FROM bot_global_activity WHERE bot_id = ? AND activity_mode = 'IDLE'").bind(g.bot_id),
          this.db.prepare('DELETE FROM bot_identities WHERE bot_id = ? AND NOT EXISTS (SELECT 1 FROM bot_global_activity a WHERE a.bot_id = ?1)').bind(g.bot_id),
        ]);
        removed++;
      } else {
        // Satu sisi masih ada: lepas rujukan sisi yang hilang saja.
        await this.db.prepare(`UPDATE bot_identities SET ${g.mp_ok ? 'sp_id' : 'mp_uid'} = NULL, updated_at = ?2 WHERE bot_id = ?1`).bind(g.bot_id, now).run();
      }
    }
    return { added, removed };
  }

  async identity(botId: string): Promise<IdentityRow | null> {
    return this.db.prepare('SELECT * FROM bot_identities WHERE bot_id = ?').bind(botId).first<IdentityRow>();
  }

  async identityByMp(uid: string): Promise<IdentityRow | null> {
    return this.db.prepare('SELECT * FROM bot_identities WHERE mp_uid = ?').bind(uid).first<IdentityRow>();
  }

  async identityBySp(id: string): Promise<IdentityRow | null> {
    return this.db.prepare('SELECT * FROM bot_identities WHERE sp_id = ?').bind(id).first<IdentityRow>();
  }

  /**
   * Gabungkan bot single player dan bot multiplayer menjadi SATU orang virtual (keduanya harus IDLE). Identitas bot
   * multiplayer dipertahankan; identitas single player dilebur ke dalamnya.
   */
  async link(spId: string, mpUid: string, now: number): Promise<{ ok: true; botId: string } | { ok: false; code: 'missing' | 'busy' | 'already' }> {
    const mp = await this.identityByMp(mpUid);
    const sp = await this.identityBySp(spId);
    if (!mp || !sp) return { ok: false, code: 'missing' };
    if (mp.bot_id === sp.bot_id) return { ok: false, code: 'already' };
    if (mp.sp_id) return { ok: false, code: 'already' };
    if (sp.mp_uid) return { ok: false, code: 'already' };
    // Hanya bila keduanya IDLE; dicek di dalam pernyataan yang menghapus (atomik).
    const res = await this.db.batch([
      this.db.prepare("DELETE FROM bot_global_activity WHERE bot_id = ?1 AND activity_mode = 'IDLE' AND EXISTS (SELECT 1 FROM bot_global_activity b WHERE b.bot_id = ?2 AND b.activity_mode = 'IDLE')").bind(sp.bot_id, mp.bot_id),
      this.db.prepare('DELETE FROM bot_identities WHERE bot_id = ?1 AND NOT EXISTS (SELECT 1 FROM bot_global_activity a WHERE a.bot_id = ?1)').bind(sp.bot_id),
      this.db.prepare('UPDATE bot_identities SET sp_id = ?2, updated_at = ?3 WHERE bot_id = ?1 AND sp_id IS NULL AND NOT EXISTS (SELECT 1 FROM bot_identities x WHERE x.sp_id = ?2)').bind(mp.bot_id, spId, now),
    ]);
    if ((res[2]?.meta.changes ?? 0) === 0) return { ok: false, code: 'busy' };
    return { ok: true, botId: mp.bot_id };
  }

  /** Pasang sisi mode yang baru dibuat (provision) ke identitas yang ada. */
  async attach(botId: string, field: 'mp_uid' | 'sp_id', value: string, now: number): Promise<boolean> {
    const res = await this.db.prepare(`UPDATE bot_identities SET ${field} = ?2, updated_at = ?3 WHERE bot_id = ?1 AND ${field} IS NULL`).bind(botId, value, now).run();
    return (res.meta.changes ?? 0) > 0;
  }

  async setPaused(botId: string, paused: boolean, now: number): Promise<boolean> {
    const res = await this.db.prepare('UPDATE bot_identities SET paused = ?2, updated_at = ?3 WHERE bot_id = ?1').bind(botId, paused ? 1 : 0, now).run();
    if (!paused) await this.db.prepare('UPDATE bot_global_activity SET next_decision_at = ?2, updated_at = ?2 WHERE bot_id = ?1').bind(botId, now).run();
    return (res.meta.changes ?? 0) > 0;
  }

  async setLife(botId: string, lifeJson: string, now: number): Promise<boolean> {
    const res = await this.db.prepare('UPDATE bot_identities SET life_json = ?2, updated_at = ?3 WHERE bot_id = ?1').bind(botId, lifeJson, now).run();
    if ((res.meta.changes ?? 0) > 0) await this.wake('bot_id', botId, now);
    return (res.meta.changes ?? 0) > 0;
  }

  /**
   * Bot yang sedang istirahat memutuskan ulang pada putaran berikutnya (persona / jadwal / status diubah admin).
   * Tidak menyentuh bot yang sedang bermain: sesi berjalan tidak diputus.
   */
  async wake(field: 'bot_id' | 'sp_id' | 'mp_uid', value: string, now: number): Promise<void> {
    await this.db
      .prepare(`UPDATE bot_global_activity SET next_decision_at = ?2 WHERE activity_mode = 'IDLE' AND next_decision_at > ?2 AND bot_id IN (SELECT bot_id FROM bot_identities WHERE ${field} = ?1)`)
      .bind(value, now)
      .run();
  }

  // ------------------------------------------------------------------------------------- baca

  async state(botId: string): Promise<BotState | null> {
    return this.db.prepare(`${STATE_SELECT} WHERE a.bot_id = ?`).bind(botId).first<BotState>();
  }

  async row(botId: string): Promise<ActivityRow | null> {
    return this.db.prepare('SELECT * FROM bot_global_activity WHERE bot_id = ?').bind(botId).first<ActivityRow>();
  }

  async bySession(sessionId: string): Promise<BotState | null> {
    return this.db.prepare(`${STATE_SELECT} WHERE a.session_id = ?`).bind(sessionId).first<BotState>();
  }

  async all(): Promise<BotState[]> {
    return (await this.db.prepare(`${STATE_SELECT} ORDER BY i.username LIMIT 2000`).all<BotState>()).results;
  }

  /** Bot yang sudah waktunya mengambil keputusan (indeks next_decision_at). */
  async due(now: number, limit: number): Promise<BotState[]> {
    return (await this.db.prepare(`${STATE_SELECT} WHERE a.next_decision_at <= ?1 ORDER BY a.next_decision_at LIMIT ?2`).bind(now, limit).all<BotState>()).results;
  }

  /** Sesi yang lease-nya sudah lewat (proses pemegang mati / terputus terlalu lama). */
  async expired(now: number, limit = 100): Promise<BotState[]> {
    return (await this.db.prepare(`${STATE_SELECT} WHERE a.activity_mode <> 'IDLE' AND a.session_expires_at <= ?1 LIMIT ?2`).bind(now, limit).all<BotState>()).results;
  }

  /** Sesi multiplayer yang tercatat di satu room (dipakai room untuk memastikan bot online hanya dengan lease sah). */
  async sessionsInRoom(roomId: string): Promise<RoomSession[]> {
    const res = await this.db
      .prepare(
        `SELECT i.mp_uid AS uid, a.bot_id, a.session_id, a.activity_status, a.session_expires_at, a.planned_end
         FROM bot_global_activity a JOIN bot_identities i ON i.bot_id = a.bot_id
         WHERE a.active_room_id = ? AND a.activity_mode = 'MULTIPLAYER' AND i.mp_uid IS NOT NULL`,
      )
      .bind(roomId)
      .all<{ uid: string; bot_id: string; session_id: string; activity_status: BotActivityStatus; session_expires_at: number; planned_end: number | null }>();
    return res.results.map((r) => ({ uid: r.uid, botId: r.bot_id, sessionId: r.session_id, status: r.activity_status, expiresAt: r.session_expires_at, plannedEnd: r.planned_end }));
  }

  /** Jumlah bot multiplayer aktif per room. */
  async countsByRoom(): Promise<Map<string, number>> {
    const res = await this.db.prepare("SELECT active_room_id AS room, COUNT(*) AS n FROM bot_global_activity WHERE activity_mode = 'MULTIPLAYER' GROUP BY active_room_id").all<{ room: string; n: number }>();
    return new Map(res.results.map((r) => [r.room, r.n]));
  }

  // ------------------------------------------------------------------------------------- data pendukung keputusan

  async spBot(spId: string): Promise<{ id: string; status: string; persona_json: string; report_json: string | null; report_at: number | null } | null> {
    return this.db.prepare('SELECT id, status, persona_json, report_json, report_at FROM sp_bots WHERE id = ?').bind(spId).first();
  }

  async libraryPersona(uid: string): Promise<{ persona_json: string; starting_capital: number | null } | null> {
    return this.db.prepare('SELECT persona_json, starting_capital FROM bot_library WHERE uid = ?').bind(uid).first();
  }

  /** Room tempat bot punya slot, terbaru dulu. */
  async memberships(uid: string): Promise<string[]> {
    const res = await this.db.prepare('SELECT room_id FROM room_bots WHERE uid = ? ORDER BY assigned_at DESC LIMIT 50').bind(uid).all<{ room_id: string }>();
    return res.results.map((r) => r.room_id);
  }

  /** Room aktif yang terlihat di lobby (paling baru aktif dulu). */
  async activeRooms(limit = 200): Promise<{ id: string; name: string; capacity: number; member_count: number; online_count: number; has_password: number }[]> {
    const res = await this.db
      .prepare("SELECT id, name, capacity, member_count, online_count, password_hash IS NOT NULL AS has_password FROM rooms WHERE status = 'active' ORDER BY last_active_at DESC LIMIT ?")
      .bind(limit)
      .all<{ id: string; name: string; capacity: number; member_count: number; online_count: number; has_password: number }>();
    return res.results;
  }

  async roomNames(): Promise<Map<string, string>> {
    const res = await this.db.prepare('SELECT id, name FROM rooms LIMIT 1000').all<{ id: string; name: string }>();
    return new Map(res.results.map((r) => [r.id, r.name]));
  }

  /** Kunjungan bot per room (dari log BOT_MP_JOINED sejak `since`). */
  async visits(botId: string, since: number): Promise<Map<string, { n: number; last: number }>> {
    const res = await this.db
      .prepare("SELECT room_id, COUNT(*) AS n, MAX(at) AS last FROM bot_activity_log WHERE bot_id = ? AND event = 'BOT_MP_JOINED' AND at >= ? GROUP BY room_id")
      .bind(botId, since)
      .all<{ room_id: string; n: number; last: number }>();
    return new Map(res.results.map((r) => [r.room_id, { n: r.n, last: r.last }]));
  }

  // ------------------------------------------------------------------------------------- operasi atomik

  /**
   * Kunci aktivitas global untuk bot. SATU UPDATE bersyarat: berhasil hanya bila bot IDLE dan tidak dijeda.
   * Gagal → alasan & keadaan sekarang (untuk log BOT_ACTIVITY_REJECTED).
   */
  async claim(c: ClaimInput): Promise<ClaimResult> {
    const sessionId = c.sessionId ?? newSessionId();
    const row = await this.db
      .prepare(
        `UPDATE bot_global_activity SET
           activity_mode = ?2, activity_status = ?3, active_room_id = ?4, session_id = ?5, owner = ?6,
           session_started_at = ?7, session_expires_at = ?7 + ?8, planned_end = ?9, end_requested_at = NULL,
           last_activity_at = ?7, next_decision_at = ?9, next_plan_json = NULL, updated_at = ?7, version = version + 1
         WHERE bot_id = ?1 AND activity_mode = 'IDLE'
           AND EXISTS (SELECT 1 FROM bot_identities i WHERE i.bot_id = ?1 AND i.paused = 0)
         RETURNING *`,
      )
      .bind(c.botId, c.mode, c.status, c.mode === 'MULTIPLAYER' ? (c.roomId ?? null) : null, sessionId, c.owner, c.now, c.leaseMs, c.plannedEnd)
      .first<ActivityRow>();
    if (row) {
      await this.bump(c.mode === 'SINGLE_PLAYER' ? 'sp_sessions' : 'mp_sessions');
      await this.record({ event: 'BOT_ACTIVITY_CLAIMED', at: c.now, botId: c.botId, sessionId, mode: c.mode, roomId: row.active_room_id, reason: c.reason, detail: { owner: c.owner, status: c.status, plannedEnd: c.plannedEnd } });
      return { ok: true, row };
    }
    const current = await this.row(c.botId);
    const ident = current ? await this.identity(c.botId) : null;
    const code = !current ? 'missing' : ident?.paused ? 'paused' : 'busy';
    await this.reject(c.botId, c.now, c.mode, c.roomId ?? null, `claim_${code}`, current);
    return { ok: false, code, current };
  }

  /** Catat penolakan aktivitas ganda (log + penghitung). */
  async reject(botId: string, now: number, mode: BotActivityMode, roomId: string | null, reason: string, current: ActivityRow | null): Promise<void> {
    await this.bump('rejected');
    await this.record({ event: 'BOT_ACTIVITY_REJECTED', at: now, botId, mode, roomId, sessionId: current?.session_id ?? null, reason, detail: current ? { heldMode: current.activity_mode, heldRoom: current.active_room_id, heldSession: current.session_id } : {} });
  }

  /**
   * Eksekutor mengambil sesi yang sudah dikunci: pending → active. `owner` yang sama boleh mengulang (idempotent,
   * mis. runner restart dengan id yang sama); pemilik lain ditolak.
   */
  async start(sessionId: string, owner: string, now: number, leaseMs: number): Promise<ActivityRow | null> {
    return this.db
      .prepare(
        `UPDATE bot_global_activity SET activity_status = 'active', owner = ?2, session_expires_at = ?3 + ?4, last_activity_at = ?3, updated_at = ?3, version = version + 1
         WHERE session_id = ?1 AND session_expires_at > ?3
           AND (activity_status = 'pending' AND (owner = ?2 OR owner LIKE '%:*') OR (activity_status = 'active' AND owner = ?2))
         RETURNING *`,
      )
      .bind(sessionId, owner, now, leaseMs)
      .first<ActivityRow>();
  }

  /** Perpanjang lease. Lease yang sudah lewat tidak bisa diperpanjang (harus dibersihkan & diklaim ulang). */
  async renew(sessionId: string, owner: string | null, now: number, leaseMs: number): Promise<ActivityRow | null> {
    return this.db
      .prepare(
        `UPDATE bot_global_activity SET session_expires_at = ?3 + ?4, last_activity_at = ?3, updated_at = ?3
         WHERE session_id = ?1 AND session_expires_at > ?3 AND (?2 IS NULL OR owner = ?2)
         RETURNING *`,
      )
      .bind(sessionId, owner, now, leaseMs)
      .first<ActivityRow>();
  }

  /**
   * Lepas sesi → IDLE. Wajib menyebut session_id; `onlyExpired` = hanya bila lease memang sudah lewat (pembersihan).
   * Mengembalikan baris sesudahnya (last_mode/last_room_id = sesi yang baru dilepas), atau null bila sesi itu
   * sudah bukan milik pemanggil.
   */
  async release(sessionId: string, now: number, reason: string, nextDecisionAt: number, opts: { onlyExpired?: boolean; owner?: string } = {}): Promise<ActivityRow | null> {
    const row = await this.db
      .prepare(
        `UPDATE bot_global_activity SET
           last_mode = activity_mode, last_room_id = active_room_id, last_session_start = session_started_at,
           last_session_end = ?2, last_end_reason = ?3, last_activity_at = ?2,
           activity_mode = 'IDLE', activity_status = 'idle', active_room_id = NULL, session_id = NULL, owner = NULL,
           session_started_at = NULL, session_expires_at = NULL, planned_end = NULL, end_requested_at = NULL,
           next_decision_at = ?4, updated_at = ?2, version = version + 1
         WHERE session_id = ?1 AND (?5 = 0 OR session_expires_at <= ?2) AND (?6 IS NULL OR owner = ?6)
         RETURNING *`,
      )
      .bind(sessionId, now, reason.slice(0, 60), nextDecisionAt, opts.onlyExpired ? 1 : 0, opts.owner ?? null)
      .first<ActivityRow>();
    if (row) {
      const ev: ActivityEventName = row.last_mode === 'MULTIPLAYER' ? 'BOT_MP_LEFT' : 'BOT_ACTIVITY_RELEASED';
      if (ev === 'BOT_MP_LEFT') await this.record({ event: 'BOT_MP_LEFT', at: now, botId: row.bot_id, sessionId, mode: 'MULTIPLAYER', roomId: row.last_room_id, reason });
      await this.record({ event: 'BOT_ACTIVITY_RELEASED', at: now, botId: row.bot_id, sessionId, mode: row.last_mode, roomId: row.last_room_id, reason, detail: { durationMs: row.last_session_start ? now - row.last_session_start : null } });
    }
    return row;
  }

  /**
   * Pindah room secara atomik: sesi multiplayer lama (room asal sudah membuat bot offline) langsung diganti sesi baru
   * di room tujuan dengan status pending, dalam SATU UPDATE. Tidak ada jeda IDLE yang bisa direbut proses lain, dan
   * tidak pernah ada dua sesi.
   */
  async transfer(sessionId: string, toRoom: string, newSessionId: string, owner: string, now: number, leaseMs: number, plannedEnd: number): Promise<ActivityRow | null> {
    return this.db
      .prepare(
        `UPDATE bot_global_activity SET
           last_mode = activity_mode, last_room_id = active_room_id, last_session_start = session_started_at, last_session_end = ?5, last_end_reason = 'room_switch',
           active_room_id = ?2, session_id = ?3, owner = ?4, activity_status = 'pending', session_started_at = ?5,
           session_expires_at = ?5 + ?6, planned_end = ?7, end_requested_at = NULL, next_decision_at = ?7, next_plan_json = NULL,
           last_activity_at = ?5, updated_at = ?5, version = version + 1
         WHERE session_id = ?1 AND activity_mode = 'MULTIPLAYER' AND session_expires_at > ?5
         RETURNING *`,
      )
      .bind(sessionId, toRoom, newSessionId, owner, now, leaseMs, plannedEnd)
      .first<ActivityRow>();
  }

  /** Lanjutkan sesi yang masih sah (rencana akhir baru). */
  async extend(sessionId: string, plannedEnd: number, now: number, reason: string): Promise<boolean> {
    const res = await this.db
      .prepare('UPDATE bot_global_activity SET planned_end = ?2, next_decision_at = ?2, last_decision_at = ?3, last_reason = ?4, updated_at = ?3, version = version + 1 WHERE session_id = ?1 AND session_expires_at > ?3')
      .bind(sessionId, plannedEnd, now, reason.slice(0, 200))
      .run();
    return (res.meta.changes ?? 0) > 0;
  }

  /** Minta pemegang sesi (runner single player) mengakhiri sesinya; rencana lanjutan disimpan. */
  async requestEnd(sessionId: string, now: number, plan: object | null, reason: string, retryAt: number): Promise<boolean> {
    const res = await this.db
      .prepare(
        'UPDATE bot_global_activity SET end_requested_at = COALESCE(end_requested_at, ?2), next_plan_json = ?3, last_decision_at = ?2, last_reason = ?4, next_decision_at = ?5, updated_at = ?2, version = version + 1 WHERE session_id = ?1',
      )
      .bind(sessionId, now, plan ? JSON.stringify(plan) : null, reason.slice(0, 200), retryAt)
      .run();
    return (res.meta.changes ?? 0) > 0;
  }

  /** Simpan hasil keputusan "tidak melakukan apa-apa sekarang" (istirahat / menunggu) — tanpa log. */
  async setDecision(botId: string, nextDecisionAt: number, reason: string, plan: object | null, now: number, expectSession: string | null): Promise<boolean> {
    const res = await this.db
      .prepare(
        'UPDATE bot_global_activity SET next_decision_at = ?2, last_decision_at = ?5, last_reason = ?3, next_plan_json = ?4, updated_at = ?5 WHERE bot_id = ?1 AND session_id IS ?6',
      )
      .bind(botId, nextDecisionAt, reason.slice(0, 200), plan ? JSON.stringify(plan) : null, now, expectSession)
      .run();
    return (res.meta.changes ?? 0) > 0;
  }

  // ------------------------------------------------------------------------------------- log & statistik

  async record(e: ActivityEvent): Promise<void> {
    try {
      this.sink(e);
    } catch {
      /* log tidak boleh menggagalkan operasi */
    }
    const detail = e.reason || e.detail ? JSON.stringify({ ...(e.reason ? { reason: e.reason } : {}), ...(e.detail ?? {}) }).slice(0, 1000) : null;
    await this.db
      .prepare('INSERT INTO bot_activity_log (at, bot_id, event, mode, room_id, session_id, detail) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(e.at, e.botId, e.event, e.mode ?? null, e.roomId ?? null, e.sessionId ?? null, detail)
      .run();
  }

  async bump(key: CounterKey, n = 1): Promise<void> {
    await this.db.prepare('INSERT INTO bot_activity_stats (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = value + ?2').bind(key, n).run();
  }

  async counters(): Promise<Record<string, number>> {
    const res = await this.db.prepare('SELECT key, value FROM bot_activity_stats').all<{ key: string; value: number }>();
    const out: Record<string, number> = Object.fromEntries(COUNTERS.map((k) => [k, 0]));
    for (const r of res.results) out[r.key] = r.value;
    return out;
  }

  async history(botId: string, limit = 100): Promise<AdminBotActivityLogEntry[]> {
    const res = await this.db
      .prepare('SELECT * FROM bot_activity_log WHERE bot_id = ? ORDER BY at DESC, id DESC LIMIT ?')
      .bind(botId, Math.min(Math.max(limit, 1), 500))
      .all<{ id: number; at: number; bot_id: string; event: string; mode: string | null; room_id: string | null; session_id: string | null; detail: string | null }>();
    return res.results.map((r) => ({ id: r.id, at: r.at, botId: r.bot_id, event: r.event, mode: r.mode, roomId: r.room_id, sessionId: r.session_id, detail: r.detail }));
  }

  /** Buang log lama (dipanggil scheduler sekali sehari). */
  async pruneLog(before: number): Promise<number> {
    const res = await this.db.prepare('DELETE FROM bot_activity_log WHERE at < ?').bind(before).run();
    return res.meta.changes ?? 0;
  }
}
