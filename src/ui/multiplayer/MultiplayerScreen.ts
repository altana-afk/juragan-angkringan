/**
 * Layar Multiplayer: Daftar Room → (Buat / Gabung) → Room.
 *
 * Dimuat lewat import dinamis dari menu utama, jadi Single-player tidak memuat kode ini sama sekali
 * dan tetap bisa dimainkan offline. Semua data berasal dari server (tidak ada data contoh).
 */
import '../../styles/multiplayer.css';
import type { CloudSync } from '../../cloud/CloudSync';
import { tr } from '../../i18n/i18n';
import { MP_CONFIG } from '../../multiplayer/shared/config';
import { normalizeRoomName, passwordProblem, roomNameProblem, type RoomListItem } from '../../multiplayer/shared/lobby';
import type { PublicPlayer } from '../../multiplayer/shared/protocol';
import { formatWorldTime, toWorldDate } from '../../multiplayer/shared/worldClock';
import { devLoginName, fetchDevToken, MpApi, mpApiBase, MpApiError, type TokenProvider } from '../../multiplayer/client/MpApi';
import { RoomConnection, type ConnectionStatus } from '../../multiplayer/client/RoomConnection';
import { openAccountPanel } from '../AccountPanel';
import { el, setText, type UIComponent } from '../dom';
import type * as Phaser from 'phaser';
import { MP_WORLD_SCENE, MpWorldScene, type MpWorldSceneData } from '../../multiplayer/client/MpWorldScene';
import { WorldModel } from '../../multiplayer/client/WorldModel';
import { formatRupiah } from '../../utils/formatting';
import { buildingName, openPlotSheet } from './PlotSheet';
import { openWarehouse } from './ProductionPanels';
import { openMarket } from './MarketPanel';
import { openInvest } from './InvestPanel';
import { openStaff } from './StaffPanel';
import { mpStockBoard } from './MpStockBoard';
import { msUntilNextSettle } from '../../multiplayer/client/stallRefresh';
import { eventChipText, openEventPanel } from './EventPanel';
import type { InventoryMsg, InvestMsg, MarketMsg, RankMsg, StaffMsg } from '../../multiplayer/shared/protocol';
import { MP_STALL_SCENE, MpStallScene, type MpStallSceneData } from '../../multiplayer/client/MpStallScene';
import type { StallMsg } from '../../multiplayer/shared/protocol';
import { LOCATION_BY_ID } from '../../multiplayer/shared/stall/stallRules';
import { locationName, openLocationPanel, openMenuPanel, openReportPanel, openUpgradePanel, reputationText, type StallPanelCtx } from './StallPanels';
import type { UIManager } from '../UIManager';

export interface MultiplayerOptions {
  cloud: CloudSync | null;
  /** Scene menu utama: dipakai untuk menjalankan scene dunia produksi dan menidurkan menu. */
  host: Phaser.Scene;
  /** Dipanggil setelah layar ditutup (kembali ke menu utama). */
  onClose: () => void;
}

/** Pesan untuk kode error server, dalam bahasa pemain. */
function errorText(e: unknown): string {
  const code = e instanceof MpApiError ? e.code : 'network';
  switch (code) {
    case 'unauthorized':
      return tr('Sesi login berakhir. Silakan masuk lagi.');
    case 'no_username':
      return tr('Buat username di menu Akun dulu sebelum bermain Multiplayer.');
    case 'wrong_password':
      return tr('Password room salah.');
    case 'room_full':
      return tr('Room sudah penuh.');
    case 'not_found':
      return tr('Room tidak ditemukan.');
    case 'too_many_rooms':
      return tr('Satu akun maksimal punya {n} room aktif.', { n: MP_CONFIG.room.maxOwnedPerUser });
    case 'server_room_limit':
      return tr('Server sedang penuh. Gabung room yang sudah ada dulu.');
    case 'locked_out':
      return tr('Terlalu banyak password salah. Coba lagi 15 menit lagi.');
    case 'rate_limited':
      return tr('Terlalu banyak permintaan. Tunggu sebentar.');
    case 'bad_request':
      return tr('Data tidak valid. Periksa lagi isian kamu.');
    case 'network':
      // Server lokal yang belum dinyalakan bukan masalah internet: sebut alamat & perintahnya.
      if (import.meta.env.DEV && /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.)/.test(mpApiBase())) {
        return tr('Server Multiplayer lokal ({url}) belum jalan. Jalankan "npm run mp:dev" di terminal lain.', { url: mpApiBase() });
      }
      return tr('Tidak bisa terhubung ke server Multiplayer. Periksa internet kamu.');
    default:
      return tr('Terjadi kesalahan di server. Coba lagi nanti.');
  }
}

function relativeTime(ms: number): string {
  const min = Math.max(0, Math.round((Date.now() - ms) / 60_000));
  if (min < 1) return tr('baru saja');
  if (min < 60) return tr('{n} menit lalu', { n: min });
  const h = Math.round(min / 60);
  if (h < 24) return tr('{n} jam lalu', { n: h });
  return tr('{n} hari lalu', { n: Math.round(h / 24) });
}

export class MultiplayerScreen implements UIComponent {
  readonly root: HTMLElement;
  private readonly body = el('div', { className: 'mp-body' });
  private readonly header = el('header', { className: 'mp-header' });
  private api: MpApi | null = null;
  private username = '';
  private lastRoomId: string | null = null;
  private conn: RoomConnection | null = null;
  private model: WorldModel | null = null;
  private roomName = '';
  /** Angkringan yang sedang dibuka (uid pemilik) & data terakhirnya dari server. */
  private stallOwner: string | null = null;
  /** Selama angkringan terbuka: minta data terbaru tiap 20 detik (penjualan, sewa & saldo dihitung server per jam game). */
  private stallTimer: ReturnType<typeof setTimeout> | null = null;
  /** Permintaan `settle` tiap jam game (produksi & Asisten Produksi tetap dihitung walau pemain hanya melihat peta). */
  private settleTimer: ReturnType<typeof setTimeout> | null = null;
  private stallMsg: StallMsg | null = null;
  private readonly stallRefreshers = new Set<() => void>();
  private clockTimer: ReturnType<typeof setInterval> | null = null;
  private destroyed = false;
  private offCloud: () => void = () => undefined;

