/**
 * Koneksi realtime ke satu room (WebSocket) + sambung ulang otomatis.
 *
 * - Tiket WebSocket diminta lewat HTTP (`join`) setiap kali menyambung, karena tiket berumur 60 detik
 *   dan hanya bisa dipakai sekali.
 * - Jam dunia di client hanya untuk TAMPILAN: dihitung dari jangkar server + selisih jam yang diukur.
 *   Server tetap satu-satunya sumber kebenaran waktu.
 * - Tidak ada polling: heartbeat 25 detik dijawab otomatis oleh Cloudflare tanpa membangunkan room.
 */
import type { EventSource } from '../shared/events/worldEvents';
import { MP_CONFIG, type PlayerStatus } from '../shared/config';
import { type InventoryMsg, type MarketMsg, type InvestMsg, type StaffMsg, type RankMsg, type EventsMsg, parseServerMessage, type ActMsg, type StallMsg, type BuildingState, type PlotState, type PublicPlayer, type ResultMsg, type RoomInfo, type ServerMessage, type WorldMsg } from '../shared/protocol';
import { estimateClockOffset, gameMsAt, type ClockAnchor } from '../shared/worldClock';
import { MpApiError, type MpApi } from './MpApi';

export type ConnectionStatus = 'connecting' | 'open' | 'reconnecting' | 'replaced' | 'failed' | 'closed';

export interface RoomEvents {
  status(status: ConnectionStatus, detail?: { retryInMs?: number; error?: MpApiError }): void;
  welcome(room: RoomInfo, players: PublicPlayer[], firstVisit: boolean): void;
  player(player: PublicPlayer, previous: PublicPlayer | undefined): void;
  /** Dunia produksi (M2): snapshot & perubahan. Opsional agar layar lama tetap bekerja. */
  world?(msg: WorldMsg): void;
  plot?(plot: PlotState): void;
  building?(building: BuildingState): void;
  buildingGone?(plotId: string, buildingId: string): void;
  wallet?(balance: number): void;
  /** Tampilan angkringan yang sedang dilihat (M3). */
  stall?(msg: StallMsg): void;
  /** Gudang pribadi (M4) — hanya milik sendiri. */
  inv?(msg: InventoryMsg): void;
  /** Pasar (M5) — saat panel pasar terbuka. */
  market?(msg: MarketMsg): void;
  invest?(msg: InvestMsg): void;
  staff?(msg: StaffMsg): void;
  rank?(msg: RankMsg): void;
  events?(msg: EventsMsg): void;
}

/** Aksi yang menunggu jawaban server. */
type ActBody = ActMsg extends infer M ? (M extends ActMsg ? Omit<M, 't' | 'id'> : never) : never;
export type ActResult = Pick<ResultMsg, 'ok' | 'code' | 'replay'> | { ok: false; code: 'timeout' };

function newActionId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return 'a' + Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 20);
}

/** Jeda sambung ulang: 1, 2, 4, 8, 16, 30 detik (+ acak 0–30%) agar 25 pemain tidak menyerbu bersamaan. */
export function reconnectDelay(attempt: number, random: () => number = Math.random): number {
  const base = Math.min(30_000, 1000 * 2 ** Math.max(0, attempt));
  return Math.round(base * (1 + random() * 0.3));
}

export class RoomConnection {
  readonly players = new Map<string, PublicPlayer>();
  room: RoomInfo | null = null;
  /** Event dunia room (M9): event admin + apakah jadwal otomatis aktif. */
  worldEvents: EventsMsg | null = null;

  /** Sumber event untuk fungsi di `worldEvents.ts` (sama dengan yang dipakai server). */
  eventSource(): EventSource {
    return { seed: this.room?.id ?? '', auto: this.worldEvents?.auto ?? true, custom: this.worldEvents?.custom ?? [] };
  }
  you = '';
  status: ConnectionStatus = 'connecting';

  private ws: WebSocket | null = null;
  private anchor: ClockAnchor | null = null;
  private offset = 0;
  private bestRtt = Number.POSITIVE_INFINITY;
  private attempt = 0;
  private stopped = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeat: ReturnType<typeof setInterval> | null = null;
  private clockSync: ReturnType<typeof setInterval> | null = null;
  private lastMoveAt = 0;
  private pendingMove: ReturnType<typeof setTimeout> | null = null;
  /** Angkringan yang sedang dilihat (diminta ulang otomatis setelah sambung ulang). */
  private viewing: string | null = null;
  /** Aksi yang belum dijawab. Dikirim ulang dengan ID SAMA setelah sambung ulang (server idempotent). */
  private readonly pendingActs = new Map<string, { msg: ActMsg; resolve: (r: ActResult) => void; timer: ReturnType<typeof setTimeout> }>();
  private readonly onVisible = (): void => {
    if (document.visibilityState === 'visible' && !this.stopped && this.status === 'reconnecting') this.retryNow();
  };
  private readonly onOnline = (): void => {
    if (!this.stopped && this.status === 'reconnecting') this.retryNow();
  };

