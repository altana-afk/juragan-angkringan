import { describe, expect, it } from 'vitest';
import { REAL_DAY_MS } from '../src/config/premiumConfig';
import type { OfferContent } from '../src/premium/offers';
import { AccountService } from '../server/payments/src/account';
import { midtransSignature, type ChargeInput, type GatewayStatus } from '../server/payments/src/midtrans';
import { publicOffers } from '../server/payments/src/offers';
import { D1Repo, MemoryRepo, type OfferWrite, type PaymentRepo } from '../server/payments/src/repo';
import { PaymentError, PaymentService } from '../server/payments/src/service';
import type { OrderRow, OrderStatus } from '../server/payments/src/types';
import { d1, DatabaseSync, migratedDb } from './helpers/paymentsDb';

/**
 * Toko Dinamis (0.28.0) di server pembayaran: pesanan QRIS 'offer:<id>', pencatatan saat lunas, operasi akun
 * offer_buy (bayar diamond) & offer_claim (isi masuk dompet). Dijalankan pada MemoryRepo dan D1Repo (SQLite).
 */

const KEY = 'SB-Mid-server-UJICOBA123';
const T0 = 1_800_000_000_000;

class FakeGateway {
  readonly mode = 'sandbox' as const;
  readonly charges: ChargeInput[] = [];
  readonly truth = new Map<string, { status: OrderStatus; gross: number }>();
  async chargeQris(input: ChargeInput) {
    this.charges.push(input);
    this.truth.set(input.orderId, { status: 'pending', gross: input.amount });
    return { transactionId: `tx-${input.orderId}`, qrString: `00020101-${input.orderId}`, qrUrl: null, expiresAt: null, status: 'pending' as const };
  }
  async status(orderId: string): Promise<GatewayStatus | null> {
    const t = this.truth.get(orderId);
    return t ? { orderId, status: t.status, grossAmount: t.gross, transactionId: `tx-${orderId}` } : null;
  }
}

const STARTER: OfferContent[] = [
  { kind: 'diamonds', amount: 100 },
  { kind: 'cash', amount: 500_000 },
  { kind: 'booster', booster: 'income', days: 1 },
  { kind: 'booster', booster: 'customers', days: 1 },
];

function offer(id: string, patch: Partial<OfferWrite> = {}): OfferWrite {
  return {
    id,
    name: JSON.stringify({ id: `Paket ${id}`, en: `Pack ${id}` }),
    description: JSON.stringify({ id: 'Uji.', en: 'Test.' }),
    price_kind: 'idr',
    price: 15_000,
    contents: JSON.stringify(STARTER),
    limit_per_account: 1,
    starts_at: null,
    ends_at: null,
    badge: null,
    art: 'gift',
    sort: 0,
    ...patch,
  };
}

const kinds: [string, () => PaymentRepo][] = [['memori', () => new MemoryRepo()]];
if (DatabaseSync) kinds.push(['D1 (SQLite)', () => new D1Repo(d1(migratedDb()))]);

