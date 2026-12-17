import {
  ACCOUNT_RULES,
  BOOSTER_ITEMS,
  BOOSTER_PASS_DAYS,
  BOOSTER_PASS_KINDS,
  BOOSTER_PASS_PRICES,
  CASH_PACKS,
  DIAMOND_SHOP,
  ITEM_IDS,
  TUTORIAL_REWARD,
  VOUCHER_ITEMS,
  type BoosterPassDays,
  type BoosterPassKind,
  type ItemId,
  type LuckyBoxId,
  type ThemeId,
  type VoucherKind,
} from '../config/premiumConfig';
import type { MpReward, MpTrack } from '../config/monthlyPassConfig';
import { tr } from '../i18n/i18n';
import { GameRuleError } from '../systems/rules';
import { rollLuckyBox, type LuckyResult } from './lucky';
import { dailyRewardRate } from './modifiers';
import { claimProblem, rewardAt, type MonthlyState } from './monthly';
import { MAIL_ID_RE } from './mail';
import { grantOfferContents, offerOnSale, OFFER_ID_RE, type LocalText, type OfferClaimable, type OfferContent, type OfferDef } from './offers';
import { activateBoosterPass, activeBoosterPasses, addItems, creditDiamonds, debitDiamonds, recordDailyClaim, takeItem, wibDayNo, type ProfileData, type RewardGrant } from './profile';

/**
 * ATURAN TRANSAKSI DIAMOND & ITEM (satu sumber untuk game dan server).
 *
 * Setiap pemakaian diamond/item dan setiap hadiah gratis (harian, tutorial, Lucky Box) ditulis sebagai satu
 * "operasi" (`PremiumOp`). `runOp` menjalankannya pada sebuah dompet:
 * - pemain tamu: dompet = profil perangkat (src/premium/PremiumService.ts);
 * - pemain login (server pembayaran aktif): dompet = dompet akun di server (server/payments/src/account.ts),
 *   sehingga saldo sama di semua perangkat dan server yang memutuskan (jam server, saldo server, undian server).
 *
 * `runOp` hanya mengubah dompet. Efek ke permainan (uang kas, hapus utang, stok, booster) diterapkan game
 * dari `OpOutcome` yang dikembalikan, karena save permainan ada di perangkat.
 */

/** Bagian profil yang menjadi dompet. */
export type WalletState = Pick<ProfileData, 'wallet' | 'items' | 'boosters' | 'daily' | 'flags'>;

export type PremiumOp =
  | { type: 'cash_pack'; packId: string }
  | { type: 'debt_eraser'; cost: number }
  | { type: 'mass_stock' }
  /** Beli Booster Pass sementara (0.27.0): `days` hari dunia nyata. */
  | { type: 'booster_pass'; kind: BoosterPassKind; days: BoosterPassDays }
  | { type: 'lucky_box' }
  /** Lucky Box biasa gratis, sekali per hari WIB (jam server untuk akun). */
  | { type: 'lucky_free' }
  | { type: 'use_item'; item: ItemId }
  | { type: 'daily' }
  | { type: 'tutorial' }
  /** Klaim satu hadiah Monthly Pass (hanya dompet akun; server memeriksa level, season, & kepemilikan). */
  | { type: 'mp_claim'; season: number; level: number; track: MpTrack }
  /** Beli penawaran berharga diamond (0.28.0, hanya dompet akun). Harga & isi dari server. */
  | { type: 'offer_buy'; offerId: string }
  /** Masukkan isi pembelian penawaran (QRIS lunas) ke dompet akun, sekali (0.28.0). */
  | { type: 'offer_claim'; purchaseId: string }
  /** Klaim hadiah surat admin / kode redeem, sekali per akun (0.29.0, hanya dompet akun). */
  | { type: 'mail_claim'; mailId: string };

