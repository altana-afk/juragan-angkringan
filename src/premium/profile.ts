import {
  BOOSTER_PASS_KINDS,
  BOOSTER_PASS_MAX_AHEAD_MS,
  REAL_DAY_MS,
  DAILY_REWARDS,
  DAILY_RULES,
  DEFAULT_THEME,
  ITEM_DIAMOND_VALUE,
  ITEM_IDS,
  LEDGER_LIMIT,
  PAYMENT_HISTORY_LIMIT,
  THEMES,
  type BoosterPassKind,
  type DailyRewardDef,
  type ItemId,
  type ThemeId,
} from '../config/premiumConfig';
import { GameRuleError } from '../systems/rules';
import { exclusiveDef, isExclusiveId } from '../config/luckyExclusives';
import { tr } from '../i18n/i18n';
import type { AccountSnapshot, OpOutcome, PremiumOp } from './ops';
import { isMonthlyView, type MonthlyView, type PendingSettlement } from './monthly';

/**
 * PROFIL PREMIUM PERANGKAT (0.26.0): data yang tidak boleh ikut save permainan.
 *
 * Dipisah per jenis data:
 * - wallet   = MATA UANG: saldo diamond + riwayat transaksi (sumber, jenis, jumlah, waktu, saldo sebelum/sesudah).
 * - items    = item premium (booster, Lucky Box, paket bahan) yang belum dipakai.
 * - daily    = KLAIM BONUS: hadiah harian dunia nyata (streak, riwayat klaim).
 * - entitlements = KEPEMILIKAN PRODUK: Angkringan Pass, tema.
 * - payments = TRANSAKSI PEMBAYARAN: salinan status pesanan QRIS dari server + hibah diamond yang sudah diklaim.
 * - flags    = hadiah tutorial sudah diterima, benih Lucky Box.
 *
 * Profil disimpan di LocalStorage terpisah dari save (src/premium/ProfileStore.ts), jadi "Mulai baru"
 * tidak menghapus diamond/Pass dan tidak bisa dipakai untuk mengklaim hadiah harian/tutorial berulang.
 * Batasan: data di perangkat tetap bisa diubah orang yang paham teknis (lihat docs/premium/SECURITY.md).
 */

export const PROFILE_VERSION = 1;

export type DiamondTxKind = 'credit' | 'debit';

export interface DiamondTx {
  id: number;
  /** Waktu nyata (ms sejak epoch). */
  at: number;
  /** Sumber, mis. 'daily', 'tutorial', 'lucky', 'purchase', 'shop:cash_s', 'shop:debt', 'dev'. */
  source: string;
  kind: DiamondTxKind;
  amount: number;
  before: number;
  after: number;
  /** Referensi (id pesanan pembayaran, id item, ...). */
  ref?: string;
}

export interface DailyClaim {
  /** Tanggal WIB (YYYY-MM-DD). */
  key: string;
  cycleDay: number;
  at: number;
  pass: boolean;
}

export interface DailyState {
  streak: number;
  /** Nomor hari WIB terakhir mengklaim (hari sejak epoch di WIB); 0 = belum pernah. */
  lastDayNo: number;
  /** Hari siklus (1–7) yang terakhir diklaim; 0 = belum pernah. */
  lastCycleDay: number;
  /** Waktu tertinggi yang pernah terlihat (deteksi jam mundur). */
  maxSeenMs: number;
  history: DailyClaim[];
}

/** Satu aktivasi Booster Pass sementara (riwayat). */
export interface BoosterPassLog {
  kind: BoosterPassKind;
  /** Durasi paket (hari dunia nyata). */
  days: number;
  /** Waktu aktivasi (ms, waktu server untuk akun). */
  at: number;
  /** Berlaku sampai (ms) setelah aktivasi ini. */
  until: number;
  /** shop = dibeli dengan diamond, item = dari item (hadiah harian, Lucky Box, Monthly Pass). */
  source: 'shop' | 'item';
}

