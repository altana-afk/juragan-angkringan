import { describe, expect, it } from 'vitest';
import { validateContents } from '../src/premium/offers';
import { D1Repo, MemoryRepo, type OfferWrite, type PaymentRepo } from '../server/payments/src/repo';
import type { AccountCommit, OrderRow } from '../server/payments/src/types';
import { d1, DatabaseSync, migratedDb } from './helpers/paymentsDb';

/**
 * Toko Dinamis (0.28.0): penyimpanan penawaran & pembelian. Tes yang sama dijalankan pada MemoryRepo dan D1Repo
 * (SQLite sungguhan dengan migrasi 0006), supaya aturan database sama di pengujian dan di Cloudflare.
 */

const OFFER: OfferWrite = {
  id: 'uji_paket',
  name: JSON.stringify({ id: 'Paket Uji', en: 'Test Pack' }),
  description: JSON.stringify({ id: 'Isi uji.', en: 'Test.' }),
  price_kind: 'idr',
  price: 15_000,
  contents: JSON.stringify([{ kind: 'diamonds', amount: 100 }]),
  limit_per_account: 1,
  starts_at: null,
  ends_at: null,
  badge: null,
  art: 'gift',
  sort: 5,
};

function order(id: string, uid: string, snapshot: unknown): OrderRow {
  return { order_id: id, uid, product_id: 'offer:uji_paket', amount: 15_000, status: 'pending', mode: 'sandbox', idem_key: `k-${id}`, qr_string: 'x', qr_url: null, gateway_tx_id: null, created_at: 1, expires_at: 2, paid_at: null, updated_at: 1, offer_snapshot: JSON.stringify(snapshot) };
}

/** Satu penulisan dompet sederhana (hanya bagian penawaran yang diuji). */
function commit(uid: string, prevVersion: number | null, extra: Partial<AccountCommit>): AccountCommit {
  return { uid, prevVersion, state: JSON.stringify({ wallet: { diamonds: prevVersion ?? 0 } }), at: 100 + (prevVersion ?? 0), creditedGrants: [], ...extra };
}

const kinds: [string, () => { repo: PaymentRepo; seeded: boolean }][] = [['memori', () => ({ repo: new MemoryRepo(), seeded: false })]];
if (DatabaseSync) kinds.push(['D1 (SQLite)', () => ({ repo: new D1Repo(d1(migratedDb())), seeded: true })]);