export interface OpOutcome {
  type: PremiumOp['type'];
  /** Diamond yang dipotong. */
  spent: number;
  /** Item yang dipakai (use_item). */
  usedItem?: ItemId;
  /** Uang kas yang ditambahkan ke save. */
  cash: number;
  prize?: LuckyResult;
  grant?: RewardGrant;
  /** Booster Pass sementara yang diaktifkan/diperpanjang (berlaku sampai `until`, waktu server). */
  boosterPass?: { kind: BoosterPassKind; days: number; until: number };
  /** Paket bahan yang dibuka (true = paket biasa, untuk transaksi tertunda dari 0.26.x). */
  ingredientPack?: boolean | 'basic' | 'premium';
  /** Voucher yang dipindah ke save. */
  voucher?: VoucherKind;
  /** Hadiah Monthly Pass yang diklaim. */
  mpReward?: { season: number; level: number; track: MpTrack; reward: MpReward };
  /** Tema yang menjadi milik akun (hadiah Monthly Pass; dicatat server sebagai kepemilikan). */
  theme?: ThemeId;
  /** Penawaran yang dibeli/diklaim (0.28.0): isi paket, tema & booster yang diberikan. Kas ada di `cash`. */
  offer?: { id: string; purchaseId: string; name: LocalText; contents: OfferContent[]; themes: ThemeId[]; boosters: { kind: BoosterPassKind; until: number }[] };
  /** Hadiah surat yang diklaim (0.29.0): judul surat, isi, tema & booster yang diberikan. Kas ada di `cash`. */
  mail?: { id: string; title: LocalText; contents: OfferContent[]; themes: ThemeId[]; boosters: { kind: BoosterPassKind; until: number }[] };
  /** Boleh dikembalikan bila efek di save gagal diterapkan (operasi tanpa undian/hadiah). */
  refundable: boolean;
  at: number;
}

/** Nama sumber di riwayat transaksi (sama dengan versi 0.26.0). */
export function opReason(op: PremiumOp): string {
  switch (op.type) {
    case 'cash_pack':
      return `shop:${op.packId}`;
    case 'debt_eraser':
      return 'shop:debt';
    case 'mass_stock':
      return 'shop:stock';
    case 'booster_pass':
      return `shop:boosterpass_${op.kind}_${op.days}d`;
    case 'lucky_box':
      return 'shop:lucky';
    case 'lucky_free':
      return 'lucky:free';
    case 'use_item':
      return `item:${op.item}`;
    case 'daily':
      return 'daily';
    case 'tutorial':
      return 'tutorial';
    case 'mp_claim':
      return `monthly:s${op.season}:${op.level}:${op.track}`;
    case 'offer_buy':
      return `offer:${op.offerId}`;
    case 'offer_claim':
      return `offer-claim:${op.purchaseId}`;
    case 'mail_claim':
      return `mail:${op.mailId}`;
  }
}

/** Id pembelian penawaran: id pesanan QRIS ('JA-…') atau 'D-<uid>-<kunci>' (dibayar diamond). */
export const OFFER_PURCHASE_RE = /^[A-Za-z0-9_-]{6,220}$/;

const isItem = (v: unknown): v is ItemId => typeof v === 'string' && (ITEM_IDS as readonly string[]).includes(v);

/** Baca operasi dari data luar (permintaan ke server). Bentuk tidak dikenal → null. */
export function parseOp(raw: unknown): PremiumOp | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  switch (r.type) {
    case 'cash_pack':
      return typeof r.packId === 'string' && CASH_PACKS.some((p) => p.id === r.packId) ? { type: 'cash_pack', packId: r.packId } : null;
    case 'debt_eraser':
      return typeof r.cost === 'number' && Number.isInteger(r.cost) && r.cost >= DIAMOND_SHOP.debtEraserMinDiamonds && r.cost <= ACCOUNT_RULES.debtEraserMaxDiamonds ? { type: 'debt_eraser', cost: r.cost } : null;
    case 'booster_pass':
      return (BOOSTER_PASS_KINDS as readonly unknown[]).includes(r.kind) && (BOOSTER_PASS_DAYS as readonly unknown[]).includes(r.days) ? { type: 'booster_pass', kind: r.kind as BoosterPassKind, days: r.days as BoosterPassDays } : null;
    case 'booster':
      // Game 0.26.x yang belum diperbarui: booster lama dijual sebagai Booster Pass 1 hari (K3).
      return r.kind === 'customer' || r.kind === 'revenue' ? { type: 'booster_pass', kind: r.kind === 'customer' ? 'customers' : 'income', days: 1 } : null;
    case 'mp_claim':
      return Number.isInteger(r.season) && (r.season as number) >= 1 && Number.isInteger(r.level) && (r.track === 'free' || r.track === 'paid') && rewardAt(r.level as number, r.track, r.season as number) ? { type: 'mp_claim', season: r.season as number, level: r.level as number, track: r.track } : null;
    case 'use_item':
      return isItem(r.item) ? { type: 'use_item', item: r.item } : null;
    case 'offer_buy':
      return typeof r.offerId === 'string' && OFFER_ID_RE.test(r.offerId) ? { type: 'offer_buy', offerId: r.offerId } : null;
    case 'offer_claim':
      return typeof r.purchaseId === 'string' && OFFER_PURCHASE_RE.test(r.purchaseId) ? { type: 'offer_claim', purchaseId: r.purchaseId } : null;
    case 'mail_claim':
      return typeof r.mailId === 'string' && MAIL_ID_RE.test(r.mailId) ? { type: 'mail_claim', mailId: r.mailId } : null;
    case 'mass_stock':
    case 'lucky_box':
    case 'lucky_free':
    case 'daily':
    case 'tutorial':
      return { type: r.type };
    default:
      return null;
  }
}

