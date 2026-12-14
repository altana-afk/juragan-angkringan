/**
 * Runner bot di dalam room (Durable Object). Dipanggil dari alarm RoomDO.
 *
 * Bot masuk lewat `core.accept` dan bertindak lewat `core.message` — jalur yang sama dengan
 * pemain asli (validator, batas laju, aturan ekonomi). Bedanya hanya koneksinya: `BotConn`
 * tidak punya soket, dan statusnya disimpan di tabel `bots`.
 *
 * Presence: selama sesi online (`session_end > now`), `RoomCore.liveStates` ikut memasukkan
 * bot, sehingga bot muncul online di daftar pemain dan dihitung di jumlah online.
 */
import type { ConnState, RoomConn, RoomCore } from './RoomCore';
import type { SqlLike } from '../db/types';
import { applyPersonaPatch, normalizePersona, personaFromTemplate, type BotPersona } from '../bot/persona';
import { nextSessionStart, sessionAt, sessionsOn, tickMs, wibDay } from '../bot/schedule';
import { planTurn, type PlanInput } from '../bot/planner';
import { chooseStrategy, emptyMemory, type BotMemory, type BotWorld } from '../bot/strategy';
import { ownAsRecipe } from '../../../../src/multiplayer/shared/quality/qualityRules';
import { RECIPE_BY_ID, STALL_CONFIG, upgradeEffect, type MpRecipe } from '../../../../src/multiplayer/shared/stall/stallRules';

/**
 * Alarm bot digabung: bot yang tindakannya jatuh dalam jendela ini ikut dijalankan sekarang, dan alarm
 * berikutnya paling cepat sejauh ini. Setiap `setAlarm` dihitung 1 baris ditulis di kuota Cloudflare.
 */
export const BOT_ALARM_WINDOW_MS = 30_000;

/** Awal hari UTC berikutnya (kuota harian Cloudflare direset pukul 00:00 UTC = 07:00 WIB). */
export function nextUtcDay(now: number): number {
  return (Math.floor(now / 86_400_000) + 1) * 86_400_000;
}

export interface BotRow {
  uid: string;
  username: string;
  persona_json: string;
  state_json: string | null;
  session_end: number;
  next_tick: number;
  /** 1 = dijeda admin: tidak online sampai dilanjutkan. */
  paused: number;
  memory_json: string | null;
  /** Sesi global (Global Bot Activity Manager) yang membuat bot online di sini; null di mode lama. */
  global_session?: string | null;
}

/**
 * Mode terkelola (Global Bot Activity Manager, server VPS): room TIDAK memulai sesi bot sendiri. Sesi hanya dimulai
 * lewat `startManagedSession` setelah scheduler pusat mengunci aktivitas global bot. Room tetap menjalankan tindakan
 * bot yang sedang online, memutus bot yang lease-nya tidak sah lagi, dan memutus sendiri saat batas sesi tercapai.
 */
export interface ManagedRun {
  /** Apakah sesi global ini masih sah untuk uid di room ini. null = registry tidak terbaca → anggap sah. */
  valid: ((uid: string, sessionId: string) => boolean) | null;
  /** Sesi global milik baris bot yang dihapus di putaran ini (pemanggil wajib melepasnya di registry). */
  orphaned: string[];
  /** Alarm paling lambat sejauh ini selama ada bot online (untuk memperpanjang lease). */
  renewEveryMs: number;
}

/**
 * Koneksi virtual untuk bot: tanpa soket. Pesan dari server hanya dicatat hasilnya.
 * `writeThrough`: status langsung disimpan ke tabel `bots` setiap kali berubah. Dipakai saat masuk room,
 * karena `RoomCore.accept` mengumumkan kehadiran (membaca tabel `bots`) sebelum fungsi ini selesai.
 */
