import { BOOSTER_PASS_KINDS, CASH_PACKS, productById, themeById, TUTORIAL_REWARD, type BoosterPassDays, type BoosterPassKind, type ItemId, type ProductDef, type ThemeId } from '../config/premiumConfig';
import type { MpReward, MpTrack } from '../config/monthlyPassConfig';
import { APPLIED_OPS_LIMIT, type GameState } from '../core/GameState';
import type { GameStore } from '../core/GameStore';
import type { Catalog } from '../data/catalog';
import { GameRuleError } from '../systems/rules';
import type { StorageLike } from '../systems/SaveSystem';
import { formatRupiah } from '../utils/formatting';
import { addPremiumCash, addVoucher, applyDebtEraser, applyIngredientPack, applyMassStock, debtEraserCost, setDayBoosters, setPermBoosters, type LuckyResult } from './effects';
import { dailyRewardRate } from './modifiers';
import { availableRewards, settlementId, type MonthlySeasonView, type MonthlyView, type PendingSettlement, type SettleResult } from './monthly';
import { exclusiveDef, exclusiveName, ownedOfKind, type ExclusiveDef } from '../config/luckyExclusives';
import { luckyFreeAvailable, opReason, runOp, type AccountOpResult, type AccountSnapshot, type OpContext, type OpOutcome, type PremiumOp, type WalletState } from './ops';
import { contentLabel, localText, type LocalText, type OfferContent, type OfferDef, type OfferView } from './offers';
import {
  activeBoosterPasses,
  addItems,
  createProfile,
  creditDiamonds,
  dailyStatus,
  debitDiamonds,
  observeTime,
  ownsTheme,
  rewardFor,
  validateProfile,
  type AccountCache,
  type DailyStatus,
  PENDING_SETTLEMENTS_LIMIT,
  type PendingOp,
  type ProfileData,
  type RewardGrant,
} from './profile';
import { ProfileStore } from './ProfileStore';
import { tr } from '../i18n/i18n';
import { boosterPassName, itemName, themeLabel } from './names';

export { boosterPassName, itemName };

export type PremiumResult<T> = { ok: true; value: T; message: string } | { ok: false; code: string; message: string };

/** Sumber waktu untuk hadiah harian. Bisa disetel ke waktu server (lihat PaymentClient.syncTime). */
export class PremiumClock {
  /** Selisih waktu server − perangkat (ms). null = belum pernah sinkron (memakai jam perangkat). */
  offsetMs: number | null = null;
  constructor(private readonly deviceNow: () => number = Date.now) {}
  now(): number {
    return this.deviceNow() + (this.offsetMs ?? 0);
  }
  get trusted(): boolean {
    return this.offsetMs !== null;
  }
  /** Samakan dengan waktu server (`serverNow` = waktu server saat ini, sudah dikoreksi jeda jaringan). */
  syncTo(serverNow: number): void {
    this.offsetMs = serverNow - this.deviceNow();
  }
}

export interface PremiumHost {
  readonly store: GameStore;
  readonly catalog: Catalog;
  /** Permainan sedang berjalan (save aktif). */
  readonly running: () => boolean;
  /** Jalankan aksi ringan lewat GameActions supaya bonus stok Pass & pemeriksaan lain ikut berjalan. */
  readonly refreshGame: () => void;
  /** Pesan untuk pemain (transaksi tertunda yang selesai belakangan). */
  readonly notify?: (message: string, kind: 'success' | 'error' | 'info') => void;
}

/**
 * Penghubung ke dompet akun di server (dibuat PaymentSync). Penolakan aturan (diamond kurang, hadiah sudah
 * diklaim, permintaan tidak sah) dilempar sebagai GameRuleError = PASTI tidak dijalankan. Error lain (koneksi
 * putus, server sibuk) = hasil belum diketahui → operasi disimpan sebagai tertunda lalu dicek lagi.
 */
export interface AccountBackend {
  run(op: PremiumOp, key: string): Promise<AccountOpResult>;
  opStatus(key: string): Promise<{ outcome: OpOutcome | null; refunded: boolean; account: AccountSnapshot }>;
  refund(key: string): Promise<AccountSnapshot>;
  /** Status Monthly Pass akun (season berjalan & season sebelumnya selama masa klaim). */
  monthly(): Promise<MonthlyView>;
  /** Kirim satu penutupan hari ke server Monthly Pass (idempoten per ID). */
  settle(s: PendingSettlement): Promise<SettleResult>;
}

export type WalletMode = 'guest' | 'account';

interface EffectInfo {
  erased: number;
  portions: number;
  units: number;
}

type Settled = { state: 'applied'; info: EffectInfo } | { state: 'refunded'; code: string; message: string } | { state: 'kept' };

const EMPTY_WALLET: WalletState = (() => {
  const p = createProfile();
  return { wallet: p.wallet, items: p.items, boosters: p.boosters, daily: p.daily, flags: p.flags };
})();

/** Operasi tertunda yang lebih muda dari ini mungkin masih dalam perjalanan: belum dicek ulang. */
const PENDING_GRACE_MS = 30_000;

function newOpKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return `o${[...bytes].map((b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('')}`;
}

function fail(e: GameRuleError): { ok: false; code: string; message: string } {
  return { ok: false, code: e.code, message: e.message };
}

function mapResult<A, B>(r: PremiumResult<A>, f: (v: A) => B): PremiumResult<B> {
  return r.ok ? { ok: true, value: f(r.value), message: r.message } : r;
}

/**
 * Pengatur semua transaksi premium. Ada dua DOMPET:
 *
 * - TAMU (belum login atau server pembayaran tidak aktif): diamond/item/hadiah harian di profil perangkat.
 *   Satu transaksi = salin profil → jalankan operasi (src/premium/ops.ts) → ubah save → simpan profil.
 * - AKUN (login + server pembayaran aktif, 0.26.1): diamond/item/hadiah harian di SERVER, sama di semua
 *   perangkat. Satu transaksi = cek cepat di salinan → kirim operasi dengan kunci idempotensi → server
 *   memotong saldo & mengembalikan hasil → efek diterapkan ke save SEKALI (kunci dicatat di save).
 *   Koneksi putus di tengah jalan: operasi disimpan sebagai tertunda lalu dicek ke server (tidak dikirim ulang).
 *   Efek gagal diterapkan (mis. utang berubah): diamond dikembalikan lewat server.
 *
 * Transaksi gagal tidak pernah mengurangi saldo, dan efek tidak pernah diberikan tanpa saldo terpotong.
 */