/** Booster Pass SEMENTARA milik dompet: berlaku sampai (ms, 0 = tidak aktif) per jenis + riwayat. */
export interface BoosterWallet {
  until: Record<BoosterPassKind, number>;
  log: BoosterPassLog[];
}

export const BOOSTER_LOG_LIMIT = 30;

export function createBoosterWallet(): BoosterWallet {
  return { until: { income: 0, customers: 0, storage: 0 }, log: [] };
}

/** Jenis Booster Pass sementara yang aktif pada waktu `now`. */
export function activeBoosterPasses(b: Readonly<BoosterWallet> | undefined, now: number): BoosterPassKind[] {
  if (!b) return [];
  return BOOSTER_PASS_KINDS.filter((k) => b.until[k] > now);
}

/**
 * Aktifkan / perpanjang Booster Pass sementara di dompet. Booster yang sama dan masih aktif DIPERPANJANG
 * (durasi baru ditambahkan setelah waktu kedaluwarsa lama), persentasenya tidak ditumpuk. Dibatasi
 * BOOSTER_PASS_MAX_AHEAD_MS ke depan. `now` = waktu server (akun) atau jam tepercaya terbaik (tamu).
 */
export function activateBoosterPass(w: { boosters: BoosterWallet }, kind: BoosterPassKind, days: number, now: number, source: BoosterPassLog['source']): number {
  if (!Number.isInteger(days) || days <= 0) throw new GameRuleError('amount-invalid', tr('Durasi booster tidak valid.'));
  const from = Math.max(now, w.boosters.until[kind]);
  const until = from + days * REAL_DAY_MS;
  if (until - now > BOOSTER_PASS_MAX_AHEAD_MS) {
    throw new GameRuleError('booster-max', tr('Booster ini sudah aktif lama. Masa aktif paling jauh {days} hari ke depan.', { days: Math.round(BOOSTER_PASS_MAX_AHEAD_MS / REAL_DAY_MS) }));
  }
  w.boosters.until[kind] = until;
  w.boosters.log.push({ kind, days, at: now, until, source });
  if (w.boosters.log.length > BOOSTER_LOG_LIMIT) w.boosters.log.splice(0, w.boosters.log.length - BOOSTER_LOG_LIMIT);
  return until;
}

export interface PassEntitlement {
  owned: true;
  source: 'payment' | 'restore' | 'dev';
  orderId: string | null;
  at: number;
}

export interface Entitlements {
  pass: PassEntitlement | null;
  /** Booster Pass permanen di perangkat (hanya uji pengembang; yang dibeli terikat ke akun). */
  perms: BoosterPassKind[];
  themes: ThemeId[];
  activeTheme: ThemeId;
  /** Kosmetik hadiah khas yang sedang dipakai (id hadiah khas), pilihan per perangkat. */
  cosmetics: { cart: string | null; canopy: string | null };
}

export type PaymentStatus = 'pending' | 'paid' | 'expired' | 'failed';

export interface PaymentRecord {
  orderId: string;
  productId: string;
  amount: number;
  status: PaymentStatus;
  mode: 'sandbox' | 'production';
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
  qrString?: string;
  /** Produk sudah diterapkan ke profil ini. */
  applied: boolean;
}

/** Operasi dompet akun yang sudah dikirim tetapi efeknya belum tercatat di save (lihat PremiumService). */
export interface PendingOp {
  key: string;
  op: PremiumOp;
  at: number;
  /** Hasil dari server (belum ada = jawaban server belum diterima). */
  outcome?: OpOutcome;
}

/** Salinan dompet akun terakhir dari server (untuk tampilan offline) + operasi yang belum selesai. */
export interface AccountCache {
  uid: string;
  snapshot: AccountSnapshot | null;
  syncedAt: number;
  pending: PendingOp[];
  /** Salinan status Monthly Pass terakhir dari server (tampilan offline). */
  monthly?: MonthlyView | null;
  /** Penutupan hari yang belum terkirim ke server Monthly Pass (maks. 20). */
  settlements?: PendingSettlement[];
}

