import { hasNewAchievement, unlockAchievements, type AchievementDef } from '../systems/AchievementSystem';
import { formatRupiah } from '../utils/formatting';
import { CATALOG, type Catalog } from '../data/catalog';
import { GameActions } from '../systems/GameActions';
import { syncBranchNames } from '../systems/BranchSystem';
import { detectStorage, SaveError, SaveSystem, type StorageLike } from '../systems/SaveSystem';
import { EventBus } from './EventBus';
import type { GameEvents } from './GameEvents';
import { GameStore } from './GameStore';
import { tr } from '../i18n/i18n';
import { PremiumService } from '../premium/PremiumService';
import { portionsTotal } from '../premium/freeStock';
import { withCustomRecipes } from '../systems/CustomRecipeCatalog';

const AUTOSAVE_DELAY_MS = 1500;
/** Perubahan dengan alasan ini tidak memicu autosave. */
const NO_AUTOSAVE_REASONS = new Set(['load', 'title-screen']);

/**
 * Wadah layanan inti yang dibagikan ke semua scene & UI:
 * event bus, store, katalog data, aksi pemain, dan sistem save (dengan autosave).
 */
export class GameContext {
  readonly bus = new EventBus<GameEvents>();
  readonly store = new GameStore(this.bus);
  readonly catalog: Catalog;
  readonly actions: GameActions;
  readonly saves: SaveSystem;
  /** Diamond, hadiah harian, item, kepemilikan (profil perangkat, terpisah dari save). */
  readonly premium: PremiumService;
  /** False jika browser tidak mengizinkan LocalStorage (progres hanya bertahan selama tab terbuka). */
  readonly persistentStorage: boolean;
  /** Autosave hanya aktif selama sesi permainan berlangsung (bukan di menu utama). */
  private autosaveEnabled = false;
  /** Akun & simpan di awan (diisi di main.ts; null jika Firebase belum diatur). */
  cloud: import('../cloud/CloudSync').CloudSync | null = null;
  /** Server pembayaran QRIS (diisi di main.ts; null jika VITE_PAYMENT_API_URL kosong). */
  payments: import('../premium/payments/PaymentClient').PaymentSync | null = null;
  /** Kotak Surat akun (0.29.0); null = server pembayaran tidak dikonfigurasi. */
  mail: import('../premium/MailBox').MailBox | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private warnedSaveFailure = false;

  constructor(options: { storage?: StorageLike; catalog?: Catalog } = {}) {
    // Katalog hidup: resep racikan Food Lab di state langsung dikenali semua sistem & panel.
    this.catalog = withCustomRecipes(options.catalog ?? CATALOG, () => this.store.get().foodLab.recipes);
    const detected = options.storage ? { storage: options.storage, persistent: true } : detectStorage();
    this.saves = new SaveSystem(detected.storage, this.catalog);
    this.persistentStorage = detected.persistent;
    this.actions = new GameActions(
      this.store,
      this.catalog,
      (recipes) => {
        for (const r of recipes) this.notify(tr('Menu baru terbuka: {name}!', { name: r.name }), 'success', 4500);
      },
      (notice) => this.bus.emit('story:notice', notice),
      (stock) => {
        const branches = Object.keys(stock.branches).length;
        this.notify(
          branches
            ? tr('🎟️ Bonus premium: +{portions} porsi gratis untuk angkringan utama & {branches} cabang.', { portions: portionsTotal(stock), branches })
            : tr('🎟️ Bonus premium: +{portions} porsi gratis di papan Siap Dijual.', { portions: portionsTotal(stock) }),
          'success',
          4500,
        );
      },
      () => this.premium?.activeBoosterPassesNow() ?? [],
    );
    this.premium = new PremiumService(detected.storage, {
      store: this.store,
      catalog: this.catalog,
      running: () => this.autosaveEnabled,
      refreshGame: () => this.actions.refreshPremium(),
      notify: (message, kind) => this.notify(message, kind, 5000),
    });
    this.premium.profile.onChange((_p, reason) => this.bus.emit('profile:changed', { reason }));
    this.bus.on('state:changed', ({ reason, state }) => {
      if (this.autosaveEnabled && !NO_AUTOSAVE_REASONS.has(reason)) this.scheduleSave();
      // Monthly Pass: satu event penutupan hari (laporan harian final) → satu penutupan hari dikirim ke server.
      if (this.autosaveEnabled && reason === 'tutup' && state.lastReport && state.phase === 'evaluasi') this.premium.queueSettlement(state);
      // Pencapaian diperiksa setelah setiap perubahan (hanya saat sesi bermain).
      if (this.autosaveEnabled && reason !== 'pencapaian' && !state.bankrupt && hasNewAchievement(state)) {
        queueMicrotask(() => {
          let got: AchievementDef[] = [];
          this.store.update('pencapaian', (d) => {
            got = unlockAchievements(d);
          });
          for (const a of got) {
            this.notify(tr('{icon} Pencapaian: {name}! Hadiah {reward}', { icon: a.icon, name: a.name, reward: formatRupiah(a.reward) }), 'success', 5000);
            this.bus.emit('achievement:unlocked', { id: a.id });
          }
        });
      }
    });
  }