function openBox(w: WalletState, box: LuckyBoxId, now: number): LuckyResult {
  const prize = rollLuckyBox(box, w.flags.luckySeed, w.flags.collection);
  w.flags.luckySeed += 1;
  if (prize.kind === 'diamonds') creditDiamonds(w, prize.amount, 'lucky', now, box);
  if (prize.kind === 'item') addItems(w, { [prize.item]: prize.qty });
  if (prize.kind === 'exclusive') w.flags.collection.push(prize.id);
  return prize;
}

/** Lucky Box gratis hari ini masih bisa dibuka? (`now` = jam server untuk akun.) */
export function luckyFreeAvailable(w: Pick<WalletState, 'flags'>, now: number): boolean {
  return w.flags.luckyFreeDay !== wibDayNo(now);
}

export interface OpContext {
  now: number;
  /** Angkringan Pass (kepemilikan tepercaya: akun di server, atau profil perangkat untuk tamu). */
  ownsPass: boolean;
  /** Booster Pass permanen yang dimiliki (tepercaya, sama seperti ownsPass). */
  perms?: readonly BoosterPassKind[];
  /** Status Monthly Pass season yang diklaim (HANYA dari server untuk op mp_claim). */
  monthly?: MonthlyState;
  /** Penawaran yang dibeli & jumlah pembelian akun sebelumnya (HANYA dari server untuk op offer_buy). */
  offer?: { def: OfferDef; bought: number };
  /** Pembelian penawaran yang BELUM masuk dompet (HANYA dari server untuk op offer_claim). */
  offerClaim?: OfferClaimable;
  /** Surat yang berlaku untuk akun & belum diklaim (HANYA dari server untuk op mail_claim). */
  mailClaim?: { mailId: string; title: LocalText; contents: OfferContent[] };
}

/** Berikan hadiah Monthly Pass ke dompet. Uang kas dikembalikan lewat outcome (diterapkan game ke save). */
function grantMpReward(w: WalletState, reward: MpReward, now: number, ref: string): { cash: number; theme?: ThemeId } {
  switch (reward.kind) {
    case 'cash':
      return { cash: reward.amount };
    case 'diamonds':
      creditDiamonds(w, reward.amount, 'monthly', now, ref);
      return { cash: 0 };
    case 'item':
      addItems(w, { [reward.item]: reward.qty });
      return { cash: 0 };
    case 'theme':
      return { cash: 0, theme: reward.themeId };
    case 'badge':
      return { cash: 0 };
  }
}

/**
 * Jalankan satu operasi pada dompet (mengubah `w`). Melempar GameRuleError tanpa hasil jika gagal
 * (saldo/item kurang, hadiah sudah diklaim); pemanggil membuang salinan dompet yang gagal.
 * `ctx` HARUS berasal dari sumber tepercaya (server untuk akun, profil perangkat untuk tamu).
 */
