import { openPremiumStore } from '../ui/premium/PremiumStorePanel';
import { openAccountPanel } from '../ui/AccountPanel';
import { track } from '../analytics/analytics';
import { openAudioSettings } from '../ui/AudioSettingsPanel';
import * as Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { MainMenuUI } from '../ui/MainMenuUI';
import { mpConfigured } from '../multiplayer/client/MpApi';
import { CameraController } from '../world/CameraController';
import { LightingSystem } from '../world/LightingSystem';
import { getMap } from '../world/maps';
import { buildWorld, type WorldView } from '../world/WorldBuilder';
import { getAudio, getContext, getUI, SCENES } from './sceneKeys';
import { tr } from '../i18n/i18n';

/** Menu utama dengan latar angkringan pada malam hari dan kamera yang bergerak pelan. */
export class MainMenuScene extends Phaser.Scene {
  private world!: WorldView;
  private lighting!: LightingSystem;
  private menu!: MainMenuUI;
  private starting = false;

  constructor() {
    super(SCENES.mainMenu);
  }

  create(): void {
    getAudio(this)?.setAmbience('night', false);
    const ctx = getContext(this);
    const ui = getUI(this);
    this.starting = false;

    this.world = buildWorld(this, getMap(GAME_CONFIG.world.mapId));
    this.lighting = new LightingSystem(this, this.world.lights, { minZoom: GAME_CONFIG.camera.minZoom });
    this.lighting.setTimeOfDay(GAME_CONFIG.mainMenuPreviewMinutes);
    const camera = new CameraController(this, { bounds: this.world.bounds, home: this.world.home, interactive: false });
    this.cameras.main.setZoom(camera.zoom);

    this.menu = new MainMenuUI(ui, {
      onNewGame: () => this.startGame('new'),
      onContinue: () => this.startGame('continue'),
      onDeleteSave: () => {
        ctx.saves.clear();
        ctx.notify(tr('Data simpanan dihapus.'), 'info');
      },
      onToggleFullscreen: () => ctx.bus.emit('system:toggle-fullscreen'),
      onAudioSettings: () => {
        const audio = getAudio(this);
        if (audio) openAudioSettings(ui, audio, (lowPower) => ctx.bus.emit('settings:graphics-changed', { lowPower }), () => ctx.flushSave());
      },
      getSave: () => ctx.saves.summary(),
      cloud: ctx.cloud,
      onStore: () => openPremiumStore(ctx, ui),
      persistent: ctx.persistentStorage,
      // Multiplayer: modulnya dimuat hanya saat dibuka, jadi Single-player tidak terpengaruh.
      onMultiplayer: mpConfigured() ? () => this.openMultiplayer() : undefined,
    });

    this.cameras.main.fadeIn(500, 20, 15, 31);
    // Progres dari akun dimuat / status login berubah → perbarui tombol Lanjutkan & ikon akun.
    const offCloud = ctx.bus.on('cloud:save-replaced', () => this.menu.renderSaveButtons());
    let askedName = false;
    const offUser =
      ctx.cloud?.onChange(() => {
        this.menu.setSignedIn(Boolean(ctx.cloud?.user));
        // Baru login & belum punya username → minta sekali (mis. setelah login lewat redirect).
        if (ctx.cloud?.needsUsername && !askedName && !ui.hasOpenModal()) {
          askedName = true;
          openAccountPanel(ui, ctx.cloud);
        }
      }) ?? (() => undefined);
    this.menu.setSignedIn(Boolean(ctx.cloud?.user));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offCloud();
      offUser();
      this.menu.destroy();
      this.lighting.destroy();
      this.world.destroy();
    });
  }

  override update(time: number): void {
    // Kamera melayang pelan di sekitar gerobak.
    const { home } = this.world;
    this.cameras.main.centerOn(home.x + Math.sin(time / 5200) * 34, home.y - 12 + Math.cos(time / 7300) * 12);
    this.lighting.update(time);
  }

  private openMultiplayer(): void {
    if (this.starting) return;
    const ctx = getContext(this);
    const ui = getUI(this);
    this.menu.setBusy(true);
    track('multiplayer_open');
    void import('../ui/multiplayer/MultiplayerScreen')
      .then(({ openMultiplayer }) => {
        this.menu.hide();
        const screen = openMultiplayer(ui, { cloud: ctx.cloud, host: this, onClose: () => this.menu.show() });
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => screen.destroy());
      })
      .catch(() => {
        this.menu.setBusy(false);
        ui.toast(tr('Gagal membuka Multiplayer. Periksa koneksi internet.'), 'warning');
      });
  }

  /**
   * Lanjutkan / Mulai Baru. Akun yang tertaut harus dipegang perangkat ini dulu (satu perangkat aktif, 0.29.0):
   * bila dipegang perangkat lain, tampilkan dialog larangan.
   */
  private startGame(mode: 'new' | 'continue'): void {
    if (this.starting) return;
    const cloud = getContext(this).cloud;
    if (!cloud?.user) {
      this.beginGame(mode);
      return;
    }
    this.menu.setBusy(true);
    void cloud.prepareToPlay().then((r) => {
      if (!this.scene.isActive()) return;
      this.menu.setBusy(false);
      this.menu.renderSaveButtons();
      if (r === 'taken') this.askTakeOver(mode);
      else this.beginGame(mode);
    });
  }

  /** Akun sedang dipakai di perangkat lain: ambil alih atau keluar akun. */
  private askTakeOver(mode: 'new' | 'continue'): void {
    const ctx = getContext(this);
    const ui = getUI(this);
    const cloud = ctx.cloud!;
    ui.openModal({
      title: tr('Akun sedang dipakai di perangkat lain.'),
      body: tr('Akunmu sedang dipakai di {label}. Pilih "Main di perangkat ini" untuk melanjutkan di sini: perangkat lain akan kembali ke menu utama dan progres terakhir di akun dimuat ke perangkat ini.', { label: cloud.lockLabel || tr('perangkat lain') }),
      actions: [
        {
          label: tr('Keluar akun'),
          onClick: () => void cloud.signOut().then(() => this.menu.renderSaveButtons()).catch(() => ui.toast(tr('Gagal keluar akun. Coba lagi.'), 'warning')),
        },
        {
          label: tr('Main di perangkat ini'),
          variant: 'primary',
          onClick: () => {
            this.menu.setBusy(true);
            void cloud.takeOver().then((ok) => {
              if (!this.scene.isActive()) return;
              this.menu.setBusy(false);
              this.menu.renderSaveButtons();
              if (ok) this.beginGame(mode);
            });
          },
        },
      ],
    });
  }

  private beginGame(mode: 'new' | 'continue'): void {
    if (this.starting) return;
    const ctx = getContext(this);
    if (mode === 'continue') {
      const result = ctx.continueGame();
      if (!result.ok) {
        getUI(this).openModal({
          title: tr('Simpanan tidak bisa dimuat'),
          body: tr('{message} Data lama akan dicadangkan, lalu kamu bisa mulai permainan baru.', { message: result.message }),
          actions: [
            { label: tr('Batal') },
            {
              label: tr('Mulai baru'),
              variant: 'primary',
              onClick: () => {
                ctx.saves.quarantine();
                this.beginGame('new');
              },
            },
          ],
        });
        this.menu.renderSaveButtons();
        return;
      }
      track('game_continue', { day: ctx.store.get().calendar.day });
    } else {
      ctx.startNewGame();
      track('game_new');
    }
    this.starting = true;
    this.menu.setBusy(true);
    this.menu.hide();
    this.cameras.main.fadeOut(380, 20, 15, 31);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(SCENES.angkringan, {}));
  }
}
