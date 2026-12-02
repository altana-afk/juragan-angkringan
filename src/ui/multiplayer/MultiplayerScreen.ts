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
import type { UIManager } from '../UIManager';

export interface MultiplayerOptions {
  cloud: CloudSync | null;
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
          el('button', { className: 'btn btn-primary', text: tr('+ Buat room'), attrs: { type: 'button' }, onClick: () => this.openCreate() }),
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

  private openCreate(): void {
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
    this.lastRoomId = roomId;
    const banner = el('div', { className: 'mp-banner', attrs: { role: 'status', 'aria-live': 'polite' } });
    const clock = el('span', { className: 'mp-clock', text: '--:--' });
    const online = el('span', { className: 'mp-online' });
    const list = el('ul', { className: 'mp-player-list', attrs: { 'aria-label': tr('Pemain di room') } });
    this.renderHeader(tr('Room'), () => this.leaveRoom());
    this.body.replaceChildren(
      banner,
      el('div', { className: 'mp-room-strip', children: [clock, online] }),
      el('p', { className: 'mp-note', text: tr('Fondasi Multiplayer: kamu bisa melihat siapa saja yang ada di room dan jam dunia bersama. Angkringan & ekonomi bersama hadir di pembaruan berikutnya.') }),
      el('h2', { className: 'mp-section-title', text: tr('Pemain') }),
      list,
    );

    const renderPlayers = (): void => {
      if (!this.conn) return;
      const players = [...this.conn.players.values()].sort((a, b) => Number(b.online) - Number(a.online) || a.joinedAt - b.joinedAt);
      list.replaceChildren(...players.map((p) => this.playerRow(p, p.uid === this.conn?.you)));
      const room = this.conn.room;
      setText(online, tr('👥 {n}/{cap} online', { n: players.filter((p) => p.online).length, cap: room?.capacity ?? MP_CONFIG.room.maxCapacity }));
    };
    const renderClock = (): void => {
      const now = this.conn?.worldNow();
      if (now === null || now === undefined) return;
      const d = toWorldDate(now);
      setText(clock, tr('Hari {day} · {time}', { day: d.day, time: formatWorldTime(d) }));
    };

    this.conn = new RoomConnection(
      this.api!,
      roomId,
      {
        status: (status: ConnectionStatus, detail) => {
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
                  ? [el('button', { className: 'link-btn', text: tr('Kembali ke daftar room'), attrs: { type: 'button' }, onClick: () => void this.showLobby() })]
                  : []),
          );
          if (status === 'open') renderPlayers();
        },
        welcome: (room, _players, firstVisit) => {
          this.renderHeader(room.name, () => this.leaveRoom());
          renderPlayers();
          renderClock();
          if (firstVisit) this.ui.toast(tr('Selamat datang di {name}!', { name: room.name }), 'success');
        },
        player: (player, prev) => {
          renderPlayers();
          if (player.uid === this.conn?.you) return;
          // Anggota baru yang belum online tidak diberi notifikasi (cukup saat dia masuk), agar tidak dobel.
          if (player.online && (!prev || !prev.online)) this.ui.toast(tr('{name} masuk ke room.', { name: player.username }), 'info', 2400);
          else if (!player.online && prev?.online) this.ui.toast(tr('{name} keluar dari room.', { name: player.username }), 'info', 2400);
        },
      },
    );
    this.stopClock();
    // Hanya memperbarui tampilan jam setiap detik; sumber waktunya jangkar dari server.
    this.clockTimer = setInterval(renderClock, 1000);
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
    this.root.remove();
  }
}

export function openMultiplayer(ui: UIManager, opts: MultiplayerOptions): MultiplayerScreen {
  return new MultiplayerScreen(ui, opts);
}
