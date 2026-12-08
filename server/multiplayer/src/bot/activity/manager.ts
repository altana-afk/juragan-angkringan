/**
 * Global Bot Activity Manager (GBAM) — docs/multiplayer/BOT_ACTIVITY.md.
 *
 * SATU-SATUNYA pengambil keputusan aktivitas bot (scheduler pusat). Room dan runner single player hanya eksekutor
 * yang memegang lease:
 *
 *   scheduler (tick 60 dtk) ──decide──► claim (registry, atomik) ──► eksekutor
 *        ▲                                                            ├─ multiplayer: room (in-process) startSession
 *        │                                                            └─ single player: runner VPS mengambil sesi pending
 *        └── release (registry) ◄── eksekutor selesai / lease kedaluwarsa / admin
 *
 * Urutan aman yang selalu dipakai:
 * - masuk  : kunci global DULU (claim), baru bot dibuat online di room. Gagal masuk → kunci dilepas.
 * - keluar : bot dibuat offline di room DULU, baru kunci global dilepas / dialihkan.
 * Jadi tidak pernah ada saat di mana bot online di dua tempat.
 */
import { normalizeBotLife, lifeHash, type AdminBotActivity, type AdminBotActivityOverview, type BotActivityMode, type BotLifePersona } from '../../../../../src/multiplayer/shared/botLife';
import { normalizeSpPersona, spNextSession, spSessionAt, spWibDay, type SpBotPersona, type SpBotReport } from '../../../../../src/multiplayer/shared/spBot';
import { normalizePersona, type BotPersona } from '../persona';
import { nextSessionStart, sessionAt } from '../schedule';
import { decide, type ActivityWindow, type Decision, type DecisionContext, type RoomCandidate } from './decision';
import { newSessionId, type BotActivityStore, type BotState } from './registry';

const MIN = 60_000;

export interface GbamConfig {
  /** Jeda antar putaran scheduler. */
  tickMs: number;
  /** Lease sesi multiplayer (diperpanjang room setiap alarm). */
  mpLeaseMs: number;
  /** Lease sesi single player (diperpanjang runner). */
  spLeaseMs: number;
  /** Maks. keputusan per putaran (sisanya putaran berikutnya). */
  batch: number;
  maxBotsPerRoom: number;
  reserveSlots: number;
  maxMemberships: number;
  /** Room memutus bot sendiri bila scheduler tidak mengakhiri sesi sampai planned_end + jeda ini. */
  hardStopGraceMs: number;
  logRetentionMs: number;
  identitySyncMs: number;
  reconcileEveryMs: number;
}

export const DEFAULT_GBAM_CONFIG: GbamConfig = {
  tickMs: 60_000,
  mpLeaseMs: 15 * MIN,
  spLeaseMs: 10 * MIN,
  batch: 100,
  maxBotsPerRoom: 8,
  reserveSlots: 1,
  maxMemberships: 4,
  hardStopGraceMs: 10 * MIN,
  logRetentionMs: 14 * 24 * 60 * MIN,
  identitySyncMs: 5 * MIN,
  reconcileEveryMs: 10 * MIN,
};

/** Eksekutor multiplayer: room-room di proses ini (Node) — lihat src/node/rooms.ts. */
export interface RoomDirectory {
  /** Buat bot online di room dengan sesi global ini. Bot harus sudah punya baris bot di room. */
  startSession(roomId: string, uid: string, sessionId: string, hardEnd: number): Promise<{ ok: true } | { ok: false; code: string }>;
  /** Buat bot offline (bila sesinya ini) dan lepaskan tanggung jawab sesi dari room. True bila sesi itu ada. */
  endSession(roomId: string, uid: string, sessionId: string): Promise<boolean>;
  extendSession(roomId: string, uid: string, sessionId: string, hardEnd: number): Promise<boolean>;
  /** Persona & status jeda bot di room; null bila room tidak mengenal bot ini. */
  botInfo(roomId: string, uid: string): Promise<{ persona: BotPersona; paused: boolean } | null>;
  /** Bot masuk room baru atas keputusannya sendiri (slot lobby + persona dari storage bot). */
  join(roomId: string, uid: string): Promise<boolean>;
  /** Semua bot yang online/memegang sesi global di room yang dimuat, ditambah room `include` (untuk rekonsiliasi). */
  managedSessions(include?: string[]): Promise<{ roomId: string; uid: string; sessionId: string | null; online: boolean }[]>;
}

