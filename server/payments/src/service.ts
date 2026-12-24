import { isNonConsumable, monthlyPassEntitlement, serverProduct } from './catalog';
import { currentSeasonForPurchase } from './monthly';
import { seasonAt } from '../../../src/premium/monthly';
import { GatewayError, MidtransClient, parseGross, verifyMidtransSignature } from './midtrans';
import { offerOnSaleById } from './offers';
import { offerIdOf } from '../../../src/premium/offers';
import type { PaymentRepo } from './repo';
import { toView, type OfferSnapshot, type OrderRow, type OrderView, type PaymentMode } from './types';

/**
 * Logika inti server pembayaran (tanpa HTTP). Alur:
 *   game → createOrder (harga dari katalog server) → Midtrans charge QRIS → QR ke game
 *   pemain bayar → Midtrans kirim notifikasi → handleNotification: verifikasi tanda tangan,
 *   cek ulang status & nominal ke Midtrans, tandai lunas + beri produk SEKALI (idempoten)
 *   game → getOrder / entitlements → terapkan produk. Diamond yang dibeli masuk DOMPET AKUN
 *   (server/payments/src/account.ts) sehingga terlihat di semua perangkat yang login dengan akun itu.
 */

export class PaymentError extends Error {
  constructor(
    readonly code: string,
    readonly httpStatus: number,
    /** Pesan aturan (bahasa Indonesia) untuk penolakan dompet, mis. diamond kurang. */
    readonly detailMessage?: string,
    readonly details?: unknown,
  ) {
    super(code);
  }
}

export interface PaymentServiceOptions {
  repo: PaymentRepo;
  gateway: Pick<MidtransClient, 'chargeQris' | 'status' | 'mode'>;
  /** Kunci pemeriksa tanda tangan notifikasi (Signature Secret Key Midtrans). */
  signatureKey: string;
  notifyUrl?: string;
  /**
   * false = pembelian QRIS ditutup sementara (mis. akun Midtrans belum aktif). Pesanan baru ditolak dan notifikasi
   * pembayaran diabaikan, tetapi dompet akun, Booster Pass berbayar diamond, dan Monthly Pass Free tetap berjalan.
   */
  purchasesOpen?: boolean;
  /** Lama QR berlaku (menit). */
  expiryMinutes?: number;
  now?: () => number;
  /** Pembuat id acak (diganti di pengujian). */
  randomId?: () => string;
}

const IDEM_RE = /^[A-Za-z0-9_-]{8,64}$/;
const ORDER_RE = /^JA-[A-Za-z0-9-]{6,60}$/;

function defaultRandomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return [...bytes].map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, 12);
}

export class PaymentService {
  private readonly now: () => number;
  private readonly randomId: () => string;
  readonly mode: PaymentMode;

  constructor(private readonly o: PaymentServiceOptions) {
    this.now = o.now ?? Date.now;
    this.randomId = o.randomId ?? defaultRandomId;
    this.mode = o.gateway.mode;
  }

  /** Buat pesanan QRIS (atau kembalikan pesanan yang sama untuk kunci idempotensi yang sama). */
  async createOrder(uid: string, productId: string, idemKey: string): Promise<OrderView> {
    const offerId = offerIdOf(productId);
    if (offerId) return this.createOfferOrder(uid, offerId, productId, idemKey);
    const product = serverProduct(productId);
    if (!product || product.rewardOnly) throw new PaymentError('unknown_product', 400);
    if (this.o.purchasesOpen === false) throw new PaymentError('purchases_closed', 503);
    if (!IDEM_RE.test(idemKey)) throw new PaymentError('bad_idempotency_key', 400);
    const existing = await this.o.repo.findByIdem(uid, idemKey);
    if (existing) {
      if (existing.product_id !== productId) throw new PaymentError('idempotency_key_reused', 409);
      return toView(existing);
    }
    if (isNonConsumable(product)) {
      if (await this.o.repo.ownsProduct(uid, productId)) throw new PaymentError('already_owned', 409);
      // Produk sekali-beli yang masih punya QR aktif (mis. dibuka di perangkat lain): pakai QR yang sama,
      // supaya pemain tidak membayar dua QR untuk satu produk.
      const open = await this.o.repo.findOpenOrder(uid, productId, this.now());
      if (open) return toView(open);
    }
    if (product.kind === 'monthly_pass') {
      // Monthly Pass = satu season (season saat pesanan dibuat). Sudah punya season ini → tidak bisa beli lagi.
      const season = currentSeasonForPurchase(this.now());
      if (!season) throw new PaymentError('no_season', 409);
      if (await this.o.repo.ownsProduct(uid, monthlyPassEntitlement(season))) throw new PaymentError('already_owned', 409);
      const open = await this.o.repo.findOpenOrder(uid, productId, this.now());
      if (open && seasonAt(open.created_at) === season) return toView(open);
    }

    return this.chargeAndStore(uid, product.id, product.price, product.name, idemKey, null);
  }

