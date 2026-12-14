import { BOOSTER_PASS_KINDS, ITEM_IDS, PRODUCTS, REAL_DAY_MS, THEMES, pickLang, type BoosterPassKind, type ItemId, type ThemeId } from '../config/premiumConfig';
import { tr } from '../i18n/i18n';
import { GameRuleError } from '../systems/rules';
import { formatRupiah } from '../utils/formatting';
import type { PremiumArt } from '../ui/premium/art';
import { boosterPassName, itemName, themeLabel } from './names';
import { activateBoosterPass, addItems, creditDiamonds, type BoosterWallet, type ProfileData } from './profile';

/**
 * TOKO DINAMIS (0.28.0): penawaran & bundle yang dibuat pemilik game dari halaman admin, tanpa deploy.
 *
 * Modul ini dipakai bersama oleh game, server pembayaran (server/payments), dan halaman admin:
 * - bentuk isi paket (`OfferContent`) dan aturannya (`validateContents`, `validateOfferInput`);
 * - pemberian isi paket ke dompet akun (`grantOfferContents`), sama di server dan pengujian;
 * - label isi paket untuk tampilan (`contentLabel`).
 *
 * Sumber kebenaran penawaran = database server (tabel shop_offers). Game hanya menampilkan yang dikirim server,
 * dan harga/isi yang dibayar selalu dibaca ulang server lalu dibekukan di pesanan (lihat docs/premium/TOKO-DINAMIS.md).
 */

/** Teks dua bahasa. `en` kosong = pakai teks Indonesia. */
export interface LocalText {
  id: string;
  en: string;
}

export type OfferContent =
  | { kind: 'diamonds'; amount: number }
  /** Uang kas masuk ke permainan yang sedang dimainkan di perangkat yang mengklaim. */
  | { kind: 'cash'; amount: number }
  | { kind: 'booster'; booster: BoosterPassKind; days: number }
  | { kind: 'item'; item: ItemId; qty: number }
  /** Tema yang sudah ada di game (tema baru tetap butuh deploy karena asetnya ada di public/). */
  | { kind: 'theme'; themeId: ThemeId };

export type OfferContentKind = OfferContent['kind'];
export type OfferPriceKind = 'idr' | 'diamonds';

/** Penawaran lengkap (dari database). */
export interface OfferDef {
  id: string;
  name: LocalText;
  description: LocalText;
  priceKind: OfferPriceKind;
  price: number;
  contents: OfferContent[];
  /** null = tanpa batas; 1 = sekali per akun. */
  limitPerAccount: number | null;
  /** ms; null = langsung. */
  startsAt: number | null;
  /** ms; null = tanpa akhir. */
  endsAt: number | null;
  badge: LocalText | null;
  art: OfferArt | null;
  sort: number;
  active: boolean;
  /** Naik setiap kali admin mengubah penawaran. */
  version: number;
}

/** Penawaran yang dikirim ke game (hanya yang aktif & dalam masa tayang). */
export interface OfferView {
  id: string;
  version: number;
  name: LocalText;
  description: LocalText;
  badge: LocalText | null;
  art: OfferArt | null;
  priceKind: OfferPriceKind;
  price: number;
  contents: OfferContent[];
  limitPerAccount: number | null;
  startsAt: number | null;
  endsAt: number | null;
  /** Sudah dibeli akun ini berapa kali (null = tidak login). */
  bought: number | null;
}

/** Jawaban GET /v1/offers. */
export interface OffersResponse {
  offers: OfferView[];
  /** false = pembelian QRIS ditutup sementara (penawaran Rupiah tampil "Segera hadir"). */
  purchasesOpen: boolean;
  serverNow: number;
}

/** Pembelian penawaran (QRIS lunas) yang isinya belum masuk dompet akun. Isi dibekukan saat dibeli. */
export interface OfferClaimable {
  purchaseId: string;
  offerId: string;
  name: LocalText;
  contents: OfferContent[];
}

/** Ikon kartu penawaran (nama ikon dari src/ui/premium/art.ts). */
export const OFFER_ARTS = ['gift', 'gem', 'pass', 'box', 'box_special', 'box_premium', 'bolt', 'coin', 'pack', 'pack_premium', 'pot', 'palette', 'crate', 'ticket', 'calendar', 'badge'] as const satisfies readonly PremiumArt[];
export type OfferArt = (typeof OFFER_ARTS)[number];

export const OFFER_CONTENT_KINDS: readonly OfferContentKind[] = ['diamonds', 'cash', 'booster', 'item', 'theme'];

