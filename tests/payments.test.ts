import { describe, expect, it } from 'vitest';
import { PRODUCTS } from '../src/config/premiumConfig';
import { SERVER_PRODUCTS, serverProduct } from '../server/payments/src/catalog';
import { mapMidtransStatus, midtransSignature, MidtransClient, parseMidtransTime, verifyMidtransSignature, type ChargeInput, type GatewayStatus } from '../server/payments/src/midtrans';
import { MemoryRepo } from '../server/payments/src/repo';
import { PaymentError, PaymentService } from '../server/payments/src/service';
import type { OrderStatus } from '../server/payments/src/types';

const KEY = 'SB-Mid-server-UJICOBA123';
/** Harga Pass dari katalog server (bisa diubah tanpa mengubah test). */
const PASS = serverProduct('angkringan_pass')!.price;
const PASS_GROSS = `${PASS}.00`;

/** Gateway palsu: menyimpan status yang "sebenarnya" per pesanan, seperti Midtrans sandbox. */
class FakeGateway {
  readonly mode = 'sandbox' as const;
  readonly charges: ChargeInput[] = [];
  readonly truth = new Map<string, { status: OrderStatus; gross: number }>();
  failCharge = false;
  async chargeQris(input: ChargeInput) {
    if (this.failCharge) throw new Error('down');
    this.charges.push(input);
    this.truth.set(input.orderId, { status: 'pending', gross: input.amount });
    return { transactionId: `tx-${input.orderId}`, qrString: `00020101-${input.orderId}`, qrUrl: null, expiresAt: null, status: 'pending' as const };
  }
  async status(orderId: string): Promise<GatewayStatus | null> {
    const t = this.truth.get(orderId);
    return t ? { orderId, status: t.status, grossAmount: t.gross, transactionId: `tx-${orderId}` } : null;
  }
}

function setup(now = { t: 1_800_000_000_000 }) {
  const repo = new MemoryRepo();
  const gw = new FakeGateway();
  let n = 0;
  const svc = new PaymentService({ repo, gateway: gw, signatureKey: KEY, now: () => now.t, randomId: () => `id${++n}aaaa` });
  return { repo, gw, svc, now };
}

async function notify(svc: PaymentService, orderId: string, status: string, gross: string, key = KEY) {
  const status_code = status === 'settlement' ? '200' : '201';
  return svc.handleNotification({ order_id: orderId, status_code, gross_amount: gross, transaction_status: status, signature_key: await midtransSignature(orderId, status_code, gross, key) });
}

const rejects = async (p: Promise<unknown>, code: string): Promise<void> => {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(PaymentError);
    expect((e as PaymentError).code).toBe(code);
    return;
  }
  throw new Error(`tidak ditolak: ${code}`);
};

describe('katalog', () => {
  it('harga & isi produk di game sama dengan katalog server', () => {
    expect(SERVER_PRODUCTS.map((p) => [p.id, p.kind, p.price, p.diamonds ?? 0, p.bonusDiamonds ?? 0])).toEqual(
      PRODUCTS.map((p) => [p.id, p.kind, p.price, p.diamonds ?? 0, p.bonusDiamonds ?? 0]),
    );
  });
});

describe('Midtrans', () => {
  it('status gateway dipetakan ke status game', () => {
    expect(mapMidtransStatus('settlement')).toBe('paid');
    expect(mapMidtransStatus('capture', 'accept')).toBe('paid');
    expect(mapMidtransStatus('capture', 'challenge')).toBe('pending');
    expect(mapMidtransStatus('pending')).toBe('pending');
    expect(mapMidtransStatus('expire')).toBe('expired');
    expect(mapMidtransStatus('deny')).toBe('failed');
    expect(mapMidtransStatus('cancel')).toBe('failed');
    expect(mapMidtransStatus('refund')).toBe('refunded');
  });

  it('tanda tangan SHA-512 diverifikasi; isi yang diubah ditolak', async () => {
    const sig = await midtransSignature('JA-1', '200', '15000.00', KEY);
    expect(sig).toMatch(/^[0-9a-f]{128}$/);
    expect(await verifyMidtransSignature({ order_id: 'JA-1', status_code: '200', gross_amount: '15000.00', signature_key: sig }, KEY)).toBe(true);
    expect(await verifyMidtransSignature({ order_id: 'JA-1', status_code: '200', gross_amount: '1.00', signature_key: sig }, KEY)).toBe(false);
    expect(await verifyMidtransSignature({ order_id: 'JA-1', status_code: '200', gross_amount: '15000.00', signature_key: sig }, 'SB-lain')).toBe(false);
  });

  it('kunci sandbox & produksi tidak bisa tertukar', () => {
    expect(() => new MidtransClient('Mid-server-ASLI', 'sandbox')).toThrow(/sandbox/);
    expect(() => new MidtransClient(KEY, 'production')).toThrow(/sandbox/);
    expect(() => new MidtransClient(KEY, 'sandbox')).not.toThrow();
  });

  it('waktu Midtrans (WIB) dibaca benar', () => {
    expect(parseMidtransTime('2026-12-09 17:15:00')).toBe(Date.UTC(2026, 11, 9, 10, 15, 0));
  });
});

