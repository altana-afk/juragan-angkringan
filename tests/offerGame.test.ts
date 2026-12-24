import { describe, expect, it } from 'vitest';
import { GameContext } from '../src/core/GameContext';
import { MemoryStorage } from '../src/systems/SaveSystem';
import { TUTORIAL_DONE } from '../src/systems/TutorialSystem';
import type { OfferContent, OffersResponse } from '../src/premium/offers';
import type { PremiumOp } from '../src/premium/ops';
import { PaymentApiError, PaymentSync, type PaymentClient } from '../src/premium/payments/PaymentClient';
import { AccountService } from '../server/payments/src/account';
import { midtransSignature, type ChargeInput, type GatewayStatus } from '../server/payments/src/midtrans';
import { publicOffers } from '../server/payments/src/offers';
import { MemoryRepo, type OfferWrite } from '../server/payments/src/repo';
import { PaymentError, PaymentService } from '../server/payments/src/service';
import type { OrderStatus } from '../server/payments/src/types';

/**
 * Toko Dinamis (0.28.0) dari sisi GAME: daftar penawaran, beli dengan diamond, beli dengan QRIS lalu isi
 * diterima otomatis. Uang kas masuk ke save yang sedang dimainkan TEPAT SEKALI. Server berjalan di proses yang
 * sama (seperti tests/account.test.ts); setiap "perangkat" adalah GameContext sendiri.
 */

const KEY = 'SB-Mid-server-UJICOBA123';
/** 14 Des 2026 10:00 WIB. */
const T0 = Date.UTC(2026, 11, 14, 3, 0, 0);