/** Batas wajar isi & penawaran (melindungi dari salah ketik di admin). */
export const OFFER_LIMITS = {
  minContents: 1,
  maxContents: 12,
  maxDiamonds: 100_000,
  maxCash: 1_000_000_000,
  maxDays: 30,
  maxQty: 100,
  /** Harga Rupiah: minimal & maksimal. */
  minIdr: 1_000,
  maxIdr: 10_000_000,
  maxPriceDiamonds: 100_000,
  maxLimitPerAccount: 1_000,
  maxName: 60,
  maxDescription: 300,
  maxBadge: 24,
} as const;

/** Id penawaran: huruf kecil, angka, garis bawah. */
export const OFFER_ID_RE = /^[a-z0-9_]{3,40}$/;
/** productId pesanan QRIS untuk penawaran: 'offer:<id>'. */
export const OFFER_PRODUCT_PREFIX = 'offer:';

export function offerProductId(offerId: string): string {
  return `${OFFER_PRODUCT_PREFIX}${offerId}`;
}

/** Id penawaran dari productId pesanan ('offer:<id>' → '<id>'), atau null bila bukan penawaran. */
export function offerIdOf(productId: string): string | null {
  if (!productId.startsWith(OFFER_PRODUCT_PREFIX)) return null;
  const id = productId.slice(OFFER_PRODUCT_PREFIX.length);
  return OFFER_ID_RE.test(id) ? id : null;
}

/** Produk tema (kepemilikan di server) untuk sebuah tema. */
export function themeProductId(themeId: string): string | undefined {
  return PRODUCTS.find((p) => p.kind === 'theme' && p.themeId === themeId)?.id;
}

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const intIn = (v: unknown, min: number, max: number): v is number => isInt(v) && v >= min && v <= max;
const fmt = (n: number): string => n.toLocaleString('id-ID');

/** Masalah pada satu isi paket (pesan bahasa Indonesia untuk admin). */
function contentProblems(c: unknown, n: number): string[] {
  const at = `Isi ke-${n}`;
  if (typeof c !== 'object' || c === null) return [`${at}: bentuk tidak dikenal.`];
  const r = c as Record<string, unknown>;
  switch (r.kind) {
    case 'diamonds':
      return intIn(r.amount, 1, OFFER_LIMITS.maxDiamonds) ? [] : [`${at} (diamond): jumlah harus bilangan bulat 1 sampai ${fmt(OFFER_LIMITS.maxDiamonds)}.`];
    case 'cash':
      return intIn(r.amount, 1, OFFER_LIMITS.maxCash) ? [] : [`${at} (uang kas): jumlah harus bilangan bulat 1 sampai ${fmt(OFFER_LIMITS.maxCash)}.`];
    case 'booster': {
      const out: string[] = [];
      if (!(BOOSTER_PASS_KINDS as readonly unknown[]).includes(r.booster)) out.push(`${at} (booster): jenis harus salah satu dari ${BOOSTER_PASS_KINDS.join(', ')}.`);
      if (!intIn(r.days, 1, OFFER_LIMITS.maxDays)) out.push(`${at} (booster): hari harus bilangan bulat 1 sampai ${OFFER_LIMITS.maxDays}.`);
      return out;
    }
    case 'item': {
      const out: string[] = [];
      if (!(ITEM_IDS as readonly unknown[]).includes(r.item)) out.push(`${at} (item): item tidak dikenal.`);
      if (!intIn(r.qty, 1, OFFER_LIMITS.maxQty)) out.push(`${at} (item): jumlah harus bilangan bulat 1 sampai ${OFFER_LIMITS.maxQty}.`);
      return out;
    }
    case 'theme': {
      const t = THEMES.find((x) => x.id === r.themeId);
      if (!t) return [`${at} (tema): tema tidak ada di game. Tema baru harus di-deploy dulu.`];
      if (t.free) return [`${at} (tema): tema ini gratis untuk semua pemain.`];
      return themeProductId(t.id) ? [] : [`${at} (tema): tema ini tidak punya produk kepemilikan.`];
    }
    default:
      return [`${at}: jenis harus salah satu dari ${OFFER_CONTENT_KINDS.join(', ')}.`];
  }
}

/** Periksa isi paket. Mengembalikan daftar masalah (kosong = valid). */
export function validateContents(x: unknown): string[] {
  if (!Array.isArray(x)) return ['Isi paket harus berupa daftar.'];
  if (x.length < OFFER_LIMITS.minContents) return ['Isi paket minimal 1.'];
  if (x.length > OFFER_LIMITS.maxContents) return [`Isi paket maksimal ${OFFER_LIMITS.maxContents}.`];
  const out = x.flatMap((c, i) => contentProblems(c, i + 1));
  const themes = x.filter((c): c is { kind: 'theme'; themeId: string } => (c as { kind?: unknown })?.kind === 'theme').map((c) => c.themeId);
  if (new Set(themes).size !== themes.length) out.push('Tema yang sama tidak boleh muncul dua kali.');
  return out;
}