export const PENDING_SETTLEMENTS_LIMIT = 20;

export interface WalletFlags {
  tutorialRewarded: boolean;
  luckySeed: number;
  importedTo?: string;
  /** Hadiah khas Lucky Box yang dimiliki (id dari src/config/luckyExclusives.ts). */
  collection: string[];
  /** Nomor hari WIB saat Lucky Box gratis terakhir dibuka (0 = belum pernah). */
  luckyFreeDay: number;
}

/** Rapikan flags dompet dari data luar (penyimpanan, server). */
export function sanitizeFlags(raw: unknown): WalletFlags {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<WalletFlags>;
  return {
    tutorialRewarded: r.tutorialRewarded === true,
    luckySeed: Math.max(1, nat(r.luckySeed)),
    ...(typeof r.importedTo === 'string' ? { importedTo: r.importedTo } : {}),
    collection: Array.isArray(r.collection) ? [...new Set(r.collection.filter(isExclusiveId))] : [],
    luckyFreeDay: nat(r.luckyFreeDay),
  };
}

export interface ProfileData {
  version: number;
  wallet: { diamonds: number; nextTxId: number; ledger: DiamondTx[] };
  items: Record<ItemId, number>;
  /** Booster Pass sementara dompet TAMU (dompet akun menyimpannya di server). */
  boosters: BoosterWallet;
  daily: DailyState;
  entitlements: Entitlements;
  payments: { records: PaymentRecord[]; claimedGrants: string[] };
  flags: WalletFlags;
  /**
   * Dompet AKUN (0.26.1): saat login & server pembayaran aktif, diamond/item/hadiah harian dibaca dari sini
   * (salinan dari server), bukan dari wallet/items/daily di atas (itu dompet TAMU perangkat ini).
   */
  account: AccountCache | null;
  /** Isi profil pernah diubah di luar game (segel tidak cocok). */
  tampered?: boolean;
}

export function createProfile(): ProfileData {
  return {
    version: PROFILE_VERSION,
    wallet: { diamonds: 0, nextTxId: 1, ledger: [] },
    items: Object.fromEntries(ITEM_IDS.map((id) => [id, 0])) as Record<ItemId, number>,
    boosters: createBoosterWallet(),
    daily: { streak: 0, lastDayNo: 0, lastCycleDay: 0, maxSeenMs: 0, history: [] },
    entitlements: { pass: null, perms: [], themes: [], activeTheme: DEFAULT_THEME, cosmetics: { cart: null, canopy: null } },
    payments: { records: [], claimedGrants: [] },
    flags: { tutorialRewarded: false, luckySeed: 1, collection: [], luckyFreeDay: 0 },
    account: null,
  };
}

const nat = (v: unknown): number => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);
const isTheme = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v);
const isBoosterKind = (v: unknown): v is BoosterPassKind => (BOOSTER_PASS_KINDS as readonly unknown[]).includes(v);

export function sanitizeBoosterWallet(raw: unknown): BoosterWallet {
  const out = createBoosterWallet();
  if (typeof raw !== 'object' || raw === null) return out;
  const r = raw as Partial<BoosterWallet>;
  for (const k of BOOSTER_PASS_KINDS) out.until[k] = nat(r.until?.[k]);
  if (Array.isArray(r.log)) {
    out.log = r.log
      .filter((l): l is BoosterPassLog => !!l && isBoosterKind(l.kind) && nat(l.days) > 0 && nat(l.at) > 0 && nat(l.until) > 0 && (l.source === 'shop' || l.source === 'item'))
      .map((l) => ({ kind: l.kind, days: l.days, at: l.at, until: l.until, source: l.source }))
      .slice(-BOOSTER_LOG_LIMIT);
  }
  return out;
}