  /**
   * Pesanan QRIS untuk penawaran Toko Dinamis (product_id 'offer:<id>', 0.28.0). Harga, isi, batas, & masa tayang
   * dibaca dari database SAAT INI, lalu dibekukan di pesanan (offer_snapshot). Mengubah penawaran setelahnya tidak
   * mengubah pesanan ini.
   */
  private async createOfferOrder(uid: string, offerId: string, productId: string, idemKey: string): Promise<OrderView> {
    if (this.o.purchasesOpen === false) throw new PaymentError('purchases_closed', 503);
    if (!IDEM_RE.test(idemKey)) throw new PaymentError('bad_idempotency_key', 400);
    const existing = await this.o.repo.findByIdem(uid, idemKey);
    if (existing) {
      if (existing.product_id !== productId) throw new PaymentError('idempotency_key_reused', 409);
      return toView(existing);
    }
    const now = this.now();
    const def = await offerOnSaleById(this.o.repo, offerId, now);
    if (!def) throw new PaymentError('offer_unavailable', 409);
    if (def.priceKind !== 'idr') throw new PaymentError('offer_not_qris', 400);
    const bought = (await this.o.repo.offerPurchaseCounts(uid))[offerId] ?? 0;
    if (def.limitPerAccount !== null && bought >= def.limitPerAccount) throw new PaymentError('offer_limit', 409);
    // QR yang masih berlaku untuk penawaran ini dipakai ulang (satu tagihan terbuka per penawaran per akun),
    // jadi pembelian + tagihan terbuka tidak bisa melebihi batas.
    const open = await this.o.repo.findOpenOrder(uid, productId, now);
    if (open) return toView(open);
    const snapshot: OfferSnapshot & { limit: number | null } = { id: def.id, version: def.version, priceKind: 'idr', price: def.price, contents: def.contents, limit: def.limitPerAccount };
    return this.chargeAndStore(uid, productId, def.price, def.name.id.slice(0, 50), idemKey, JSON.stringify(snapshot));
  }

  /** Minta QR ke gateway lalu simpan pesanan pending. */
  private async chargeAndStore(uid: string, productId: string, price: number, itemName: string, idemKey: string, offerSnapshot: string | null): Promise<OrderView> {
    const now = this.now();
    const orderId = `JA-${now.toString(36)}-${this.randomId()}`;
    const expiryMinutes = this.o.expiryMinutes ?? 15;
    let charge;
    try {
      charge = await this.o.gateway.chargeQris({ orderId, amount: price, itemId: productId, itemName, expiryMinutes, notifyUrl: this.o.notifyUrl });
    } catch (e) {
      if (e instanceof GatewayError) {
        console.error('[payments] Midtrans rejected charge:', {
          reason: e.reason,
          httpStatus: e.httpStatus,
        });

        throw new PaymentError(e.reason, 502);
      }

      console.error('[payments] Midtrans transport exception:', {
        name: e instanceof Error ? e.name : typeof e,
        message: e instanceof Error ? e.message : String(e),
      });

      throw new PaymentError('gateway_unavailable', 502);
      // throw new PaymentError(e instanceof GatewayError ? e.reason : 'gateway_unavailable', 502);
    }
    if (!charge.qrString && !charge.qrUrl) throw new PaymentError('gateway_no_qr', 502);
    const row: OrderRow = {
      order_id: orderId,
      uid,
      product_id: productId,
      amount: price,
      status: 'pending',
      mode: this.mode,
      idem_key: idemKey,
      qr_string: charge.qrString,
      qr_url: charge.qrUrl,
      gateway_tx_id: charge.transactionId,
      created_at: now,
      expires_at: charge.expiresAt ?? now + expiryMinutes * 60_000,
      paid_at: null,
      updated_at: now,
      ...(offerSnapshot ? { offer_snapshot: offerSnapshot } : {}),
    };
    await this.o.repo.insertOrder(row);
    return toView(row);
  }