export class PremiumService {
  readonly profile: ProfileStore;
  readonly clock: PremiumClock;
  private lastOp: { key: string; at: number } | null = null;
  private accountUid: string | null = null;
  private backend: AccountBackend | null = null;
  private resuming: Promise<void> | null = null;
  private claiming: Promise<number> | null = null;

  constructor(
    storage: StorageLike,
    private readonly host: PremiumHost,
    clock: PremiumClock = new PremiumClock(),
  ) {
    this.profile = new ProfileStore(storage);
    this.clock = clock;
  }

  get data(): Readonly<ProfileData> {
    return this.profile.get();
  }

  // ---------------------------------------------------------------- dompet aktif

  get mode(): WalletMode {
    return this.accountUid ? 'account' : 'guest';
  }

  /** uid akun yang dompetnya dipakai (null = tamu). */
  get uid(): string | null {
    return this.accountUid;
  }

  /** Dompet akun bisa dipakai sekarang (terhubung ke server). */
  get online(): boolean {
    return this.accountUid !== null && this.backend !== null;
  }

  /** Salinan dompet akun dari server (null = tamu / belum pernah dimuat). */
  get account(): Readonly<AccountCache> | null {
    const a = this.data.account;
    return this.accountUid && a?.uid === this.accountUid ? a : null;
  }

  /** Dompet akun sudah dimuat (minimal sekali) di perangkat ini. */
  get accountLoaded(): boolean {
    return this.account?.snapshot != null;
  }

  /** Dompet yang sedang dipakai: dompet akun (login) atau dompet tamu perangkat. */
  get wallet(): Readonly<WalletState> {
    if (this.accountUid) return this.account?.snapshot ?? EMPTY_WALLET;
    return this.data;
  }

  get diamonds(): number {
    return this.wallet.wallet.diamonds;
  }

  get items(): Readonly<Record<ItemId, number>> {
    return this.wallet.items;
  }

  /** Operasi dompet akun yang belum selesai di perangkat ini. */
  get pendingOps(): readonly PendingOp[] {
    return this.account?.pending ?? [];
  }

  /**
   * Angkringan Pass. Akun: kepemilikan dari server. Tamu: hanya Pass uji pengembang di perangkat ini
   * (Pass yang dibeli terikat ke akun, jadi tidak aktif setelah keluar dari akun).
   */
  ownsPass(): boolean {
    if (this.accountUid) return this.account?.snapshot?.pass === true;
    const pass = this.data.entitlements.pass;
    return pass?.owned === true && pass.source === 'dev';
  }

  /** Booster Pass permanen yang dimiliki. Akun: dari server. Tamu: hanya uji pengembang di perangkat ini. */
  perms(): BoosterPassKind[] {
    if (this.accountUid) return this.account?.snapshot?.perms ?? [];
    return this.data.entitlements.perms;
  }

  ownsPerm(kind: BoosterPassKind): boolean {
    return this.perms().includes(kind);
  }

  /** Booster Pass sementara yang aktif SEKARANG menurut jam tepercaya (server untuk akun). */
  activeBoosterPassesNow(): BoosterPassKind[] {
    return activeBoosterPasses(this.wallet.boosters, this.clock.now());
  }

  /** Waktu berakhir Booster Pass sementara per jenis (0 = tidak aktif). */
  boosterUntil(kind: BoosterPassKind): number {
    const until = this.wallet.boosters?.until[kind] ?? 0;
    return until > this.clock.now() ? until : 0;
  }

  ownsTheme(id: ThemeId): boolean {
    if (themeById(id)?.free) return true;
    if (this.accountUid) return this.account?.snapshot?.themes.includes(id) === true;
    return ownsTheme(this.data, id);
  }

  /**
   * Pakai dompet akun `uid` (null = tamu). `backend` null = dompet akun hanya bisa dilihat (offline / belum
   * terhubung). `signedOut` = pemain keluar dari akun: salinan dompet akun di perangkat ini dihapus.
   */
  setAccount(uid: string | null, backend: AccountBackend | null, opts: { signedOut?: boolean } = {}): void {
    const changed = uid !== this.accountUid;
    this.accountUid = uid;
    this.backend = uid ? backend : null;
    this.profile.update('account', (p) => {
      if (uid && p.account && p.account.uid !== uid) p.account = null;
      if (uid && !p.account) p.account = { uid, snapshot: null, syncedAt: 0, pending: [] };
      if (!uid && opts.signedOut) p.account = null;
    });
    if (changed) this.syncSave();
  }

  /** Simpan salinan dompet akun terbaru dari server (salinan yang lebih lama diabaikan). */
  applySnapshot(snap: AccountSnapshot): void {
    if (!this.accountUid || snap.uid !== this.accountUid) return;
    if (!this.clock.trusted && snap.serverNow > 0) this.clock.syncTo(snap.serverNow);
    const before = `${this.ownsPass()}|${this.perms().join()}|${this.activeBoosterPassesNow().join()}`;
    this.profile.update('account', (p) => {
      const cur = p.account?.uid === snap.uid ? p.account : null;
      if (cur?.snapshot && cur.snapshot.version > snap.version) return;
      p.account = { ...(cur ?? { pending: [] }), uid: snap.uid, snapshot: snap, syncedAt: Date.now(), pending: cur?.pending ?? [] };
    });
    if (before !== `${this.ownsPass()}|${this.perms().join()}|${this.activeBoosterPassesNow().join()}`) this.syncSave();
  }

  private updateAccount(reason: string, fn: (a: AccountCache) => void): void {
    this.profile.update(reason, (p) => {
      if (p.account && p.account.uid === this.accountUid) fn(p.account);
    });
  }

  private removePending(key: string): void {
    if (!this.account?.pending.some((p) => p.key === key)) return;
    this.updateAccount('account:pending', (a) => {
      a.pending = a.pending.filter((p) => p.key !== key);
    });
  }

  // ---------------------------------------------------------------- dompet tamu → akun

