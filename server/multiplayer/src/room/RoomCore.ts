/**
 * Logika satu room — otoritas tunggal untuk room tersebut.
 *
 * Kelas ini tidak bergantung pada API Cloudflare: Durable Object (RoomDO.ts) hanya meneruskan
 * koneksi WebSocket dan pesan ke sini. Karena itu logikanya bisa diuji dengan SQLite asli.
 *
 * Prinsip hemat kuota:
 * - Tidak ada loop/timer per detik. Room hanya bekerja saat ada pesan atau koneksi baru.
 * - Heartbeat dijawab otomatis oleh Cloudflare (tidak membangunkan room).
 * - Posisi avatar hanya disimpan ke database saat pemain keluar (bukan setiap gerak).
 * - Statistik pemakaian ditulis berkelompok (1 tulisan per ±100 pesan).
 */
import type { EventSource, WorldEvent } from '../../../../src/multiplayer/shared/events/worldEvents';
import { InvestStore, type InvestAct } from './InvestStore';
import { LAND_ACTS, LandStore, type LandAct } from './LandStore';
import { STAFF_ACTS, StaffStore, type StaffAct } from './StaffStore';
import { MP_CONFIG, PLAYER_STATUSES, type PlayerStatus } from '../../../../src/multiplayer/shared/config';
import { MS_PER_GAME_DAY } from '../../../../src/multiplayer/shared/worldClock';
import { CLOSE_CODES, parseClientMessage, type ErrorCode, type EventsMsg, type InvestMsg, type PublicPlayer, type RoomInfo, type ServerMessage } from '../../../../src/multiplayer/shared/protocol';
import { gameMsAt, initialAnchor, type ClockAnchor } from '../../../../src/multiplayer/shared/worldClock';
import type { RoomStorageLike } from '../db/types';
import { migrateRoom } from './schema';
import { onlineBotStates } from './BotRunner';
import { WorldStore, type ActOutcome } from './WorldStore';
import { ProductionStore } from './ProductionStore';
import { MarketStore } from './MarketStore';
import { StallStore, type StallAct } from './StallStore';
import { WORLD_CONFIG } from '../../../../src/multiplayer/shared/world/worldConfig';

/** Data yang menempel di tiap koneksi (bertahan saat room hibernasi, maks 16 KB). */
export interface ConnState {
  connId: string;
  uid: string;
  username: string;
  status: PlayerStatus;
  x: number;
  y: number;
  /** Token bucket pembatas pesan. */
  tokens: number;
  refillAt: number;
  lastMoveAt: number;
  /** Pesan `settle` terakhir (dibatasi, lihat SETTLE_MIN_INTERVAL_MS). */
  lastSettleAt?: number;
  strikes: number;
  /** Angkringan yang sedang dilihat koneksi ini (uid pemilik), untuk kiriman pembaruan. */
  viewing?: string | null;
  /** Panel pasar sedang terbuka → kirim pembaruan `market`. */
  market?: boolean;
  invest?: boolean;
  /** Menu Pegawai sedang terbuka (M14) → kirim pembaruan `staff`. */
  staff?: boolean;
}

/** Koneksi WebSocket yang diabstraksikan (di produksi: WebSocket Durable Object). */
export interface RoomConn {
  send(text: string): void;
  close(code: number, reason: string): void;
  getState(): ConnState | null;
  setState(state: ConnState | null): void;
}

export interface RoomInit {
  id: string;
  name: string;
  capacity: number;
  ownerUid: string;
  ownerName: string;
  timeScale: number;
  /** Modal awal tiap pemain (Rp). Kosong = WORLD_CONFIG.startingCapital. Diatur admin saat membuat room. */
  startingCapital?: number;
}

export interface RoomHooks {
  /** Jumlah pemain online berubah (diteruskan ke daftar room di D1). */
  onOnlineChange?(online: number): void;
}

export interface PlayerRow {
  uid: string;
  username: string;
  joined_at: number;
  last_seen_at: number;
  status: string;
  pos_x: number;
  pos_y: number;
  visits: number;
}

const MAX_STRIKES = 20;
const USAGE_FLUSH_EVERY = 100;
/** Titik muncul avatar baru: menyebar di sekitar tengah dunia. */
function spawnPoint(uid: string): { x: number; y: number } {
  let h = 0;
  for (let i = 0; i < uid.length; i++) h = (h * 31 + uid.charCodeAt(i)) >>> 0;
  const { width, height } = MP_CONFIG.world;
  return { x: width / 2 - 4 + (h % 9), y: height / 2 - 4 + ((h >>> 8) % 9) };
}

function utcDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

const INVEST_ACTS = new Set<string>(['offerShares', 'cancelShareOffer', 'buyShares', 'createGroup', 'joinGroup', 'leaveGroup', 'groupDeposit', 'groupDistribute', 'groupKick']);

export class RoomCore {
  private readonly usedNonces = new Map<string, number>();
  private usage = { wsIn: 0, wsOut: 0, connects: 0, rejected: 0 };
  /** Dunia produksi bersama & dompet (M2). */
  readonly world: WorldStore;
  /** Angkringan pribadi (M3). */
  readonly stalls: StallStore;
  readonly production: ProductionStore;
  readonly market: MarketStore;
  readonly invest: InvestStore;
  /** Pasar lahan (M13). */
  readonly land: LandStore;
  /** Pegawai (M14). */
  readonly staff: StaffStore;