class BotConn implements RoomConn {
  readonly results: { id: string; ok: boolean; code?: string }[] = [];
  /** Status terakhir sebelum server menutup koneksi (mis. karena pelanggaran), untuk mengumumkan offline. */
  lastState: ConnState | null;
  constructor(
    private readonly sql: SqlLike,
    private readonly uid: string,
    public state: ConnState | null,
    private readonly writeThrough = false,
  ) {
    this.lastState = state;
  }
  send(text: string): void {
    const m = JSON.parse(text) as { t: string; id?: string; ok?: boolean; code?: string };
    if (m.t === 'result' && m.id !== undefined) this.results.push({ id: m.id, ok: Boolean(m.ok), code: m.code });
  }
  close(): void {
    this.state = null;
  }
  getState(): ConnState | null {
    return this.state;
  }
  setState(state: ConnState | null): void {
    this.state = state;
    if (state) this.lastState = state;
    if (this.writeThrough) save(this.sql, this.uid, state);
  }
}

/** Id aksi bot, format sama dengan id aksi client (lihat parseClientMessage). */
export function actId(now: number, i: number): string {
  return `b-${now.toString(36)}-${i.toString(36)}`;
}

function parseState(json: string | null): ConnState | null {
  return json ? (JSON.parse(json) as ConnState) : null;
}

function parsePersona(json: string): BotPersona {
  return normalizePersona(JSON.parse(json) as BotPersona);
}

function parseMemory(json: string | null): BotMemory {
  try {
    const m = json ? (JSON.parse(json) as BotMemory) : null;
    return m && typeof m === 'object' && m.cd && typeof m.cd === 'object' ? m : emptyMemory();
  } catch {
    return emptyMemory();
  }
}

/** Resep sendiri bot dalam bentuk resep lengkap (bahan & harga dasar), untuk dijual seperti resep lain. */
function ownRecipes(stall: { recipes: { id: string; name: string; base: string | null; extras: string[] | null; ownerUid: string }[] }, uid: string): MpRecipe[] {
  return stall.recipes
    .filter((r) => r.ownerUid === uid && r.base && r.extras)
    .map((r) => ownAsRecipe({ id: r.id, name: r.name, base: r.base!, extras: r.extras! }))
    .filter((r): r is MpRecipe => r !== null);
}

/** Snapshot keadaan yang terlihat oleh bot sendiri (sama dengan yang dilihat pemain di panel-panelnya). */
function readWorld(core: RoomCore, uid: string, active: MpRecipe[], gameMs: number): BotWorld | null {
  const view = core.stalls.view(uid, uid, gameMs);
  if (!view) return null;
  const inv = core.production.view(uid, gameMs);
  return {
    uid,
    gameMs,
    balance: core.world.balance(uid),
    storageFree: Math.max(0, inv.capacity - inv.used),
    stall: view.stall,
    activeRecipes: active,
    plots: core.world.plots(),
    buildings: core.world.buildings(),
    inventory: inv.items,
    market: core.market.view(uid, gameMs),
    invest: core.invest.view(uid),
    landOffers: core.land.view(uid).offers,
    recipeMarket: view.own?.recipeMarket ?? [],
    staff: core.staff.view(uid, gameMs),
  };
}

function readPlanInput(core: RoomCore, row: BotRow, persona: BotPersona, now: number): PlanInput | null {
  const gameMs = core.worldNow();
  core.stalls.settleNow(row.uid, now, gameMs);
  const view = core.stalls.view(row.uid, row.uid, gameMs);
  if (!view || !view.own) return null;
  const stock = new Map<string, number>();
  for (const s of view.own.stock) stock.set(s.recipe, (stock.get(s.recipe) ?? 0) + s.qty);
  const inv = core.production.view(row.uid, gameMs);
  return {
    maxCook: STALL_CONFIG.baseMaxCook + upgradeEffect(view.stall.upgrades, 'maxCookPortions'),
    own: ownRecipes(view.stall, row.uid),
    licensed: view.own.recipeMarket.filter((r) => r.licensed).map((r) => ({ id: r.id, salePrice: r.salePrice, unitCost: r.unitCost, fee: r.share === 'licensed' ? r.fee : 0 })),
    storageFree: Math.max(0, inv.capacity - inv.used),
    persona,
    unlocked: view.stall.unlocked,
    menuPrice: new Map(view.stall.menu.map((m) => [m.recipe, m.price] as const)),
    stockOf: (recipe) => stock.get(recipe) ?? 0,
    pantryOf: (item) => core.stalls.pantry?.amount(row.uid, item, gameMs) ?? 0,
    balance: core.world.balance(row.uid),
  };
}