export type ManagerResult = { ok: true; detail?: string } | { ok: false; code: string };

export class BotActivityManager {
  readonly cfg: GbamConfig;
  private running = false;
  private lastSync = 0;
  private lastReconcile = 0;
  private lastPrune = 0;
  lastTickAt: number | null = null;
  lastTickMs: number | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    readonly store: BotActivityStore,
    private readonly rooms: RoomDirectory,
    cfg: Partial<GbamConfig> = {},
  ) {
    this.cfg = { ...DEFAULT_GBAM_CONFIG, ...cfg };
  }

  /** Jalankan scheduler berkala (VPS). Tidak ada loop per detik: satu putaran per `tickMs`. */
  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => void this.tick(Date.now()).catch((e) => console.error('gbam_tick_failed', e)), this.cfg.tickMs);
    (this.timer as { unref?: () => void }).unref?.();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  /**
   * Satu putaran scheduler. Tidak pernah tumpang tindih dengan putaran lain di proses ini; antarproses pun aman
   * karena setiap perubahan registry adalah UPDATE bersyarat.
   */
  async tick(now: number): Promise<{ decided: number; expired: number }> {
    if (this.running) return { decided: 0, expired: 0 };
    this.running = true;
    const t0 = Date.now();
    try {
      if (now - this.lastSync >= this.cfg.identitySyncMs) {
        await this.store.syncIdentities(now);
        this.lastSync = now;
      }
      if (now - this.lastReconcile >= this.cfg.reconcileEveryMs) {
        await this.reconcileInner(now);
        this.lastReconcile = now;
      }
      const expired = await this.expireStale(now);
      let decided = 0;
      for (const s of await this.store.due(now, this.cfg.batch)) {
        try {
          await this.decideOne(s, now);
          decided++;
        } catch (e) {
          // Satu bot gagal tidak menghentikan yang lain; dicoba lagi 5 menit kemudian.
          console.error('gbam_decide_failed', s.bot_id, e);
          await this.store.setDecision(s.bot_id, now + 5 * MIN, `Gagal mengambil keputusan: ${(e as Error).message ?? e}`, null, now, s.session_id).catch(() => undefined);
        }
      }
      if (now - this.lastPrune > 24 * 60 * MIN) {
        await this.store.pruneLog(now - this.cfg.logRetentionMs);
        this.lastPrune = now;
      }
      return { decided, expired };
    } finally {
      this.running = false;
      this.lastTickAt = now;
      this.lastTickMs = Date.now() - t0;
    }
  }

  // ------------------------------------------------------------------------------------- pemulihan

  /** Bersihkan sesi yang lease-nya lewat (pemegang mati / tidak memperpanjang). */
  async expireStale(now: number): Promise<number> {
    let n = 0;
    for (const s of await this.store.expired(now)) {
      if (s.activity_mode === 'MULTIPLAYER' && s.active_room_id && s.mp_uid) {
        // Pastikan room tidak lagi menampilkan bot online dengan sesi lama.
        await this.rooms.endSession(s.active_room_id, s.mp_uid, s.session_id!).catch(() => false);
      }
      const rel = await this.store.release(s.session_id!, now, 'expired', now, { onlyExpired: true });
      if (rel) {
        n++;
        await this.store.bump('expired');
        await this.store.bump('recovered');
        await this.store.record({ event: 'BOT_SESSION_EXPIRED', at: now, botId: s.bot_id, sessionId: s.session_id, mode: s.activity_mode, roomId: s.active_room_id, reason: `lease habis ${new Date(s.session_expires_at ?? now).toISOString()}`, detail: { owner: s.owner } });
        await this.store.record({ event: 'BOT_SESSION_RECOVERED', at: now, botId: s.bot_id, sessionId: s.session_id, mode: s.activity_mode, roomId: s.active_room_id, reason: 'expired_cleaned' });
      }
    }
    return n;
  }

  /** Rekonsiliasi registry ↔ room (dipanggil saat server start, lalu berkala). */
  async reconcile(now: number): Promise<{ roomEnded: number; released: number }> {
    if (this.running) return { roomEnded: 0, released: 0 };
    this.running = true;
    try {
      await this.store.syncIdentities(now);
      this.lastSync = now;
      const r = await this.reconcileInner(now);
      this.lastReconcile = now;
      await this.expireStale(now);
      return r;
    } finally {
      this.running = false;
    }
  }

  /**
   * 1. Bot online di room tanpa lease sah di registry (sisa crash / sistem lama) → dibuat offline.
   * 2. Sesi multiplayer di registry yang tidak benar-benar online di room-nya → dilepas. Hanya sesi yang sudah tidak
   *    disentuh ≥ 2 menit, supaya sesi yang baru diklaim (sedang masuk room) tidak ikut terhapus.
   * Sesi single player tidak disentuh di sini: runner berada di proses lain, kebenarannya dijaga lease.
   */
  private async reconcileInner(now: number): Promise<{ roomEnded: number; released: number }> {
    const states = await this.store.all();
    // Room yang dirujuk registry ikut dimuat, supaya "tidak online" berarti benar-benar tidak online (bukan room belum dimuat).
    const referenced = [...new Set(states.filter((s) => s.activity_mode === 'MULTIPLAYER' && s.active_room_id).map((s) => s.active_room_id!))];
    const local = await this.rooms.managedSessions(referenced);
    const byMp = new Map(states.filter((s) => s.mp_uid).map((s) => [s.mp_uid!, s]));
    let roomEnded = 0;
    let released = 0;
    const onlineKeys = new Set<string>();
    for (const l of local) {
      const s = byMp.get(l.uid);
      const valid = !!s && s.activity_mode === 'MULTIPLAYER' && s.active_room_id === l.roomId && s.session_id === l.sessionId && (s.session_expires_at ?? 0) > now;
      if (valid && l.online) {
        onlineKeys.add(`${l.roomId}|${l.sessionId}`);
        continue;
      }
      // Sesi yang sudah berakhir di room (outbox) dilepas room sendiri; yang masih online tanpa lease sah → offline.
      if (l.online) {
        await this.rooms.endSession(l.roomId, l.uid, l.sessionId ?? '*');
        roomEnded++;
        await this.store.bump('recovered');
        await this.store.record({ event: 'BOT_SESSION_RECOVERED', at: now, botId: s?.bot_id ?? l.uid, sessionId: l.sessionId, mode: 'MULTIPLAYER', roomId: l.roomId, reason: 'room_without_valid_lease' });
      }
    }
    for (const s of states) {
      if (s.activity_mode !== 'MULTIPLAYER' || !s.session_id) continue;
      if (onlineKeys.has(`${s.active_room_id}|${s.session_id}`)) continue;
      // Lease yang sudah lewat dibersihkan expireStale (alasan tercatat "expired").
      if ((s.session_expires_at ?? 0) <= now) continue;
      if ((s.last_activity_at ?? 0) > now - 2 * MIN) continue;
      const rel = await this.store.release(s.session_id, now, 'reconcile_not_online', now);
      if (rel) {
        released++;
        await this.store.bump('recovered');
        await this.store.record({ event: 'BOT_SESSION_RECOVERED', at: now, botId: s.bot_id, sessionId: s.session_id, mode: 'MULTIPLAYER', roomId: s.active_room_id, reason: 'lease_without_room_session' });
      }
    }
    return { roomEnded, released };
  }

  // ------------------------------------------------------------------------------------- keputusan

  /** Bangun konteks keputusan dari registry, lobby, dan room. */
  async context(s: BotState, now: number): Promise<{ ctx: DecisionContext; spActive: boolean }> {
    const life = this.life(s);
    // --- single player
    let spActive = false;
    let spPersona: SpBotPersona | null = null;
    let spDailyLimit = false;
    if (s.sp_id) {
      const sp = await this.store.spBot(s.sp_id);
      if (sp) {
        spActive = sp.status === 'active';
        spPersona = normalizeSpPersona(JSON.parse(sp.persona_json) as SpBotPersona);
        const rep = sp.report_json ? (JSON.parse(sp.report_json) as SpBotReport) : null;
        const today = spWibDay(now);
        if (rep && rep.lastPlayedAt && spWibDay(rep.lastPlayedAt) === today && rep.daysToday >= spPersona.maxDaysPerRealDay) spDailyLimit = true;
        if (s.last_end_reason === 'daily_limit' && s.last_session_end && spWibDay(s.last_session_end) === today) spDailyLimit = true;
      }
    }
    // --- multiplayer
    let mpPersona: BotPersona | null = null;
    let memberships: string[] = [];
    let explore = false;
    const rooms: RoomCandidate[] = [];
    if (s.mp_uid) {
      memberships = await this.store.memberships(s.mp_uid);
      const lib = await this.store.libraryPersona(s.mp_uid);
      explore = lib !== null;
      if (lib) mpPersona = normalizePersona(JSON.parse(lib.persona_json) as BotPersona);
      const info = new Map<string, { persona: BotPersona; paused: boolean } | null>();
      for (const id of memberships) info.set(id, await this.rooms.botInfo(id, s.mp_uid).catch(() => null));
      if (!mpPersona) for (const id of memberships) if (info.get(id)) (mpPersona ??= info.get(id)!.persona);
      const counts = await this.store.countsByRoom();
      const visits = await this.store.visits(s.bot_id, now - 30 * 24 * 60 * MIN);
      const mine = new Set(memberships);
      for (const r of await this.store.activeRooms()) {
        const member = mine.has(r.id);
        const inf = member ? info.get(r.id) : undefined;
        // Anggota lobby tetapi room tidak mengenal bot (data room dipulihkan dsb.) → tidak bisa dimasuki.
        if (member && !inf && !explore) continue;
        const self = s.active_room_id === r.id ? 1 : 0;
        const v = visits.get(r.id);
        rooms.push({
          id: r.id,
          name: r.name,
          capacity: r.capacity,
          members: r.member_count,
          online: r.online_count,
          botsActive: (counts.get(r.id) ?? 0) - self,
          hasPassword: Boolean(r.has_password),
          archived: false,
          isMember: member,
          botPaused: inf?.paused ?? false,
          visits: v?.n ?? 0,
          lastVisitAt: v?.last ?? null,
        });
      }
    }
    // --- jendela jadwal: gabungan jadwal SP & MP yang sudah ada
    const windows: ActivityWindow[] = [];
    const nexts: number[] = [];
    if (spPersona && spActive) {
      const w = spSessionAt(spPersona, now);
      if (w) windows.push({ ...w, source: 'sp' });
      const n = spNextSession(spPersona, now);
      if (n !== null) nexts.push(n);
    }
    const mpCapable = !!s.mp_uid && (memberships.length > 0 || explore) && mpPersona !== null;
    if (mpPersona && mpCapable) {
      const w = sessionAt(mpPersona, now);
      if (w) windows.push({ ...w, source: 'mp' });
      nexts.push(nextSessionStart(mpPersona, now));
    }
    const window = windows.sort((a, b) => b.end - a.end)[0] ?? null;
    const plan = s.next_plan_json ? (JSON.parse(s.next_plan_json) as DecisionContext['plan']) : null;
    const ctx: DecisionContext = {
      now,
      botId: s.bot_id,
      life,
      caps: { sp: !!s.sp_id && spActive, mp: mpCapable, explore },
      current: s.activity_mode === 'IDLE' ? null : { mode: s.activity_mode, roomId: s.active_room_id, startedAt: s.session_started_at ?? now, plannedEnd: s.planned_end ?? now },
      last: s.last_mode ? { mode: s.last_mode, roomId: s.last_room_id, sessionStart: s.last_session_start, sessionEnd: s.last_session_end, endReason: s.last_end_reason } : null,
      window,
      nextWindowStart: nexts.filter((t) => t > now).sort((a, b) => a - b)[0] ?? null,
      spDailyLimit,
      rooms,
      memberships: memberships.length,
      limits: { maxBotsPerRoom: this.cfg.maxBotsPerRoom, reserveSlots: this.cfg.reserveSlots, maxMemberships: this.cfg.maxMemberships },
      plan,
    };
    return { ctx, spActive };
  }

  life(s: Pick<BotState, 'bot_id' | 'life_json'>): BotLifePersona {
    let stored: unknown = null;
    try {
      stored = s.life_json ? JSON.parse(s.life_json) : null;
    } catch {
      stored = null;
    }
    return normalizeBotLife(lifeHash(s.bot_id), stored);
  }

  /** Ambil & jalankan keputusan untuk satu bot yang sudah waktunya. */
  async decideOne(s: BotState, now: number): Promise<Decision | null> {
    // Sesi yang baru diklaim & sedang dimulai eksekutor: jangan diganggu.
    if (s.activity_status === 'pending' && s.activity_mode === 'MULTIPLAYER' && (s.session_started_at ?? 0) > now - 2 * MIN) {
      await this.store.setDecision(s.bot_id, now + MIN, s.last_reason ?? '', null, now, s.session_id);
      return null;
    }
    if (s.paused) {
      if (s.activity_mode !== 'IDLE') await this.endCurrent(s, now, 'paused', null, now + 24 * 60 * MIN);
      else await this.store.setDecision(s.bot_id, now + 24 * 60 * MIN, 'Dijeda admin.', null, now, null);
      return null;
    }
    const { ctx, spActive } = await this.context(s, now);
    if (s.activity_mode === 'SINGLE_PLAYER' && !spActive) {
      await this.endCurrent(s, now, 'sp_disabled', null, now + 5 * MIN);
      return null;
    }
    if (s.end_requested_at && s.activity_mode === 'SINGLE_PLAYER') {
      // Menunggu runner melepas; cek lagi nanti (lease kedaluwarsa bila runner mati).
      await this.store.setDecision(s.bot_id, now + 2 * MIN, s.last_reason ?? 'Menunggu runner mengakhiri sesi.', s.next_plan_json ? JSON.parse(s.next_plan_json) : null, now, s.session_id);
      return null;
    }
    const { decision, trace } = decide(ctx);
    await this.execute(s, decision, trace, now);
    return decision;
  }

  private async execute(s: BotState, d: Decision, trace: { seed: number }, now: number): Promise<void> {
    const logDecision = (extra: Record<string, unknown> = {}) =>
      this.store.record({ event: 'BOT_DECISION', at: now, botId: s.bot_id, sessionId: s.session_id, mode: s.activity_mode, roomId: s.active_room_id, reason: d.reason, detail: { kind: d.kind, ...trace, ...extra } });
    switch (d.kind) {
      case 'WAIT':
        await this.store.setDecision(s.bot_id, d.until, d.reason, null, now, s.session_id);
        return;
      case 'START':
        await logDecision({ mode: d.mode, roomId: d.roomId ?? null, plannedEnd: d.plannedEnd });
        if (d.mode === 'SINGLE_PLAYER') await this.startSinglePlayer(s, now, d.plannedEnd, d.reason, d.switched);
        else await this.startMultiplayer(s, d.roomId!, now, d.plannedEnd, d.reason, { join: !!d.join, switched: d.switched });
        return;
      case 'CONTINUE': {
        const ok = await this.store.extend(s.session_id!, d.plannedEnd, now, d.reason);
        if (ok && s.activity_mode === 'MULTIPLAYER') await this.rooms.extendSession(s.active_room_id!, s.mp_uid!, s.session_id!, d.plannedEnd + this.cfg.hardStopGraceMs);
        return;
      }
      case 'SWITCH_ROOM':
        await logDecision({ to: d.roomId });
        await this.switchRoom(s, d.roomId, now, d.plannedEnd, d.reason, d.join);
        return;
      case 'END':
        await logDecision({ then: d.then });
        await this.endCurrent(s, now, d.then ? 'switch' : 'planned', d.then, d.then ? now : d.restUntil, d.reason);
        return;
    }
  }

  // ------------------------------------------------------------------------------------- eksekusi

  async startSinglePlayer(s: BotState, now: number, plannedEnd: number, reason: string, switched: 'mode' | 'room' | null = null): Promise<ManagerResult> {
    if (!s.sp_id) return { ok: false, code: 'no_sp' };
    // Runner yang mana pun boleh mengambil (owner "sp:*"); runner pertama yang memanggil start menjadi pemilik.
    const c = await this.store.claim({ botId: s.bot_id, mode: 'SINGLE_PLAYER', owner: 'sp:*', status: 'pending', now, leaseMs: this.cfg.spLeaseMs, plannedEnd, reason });
    if (!c.ok) return { ok: false, code: c.code };
    if (switched === 'mode') await this.markSwitch(s, now, c.row.session_id!, 'SINGLE_PLAYER', null);
    return { ok: true };
  }

  async startMultiplayer(s: BotState, roomId: string, now: number, plannedEnd: number, reason: string, opts: { join?: boolean; switched?: 'mode' | 'room' | null } = {}): Promise<ManagerResult> {
    if (!s.mp_uid) return { ok: false, code: 'no_mp' };
    if (opts.join) {
      const joined = await this.rooms.join(roomId, s.mp_uid).catch(() => false);
      if (!joined) {
        await this.store.setDecision(s.bot_id, now + 10 * MIN, `Gagal masuk room baru ${roomId}.`, null, now, null);
        return { ok: false, code: 'join_failed' };
      }
    }
    const owner = `room:${roomId}`;
    const c = await this.store.claim({ botId: s.bot_id, mode: 'MULTIPLAYER', roomId, owner, status: 'pending', now, leaseMs: this.cfg.mpLeaseMs, plannedEnd, reason });
    if (!c.ok) return { ok: false, code: c.code };
    const sid = c.row.session_id!;
    const started = await this.rooms.startSession(roomId, s.mp_uid, sid, plannedEnd + this.cfg.hardStopGraceMs).catch((e) => ({ ok: false as const, code: String((e as Error).message ?? e) }));
    if (!started.ok) {
      // Gagal bergabung: kunci dilepas dengan aman (hanya sesi ini).
      await this.store.release(sid, now, `join_failed:${started.code}`.slice(0, 60), now + 10 * MIN);
      return { ok: false, code: started.code };
    }
    if (!(await this.store.start(sid, owner, now, this.cfg.mpLeaseMs))) {
      await this.rooms.endSession(roomId, s.mp_uid, sid);
      return { ok: false, code: 'lease_lost' };
    }
    await this.store.record({ event: 'BOT_MP_JOINED', at: now, botId: s.bot_id, sessionId: sid, mode: 'MULTIPLAYER', roomId, reason, detail: { plannedEnd, newRoom: !!opts.join } });
    if (opts.switched) await this.markSwitch(s, now, sid, 'MULTIPLAYER', roomId, opts.switched);
    return { ok: true };
  }

  private async markSwitch(s: BotState, now: number, sid: string, mode: BotActivityMode, roomId: string | null, kind: 'mode' | 'room' = 'mode'): Promise<void> {
    await this.store.bump(kind === 'room' ? 'room_switches' : 'mode_switches');
    await this.store.record({ event: kind === 'room' ? 'BOT_ROOM_SWITCH' : 'BOT_MODE_SWITCH', at: now, botId: s.bot_id, sessionId: sid, mode, roomId, detail: { from: s.last_mode ?? s.activity_mode, fromRoom: s.last_room_id ?? s.active_room_id } });
  }

  /**
   * Pindah room: (1) slot room tujuan dipastikan, (2) bot offline di room asal, (3) kunci global DIALIHKAN atomik ke
   * room tujuan (UPDATE bersyarat session_id lama), (4) bot online di room tujuan. Gagal di (4) → kunci dilepas,
   * bot IDLE. Tidak pernah ada dua sesi aktif.
   */
  async switchRoom(s: BotState, toRoom: string, now: number, plannedEnd: number, reason: string, join = false): Promise<ManagerResult> {
    if (s.activity_mode !== 'MULTIPLAYER' || !s.session_id || !s.mp_uid || !s.active_room_id) return { ok: false, code: 'not_multiplayer' };
    if (s.active_room_id === toRoom) return { ok: false, code: 'same_room' };
    if (join && !(await this.rooms.join(toRoom, s.mp_uid).catch(() => false))) {
      await this.store.setDecision(s.bot_id, now + 5 * MIN, `Gagal masuk room ${toRoom}; tetap di room sekarang.`, null, now, s.session_id);
      return { ok: false, code: 'join_failed' };
    }
    const from = s.active_room_id;
    await this.rooms.endSession(from, s.mp_uid, s.session_id);
    const sid = newSessionId();
    const owner = `room:${toRoom}`;
    const moved = await this.store.transfer(s.session_id, toRoom, sid, owner, now, this.cfg.mpLeaseMs, plannedEnd);
    if (!moved) {
      // Sesi lama sudah tidak sah (kedaluwarsa / diambil alih); bot sudah offline di room asal → cukup dilepas.
      await this.store.release(s.session_id, now, 'switch_aborted', now + 5 * MIN);
      return { ok: false, code: 'lease_lost' };
    }
    await this.store.record({ event: 'BOT_MP_LEFT', at: now, botId: s.bot_id, sessionId: s.session_id, mode: 'MULTIPLAYER', roomId: from, reason: 'room_switch' });
    const started = await this.rooms.startSession(toRoom, s.mp_uid, sid, plannedEnd + this.cfg.hardStopGraceMs).catch((e) => ({ ok: false as const, code: String((e as Error).message ?? e) }));
    if (!started.ok || !(await this.store.start(sid, owner, now, this.cfg.mpLeaseMs))) {
      if (started.ok) await this.rooms.endSession(toRoom, s.mp_uid, sid);
      await this.store.release(sid, now, `switch_failed:${started.ok ? 'lease' : started.code}`.slice(0, 60), now + 5 * MIN);
      return { ok: false, code: started.ok ? 'lease_lost' : started.code };
    }
    await this.store.bump('room_switches');
    await this.store.record({ event: 'BOT_ROOM_SWITCH', at: now, botId: s.bot_id, sessionId: sid, mode: 'MULTIPLAYER', roomId: toRoom, reason, detail: { from, fromSession: s.session_id } });
    await this.store.record({ event: 'BOT_MP_JOINED', at: now, botId: s.bot_id, sessionId: sid, mode: 'MULTIPLAYER', roomId: toRoom, reason, detail: { plannedEnd, newRoom: join } });
    return { ok: true };
  }

  /**
   * Akhiri aktivitas berjalan. Multiplayer: bot offline di room dulu, lalu kunci dilepas. Single player: runner yang
   * memegang sesi diminta berhenti (runner melepas sendiri; bila runner mati, lease kedaluwarsa).
   */
  async endCurrent(s: BotState, now: number, endReason: string, then: { mode: BotActivityMode; roomId?: string | null } | null, nextDecisionAt: number, why = endReason): Promise<ManagerResult> {
    if (!s.session_id) return { ok: false, code: 'idle' };
    if (s.activity_mode === 'MULTIPLAYER') {
      await this.rooms.endSession(s.active_room_id!, s.mp_uid ?? '', s.session_id);
      const rel = await this.store.release(s.session_id, now, endReason, nextDecisionAt);
      if (!rel) return { ok: false, code: 'lease_lost' };
      await this.store.setDecision(s.bot_id, nextDecisionAt, why, then, now, null);
      return { ok: true };
    }
    // Single player belum diambil runner (pending, owner "sp:*"): aman dilepas langsung.
    if (s.activity_status === 'pending' && s.owner === 'sp:*') {
      const rel = await this.store.release(s.session_id, now, endReason, nextDecisionAt, { owner: 'sp:*' });
      if (rel) {
        await this.store.setDecision(s.bot_id, nextDecisionAt, why, then, now, null);
        return { ok: true };
      }
    }
    await this.store.requestEnd(s.session_id, now, then, why, now + 2 * MIN);
    return { ok: true, detail: 'end_requested' };
  }

  // ------------------------------------------------------------------------------------- admin

  /** Ringkasan untuk panel admin. */
  async overview(now: number): Promise<AdminBotActivityOverview> {
    const states = await this.store.all();
    const names = await this.store.roomNames();
    const bots: AdminBotActivity[] = states.map((s) => ({
      botId: s.bot_id,
      username: s.username,
      mpUid: s.mp_uid,
      spId: s.sp_id,
      paused: s.paused === 1,
      mode: s.activity_mode,
      status: s.activity_status,
      roomId: s.active_room_id,
      roomName: s.active_room_id ? (names.get(s.active_room_id) ?? null) : null,
      sessionId: s.session_id,
      owner: s.owner,
      sessionStartedAt: s.session_started_at,
      plannedEnd: s.planned_end,
      leaseExpiresAt: s.session_expires_at,
      endRequestedAt: s.end_requested_at,
      lastMode: s.last_mode,
      lastRoomId: s.last_room_id,
      lastSessionEnd: s.last_session_end,
      lastEndReason: s.last_end_reason,
      nextDecisionAt: s.next_decision_at,
      nextPlan: s.next_plan_json ? (JSON.parse(s.next_plan_json) as AdminBotActivity['nextPlan']) : null,
      lastDecisionAt: s.last_decision_at,
      lastReason: s.last_reason,
      life: this.life(s),
      lock: s.activity_mode === 'IDLE' ? 'none' : (s.session_expires_at ?? 0) > now ? 'held' : 'expired',
      version: s.version,
    }));
    const perRoom = new Map<string, number>();
    for (const b of bots) if (b.roomId) perRoom.set(b.roomId, (perRoom.get(b.roomId) ?? 0) + 1);
    return {
      enabled: true,
      serverNow: now,
      scheduler: { lastTickAt: this.lastTickAt, lastTickMs: this.lastTickMs, intervalMs: this.cfg.tickMs },
      stats: {
        total: bots.length,
        idle: bots.filter((b) => b.mode === 'IDLE').length,
        singlePlayer: bots.filter((b) => b.mode === 'SINGLE_PLAYER').length,
        multiplayer: bots.filter((b) => b.mode === 'MULTIPLAYER').length,
        paused: bots.filter((b) => b.paused).length,
        perRoom: [...perRoom].map(([roomId, n]) => ({ roomId, roomName: names.get(roomId) ?? null, bots: n })).sort((a, b) => b.bots - a.bots),
        counters: await this.store.counters(),
      },
      bots,
    };
  }

  async adminStop(botId: string, now: number): Promise<ManagerResult> {
    const s = await this.store.state(botId);
    if (!s) return { ok: false, code: 'not_found' };
    if (s.activity_mode === 'IDLE') return { ok: false, code: 'idle' };
    const restUntil = now + 30 * MIN;
    const res = await this.endCurrent(s, now, 'admin_stop', null, restUntil, 'Dihentikan admin.');
    await this.store.record({ event: 'BOT_ADMIN', at: now, botId, sessionId: s.session_id, mode: s.activity_mode, roomId: s.active_room_id, reason: 'admin_stop' });
    return res;
  }

  async adminPause(botId: string, paused: boolean, now: number): Promise<ManagerResult> {
    const s = await this.store.state(botId);
    if (!s) return { ok: false, code: 'not_found' };
    await this.store.setPaused(botId, paused, now);
    if (paused && s.activity_mode !== 'IDLE') await this.endCurrent({ ...s, paused: 1 }, now, 'paused', null, now + 24 * 60 * MIN, 'Dijeda admin.');
    else if (paused) await this.store.setDecision(botId, now + 24 * 60 * MIN, 'Dijeda admin.', null, now, null);
    await this.store.record({ event: 'BOT_ADMIN', at: now, botId, reason: paused ? 'pause' : 'resume' });
    return { ok: true };
  }
}