  constructor(
    private readonly storage: RoomStorageLike,
    private readonly conns: () => RoomConn[],
    private readonly now: () => number = Date.now,
    private readonly hooks: RoomHooks = {},
    private readonly newId: () => string = () => crypto.randomUUID(),
  ) {
    this.world = new WorldStore(storage, (uid) => this.usernameOf(uid), newId, () => this.startingCapital());
    this.stalls = new StallStore(storage, this.world, (uid) => this.usernameOf(uid));
    this.production = new ProductionStore(storage, this.world);
    this.stalls.pantry = this.production;
    this.market = new MarketStore(storage, this.world, this.production, (uid) => this.usernameOf(uid));
    this.land = new LandStore(storage, this.world, this.production, (uid) => this.usernameOf(uid));
    this.production.listed = (plotId) => this.land.listed(plotId);
    this.world.forSaleOf = (plotId) => this.land.forSale(plotId);
    this.invest = new InvestStore(storage, this.world, (uid) => this.usernameOf(uid), (uid) => !!this.storage.sql.exec('SELECT 1 FROM stalls WHERE uid = ?', uid).toArray().length);
    const src = () => this.eventSource();
    this.stalls.eventSeed = src;
    this.production.eventSeed = src;
    this.staff = new StaffStore(storage, this.world, () => this.meta('room_id') ?? '');
    this.production.afterOwnerSettle = (uid, now, gameMs) => this.staff.settle(uid, now, gameMs);
    // Gaji (status mogok/aktif) dihitung sebelum penjualan; Asisten Angkringan bekerja di dalam penjualan (M15).
    this.stalls.beforeSettle = (uid, now, gameMs) => {
      // Asisten Angkringan memakai gudang → hasil produksi dihitung dulu sampai sekarang (juga membayar gaji).
      if (this.staff.working(uid, 'stall') || this.staff.working(uid, 'production')) this.production.settle(uid, now, gameMs);
      else this.staff.settle(uid, now, gameMs);
    };
    this.stalls.autoCook = this.staff;
    this.staff.menuOf = (uid, gameMs) => this.stalls.assistantMenu(uid, gameMs);
    this.staff.promoStatsOf = (uid, gameMs) => this.stalls.promoStats(uid, gameMs);
    this.stalls.promoBonus = (uid) => this.staff.promoBonus(uid);
    this.production.assistant = this.staff.production;
    this.staff.productionOf = (uid, gameMs) => this.production.assistContext(uid, gameMs);
    this.stalls.afterSettle = (uid, now, gameMs) => this.invest.payDividends(uid, now, gameMs);
    this.storage.transactionSync(() => {
      migrateRoom(this.storage.sql);
      this.world.ensurePlots();
    });
  }

  /** Modal awal pemain di room ini. */
  startingCapital(): number {
    // meta kosong (room lama / tidak diatur admin) → modal standar. Number(null) = 0, jadi cek dulu.
    const stored = this.meta('starting_capital');
    if (stored === null || stored === undefined || stored === '') return WORLD_CONFIG.startingCapital;
    const raw = Number(stored);
    return Number.isInteger(raw) && raw >= 0 ? raw : WORLD_CONFIG.startingCapital;
  }

  usernameOf(uid: string): string {
    return this.storage.sql.exec<{ username: string }>('SELECT username FROM players WHERE uid = ?', uid).toArray()[0]?.username ?? '?';
  }

  private sendWorld(conn: RoomConn, uid: string): void {
    // Hitung produksi/pajak semua pemilik yang sudah lewat agar snapshot (dan bangunan publik) terbaru.
    const traded = this.market.settleNow(this.now(), this.worldNow());
    const changed = this.production.settleAll(this.now(), this.worldNow());
    for (const u of traded) if (u !== uid) this.pushInv(u);
    if (traded.size) this.pushMarketAll();
    for (const b of changed.buildings) this.broadcast({ t: 'building', building: b }, conn.getState()?.connId);
    for (const u of changed.walletsChanged) if (u !== uid) this.pushWallet(u);
    this.send(conn, { t: 'world', layoutVersion: WORLD_CONFIG.layoutVersion, plots: this.world.plots(), buildings: this.world.buildings(), wallet: this.world.balance(uid) });
  }

  // ---------------------------------------------------------------------------
  // Identitas room & jam
  // ---------------------------------------------------------------------------

  meta(key: string): string | null {
    return this.storage.sql.exec<{ value: string }>('SELECT value FROM meta WHERE key = ?', key).toArray()[0]?.value ?? null;
  }