function save(sql: SqlLike, uid: string, state: ConnState | null): void {
  sql.exec('UPDATE bots SET state_json = ? WHERE uid = ?', state ? JSON.stringify(state) : null, uid);
}

/** Akhiri sesi online: bot diumumkan offline ke pemain lain (sama seperti pemain menutup game). */
function endSession(core: RoomCore, sql: SqlLike, row: BotRow, lastState: ConnState | null = parseState(row.state_json)): void {
  if (row.session_end === 0) return;
  // session_end = 0 lebih dulu agar presence tidak lagi menghitung bot ini saat `closed` mengumumkan offline.
  sql.exec('UPDATE bots SET session_end = 0 WHERE uid = ?', row.uid);
  row.session_end = 0;
  if (lastState) core.closed(new BotConn(sql, row.uid, lastState));
}

function startSession(core: RoomCore, sql: SqlLike, row: BotRow, sessionEnd: number, now: number): void {
  sql.exec('UPDATE bots SET session_end = ?, next_tick = ? WHERE uid = ?', sessionEnd, now, row.uid);
  row.session_end = sessionEnd;
  row.next_tick = now;
  // Presence aktif lebih dulu (session_end sudah diset), baru masuk ke room seperti pemain biasa.
  // writeThrough: status tersimpan sebelum accept mengumumkan kehadiran bot ke pemain lain.
  const conn = new BotConn(sql, row.uid, null, true);
  core.accept(conn, { uid: row.uid, username: row.username });
  row.state_json = conn.state ? JSON.stringify(conn.state) : null;
}

function act(core: RoomCore, sql: SqlLike, row: BotRow, persona: BotPersona, now: number): void {
  const conn = new BotConn(sql, row.uid, parseState(row.state_json));
  // Sesekali diam saat online (AFK sebentar), seperti orang yang membuka game tapi sedang sibuk.
  const idle = Math.random() < (persona.idleChance ?? 0);
  if (conn.state && !idle) {
    const input = readPlanInput(core, row, persona, now);
    if (input) {
      const acts: object[] = planTurn({ ...input, day: wibDay(now) });
      // Satu langkah strategis (tanah, pasar, saham, kelompok, pegawai, …) bila persona memutuskan berpikir strategis.
      const memory = parseMemory(row.memory_json);
      const favorites = persona.favorites.filter((id) => input.unlocked.includes(id)).flatMap((id) => RECIPE_BY_ID.get(id) ?? []);
      const active: MpRecipe[] = [...favorites, ...(input.own ?? [])];
      const choice = chooseStrategy(persona, memory, now, Math.random, () => readWorld(core, row.uid, active, core.worldNow()));
      if (choice) acts.push(choice.act);
      row.memory_json = JSON.stringify(memory);
      for (let i = 0; i < acts.length && conn.state; i++) {
        // Id unik per tindakan (dedup processed_actions per uid) dan harus lolos validator client.
        core.message(conn, JSON.stringify({ t: 'act', id: actId(now, i), ...acts[i] }));
      }
    }
  }
  row.state_json = conn.state ? JSON.stringify(conn.state) : null;
  const jitter = persona.tickJitter ?? 0.2;
  const next = now + Math.max(30_000, Math.round(tickMs(persona) * (1 - jitter + 2 * jitter * Math.random())));
  row.next_tick = next;
  // Satu pembaruan baris bot per tick (status, ingatan, tick berikutnya) — hemat kuota tulis.
  sql.exec('UPDATE bots SET state_json = ?, memory_json = ?, next_tick = ? WHERE uid = ?', row.state_json, row.memory_json, next, row.uid);
  // Koneksi ditutup server (atau status hilang, mis. setelah pemulihan room): sesi ini selesai.
  if (!conn.state) endSession(core, sql, row, conn.lastState);
}