  /** Isi dompet tamu yang boleh dipindah ke akun (diamond pembelian lama tidak dihitung: sudah ada di akun). */
  guestImportable(): { diamonds: number; items: Partial<Record<ItemId, number>> } {
    const p = this.data;
    if (p.flags.importedTo) return { diamonds: 0, items: {} };
    const purchased = p.wallet.ledger.filter((t) => t.kind === 'credit' && t.source === 'purchase').reduce((s, t) => s + t.amount, 0);
    const items: Partial<Record<ItemId, number>> = {};
    for (const [id, n] of Object.entries(p.items) as [ItemId, number][]) if (n > 0) items[id] = n;
    return { diamonds: Math.max(0, p.wallet.diamonds - purchased), items };
  }

  /** Pemindahan berhasil: kosongkan dompet tamu (yang dipindah) dan tandai perangkat ini sudah dipindah. */
  finishGuestImport(uid: string, moved: { items: Partial<Record<ItemId, number>> }): void {
    this.profile.update('import', (p) => {
      if (p.wallet.diamonds > 0) debitDiamonds(p, p.wallet.diamonds, 'import', this.clock.now(), uid);
      for (const [id, n] of Object.entries(moved.items) as [ItemId, number][]) p.items[id] = Math.max(0, p.items[id] - n);
      p.flags.importedTo = uid;
    });
  }

  /** Perangkat ini tidak bisa dipindah lagi (sudah ke akun lain / batas akun): jangan coba terus. */
  skipGuestImport(reason: string): void {
    this.profile.update('import', (p) => {
      p.flags.importedTo = reason;
    });
  }

  // ---------------------------------------------------------------- transaksi

  /** Tolak aksi yang sama dalam 700 ms (klik ganda). */
  private guard(key: string): void {
    const now = Date.now();
    if (this.lastOp && this.lastOp.key === key && now - this.lastOp.at < 700) throw new GameRuleError('busy', tr('Transaksi sedang diproses.'));
    this.lastOp = { key, at: now };
  }

  /** Terapkan hasil operasi ke save. Melempar GameRuleError bila syarat game tidak terpenuhi. */
  private applyEffect(d: GameState, op: PremiumOp, outcome: OpOutcome): EffectInfo {
    const info: EffectInfo = { erased: 0, portions: 0, units: 0 };
    // Juga memastikan usaha masih berjalan (bukan bangkrut) untuk semua operasi.
    addPremiumCash(d, outcome.cash);
    if (op.type === 'debt_eraser') {
      // Harga dihitung ulang dari utang saat diterapkan: utang berubah = efek ditolak (diamond dikembalikan).
      if (debtEraserCost(d) !== op.cost) throw new GameRuleError('debt-changed', tr('Jumlah utang berubah. Coba lagi.'));
      info.erased = applyDebtEraser(d);
    }
    if (op.type === 'mass_stock') info.portions = Object.values(applyMassStock(d, this.host.catalog)).reduce((s, n) => s + n, 0);
    // Booster Pass sementara: masa aktifnya di dompet (waktu nyata); efeknya langsung berlaku di hari game ini.
    if (outcome.boosterPass) setDayBoosters(d, [...this.activeBoosterPassesNow(), outcome.boosterPass.kind]);
    // Booster dari isi penawaran (Toko Dinamis) juga langsung berlaku di hari game ini.
    if (outcome.offer?.boosters.length) setDayBoosters(d, [...this.activeBoosterPassesNow(), ...outcome.offer.boosters.map((b) => b.kind)]);
    if (outcome.mail?.boosters.length) setDayBoosters(d, [...this.activeBoosterPassesNow(), ...outcome.mail.boosters.map((b) => b.kind)]);
    if (outcome.ingredientPack) info.units = applyIngredientPack(d, this.host.catalog, 1, outcome.ingredientPack === 'premium');
    if (outcome.voucher) addVoucher(d, outcome.voucher);
    if (outcome.prize?.kind === 'exclusive') unlockExclusiveRecipes(d, [outcome.prize.id]);
    return info;
  }

  private message(op: PremiumOp, outcome: OpOutcome, info: EffectInfo): string {
    if (outcome.offer) {
      const vars = { name: localText(outcome.offer.name), items: outcome.offer.contents.map(contentLabel).join(', ') };
      return op.type === 'offer_buy' ? tr('{name} dibeli: {items}.', vars) : tr('Isi {name} diterima: {items}.', vars);
    }
    if (outcome.mail) return tr('Hadiah surat "{title}" diterima: {items}.', { title: localText(outcome.mail.title), items: outcome.mail.contents.map(contentLabel).join(', ') });
    if (outcome.prize) return luckyMessage(outcome.prize);
    if (outcome.boosterPass) return boosterPassMessage(outcome.boosterPass.kind, outcome.boosterPass.until);
    if (outcome.mpReward) return tr('Hadiah Monthly Pass level {level} diterima: {reward}.', { level: outcome.mpReward.level, reward: mpRewardLabel(outcome.mpReward.reward) });
    if (outcome.voucher) return outcome.voucher === 'upgrade' ? tr('Voucher Upgrade siap dipakai di menu Upgrade.') : tr('Voucher Ekspansi Cabang siap dipakai saat membuka cabang.');
    switch (op.type) {
      case 'cash_pack':
        return tr('{cash} masuk ke kas.', { cash: formatRupiah(outcome.cash) });
      case 'debt_eraser':
        return tr('Utang {debt} dihapus. Deposito tidak berubah.', { debt: formatRupiah(info.erased) });
      case 'mass_stock':
        return tr('{portions} porsi ditambahkan ke papan Siap Dijual.', { portions: info.portions });
      case 'use_item':
        return tr('Paket bahan dibuka: {units} satuan bahan masuk gudang.', { units: info.units });
      case 'booster_pass':
        return '';
      case 'daily':
        return tr('Hadiah hari ke-{day} diterima!', { day: outcome.grant?.cycleDay ?? 1 });
      case 'tutorial':
        return tr('Hadiah tutorial: {cash} dan {diamonds} diamond!', { cash: formatRupiah(TUTORIAL_REWARD.cash), diamonds: TUTORIAL_REWARD.diamonds });
      default:
        return '';
    }
  }