/** Rapikan profil dari penyimpanan (data rusak/hilang → nilai aman, data valid dipertahankan). */
export function sanitizeProfile(raw: unknown): ProfileData {
  const base = createProfile();
  if (typeof raw !== 'object' || raw === null) return base;
  const r = raw as Partial<ProfileData>;
  const w = r.wallet ?? base.wallet;
  const ledger = Array.isArray(w.ledger) ? w.ledger.filter((t) => t && Number.isInteger(t.amount) && t.amount > 0 && (t.kind === 'credit' || t.kind === 'debit')).slice(-LEDGER_LIMIT) : [];
  const items = { ...base.items };
  for (const id of ITEM_IDS) items[id] = nat(r.items?.[id]);
  const d = r.daily ?? base.daily;
  const e = r.entitlements ?? base.entitlements;
  const pass = e.pass && e.pass.owned === true ? { owned: true as const, source: e.pass.source ?? 'restore', orderId: e.pass.orderId ?? null, at: nat(e.pass.at) } : null;
  const themes = Array.isArray(e.themes) ? [...new Set(e.themes.filter(isTheme))] : [];
  const perms = Array.isArray(e.perms) ? [...new Set(e.perms.filter(isBoosterKind))] : [];
  const activeTheme = isTheme(e.activeTheme) ? e.activeTheme : DEFAULT_THEME;
  const cosmetic = (v: unknown, kind: 'cart' | 'canopy'): string | null => (isExclusiveId(v) && exclusiveDef(v)?.kind === kind ? v : null);
  const cosmetics = { cart: cosmetic(e.cosmetics?.cart, 'cart'), canopy: cosmetic(e.cosmetics?.canopy, 'canopy') };
  const payments = r.payments ?? base.payments;
  return {
    version: PROFILE_VERSION,
    wallet: { diamonds: nat(w.diamonds), nextTxId: Math.max(1, nat(w.nextTxId)), ledger },
    items,
    boosters: sanitizeBoosterWallet(r.boosters),
    daily: {
      streak: nat(d.streak),
      lastDayNo: nat(d.lastDayNo),
      lastCycleDay: Math.min(7, nat(d.lastCycleDay)),
      maxSeenMs: nat(d.maxSeenMs),
      history: Array.isArray(d.history) ? d.history.slice(-DAILY_RULES.historyLimit) : [],
    },
    entitlements: { pass, perms, themes, activeTheme, cosmetics },
    payments: {
      records: Array.isArray(payments.records) ? payments.records.filter((p) => p && typeof p.orderId === 'string').slice(-PAYMENT_HISTORY_LIMIT) : [],
      claimedGrants: Array.isArray(payments.claimedGrants) ? payments.claimedGrants.filter((g) => typeof g === 'string') : [],
    },
    flags: sanitizeFlags(r.flags),
    account: sanitizeAccount(r.account),
    ...(r.tampered ? { tampered: true } : {}),
  };
}