/**
 * Jalankan semua bot yang sudah waktunya. `isAssigned` menjawab apakah bot masih punya slot di
 * room (keanggotaan ada di D1). Mengembalikan waktu alarm berikutnya, atau null jika tidak ada bot
 * yang perlu dijadwalkan (tidak ada bot, atau room diarsipkan).
 */
export function runBots(core: RoomCore, sql: SqlLike, now: number, isAssigned: (uid: string) => boolean, budgetOk: () => boolean = () => true, managed: ManagedRun | null = null): number | null {
  const rows = sql.exec<BotRow>('SELECT * FROM bots').toArray();
  if (core.isArchived()) {
    // Room ditutup: semua pemain diputus, termasuk bot. Alarm dijadwalkan lagi saat room dipulihkan.
    for (const row of rows) endSession(core, sql, row);
    return null;
  }
  // Jatah tulis harian bot habis (hanya bila jatah dipasang: Cloudflare, atau env di VPS): semua bot offline sampai
  // 00:00 UTC. Pemain asli tidak terpengaruh.
  const exhausted = () => {
    for (const row of rows) endSession(core, sql, row);
    return rows.length ? nextUtcDay(now) + 60_000 : null;
  };
  if (rows.length && !budgetOk()) return exhausted();
  let next: number | null = null;
  const consider = (t: number) => {
    if (next === null || t < next) next = t;
  };

  for (const row of rows) {
    if (!isAssigned(row.uid)) {
      // Slot sudah dilepas (pemain asli masuk room penuh / bot dilarang permanen): bot keluar dan tidak dijadwal lagi.
      endSession(core, sql, row);
      if (managed && row.global_session) managed.orphaned.push(row.global_session);
      sql.exec('DELETE FROM bots WHERE uid = ?', row.uid);
      continue;
    }
    const persona = parsePersona(row.persona_json);
    // Dijeda admin: keluar dari room dan tidak dijadwalkan sampai dilanjutkan (tidak memakai alarm).
    if (row.paused) {
      endSession(core, sql, row);
      continue;
    }
    // Larangan admin berlaku sama seperti pemain: sesi berjalan berakhir dan tidak masuk lagi selama dilarang.
    const banned = core.banOf(row.uid) !== null;
    if (row.session_end > 0 && (banned || now >= row.session_end)) endSession(core, sql, row);

    if (managed) {
      // Online tanpa sesi global (sisa mode lama) atau dengan lease yang tidak sah lagi → keluar.
      if (row.session_end > 0 && (!row.global_session || (managed.valid && !managed.valid(row.uid, row.global_session)))) endSession(core, sql, row);
    } else if (row.session_end === 0 && !banned) {
      const s = sessionAt(persona, now);
      if (s) startSession(core, sql, row, s.end, now);
    }

    if (row.session_end > 0 && now + BOT_ALARM_WINDOW_MS >= row.next_tick) {
      if (!budgetOk()) return exhausted();
      act(core, sql, row, persona, now);
    }
    if (row.session_end > 0) consider(Math.min(row.session_end, row.next_tick, managed ? now + managed.renewEveryMs : Infinity));
    else if (!managed) consider(nextSessionStart(persona, now));
  }
  return next === null ? null : Math.max(next, now + BOT_ALARM_WINDOW_MS);
}

/**
 * Hapus bot dari room seluruhnya: keluar (bila masih aktif), progres direset lewat `reset` (aturan reset admin
 * yang sama dengan pemain: kontrak dibatalkan, escrow pihak lain dikembalikan), lalu baris pemain & dompet dihapus.
 * Mengembalikan false jika uid ini tidak dikenal room.
 */