  constructor(
    private readonly ui: UIManager,
    private readonly opts: MultiplayerOptions,
  ) {
    this.root = el('section', {
      className: 'mp-screen',
      attrs: { 'aria-label': tr('Multiplayer'), role: 'dialog', 'aria-modal': 'true' },
      children: [el('div', { className: 'mp-panel panel', children: [this.header, this.body] })],
    });
    ui.layers.screen.append(this.root);
    requestAnimationFrame(() => this.root.classList.add('is-visible'));
    void this.start();
  }

  // ---------------------------------------------------------------------------
  // Login
  // ---------------------------------------------------------------------------

  private async start(): Promise<void> {
    this.renderHeader(tr('Multiplayer'), () => this.close());
    this.renderMessage(tr('Memeriksa akun…'));
    const base = mpApiBase();
    const dev = devLoginName();
    let provider: TokenProvider;
    if (dev) {
      let cached: string | null = null;
      provider = async (force) => (cached && !force ? cached : (cached = await fetchDevToken(base, dev)));
    } else {
      const cloud = this.opts.cloud;
      if (!cloud?.available) {
        this.renderMessage(tr('Multiplayer butuh fitur akun, tetapi fitur akun belum diatur di versi ini.'));
        return;
      }
      await cloud.load();
      if (!cloud.user || cloud.needsUsername) {
        this.renderLoginNeeded(cloud);
        return;
      }
      provider = (force) => cloud.idToken(force);
    }
    this.api = new MpApi(base, provider);
    try {
      const me = await this.api.me();
      this.username = me.username;
      this.lastRoomId = me.lastRoomId;
    } catch (e) {
      if (e instanceof MpApiError && e.code === 'no_username' && this.opts.cloud) {
        this.renderLoginNeeded(this.opts.cloud);
        return;
      }
      this.renderError(errorText(e), () => void this.start());
      return;
    }
    await this.showLobby();
  }