function sanitizeAccount(raw: unknown): AccountCache | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Partial<AccountCache>;
  if (typeof r.uid !== 'string' || !r.uid) return null;
  let snapshot: AccountSnapshot | null = null;
  const sn = r.snapshot;
  if (sn && typeof sn === 'object' && sn.uid === r.uid) {
    const w = sanitizeProfile({ wallet: sn.wallet, items: sn.items, boosters: sn.boosters, daily: sn.daily, flags: sn.flags });
    snapshot = {
      uid: r.uid,
      version: nat(sn.version),
      wallet: w.wallet,
      items: w.items,
      boosters: w.boosters,
      daily: w.daily,
      flags: { tutorialRewarded: w.flags.tutorialRewarded, luckySeed: w.flags.luckySeed, collection: w.flags.collection, luckyFreeDay: w.flags.luckyFreeDay },
      pass: sn.pass === true,
      perms: Array.isArray(sn.perms) ? [...new Set(sn.perms.filter(isBoosterKind))] : [],
      themes: Array.isArray(sn.themes) ? sn.themes.filter(isTheme) : [],
      serverNow: nat(sn.serverNow),
    };
  }
  const pending = Array.isArray(r.pending) ? r.pending.filter((p) => p && typeof p.key === 'string' && typeof p.op === 'object' && p.op !== null).slice(-20) : [];
  const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  const settlements = Array.isArray(r.settlements)
    ? r.settlements
        .filter((x): x is PendingSettlement => !!x && typeof x.id === 'string' && nat(x.day) > 0 && num(x.revenue) && num(x.netProfit) && num(x.satisfaction))
        .map((x) => ({ id: x.id, day: x.day, revenue: x.revenue, netProfit: x.netProfit, satisfaction: x.satisfaction, tampered: x.tampered === true, at: nat(x.at) }))
        .slice(-PENDING_SETTLEMENTS_LIMIT)
    : [];
  return { uid: r.uid, snapshot, syncedAt: nat(r.syncedAt), pending, monthly: isMonthlyView(r.monthly) ? r.monthly : null, settlements };
}

/** Pemeriksaan ketat sebelum perubahan disimpan (bug → error, perubahan dibatalkan). */
export function validateProfile(p: ProfileData): void {
  if (!Number.isInteger(p.wallet.diamonds) || p.wallet.diamonds < 0) throw new Error(`Saldo diamond tidak valid: ${p.wallet.diamonds}`);
  for (const id of ITEM_IDS) if (!Number.isInteger(p.items[id]) || p.items[id] < 0) throw new Error(`Jumlah item ${id} tidak valid`);
  if (!Number.isInteger(p.daily.streak) || p.daily.streak < 0) throw new Error('Streak tidak valid');
  if (p.daily.lastCycleDay < 0 || p.daily.lastCycleDay > 7) throw new Error('Hari siklus tidak valid');
  if (!isTheme(p.entitlements.activeTheme)) throw new Error('Tema aktif tidak dikenal');
  for (const t of p.entitlements.themes) if (!isTheme(t)) throw new Error(`Tema tidak dikenal: ${t}`);
}

// ---------------------------------------------------------------- dompet diamond

/** Bagian profil yang memegang saldo (profil perangkat atau dompet akun di server). */
export type WalletHolder = Pick<ProfileData, 'wallet'>;

function pushTx(p: WalletHolder, tx: Omit<DiamondTx, 'id'>): DiamondTx {
  const full = { id: p.wallet.nextTxId++, ...tx };
  p.wallet.ledger.push(full);
  if (p.wallet.ledger.length > LEDGER_LIMIT) p.wallet.ledger.splice(0, p.wallet.ledger.length - LEDGER_LIMIT);
  return full;
}

export function creditDiamonds(p: WalletHolder, amount: number, source: string, at: number, ref?: string): DiamondTx | null {
  if (!Number.isInteger(amount) || amount < 0) throw new GameRuleError('amount-invalid', tr('Jumlah diamond tidak valid.'));
  if (amount === 0) return null;
  const before = p.wallet.diamonds;
  p.wallet.diamonds += amount;
  return pushTx(p, { at, source, kind: 'credit', amount, before, after: p.wallet.diamonds, ...(ref ? { ref } : {}) });
}

/** Kurangi diamond. Melempar GameRuleError tanpa mengubah apa pun jika saldo kurang. */
export function debitDiamonds(p: WalletHolder, amount: number, source: string, at: number, ref?: string): DiamondTx {
  if (!Number.isInteger(amount) || amount <= 0) throw new GameRuleError('amount-invalid', tr('Jumlah diamond tidak valid.'));
  if (p.wallet.diamonds < amount) throw new GameRuleError('diamond-short', tr('Diamond tidak cukup: butuh {need}, punya {have}.', { need: amount, have: p.wallet.diamonds }), { need: amount, have: p.wallet.diamonds });
  const before = p.wallet.diamonds;
  p.wallet.diamonds -= amount;
  return pushTx(p, { at, source, kind: 'debit', amount, before, after: p.wallet.diamonds, ...(ref ? { ref } : {}) });
}