export function deleteBot(core: RoomCore, sql: SqlLike, uid: string, now: number, reset: () => void): boolean {
  const wasBot = removeBot(core, sql, uid, now);
  if (!core.playerRow(uid)) return wasBot;
  reset();
  sql.exec('DELETE FROM players WHERE uid = ?', uid);
  sql.exec('DELETE FROM wallets WHERE uid = ?', uid);
  sql.exec('DELETE FROM bans WHERE uid = ?', uid);
  sql.exec('INSERT INTO audit_log (at, uid, action) VALUES (?, ?, ?)', now, uid, 'bot_delete');
  core.refreshAll();
  return true;
}

/** Jeda atau lanjutkan bot. Bot yang dijeda langsung keluar; dilanjutkan → masuk lagi di sesi jadwalnya. */
export function setBotPaused(core: RoomCore, sql: SqlLike, uid: string, paused: boolean, now: number): boolean {
  const row = sql.exec<BotRow>('SELECT * FROM bots WHERE uid = ?', uid).toArray()[0];
  if (!row) return false;
  if (paused) endSession(core, sql, row);
  sql.exec('UPDATE bots SET paused = ?, next_tick = 0 WHERE uid = ?', paused ? 1 : 0, uid);
  sql.exec('INSERT INTO audit_log (at, uid, action) VALUES (?, ?, ?)', now, uid, paused ? 'bot_pause' : 'bot_resume');
  return true;
}

/** Ubah persona bot (admin). Berlaku mulai tick berikutnya; jadwal sesi dihitung ulang dari persona baru. */
export function updateBotPersona(sql: SqlLike, uid: string, patch: Record<string, unknown>, now: number): { ok: true; persona: BotPersona } | { ok: false; code: 'not_found' | 'bad_request'; field?: string } {
  const row = sql.exec<BotRow>('SELECT * FROM bots WHERE uid = ?', uid).toArray()[0];
  if (!row) return { ok: false, code: 'not_found' };
  const res = applyPersonaPatch(parsePersona(row.persona_json), patch);
  if (!res.ok) return { ok: false, code: 'bad_request', field: res.field };
  sql.exec('UPDATE bots SET persona_json = ? WHERE uid = ?', JSON.stringify(res.persona), uid);
  sql.exec('INSERT INTO audit_log (at, uid, action) VALUES (?, ?, ?)', now, uid, 'bot_persona');
  return { ok: true, persona: res.persona };
}

/** Admin memutus bot (kick tanpa larangan): sesi berjalan berakhir, bot masuk lagi di sesi berikutnya. */
export function kickBot(core: RoomCore, sql: SqlLike, uid: string): boolean {
  const row = sql.exec<BotRow>('SELECT * FROM bots WHERE uid = ?', uid).toArray()[0];
  if (!row) return false;
  endSession(core, sql, row);
  return true;
}

// ---------------------------------------------------------------------------------------- mode terkelola (GBAM)

export type ManagedStart = { ok: true } | { ok: false; code: 'not_in_room' | 'archived' | 'paused' | 'banned' };

/**
 * Buat bot online dengan sesi global yang SUDAH dikunci di registry. Idempotent untuk sesi yang sama.
 * `hardEnd` = room memutus sendiri bila scheduler tidak mengakhiri sesi sampai waktu ini.
 */