  /**
   * `extra` = konteks tambahan untuk cek cepat di salinan (penawaran dari server). Keputusan tetap di server,
   * yang membaca penawaran & pembelian dari databasenya sendiri.
   */
  private async perform(op: PremiumOp, extra: Pick<OpContext, 'offer' | 'offerClaim' | 'mailClaim'> = {}): Promise<PremiumResult<OpOutcome>> {
    const reason = opReason(op);
    try {
      this.guard(reason);
      if (!this.host.running()) throw new GameRuleError('no-game', tr('Masuk ke permainan dulu.'));
      return this.accountUid ? await this.performRemote(op, extra) : this.performLocal(op, reason);
    } catch (error) {
      if (error instanceof GameRuleError) return fail(error);
      throw error;
    }
  }

  /** Dompet tamu: profil perangkat + save dalam satu transaksi. */
  private performLocal(op: PremiumOp, reason: string): PremiumResult<OpOutcome> {
    const draft = this.profile.snapshot();
    if (op.type === 'mp_claim') throw new GameRuleError('login', tr('Monthly Pass butuh akun. Masuk ke akun dulu.'));
    if (op.type === 'offer_buy' || op.type === 'offer_claim') throw new GameRuleError('login', tr('Penawaran butuh akun. Masuk ke akun dulu.'));
    if (op.type === 'mail_claim') throw new GameRuleError('login', tr('Kotak Surat butuh akun. Masuk ke akun dulu.'));
    const outcome = runOp(draft, op, { now: this.clock.now(), ownsPass: this.ownsPass(), perms: this.perms() });
    validateProfile(draft);
    const tampered = draft.tampered === true;
    let info: EffectInfo = { erased: 0, portions: 0, units: 0 };
    this.host.store.update(`premium:${reason}`, (d) => {
      info = this.applyEffect(d, op, outcome);
      // Efek dari profil yang diubah di luar game ikut menandai save (tidak masuk leaderboard).
      if (tampered) d.tampered = true;
    });
    this.profile.commit(draft, reason);
    this.host.refreshGame();
    return { ok: true, value: outcome, message: this.message(op, outcome, info) };
  }

  /** Dompet akun: server memutuskan, game menerapkan efek tepat sekali. */
  private async performRemote(op: PremiumOp, extra: Pick<OpContext, 'offer' | 'offerClaim' | 'mailClaim'>): Promise<PremiumResult<OpOutcome>> {
    if (this.pendingOps.length) await this.resumePending();
    const backend = this.backend;
    const snap = this.account?.snapshot;
    if (!backend || !snap) throw new GameRuleError('offline', tr('Dompet akun belum terhubung ke server. Periksa koneksi internet lalu coba lagi.'));
    // Cek cepat di salinan (keputusan tetap di server): saldo/item kurang tidak perlu dikirim.
    const monthly = op.type === 'mp_claim' ? this.monthlySeason(op.season) ?? undefined : undefined;
    const predicted = runOp(structuredClone(snap) as WalletState, op, { now: this.clock.now(), ownsPass: snap.pass, perms: snap.perms, monthly, ...extra });
    // Uji efek di salinan save: syarat game yang tidak terpenuhi ditolak SEBELUM diamond dipotong.
    this.applyEffect(structuredClone(this.host.store.get()) as GameState, op, predicted);
    const key = newOpKey();
    this.updateAccount('account:pending', (a) => void a.pending.push({ key, op, at: Date.now() }));
    let res: AccountOpResult;
    try {
      res = await backend.run(op, key);
    } catch (error) {
      if (error instanceof GameRuleError) {
        this.removePending(key);
        throw error;
      }
      return { ok: false, code: 'unconfirmed', message: tr('Koneksi terputus sebelum transaksi selesai. Game akan mengecek lagi otomatis, dan diamond tidak akan terpotong dua kali.') };
    }
    this.applySnapshot(res.account);
    this.updateAccount('account:pending', (a) => {
      const p = a.pending.find((x) => x.key === key);
      if (p) p.outcome = res.outcome;
    });
    const settled = await this.settle(key, op, res.outcome);
    if (settled.state === 'applied') return { ok: true, value: res.outcome, message: this.message(op, res.outcome, settled.info) };
    if (settled.state === 'refunded') return { ok: false, code: settled.code, message: tr('{reason} Diamond dikembalikan.', { reason: settled.message }) };
    return { ok: false, code: 'unsettled', message: tr('Transaksi sudah tercatat di akun, tapi hasilnya belum masuk ke game. Game akan mencoba lagi.') };
  }

  /** Terapkan efek operasi akun ke save tepat sekali (kunci dicatat di save). */
  private async settle(key: string, op: PremiumOp, outcome: OpOutcome): Promise<Settled> {
    if (!this.host.running()) return { state: 'kept' };
    let info: EffectInfo = { erased: 0, portions: 0, units: 0 };
    try {
      this.host.store.update(`premium:${opReason(op)}`, (d) => {
        if (d.premium.appliedOps.includes(key)) return;
        info = this.applyEffect(d, op, outcome);
        d.premium.appliedOps.push(key);
        if (d.premium.appliedOps.length > APPLIED_OPS_LIMIT) d.premium.appliedOps.splice(0, d.premium.appliedOps.length - APPLIED_OPS_LIMIT);
      });
    } catch (error) {
      if (!(error instanceof GameRuleError)) throw error;
      if (!outcome.refundable) {
        // Hanya uang kas/hadiah (selalu bisa diterapkan selama usaha berjalan): coba lagi nanti.
        return { state: 'kept' };
      }
      if (!this.backend) return { state: 'kept' };
      try {
        this.applySnapshot(await this.backend.refund(key));
      } catch (refundError) {
        if (refundError instanceof GameRuleError) {
          this.removePending(key);
          return { state: 'refunded', code: error.code, message: error.message };
        }
        return { state: 'kept' };
      }
      this.removePending(key);
      return { state: 'refunded', code: error.code, message: error.message };
    }
    this.removePending(key);
    this.host.refreshGame();
    return { state: 'applied', info };
  }

  /**
   * Selesaikan operasi akun yang tertunda (koneksi putus / game ditutup di tengah transaksi).
   * Operasi TIDAK dikirim ulang: game menanyakan hasilnya ke server, lalu menerapkan efeknya bila sudah terjadi.
   */
  resumePending(): Promise<void> {
    this.resuming ??= this.doResume().finally(() => {
      this.resuming = null;
    });
    return this.resuming;
  }