/** Salin isi paket yang sudah valid ke bentuk bersih (field lain dibuang). null = tidak valid. */
export function parseContents(x: unknown): OfferContent[] | null {
  if (validateContents(x).length) return null;
  return (x as Record<string, unknown>[]).map((r): OfferContent => {
    switch (r.kind) {
      case 'diamonds':
        return { kind: 'diamonds', amount: r.amount as number };
      case 'cash':
        return { kind: 'cash', amount: r.amount as number };
      case 'booster':
        return { kind: 'booster', booster: r.booster as BoosterPassKind, days: r.days as number };
      case 'item':
        return { kind: 'item', item: r.item as ItemId, qty: r.qty as number };
      default:
        return { kind: 'theme', themeId: r.themeId as ThemeId };
    }
  });
}

/** Data penawaran dari formulir admin (sebelum disimpan). */
export interface OfferInput {
  id: string;
  name: LocalText;
  description: LocalText;
  priceKind: OfferPriceKind;
  price: number;
  contents: OfferContent[];
  limitPerAccount: number | null;
  startsAt: number | null;
  endsAt: number | null;
  badge: LocalText | null;
  art: OfferArt | null;
  sort: number;
}

function text(raw: unknown, label: string, max: number, required: boolean, out: string[]): LocalText | null {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const id = typeof r.id === 'string' ? r.id.trim() : '';
  const en = typeof r.en === 'string' ? r.en.trim() : '';
  if (!id) {
    if (required) out.push(`${label} (Indonesia) wajib diisi.`);
    if (en) out.push(`${label}: isi teks Indonesia dulu.`);
    return null;
  }
  if (id.length > max || en.length > max) out.push(`${label} maksimal ${max} karakter.`);
  return { id, en };
}

const optInt = (v: unknown): number | null | undefined => (v === null || v === undefined || v === '' ? null : typeof v === 'string' ? (v.trim() === '' ? null : Number(v)) : (v as number));

/** Periksa data formulir admin. `problems` kosong = `value` siap disimpan. */
export function validateOfferInput(raw: unknown): { value: OfferInput | null; problems: string[] } {
  const out: string[] = [];
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const id = typeof r.id === 'string' ? r.id.trim() : '';
  if (!OFFER_ID_RE.test(id)) out.push('ID harus 3–40 karakter: huruf kecil, angka, atau garis bawah (_).');
  const name = text(r.name, 'Nama', OFFER_LIMITS.maxName, true, out);
  const description = text(r.description, 'Deskripsi', OFFER_LIMITS.maxDescription, true, out);
  const badge = text(r.badge, 'Badge', OFFER_LIMITS.maxBadge, false, out);
  const priceKind = r.priceKind === 'idr' || r.priceKind === 'diamonds' ? r.priceKind : null;
  if (!priceKind) out.push('Jenis harga harus Rupiah (QRIS) atau diamond.');
  const price = optInt(r.price);
  if (priceKind === 'idr' && !intIn(price, OFFER_LIMITS.minIdr, OFFER_LIMITS.maxIdr)) out.push(`Harga Rupiah harus bilangan bulat ${fmt(OFFER_LIMITS.minIdr)} sampai ${fmt(OFFER_LIMITS.maxIdr)}.`);
  if (priceKind === 'diamonds' && !intIn(price, 1, OFFER_LIMITS.maxPriceDiamonds)) out.push(`Harga diamond harus bilangan bulat 1 sampai ${fmt(OFFER_LIMITS.maxPriceDiamonds)}.`);
  const limit = optInt(r.limitPerAccount);
  if (limit !== null && !intIn(limit, 1, OFFER_LIMITS.maxLimitPerAccount)) out.push(`Batas per akun harus kosong (tanpa batas) atau 1 sampai ${OFFER_LIMITS.maxLimitPerAccount}.`);
  const startsAt = optInt(r.startsAt);
  const endsAt = optInt(r.endsAt);
  if (startsAt !== null && !intIn(startsAt, 0, 8.64e15)) out.push('Waktu mulai tidak valid.');
  if (endsAt !== null && !intIn(endsAt, 0, 8.64e15)) out.push('Waktu berakhir tidak valid.');
  if (isInt(startsAt) && isInt(endsAt) && endsAt <= startsAt) out.push('Waktu berakhir harus setelah waktu mulai.');
  const art = r.art === null || r.art === undefined || r.art === '' ? null : (OFFER_ARTS as readonly unknown[]).includes(r.art) ? (r.art as OfferArt) : undefined;
  if (art === undefined) out.push('Ikon tidak dikenal.');
  const sort = optInt(r.sort) ?? 0;
  if (!intIn(sort, -1_000_000, 1_000_000)) out.push('Urutan harus bilangan bulat.');
  out.push(...validateContents(r.contents));
  if (out.length) return { value: null, problems: out };
  return {
    value: {
      id,
      name: name!,
      description: description!,
      priceKind: priceKind!,
      price: price as number,
      contents: parseContents(r.contents)!,
      limitPerAccount: limit as number | null,
      startsAt: startsAt as number | null,
      endsAt: endsAt as number | null,
      badge,
      art: art ?? null,
      sort: sort as number,
    },
    problems: [],
  };
}