describe('alur pembayaran QRIS', () => {
  it('membuat transaksi: harga dari katalog server, status pending, QR tersedia', async () => {
    const { svc, gw } = setup();
    const o = await svc.createOrder('uid1', 'angkringan_pass', 'klik-0001');
    expect(o.status).toBe('pending');
    expect(o.amount).toBe(PASS);
    expect(o.qrString).toContain(o.orderId);
    expect(o.mode).toBe('sandbox');
    expect(gw.charges[0]!.amount).toBe(PASS);
  });

  it('kunci idempotensi sama → pesanan yang sama (klik ganda tidak membuat dua tagihan)', async () => {
    const { svc, gw } = setup();
    const a = await svc.createOrder('uid1', 'diamond_small', 'klik-0002');
    const b = await svc.createOrder('uid1', 'diamond_small', 'klik-0002');
    expect(b.orderId).toBe(a.orderId);
    expect(gw.charges).toHaveLength(1);
    await rejects(svc.createOrder('uid1', 'diamond_large', 'klik-0002'), 'idempotency_key_reused');
  });

  it('produk tidak dikenal & gateway mati ditolak tanpa membuat pesanan', async () => {
    const { svc, gw, repo } = setup();
    await rejects(svc.createOrder('uid1', 'gratis_semua', 'klik-0003'), 'unknown_product');
    gw.failCharge = true;
    await rejects(svc.createOrder('uid1', 'diamond_small', 'klik-0004'), 'gateway_unavailable');
    expect(repo.orders.size).toBe(0);
  });

  it('webhook valid → lunas & produk diberikan sekali; webhook duplikat tidak memberi lagi', async () => {
    const { svc, gw, repo } = setup();
    const o = await svc.createOrder('uid1', 'diamond_medium', 'klik-0005');
    gw.truth.set(o.orderId, { status: 'paid', gross: 75_000 });
    expect((await notify(svc, o.orderId, 'settlement', '75000.00')).reason).toBe('paid');
    expect((await notify(svc, o.orderId, 'settlement', '75000.00')).reason).toBe('duplicate');
    const ent = await svc.entitlements('uid1');
    expect(ent.grants).toHaveLength(1);
    expect(ent.grants[0]!.diamonds).toBe(350);
    expect(repo.grantRows).toHaveLength(1);
  });

  it('webhook dengan tanda tangan salah ditolak & tidak memberi produk', async () => {
    const { svc, gw, repo } = setup();
    const o = await svc.createOrder('uid1', 'angkringan_pass', 'klik-0006');
    gw.truth.set(o.orderId, { status: 'paid', gross: PASS });
    const res = await notify(svc, o.orderId, 'settlement', PASS_GROSS, 'SB-palsu');
    expect(res).toEqual({ accepted: false, reason: 'invalid_signature' });
    expect((await repo.getOrder(o.orderId))!.status).toBe('pending');
    expect(await repo.ownsProduct('uid1', 'angkringan_pass')).toBe(false);
    expect(repo.events.at(-1)!.valid).toBe(false);
  });

  it('notifikasi "settlement" palsu (gateway bilang masih pending) tidak memberi produk', async () => {
    const { svc, repo } = setup();
    const o = await svc.createOrder('uid1', 'angkringan_pass', 'klik-0007');
    // Tanda tangan valid (mis. kunci bocor) tapi status asli di gateway masih pending.
    const res = await notify(svc, o.orderId, 'settlement', PASS_GROSS);
    expect(res.reason).toBe('pending');
    expect(await repo.ownsProduct('uid1', 'angkringan_pass')).toBe(false);
  });

  it('nominal tidak cocok ditolak', async () => {
    const { svc, gw, repo } = setup();
    const o = await svc.createOrder('uid1', 'angkringan_pass', 'klik-0008');
    gw.truth.set(o.orderId, { status: 'paid', gross: 1_000 });
    expect((await notify(svc, o.orderId, 'settlement', '1000.00')).reason).toBe('amount_mismatch');
    expect((await repo.getOrder(o.orderId))!.status).toBe('pending');
  });

  it('status expired & failed dari gateway tercatat', async () => {
    const { svc, gw } = setup();
    const a = await svc.createOrder('uid1', 'diamond_starter', 'klik-0009');
    gw.truth.set(a.orderId, { status: 'expired', gross: 15_000 });
    expect((await notify(svc, a.orderId, 'expire', '15000.00')).reason).toBe('expired');
    const b = await svc.createOrder('uid1', 'diamond_starter', 'klik-0010');
    gw.truth.set(b.orderId, { status: 'failed', gross: 15_000 });
    expect((await notify(svc, b.orderId, 'deny', '15000.00')).reason).toBe('failed');
    expect((await svc.getOrder('uid1', b.orderId)).status).toBe('failed');
  });

  it('pembayaran terlambat (setelah ditandai kedaluwarsa) tetap dihormati', async () => {
    const { svc, gw, now } = setup();
    const o = await svc.createOrder('uid1', 'theme_neon_street', 'klik-0011');
    now.t += 60 * 60_000;
    gw.truth.set(o.orderId, { status: 'expired', gross: 19_000 });
    expect((await svc.getOrder('uid1', o.orderId)).status).toBe('expired');
    gw.truth.set(o.orderId, { status: 'paid', gross: 19_000 });
    expect((await notify(svc, o.orderId, 'settlement', '19000.00')).reason).toBe('paid');
    expect((await svc.entitlements('uid1')).products.map((p) => p.productId)).toEqual(['theme_neon_street']);
  });

  it('pemulihan setelah game ditutup: membuka pesanan pending mengecek ulang ke gateway', async () => {
    const { svc, gw } = setup();
    const o = await svc.createOrder('uid1', 'angkringan_pass', 'klik-0012');
    // Webhook hilang, tapi pembayaran sudah masuk di gateway.
    gw.truth.set(o.orderId, { status: 'paid', gross: PASS });
    const view = await svc.getOrder('uid1', o.orderId);
    expect(view.status).toBe('paid');
    expect(view.qrString).toBeNull();
    expect((await svc.entitlements('uid1')).products).toHaveLength(1);
  });

  it('produk sekali-beli tidak bisa dibeli lagi; pesanan orang lain tidak bisa dibaca', async () => {
    const { svc, gw } = setup();
    const o = await svc.createOrder('uid1', 'angkringan_pass', 'klik-0013');
    gw.truth.set(o.orderId, { status: 'paid', gross: PASS });
    await svc.getOrder('uid1', o.orderId);
    await rejects(svc.createOrder('uid1', 'angkringan_pass', 'klik-0014'), 'already_owned');
    await rejects(svc.getOrder('uid2', o.orderId), 'not_found');
  });

  it('produk sekali-beli yang masih punya QR aktif: perangkat lain mendapat QR yang sama (tidak bayar dua kali)', async () => {
    const { svc, gw } = setup();
    const a = await svc.createOrder('uid1', 'angkringan_pass', 'klik-perangkat-a');
    const b = await svc.createOrder('uid1', 'angkringan_pass', 'klik-perangkat-b');
    expect(b.orderId).toBe(a.orderId);
    expect(gw.charges).toHaveLength(1);
    // Diamond boleh dibeli berkali-kali: pesanan baru.
    const c = await svc.createOrder('uid1', 'diamond_small', 'klik-perangkat-c');
    const d = await svc.createOrder('uid1', 'diamond_small', 'klik-perangkat-d');
    expect(d.orderId).not.toBe(c.orderId);
  });

  it('klaim hibah per perangkat sudah dihentikan (diamond masuk dompet akun)', async () => {
    const { svc } = setup();
    await rejects(svc.claimGrant(), 'moved_to_account');
  });
});

describe('pembelian ditutup sementara (PURCHASES_ENABLED=false)', () => {
  it('pesanan baru ditolak dan notifikasi tidak memberi apa pun', async () => {
    const { PaymentService } = await import('../server/payments/src/service');
    const { MemoryRepo } = await import('../server/payments/src/repo');
    const repo = new MemoryRepo();
    const fail = () => {
      throw new Error('tidak boleh dipanggil');
    };
    const svc = new PaymentService({ repo, gateway: { mode: 'production', chargeQris: fail, status: fail }, signatureKey: '', purchasesOpen: false });
    await expect(svc.createOrder('u1', 'monthly_pass', 'buy-closed-01')).rejects.toMatchObject({ code: 'purchases_closed' });
    const r = await svc.handleNotification({ order_id: 'JA-palsu-123456', transaction_status: 'settlement', gross_amount: '129000.00', status_code: '200', signature_key: 'x' });
    expect(r).toEqual({ accepted: false, reason: 'purchases_closed' });
  });
});