export function runOp(w: WalletState, op: PremiumOp, ctx: OpContext): OpOutcome {
  const { now } = ctx;
  const base = { type: op.type, spent: 0, cash: 0, refundable: false, at: now };
  const reason = opReason(op);
  switch (op.type) {
    case 'cash_pack': {
      const pack = CASH_PACKS.find((p) => p.id === op.packId);
      if (!pack) throw new GameRuleError('unknown', tr('Paket tidak dikenal.'));
      debitDiamonds(w, pack.diamonds, reason, now);
      return { ...base, spent: pack.diamonds, cash: pack.cash, refundable: true };
    }
    case 'debt_eraser':
      debitDiamonds(w, op.cost, reason, now);
      return { ...base, spent: op.cost, refundable: true };
    case 'mass_stock':
      debitDiamonds(w, DIAMOND_SHOP.massStockDiamonds, reason, now);
      return { ...base, spent: DIAMOND_SHOP.massStockDiamonds, refundable: true };
    case 'booster_pass': {
      const price = BOOSTER_PASS_PRICES[op.days];
      // Aktifkan dulu (bisa ditolak karena batas 30 hari) supaya diamond tidak terpotong untuk booster yang ditolak.
      const until = activateBoosterPass(w, op.kind, op.days, now, 'shop');
      debitDiamonds(w, price, reason, now);
      // Booster sudah berjalan di dompet (waktu nyata) → tidak bisa dibatalkan.
      return { ...base, spent: price, boosterPass: { kind: op.kind, days: op.days, until } };
    }
    case 'lucky_box': {
      debitDiamonds(w, DIAMOND_SHOP.luckyBoxDiamonds, reason, now);
      const prize = openBox(w, 'lucky_box', now);
      return { ...base, spent: DIAMOND_SHOP.luckyBoxDiamonds, prize, cash: prize.kind === 'cash' ? prize.amount : 0 };
    }
    case 'lucky_free': {
      if (!luckyFreeAvailable(w, now)) throw new GameRuleError('lucky-free-used', tr('Lucky Box gratis hari ini sudah dibuka. Kembali lagi setelah 00.00 WIB.'));
      w.flags.luckyFreeDay = wibDayNo(now);
      const prize = openBox(w, 'lucky_box', now);
      return { ...base, prize, cash: prize.kind === 'cash' ? prize.amount : 0 };
    }
    case 'use_item': {
      takeItem(w, op.item);
      if (op.item === 'lucky_box' || op.item === 'lucky_box_special' || op.item === 'lucky_box_premium') {
        const prize = openBox(w, op.item, now);
        return { ...base, usedItem: op.item, prize, cash: prize.kind === 'cash' ? prize.amount : 0 };
      }
      if (op.item === 'ingredient_pack') return { ...base, usedItem: op.item, ingredientPack: 'basic', refundable: true };
      if (op.item === 'ingredient_pack_premium') return { ...base, usedItem: op.item, ingredientPack: 'premium', refundable: true };
      const voucher = VOUCHER_ITEMS[op.item];
      if (voucher) return { ...base, usedItem: op.item, voucher, refundable: true };
      const kind = BOOSTER_ITEMS[op.item];
      if (!kind) throw new GameRuleError('unknown', tr('Item tidak dikenal.'));
      const until = activateBoosterPass(w, kind, 1, now, 'item');
      return { ...base, usedItem: op.item, boosterPass: { kind, days: 1, until } };
    }
    case 'daily': {
      const rate = dailyRewardRate({ pass: ctx.ownsPass, perms: ctx.perms ?? [], boosters: activeBoosterPasses(w.boosters, now) });
      const grant = recordDailyClaim(w, now, rate);
      creditDiamonds(w, grant.total.diamonds, 'daily', now, `day${grant.cycleDay}`);
      addItems(w, grant.total.items);
      return { ...base, grant, cash: grant.total.cash };
    }
    case 'tutorial':
      if (w.flags.tutorialRewarded) throw new GameRuleError('claimed', tr('Hadiah tutorial sudah pernah diterima.'));
      w.flags.tutorialRewarded = true;
      creditDiamonds(w, TUTORIAL_REWARD.diamonds, 'tutorial', now);
      return { ...base, cash: TUTORIAL_REWARD.cash };
    case 'mp_claim': {
      const st = ctx.monthly;
      if (!st || st.season !== op.season) throw new GameRuleError('monthly-offline', tr('Monthly Pass butuh koneksi ke server.'));
      const problem = claimProblem(st, op.level, op.track, now);
      if (problem) throw new GameRuleError(problem, monthlyProblemText(problem));
      const reward = rewardAt(op.level, op.track, op.season)!;
      const got = grantMpReward(w, reward, now, `s${op.season}:${op.level}:${op.track}`);
      return { ...base, cash: got.cash, mpReward: { season: op.season, level: op.level, track: op.track, reward }, ...(got.theme ? { theme: got.theme } : {}) };
    }
    case 'offer_buy': {
      const o = ctx.offer;
      if (!o || o.def.id !== op.offerId) throw new GameRuleError('offer-offline', tr('Penawaran butuh koneksi ke server.'));
      const def = o.def;
      if (!offerOnSale(def, now)) throw new GameRuleError('offer-ended', tr('Penawaran ini sudah tidak tersedia.'));
      if (def.priceKind !== 'diamonds') throw new GameRuleError('offer-qris', tr('Penawaran ini dibayar dengan QRIS.'));
      if (def.limitPerAccount !== null && o.bought >= def.limitPerAccount) throw new GameRuleError('offer-limit', tr('Batas pembelian penawaran ini sudah habis.'));
      debitDiamonds(w, def.price, reason, now);
      const got = grantOfferContents(w, def.contents, now, reason);
      // purchaseId diisi server (bergantung kunci operasi).
      return { ...base, spent: def.price, cash: got.cash, offer: { id: def.id, purchaseId: '', name: def.name, contents: def.contents, themes: got.themes, boosters: got.boosters } };
    }
    case 'mail_claim': {
      const m = ctx.mailClaim;
      if (!m || m.mailId !== op.mailId) throw new GameRuleError('mail-offline', tr('Hadiah surat butuh akun & koneksi ke server.'));
      if (!m.contents.length) throw new GameRuleError('mail-empty', tr('Surat ini tidak berisi hadiah.'));
      const got = grantOfferContents(w, m.contents, now, reason);
      return { ...base, cash: got.cash, mail: { id: m.mailId, title: m.title, contents: m.contents, themes: got.themes, boosters: got.boosters } };
    }
    case 'offer_claim': {
      const c = ctx.offerClaim;
      if (!c || c.purchaseId !== op.purchaseId) throw new GameRuleError('offer-claimed', tr('Isi penawaran ini sudah diterima.'));
      const got = grantOfferContents(w, c.contents, now, op.purchaseId);
      return { ...base, cash: got.cash, offer: { id: c.offerId, purchaseId: c.purchaseId, name: c.name, contents: c.contents, themes: got.themes, boosters: got.boosters } };
    }
  }
}