describe.each(kinds)('Toko Dinamis: repo %s', (_name, make) => {
  it('migrasi 0006 menyiapkan StarterPack & MegaBonus nonaktif dengan isi valid', async () => {
    const { repo, seeded } = make();
    if (!seeded) return;
    const list = await repo.listOffers();
    expect(list.map((o) => [o.id, o.active, o.price_kind, o.price, o.limit_per_account])).toEqual([
      ['starter_pack', 0, 'idr', 15_000, 1],
      ['mega_bonus', 0, 'idr', 149_000, 1],
    ]);
    for (const o of list) expect(validateContents(JSON.parse(o.contents))).toEqual([]);
    expect(JSON.parse(list[0]!.contents)).toEqual([
      { kind: 'diamonds', amount: 100 },
      { kind: 'cash', amount: 500_000 },
      { kind: 'booster', booster: 'income', days: 1 },
      { kind: 'booster', booster: 'customers', days: 1 },
    ]);
  });

  it('buat, ubah (versi naik, status aktif tetap), nyalakan/matikan', async () => {
    const { repo } = make();
    expect(await repo.saveOffer(OFFER, 10)).toEqual({ version: 1, created: true });
    expect((await repo.getOffer('uji_paket'))?.active).toBe(0);
    expect(await repo.setOfferActive('uji_paket', true, 11)).toBe(true);
    expect(await repo.saveOffer({ ...OFFER, price: 20_000 }, 12)).toEqual({ version: 2, created: false });
    const o = await repo.getOffer('uji_paket');
    expect(o).toMatchObject({ price: 20_000, active: 1, version: 2, created_at: 10, updated_at: 12 });
    expect(await repo.setOfferActive('tidak_ada', true, 13)).toBe(false);
  });

  it('pesanan lunas → pembelian dicatat SEKALI dari snapshot pesanan', async () => {
    const { repo } = make();
    await repo.saveOffer(OFFER, 1);
    const o = order('JA-offer-0001', 'u1', { id: 'uji_paket', version: 1, priceKind: 'idr', price: 15_000, contents: [{ kind: 'diamonds', amount: 100 }] });
    await repo.insertOrder(o);
    // Penawaran diubah setelah pesanan dibuat: yang dicatat tetap snapshot.
    await repo.saveOffer({ ...OFFER, contents: JSON.stringify([{ kind: 'diamonds', amount: 1 }]) }, 2);
    expect(await repo.markPaidAndGrant(o, 50, { offer: true }, 'tx')).toBe(true);
    expect(await repo.markPaidAndGrant(o, 51, { offer: true }, 'tx')).toBe(false);
    const list = await repo.uncreditedOfferPurchases('u1');
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ purchase_id: 'JA-offer-0001', offer_id: 'uji_paket', offer_version: 1, price_kind: 'idr', price: 15_000, purchased_at: 50, credited_at: null });
    expect(JSON.parse(list[0]!.contents)).toEqual([{ kind: 'diamonds', amount: 100 }]);
    expect(await repo.offerPurchaseCounts('u1')).toEqual({ uji_paket: 1 });
  });

  it('kredit pembelian ke dompet: sekali, ikut penulisan dompet', async () => {
    const { repo } = make();
    const o = order('JA-offer-0002', 'u1', { id: 'uji_paket', version: 1, priceKind: 'idr', price: 15_000, contents: [] });
    await repo.insertOrder(o);
    await repo.markPaidAndGrant(o, 50, { offer: true }, null);
    expect(await repo.commitAccount(commit('u1', null, { offerCredit: 'JA-offer-0002', offerEntitlements: [{ productId: 'theme_neon_street', ref: 'OF-JA-offer-0002-neon_street' }] }))).toBe(true);
    expect(await repo.uncreditedOfferPurchases('u1')).toEqual([]);
    expect((await repo.getOfferPurchase('u1', 'JA-offer-0002'))?.credited_at).toBe(100);
    expect(await repo.ownsProduct('u1', 'theme_neon_street')).toBe(true);
    // Penulisan dengan versi lama tidak mengubah apa pun.
    expect(await repo.commitAccount(commit('u1', null, { offerCredit: 'JA-offer-0002' }))).toBe(false);
    expect(await repo.getOfferPurchase('u2', 'JA-offer-0002')).toBeNull();
  });

  it('beli dengan diamond: batas per akun dijaga database, penulisan dibatalkan seluruhnya', async () => {
    const { repo } = make();
    const buy = (id: string) => ({ purchaseId: id, offerId: 'uji_paket', offerVersion: 1, contents: '[]', price: 50, limit: 1 });
    expect(await repo.commitAccount(commit('u1', null, { offerPurchase: buy('D-u1-a') }))).toBe(true);
    expect(await repo.getOfferPurchase('u1', 'D-u1-a')).toMatchObject({ price_kind: 'diamonds', price: 50, credited_at: 100 });
    // Batas 1 sudah habis: dompet (versi 1) tidak boleh berubah.
    expect(await repo.commitAccount(commit('u1', 1, { offerPurchase: buy('D-u1-b') }))).toBe(false);
    expect((await repo.loadAccount('u1'))?.version).toBe(1);
    expect(await repo.getOfferPurchase('u1', 'D-u1-b')).toBeNull();
    // Akun lain tidak terpengaruh; tanpa batas boleh berkali-kali.
    expect(await repo.commitAccount(commit('u2', null, { offerPurchase: buy('D-u2-a') }))).toBe(true);
    expect(await repo.commitAccount(commit('u2', 1, { offerPurchase: { ...buy('D-u2-b'), limit: null } }))).toBe(true);
    expect(await repo.offerPurchaseCounts('u2')).toEqual({ uji_paket: 2 });
  });

  it('statistik & pembeli untuk admin', async () => {
    const { repo } = make();
    await repo.commitAccount(commit('u1', null, { offerPurchase: { purchaseId: 'D-u1-x', offerId: 'uji_paket', offerVersion: 1, contents: '[]', price: 50, limit: null } }));
    await repo.commitAccount(commit('u1', 1, { offerPurchase: { purchaseId: 'D-u1-y', offerId: 'uji_paket', offerVersion: 1, contents: '[]', price: 50, limit: null } }));
    await repo.commitAccount(commit('u2', null, { offerPurchase: { purchaseId: 'D-u2-x', offerId: 'uji_paket', offerVersion: 2, contents: '[]', price: 70, limit: null } }));
    expect(await repo.offerStats()).toEqual([{ offer_id: 'uji_paket', sold: 3, revenue: 170, buyers: 2 }]);
    expect((await repo.offerPurchases('uji_paket', 2)).map((p) => p.purchase_id)).toHaveLength(2);
  });

  it('hapus penawaran hanya jika belum pernah dibeli/dipesan', async () => {
    const { repo } = make();
    await repo.saveOffer(OFFER, 1);
    await repo.saveOffer({ ...OFFER, id: 'kosong' }, 1);
    expect(await repo.deleteOffer('kosong')).toBe('deleted');
    expect(await repo.deleteOffer('kosong')).toBe('missing');
    await repo.insertOrder(order('JA-offer-0003', 'u1', { id: 'uji_paket', version: 1, priceKind: 'idr', price: 15_000, contents: [] }));
    expect(await repo.deleteOffer('uji_paket')).toBe('has_purchases');
    expect(await repo.getOffer('uji_paket')).not.toBeNull();
  });

  it('hapus akun: catatan pembelian penawaran (keuangan) tetap disimpan', async () => {
    const { repo } = make();
    await repo.commitAccount(commit('u1', null, { offerPurchase: { purchaseId: 'D-u1-z', offerId: 'uji_paket', offerVersion: 1, contents: '[]', price: 50, limit: 1 } }));
    await repo.deleteAccountData('u1', 200);
    expect(await repo.loadAccount('u1')).toBeNull();
    expect(await repo.getOfferPurchase('u1', 'D-u1-z')).not.toBeNull();
    expect(await repo.offerPurchaseCounts('u1')).toEqual({ uji_paket: 1 });
  });
});