export function startManagedSession(core: RoomCore, sql: SqlLike, uid: string, sessionId: string, hardEnd: number, now: number): ManagedStart {
  const row = sql.exec<BotRow>('SELECT * FROM bots WHERE uid = ?', uid).toArray()[0];
  if (!row) return { ok: false, code: 'not_in_room' };
  if (core.isArchived()) return { ok: false, code: 'archived' };
  if (row.paused) return { ok: false, code: 'paused' };
  if (core.banOf(uid)) return { ok: false, code: 'banned' };
  if (row.session_end > 0 && row.global_session === sessionId) {
    sql.exec('UPDATE bots SET session_end = ? WHERE uid = ?', hardEnd, uid);
    return { ok: true };
  }
  // Sisa sesi lain (tidak mungkin sah: registry hanya mengizinkan satu sesi per bot) → keluar dulu.
  if (row.session_end > 0) endSession(core, sql, row);
  sql.exec('UPDATE bots SET global_session = ? WHERE uid = ?', sessionId, uid);
  row.global_session = sessionId;
  startSession(core, sql, row, hardEnd, now);
  return { ok: true };
}

/**
 * Buat bot offline bila sesinya `sessionId` (`'*'` = sesi apa pun) dan lepaskan sesi global dari room (pemanggil yang
 * melepas / mengalihkan kunci di registry). Mengembalikan true bila sesi itu memang ada di room ini.
 */
export function endManagedSession(core: RoomCore, sql: SqlLike, uid: string, sessionId: string): boolean {
  const row = sql.exec<BotRow>('SELECT * FROM bots WHERE uid = ?', uid).toArray()[0];
  if (!row) return false;
  const match = sessionId === '*' || row.global_session === sessionId;
  if (!match) return false;
  const had = row.session_end > 0 || row.global_session != null;
  endSession(core, sql, row);
  sql.exec('UPDATE bots SET global_session = NULL WHERE uid = ?', uid);
  return had;
}

export function extendManagedSession(sql: SqlLike, uid: string, sessionId: string, hardEnd: number): boolean {
  return sql.exec('UPDATE bots SET session_end = ? WHERE uid = ? AND global_session = ? AND session_end > 0', hardEnd, uid, sessionId).rowsWritten > 0;
}

/** Sesi yang sudah berakhir di room tetapi belum dilepas di registry. */
export function managedOutbox(sql: SqlLike): { uid: string; sessionId: string }[] {
  return sql.exec<{ uid: string; global_session: string }>('SELECT uid, global_session FROM bots WHERE global_session IS NOT NULL AND session_end = 0').toArray().map((r) => ({ uid: r.uid, sessionId: r.global_session }));
}

export function clearManagedSession(sql: SqlLike, uid: string, sessionId: string): void {
  sql.exec('UPDATE bots SET global_session = NULL WHERE uid = ? AND global_session = ? AND session_end = 0', uid, sessionId);
}

/** Bot yang online atau masih memegang sesi global (untuk rekonsiliasi & perpanjangan lease). */
export function managedSessions(sql: SqlLike, now: number): { uid: string; sessionId: string | null; online: boolean }[] {
  return sql
    .exec<{ uid: string; global_session: string | null; session_end: number }>('SELECT uid, global_session, session_end FROM bots WHERE session_end > 0 OR global_session IS NOT NULL')
    .toArray()
    .map((r) => ({ uid: r.uid, sessionId: r.global_session, online: r.session_end > now }));
}

/** Persona & status jeda satu bot (untuk decision engine). */
export function botInfo(sql: SqlLike, uid: string): { persona: BotPersona; paused: boolean } | null {
  const row = sql.exec<BotRow>('SELECT * FROM bots WHERE uid = ?', uid).toArray()[0];
  return row ? { persona: parsePersona(row.persona_json), paused: row.paused === 1 } : null;
}

/** Sesi global yang dipegang satu bot (sebelum barisnya dihapus admin). */
export function globalSessionOf(sql: SqlLike, uid: string): string | null {
  return sql.exec<{ global_session: string | null }>('SELECT global_session FROM bots WHERE uid = ?', uid).toArray()[0]?.global_session ?? null;
}

/** Apakah room punya bot (untuk memastikan alarm terjadwal). */
export function hasBots(sql: SqlLike): boolean {
  return sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM bots').toArray()[0]!.n > 0;
}