/** Pesan untuk penolakan klaim Monthly Pass. */
export function monthlyProblemText(code: string): string {
  switch (code) {
    case 'season_closed':
      return tr('Masa klaim season ini sudah berakhir.');
    case 'claimed':
      return tr('Hadiah ini sudah diklaim.');
    case 'level_locked':
      return tr('Level Monthly Pass belum cukup.');
    case 'paid_locked':
      return tr('Hadiah Paid Track butuh Monthly Pass season ini.');
    default:
      return tr('Hadiah tidak dikenal.');
  }
}

/** Kembalikan diamond/item dari operasi yang efeknya gagal diterapkan di game. */
export function refundOutcome(w: WalletState, outcome: OpOutcome, now: number, ref?: string): void {
  if (!outcome.refundable) throw new GameRuleError('not-refundable', tr('Transaksi ini tidak bisa dibatalkan.'));
  if (outcome.spent > 0) creditDiamonds(w, outcome.spent, 'refund', now, ref);
  if (outcome.usedItem) addItems(w, { [outcome.usedItem]: 1 });
}

// ---------------------------------------------------------------- kontrak dompet akun (server ↔ game)

/** Isi dompet akun yang dikirim server ke game (juga disimpan game sebagai salinan untuk tampilan offline). */
export interface AccountSnapshot extends WalletState {
  uid: string;
  /** Naik setiap kali dompet akun berubah. */
  version: number;
  /** Kepemilikan dari server (bukan dari perangkat). */
  pass: boolean;
  /** Booster Pass permanen yang dimiliki akun. */
  perms: BoosterPassKind[];
  themes: string[];
  /** Waktu server saat snapshot dibuat (ms). */
  serverNow: number;
  /** Pembelian penawaran yang isinya belum masuk dompet (game mengklaimnya otomatis, 0.28.0). */
  offers?: OfferClaimable[];
}


/** Jawaban server untuk satu operasi. */
export interface AccountOpResult {
  outcome: OpOutcome;
  account: AccountSnapshot;
  /** true = kunci idempotensi ini sudah pernah dijalankan; hasil lama dikembalikan, tidak dijalankan lagi. */
  replay: boolean;
}