class FakeGateway {
  readonly mode = 'sandbox' as const;
  readonly truth = new Map<string, { status: OrderStatus; gross: number }>();
  async chargeQris(input: ChargeInput) {
    this.truth.set(input.orderId, { status: 'pending', gross: input.amount });
    return { transactionId: `tx-${input.orderId}`, qrString: `0002-${input.orderId}`, qrUrl: null, expiresAt: null, status: 'pending' as const };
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

function server() {
  const clock = { t: T0 };
  const repo = new MemoryRepo();
  const gw = new FakeGateway();
  let n = 0;
  const pay = new PaymentService({ repo, gateway: gw, signatureKey: KEY, now: () => clock.t, randomId: () => `id${++n}aaaa` });
  const acc = new AccountService(repo, () => clock.t);
  const settle = async (orderId: string, gross: number) => {
    gw.truth.set(orderId, { status: 'paid', gross });
    const g = `${gross}.00`;
    await pay.handleNotification({ order_id: orderId, status_code: '200', gross_amount: g, transaction_status: 'settlement', signature_key: await midtransSignature(orderId, '200', g, KEY) });
  };
  const add = async (o: OfferWrite) => {
    await repo.saveOffer(o, clock.t);
    await repo.setOfferActive(o.id, true, clock.t);
  };
  return { clock, repo, gw, pay, acc, settle, add };
}

type Server = ReturnType<typeof server>;

/** Klien palsu: memanggil layanan server lalu meniru JSON + kode error HTTP seperti PaymentClient asli. */
class InProcClient {
  dropNextResponse = false;
  constructor(
    private readonly srv: Server,
    public uid: string,
  ) {}
  private async call<T>(fn: () => Promise<T>): Promise<T> {
    let r: T;
    try {
      r = await fn();
    } catch (e) {
      if (e instanceof PaymentError) throw new PaymentApiError(e.code, e.httpStatus, e.detailMessage, e.details);
      throw e;
    }
    if (this.dropNextResponse) {
      this.dropNextResponse = false;
      throw new PaymentApiError('network', 0);
    }
    return JSON.parse(JSON.stringify(r)) as T;
  }
  time() {
    return Promise.resolve({ now: this.srv.clock.t });
  }
  offers(): Promise<OffersResponse> {
    return this.call(async () => ({ offers: await publicOffers(this.srv.repo, this.uid, this.srv.clock.t), purchasesOpen: true, serverNow: this.srv.clock.t }));
  }
  account() {
    return this.call(() => this.srv.acc.snapshot(this.uid));
  }
  accountOp(op: PremiumOp, key: string) {
    return this.call(() => this.srv.acc.run(this.uid, key, op));
  }
  accountOpStatus(key: string) {
    return this.call(() => this.srv.acc.opStatus(this.uid, key));
  }
  accountRefund(key: string) {
    return this.call(async () => ({ account: await this.srv.acc.refund(this.uid, key) }));
  }
  importGuest(deviceId: string, diamonds: number, items: Record<string, number>) {
    return this.call(() => this.srv.acc.importGuest(this.uid, deviceId, diamonds, items));
  }
  createOrder(productId: string, key: string) {
    return this.call(() => this.srv.pay.createOrder(this.uid, productId, key));
  }
  order(orderId: string) {
    return this.call(() => this.srv.pay.getOrder(this.uid, orderId));
  }
  monthly() {
    return Promise.reject(new PaymentApiError('network', 0));
  }
}

interface Device {
  ctx: GameContext;
  client: InProcClient;
  sync: PaymentSync;
  notes: string[];
}

function device(srv: Server, uid = 'uid-altana', storage = new MemoryStorage()): Device {
  const ctx = new GameContext({ storage });
  (ctx.premium.clock as unknown as { deviceNow: () => number }).deviceNow = () => srv.clock.t;
  const notes: string[] = [];
  ctx.bus.on('notify', (e) => void notes.push(e.message));
  ctx.startNewGame();
  ctx.store.update('uji', (d) => {
    d.tutorial = TUTORIAL_DONE;
  });
  const client = new InProcClient(srv, uid);
  const sync = new PaymentSync(ctx.premium, client as unknown as PaymentClient);
  ctx.payments = sync;
  return { ctx, client, sync, notes };
}

/** Uang kas dari transaksi premium yang sudah masuk save (uang biasa juga berubah karena hadiah pencapaian). */
const money = (d: Device): number => d.ctx.store.get().ledger.premiumCash ?? 0;

function unguard(d: Device): void {
  (d.ctx.premium as unknown as { lastOp: null }).lastOp = null;
}

/** Beli lewat QRIS di perangkat ini sampai lunas (pemain menekan "Cek status" setelah membayar). */
async function buy(srv: Server, d: Device, productId: string): Promise<void> {
  const order = await d.sync.startPurchase(productId);
  await srv.settle(order.orderId, order.amount);
  await d.sync.refreshOrder(order.orderId);
}

describe('Toko Dinamis di game: penawaran QRIS', () => {
  it('lunas → isi diterima otomatis: diamond & booster di akun, uang kas masuk save sekali', async () => {
    const srv = server();
    await srv.add(offer('starter_pack'));
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    const list = await a.sync.loadOffers();
    expect(list?.offers.map((o) => [o.id, o.bought])).toEqual([['starter_pack', 0]]);

    const before = money(a);
    await buy(srv, a, 'offer:starter_pack');
    expect(a.ctx.premium.diamonds).toBe(100);
    expect(money(a)).toBe(before + 500_000);
    expect(a.ctx.premium.activeBoosterPassesNow()).toContain('income');
    expect(a.ctx.store.get().premium.dayBoosters.kinds).toContain('income');
    expect(a.ctx.premium.account?.snapshot?.offers ?? []).toEqual([]);
    expect(a.notes.some((m) => m.includes('Paket starter_pack'))).toBe(true);

    // Pulihkan pembelian & muat ulang dompet berkali-kali: tidak ada yang bertambah lagi.
    await a.sync.restore();
    await a.sync.restore();
    expect(money(a)).toBe(before + 500_000);
    expect(a.ctx.premium.diamonds).toBe(100);

    // Daftar penawaran berikutnya: sudah dibeli (batas 1).
    expect((await a.sync.loadOffers())?.offers[0]?.bought).toBe(1);
  });

  it('perangkat lain dengan akun sama melihat diamond, tetapi uang kasnya tidak ikut', async () => {
    const srv = server();
    await srv.add(offer('starter_pack'));
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    await buy(srv, a, 'offer:starter_pack');

    const b = device(srv);
    const moneyB = money(b);
    await b.sync.attach(b.client.uid);
    expect(b.ctx.premium.diamonds).toBe(100);
    expect(money(b)).toBe(moneyB);
  });

  it('isi sudah diterima di perangkat lain → salinan lama dibuang tanpa menambah uang kas', async () => {
    const srv = server();
    await srv.add(offer('starter_pack'));
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    // Dibayar dari perangkat lain; perangkat A belum mengecek.
    const order = await srv.pay.createOrder(a.client.uid, 'offer:starter_pack', 'k-lain-0001');
    await srv.settle(order.orderId, order.amount);
    const stale = await srv.acc.snapshot(a.client.uid);
    expect(stale.offers).toHaveLength(1);

    const b = device(srv);
    const moneyB = money(b);
    await b.sync.attach(b.client.uid);
    expect(money(b)).toBe(moneyB + 500_000);

    a.ctx.premium.applySnapshot(stale);
    const moneyA = money(a);
    expect(await a.ctx.premium.claimOffers()).toBe(0);
    expect(money(a)).toBe(moneyA);
    expect(a.ctx.premium.account?.snapshot?.offers ?? []).toEqual([]);
    await a.sync.restore();
    expect(a.ctx.premium.diamonds).toBe(100);
    expect(money(a)).toBe(moneyA);
  });

  it('jawaban klaim hilang di jalan → dicek ulang, uang kas tetap masuk sekali', async () => {
    const srv = server();
    await srv.add(offer('starter_pack'));
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    const order = await srv.pay.createOrder(a.client.uid, 'offer:starter_pack', 'k-lain-0002');
    await srv.settle(order.orderId, order.amount);
    a.ctx.premium.applySnapshot(await srv.acc.snapshot(a.client.uid));

    const before = money(a);
    a.client.dropNextResponse = true;
    expect(await a.ctx.premium.claimOffers()).toBe(0);
    expect(money(a)).toBe(before);
    expect(a.ctx.premium.pendingOps).toHaveLength(1);

    // Klaim yang sedang dicek tidak dikirim ulang.
    unguard(a);
    expect(await a.ctx.premium.claimOffers()).toBe(0);

    a.ctx.premium.profile.update('uji', (p) => {
      for (const op of p.account?.pending ?? []) op.at -= 60_000;
    });
    await a.ctx.premium.resumePending();
    expect(money(a)).toBe(before + 500_000);
    expect(a.ctx.premium.pendingOps).toHaveLength(0);
    await a.sync.restore();
    expect(money(a)).toBe(before + 500_000);
  });

  it('save dimuat ulang di perangkat yang sama: uang kas tidak berlipat', async () => {
    const srv = server();
    await srv.add(offer('starter_pack'));
    const storage = new MemoryStorage();
    const a = device(srv, 'uid-altana', storage);
    await a.sync.attach(a.client.uid);
    await buy(srv, a, 'offer:starter_pack');
    a.ctx.saveNow();
    const after = money(a);

    const again = new GameContext({ storage });
    (again.premium.clock as unknown as { deviceNow: () => number }).deviceNow = () => srv.clock.t;
    expect(again.continueGame()).toEqual({ ok: true });
    expect(again.store.get().ledger.premiumCash ?? 0).toBe(after);
    const sync = new PaymentSync(again.premium, a.client as unknown as PaymentClient);
    again.payments = sync;
    await sync.attach(a.client.uid);
    await sync.restore();
    expect(again.store.get().ledger.premiumCash ?? 0).toBe(after);
  });
});

describe('Toko Dinamis di game: penawaran diamond', () => {
  const GEM_OFFER = offer('paket_hemat', {
    price_kind: 'diamonds',
    price: 120,
    contents: JSON.stringify([
      { kind: 'cash', amount: 200_000 },
      { kind: 'theme', themeId: 'modern_urban' },
    ] satisfies OfferContent[]),
  });

  it('beli dengan diamond: saldo terpotong, uang kas & tema masuk; batas 1 ditolak', async () => {
    const srv = server();
    await srv.add(GEM_OFFER);
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    await buy(srv, a, 'diamond_medium');
    expect(a.ctx.premium.diamonds).toBe(350);

    const view = (await a.sync.loadOffers())!.offers[0]!;
    const before = money(a);
    const res = await a.ctx.premium.buyOffer(view);
    expect(res.ok).toBe(true);
    expect(res.message).toContain('Paket paket_hemat');
    expect(a.ctx.premium.diamonds).toBe(230);
    expect(money(a)).toBe(before + 200_000);
    expect(a.ctx.premium.ownsTheme('modern_urban')).toBe(true);

    // Tampilan lama (bought 0): server tetap menolak, diamond tidak terpotong.
    unguard(a);
    const stale = await a.ctx.premium.buyOffer(view);
    expect(stale).toMatchObject({ ok: false, code: 'offer-limit' });
    expect(a.ctx.premium.diamonds).toBe(230);
    expect(money(a)).toBe(before + 200_000);

    // Tampilan baru: ditolak sebelum dikirim.
    unguard(a);
    const fresh = (await a.sync.loadOffers(true))!.offers[0]!;
    expect(fresh.bought).toBe(1);
    expect(await a.ctx.premium.buyOffer(fresh)).toMatchObject({ ok: false, code: 'offer-limit' });
  });

  it('diamond kurang → ditolak tanpa mengubah apa pun', async () => {
    const srv = server();
    await srv.add(GEM_OFFER);
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    const view = (await a.sync.loadOffers())!.offers[0]!;
    const before = money(a);
    const res = await a.ctx.premium.buyOffer(view);
    expect(res.ok).toBe(false);
    expect(money(a)).toBe(before);
    expect(a.ctx.premium.ownsTheme('modern_urban')).toBe(false);
  });

  it('tamu (belum login) tidak bisa membeli penawaran', async () => {
    const srv = server();
    await srv.add(GEM_OFFER);
    const a = device(srv);
    const view = (await a.sync.loadOffers())!.offers[0]!;
    expect(view.bought).toBe(0);
    a.ctx.premium.devDiamonds(500);
    const res = await a.ctx.premium.buyOffer(view);
    expect(res).toMatchObject({ ok: false, code: 'login' });
    expect(a.ctx.premium.diamonds).toBe(500);
  });
});