  constructor(
    private readonly api: MpApi,
    readonly roomId: string,
    private readonly events: RoomEvents,
    private password?: string,
  ) {
    document.addEventListener('visibilitychange', this.onVisible);
    window.addEventListener('online', this.onOnline);
    void this.connect();
  }

  /** Waktu dunia (ms game) menurut jam server, untuk tampilan. */
  /** Skala waktu dunia (ms game per ms nyata), null sebelum tersambung. */
  timeScale(): number | null {
    return this.anchor?.scale ?? null;
  }

  worldNow(): number | null {
    return this.anchor ? gameMsAt(this.anchor, Date.now() + this.offset) : null;
  }

  private setStatus(status: ConnectionStatus, detail?: { retryInMs?: number; error?: MpApiError }): void {
    this.status = status;
    this.events.status(status, detail);
  }

  private async connect(): Promise<void> {
    if (this.stopped) return;
    this.setStatus(this.attempt === 0 ? 'connecting' : 'reconnecting');
    let wsUrl: string;
    try {
      wsUrl = (await this.api.join(this.roomId, this.password)).wsUrl;
      this.password = undefined; // sudah jadi anggota; sambung ulang tidak butuh password
    } catch (e) {
      const err = e instanceof MpApiError ? e : new MpApiError(0, 'network', String(e));
      // Kesalahan permanen (password salah, room penuh/hilang, belum login) → berhenti.
      if (err.code !== 'network' && err.code !== 'server_error' && err.code !== 'rate_limited') {
        this.stopped = true;
        this.setStatus('failed', { error: err });
        return;
      }
      this.scheduleRetry();
      return;
    }
    if (this.stopped) return;
    const ws = new WebSocket(wsUrl);
    this.ws = ws;
    ws.addEventListener('message', (e) => this.onMessage(e.data));
    ws.addEventListener('close', (e) => this.onClose(ws, e.code));
    ws.addEventListener('error', () => {
      /* ditangani di close */
    });
  }

  private onMessage(raw: unknown): void {
    if (raw === MP_CONFIG.net.heartbeatResponse) return;
    const msg: ServerMessage | null = parseServerMessage(raw);
    if (!msg) return;
    switch (msg.t) {
      case 'welcome': {
        this.attempt = 0;
        this.room = msg.room;
        this.you = msg.you;
        this.anchor = msg.clock;
        // Perkiraan awal selisih jam; diperhalus oleh ping berikutnya.
        if (this.bestRtt === Number.POSITIVE_INFINITY) this.offset = msg.serverNow - Date.now();
        this.players.clear();
        for (const p of msg.players) this.players.set(p.uid, p);
        this.startTimers();
        this.setStatus('open');
        this.events.welcome(msg.room, msg.players, msg.firstVisit);
        this.ping();
        for (const p of this.pendingActs.values()) this.send(p.msg);
        if (this.viewing) this.send({ t: 'stall', uid: this.viewing });
        if (this.marketOpen) this.send({ t: 'market', open: true });
        if (this.investOpen) this.send({ t: 'invest', open: true });
        if (this.staffOpen) this.send({ t: 'staff', open: true });
        break;
      }
      case 'stall':
        this.events.stall?.(msg);
        break;
      case 'inv':
        this.events.inv?.(msg);
        break;
      case 'market':
        this.events.market?.(msg);
        break;
      case 'invest':
        this.events.invest?.(msg);
        break;
      case 'staff':
        this.events.staff?.(msg);
        break;
      case 'rank':
        this.events.rank?.(msg);
        break;
      case 'events':
        this.worldEvents = msg;
        this.events.events?.(msg);
        break;
      case 'world':
        this.events.world?.(msg);
        break;
      case 'plot':
        this.events.plot?.(msg.plot);
        break;
      case 'building':
        this.events.building?.(msg.building);
        break;
      case 'buildingGone':
        this.events.buildingGone?.(msg.plotId, msg.buildingId);
        break;
      case 'wallet':
        this.events.wallet?.(msg.balance);
        break;
      case 'result': {
        const p = this.pendingActs.get(msg.id);
        if (p) {
          clearTimeout(p.timer);
          this.pendingActs.delete(msg.id);
          p.resolve({ ok: msg.ok, code: msg.code, replay: msg.replay });
        }
        break;
      }
      case 'player': {
        const prev = this.players.get(msg.player.uid);
        this.players.set(msg.player.uid, msg.player);
        this.events.player(msg.player, prev);
        break;
      }
      case 'pong': {
        const est = estimateClockOffset(msg.c, msg.s, Date.now());
        if (est.rtt <= this.bestRtt * 1.5) {
          this.bestRtt = Math.min(this.bestRtt, est.rtt);
          this.offset = est.offset;
        }
        break;
      }
      case 'clock':
        this.anchor = msg.clock;
        break;
      case 'error':
        if (msg.code === 'replaced') {
          this.stopped = true;
          this.clearTimers();
          this.ws?.close(4000, 'replaced');
          this.setStatus('replaced');
        }
        break;
    }
  }

