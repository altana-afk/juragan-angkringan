import { ACCOUNT_RULES, ITEM_IDS, LEDGER_LIMIT, PRODUCTS, productById, type BoosterPassKind, type ItemId } from '../../../src/config/premiumConfig';
import { parseOp, refundOutcome, runOp, type AccountOpResult, type AccountSnapshot, type OpContext, type OpOutcome, type WalletState } from '../../../src/premium/ops';
import { addItems, createProfile, creditDiamonds, sanitizeProfile } from '../../../src/premium/profile';
import { MailService } from './mail';
import { MonthlyService } from './monthly';
import { localText, offerFromRow } from './offers';
import { parseContents, themeProductId, type LocalText, type OfferClaimable } from '../../../src/premium/offers';
import { GameRuleError } from '../../../src/systems/rules';
import type { PaymentRepo } from './repo';
import { PaymentError } from './service';
import type { AccountCommit, AccountOpRow, AccountRow, OfferPurchaseRow } from './types';

/**
 * DOMPET DIAMOND PER AKUN (0.26.1).
 *
 * Masalah yang diperbaiki: sebelumnya saldo diamond hanya ada di perangkat, dan diamond yang dibeli diklaim
 * sekali ke SATU perangkat. Login di perangkat lain → diamond tidak ada.
 *
 * Sekarang server memegang dompet setiap akun (uid Firebase): saldo diamond, item premium, hadiah harian,
 * hadiah tutorial, benih Lucky Box. Game hanya meminta operasi (`PremiumOp`); server menjalankan aturan yang
 * SAMA dengan game (src/premium/ops.ts) memakai jam server & kepemilikan Pass dari database, lalu game
 * menerapkan efeknya (uang kas, hapus utang, stok) ke save di perangkat.
 *
 * Jaminan:
 * - diamond dari pembayaran masuk dompet akun tepat sekali (kolom account_credited_at);
 * - setiap operasi punya kunci idempotensi per akun: dikirim ulang = hasil lama, tidak dipotong dua kali;
 * - dua perangkat menulis bersamaan: penulisan memakai nomor versi, yang kalah membaca ulang lalu mengulang;
 * - hadiah harian satu kali per akun per hari WIB menurut jam SERVER (jam perangkat tidak berpengaruh).
 */

const IDEM_RE = /^[A-Za-z0-9_-]{8,64}$/;
const DEVICE_RE = /^[A-Za-z0-9_-]{6,64}$/;
const MAX_ATTEMPTS = 5;
/** Riwayat transaksi yang dikirim ke game. */
const SNAPSHOT_LEDGER = 60;

export interface AccountState extends WalletState {
  imports: { devices: string[]; diamonds: number };
}

function freshState(): AccountState {
  const p = createProfile();
  return { wallet: p.wallet, items: p.items, boosters: p.boosters, daily: p.daily, flags: p.flags, imports: { devices: [], diamonds: 0 } };
}

/** Baca dompet akun dari baris database (dipakai juga halaman admin). */
export function parseState(row: AccountRow | null): AccountState {
  if (!row) return freshState();
  let raw: Partial<AccountState> = {};
  try {
    raw = JSON.parse(row.state) as Partial<AccountState>;
  } catch {
    // Tidak terjadi kecuali database disunting manual: jangan menebak saldo.
    throw new PaymentError('account_corrupt', 500);
  }
  const p = sanitizeProfile({ wallet: raw.wallet, items: raw.items, boosters: raw.boosters, daily: raw.daily, flags: raw.flags });
  const imp = raw.imports;
  return {
    wallet: p.wallet,
    items: p.items,
    boosters: p.boosters,
    daily: p.daily,
    flags: p.flags,
    imports: {
      devices: Array.isArray(imp?.devices) ? imp.devices.filter((d): d is string => typeof d === 'string') : [],
      diamonds: Number.isInteger(imp?.diamonds) && (imp?.diamonds ?? 0) >= 0 ? imp!.diamonds : 0,
    },
  };
}

function ruleError(e: unknown): never {
  if (e instanceof GameRuleError) throw new PaymentError(e.code, 409, e.message, e.details);
  throw e;
}

interface MutateResult<T> {
  value: T;
  op?: AccountOpRow;
  mpClaim?: AccountCommit['mpClaim'];
  rewardEntitlement?: AccountCommit['rewardEntitlement'];
  offerEntitlements?: AccountCommit['offerEntitlements'];
  offerPurchase?: AccountCommit['offerPurchase'];
  offerCredit?: string;
  mailClaim?: string;
  refundKey?: string;
  guestImport?: { deviceId: string; diamonds: number };
  /** Ada perubahan yang harus ditulis (selain hibah pembayaran). */
  changed: boolean;
}