  setMeta(key: string, value: string): void {
    this.storage.sql.exec('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
  }

  isInitialized(): boolean {
    return this.meta('room_id') !== null;
  }

  /** Dipanggil Worker sekali saat room dibuat. Aman dipanggil ulang (tidak mengubah apa pun). */
  init(info: RoomInit): { created: boolean } {
    return this.storage.transactionSync(() => {
      if (this.isInitialized()) return { created: false };
      const now = this.now();
      this.setMeta('room_id', info.id);
      this.setMeta('name', info.name);
      this.setMeta('capacity', String(info.capacity));
      this.setMeta('owner_uid', info.ownerUid);
      this.setMeta('created_at', String(now));
      if (info.startingCapital !== undefined) this.setMeta('starting_capital', String(Math.max(0, Math.floor(info.startingCapital))));
      this.setMeta('clock', JSON.stringify(initialAnchor(now, info.timeScale)));
      this.storage.sql.exec('INSERT INTO audit_log (at, uid, action, detail) VALUES (?, ?, ?, ?)', now, info.ownerUid, 'room_init', JSON.stringify({ capacity: info.capacity, scale: info.timeScale }));
      const spawn = spawnPoint(info.ownerUid);
      this.storage.sql.exec(
        "INSERT INTO players (uid, username, joined_at, last_seen_at, status, pos_x, pos_y, visits) VALUES (?, ?, ?, ?, 'idle', ?, ?, 0) ON CONFLICT(uid) DO NOTHING",
        info.ownerUid,
        info.ownerName,
        now,
        now,
        spawn.x,
        spawn.y,
      );
      const g0 = gameMsAt(initialAnchor(now, info.timeScale), now);
      this.world.ensureWallet(info.ownerUid, now, g0);
      this.stalls.ensureStall(info.ownerUid, now, g0);
      return { created: true };
    });
  }

  roomInfo(): RoomInfo {
    return {
      id: this.meta('room_id') ?? '',
      name: this.meta('name') ?? '',
      capacity: Number(this.meta('capacity') ?? MP_CONFIG.room.maxCapacity),
      ownerUid: this.meta('owner_uid') ?? '',
    };
  }

  clock(): ClockAnchor {
    const raw = this.meta('clock');
    return raw ? (JSON.parse(raw) as ClockAnchor) : initialAnchor(0);
  }

  /** Waktu dunia sekarang (ms game) menurut jam server. */
  worldNow(): number {
    return gameMsAt(this.clock(), this.now());
  }

  // ---------------------------------------------------------------------------
  // Koneksi
  // ---------------------------------------------------------------------------

  private liveStates(exceptConnId?: string): ConnState[] {
    const out: ConnState[] = [];
    for (const c of this.conns()) {
      const s = c.getState();
      if (s && s.connId !== exceptConnId) out.push(s);
    }
    // Bot yang sedang dalam sesi online (tanpa soket) juga dihitung sebagai online.
    for (const s of onlineBotStates(this.storage.sql, this.now())) if (s.connId !== exceptConnId) out.push(s);
    return out;
  }

  onlineCount(exceptConnId?: string): number {
    return new Set(this.liveStates(exceptConnId).map((s) => s.uid)).size;
  }

  private send(conn: RoomConn, msg: ServerMessage): void {
    try {
      conn.send(JSON.stringify(msg));
      this.usage.wsOut++;
    } catch {
      /* koneksi sudah tertutup */
    }
  }

  private broadcast(msg: ServerMessage, exceptConnId?: string): void {
    const text = JSON.stringify(msg);
    for (const c of this.conns()) {
      const s = c.getState();
      if (!s || s.connId === exceptConnId) continue;
      try {
        c.send(text);
        this.usage.wsOut++;
      } catch {
        /* abaikan */
      }
    }
  }

  private toPublic(row: PlayerRow, live: ConnState | undefined): PublicPlayer {
    return {
      uid: row.uid,
      username: row.username,
      online: Boolean(live),
      status: live?.status ?? ((PLAYER_STATUSES as readonly string[]).includes(row.status) ? (row.status as PlayerStatus) : 'idle'),
      x: live?.x ?? row.pos_x,
      y: live?.y ?? row.pos_y,
      joinedAt: row.joined_at,
      lastSeenAt: live ? this.now() : row.last_seen_at,
    };
  }

  /** Semua pemain room (online & offline) — maksimal 25 baris. */
  players(): PublicPlayer[] {
    const live = new Map(this.liveStates().map((s) => [s.uid, s] as const));
    return this.storage.sql
      .exec<PlayerRow>('SELECT * FROM players ORDER BY joined_at LIMIT 64')
      .toArray()
      .map((row) => this.toPublic(row, live.get(row.uid)));
  }

  playerRow(uid: string): PlayerRow | undefined {
    return this.storage.sql.exec<PlayerRow>('SELECT * FROM players WHERE uid = ?', uid).toArray()[0];
  }

  private publicOf(uid: string): PublicPlayer | null {
    const row = this.playerRow(uid);
    if (!row) return null;
    const live = this.liveStates().find((s) => s.uid === uid);
    return this.toPublic(row, live);
  }

  /**
   * Catat anggota baru (dipanggil Worker saat pemain bergabung lewat lobby), walaupun pemain itu
   * belum pernah membuka room. Idempotent. Jika gagal, `accept` tetap membuat datanya saat masuk.
   */
  registerMember(uid: string, username: string): { created: boolean } {
    if (!this.isInitialized()) return { created: false };
    if (this.playerRow(uid)) return { created: false };
    const now = this.now();
    const spawn = spawnPoint(uid);
    this.storage.transactionSync(() => {
      this.storage.sql.exec(
        "INSERT INTO players (uid, username, joined_at, last_seen_at, status, pos_x, pos_y, visits) VALUES (?, ?, ?, ?, 'idle', ?, ?, 0) ON CONFLICT(uid) DO NOTHING",
        uid,
        username,
        now,
        now,
        spawn.x,
        spawn.y,
      );
      this.storage.sql.exec('INSERT INTO audit_log (at, uid, action) VALUES (?, ?, ?)', now, uid, 'member_registered');
      this.world.ensureWallet(uid, now, this.worldNow());
      this.stalls.ensureStall(uid, now, this.worldNow());
    });
    const me = this.publicOf(uid);
    if (me) this.broadcast({ t: 'player', player: me });
    return { created: true };
  }

  // ---------------------------------------------------------------------------
  // Admin: arsip & larangan
  // ---------------------------------------------------------------------------

  isArchived(): boolean {
    return this.meta('archived') === '1';
  }

  /** Larangan yang masih berlaku untuk uid ini (yang sudah lewat waktunya dianggap tidak ada). */
  banOf(uid: string): { until: number | null; reason: string | null; by: string; at: number } | null {
    const row = this.storage.sql.exec<{ until_ms: number | null; reason: string | null; by_uid: string; at: number }>('SELECT until_ms, reason, by_uid, at FROM bans WHERE uid = ?', uid).toArray()[0];
    if (!row || (row.until_ms !== null && row.until_ms <= this.now())) return null;
    return { until: row.until_ms, reason: row.reason, by: row.by_uid, at: row.at };
  }

  /**
   * Putus koneksi pemain (uid) atau semua pemain (null) atas perintah admin. Posisi disimpan & pemain
   * diumumkan offline lebih dulu, lalu client diberi tahu alasannya (client tidak menyambung ulang).
   */
  disconnect(uid: string | null, code: 'kicked' | 'banned' | 'room_closed', message: string): number {
    let n = 0;
    for (const c of this.conns()) {
      const s = c.getState();
      if (!s || (uid !== null && s.uid !== uid)) continue;
      this.send(c, { t: 'error', code, message });
      this.closed(c);
      c.setState(null);
      try {
        c.close(CLOSE_CODES.admin, code);
      } catch {
        /* sudah tertutup; client menutup sendiri setelah pesan error */
      }
      n++;
    }
    return n;
  }

  /** Kirim ulang snapshot dunia, gudang & saldo ke semua koneksi (setelah admin mengubah data). */
  /**
   * Pemangkasan data lama (M10) — paling sering sekali per 24 jam nyata, saat ada pemain masuk:
   * - processed_actions > 30 hari nyata (ID aksi hanya perlu diingat selama klien mungkin mengirim ulang),
   * - ringkasan harian angkringan/gudang & bagi hasil > 30 hari game.
   * Ledger & audit_log TIDAK dipangkas (bukti keuangan).
   */
  pruneOld(now: number): void {
    const last = Number(this.meta('pruned_at') ?? 0);
    if (now - last < 24 * 3600_000) return;
    const DAY = 24 * 3600_000;
    const gameDay = Math.floor(this.worldNow() / MS_PER_GAME_DAY) + 1;
    const keepFrom = gameDay - 30;
    const sql = this.storage.sql;
    sql.exec('DELETE FROM processed_actions WHERE at < ?', now - 30 * DAY);
    sql.exec('DELETE FROM stall_days WHERE game_day < ?', keepFrom);
    sql.exec('DELETE FROM owner_days WHERE game_day < ?', keepFrom);
    sql.exec('DELETE FROM dividends WHERE game_day < ?', keepFrom);
    this.setMeta('pruned_at', String(now));
  }

  private eventCache: EventSource | null = null;

  /** Sumber event room: jadwal otomatis (ID room) + event admin. Disimpan di memori sampai admin mengubahnya. */
  eventSource(): EventSource {
    if (!this.eventCache) {
      const custom = this.storage.sql
        .exec<{ id: string; kind: string; item: string | null; location: string | null; start_ms: number; end_ms: number }>('SELECT * FROM admin_events ORDER BY start_ms')
        .toArray()
        .map((r) => ({ id: r.id, kind: r.kind as WorldEvent['kind'], admin: true, startMs: r.start_ms, endMs: r.end_ms, ...(r.item ? { item: r.item } : {}), ...(r.location ? { location: r.location } : {}) }));
      this.eventCache = { seed: this.meta('room_id') ?? '', auto: this.meta('auto_events') !== '0', custom };
    }
    return this.eventCache;
  }

  eventsMsg(): EventsMsg {
    const s = this.eventSource();
    return { t: 'events', auto: s.auto, custom: [...s.custom] };
  }

  /** Admin mengubah event → buang cache & kirim ke semua pemain online. */
  eventsChanged(): void {
    this.eventCache = null;
    this.broadcast(this.eventsMsg());
  }

  refreshAll(touched: readonly string[] = []): void {
    const gameMs = this.worldNow();
    for (const c of this.conns()) {
      const s = c.getState();
      if (!s) continue;
      this.send(c, { t: 'world', layoutVersion: WORLD_CONFIG.layoutVersion, plots: this.world.plots(), buildings: this.world.buildings(), wallet: this.world.balance(s.uid) });
      this.send(c, this.production.view(s.uid, gameMs));
    }
    for (const u of touched) this.pushStall(u);
    this.pushMarketAll();
  }

  /**
   * Pemeriksaan sebelum WebSocket diterima: tiket belum pernah dipakai, room ada & tidak diarsipkan,
   * pemain tidak dilarang. Mencatat nonce tiket agar tidak bisa dipakai ulang. Ditolak → Worker membalas HTTP 403.
   */
  admit(nonce: string, uid?: string): 'ok' | 'ticket_reused' | 'room_missing' | 'room_closed' | 'banned' {
    const now = this.now();
    for (const [n, exp] of this.usedNonces) if (exp < now) this.usedNonces.delete(n);
    if (!this.isInitialized()) {
      this.usage.rejected++;
      return 'room_missing';
    }
    if (this.isArchived()) {
      this.usage.rejected++;
      return 'room_closed';
    }
    if (uid !== undefined && this.banOf(uid)) {
      this.usage.rejected++;
      return 'banned';
    }
    if (this.usedNonces.has(nonce)) {
      this.usage.rejected++;
      return 'ticket_reused';
    }
    this.usedNonces.set(nonce, now + MP_CONFIG.net.ticketTtlSeconds * 1000 + 5000);
    return 'ok';
  }

  /**
   * Pemain masuk lewat tiket yang sudah diverifikasi Worker dan lolos `admit`.
   * Koneksi lama akun yang sama (tab/perangkat lain) ditutup — satu akun satu kehadiran.
   */
  accept(conn: RoomConn, who: { uid: string; username: string }): void {
    const now = this.now();
    const connId = this.newId();
    for (const other of this.conns()) {
      const s = other.getState();
      if (s && s.uid === who.uid) {
        this.send(other, { t: 'error', code: 'replaced', message: 'Akun ini masuk dari tempat lain.' });
        // Lepas identitas: koneksi lama tidak dihitung lagi. Client menutup sendiri setelah pesan
        // "replaced"; jika tidak, pesan berikutnya darinya membuat server menutupnya (lihat message()).
        // (Menutup soket lain dari dalam fetch() tidak andal di runtime lokal, jadi tidak dilakukan di sini.)
        other.setState(null);
      }
    }

    const existing = this.playerRow(who.uid);
    const firstVisit = !existing || existing.visits === 0;
    const spawn = existing ? { x: existing.pos_x, y: existing.pos_y } : spawnPoint(who.uid);
    this.storage.transactionSync(() => {
      if (existing) {
        this.storage.sql.exec('UPDATE players SET username = ?, last_seen_at = ?, visits = visits + 1 WHERE uid = ?', who.username, now, who.uid);
      } else {
        this.storage.sql.exec(
          "INSERT INTO players (uid, username, joined_at, last_seen_at, status, pos_x, pos_y, visits) VALUES (?, ?, ?, ?, 'idle', ?, ?, 1)",
          who.uid,
          who.username,
          now,
          now,
          spawn.x,
          spawn.y,
        );
        this.storage.sql.exec('INSERT INTO audit_log (at, uid, action) VALUES (?, ?, ?)', now, who.uid, 'player_first_join');
      }
      this.world.ensureWallet(who.uid, now, this.worldNow());
      this.pruneOld(now);
      // Hitung penjualan angkringan selama pemain offline sebelum saldo dikirim.
      this.stalls.settle(who.uid, now, this.worldNow());
    });

    const state: ConnState = {
      connId,
      uid: who.uid,
      username: who.username,
      status: existing && (PLAYER_STATUSES as readonly string[]).includes(existing.status) ? (existing.status as PlayerStatus) : 'idle',
      x: spawn.x,
      y: spawn.y,
      tokens: MP_CONFIG.net.rateLimitBurst,
      refillAt: now,
      lastMoveAt: 0,
      strikes: 0,
    };
    conn.setState(state);
    this.usage.connects++;

    this.send(conn, {
      t: 'welcome',
      protocol: MP_CONFIG.protocolVersion,
      you: who.uid,
      room: this.roomInfo(),
      clock: this.clock(),
      serverNow: now,
      players: this.players(),
      firstVisit,
    });
    this.sendWorld(conn, who.uid);
    this.send(conn, this.eventsMsg());
    this.send(conn, this.production.view(who.uid, this.worldNow()));
    const me = this.publicOf(who.uid);
    if (me) this.broadcast({ t: 'player', player: me }, connId);
    this.hooks.onOnlineChange?.(this.onlineCount());
  }

  /** Token bucket: true jika pesan boleh diproses. */
  private allow(state: ConnState, now: number): boolean {
    const { rateLimitPerSecond, rateLimitBurst } = MP_CONFIG.net;
    const elapsed = Math.max(0, now - state.refillAt) / 1000;
    state.tokens = Math.min(rateLimitBurst, state.tokens + elapsed * rateLimitPerSecond);
    state.refillAt = now;
    if (state.tokens < 1) return false;
    state.tokens -= 1;
    return true;
  }

  private reject(conn: RoomConn, state: ConnState, code: ErrorCode, message: string): void {
    state.strikes++;
    this.usage.rejected++;
    conn.setState(state);
    if (state.strikes >= MAX_STRIKES) {
      conn.close(CLOSE_CODES.abuse, 'abuse');
      return;
    }
    this.send(conn, { t: 'error', code, message });
  }

  message(conn: RoomConn, raw: string | ArrayBuffer): void {
    const state = conn.getState();
    if (!state) {
      conn.close(CLOSE_CODES.replaced, 'replaced');
      return;
    }
    this.usage.wsIn++;
    const now = this.now();
    if (!this.allow(state, now)) {
      this.reject(conn, state, 'rate_limited', 'Terlalu banyak pesan.');
      this.maybeFlushUsage();
      return;
    }
    const parsed = parseClientMessage(raw);
    if (!parsed.ok) {
      this.reject(conn, state, parsed.error === 'too_large' ? 'too_large' : 'bad_message', parsed.error);
      this.maybeFlushUsage();
      return;
    }
    const msg = parsed.value;
    switch (msg.t) {
      case 'ping':
        conn.setState(state);
        this.send(conn, { t: 'pong', c: msg.c, s: now });
        break;
      case 'status':
        if (state.status !== msg.status) {
          state.status = msg.status;
          conn.setState(state);
          const me = this.publicOf(state.uid);
          if (me) this.broadcast({ t: 'player', player: me });
        } else conn.setState(state);
        break;
      case 'move':
        if (now - state.lastMoveAt < MP_CONFIG.net.moveMinIntervalMs) {
          conn.setState(state);
          break; // terlalu sering → abaikan diam-diam (client berikutnya akan mengirim titik terbaru)
        }
        state.lastMoveAt = now;
        state.x = msg.x;
        state.y = msg.y;
        conn.setState(state);
        {
          const me = this.publicOf(state.uid);
          if (me) this.broadcast({ t: 'player', player: me }, state.connId);
        }
        break;
      case 'settle': {
        // Dibatasi: satu kali per 10 detik nyata per koneksi (jam game = 37,5 detik).
        if (now - (state.lastSettleAt ?? 0) < 10_000) break;
        state.lastSettleAt = now;
        conn.setState(state);
        const gameMs = this.worldNow();
        const before = this.world.balance(state.uid);
        for (const b of this.production.settleNow(state.uid, now, gameMs)) this.broadcast({ t: 'building', building: b });
        this.pushInv(state.uid);
        if (this.world.balance(state.uid) !== before) this.pushWallet(state.uid);
        else this.pushStaff(state.uid);
        break;
      }
      case 'resync':
        conn.setState(state);
        this.send(conn, {
          t: 'welcome',
          protocol: MP_CONFIG.protocolVersion,
          you: state.uid,
          room: this.roomInfo(),
          clock: this.clock(),
          serverNow: now,
          players: this.players(),
          firstVisit: false,
        });
        this.sendWorld(conn, state.uid);
        this.send(conn, this.eventsMsg());
        this.send(conn, this.production.view(state.uid, this.worldNow()));
        break;
      case 'market': {
        state.market = msg.open;
        conn.setState(state);
        if (!msg.open) break;
        const touched = this.market.settleNow(now, this.worldNow());
        this.production.settleNow(state.uid, now, this.worldNow());
        for (const u of touched) {
          this.pushWallet(u);
          this.pushInv(u);
        }
        this.send(conn, this.market.view(state.uid, this.worldNow()));
        this.pushInv(state.uid);
        break;
      }
      case 'rank': {
        // Hitung dulu angkringan yang sedang online agar peringkat tidak tertinggal jauh (yang offline dihitung saat dibuka).
        for (const u of new Set(this.liveStates().map((x) => x.uid))) {
          this.stalls.settleNow(u, now, this.worldNow());
          this.pushWallet(u);
        }
        this.send(conn, this.stalls.ranking(this.worldNow()));
        break;
      }
      case 'staff': {
        state.staff = msg.open;
        conn.setState(state);
        if (!msg.open) break;
        const gameMs = this.worldNow();
        const before = this.world.balance(state.uid);
        // M17: kerja Asisten Produksi (jeda/lanjut bangunan) terlihat di peta.
        for (const b of this.production.settleNow(state.uid, now, gameMs)) this.broadcast({ t: 'building', building: b });
        this.storage.transactionSync(() => {
          this.world.ensureWallet(state.uid, now, gameMs);
          // Penjualan + kerja Asisten Angkringan + gaji sampai sekarang (stok menu di layar pengaturan terkini).
          this.stalls.settle(state.uid, now, gameMs);
        });
        this.send(conn, this.staff.view(state.uid, gameMs));
        this.pushStall(state.uid);
        if (this.world.balance(state.uid) !== before) this.pushWallet(state.uid);
        break;
      }
      case 'invest': {
        state.invest = msg.open;
        conn.setState(state);
        if (!msg.open) break;
        this.settleInvestFor(state.uid, now);
        this.send(conn, this.investView(state.uid));
        break;
      }
      case 'stall': {
        state.viewing = msg.uid;
        conn.setState(state);
        if (msg.uid === null) break;
        if (!this.playerRow(msg.uid)) {
          this.send(conn, { t: 'error', code: 'bad_message', message: 'stall_missing' });
          break;
        }
        this.stalls.settleNow(msg.uid, now, this.worldNow());
        const view = this.stalls.view(msg.uid, state.uid, this.worldNow());
        if (view) this.send(conn, view);
        this.pushWallet(msg.uid);
        break;
      }
      case 'act': {
        conn.setState(state);
        let out: ActOutcome;
        if (msg.a === 'buyPlot' || msg.a === 'build') out = this.world.act(state.uid, msg, now, this.worldNow());
        else if (msg.a === 'buyGoods' || msg.a === 'sellGoods' || msg.a === 'toggleBuilding' || msg.a === 'upgradeBuilding' || msg.a === 'demolish') out = this.production.act(state.uid, msg, now, this.worldNow());
        else if (msg.a === 'listGoods' || msg.a === 'cancelListing' || msg.a === 'buyListing' || msg.a === 'offerContract' || msg.a === 'acceptContract' || msg.a === 'cancelContract') {
          const m = this.market.act(state.uid, msg, now, this.worldNow());
          out = m;
          if (m.ok && !m.replay) {
            // Saldo semua pihak (termasuk pengirim: mis. refund escrow) & gudang pihak lain.
            for (const u of m.touched ?? []) {
              this.pushWallet(u);
              if (u !== state.uid) this.pushInv(u);
            }
            this.pushMarketAll();
          }
        }
        else if (STAFF_ACTS.has(msg.a)) {
          // Produksi & angkringan dihitung dulu sampai sekarang dengan pengaturan/status lama, agar perubahan pegawai
          // (rekrut, jeda, berhentikan, pengaturan) hanya berlaku mulai saat ini — tidak mundur ke masa yang sudah lewat.
          const gameMs = this.worldNow();
          for (const b of this.production.settleNow(state.uid, now, gameMs)) this.broadcast({ t: 'building', building: b });
          this.stalls.settleNow(state.uid, now, gameMs);
          out = this.staff.act(state.uid, msg as StaffAct, now, gameMs);
          if (out.ok && !out.replay) this.pushStaff(state.uid);
        }
        else if (LAND_ACTS.has(msg.a)) {
          const l = this.land.act(state.uid, msg as LandAct, now, this.worldNow());
          out = l;
          if (l.ok && !l.replay) {
            for (const u of l.touched ?? []) this.pushInv(u);
            this.pushInvestAll();
          }
        }
        else if (INVEST_ACTS.has(msg.a)) {
          out = this.invest.act(state.uid, msg as InvestAct, now, this.worldNow(), (stall) => this.stalls.settle(stall, now, this.worldNow()));
          if (out.ok && !out.replay) {
            for (const u of this.invest.drainTouched()) if (u !== state.uid || out.wallet === undefined) this.pushWallet(u);
            this.pushInvestAll();
          } else this.invest.drainTouched();
        }
        else {
          // Masak memakai gudang → hitung produksi yang sudah lewat dulu.
          for (const b of this.production.settleNow(state.uid, now, this.worldNow())) this.broadcast({ t: 'building', building: b });
          out = this.stalls.act(state.uid, msg as StallAct, now, this.worldNow());
        }
        this.send(conn, { t: 'result', id: msg.id, ok: out.ok, ...(out.code ? { code: out.code } : {}), ...(out.replay ? { replay: true } : {}) });
        if (out.wallet !== undefined) this.send(conn, { t: 'wallet', balance: out.wallet });
        // Saldo bisa sudah berkurang diam-diam (sewa, pajak, biaya produksi yang dihitung server) → kirim saldo
        // sebenarnya agar tampilan tidak menyesatkan saat server menolak karena saldo kurang.
        else if (out.code === 'insufficient_funds') this.pushWallet(state.uid);
        if (out.plot) this.broadcast({ t: 'plot', plot: out.plot });
        if (out.building) this.broadcast({ t: 'building', building: out.building });
        for (const b of out.buildings ?? []) this.broadcast({ t: 'building', building: b });
        if (out.gone && !out.replay) this.broadcast({ t: 'buildingGone', plotId: out.gone.plotId, buildingId: out.gone.buildingId });
        if (out.stallOf) this.pushStall(out.stallOf);
        if (out.invOf) this.pushInv(out.invOf);
        if (out.ok && !out.replay) {
          for (const u of out.walletOf ?? []) this.pushWallet(u);
          for (const u of out.stallsOf ?? []) this.pushStall(u);
          // Gudang/saldo pihak yang terlibat berubah → bangunan yang berhenti (gudang penuh, bahan/saldo kurang) lanjut otomatis.
          const affected = new Set<string>([state.uid, ...(out.walletOf ?? []), ...((out as { touched?: string[] }).touched ?? [])]);
          for (const u of affected)
            for (const b of this.production.resumeNow(u, now, this.worldNow())) this.broadcast({ t: 'building', building: b });
        }
        break;
      }
    }
    this.maybeFlushUsage();
  }

  /** Kirim tampilan angkringan terbaru ke semua koneksi yang sedang melihatnya (pemilik & pengunjung). */
  private pushStall(ownerUid: string): void {
    const gameMs = this.worldNow();
    for (const c of this.conns()) {
      const s = c.getState();
      if (!s || s.viewing !== ownerUid) continue;
      const view = this.stalls.view(ownerUid, s.uid, gameMs);
      if (view) this.send(c, view);
    }
  }

  /** Settle angkringan yang relevan untuk panel Investasi (bagi hasil yang sudah jatuh tempo ikut dibayar). */
  private settleInvestFor(uid: string, now: number): void {
    const gameMs = this.worldNow();
    const stalls = new Set<string>([uid]);
    const holders = [uid];
    const g = this.invest.groupOf(uid);
    if (g) holders.push(g.id);
    for (const h of holders)
      for (const r of this.storage.sql.exec<{ stall_uid: string }>('SELECT stall_uid FROM stall_shares WHERE holder = ?', h).toArray()) stalls.add(r.stall_uid);
    for (const s of stalls) if (this.playerRow(s)) this.stalls.settleNow(s, now, gameMs);
    for (const u of this.invest.drainTouched()) this.pushWallet(u);
  }

  /** Investasi → ke setiap koneksi yang panel Investasinya terbuka. */
  /** Panel Investasi = saham & kelompok (M7) + pasar lahan (M13). */
  private investView(uid: string): InvestMsg {
    return { ...this.invest.view(uid), land: this.land.view(uid) };
  }

  private pushInvestAll(): void {
    for (const c of this.conns()) {
      const s = c.getState();
      if (s?.invest) this.send(c, this.investView(s.uid));
    }
  }

  /** Pasar → ke setiap koneksi yang panel pasarnya terbuka (bagian pribadi sesuai penerima). */
  private pushMarketAll(): void {
    for (const c of this.conns()) {
      const s = c.getState();
      if (s?.market) this.send(c, this.market.view(s.uid, this.worldNow()));
    }
  }

  /** Gudang pribadi → hanya ke koneksi pemiliknya. */
  private pushInv(uid: string): void {
    const view = this.production.view(uid, this.worldNow());
    for (const c of this.conns()) if (c.getState()?.uid === uid) this.send(c, view);
  }

  /** Kirim saldo terbaru ke koneksi pemiliknya (mis. setelah penjualan dihitung). */
  private pushWallet(uid: string): void {
    const balance = this.world.balance(uid);
    for (const c of this.conns()) if (c.getState()?.uid === uid) this.send(c, { t: 'wallet', balance });
    // Gaji/status pegawai bisa berubah bersama saldo → menu Pegawai yang terbuka ikut diperbarui.
    this.pushStaff(uid);
  }

  /** Menu Pegawai (M14) → ke koneksi pemiliknya yang sedang membukanya. */
  private pushStaff(uid: string): void {
    let view: ReturnType<StaffStore['view']> | null = null;
    for (const c of this.conns()) {
      const s = c.getState();
      if (s?.uid !== uid || !s.staff) continue;
      view ??= this.staff.view(uid, this.worldNow());
      this.send(c, view);
    }
  }

  /** Koneksi tertutup: simpan posisi/status dan umumkan offline jika tidak ada koneksi lain. */
  closed(conn: RoomConn): void {
    const state = conn.getState();
    if (!state) return;
    const now = this.now();
    const stillOnline = this.liveStates(state.connId).some((s) => s.uid === state.uid);
    if (!stillOnline) {
      this.storage.sql.exec('UPDATE players SET last_seen_at = ?, status = ?, pos_x = ?, pos_y = ? WHERE uid = ?', now, state.status, state.x, state.y, state.uid);
      const row = this.playerRow(state.uid);
      if (row) this.broadcast({ t: 'player', player: this.toPublic(row, undefined) }, state.connId);
    }
    const online = this.onlineCount(state.connId);
    this.hooks.onOnlineChange?.(online);
    if (online === 0) this.flushUsage();
  }

  // ---------------------------------------------------------------------------
  // Pemakaian kuota
  // ---------------------------------------------------------------------------

  private maybeFlushUsage(): void {
    const u = this.usage;
    if (u.wsIn + u.wsOut + u.connects + u.rejected >= USAGE_FLUSH_EVERY) this.flushUsage();
  }

  flushUsage(): void {
    const u = this.usage;
    if (u.wsIn + u.wsOut + u.connects + u.rejected === 0) return;
    this.storage.sql.exec(
      `INSERT INTO usage_daily (day, ws_in, ws_out, connects, rejected) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(day) DO UPDATE SET ws_in = ws_in + excluded.ws_in, ws_out = ws_out + excluded.ws_out,
         connects = connects + excluded.connects, rejected = rejected + excluded.rejected`,
      utcDay(this.now()),
      u.wsIn,
      u.wsOut,
      u.connects,
      u.rejected,
    );
    this.usage = { wsIn: 0, wsOut: 0, connects: 0, rejected: 0 };
  }

  usageReport(days = 7): { day: string; ws_in: number; ws_out: number; connects: number; rejected: number }[] {
    this.flushUsage();
    return this.storage.sql.exec<{ day: string; ws_in: number; ws_out: number; connects: number; rejected: number }>('SELECT * FROM usage_daily ORDER BY day DESC LIMIT ?', Math.min(Math.max(days, 1), 60)).toArray();
  }
}