  private onClose(ws: WebSocket, code: number): void {
    if (ws !== this.ws) return;
    this.ws = null;
    this.clearTimers();
    if (this.stopped) return;
    for (const p of this.players.values()) if (p.uid === this.you) p.online = false;
    if (code === 4001) {
      this.stopped = true;
      this.setStatus('replaced');
      return;
    }
    this.scheduleRetry();
  }

  private scheduleRetry(): void {
    if (this.stopped) return;
    const delay = reconnectDelay(this.attempt++);
    this.setStatus('reconnecting', { retryInMs: delay });
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      void this.connect();
    }, delay);
  }

  /** Coba sambung sekarang (tombol "Coba lagi", tab kembali aktif, internet kembali). */
  retryNow(): void {
    if (this.stopped || this.ws) return;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    void this.connect();
  }

  private send(data: unknown): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(typeof data === 'string' ? data : JSON.stringify(data));
  }

  /** Minta server menghitung produksi & pegawai milikku sampai sekarang (tiap jam game, lihat MultiplayerScreen). */
  settle(): void {
    this.send({ t: 'settle' });
  }

  private ping(): void {
    this.send({ t: 'ping', c: Date.now() });
  }

  private startTimers(): void {
    this.clearTimers();
    this.heartbeat = setInterval(() => this.send(MP_CONFIG.net.heartbeatRequest), MP_CONFIG.net.heartbeatIntervalMs);
    this.clockSync = setInterval(() => this.ping(), MP_CONFIG.net.clockSyncIntervalMs);
  }

  private clearTimers(): void {
    if (this.heartbeat) clearInterval(this.heartbeat);
    if (this.clockSync) clearInterval(this.clockSync);
    if (this.pendingMove) clearTimeout(this.pendingMove);
    this.heartbeat = this.clockSync = this.pendingMove = null;
  }

  setStatusText(status: PlayerStatus): void {
    this.send({ t: 'status', status });
  }

  /** Kirim titik tujuan avatar; dibatasi 4×/detik (titik terakhir yang dikirim). */
  moveTo(x: number, y: number): void {
    const wait = MP_CONFIG.net.moveMinIntervalMs - (Date.now() - this.lastMoveAt);
    if (this.pendingMove) clearTimeout(this.pendingMove);
    const go = (): void => {
      this.pendingMove = null;
      this.lastMoveAt = Date.now();
      this.send({ t: 'move', x, y });
    };
    if (wait <= 0) go();
    else this.pendingMove = setTimeout(go, wait);
  }

  /**
   * Kirim aksi dunia/ekonomi. Server yang memutuskan hasilnya; client hanya menampilkan.
   * Jika koneksi putus, aksi dikirim ulang dengan ID yang sama setelah tersambung (tidak bisa dobel).
   */
  act(body: ActBody, timeoutMs = 20_000): Promise<ActResult> {
    const id = newActionId();
    const msg = { t: 'act', id, ...body } as ActMsg;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pendingActs.delete(id);
        resolve({ ok: false, code: 'timeout' });
      }, timeoutMs);
      this.pendingActs.set(id, { msg, resolve, timer });
      this.send(msg);
    });
  }

  private marketOpen = false;
  private investOpen = false;
  private staffOpen = false;

  /** Buka/tutup menu Pegawai (M14): selama terbuka server mengirim pembaruan pegawai, kandidat & riwayat. */
  viewStaff(open: boolean): void {
    this.staffOpen = open;
    this.send({ t: 'staff', open });
  }

  /** Buka/tutup panel Investasi (M7): selama terbuka server mengirim pembaruan saham & kelompok. */
  /** Minta papan peringkat room (M8); jawabannya lewat event `rank`. */
  requestRank(): void {
    this.send({ t: 'rank' });
  }

  viewInvest(open: boolean): void {
    this.investOpen = open;
    this.send({ t: 'invest', open });
  }

  /** Buka/tutup panel pasar: selama terbuka server mengirim pembaruan pasar. */
  viewMarket(open: boolean): void {
    this.marketOpen = open;
    this.send({ t: 'market', open });
  }

  /** Lihat angkringan pemain `uid` (milik sendiri atau kunjungan); null = berhenti melihat. */
  viewStall(uid: string | null): void {
    this.viewing = uid;
    this.send({ t: 'stall', uid });
  }

  /** Keluar dari room (keanggotaan & data tetap tersimpan di server). */
  leave(): void {
    this.stopped = true;
    this.clearTimers();
    if (this.retryTimer) clearTimeout(this.retryTimer);
    document.removeEventListener('visibilitychange', this.onVisible);
    window.removeEventListener('online', this.onOnline);
    for (const p of this.pendingActs.values()) {
      clearTimeout(p.timer);
      p.resolve({ ok: false, code: 'timeout' });
    }
    this.pendingActs.clear();
    this.ws?.close(4000, 'leaving');
    this.ws = null;
    this.setStatus('closed');
  }
}