  notify(message: string, kind: GameEvents['notify']['kind'] = 'info', durationMs?: number): void {
    this.bus.emit('notify', durationMs === undefined ? { message, kind } : { message, kind, durationMs });
  }

  /** Mulai permainan baru (menimpa save lama). */
  startNewGame(locationId = 'main-street'): void {
    this.store.reset();
    if (locationId !== 'main-street') {
      this.store.update('lokasi', (d) => {
        d.mapId = locationId;
      });
    }
    this.autosaveEnabled = true;
    this.premium.syncSave();
    this.saveNow();
  }

  /** Lanjutkan dari save. Mengembalikan pesan error jika data rusak. */
  continueGame(): { ok: true } | { ok: false; message: string } {
    try {
      const state = this.saves.load();
      if (!state) return { ok: false, message: tr('Belum ada data simpanan.') };
      syncBranchNames(state);
      this.store.replace(state, 'load');
      this.actions.syncUnlocks();
      this.autosaveEnabled = true;
      // Status Pass di save selalu disamakan dengan kepemilikan di profil (save yang diedit tidak memberi Pass).
      this.premium.syncSave();
      return { ok: true };
    } catch (error) {
      if (error instanceof SaveError) return { ok: false, message: error.message };
      throw error;
    }
  }

  /** Permainan sedang berjalan (bukan di menu utama). */
  get autosaveRunning(): boolean {
    return this.autosaveEnabled;
  }

  /** Keluar ke menu utama: simpan dulu, lalu matikan autosave. */
  leaveToTitle(): void {
    if (this.autosaveEnabled) this.saveNow();
    this.autosaveEnabled = false;
  }

  /** Simpan segera jika permainan sedang berlangsung (dipanggil saat tab ditutup). */
  flushSave(): void {
    if (this.autosaveEnabled) this.saveNow();
  }

  saveNow(): boolean {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = null;
    const ok = this.saves.save(this.store.get());
    if (!ok && !this.warnedSaveFailure) {
      this.warnedSaveFailure = true;
      this.notify(tr('Progres gagal disimpan: penyimpanan browser penuh atau diblokir.'), 'error', 6000);
    }
    if (ok) this.bus.emit('save:completed', { savedAt: new Date().toISOString() });
    return ok;
  }

  /** Throttle: perubahan beruntun (mis. jam berjalan) tetap tersimpan paling lambat AUTOSAVE_DELAY_MS kemudian. */
  private scheduleSave(): void {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => this.saveNow(), AUTOSAVE_DELAY_MS);
  }
}

export const CONTEXT_REGISTRY_KEY = 'gameContext';