  private async doResume(): Promise<void> {
    const backend = this.backend;
    if (!backend) return;
    for (const p of [...this.pendingOps]) {
      let outcome = p.outcome;
      if (!outcome) {
        if (Date.now() - p.at < PENDING_GRACE_MS) continue;
        let st;
        try {
          st = await backend.opStatus(p.key);
        } catch (error) {
          if (error instanceof GameRuleError) this.removePending(p.key);
          continue;
        }
        this.applySnapshot(st.account);
        if (!st.outcome || st.refunded) {
          this.removePending(p.key);
          continue;
        }
        const found = st.outcome;
        outcome = found;
        this.updateAccount('account:pending', (a) => {
          const x = a.pending.find((y) => y.key === p.key);
          if (x) x.outcome = found;
        });
      }
      const r = await this.settle(p.key, p.op, outcome);
      if (r.state === 'applied') this.host.notify?.(tr('Transaksi tertunda selesai: {text}', { text: this.message(p.op, outcome, r.info) }), 'success');
      if (r.state === 'refunded') this.host.notify?.(tr('{reason} Diamond dikembalikan.', { reason: r.message }), 'info');
    }
  }

  // ---------------------------------------------------------------- Pass & save

  /**
   * Samakan status Pass di save dengan kepemilikan (akun atau perangkat). Dipanggil saat permainan dimulai/dimuat
   * dan setelah kepemilikan berubah. Save yang diedit agar Pass aktif akan dikembalikan ke status sebenarnya.
   */
  syncSave(): void {
    if (!this.host.running()) return;
    const owns = this.ownsPass();
    const perms = this.perms();
    const active = this.activeBoosterPassesNow();
    const s = this.host.store.get();
    const probe = structuredClone(s) as GameState;
    const collection = this.collection;
    const changed = setPermBoosters(probe, perms) || setDayBoosters(probe, active) || unlockExclusiveRecipes(probe, collection);
    if (changed || s.premium.passActive !== owns || (owns && this.data.tampered && !s.tampered)) {
      this.host.store.update('premium:sync', (d) => {
        d.premium.passActive = owns;
        // Booster permanen & Booster Pass hari ini selalu dihitung ulang dari akun/dompet (save yang diedit tidak berpengaruh).
        setPermBoosters(d, perms);
        setDayBoosters(d, active);
        // Resep hadiah khas mengikuti koleksi dompet (juga yang didapat di perangkat lain).
        unlockExclusiveRecipes(d, collection);
        if (owns && this.data.tampered) d.tampered = true;
      });
    }
    this.host.refreshGame();
    if (this.online && this.pendingOps.length) void this.resumePending();
    if (this.online && this.account?.settlements?.length) void this.flushSettlements();
    if (this.online && s.premium.tutorialRewardDue) void this.payTutorialDue();
    if (this.online && this.account?.snapshot?.offers?.length) void this.claimOffers();
  }

  /** Hadiah tutorial yang tertunda karena dompet akun offline saat tutorial selesai. */
  private async payTutorialDue(): Promise<void> {
    const res = await this.grantTutorialReward();
    if (!res.ok && res.code !== 'claimed') return;
    if (this.host.running()) this.host.store.update('premium:tutorial-due', (d) => void delete d.premium.tutorialRewardDue);
    if (res.ok && res.value) this.host.notify?.(res.message, 'success');
  }

  // ---------------------------------------------------------------- Toko Dinamis (penawaran)

  /** Beli penawaran berharga diamond. Server membaca harga, isi & batas dari databasenya; `view` hanya untuk cek cepat. */
  async buyOffer(view: OfferView): Promise<PremiumResult<OpOutcome>> {
    if (view.priceKind !== 'diamonds') return { ok: false, code: 'offer-qris', message: tr('Penawaran ini dibayar dengan QRIS.') };
    const { bought, ...rest } = view;
    const def: OfferDef = { ...rest, sort: 0, active: true };
    return this.perform({ type: 'offer_buy', offerId: view.id }, { offer: { def, bought: bought ?? 0 } });
  }

  /**
   * Terima isi penawaran QRIS yang sudah lunas tetapi belum masuk dompet akun (daftar dari server di salinan dompet).
   * Dipanggil otomatis saat dompet dimuat/dipulihkan & saat permainan dimulai. Uang kas masuk ke permainan yang
   * sedang dimainkan, tepat sekali (kunci operasi dicatat di save). Mengembalikan jumlah paket yang diterima.
   */
  claimOffers(): Promise<number> {
    this.claiming ??= this.doClaimOffers().finally(() => {
      this.claiming = null;
    });
    return this.claiming;
  }

  private async doClaimOffers(): Promise<number> {
    await Promise.resolve(); // pastikan `claiming` sudah terisi sebelum transaksi pertama
    let claimed = 0;
    if (!this.online || !this.host.running()) return claimed;
    for (const c of [...(this.account?.snapshot?.offers ?? [])]) {
      // Klaim yang sedang dicek (koneksi putus sebelumnya) diselesaikan oleh resumePending, bukan dikirim ulang.
      if (this.pendingOps.some((p) => p.op.type === 'offer_claim' && p.op.purchaseId === c.purchaseId)) continue;
      const res = await this.perform({ type: 'offer_claim', purchaseId: c.purchaseId }, { offerClaim: c });
      if (res.ok) {
        claimed++;
        this.host.notify?.(res.message, 'success');
        continue;
      }
      if (res.code === 'offer-claimed' || res.code === 'not_found') {
        // Sudah diterima (mis. di perangkat lain): buang dari salinan.
        this.updateAccount('account:offers', (a) => {
          if (a.snapshot?.offers) a.snapshot.offers = a.snapshot.offers.filter((x) => x.purchaseId !== c.purchaseId);
        });
        continue;
      }
      break; // usaha tidak berjalan / offline: dicoba lagi nanti
    }
    return claimed;
  }

  // ---------------------------------------------------------------- Kotak Surat (0.29.0)