  /** Status pesanan milik pemain. Pesanan pending dicek ulang ke gateway (pemulihan setelah game ditutup). */
  async getOrder(uid: string, orderId: string, refresh = true): Promise<OrderView> {
    if (!ORDER_RE.test(orderId)) throw new PaymentError('bad_order_id', 400);
    let order = await this.o.repo.getOrder(orderId);
    if (!order || order.uid !== uid) throw new PaymentError('not_found', 404);
    if (refresh && order.status === 'pending') {
      await this.reconcile(order, 'poll');
      order = (await this.o.repo.getOrder(orderId))!;
    }
    return toView(order);
  }

  async listOrders(uid: string): Promise<OrderView[]> {
    return (await this.o.repo.listOrders(uid, 30)).map(toView);
  }

  /** Samakan status pesanan dengan status asli di gateway (sumber kebenaran pembayaran). */
  private async reconcile(order: OrderRow, source: string): Promise<void> {
    let st;
    try {
      st = await this.o.gateway.status(order.order_id);
    } catch {
      return; // gateway tidak bisa dihubungi: biarkan pending, coba lagi nanti.
    }
    const now = this.now();
    if (!st) {
      // Midtrans tidak mengenal pesanan (mis. QR belum pernah dibuat) dan waktunya sudah lewat.
      if (now > order.expires_at) await this.o.repo.setStatus(order.order_id, 'expired', now);
      return;
    }
    if (st.status === 'paid') {
      if (st.grossAmount !== order.amount) {
        await this.o.repo.logEvent({ orderId: order.order_id, status: 'amount_mismatch', valid: false, at: now, note: `${source}: gateway ${st.grossAmount} vs ${order.amount}` });
        return;
      }
      await this.fulfil(order, st.transactionId);
      return;
    }
    if (st.status !== 'pending') await this.o.repo.setStatus(order.order_id, st.status, now, st.transactionId);
  }

  /** Tandai lunas & beri produk (idempoten). */
  private async fulfil(order: OrderRow, gatewayTxId: string | null): Promise<boolean> {
    const now = this.now();
    const offerId = offerIdOf(order.product_id);
    if (offerId) {
      // Isi dari snapshot pesanan. Pembayaran sah TIDAK pernah ditolak; bila batas per akun terlewati (dua perangkat
      // membayar bersamaan), pembelian tetap dicatat dan ditandai di log supaya admin bisa memutuskan refund.
      const ok = await this.o.repo.markPaidAndGrant(order, now, { offer: true }, gatewayTxId);
      if (ok) await this.flagOverLimit(order, offerId, now);
      return ok;
    }
    const product = serverProduct(order.product_id);
    if (!product) return false;
    // Monthly Pass berlaku untuk season saat PESANAN DIBUAT (pemain melihat tanggal berakhirnya sebelum membayar),
    // walau pembayaran baru terkonfirmasi sesaat setelah season berganti.
    const grant = product.kind === 'diamonds'
      ? { diamonds: (product.diamonds ?? 0) + (product.bonusDiamonds ?? 0), grantId: `G-${order.order_id}` }
      : product.kind === 'monthly_pass'
        ? { entitlement: true, entitlementId: monthlyPassEntitlement(seasonAt(order.created_at)) }
        : { entitlement: true };
    return this.o.repo.markPaidAndGrant(order, now, grant, gatewayTxId);
  }