export function addItems(p: Pick<ProfileData, 'items'>, items: Partial<Record<ItemId, number>>): void {
  for (const [id, n] of Object.entries(items) as [ItemId, number][]) if (n > 0) p.items[id] += n;
}

export function takeItem(p: Pick<ProfileData, 'items'>, id: ItemId, n = 1): void {
  if (p.items[id] < n) throw new GameRuleError('item-short', tr('Item tidak tersedia.'));
  p.items[id] -= n;
}

// ---------------------------------------------------------------- hadiah harian (WIB)

const DAY_MS = 86_400_000;
const OFFSET_MS = DAILY_RULES.utcOffsetMinutes * 60_000;

/** Nomor hari kalender WIB (hari sejak 1 Jan 1970 WIB). */
export function wibDayNo(ms: number): number {
  return Math.floor((ms + OFFSET_MS) / DAY_MS);
}

/** Tanggal WIB YYYY-MM-DD. */
export function wibDateKey(ms: number): string {
  return new Date(wibDayNo(ms) * DAY_MS).toISOString().slice(0, 10);
}

/** Saat reset berikutnya (00.00 WIB) dalam ms. */
export function nextWibMidnight(ms: number): number {
  return (wibDayNo(ms) + 1) * DAY_MS - OFFSET_MS;
}

/** claimed = sudah diklaim hari ini; clock = jam perangkat mundur; offline = dompet akun belum terhubung. */
export type DailyBlock = 'claimed' | 'clock' | 'offline';

export interface DailyStatus {
  todayKey: string;
  /** Hari siklus (1–7) yang bisa diklaim hari ini / berikutnya. */
  cycleDay: number;
  canClaim: boolean;
  block: DailyBlock | null;
  /** Streak setelah klaim hari ini (atau streak berjalan jika sudah diklaim). */
  streak: number;
  /** Streak sebelumnya terputus (lewat ≥ 1 hari tanpa klaim). */
  broken: boolean;
  nextResetMs: number;
  msToReset: number;
}

export function dailyStatus(d: Readonly<DailyState>, now: number): DailyStatus {
  const today = wibDayNo(now);
  const rolledBack = now < d.maxSeenMs - DAILY_RULES.rollbackToleranceMs || (d.lastDayNo > 0 && today < d.lastDayNo);
  const claimedToday = d.lastDayNo === today;
  const continues = d.lastDayNo > 0 && d.lastDayNo === today - 1;
  const fresh = d.lastDayNo === 0;
  let cycleDay: number;
  let streak: number;
  if (claimedToday) {
    cycleDay = d.lastCycleDay;
    streak = d.streak;
  } else if (continues) {
    cycleDay = (d.lastCycleDay % 7) + 1;
    streak = d.streak + 1;
  } else {
    cycleDay = 1;
    streak = 1;
  }
  const nextResetMs = nextWibMidnight(now);
  const block: DailyBlock | null = rolledBack ? 'clock' : claimedToday ? 'claimed' : null;
  return {
    todayKey: wibDateKey(now),
    cycleDay,
    canClaim: block === null,
    block,
    streak,
    broken: !fresh && !claimedToday && !continues && !rolledBack,
    nextResetMs,
    msToReset: Math.max(0, nextResetMs - now),
  };
}

export interface RewardGrant {
  cycleDay: number;
  base: { cash: number; diamonds: number; items: Partial<Record<ItemId, number>> };
  /** Bonus premium (Pass/booster): uang & diamond dikali, item tak terbagi diganti diamond setara. */
  bonus: { cash: number; diamonds: number; itemDiamonds: number };
  total: { cash: number; diamonds: number; items: Partial<Record<ItemId, number>> };
}