/** Produk tema (untuk dicatat sebagai kepemilikan akun) dari id tema hadiah Monthly Pass. */
function productIdForTheme(themeId: string): string | undefined {
  return PRODUCTS.find((p) => p.kind === 'theme' && p.themeId === themeId)?.id;
}

/** Pembelian penawaran → data klaim untuk game. Isi rusak → null (tidak bisa diklaim, perlu dicek admin). */
function claimable(p: OfferPurchaseRow, names: ReadonlyMap<string, LocalText>): OfferClaimable | null {
  let contents;
  try {
    contents = parseContents(JSON.parse(p.contents));
  } catch {
    return null;
  }
  if (!contents) return null;
  return { purchaseId: p.purchase_id, offerId: p.offer_id, name: names.get(p.offer_id) ?? { id: p.offer_id, en: '' }, contents };
}

export class AccountService {
  private readonly now: () => number;
  private readonly monthly: MonthlyService;

  constructor(
    private readonly repo: PaymentRepo,
    now: () => number = Date.now,
  ) {
    this.now = now;
    this.monthly = new MonthlyService(repo, now);
  }

  /** Baca dompet → masukkan hibah pembayaran yang belum masuk → jalankan `fn` → tulis atomik. Diulang bila bentrok. */
  private async mutate<T>(uid: string, fn: (s: AccountState, ctx: OpContext) => Promise<MutateResult<T>> | MutateResult<T>): Promise<{ value: T; account: AccountSnapshot }> {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const row = await this.repo.loadAccount(uid);
      const state = parseState(row);
      const now = this.now();
      const [grants, offerRows] = await Promise.all([this.repo.uncreditedGrants(uid), this.repo.uncreditedOfferPurchases(uid)]);
      for (const g of grants) creditDiamonds(state, g.diamonds, 'purchase', now, g.order_id);
      const [ownsPass, ents] = await Promise.all([this.repo.ownsProduct(uid, 'angkringan_pass'), this.repo.entitlements(uid)]);
      // Booster Pass permanen = kepemilikan di server (bukan dari perangkat).
      const perms = ents.map((e) => productById(e.product_id)).filter((p) => p?.kind === 'perm_booster' && p.booster).map((p) => p!.booster as BoosterPassKind);
      let res: MutateResult<T>;
      try {
        res = await fn(state, { now, ownsPass, perms });
      } catch (e) {
        ruleError(e);
      }
      const themes = ents.map((e) => productById(e.product_id)?.themeId).filter((t): t is NonNullable<typeof t> => !!t);
      for (const e of [...(res.rewardEntitlement ? [res.rewardEntitlement] : []), ...(res.offerEntitlements ?? [])]) {
        const t = productById(e.productId)?.themeId;
        if (t && !themes.includes(t)) themes.push(t);
      }
      // Pembelian penawaran yang menunggu diklaim (yang baru diklaim di penulisan ini tidak ikut).
      const waiting = offerRows.filter((p) => p.purchase_id !== res.offerCredit);
      const names = waiting.length ? await this.offerNames() : new Map<string, LocalText>();
      const offers = waiting.map((p) => claimable(p, names)).filter((c): c is OfferClaimable => c !== null);
      const snapshot = (version: number): AccountSnapshot => ({
        uid,
        version,
        wallet: { diamonds: state.wallet.diamonds, nextTxId: state.wallet.nextTxId, ledger: state.wallet.ledger.slice(-SNAPSHOT_LEDGER) },
        items: state.items,
        boosters: state.boosters,
        daily: state.daily,
        flags: state.flags,
        pass: ownsPass,
        perms,
        themes,
        serverNow: now,
        offers,
      });
      if (!res.changed && grants.length === 0 && row) return { value: res.value, account: snapshot(row.version) };
      if (state.wallet.ledger.length > LEDGER_LIMIT) state.wallet.ledger.splice(0, state.wallet.ledger.length - LEDGER_LIMIT);
      const ok = await this.repo.commitAccount({
        uid,
        prevVersion: row ? row.version : null,
        state: JSON.stringify(state),
        at: now,
        op: res.op,
        creditedGrants: grants.map((g) => g.grant_id),
        refundKey: res.refundKey,
        guestImport: res.guestImport,
        mpClaim: res.mpClaim,
        rewardEntitlement: res.rewardEntitlement,
        offerEntitlements: res.offerEntitlements,
        offerPurchase: res.offerPurchase,
        offerCredit: res.offerCredit,
        mailClaim: res.mailClaim,
      });
      if (ok) return { value: res.value, account: snapshot((row?.version ?? 0) + 1) };
    }
    throw new PaymentError('account_busy', 503);
  }

  /** Dompet akun (sekaligus memasukkan diamond dari pembayaran yang baru lunas). */
  async snapshot(uid: string): Promise<AccountSnapshot> {
    return (await this.mutate(uid, () => ({ value: null, changed: false }))).account;
  }

  /** Jalankan satu operasi dompet. Kunci yang sama dikirim ulang → hasil lama (tidak dijalankan lagi). */
  async run(uid: string, idemKey: string, rawOp: unknown): Promise<AccountOpResult> {
    if (!IDEM_RE.test(idemKey)) throw new PaymentError('bad_idempotency_key', 400);
    const op = parseOp(rawOp);
    if (!op) throw new PaymentError('bad_op', 400);
    const opJson = JSON.stringify(op);
    let replay = false;
    const { value, account } = await this.mutate(uid, async (state, ctx) => {
      const prev = await this.repo.getAccountOp(uid, idemKey);
      if (prev) {
        if (prev.op !== opJson) throw new PaymentError('idempotency_key_reused', 409);
        replay = true;
        return { value: JSON.parse(prev.outcome) as OpOutcome, changed: false };
      }
      // Klaim Monthly Pass: status season (level, kepemilikan Paid, klaim) dibaca dari database server.
      const monthly = op.type === 'mp_claim' ? await this.monthly.seasonState(uid, op.season) : undefined;
      // Penawaran: harga, isi, batas, & masa tayang HANYA dari database (klien hanya mengirim id).
      const offer = op.type === 'offer_buy' ? await this.offerContext(uid, op.offerId) : undefined;
      const offerClaim = op.type === 'offer_claim' ? await this.claimContext(uid, op.purchaseId) : undefined;
      // Surat (0.29.0): isi hadiah & status klaim HANYA dari database (klien hanya mengirim id surat).
      const mailClaim = op.type === 'mail_claim' ? await new MailService(this.repo, () => ctx.now).claimable(uid, op.mailId, ctx.now) : undefined;
      const outcome = runOp(state, op, { ...ctx, monthly, offer, offerClaim, mailClaim });
      const purchaseId = op.type === 'offer_buy' ? `D-${uid}-${idemKey}` : op.type === 'offer_claim' ? op.purchaseId : '';
      if (outcome.offer) outcome.offer.purchaseId = purchaseId;
      const row = { uid, idem_key: idemKey, op: opJson, outcome: JSON.stringify(outcome), at: ctx.now, refunded_at: null };
      if (outcome.offer) {
        // Tema dari isi paket menjadi kepemilikan akun (penanda unik per pembelian & tema).
        const offerEntitlements = outcome.offer.themes.flatMap((t) => {
          const productId = themeProductId(t);
          return productId ? [{ productId, ref: `OF-${purchaseId}-${t}`.slice(0, 250) }] : [];
        });
        if (op.type === 'offer_buy') {
          const def = offer!.def;
          return {
            value: outcome,
            changed: true,
            op: row,
            offerEntitlements,
            offerPurchase: { purchaseId, offerId: def.id, offerVersion: def.version, contents: JSON.stringify(def.contents), price: def.price, limit: def.limitPerAccount },
          };
        }
        return { value: outcome, changed: true, op: row, offerEntitlements, offerCredit: purchaseId };
      }
      if (outcome.mail) {
        // Tema dari hadiah surat menjadi kepemilikan akun (penanda unik per surat & tema).
        const offerEntitlements = outcome.mail.themes.flatMap((t) => {
          const productId = themeProductId(t);
          return productId ? [{ productId, ref: `ML-${uid}-${outcome.mail!.id}-${t}`.slice(0, 250) }] : [];
        });
        return { value: outcome, changed: true, op: row, offerEntitlements, mailClaim: outcome.mail.id };
      }
      if (op.type !== 'mp_claim') return { value: outcome, changed: true, op: row };
      const theme = outcome.theme ? productIdForTheme(outcome.theme) : undefined;
      return {
        value: outcome,
        changed: true,
        op: row,
        mpClaim: { season: op.season, level: op.level, track: op.track, idemKey },
        ...(theme ? { rewardEntitlement: { productId: theme, ref: `MP-${uid}-s${op.season}-${op.level}${op.track[0]}` } } : {}),
      };
    });
    return { outcome: value, account, replay };
  }

  /** Penawaran & jumlah pembelian akun untuk op offer_buy. Penawaran tidak ada/rusak → 404. */
  private async offerContext(uid: string, offerId: string): Promise<{ def: NonNullable<ReturnType<typeof offerFromRow>>; bought: number }> {
    const [row, counts] = await Promise.all([this.repo.getOffer(offerId), this.repo.offerPurchaseCounts(uid)]);
    const def = row ? offerFromRow(row) : null;
    if (!def) throw new PaymentError('offer_unknown', 404);
    return { def, bought: counts[offerId] ?? 0 };
  }

  /** Pembelian yang belum diklaim untuk op offer_claim. Sudah diklaim → tanpa konteks (runOp menolak). */
  private async claimContext(uid: string, purchaseId: string): Promise<OfferClaimable | undefined> {
    const p = await this.repo.getOfferPurchase(uid, purchaseId);
    if (!p) throw new PaymentError('not_found', 404);
    if (p.credited_at !== null) return undefined;
    return claimable(p, await this.offerNames()) ?? undefined;
  }

  /** Nama penawaran (untuk pesan "isi diterima"). */
  private async offerNames(): Promise<Map<string, LocalText>> {
    const rows = await this.repo.listOffers();
    return new Map(rows.flatMap((r) => {
      const t = localText(r.name);
      return t ? [[r.id, t] as const] : [];
    }));
  }

  /** Hasil operasi dengan kunci ini (dipakai game yang terputus sebelum menerima jawaban). Tidak menjalankan apa pun. */
  async opStatus(uid: string, idemKey: string): Promise<{ outcome: OpOutcome | null; refunded: boolean; account: AccountSnapshot }> {
    if (!IDEM_RE.test(idemKey)) throw new PaymentError('bad_idempotency_key', 400);
    const prev = await this.repo.getAccountOp(uid, idemKey);
    const account = await this.snapshot(uid);
    return { outcome: prev ? (JSON.parse(prev.outcome) as OpOutcome) : null, refunded: !!prev?.refunded_at, account };
  }

  /**
   * Kembalikan diamond/item operasi yang efeknya gagal diterapkan di game (mis. utang berubah sebelum
   * Debt Eraser diterapkan). Hanya operasi tanpa undian/hadiah, sekali, dan dalam batas waktu.
   */
  async refund(uid: string, idemKey: string): Promise<AccountSnapshot> {
    if (!IDEM_RE.test(idemKey)) throw new PaymentError('bad_idempotency_key', 400);
    return (
      await this.mutate(uid, async (state, ctx) => {
        const prev = await this.repo.getAccountOp(uid, idemKey);
        if (!prev) throw new PaymentError('not_found', 404);
        if (prev.refunded_at) return { value: null, changed: false };
        const outcome = JSON.parse(prev.outcome) as OpOutcome;
        if (!outcome.refundable) throw new PaymentError('not_refundable', 409);
        if (ctx.now - prev.at > ACCOUNT_RULES.refundWindowMs) throw new PaymentError('refund_window_passed', 409);
        refundOutcome(state, outcome, ctx.now, idemKey);
        return { value: null, changed: true, refundKey: idemKey };
      })
    ).account;
  }

  /**
   * Pindahkan diamond & item TAMU dari satu perangkat ke akun, sekali per perangkat, dengan batas
   * (ACCOUNT_RULES). Dompet tamu tersimpan di perangkat dan tidak bisa diverifikasi server, jadi jumlahnya dibatasi.
   */
  async importGuest(uid: string, deviceId: string, diamonds: unknown, items: unknown): Promise<{ diamonds: number; items: Partial<Record<ItemId, number>>; account: AccountSnapshot }> {
    if (!DEVICE_RE.test(deviceId)) throw new PaymentError('bad_device', 400);
    const wantDiamonds = Number.isInteger(diamonds) && (diamonds as number) > 0 ? (diamonds as number) : 0;
    const wantItems: Partial<Record<ItemId, number>> = {};
    if (typeof items === 'object' && items !== null) {
      for (const id of ITEM_IDS) {
        const n = (items as Record<string, unknown>)[id];
        if (Number.isInteger(n) && (n as number) > 0) wantItems[id] = Math.min(n as number, ACCOUNT_RULES.guestImportMaxItemsEach);
      }
    }
    let moved = { diamonds: 0, items: {} as Partial<Record<ItemId, number>> };
    const { account } = await this.mutate(uid, async (state, ctx) => {
      const owner = await this.repo.guestImportOf(deviceId);
      if (owner === uid) return { value: null, changed: false };
      if (owner) throw new PaymentError('device_imported', 409);
      if (state.imports.devices.length >= ACCOUNT_RULES.guestImportMaxDevices) throw new PaymentError('import_limit', 409);
      const d = Math.min(wantDiamonds, ACCOUNT_RULES.guestImportMaxDiamonds);
      creditDiamonds(state, d, 'import', ctx.now, deviceId);
      addItems(state, wantItems);
      state.imports.devices.push(deviceId);
      state.imports.diamonds += d;
      moved = { diamonds: d, items: wantItems };
      return { value: null, changed: true, guestImport: { deviceId, diamonds: d } };
    });
    return { ...moved, account };
  }
}