  private async flagOverLimit(order: OrderRow, offerId: string, now: number): Promise<void> {
    let limit: number | null = null;
    try {
      limit = (JSON.parse(order.offer_snapshot ?? '{}') as { limit?: number | null }).limit ?? null;
    } catch {
      limit = null;
    }
    if (limit === null) return;
    const count = (await this.o.repo.offerPurchaseCounts(order.uid))[offerId] ?? 0;
    if (count > limit) {
      await this.o.repo.logEvent({ orderId: order.order_id, status: 'offer_over_limit', valid: true, at: now, note: `penawaran ${offerId}: ${count} pembelian, batas ${limit}. Cek di admin & refund bila perlu.` });
    }
  }

  /**
   * Webhook gateway. Selalu membalas 200 untuk notifikasi yang bisa dibaca (supaya gateway tidak mengulang
   * tanpa akhir), tetapi produk HANYA diberikan jika: tanda tangan valid, pesanan dikenal, nominal cocok,
   * dan status dipastikan ulang ke API gateway. Notifikasi duplikat tidak memberi produk lagi.
   */
  async handleNotification(body: Record<string, unknown>): Promise<{ accepted: boolean; reason: string }> {
    const now = this.now();
    const orderId = typeof body.order_id === 'string' ? body.order_id : '';
    // Pembelian ditutup: tidak ada kunci Midtrans, jadi tanda tangan tidak bisa diperiksa. Jangan beri apa pun.
    if (this.o.purchasesOpen === false || !this.o.signatureKey) return { accepted: false, reason: 'purchases_closed' };
    const valid = await verifyMidtransSignature(body, this.o.signatureKey);
    if (!valid) {
      await this.o.repo.logEvent({ orderId: orderId || '?', status: String(body.transaction_status ?? '?'), valid: false, at: now, note: 'invalid_signature' });
      return { accepted: false, reason: 'invalid_signature' };
    }
    const order = ORDER_RE.test(orderId) ? await this.o.repo.getOrder(orderId) : null;
    if (!order) {
      await this.o.repo.logEvent({ orderId: orderId || '?', status: String(body.transaction_status ?? '?'), valid: true, at: now, note: 'unknown_order' });
      return { accepted: false, reason: 'unknown_order' };
    }
    if (parseGross(body.gross_amount) !== order.amount) {
      await this.o.repo.logEvent({ orderId, status: String(body.transaction_status), valid: true, at: now, note: 'amount_mismatch' });
      return { accepted: false, reason: 'amount_mismatch' };
    }
    await this.o.repo.logEvent({ orderId, status: String(body.transaction_status), valid: true, at: now, note: 'received' });
    const before = order.status;
    // Jangan percaya isi notifikasi saja: tanyakan status asli ke gateway.
    await this.reconcile(order, 'notify');
    const after = (await this.o.repo.getOrder(orderId))!;
    if (before === 'paid') return { accepted: true, reason: 'duplicate' };
    return { accepted: true, reason: after.status };
  }

  async entitlements(uid: string): Promise<{ products: { productId: string; orderId: string; grantedAt: number }[]; grants: { grantId: string; productId: string; orderId: string; diamonds: number; claimed: boolean }[] }> {
    const [ents, grants] = await Promise.all([this.o.repo.entitlements(uid), this.o.repo.grants(uid)]);
    return {
      products: ents.map((e) => ({ productId: e.product_id, orderId: e.order_id, grantedAt: e.granted_at })),
      grants: grants.map((g) => ({ grantId: g.grant_id, productId: g.product_id, orderId: g.order_id, diamonds: g.diamonds, claimed: !!g.account_credited_at || g.claimed_at !== null })),
    };
  }

  /**
   * Klaim hibah diamond ke satu perangkat — DIHENTIKAN di 0.26.1 (penyebab diamond tidak terbawa ke perangkat lain).
   * Diamond dari pembayaran kini otomatis masuk dompet akun (GET /v1/account). Rute lama dibalas 410 supaya
   * game versi lama tidak bisa mengklaim hibah yang sama ke perangkat sekaligus ke dompet akun.
   */
  async claimGrant(): Promise<never> {
    throw new PaymentError('moved_to_account', 410);
  }
}
