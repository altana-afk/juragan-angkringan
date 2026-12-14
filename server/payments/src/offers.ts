import { offerOnSale, OFFER_ARTS, parseContents, type LocalText, type OfferArt, type OfferDef, type OfferInput, type OfferView } from '../../../src/premium/offers';
import type { OfferWrite, PaymentRepo } from './repo';
import type { OfferRow } from './types';

/**
 * TOKO DINAMIS di server (0.28.0): ubah baris database ↔ penawaran, dan daftar penawaran untuk game.
 * Aturan isi paket & formulir ada di src/premium/offers.ts (dipakai bersama game & admin).
 */

/** Teks dua bahasa dari kolom JSON. */
export function localText(raw: string | null): LocalText | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<LocalText>;
    if (typeof v?.id !== 'string' || !v.id) return null;
    return { id: v.id, en: typeof v.en === 'string' ? v.en : '' };
  } catch {
    return null;
  }
}

/** Penawaran dari baris database. null = data rusak (disunting manual) → tidak ditampilkan & tidak bisa dibeli. */
export function offerFromRow(r: OfferRow): OfferDef | null {
  let contents;
  try {
    contents = parseContents(JSON.parse(r.contents));
  } catch {
    return null;
  }
  const name = localText(r.name);
  const description = localText(r.description);
  if (!contents || !name || !description || (r.price_kind !== 'idr' && r.price_kind !== 'diamonds') || !(r.price > 0)) return null;
  return {
    id: r.id,
    name,
    description,
    priceKind: r.price_kind,
    price: r.price,
    contents,
    limitPerAccount: r.limit_per_account ?? null,
    startsAt: r.starts_at ?? null,
    endsAt: r.ends_at ?? null,
    badge: localText(r.badge),
    art: (OFFER_ARTS as readonly string[]).includes(r.art ?? '') ? (r.art as OfferArt) : null,
    sort: r.sort,
    active: r.active === 1,
    version: r.version,
  };
}

/** Data formulir admin yang sudah divalidasi → baris untuk disimpan. */
export function offerWrite(o: OfferInput): OfferWrite {
  return {
    id: o.id,
    name: JSON.stringify(o.name),
    description: JSON.stringify(o.description),
    price_kind: o.priceKind,
    price: o.price,
    contents: JSON.stringify(o.contents),
    limit_per_account: o.limitPerAccount,
    starts_at: o.startsAt,
    ends_at: o.endsAt,
    badge: o.badge ? JSON.stringify(o.badge) : null,
    art: o.art,
    sort: o.sort,
  };
}

export function offerView(d: OfferDef, bought: number | null): OfferView {
  return {
    id: d.id,
    version: d.version,
    name: d.name,
    description: d.description,
    badge: d.badge,
    art: d.art,
    priceKind: d.priceKind,
    price: d.price,
    contents: d.contents,
    limitPerAccount: d.limitPerAccount,
    startsAt: d.startsAt,
    endsAt: d.endsAt,
    bought,
  };
}

/** Penawaran yang sedang dijual (aktif & dalam masa tayang), urut. `uid` null = tidak login. */
export async function publicOffers(repo: PaymentRepo, uid: string | null, now: number): Promise<OfferView[]> {
  const [rows, counts] = await Promise.all([repo.listOffers(), uid ? repo.offerPurchaseCounts(uid) : Promise.resolve(null)]);
  return rows
    .map(offerFromRow)
    .filter((d): d is OfferDef => d !== null && offerOnSale(d, now))
    .sort((a, b) => a.sort - b.sort || a.id.localeCompare(b.id))
    .map((d) => offerView(d, counts ? counts[d.id] ?? 0 : null));
}

/** Penawaran yang boleh dibeli sekarang, atau null. */
export async function offerOnSaleById(repo: PaymentRepo, id: string, now: number): Promise<OfferDef | null> {
  const row = await repo.getOffer(id);
  const def = row ? offerFromRow(row) : null;
  return def && offerOnSale(def, now) ? def : null;
}