describe.each(kinds)('Toko Dinamis: server %s', (_name, makeRepo) => {
  function setup(opts: { purchasesOpen?: boolean } = {}) {
    const repo = makeRepo();
    const gw = new FakeGateway();
    const clock = { t: T0 };
    let n = 0;
    const svc = new PaymentService({ repo, gateway: gw, signatureKey: KEY, now: () => clock.t, randomId: () => `id${++n}aaaa`, purchasesOpen: opts.purchasesOpen });
    const acc = new AccountService(repo, () => clock.t);
    const add = async (o: OfferWrite, active = true) => {
      await repo.saveOffer(o, clock.t);
      await repo.setOfferActive(o.id, active, clock.t);
    };
    const pay = async (orderId: string) => {
      gw.truth.set(orderId, { status: 'paid', gross: gw.truth.get(orderId)!.gross });
      const gross = `${gw.truth.get(orderId)!.gross}.00`;
      return svc.handleNotification({ order_id: orderId, status_code: '200', gross_amount: gross, transaction_status: 'settlement', signature_key: await midtransSignature(orderId, '200', gross, KEY) });
    };
    /** Diamond di dompet akun (lewat pembelian diamond yang lunas). */
    const giveDiamonds = async (uid: string, diamonds: number, id: string) => {
      const row: OrderRow = { order_id: id, uid, product_id: 'diamond_small', amount: 1, status: 'pending', mode: 'sandbox', idem_key: `k-${id}`, qr_string: 'x', qr_url: null, gateway_tx_id: null, created_at: 1, expires_at: 2, paid_at: null, updated_at: 1 };
      await repo.insertOrder(row);
      await repo.markPaidAndGrant(row, 3, { diamonds, grantId: `G-${id}` }, null);
    };
    return { repo, gw, svc, acc, clock, add, pay, giveDiamonds };
  }

  const rejects = async (p: Promise<unknown>, code: string) => {
    await expect(p).rejects.toBeInstanceOf(PaymentError);
    await expect(p).rejects.toMatchObject({ code });
  };

  it('pesanan QRIS: harga & nama dari database, snapshot tersimpan', async () => {
    const { svc, gw, repo, add } = setup();
    await add(offer('starter_x'));
    const o = await svc.createOrder('u1', 'offer:starter_x', 'klik-offer-01');
    expect(o).toMatchObject({ productId: 'offer:starter_x', amount: 15_000, status: 'pending' });
    expect(gw.charges[0]).toMatchObject({ amount: 15_000, itemId: 'offer:starter_x', itemName: 'Paket starter_x' });
    const row = await repo.getOrder(o.orderId);
    expect(JSON.parse(row!.offer_snapshot!)).toEqual({ id: 'starter_x', version: 1, priceKind: 'idr', price: 15_000, contents: STARTER, limit: 1 });
    // Klik ganda / perangkat lain: QR yang sama.
    expect((await svc.createOrder('u1', 'offer:starter_x', 'klik-offer-01')).orderId).toBe(o.orderId);
    expect((await svc.createOrder('u1', 'offer:starter_x', 'klik-offer-02')).orderId).toBe(o.orderId);
    expect(gw.charges).toHaveLength(1);
  });

  it('pesanan ditolak: nonaktif, belum mulai, sudah berakhir, tidak ada, harga diamond, pembelian ditutup', async () => {
    const { svc, add } = setup();
    await add(offer('mati'), false);
    await add(offer('nanti', { starts_at: T0 + 1000 }));
    await add(offer('lewat', { ends_at: T0 }));
    await add(offer('berlian', { price_kind: 'diamonds', price: 50 }));
    await rejects(svc.createOrder('u1', 'offer:mati', 'klik-offer-11'), 'offer_unavailable');
    await rejects(svc.createOrder('u1', 'offer:nanti', 'klik-offer-12'), 'offer_unavailable');
    await rejects(svc.createOrder('u1', 'offer:lewat', 'klik-offer-13'), 'offer_unavailable');
    await rejects(svc.createOrder('u1', 'offer:tidak_ada', 'klik-offer-14'), 'offer_unavailable');
    await rejects(svc.createOrder('u1', 'offer:berlian', 'klik-offer-15'), 'offer_not_qris');
    await rejects(svc.createOrder('u1', 'offer:../x', 'klik-offer-16'), 'unknown_product');
    const closed = setup({ purchasesOpen: false });
    await closed.add(offer('tutup'));
    await rejects(closed.svc.createOrder('u1', 'offer:tutup', 'klik-offer-17'), 'purchases_closed');
  });

  it('lunas → pembelian tercatat sekali (notifikasi 2×); batas habis → pesanan baru ditolak', async () => {
    const { svc, repo, add, pay } = setup();
    await add(offer('sekali'));
    const o = await svc.createOrder('u1', 'offer:sekali', 'klik-offer-21');
    expect((await pay(o.orderId)).reason).toBe('paid');
    expect((await pay(o.orderId)).reason).toBe('duplicate');
    expect(await repo.offerPurchaseCounts('u1')).toEqual({ sekali: 1 });
    await rejects(svc.createOrder('u1', 'offer:sekali', 'klik-offer-22'), 'offer_limit');
    // Akun lain masih boleh.
    expect((await svc.createOrder('u2', 'offer:sekali', 'klik-offer-23')).status).toBe('pending');
  });

  it('snapshot: isi diubah setelah pesanan dibuat → yang diberikan tetap isi lama', async () => {
    const { svc, repo, acc, add, pay } = setup();
    await add(offer('berubah'));
    const o = await svc.createOrder('u1', 'offer:berubah', 'klik-offer-31');
    await repo.saveOffer(offer('berubah', { contents: JSON.stringify([{ kind: 'diamonds', amount: 1 }]), price: 99_000 }), T0);
    await pay(o.orderId);
    const snap = await acc.snapshot('u1');
    expect(snap.offers).toEqual([{ purchaseId: o.orderId, offerId: 'berubah', name: { id: 'Paket berubah', en: 'Pack berubah' }, contents: STARTER }]);
    const res = await acc.run('u1', 'klaim-offer-31', { type: 'offer_claim', purchaseId: o.orderId });
    expect(res.outcome.cash).toBe(500_000);
    expect(res.account.wallet.diamonds).toBe(100);
    expect(res.account.boosters.until.income).toBe(T0 + REAL_DAY_MS);
    expect(res.account.offers).toEqual([]);
    expect(res.outcome.offer).toMatchObject({ id: 'berubah', purchaseId: o.orderId, contents: STARTER });
  });

  it('offer_claim mengkredit sekali: kunci sama = hasil lama; perangkat lain (kunci beda) ditolak', async () => {
    const { svc, acc, add, pay } = setup();
    await add(offer('klaim', { contents: JSON.stringify([{ kind: 'diamonds', amount: 40 }, { kind: 'cash', amount: 1000 }, { kind: 'theme', themeId: 'neon_street' }, { kind: 'item', item: 'lucky_box', qty: 2 }]) }));
    const o = await svc.createOrder('u1', 'offer:klaim', 'klik-offer-41');
    await pay(o.orderId);
    const a = await acc.run('u1', 'klaim-offer-41a', { type: 'offer_claim', purchaseId: o.orderId });
    const again = await acc.run('u1', 'klaim-offer-41a', { type: 'offer_claim', purchaseId: o.orderId });
    expect(again.replay).toBe(true);
    expect(again.outcome).toEqual(a.outcome);
    await rejects(acc.run('u1', 'klaim-offer-41b', { type: 'offer_claim', purchaseId: o.orderId }), 'offer-claimed');
    const snap = await acc.snapshot('u1');
    expect(snap.wallet.diamonds).toBe(40);
    expect(snap.items.lucky_box).toBe(2);
    expect(snap.themes).toContain('neon_street');
    // Pembelian akun lain / tidak ada.
    await rejects(acc.run('u2', 'klaim-offer-41c', { type: 'offer_claim', purchaseId: o.orderId }), 'not_found');
  });

  it('offer_buy (diamond): saldo kurang, batas 1×, klik ganda tidak memotong dua kali', async () => {
    const { acc, repo, add, giveDiamonds } = setup();
    await add(offer('mutiara', { price_kind: 'diamonds', price: 80, contents: JSON.stringify([{ kind: 'cash', amount: 250_000 }, { kind: 'item', item: 'lucky_box', qty: 1 }]) }));
    await giveDiamonds('u1', 50, 'JA-dia-0001');
    await rejects(acc.run('u1', 'beli-offer-51', { type: 'offer_buy', offerId: 'mutiara' }), 'diamond-short');
    await giveDiamonds('u1', 100, 'JA-dia-0002');
    const a = await acc.run('u1', 'beli-offer-52', { type: 'offer_buy', offerId: 'mutiara' });
    expect(a.outcome).toMatchObject({ spent: 80, cash: 250_000, offer: { id: 'mutiara', purchaseId: 'D-u1-beli-offer-52' } });
    expect(a.account.wallet.diamonds).toBe(70);
    expect(a.account.items.lucky_box).toBe(1);
    const b = await acc.run('u1', 'beli-offer-52', { type: 'offer_buy', offerId: 'mutiara' });
    expect(b.replay).toBe(true);
    expect(b.account.wallet.diamonds).toBe(70);
    await rejects(acc.run('u1', 'beli-offer-53', { type: 'offer_buy', offerId: 'mutiara' }), 'offer-limit');
    expect((await acc.snapshot('u1')).wallet.diamonds).toBe(70);
    expect(await repo.offerPurchaseCounts('u1')).toEqual({ mutiara: 1 });
    expect((await repo.getOfferPurchase('u1', 'D-u1-beli-offer-52'))?.credited_at).not.toBeNull();
  });

  it('offer_buy ditolak: penawaran QRIS, nonaktif, tidak ada', async () => {
    const { acc, add, giveDiamonds } = setup();
    await giveDiamonds('u1', 500, 'JA-dia-0003');
    await add(offer('rupiah'));
    await add(offer('padam', { price_kind: 'diamonds', price: 10 }), false);
    await rejects(acc.run('u1', 'beli-offer-61', { type: 'offer_buy', offerId: 'rupiah' }), 'offer-qris');
    await rejects(acc.run('u1', 'beli-offer-62', { type: 'offer_buy', offerId: 'padam' }), 'offer-ended');
    await rejects(acc.run('u1', 'beli-offer-63', { type: 'offer_buy', offerId: 'hilang' }), 'offer_unknown');
    expect((await acc.snapshot('u1')).wallet.diamonds).toBe(500);
  });

  it('dua perangkat membayar bersamaan saat batas 1: pembayaran kedua tetap dicatat + log untuk admin', async () => {
    const { svc, repo, gw, add, pay, clock } = setup();
    await add(offer('rebutan'));
    const a = await svc.createOrder('u1', 'offer:rebutan', 'klik-offer-71');
    // QR pertama kedaluwarsa di game, pemain membuat QR baru di perangkat lain, lalu KEDUANYA terbayar.
    clock.t += 20 * 60_000;
    await repo.setStatus(a.orderId, 'expired', clock.t);
    const b = await svc.createOrder('u1', 'offer:rebutan', 'klik-offer-72');
    expect(b.orderId).not.toBe(a.orderId);
    expect(gw.charges).toHaveLength(2);
    await pay(b.orderId);
    await pay(a.orderId);
    expect(await repo.offerPurchaseCounts('u1')).toEqual({ rebutan: 2 });
    const events = repo instanceof MemoryRepo ? repo.events : [];
    if (repo instanceof MemoryRepo) expect(events.some((e) => e.status === 'offer_over_limit' && e.orderId === a.orderId)).toBe(true);
    expect((await repo.getOrder(a.orderId))?.status).toBe('paid');
  });

  it('GET /v1/offers: hanya yang dijual, urut, jumlah dibeli bila login', async () => {
    const { repo, add, svc, pay } = setup();
    await add(offer('kedua', { sort: 2 }));
    await add(offer('pertama', { sort: 1, badge: JSON.stringify({ id: 'Hemat', en: 'Save' }) }));
    await add(offer('mati2', { sort: 0 }), false);
    await add(offer('lewat2', { ends_at: T0 - 1 }));
    await repo.saveOffer(offer('rusak', { contents: '{bukan json' }), T0);
    await repo.setOfferActive('rusak', true, T0);
    const guest = await publicOffers(repo, null, T0);
    expect(guest.map((o) => o.id)).toEqual(['pertama', 'kedua']);
    expect(guest[0]).toMatchObject({ bought: null, badge: { id: 'Hemat', en: 'Save' }, contents: STARTER, priceKind: 'idr', price: 15_000, limitPerAccount: 1 });
    const o = await svc.createOrder('u1', 'offer:kedua', 'klik-offer-81');
    await pay(o.orderId);
    expect((await publicOffers(repo, 'u1', T0)).map((x) => [x.id, x.bought])).toEqual([
      ['pertama', 0],
      ['kedua', 1],
    ]);
  });
});