  /**
   * Klaim hadiah surat admin/redeem. Server membaca isi surat dari databasenya; `mail` hanya untuk cek cepat.
   * Hadiah season lalu (surat sistem) diklaim lewat claimAllMonthly, bukan di sini.
   */
  async claimMail(mail: { id: string; title: LocalText | null; contents: OfferContent[] }): Promise<PremiumResult<OpOutcome>> {
    if (!mail.title || !mail.contents.length) return { ok: false, code: 'mail-empty', message: tr('Surat ini tidak berisi hadiah.') };
    return this.perform({ type: 'mail_claim', mailId: mail.id }, { mailClaim: { mailId: mail.id, title: mail.title, contents: mail.contents } });
  }

  // ---------------------------------------------------------------- Diamond Shop

  async exchangeCash(packId: string): Promise<PremiumResult<number>> {
    if (!CASH_PACKS.some((p) => p.id === packId)) return { ok: false, code: 'unknown', message: tr('Paket tidak dikenal.') };
    return mapResult(await this.perform({ type: 'cash_pack', packId }), (o) => o.cash);
  }

  async eraseDebt(): Promise<PremiumResult<number>> {
    const cost = debtEraserCost(this.host.store.get());
    if (!cost) return { ok: false, code: 'no-loan', message: tr('Tidak ada pinjaman aktif.') };
    return mapResult(await this.perform({ type: 'debt_eraser', cost }), (o) => o.spent);
  }

  async massStock(): Promise<PremiumResult<number>> {
    return mapResult(await this.perform({ type: 'mass_stock' }), (o) => o.spent);
  }

  /** Beli Booster Pass sementara `days` hari dunia nyata (diperpanjang bila masih aktif). */
  async buyBoosterPass(kind: BoosterPassKind, days: BoosterPassDays): Promise<PremiumResult<number>> {
    if (!BOOSTER_PASS_KINDS.includes(kind)) return { ok: false, code: 'unknown', message: tr('Booster tidak dikenal.') };
    return mapResult(await this.perform({ type: 'booster_pass', kind, days }), (o) => o.boosterPass?.until ?? 0);
  }

  async buyLuckyBox(): Promise<PremiumResult<LuckyResult>> {
    return mapResult(await this.perform({ type: 'lucky_box' }), (o) => o.prize!);
  }

  /** Buka Lucky Box gratis hari ini. */
  async openLuckyFree(): Promise<PremiumResult<LuckyResult>> {
    return mapResult(await this.perform({ type: 'lucky_free' }), (o) => o.prize!);
  }

  /** Buka Lucky Box dari inventaris (hasilnya untuk animasi buka kotak). */
  async openLuckyItem(id: 'lucky_box' | 'lucky_box_special' | 'lucky_box_premium'): Promise<PremiumResult<LuckyResult>> {
    return mapResult(await this.perform({ type: 'use_item', item: id }), (o) => o.prize!);
  }

  /**
   * Buka beberapa Lucky Box berturut-turut (dibeli dengan diamond atau dari inventaris).
   * Tiap kotak tetap satu operasi sendiri; berhenti di kegagalan pertama dan mengembalikan yang sudah terbuka.
   */
  async openLuckyBatch(box: 'lucky_box' | 'lucky_box_special' | 'lucky_box_premium', from: 'buy' | 'item', count: number): Promise<{ prizes: LuckyResult[]; error: string | null }> {
    const prizes: LuckyResult[] = [];
    for (let i = 0; i < count; i++) {
      // Penjaga klik ganda menolak operasi identik dalam 700 ms; di sini pengulangan memang disengaja.
      if (i > 0) this.lastOp = null;
      const res = from === 'buy' ? await this.buyLuckyBox() : await this.openLuckyItem(box);
      if (!res.ok) return { prizes, error: res.message };
      prizes.push(res.value);
    }
    return { prizes, error: null };
  }

  /** Lucky Box gratis hari ini belum dibuka (jam server untuk akun). */
  luckyFreeReady(): boolean {
    if (this.accountUid && !this.account?.snapshot) return false;
    return luckyFreeAvailable(this.wallet, this.clock.now());
  }

  /** Hadiah khas Lucky Box yang dimiliki dompet ini. */
  get collection(): readonly string[] {
    return this.wallet.flags.collection;
  }

  /** Kosmetik yang dipakai (hanya yang masih dimiliki dompet ini). */
  equippedCosmetic(kind: 'cart' | 'canopy'): ExclusiveDef | null {
    const id = this.data.entitlements.cosmetics[kind];
    return id && this.collection.includes(id) ? exclusiveDef(id) ?? null : null;
  }