/**
 * Hitung isi hadiah satu hari siklus. `rate` = total bonus hadiah harian dari SEMUA sumber premium yang aktif
 * (Angkringan Pass +50%, Booster Pass sementara +5%, Booster Pass permanen +15%, dijumlahkan; lihat
 * dailyRewardRate di src/premium/modifiers.ts). Aturan bonus, transparan & tanpa setengah item:
 * - uang kas: × rate, dibulatkan ke Rp1.000 terdekat;
 * - diamond: × rate, dibulatkan ke diamond terdekat (0,5 ke atas);
 * - item (tidak bisa dibagi): jumlah item tetap, bonusnya diamond senilai rate × harga setara item.
 */
export function rewardFor(cycleDay: number, rate: number, rewards: readonly DailyRewardDef[] = DAILY_REWARDS): RewardGrant {
  const def = rewards.find((r) => r.day === cycleDay) ?? rewards[0]!;
  const cash = def.cash ?? 0;
  const diamonds = def.diamonds ?? 0;
  const items = { ...(def.items ?? {}) };
  const itemValue = (Object.entries(items) as [ItemId, number][]).reduce((s, [id, n]) => s + ITEM_DIAMOND_VALUE[id] * n, 0);
  const bonus = {
    cash: Math.round((cash * rate) / 1000) * 1000,
    diamonds: Math.round(diamonds * rate),
    itemDiamonds: Math.round(itemValue * rate),
  };
  return {
    cycleDay: def.day,
    base: { cash, diamonds, items },
    bonus,
    total: { cash: cash + bonus.cash, diamonds: diamonds + bonus.diamonds + bonus.itemDiamonds, items },
  };
}

/**
 * Catat klaim hadiah harian di profil (tanpa memberikan isinya — itu tugas PremiumService).
 * Melempar GameRuleError jika sudah diklaim hari ini atau jam perangkat mundur.
 */
export function recordDailyClaim(p: Pick<ProfileData, 'daily'>, now: number, rate: number): RewardGrant {
  const st = dailyStatus(p.daily, now);
  if (st.block === 'claimed') throw new GameRuleError('daily-claimed', tr('Hadiah hari ini sudah diklaim. Kembali lagi setelah 00.00 WIB.'));
  if (st.block === 'clock') throw new GameRuleError('daily-clock', tr('Jam perangkat terlihat mundur. Atur jam perangkat ke waktu yang benar untuk mengklaim hadiah.'));
  const grant = rewardFor(st.cycleDay, rate);
  p.daily.streak = st.streak;
  p.daily.lastDayNo = wibDayNo(now);
  p.daily.lastCycleDay = st.cycleDay;
  p.daily.maxSeenMs = Math.max(p.daily.maxSeenMs, now);
  p.daily.history.push({ key: st.todayKey, cycleDay: st.cycleDay, at: now, pass: rate > 0 });
  if (p.daily.history.length > DAILY_RULES.historyLimit) p.daily.history.splice(0, p.daily.history.length - DAILY_RULES.historyLimit);
  return grant;
}

/** Catat waktu yang terlihat (dipanggil berkala) supaya jam mundur bisa dideteksi. */
export function observeTime(p: Pick<ProfileData, 'daily'>, now: number): boolean {
  if (now <= p.daily.maxSeenMs) return false;
  p.daily.maxSeenMs = now;
  return true;
}

// ---------------------------------------------------------------- kepemilikan

export function ownsTheme(p: Readonly<ProfileData>, id: ThemeId): boolean {
  return THEMES.find((t) => t.id === id)?.free === true || p.entitlements.themes.includes(id);
}

export function ownsPass(p: Readonly<ProfileData>): boolean {
  return p.entitlements.pass?.owned === true;
}