/** Penawaran aktif dan dalam masa tayang pada waktu `now`. */
export function offerOnSale(o: Pick<OfferDef, 'active' | 'startsAt' | 'endsAt'>, now: number): boolean {
  return o.active && (o.startsAt === null || o.startsAt <= now) && (o.endsAt === null || now < o.endsAt);
}

/** Sisa pembelian untuk akun (null = tanpa batas). */
export function offerRemaining(o: Pick<OfferView, 'limitPerAccount'>, bought: number): number | null {
  return o.limitPerAccount === null ? null : Math.max(0, o.limitPerAccount - bought);
}

/** Teks dua bahasa dalam bahasa pemain. */
export function localText(t: LocalText): string {
  return pickLang({ id: t.id, en: t.en || t.id });
}

// ---------------------------------------------------------------- pemberian isi paket

/** Hasil pemberian isi paket ke dompet. Uang kas & tema dikembalikan (diterapkan di luar dompet). */
export interface OfferGrant {
  cash: number;
  themes: ThemeId[];
  boosters: { kind: BoosterPassKind; until: number }[];
}

/**
 * Booster dari paket yang sudah DIBAYAR: diperpanjang seperti biasa, tetapi batas 30 hari ke depan tidak membuat
 * paket ditolak (waktu tetap ditambahkan & tercatat di riwayat booster).
 */
function grantBooster(w: { boosters: BoosterWallet }, kind: BoosterPassKind, days: number, now: number): number {
  try {
    return activateBoosterPass(w, kind, days, now, 'shop');
  } catch (e) {
    if (!(e instanceof GameRuleError) || e.code !== 'booster-max') throw e;
    const until = Math.max(now, w.boosters.until[kind]) + days * REAL_DAY_MS;
    w.boosters.until[kind] = until;
    w.boosters.log.push({ kind, days, at: now, until, source: 'shop' });
    return until;
  }
}

/** Masukkan isi paket ke dompet (diamond, item, booster). `ref` = id pembelian (riwayat transaksi). */
export function grantOfferContents(w: Pick<ProfileData, 'wallet' | 'items' | 'boosters'>, contents: readonly OfferContent[], now: number, ref: string): OfferGrant {
  const got: OfferGrant = { cash: 0, themes: [], boosters: [] };
  for (const c of contents) {
    switch (c.kind) {
      case 'diamonds':
        creditDiamonds(w, c.amount, 'offer', now, ref);
        break;
      case 'cash':
        got.cash += c.amount;
        break;
      case 'item':
        addItems(w, { [c.item]: c.qty });
        break;
      case 'booster':
        got.boosters.push({ kind: c.booster, until: grantBooster(w, c.booster, c.days, now) });
        break;
      case 'theme':
        if (!got.themes.includes(c.themeId)) got.themes.push(c.themeId);
        break;
    }
  }
  return got;
}

// ---------------------------------------------------------------- tampilan

/** Label singkat satu isi paket, mis. "100 diamond", "Booster Income Pass 1 hari". */
export function contentLabel(c: OfferContent): string {
  switch (c.kind) {
    case 'diamonds':
      return tr('{n} diamond', { n: c.amount });
    case 'cash':
      return tr('Uang kas {cash}', { cash: formatRupiah(c.amount) });
    case 'booster':
      return tr('{name} {days} hari', { name: boosterPassName(c.booster), days: c.days });
    case 'item':
      return c.qty > 1 ? tr('{name} ×{n}', { name: itemName(c.item), n: c.qty }) : itemName(c.item);
    case 'theme':
      return themeLabel(c.themeId);
  }
}

/** Ikon untuk satu isi paket. */
export function contentArt(c: OfferContent): PremiumArt {
  switch (c.kind) {
    case 'diamonds':
      return 'gem';
    case 'cash':
      return 'coin';
    case 'booster':
      return 'bolt';
    case 'item':
      return c.item.startsWith('lucky_box') ? 'box' : c.item.startsWith('ingredient') ? 'pack' : c.item.startsWith('voucher') ? 'ticket' : 'bolt';
    case 'theme':
      return 'palette';
  }
}