  /** Varian objek peta dari kosmetik yang dipakai, mis. { cart: 'lurik' }. */
  cosmeticVariants(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const kind of ['cart', 'canopy'] as const) {
      const e = this.equippedCosmetic(kind);
      if (e) out[kind] = e.ref;
    }
    return out;
  }

  /** Pakai kosmetik hadiah khas, atau lepas (`id` null) untuk kembali ke tampilan upgrade. */
  setCosmetic(kind: 'cart' | 'canopy', id: string | null): PremiumResult<string | null> {
    if (id !== null) {
      const def = exclusiveDef(id);
      if (!def || def.kind !== kind) return { ok: false, code: 'unknown', message: tr('Kosmetik tidak dikenal.') };
      if (!this.collection.includes(id)) return { ok: false, code: 'not-owned', message: tr('Kosmetik ini belum dimiliki.') };
    }
    this.profile.update('cosmetic', (p) => {
      p.entitlements.cosmetics[kind] = id;
    });
    const def = id ? exclusiveDef(id) : null;
    return { ok: true, value: id, message: def ? tr('{name} dipakai.', { name: exclusiveName(def) }) : tr('Kembali ke tampilan bawaan.') };
  }

  /** Pakai item dari inventaris premium. */
  async useItem(id: ItemId): Promise<PremiumResult<string>> {
    const res = await this.perform({ type: 'use_item', item: id });
    return res.ok ? { ok: true, value: res.message, message: res.message } : res;
  }

  // ---------------------------------------------------------------- hadiah harian

  dailyStatus(): DailyStatus {
    const now = this.clock.now();
    if (this.accountUid && !this.account?.snapshot) return { ...dailyStatus(EMPTY_WALLET.daily, now), canClaim: false, block: 'offline' };
    // Dompet akun: server yang memutuskan dengan jamnya sendiri, jadi deteksi "jam mundur" perangkat tidak dipakai.
    const st = dailyStatus(this.accountUid ? { ...this.wallet.daily, maxSeenMs: 0 } : this.wallet.daily, now);
    if (this.accountUid && !this.online && st.canClaim) return { ...st, canClaim: false, block: 'offline' };
    return st;
  }

  /** Pratinjau hadiah untuk hari siklus tertentu (memperhitungkan Pass). */
  dailyPreview(cycleDay: number): RewardGrant {
    return rewardFor(cycleDay, this.dailyBonusRate());
  }

  /** Bonus hadiah harian saat ini dari semua sumber (Pass, Booster Pass permanen & sementara aktif). */
  dailyBonusRate(): number {
    return dailyRewardRate({ pass: this.ownsPass(), perms: this.perms(), boosters: this.activeBoosterPassesNow() });
  }

  async claimDaily(): Promise<PremiumResult<RewardGrant>> {
    return mapResult(await this.perform({ type: 'daily' }), (o) => o.grant!);
  }

  /** Catat waktu terlihat (deteksi jam mundur, hanya dompet tamu). Dipanggil saat panel hadiah dibuka. */
  observeTime(): void {
    if (this.accountUid) return;
    const now = this.clock.now();
    if (now > this.data.daily.maxSeenMs + 60_000) this.profile.update('time', (p) => void observeTime(p, now));
  }

  // ---------------------------------------------------------------- tutorial

  /** Hadiah tutorial, sekali per akun (login) atau per profil perangkat (tamu). */
  async grantTutorialReward(): Promise<PremiumResult<boolean>> {
    const already = { ok: true as const, value: false, message: tr('Hadiah tutorial sudah pernah diterima.') };
    if (this.wallet.flags.tutorialRewarded) return already;
    const res = await this.perform({ type: 'tutorial' });
    if (!res.ok && res.code === 'claimed') return already;
    return mapResult(res, () => true);
  }

  // ---------------------------------------------------------------- Monthly Pass (0.27.0, wajib login)

  /** Status Monthly Pass terakhir dari server (null = belum dimuat / tamu). */
  get monthly(): Readonly<MonthlyView> | null {
    return this.account?.monthly ?? null;
  }

  /** Status satu season (berjalan atau sebelumnya selama masa klaim). */
  monthlySeason(season: number): MonthlySeasonView | null {
    const m = this.monthly;
    if (!m) return null;
    if (m.current?.season === season) return m.current;
    if (m.previous?.season === season) return m.previous;
    return null;
  }

  private storeMonthly(view: MonthlyView): void {
    if (!this.accountUid) return;
    if (!this.clock.trusted && view.serverNow > 0) this.clock.syncTo(view.serverNow);
    this.updateAccount('account:monthly', (a) => {
      a.monthly = view;
    });
  }

  /** Muat ulang status Monthly Pass dari server. */
  async refreshMonthly(): Promise<PremiumResult<MonthlyView>> {
    if (!this.accountUid) return { ok: false, code: 'login', message: tr('Monthly Pass butuh akun. Masuk ke akun dulu.') };
    if (!this.backend) return { ok: false, code: 'offline', message: tr('Monthly Pass butuh koneksi ke server.') };
    try {
      const view = await this.backend.monthly();
      this.storeMonthly(view);
      return { ok: true, value: view, message: '' };
    } catch (error) {
      if (error instanceof GameRuleError) return fail(error);
      return { ok: false, code: 'offline', message: tr('Monthly Pass belum bisa dimuat. Periksa koneksi internet.') };
    }
  }

  /** Klaim satu hadiah Monthly Pass (server memeriksa level, season, & kepemilikan Paid Track). */
  async claimMonthly(season: number, level: number, track: MpTrack): Promise<PremiumResult<OpOutcome>> {
    const res = await this.perform({ type: 'mp_claim', season, level, track });
    if (res.ok || res.code === 'claimed') void this.refreshMonthly();
    return res;
  }

  /** Klaim semua hadiah yang tersedia di satu season, satu per satu (berhenti di kegagalan pertama). */
  async claimAllMonthly(season: number): Promise<{ claimed: number; rewards: MpReward[]; error: string | null }> {
    const st = this.monthlySeason(season);
    if (!st) return { claimed: 0, rewards: [], error: tr('Monthly Pass belum dimuat.') };
    const rewards: MpReward[] = [];
    for (const r of availableRewards(st)) {
      const res = await this.perform({ type: 'mp_claim', season, level: r.level, track: r.track });
      if (!res.ok) {
        void this.refreshMonthly();
        return { claimed: rewards.length, rewards, error: res.message };
      }
      if (res.value.mpReward) rewards.push(res.value.mpReward.reward);
    }
    void this.refreshMonthly();
    return { claimed: rewards.length, rewards, error: null };
  }

  /**
   * Catat penutupan hari game (laporan harian final) untuk Monthly Pass. Dipanggil SEKALI dari event tutup hari.
   * Disimpan dulu di perangkat lalu dikirim; server menghitung tiap ID (runId:hari) satu kali, jadi reload,
   * membuka laporan lagi, atau mengirim ulang tidak menambah poin. Tamu tidak ikut Monthly Pass (K2).
   */
  queueSettlement(state: Readonly<GameState>): void {
    if (!this.accountUid || !state.lastReport) return;
    const r = state.lastReport;
    const entry: PendingSettlement = {
      id: settlementId(state.runId, r.day),
      day: r.day,
      revenue: Math.round(r.revenue),
      netProfit: Math.round(r.netProfit),
      satisfaction: Math.round(r.avgSatisfaction * 10) / 10,
      tampered: state.tampered === true,
      at: Date.now(),
    };
    this.updateAccount('account:settle', (a) => {
      const list = a.settlements ?? [];
      if (list.some((x) => x.id === entry.id)) return;
      list.push(entry);
      if (list.length > PENDING_SETTLEMENTS_LIMIT) list.splice(0, list.length - PENDING_SETTLEMENTS_LIMIT);
      a.settlements = list;
    });
    void this.flushSettlements();
  }

  private flushing: Promise<void> | null = null;

  /** Kirim penutupan hari yang tertunda (urut). Gagal koneksi → dicoba lagi nanti. */
  flushSettlements(): Promise<void> {
    this.flushing ??= this.doFlush().finally(() => {
      this.flushing = null;
    });
    return this.flushing;
  }

  private async doFlush(): Promise<void> {
    const backend = this.backend;
    if (!backend) return;
    for (const s of [...(this.account?.settlements ?? [])]) {
      let res: SettleResult;
      try {
        res = await backend.settle(s);
      } catch (error) {
        // Ditolak aturan (data tidak sah) → buang; gangguan koneksi → simpan untuk dicoba lagi.
        if (error instanceof GameRuleError) this.dropSettlement(s.id);
        return;
      }
      this.dropSettlement(s.id);
      this.storeMonthly(res.view);
      if (res.status === 'counted' && res.points > 0) this.host.notify?.(tr('Monthly Pass: +{points} poin dari Hari {day}.', { points: res.points, day: s.day }), 'info');
    }
  }

  private dropSettlement(id: string): void {
    this.updateAccount('account:settle', (a) => {
      a.settlements = (a.settlements ?? []).filter((x) => x.id !== id);
    });
  }

  // ---------------------------------------------------------------- tema

  setTheme(id: ThemeId): PremiumResult<ThemeId> {
    if (!themeById(id)) return { ok: false, code: 'unknown', message: tr('Tema tidak dikenal.') };
    if (!this.ownsTheme(id)) return { ok: false, code: 'not-owned', message: tr('Tema ini belum dimiliki.') };
    this.profile.update('theme', (p) => {
      p.entitlements.activeTheme = id;
    });
    return { ok: true, value: id, message: tr('Tema {name} dipakai.', { name: themeById(id)!.name }) };
  }

  // ---------------------------------------------------------------- uji pengembang (dompet tamu)

  /**
   * Beri produk ke profil PERANGKAT (dompet tamu). Dipakai uji pengembang. Produk yang dibeli sungguhan
   * tidak lewat sini: masuk dompet akun di server dan terbaca lewat applySnapshot.
   */
  applyVerifiedProduct(product: ProductDef, ref: { orderId: string | null; grantId?: string; diamonds?: number; source: 'payment' | 'restore' | 'dev' }): boolean {
    let changed = false;
    this.profile.update('entitlement', (p) => {
      const now = this.clock.now();
      if (product.kind === 'theme' && product.themeId && !p.entitlements.themes.includes(product.themeId)) {
        p.entitlements.themes.push(product.themeId);
        changed = true;
      }
      if (product.kind === 'perm_booster' && product.booster && ref.source === 'dev' && !p.entitlements.perms.includes(product.booster)) {
        p.entitlements.perms.push(product.booster);
        changed = true;
      }
      if (product.kind === 'pass' && (!p.entitlements.pass || (ref.source === 'dev' && p.entitlements.pass.source !== 'dev'))) {
        p.entitlements.pass = { owned: true, source: ref.source, orderId: ref.orderId, at: now };
        changed = true;
      }
      if (product.kind === 'diamonds' && ref.grantId && !p.payments.claimedGrants.includes(ref.grantId)) {
        p.payments.claimedGrants.push(ref.grantId);
        creditDiamonds(p, ref.diamonds ?? (product.diamonds ?? 0) + (product.bonusDiamonds ?? 0), ref.source === 'dev' ? 'dev' : 'purchase', now, ref.orderId ?? ref.grantId);
        changed = true;
      }
    });
    if (product.kind === 'pass' || product.kind === 'perm_booster') this.syncSave();
    return changed;
  }

  /** Hanya untuk server pengembangan lokal (`npm run dev`): beri produk tanpa pembayaran untuk menguji efeknya. */
  devGrant(productId: string): boolean {
    if (!import.meta.env.DEV) return false;
    const product = productById(productId);
    if (!product) return false;
    return this.applyVerifiedProduct(product, { orderId: null, grantId: product.kind === 'diamonds' ? `dev-${Date.now()}` : undefined, source: 'dev' });
  }

  devDiamonds(amount: number): void {
    if (!import.meta.env.DEV) return;
    this.profile.update('dev', (p) => void creditDiamonds(p, amount, 'dev', this.clock.now()));
  }

  /** Uji pengembang: tambah item ke dompet tamu. */
  devItems(items: Partial<Record<ItemId, number>>): void {
    if (!import.meta.env.DEV) return;
    this.profile.update('dev', (p) => addItems(p, items));
  }
}