/** Bot yang sedang online pada `now` — dipakai RoomCore untuk presence. */
export function onlineBotStates(sql: SqlLike, now: number): ConnState[] {
  return sql
    .exec<{ state_json: string }>('SELECT state_json FROM bots WHERE session_end > ? AND state_json IS NOT NULL', now)
    .toArray()
    .map((r) => JSON.parse(r.state_json) as ConnState);
}

/** Tambah bot ke room (dipanggil admin). Slot D1 harus sudah dipastikan Worker (LobbyStore.assignBot). */
export function addBot(core: RoomCore, sql: SqlLike, input: { uid: string; username: string; seed: number; startingCapital?: number; template?: string; persona?: Record<string, unknown> }, now: number): BotPersona {
  // Bot dari storage membawa persona lengkap (sudah divalidasi Worker). Template tidak dikenal sudah ditolak Worker;
  // di sini jatuh ke persona dari seed saja.
  const persona = input.persona
    ? normalizePersona({ ...(input.persona as Partial<BotPersona>), seed: input.seed })
    : (personaFromTemplate(input.seed, input.template) ?? personaFromTemplate(input.seed, undefined)!);
  core.registerMember(input.uid, input.username);
  if (input.startingCapital !== undefined) {
    // Modal awal bot ditentukan admin (docs/multiplayer/BOT.md). Selisih dicatat di buku besar seperti tindakan admin lain.
    const gameMs = core.worldNow();
    core.world.ensureWallet(input.uid, now, gameMs);
    const delta = input.startingCapital - core.world.balance(input.uid);
    if (delta > 0) core.world.credit(input.uid, delta, 'admin_capital', 'bot', now, gameMs);
    else if (delta < 0) core.world.charge(input.uid, -delta, 'admin_capital', 'bot', now, gameMs);
  }
  sql.exec(
    'INSERT INTO bots (uid, username, persona_json, state_json, session_end, next_tick) VALUES (?, ?, ?, NULL, 0, 0) ON CONFLICT(uid) DO NOTHING',
    input.uid,
    input.username,
    JSON.stringify(persona),
  );
  sql.exec('INSERT INTO audit_log (at, uid, action) VALUES (?, ?, ?)', now, input.uid, 'bot_add');
  return persona;
}

/** Keluarkan bot dari room: sesi ditutup dan baris bot dihapus. Mengembalikan false jika bukan bot. */
export function removeBot(core: RoomCore, sql: SqlLike, uid: string, now: number): boolean {
  const row = sql.exec<BotRow>('SELECT * FROM bots WHERE uid = ?', uid).toArray()[0];
  if (!row) return false;
  endSession(core, sql, row);
  sql.exec('DELETE FROM bots WHERE uid = ?', uid);
  sql.exec('INSERT INTO audit_log (at, uid, action) VALUES (?, ?, ?)', now, uid, 'bot_remove');
  return true;
}

export interface BotSummary {
  uid: string;
  username: string;
  online: boolean;
  sessionEnd: number;
  favorites: string[];
  sessionsPerDay: number;
  wakeHour: number;
  paused: boolean;
  persona: BotPersona;
  /** Sesi online hari ini (WIB) menurut jadwal persona. */
  schedule: { start: number; end: number }[];
  /** Awal sesi berikutnya (null bila dijeda). */
  nextSession: number | null;
}

/** Daftar bot di room untuk panel admin. */
export function listBots(sql: SqlLike, now: number): BotSummary[] {
  return sql
    .exec<BotRow>('SELECT * FROM bots ORDER BY username')
    .toArray()
    .map((row) => {
      const p = parsePersona(row.persona_json);
      return {
        uid: row.uid,
        username: row.username,
        online: row.session_end > now,
        sessionEnd: row.session_end,
        favorites: p.favorites,
        sessionsPerDay: p.sessionsPerDay,
        wakeHour: p.wakeHour,
        paused: row.paused === 1,
        persona: p,
        schedule: sessionsOn(p, wibDay(now)),
        nextSession: row.paused === 1 ? null : nextSessionStart(p, now),
      };
    });
}