  private renderLoginNeeded(cloud: CloudSync): void {
    const needsName = Boolean(cloud.user && cloud.needsUsername);
    this.body.replaceChildren(
      el('div', {
        className: 'mp-empty',
        children: [
          el('div', { className: 'mp-empty-icon', text: '👤', attrs: { 'aria-hidden': 'true' } }),
          el('p', { className: 'mp-empty-title', text: needsName ? tr('Pilih username dulu') : tr('Masuk dulu untuk bermain Multiplayer') }),
          el('p', { className: 'mp-muted', text: tr('Nama yang tampil di room adalah username akunmu. Progres Single-player tidak berubah.') }),
          el('button', {
            className: 'btn btn-primary',
            text: needsName ? tr('Pilih username') : tr('Masuk / Daftar'),
            attrs: { type: 'button' },
            onClick: () => openAccountPanel(this.ui, cloud),
          }),
        ],
      }),
    );
    this.offCloud();
    this.offCloud = cloud.onChange(() => {
      if (!this.destroyed && cloud.user && !cloud.needsUsername && !this.api) {
        this.offCloud();
        void this.start();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Lobby
  // ---------------------------------------------------------------------------

  private async showLobby(): Promise<void> {
    this.stopClock();
    this.renderHeader(tr('Multiplayer'), () => this.close(), this.username);
    this.renderMessage(tr('Memuat daftar room…'));
    let rooms: RoomListItem[];
    try {
      rooms = (await this.api!.rooms()).rooms;
    } catch (e) {
      this.renderError(errorText(e), () => void this.showLobby());
      return;
    }
    if (this.destroyed) return;
    const last = this.lastRoomId ? rooms.find((r) => r.id === this.lastRoomId && r.isMember) : undefined;
    const list = el('ul', { className: 'mp-room-list', attrs: { 'aria-label': tr('Daftar room') } });
    for (const room of rooms) list.append(this.roomCard(room));

    this.body.replaceChildren(
      ...(last
        ? [
            el('button', {
              className: 'btn btn-primary btn-lg mp-continue',
              attrs: { type: 'button' },
              children: [el('span', { text: tr('Lanjutkan') }), el('small', { className: 'btn-sub', text: last.name })],
              onClick: () => this.enterRoom(last.id),
            }),
          ]
        : []),
      el('div', {
        className: 'mp-section-head',
        children: [
          el('h2', { className: 'mp-section-title', text: tr('Daftar room') }),
          el('button', { className: 'btn btn-secondary mp-icon-btn', text: '⟳', attrs: { type: 'button', title: tr('Muat ulang'), 'aria-label': tr('Muat ulang') }, onClick: () => void this.showLobby() }),
          // Aktifkan untuk mengizinkan pemain membuat room sendiri, sekarang room hanya bisa dibuat oleh admin
          // el('button', { className: 'btn btn-primary', text: tr('+ Buat room'), attrs: { type: 'button' }, onClick: () => this.openCreate() }),
        ],
      }),
      rooms.length
        ? list
        : el('div', {
            className: 'mp-empty',
            children: [el('p', { className: 'mp-empty-title', text: tr('Belum ada room.') }), el('p', { className: 'mp-muted', text: tr('Buat room pertama dan ajak teman bergabung.') })],
          }),
    );
  }

  private roomCard(room: RoomListItem): HTMLElement {
    const full = !room.isMember && room.memberCount >= room.capacity;
    const meta = [
      room.hasPassword ? '🔒' : null,
      tr('{n}/{cap} pemain', { n: room.memberCount, cap: room.capacity }),
      tr('{n} online', { n: room.onlineCount }),
      tr('oleh {name}', { name: room.ownerName }),
    ].filter(Boolean);
    return el('li', {
      className: `mp-room${room.isMember ? ' is-member' : ''}`,
      children: [
        el('div', {
          className: 'mp-room-text',
          children: [
            el('span', { className: 'mp-room-name', text: room.name }),
            el('span', { className: 'mp-room-meta', text: meta.join(' · ') }),
          ],
        }),
        el('button', {
          className: `btn ${room.isMember ? 'btn-primary' : 'btn-secondary'} mp-room-btn`,
          text: room.isMember ? tr('Masuk') : full ? tr('Penuh') : tr('Gabung'),
          attrs: { type: 'button', ...(full ? { disabled: '' } : {}) },
          onClick: () => (room.isMember || !room.hasPassword ? this.enterRoom(room.id) : this.openPassword(room)),
        }),
      ],
    });
  }

  /** Dipakai lagi bila tombol "+ Buat room" diaktifkan (sekarang room hanya dibuat admin). */
  openCreate(): void {
    const name = el('input', { className: 'account-input', attrs: { type: 'text', maxlength: String(MP_CONFIG.room.nameMax), placeholder: tr('Contoh: Kampung Melati'), 'aria-label': tr('Nama room'), autocomplete: 'off' } }) as HTMLInputElement;
    const password = el('input', { className: 'account-input', attrs: { type: 'password', maxlength: String(MP_CONFIG.room.passwordMax), placeholder: tr('Kosongkan jika terbuka untuk semua'), 'aria-label': tr('Password room (opsional)'), autocomplete: 'new-password' } }) as HTMLInputElement;
    let capacity: number = MP_CONFIG.room.defaultCapacity;
    const chips = el('div', { className: 'mp-chips', attrs: { role: 'radiogroup', 'aria-label': tr('Kapasitas') } });
    const renderChips = (): void => {
      chips.replaceChildren(
        ...[5, 10, 15, 20, 25].map((n) =>
          el('button', {
            className: `mp-chip${n === capacity ? ' is-on' : ''}`,
            text: String(n),
            attrs: { type: 'button', role: 'radio', 'aria-checked': String(n === capacity) },
            onClick: () => {
              capacity = n;
              renderChips();
            },
          }),
        ),
      );
    };
    renderChips();
    const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });
    const form = el('div', {
      className: 'mp-form',
      children: [
        el('label', { className: 'mp-label', children: [el('span', { text: tr('Nama room') }), name] }),
        el('label', { className: 'mp-label', children: [el('span', { text: tr('Password (opsional)') }), password] }),
        el('div', { className: 'mp-label', children: [el('span', { text: tr('Kapasitas pemain') }), chips] }),
        error,
      ],
    });
    let busy = false;
    const modal = this.ui.openModal({
      title: tr('Buat room'),
      body: form,
      className: 'mp-modal',
      actions: [
        { label: tr('Batal') },
        {
          label: tr('Buat'),
          variant: 'primary',
          onClick: () => {
            if (busy) return false;
            const n = normalizeRoomName(name.value);
            const nameIssue = roomNameProblem(n);
            if (nameIssue) {
              setText(error, nameIssue === 'chars' ? tr('Nama room memakai karakter yang tidak diizinkan.') : tr('Nama room harus {min}–{max} karakter.', { min: MP_CONFIG.room.nameMin, max: MP_CONFIG.room.nameMax }));
              return false;
            }
            if (password.value && passwordProblem(password.value)) {
              setText(error, tr('Password room harus {min}–{max} karakter.', { min: MP_CONFIG.room.passwordMin, max: MP_CONFIG.room.passwordMax }));
              return false;
            }
            busy = true;
            setText(error, tr('Membuat room…'));
            void this.api!.createRoom({ name: n, password: password.value || undefined, capacity })
              .then(({ roomId }) => {
                modal.close();
                this.enterRoom(roomId);
              })
              .catch((e) => {
                busy = false;
                setText(error, errorText(e));
              });
            return false;
          },
        },
      ],
    });
    setTimeout(() => name.focus(), 50);
  }

  private openPassword(room: RoomListItem): void {
    const password = el('input', { className: 'account-input', attrs: { type: 'password', maxlength: String(MP_CONFIG.room.passwordMax), 'aria-label': tr('Password room'), autocomplete: 'off' } }) as HTMLInputElement;
    const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });
    let busy = false;
    const submit = (): boolean => {
      if (busy || !password.value) return false;
      busy = true;
      setText(error, tr('Memeriksa…'));
      // Cek password dulu lewat permintaan join; jika benar, server menjadikan kita anggota.
      void this.api!.join(room.id, password.value)
        .then(() => {
          modal.close();
          this.enterRoom(room.id);
        })
        .catch((e) => {
          busy = false;
          setText(error, errorText(e));
          password.select();
        });
      return false;
    };
    password.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit();
    });
    const modal = this.ui.openModal({
      title: tr('Masuk ke "{name}"', { name: room.name }),
      body: el('div', { className: 'mp-form', children: [el('label', { className: 'mp-label', children: [el('span', { text: tr('Password room') }), password] }), error] }),
      className: 'mp-modal',
      actions: [{ label: tr('Batal') }, { label: tr('Masuk'), variant: 'primary', onClick: submit }],
    });
    setTimeout(() => password.focus(), 50);
  }

  // ---------------------------------------------------------------------------
  // Room
  // ---------------------------------------------------------------------------

  private enterRoom(roomId: string): void {
    this.conn?.leave();
    this.stopWorld();
    this.lastRoomId = roomId;
    const conn = (this.conn = new RoomConnection(this.api!, roomId, {
      status: (status, detail) => this.onStatus(roomId, status, detail),
      welcome: (room, _players, firstVisit) => {
        this.roomName = room.name;
        if (this.stallOwner) this.renderStallHud();
        else this.renderWorldHud(room.name);
        if (firstVisit) this.ui.toast(tr('Selamat datang di {name}!', { name: room.name }), 'success');
        this.scheduleSettle();
      },
      player: (player, prev) => {
        this.refreshHud();
        if (player.uid === this.conn?.you) return;
        // Anggota baru yang belum online tidak diberi notifikasi (cukup saat dia masuk), agar tidak dobel.
        if (player.online && (!prev || !prev.online)) this.ui.toast(tr('{name} masuk ke room.', { name: player.username }), 'info', 2400);
        else if (!player.online && prev?.online) this.ui.toast(tr('{name} keluar dari room.', { name: player.username }), 'info', 2400);
      },
      world: (msg) => this.model?.applySnapshot(msg),
      plot: (p) => this.model?.applyPlot(p),
      building: (b) => this.model?.applyBuilding(b),
      buildingGone: (plotId, buildingId) => this.model?.removeBuilding(plotId, buildingId),
      wallet: (balance) => {
        this.model?.applyWallet(balance);
        for (const r of this.stallRefreshers) r();
      },
      stall: (msg) => this.onStall(msg),
      inv: (msg) => {
        this.inv = msg;
        if (this.stallOwner && this.stallOwner === this.conn?.you) this.renderStallHud();
        for (const f of this.invRefreshers) f();
        for (const f of this.marketRefreshers) f();
      },
      market: (msg) => {
        this.market = msg;
        for (const f of this.marketRefreshers) f();
      },
      rank: (msg) => {
        this.rank = msg;
        this.rankRefresh?.();
      },
      invest: (msg) => {
        this.invest = msg;
        for (const f of this.investRefreshers) f();
      },
      staff: (msg) => {
        this.staffMsg = msg;
        for (const f of this.staffRefreshers) f();
      },
    }));
    this.model = new WorldModel(
      () => conn.you,
      () => conn.worldNow(),
    );
    this.model.onChange(() => this.refreshHud());
    // Peta produksi bersama (scene Phaser) di balik HUD.
    if (!this.opts.host.scene.get(MP_WORLD_SCENE)) this.opts.host.scene.add(MP_WORLD_SCENE, MpWorldScene, false);
    const data: MpWorldSceneData = { model: this.model, onSelectPlot: (id) => this.onPlotTap(id) };
    this.opts.host.scene.launch(MP_WORLD_SCENE, data);
    this.opts.host.scene.sleep();
    this.root.classList.add('is-world');
    this.renderWorldHud(tr('Menghubungkan…'));
    this.stopClock();
    // Hanya memperbarui tampilan jam setiap detik; sumber waktunya jangkar dari server.
    this.clockTimer = setInterval(() => this.refreshClock(), 1000);
  }

  private worldScene(): MpWorldScene | null {
    const s = this.opts.host.scene.get(MP_WORLD_SCENE);
    return s instanceof MpWorldScene && s.scene.isActive() ? s : null;
  }

  private onPlotTap(id: string | null): void {
    if (!id || !this.model?.ready || !this.conn || this.ui.hasOpenModal()) return;
    openPlotSheet(this.ui, this.model, this.conn, id, () => this.worldScene()?.select(null));
  }

  private hud: { banner: HTMLElement; clock: HTMLElement; wallet: HTMLElement; online: HTMLElement; event?: HTMLElement } | null = null;

  /** Chip event dunia (M9) — teksnya diperbarui bersama jam. */
  private eventChip(): HTMLElement {
    const chip = el('button', { className: 'mp-event-chip', attrs: { type: 'button', hidden: 'hidden' }, onClick: () => this.conn?.room && openEventPanel(this.ui, this.conn.eventSource(), this.conn.worldNow() ?? 0) });
    return chip;
  }

  private renderWorldHud(title: string): void {
    const banner = this.hud?.banner ?? el('div', { className: 'mp-banner', attrs: { role: 'status', 'aria-live': 'polite' } });
    const clock = el('span', { className: 'mp-clock', text: '--:--' });
    const wallet = el('span', { className: 'mp-wallet', attrs: { title: tr('Saldo Multiplayer (terpisah dari Single-player)') } });
    const online = el('span', { className: 'mp-online' });
    const event = this.eventChip();
    this.hud = { banner, clock, wallet, online, event };
    this.panelEl().hidden = true;
    this.worldHudEl().replaceChildren(
      el('div', {
        className: 'mp-hud-top panel',
        children: [
          el('button', { className: 'btn btn-secondary mp-icon-btn', text: '←', attrs: { type: 'button', title: tr('Keluar room'), 'aria-label': tr('Keluar room') }, onClick: () => this.leaveRoom() }),
          el('div', { className: 'mp-hud-title', children: [el('strong', { text: title }), el('span', { className: 'mp-hud-sub', children: [clock, el('span', { text: ' · ' }), online] })] }),
          wallet,
        ],
      }),
      banner,
      event,
      el('div', {
        className: 'mp-hud-bottom is-seven',
        children: [
          el('button', { className: 'btn btn-secondary', attrs: { type: 'button' }, children: [el('span', { text: '👥', attrs: { 'aria-hidden': 'true' } }), el('span', { text: tr('Pemain') })], onClick: () => this.openPlayers() }),
          el('button', { className: 'btn btn-secondary', attrs: { type: 'button' }, children: [el('span', { text: '🗺', attrs: { 'aria-hidden': 'true' } }), el('span', { text: tr('Plot saya') })], onClick: () => this.openMyPlots() }),
          el('button', { className: 'btn btn-secondary', attrs: { type: 'button' }, children: [el('span', { text: '📦', attrs: { 'aria-hidden': 'true' } }), el('span', { text: tr('Gudang') })], onClick: () => this.openWarehouse() }),
          el('button', { className: 'btn btn-secondary', attrs: { type: 'button' }, children: [el('span', { text: '🏪', attrs: { 'aria-hidden': 'true' } }), el('span', { text: tr('Pasar') })], onClick: () => this.openMarket() }),
          el('button', { className: 'btn btn-secondary', attrs: { type: 'button' }, children: [el('span', { text: '🤝', attrs: { 'aria-hidden': 'true' } }), el('span', { text: tr('Investasi') })], onClick: () => this.openInvest() }),
          el('button', { className: 'btn btn-secondary', attrs: { type: 'button' }, children: [el('span', { text: '🧑‍🍳', attrs: { 'aria-hidden': 'true' } }), el('span', { text: tr('Pegawai') })], onClick: () => this.openStaff() }),
          el('button', { className: 'btn btn-primary mp-hud-main', attrs: { type: 'button' }, children: [el('span', { text: '🏮', attrs: { 'aria-hidden': 'true' } }), el('span', { text: tr('Angkringanku') })], onClick: () => this.conn && this.openStall(this.conn.you) }),
        ],
      }),
    );
    this.refreshHud();
    this.refreshClock();
  }

  // ---------------------------------------------------------------------------
  // Angkringan pribadi & kunjungan (M3)
  // ---------------------------------------------------------------------------

  private inv: InventoryMsg | null = null;
  private readonly invRefreshers = new Set<() => void>();

  private market: MarketMsg | null = null;
  private readonly marketRefreshers = new Set<() => void>();

  private openMarket(): void {
    if (!this.conn) return;
    const conn = this.conn;
    this.market = null;
    openMarket({
      ui: this.ui,
      conn,
      you: () => this.model?.you() ?? null,
      market: () => this.market,
      inv: () => this.inv,
      wallet: () => this.model?.wallet ?? 0,
      worldNow: () => conn.worldNow(),
      refreshers: this.marketRefreshers,
    });
  }

  private invest: InvestMsg | null = null;
  private readonly investRefreshers = new Set<() => void>();

  private staffMsg: StaffMsg | null = null;
  private readonly staffRefreshers = new Set<() => void>();

  private openStaff(): void {
    if (!this.conn) return;
    this.staffMsg = null;
    openStaff({ ui: this.ui, conn: this.conn, staff: () => this.staffMsg, wallet: () => this.model?.wallet ?? 0, refreshers: this.staffRefreshers });
  }

  private openInvest(): void {
    if (!this.conn) return;
    const conn = this.conn;
    this.invest = null;
    openInvest({ ui: this.ui, conn, invest: () => this.invest, wallet: () => this.model?.wallet ?? 0, refreshers: this.investRefreshers, model: () => this.model ?? null });
  }

  private openWarehouse(): void {
    if (!this.conn) return;
    const conn = this.conn;
    openWarehouse({ ui: this.ui, conn, current: () => this.inv, worldNow: () => conn.worldNow(), refreshers: this.invRefreshers });
  }

  private stallCtx(): StallPanelCtx {
    return {
      ui: this.ui,
      conn: this.conn!,
      current: () => this.stallMsg,
      wallet: () => this.model?.wallet ?? 0,
      worldNow: () => this.conn?.worldNow() ?? null,
      refreshers: this.stallRefreshers,
    };
  }

  /** Buka angkringan milik `uid` (sendiri = mode pemilik, orang lain = kunjungan hanya-lihat). */
  private openStall(uid: string): void {
    if (!this.conn) return;
    this.stallOwner = uid;
    this.stallMsg = null;
    this.conn.viewStall(uid);
    this.scheduleStallRefresh();
    document.removeEventListener('visibilitychange', this.onVisible);
    document.addEventListener('visibilitychange', this.onVisible);
    const host = this.opts.host;
    if (host.scene.isActive(MP_WORLD_SCENE)) host.scene.sleep(MP_WORLD_SCENE);
    this.renderStallHud();
  }

  /**
   * Minta tampilan angkringan lagi tepat setelah jam game berikutnya selesai (saat server menghitung penjualan &
   * masakan asisten). Tab tersembunyi tidak meminta; begitu terlihat lagi langsung diminta (lihat onVisible).
   */
  private scheduleStallRefresh(): void {
    if (this.stallTimer) clearTimeout(this.stallTimer);
    const conn = this.conn;
    const now = conn?.worldNow();
    const scale = conn?.timeScale();
    const wait = now !== null && now !== undefined && scale ? msUntilNextSettle(now, scale) : 5_000;
    this.stallTimer = setTimeout(() => {
      this.stallTimer = null;
      if (!this.stallOwner) return;
      if (document.visibilityState === 'visible') this.conn?.viewStall(this.stallOwner);
      this.scheduleStallRefresh();
    }, wait);
  }

  /** Minta server menghitung produksi milikku tepat setelah tiap jam game (hanya saat tab terlihat). */
  private scheduleSettle(): void {
    if (this.settleTimer) clearTimeout(this.settleTimer);
    const conn = this.conn;
    if (!conn) return;
    const now = conn.worldNow();
    const scale = conn.timeScale();
    const wait = now !== null && now !== undefined && scale ? msUntilNextSettle(now, scale) : 30_000;
    this.settleTimer = setTimeout(() => {
      this.settleTimer = null;
      if (this.conn !== conn) return;
      if (document.visibilityState === 'visible') conn.settle();
      this.scheduleSettle();
    }, wait);
  }

  private readonly onVisible = (): void => {
    if (document.visibilityState === 'visible' && this.stallOwner) {
      this.conn?.viewStall(this.stallOwner);
      this.scheduleStallRefresh();
    }
  };

  private onStall(msg: StallMsg): void {
    if (msg.stall.ownerUid !== this.stallOwner) return;
    this.stallMsg = msg;
    const mapId = LOCATION_BY_ID.get(msg.stall.location)?.mapId ?? 'main-street';
    const host = this.opts.host;
    if (!host.scene.get(MP_STALL_SCENE)) host.scene.add(MP_STALL_SCENE, MpStallScene, false);
    const scene = host.scene.get(MP_STALL_SCENE) as MpStallScene;
    if (host.scene.isActive(MP_STALL_SCENE)) scene.show(mapId, msg.stall.upgrades);
    else {
      const data: MpStallSceneData = { mapId, upgrades: msg.stall.upgrades, worldNow: () => this.conn?.worldNow() ?? null, stall: () => this.stallMsg };
      host.scene.launch(MP_STALL_SCENE, data);
    }
    this.renderStallHud();
    for (const r of this.stallRefreshers) r();
  }

  private closeStall(): void {
    if (this.stallTimer) clearTimeout(this.stallTimer);
    document.removeEventListener('visibilitychange', this.onVisible);
    this.stallTimer = null;
    this.conn?.viewStall(null);
    this.stallOwner = null;
    this.stallMsg = null;
    const host = this.opts.host;
    if (host.scene.get(MP_STALL_SCENE) && host.scene.isActive(MP_STALL_SCENE)) host.scene.stop(MP_STALL_SCENE);
    if (host.scene.isSleeping(MP_WORLD_SCENE)) host.scene.wake(MP_WORLD_SCENE);
    this.renderWorldHud(this.roomName || tr('Room'));
  }

  private renderStallHud(): void {
    const msg = this.stallMsg;
    const own = this.stallOwner === this.conn?.you;
    const owner = msg?.stall.ownerName ?? this.conn?.players.get(this.stallOwner ?? '')?.username ?? '…';
    const wallet = el('span', { className: 'mp-wallet' });
    const banner = this.hud?.banner ?? el('div', { className: 'mp-banner', attrs: { role: 'status', 'aria-live': 'polite' } });
    const clock = el('span', { className: 'mp-clock', text: '--:--' });
    const online = el('span', { className: 'mp-online' });
    const event = this.eventChip();
    this.hud = { banner, clock, wallet: own ? wallet : el('span'), online, event };
    // Statistik dipecah per butir agar bisa turun baris di ponsel (tidak ada info yang terpotong).
    const stat = (icon: string, text: string, title: string) => el('span', { className: 'mp-hud-stat', attrs: { title }, children: [el('span', { text: icon, attrs: { 'aria-hidden': 'true' } }), el('span', { text })] });
    const stats = msg
      ? el('span', {
          className: 'mp-hud-stats',
          children: [
            stat('📍', locationName(msg.stall.location), tr('Lokasi')),
            stat('⭐', String(msg.stall.popularity), tr('Popularitas')),
            stat('🏅', String(msg.stall.reputation), tr('Reputasi')),
            stat('🧾', tr('{n} terjual', { n: msg.stall.today.sold }), tr('Porsi terjual hari ini')),
          ],
        })
      : el('span', { className: 'mp-hud-stats', text: tr('Memuat angkringan…') });
    const ctx = this.stallCtx();
    this.panelEl().hidden = true;
    this.worldHudEl().replaceChildren(
      el('div', {
        className: 'mp-hud-top panel',
        children: [
          el('button', { className: 'btn btn-secondary mp-icon-btn', text: '←', attrs: { type: 'button', title: tr('Kembali ke dunia produksi'), 'aria-label': tr('Kembali ke dunia produksi') }, onClick: () => this.closeStall() }),
          el('div', {
            className: 'mp-hud-title',
            children: [el('strong', { text: own ? tr('Angkringanku') : tr('Angkringan {name}', { name: owner }) }), el('span', { className: 'mp-hud-sub', children: [clock] }), stats],
          }),
          own ? wallet : el('span', { className: 'mp-visit-tag', text: tr('Berkunjung') }),
        ],
      }),
      banner,
      event,
      ...(own && msg ? [mpStockBoard(msg, this.inv, () => this.openWarehouse())] : []),
      el('div', {
        className: 'mp-hud-bottom',
        children: own
          ? [
              el('button', { className: 'btn btn-primary', text: tr('🍢 Menu & masak'), attrs: { type: 'button' }, onClick: () => msg && openMenuPanel(ctx, true) }),
              el('button', { className: 'btn btn-secondary', text: tr('⬆ Upgrade'), attrs: { type: 'button' }, onClick: () => msg && openUpgradePanel(ctx) }),
              el('button', { className: 'btn btn-secondary', text: tr('📍 Lokasi'), attrs: { type: 'button' }, onClick: () => msg && openLocationPanel(ctx) }),
              el('button', { className: 'btn btn-secondary', text: tr('🧾 Laporan'), attrs: { type: 'button' }, onClick: () => msg && openReportPanel(ctx) }),
            ]
          : [
              el('button', { className: 'btn btn-primary', text: tr('🍢 Lihat menu'), attrs: { type: 'button' }, onClick: () => msg && openMenuPanel(ctx, false) }),
              el('button', { className: 'btn btn-secondary', text: tr('🧾 Hari ini'), attrs: { type: 'button' }, onClick: () => msg && openReportPanel(ctx) }),
            ],
      }),
    );
    this.refreshHud();
    this.refreshClock();
  }

  private refreshHud(): void {
    if (!this.hud || !this.conn) return;
    const players = [...this.conn.players.values()];
    setText(this.hud.online, tr('👥 {n}/{cap} online', { n: players.filter((p) => p.online).length, cap: this.conn.room?.capacity ?? MP_CONFIG.room.maxCapacity }));
    setText(this.hud.wallet, this.model?.wallet === null || this.model?.wallet === undefined ? '' : `💰 ${formatRupiah(this.model.wallet)}`);
  }

  private refreshClock(): void {
    const now = this.conn?.worldNow();
    if (!this.hud || now === null || now === undefined) return;
    const d = toWorldDate(now);
    setText(this.hud.clock, tr('Hari {day} · {time}', { day: d.day, time: formatWorldTime(d) }));
    const chip = this.hud.event;
    if (chip) {
      const text = this.conn ? eventChipText(this.conn.eventSource(), now) : null;
      chip.hidden = !text;
      if (text && chip.textContent !== text) chip.textContent = text;
    }
  }

  private onStatus(roomId: string, status: ConnectionStatus, detail?: { retryInMs?: number; error?: MpApiError }): void {
    const banner = this.hud?.banner;
    if (!banner) return;
    const text: Record<ConnectionStatus, string> = {
      connecting: tr('Menghubungkan…'),
      open: '',
      reconnecting: detail?.retryInMs ? tr('Koneksi terputus. Mencoba lagi dalam {s} detik…', { s: Math.ceil(detail.retryInMs / 1000) }) : tr('Menyambung ulang…'),
      replaced: tr('Akunmu dibuka di tab atau perangkat lain, jadi koneksi di sini dihentikan.'),
      failed: detail?.error ? errorText(detail.error) : tr('Tidak bisa masuk ke room.'),
      closed: '',
    };
    banner.className = `mp-banner is-${status}`;
    banner.replaceChildren(
      el('span', { text: text[status] }),
      ...(status === 'reconnecting'
        ? [el('button', { className: 'link-btn', text: tr('Coba sekarang'), attrs: { type: 'button' }, onClick: () => this.conn?.retryNow() })]
        : status === 'replaced'
          ? [el('button', { className: 'link-btn', text: tr('Masuk lagi di sini'), attrs: { type: 'button' }, onClick: () => this.enterRoom(roomId) })]
          : status === 'failed'
            ? [el('button', { className: 'link-btn', text: tr('Kembali ke daftar room'), attrs: { type: 'button' }, onClick: () => this.leaveRoom() })]
            : []),
    );
    if (status === 'open') this.refreshHud();
  }

  private rank: RankMsg | null = null;
  private rankRefresh: (() => void) | null = null;

  private openPlayers(): void {
    if (!this.conn) return;
    const conn = this.conn;
    let tab: 'players' | 'rank' = 'players';
    let sort: 'reputation' | 'revenue' | 'sold' = 'reputation';
    const body = el('div', { className: 'mp-form' });
    const chip = (on: boolean, text: string, onClick: () => void) => el('button', { className: `mp-chip${on ? ' is-on' : ''}`, text, attrs: { type: 'button', 'aria-pressed': String(on) }, onClick });
    const rankBody = (): HTMLElement[] => {
      const r = this.rank;
      if (!r) return [el('p', { className: 'mp-muted', text: tr('Memuat peringkat…') })];
      const rows = [...r.rows].sort((a, b) => b[sort] - a[sort] || b.reputation - a.reputation);
      const value = (x: RankMsg['rows'][number]) => (sort === 'reputation' ? `🏅 ${x.reputation} · ${reputationText(x.reputation)}` : sort === 'revenue' ? formatRupiah(x.revenue) : tr('{n} porsi', { n: x.sold }));
      return [
        el('div', {
          className: 'mp-tabs is-three',
          children: [
            chip(sort === 'reputation', tr('Reputasi'), () => ((sort = 'reputation'), render())),
            chip(sort === 'revenue', tr('Omzet'), () => ((sort = 'revenue'), render())),
            chip(sort === 'sold', tr('Terjual'), () => ((sort = 'sold'), render())),
          ],
        }),
        el('p', { className: 'mp-muted', text: tr('Omzet & porsi terjual {n} hari game terakhir.', { n: r.days }) }),
        el('ol', {
          className: 'mp-player-list mp-list-1col mp-rank-list',
          children: rows.map((x, i) =>
            el('li', {
              className: `mp-player mp-listing${x.uid === conn.you ? ' is-me' : ''}`,
              children: [
                el('span', { className: 'mp-rank-no', text: i < 3 ? ['🥇', '🥈', '🥉'][i]! : String(i + 1) }),
                el('span', { className: 'mp-player-text', children: [el('span', { className: 'mp-player-name', text: x.uid === conn.you ? tr('{name} (kamu)', { name: x.name }) : x.name }), el('span', { className: 'mp-player-meta', text: `📍 ${locationName(x.location)}` })] }),
                el('strong', { className: 'mp-rank-val', text: value(x) }),
              ],
            }),
          ),
        }),
      ];
    };
    const render = () => {
      const tabs = el('div', {
        className: 'mp-tabs is-two',
        children: [chip(tab === 'players', tr('Pemain'), () => ((tab = 'players'), render())), chip(tab === 'rank', tr('Peringkat'), () => ((tab = 'rank'), conn.requestRank(), render()))],
      });
      body.replaceChildren(tabs, ...(tab === 'players' ? [list] : rankBody()));
    };
    this.rankRefresh = () => tab === 'rank' && render();
    const players = [...this.conn.players.values()].sort((a, b) => Number(b.online) - Number(a.online) || a.joinedAt - b.joinedAt);
    const list = el('ul', { className: 'mp-player-list', attrs: { 'aria-label': tr('Pemain di room') } });
    list.replaceChildren(
      ...players.map((p) => {
        const row = this.playerRow(p, p.uid === this.conn?.you);
        row.append(
          el('button', {
            className: 'btn btn-secondary mp-visit-btn',
            text: p.uid === this.conn?.you ? tr('Buka') : tr('Kunjungi'),
            attrs: { type: 'button', title: tr('Kunjungi Angkringan') },
            onClick: () => {
              modal.close();
              this.openStall(p.uid);
            },
          }),
        );
        return row;
      }),
    );
    render();
    const modal = this.ui.openModal({ title: tr('Pemain & peringkat'), body, className: 'mp-modal', actions: [{ label: tr('Tutup') }], onClose: () => (this.rankRefresh = null) });
  }

  private openMyPlots(): void {
    if (!this.model) return;
    const mine = [...this.model.plots.values()].filter((p) => p.ownerUid === this.model!.you());
    const body = mine.length
      ? el('ul', {
          className: 'mp-player-list',
          children: mine.map((p) => {
            const b = this.model!.buildings.get(p.id);
            return el('li', {
              className: 'mp-player is-online',
              children: [
                el('span', { className: 'mp-avatar', text: p.id.slice(0, 1) }),
                el('span', { className: 'mp-player-text', children: [el('span', { className: 'mp-player-name', text: tr('Plot {id}', { id: p.id }) }), el('span', { className: 'mp-player-meta', text: b ? buildingName(b.type) : tr('Kosong') })] }),
                el('button', {
                  className: 'btn btn-secondary',
                  text: tr('Lihat'),
                  attrs: { type: 'button' },
                  onClick: () => {
                    modal.close();
                    this.worldScene()?.focusPlot(p.id);
                    this.onPlotTap(p.id);
                  },
                }),
              ],
            });
          }),
        })
      : el('p', { className: 'mp-muted', text: tr('Kamu belum punya plot. Ketuk plot kosong di peta untuk membelinya.') });
    const modal = this.ui.openModal({ title: tr('Plot saya'), body, className: 'mp-modal', actions: [{ label: tr('Tutup') }] });
  }

  private panelEl(): HTMLElement {
    return this.root.querySelector('.mp-panel') as HTMLElement;
  }

  private worldHudEl(): HTMLElement {
    let hud = this.root.querySelector<HTMLElement>('.mp-world-hud');
    if (!hud) {
      hud = el('div', { className: 'mp-world-hud' });
      this.root.append(hud);
    }
    return hud;
  }

  private stopWorld(): void {
    if (this.settleTimer) clearTimeout(this.settleTimer);
    this.settleTimer = null;
    const host = this.opts.host;
    if (host.scene.get(MP_WORLD_SCENE) && (host.scene.isActive(MP_WORLD_SCENE) || host.scene.isSleeping(MP_WORLD_SCENE))) host.scene.stop(MP_WORLD_SCENE);
    if (host.scene.get(MP_STALL_SCENE) && host.scene.isActive(MP_STALL_SCENE)) host.scene.stop(MP_STALL_SCENE);
    this.stallOwner = null;
    this.stallMsg = null;
    this.stallRefreshers.clear();
    if (host.scene.isSleeping()) host.scene.wake();
    this.root.classList.remove('is-world');
    this.root.querySelector('.mp-world-hud')?.remove();
    const panel = this.root.querySelector<HTMLElement>('.mp-panel');
    if (panel) panel.hidden = false;
    this.hud = null;
    this.model = null;
  }

  private playerRow(p: PublicPlayer, me: boolean): HTMLElement {
    return el('li', {
      className: `mp-player${p.online ? ' is-online' : ''}`,
      children: [
        el('span', { className: 'mp-avatar', text: p.username.slice(0, 1).toUpperCase(), attrs: { 'aria-hidden': 'true' } }),
        el('span', {
          className: 'mp-player-text',
          children: [
            el('span', { className: 'mp-player-name', text: me ? tr('{name} (kamu)', { name: p.username }) : p.username }),
            el('span', { className: 'mp-player-meta', text: p.online ? tr('Online') : tr('Offline · {when}', { when: relativeTime(p.lastSeenAt) }) }),
          ],
        }),
        el('span', { className: 'mp-dot', attrs: { 'aria-label': p.online ? tr('Online') : tr('Offline') } }),
      ],
    });
  }

  private leaveRoom(): void {
    this.conn?.leave();
    this.conn = null;
    this.stopClock();
    this.stopWorld();
    void this.showLobby();
  }

  // ---------------------------------------------------------------------------
  // Umum
  // ---------------------------------------------------------------------------

  private renderHeader(title: string, onBack: () => void, user?: string): void {
    this.header.replaceChildren(
      el('button', { className: 'btn btn-secondary mp-icon-btn', text: '←', attrs: { type: 'button', title: tr('Kembali'), 'aria-label': tr('Kembali') }, onClick: onBack }),
      el('h1', { className: 'mp-title', text: title }),
      user ? el('span', { className: 'mp-user', text: `👤 ${user}` }) : el('span'),
    );
  }

  private renderMessage(text: string): void {
    this.body.replaceChildren(el('p', { className: 'mp-muted mp-center', text }));
  }

  private renderError(text: string, retry: () => void): void {
    this.body.replaceChildren(
      el('div', {
        className: 'mp-empty',
        children: [el('p', { className: 'mp-empty-title', text }), el('button', { className: 'btn btn-primary', text: tr('Coba lagi'), attrs: { type: 'button' }, onClick: retry })],
      }),
    );
  }

  private stopClock(): void {
    if (this.clockTimer) clearInterval(this.clockTimer);
    this.clockTimer = null;
    if (this.stallTimer) clearTimeout(this.stallTimer);
    this.stallTimer = null;
    document.removeEventListener('visibilitychange', this.onVisible);
  }

  close(): void {
    this.destroy();
    this.opts.onClose();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.offCloud();
    this.stopClock();
    this.conn?.leave();
    this.conn = null;
    this.stopWorld();
    this.root.remove();
  }
}

export function openMultiplayer(ui: UIManager, opts: MultiplayerOptions): MultiplayerScreen {
  return new MultiplayerScreen(ui, opts);
}