function boosterPassMessage(kind: BoosterPassKind, until: number): string {
  return tr('{name} aktif sampai {until}.', { name: boosterPassName(kind), until: new Date(until).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) });
}

/** Nama hadiah Monthly Pass singkat (kartu & notifikasi). */
export function mpRewardLabel(r: MpReward): string {
  switch (r.kind) {
    case 'cash':
      return formatRupiah(r.amount);
    case 'diamonds':
      return tr('{n} diamond', { n: r.amount });
    case 'item':
      return r.qty > 1 ? tr('{name} ×{n}', { name: itemName(r.item), n: r.qty }) : itemName(r.item);
    case 'theme':
      return themeLabel(r.themeId);
    case 'badge':
      return tr('Lencana Juragan Bulanan');
  }
}

/** Buka resep hadiah khas yang dimiliki di save. true = ada yang baru terbuka. */
export function unlockExclusiveRecipes(d: GameState, collection: readonly string[]): boolean {
  let changed = false;
  for (const e of ownedOfKind(collection, 'recipe')) {
    if (!d.unlockedRecipes.includes(e.ref)) {
      d.unlockedRecipes.push(e.ref);
      changed = true;
    }
  }
  return changed;
}

export function luckyMessage(r: LuckyResult): string {
  if (r.kind === 'exclusive') {
    const def = exclusiveDef(r.id);
    return tr('Lucky Box: hadiah khas {name}!', { name: def ? exclusiveName(def) : r.id });
  }
  if (r.kind === 'diamonds' && r.fromExclusive) return tr('Koleksi hadiah khas sudah lengkap: diganti {amount} diamond.', { amount: r.amount });
  if (r.kind === 'cash') return tr('Lucky Box: {cash} masuk kas!', { cash: formatRupiah(r.amount) });
  if (r.kind === 'diamonds') return tr('Lucky Box: {amount} diamond!', { amount: r.amount });
  return tr('Lucky Box: {qty}× {item}!', { qty: r.qty, item: itemName(r.item) });
}
