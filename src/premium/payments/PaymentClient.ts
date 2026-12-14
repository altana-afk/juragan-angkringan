import { PAYMENT_HISTORY_LIMIT, productById, type ItemId } from '../../config/premiumConfig';
import { tr } from '../../i18n/i18n';
import { GameRuleError } from '../../systems/rules';
import type { MonthlyView, PendingSettlement, SettleResult } from '../monthly';
import type { AccountOpResult, AccountSnapshot, OpOutcome, PremiumOp } from '../ops';
import type { PaymentRecord, PaymentStatus } from '../profile';
import type { AccountBackend, PremiumService } from '../PremiumService';
import { offerIdOf, type OffersResponse } from '../offers';
import type { MailResponse } from '../mail';

/**
 * Klien server pembayaran QRIS (server/payments). Game TIDAK pernah memutuskan sendiri bahwa pembayaran
 * berhasil: status & produk selalu diambil dari server, yang memverifikasi notifikasi gateway.
 * Tanpa VITE_PAYMENT_API_URL, Toko Premium tetap tampil tetapi pembelian dinonaktifkan dengan penjelasan.
 */

export const PAYMENT_API_URL = ((import.meta.env.VITE_PAYMENT_API_URL as string | undefined) ?? '').trim().replace(/\/+$/, '');

export function paymentsConfigured(): boolean {
  return PAYMENT_API_URL.length > 0;
}

export type OrderStatus = PaymentStatus | 'refunded';

export interface OrderView {
  orderId: string;
  productId: string;
  amount: number;
  status: OrderStatus;
  mode: 'sandbox' | 'production';
  qrString: string | null;
  qrUrl: string | null;
  createdAt: number;
  expiresAt: number;
  paidAt: number | null;
}

export class PaymentApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    /** Pesan aturan dari server (bahasa Indonesia), mis. diamond kurang. */
    readonly serverMessage?: string,
    readonly details?: unknown,
  ) {
    super(code);
  }
}

/** Penolakan dompet akun dari server → pesan dalam bahasa pemain. */
function ruleText(e: PaymentApiError): string {
  const d = (e.details ?? {}) as { need?: number; have?: number };
  switch (e.code) {
    case 'diamond-short':
      return tr('Diamond tidak cukup: butuh {need}, punya {have}.', { need: d.need ?? 0, have: d.have ?? 0 });
    case 'item-short':
      return tr('Item tidak tersedia.');
    case 'daily-claimed':
      return tr('Hadiah hari ini sudah diklaim. Kembali lagi setelah 00.00 WIB.');
    case 'claimed':
      return tr('Hadiah tutorial sudah pernah diterima.');
    case 'unknown':
      return tr('Paket tidak dikenal.');
    case 'offer-ended':
    case 'offer_unknown':
      return tr('Penawaran ini sudah tidak tersedia.');
    case 'offer-limit':
      return tr('Batas pembelian penawaran ini sudah habis.');
    case 'offer-qris':
      return tr('Penawaran ini dibayar dengan QRIS.');
    case 'offer-claimed':
      return tr('Isi penawaran ini sudah diterima.');
    case 'redeem_invalid':
      return tr('Kode tidak valid atau sudah tidak berlaku.');
    case 'redeem_used':
      return tr('Kode ini sudah kamu pakai.');
    case 'rate_limited':
      return tr('Terlalu banyak percobaan. Coba lagi beberapa menit lagi.');
    case 'mail_claimed':
      return tr('Hadiah surat ini sudah diklaim.');
    case 'mail_empty':
    case 'mail-empty':
      return tr('Surat ini tidak berisi hadiah.');
    case 'mail_has_reward':
      return tr('Klaim hadiahnya dulu sebelum menghapus surat.');
    default:
      return paymentErrorText(e);
  }
}

/**
 * Error dari server yang PASTI berarti operasi tidak dijalankan: penolakan aturan (409) atau permintaan
 * tidak sah (400/401/403/404/410). Koneksi putus & 5xx = hasil belum diketahui.
 */
function definiteRejection(e: unknown): GameRuleError | null {
  if (!(e instanceof PaymentApiError)) return null;
  if (e.status === 0 || e.status >= 500) return null;
  return new GameRuleError(e.code, ruleText(e), e.details);
}

/** Pesan ramah pemain untuk kode error server. */
export function paymentErrorText(e: unknown): string {
  const code = e instanceof PaymentApiError ? e.code : 'network';
  switch (code) {
    case 'login_required':
    case 'auth_expired':
      return tr('Masuk ke akun dulu untuk membeli.');
    case 'already_owned':
      return tr('Produk ini sudah kamu miliki. Gunakan Pulihkan pembelian.');
    case 'account_busy':
      return tr('Akun sedang dipakai di perangkat lain. Coba lagi sebentar.');
    case 'refund_window_passed':
    case 'not_refundable':
      return tr('Transaksi ini tidak bisa dibatalkan.');
    case 'offer_unavailable':
      return tr('Penawaran ini sudah tidak tersedia.');
    case 'offer_limit':
      return tr('Batas pembelian penawaran ini sudah habis.');
    case 'offer_not_qris':
      return tr('Penawaran ini dibayar dengan diamond.');
    case 'purchases_closed':
      return tr('Pembayaran QRIS segera hadir. Sementara ini diamond bisa didapat dari Hadiah Harian, Lucky Box, dan Monthly Pass.');
    case 'gateway_unavailable':
    case 'gateway_no_qr':
      return tr('Layanan pembayaran sedang bermasalah. Coba lagi beberapa saat lagi.');
    case 'network':
      return tr('Tidak bisa terhubung ke server pembayaran. Periksa koneksi internet.');
    default:
      return tr('Pembayaran gagal diproses ({code}).', { code });
  }
}

export class PaymentClient {
  constructor(
    private readonly base: string,
    private readonly token: () => Promise<string | null>,
    private readonly fetchFn: typeof fetch = (...a) => fetch(...a),
  ) {}

  /** `auth` 'optional' = kirim token bila sudah login, tanpa token tetap jalan (sebagai tamu). */
  private async call<T>(path: string, init: RequestInit = {}, auth: boolean | 'optional' = true): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (init.body) headers['Content-Type'] = 'application/json';
    if (auth) {
      const t = auth === 'optional' ? await this.token().catch(() => null) : await this.token();
      if (t) headers.Authorization = `Bearer ${t}`;
      else if (auth === true) throw new PaymentApiError('login_required', 401);
    }
    let res: Response;
    try {
      res = await this.fetchFn(`${this.base}${path}`, { ...init, headers });
    } catch {
      throw new PaymentApiError('network', 0);
    }
    const body = (await res.json().catch(() => ({}))) as { error?: string; message?: string; details?: unknown };
    if (!res.ok) throw new PaymentApiError(body.error ?? `http_${res.status}`, res.status, body.message, body.details);
    return body as T;
  }

  time(): Promise<{ now: number; purchasesOpen?: boolean }> {
    return this.call('/v1/time', {}, false);
  }
  /** Penawaran Toko Dinamis yang sedang dijual (0.28.0). Login opsional: bila login, ikut jumlah pembelian akun. */
  offers(): Promise<OffersResponse> {
    return this.call('/v1/offers', {}, 'optional');
  }
  createOrder(productId: string, idempotencyKey: string): Promise<OrderView> {
    return this.call('/v1/orders', { method: 'POST', body: JSON.stringify({ productId, idempotencyKey }) });
  }
  order(orderId: string): Promise<OrderView> {
    return this.call(`/v1/orders/${encodeURIComponent(orderId)}`);
  }
  orders(): Promise<{ orders: OrderView[] }> {
    return this.call('/v1/orders');
  }
  /** Dompet akun (diamond, item, hadiah harian, Pass/tema). Diamond pembelian yang baru lunas ikut masuk. */
  account(): Promise<AccountSnapshot> {
    return this.call('/v1/account');
  }
  accountOp(op: PremiumOp, idempotencyKey: string): Promise<AccountOpResult> {
    return this.call('/v1/account/ops', { method: 'POST', body: JSON.stringify({ idempotencyKey, op }) });
  }
  accountOpStatus(key: string): Promise<{ outcome: OpOutcome | null; refunded: boolean; account: AccountSnapshot }> {
    return this.call(`/v1/account/ops/${encodeURIComponent(key)}`);
  }
  accountRefund(key: string): Promise<{ account: AccountSnapshot }> {
    return this.call(`/v1/account/ops/${encodeURIComponent(key)}/refund`, { method: 'POST', body: '{}' });
  }
  importGuest(deviceId: string, diamonds: number, items: Partial<Record<ItemId, number>>): Promise<{ diamonds: number; items: Partial<Record<ItemId, number>>; account: AccountSnapshot }> {
    return this.call('/v1/account/import', { method: 'POST', body: JSON.stringify({ deviceId, diamonds, items }) });
  }
  /** Status Monthly Pass akun. */
  monthly(): Promise<MonthlyView> {
    return this.call('/v1/monthly');
  }
  /** Kirim satu penutupan hari game ke Monthly Pass. */
  monthlySettle(s: PendingSettlement): Promise<SettleResult> {
    return this.call('/v1/monthly/settle', { method: 'POST', body: JSON.stringify(s) });
  }
  /** Kotak Surat akun (0.29.0). */
  mail(): Promise<MailResponse> {
    return this.call('/v1/mail');
  }
  readMail(id: string): Promise<unknown> {
    return this.call(`/v1/mail/${encodeURIComponent(id)}/read`, { method: 'POST', body: '{}' });
  }
  deleteMail(id: string): Promise<unknown> {
    return this.call(`/v1/mail/${encodeURIComponent(id)}/delete`, { method: 'POST', body: '{}' });
  }
  /** Tukar kode redeem: hadiahnya dikirim ke Kotak Surat (0.29.0). */
  redeem(code: string): Promise<{ ok: true; message: string; mailId: string }> {
    return this.call('/v1/redeem', { method: 'POST', body: JSON.stringify({ code }) });
  }
  /** Hapus data akun di server (dompet, item, kepemilikan). Catatan pembayaran tetap disimpan server. */
  deleteAccount(): Promise<{ deleted: boolean }> {
    return this.call('/v1/account', { method: 'DELETE', body: JSON.stringify({ confirm: 'HAPUS' }) });
  }
}

/** Dompet akun lewat server pembayaran (dipakai PremiumService). */
export class RemoteAccount implements AccountBackend {
  constructor(private readonly client: PaymentClient) {}
  private async wrap<T>(p: Promise<T>): Promise<T> {
    try {
      return await p;
    } catch (e) {
      throw definiteRejection(e) ?? e;
    }
  }
  run(op: PremiumOp, key: string): Promise<AccountOpResult> {
    return this.wrap(this.client.accountOp(op, key));
  }
  opStatus(key: string): Promise<{ outcome: OpOutcome | null; refunded: boolean; account: AccountSnapshot }> {
    return this.wrap(this.client.accountOpStatus(key));
  }
  async refund(key: string): Promise<AccountSnapshot> {
    return (await this.wrap(this.client.accountRefund(key))).account;
  }
  monthly(): Promise<MonthlyView> {
    return this.wrap(this.client.monthly());
  }
  settle(s: PendingSettlement): Promise<SettleResult> {
    return this.wrap(this.client.monthlySettle(s));
  }
}

const DEVICE_KEY = 'juragan-angkringan:device';

/** Daftar penawaran disimpan sebentar supaya membuka toko berkali-kali tidak memanggil server terus. */
const OFFERS_CACHE_MS = 30_000;

function randomId(len = 20): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return [...bytes].map((b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
}

function deviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = `d${randomId(16)}`;
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return `d${randomId(16)}`;
  }
}

/**
 * Penghubung server pembayaran ↔ game (0.26.1):
 * - attach(uid): saat login, muat DOMPET AKUN dari server (diamond, item, hadiah harian, Pass, tema), pindahkan
 *   dompet tamu perangkat ini sekali, lalu selesaikan transaksi yang tertunda;
 * - startPurchase / refreshOrder: pesanan QRIS. Setelah lunas, dompet akun dimuat ulang (diamond langsung masuk);
 * - restore: muat ulang dompet akun & cek pesanan yang masih pending (tombol "Pulihkan pembelian").
 * Diamond tidak lagi "diklaim" ke satu perangkat, jadi pembelian di perangkat A terlihat di perangkat B.
 */
export class PaymentSync {
  private restoring: Promise<number> | null = null;
  private attached: string | null = null;
  private attaching: Promise<void> | null = null;

  constructor(
    private readonly premium: PremiumService,
    private readonly client: PaymentClient,
    private readonly notify: (message: string, kind: 'success' | 'error' | 'info') => void = () => undefined,
  ) {}

  private record(view: OrderView): void {
    this.premium.profile.update('payment', (p) => {
      const status: PaymentStatus = view.status === 'refunded' ? 'failed' : view.status;
      const existing = p.payments.records.find((r) => r.orderId === view.orderId);
      if (existing) {
        existing.status = status;
        existing.updatedAt = Date.now();
        if (view.qrString) existing.qrString = view.qrString;
        if (status !== 'pending') delete existing.qrString;
        if (status === 'paid') existing.applied = true;
        return;
      }
      const rec: PaymentRecord = {
        orderId: view.orderId,
        productId: view.productId,
        amount: view.amount,
        status,
        mode: view.mode,
        createdAt: view.createdAt,
        updatedAt: Date.now(),
        expiresAt: view.expiresAt,
        ...(view.qrString ? { qrString: view.qrString } : {}),
        applied: status === 'paid',
      };
      p.payments.records.push(rec);
      if (p.payments.records.length > PAYMENT_HISTORY_LIMIT) p.payments.records.splice(0, p.payments.records.length - PAYMENT_HISTORY_LIMIT);
    });
  }

  /** null = belum diketahui; false = server menutup pembelian QRIS sementara. */
  purchasesOpen: boolean | null = null;

  async syncTime(): Promise<void> {
    try {
      const sent = Date.now();
      const { now, purchasesOpen } = await this.client.time();
      if (typeof purchasesOpen === 'boolean') this.purchasesOpen = purchasesOpen;
      const rtt = Date.now() - sent;
      if (Number.isFinite(now) && rtt < 10_000) this.premium.clock.syncTo(now + rtt / 2);
    } catch {
      /* tetap memakai jam perangkat */
    }
  }

  /**
   * Pemain login: pakai dompet akun. Sambil menunggu server, salinan terakhir di perangkat ini ditampilkan
   * (hanya dilihat). Gagal terhubung → dicoba lagi lewat reconnect() (saat online / toko dibuka).
   */
  attach(uid: string): Promise<void> {
    if (this.attached === uid && this.premium.online) return Promise.resolve();
    if (this.premium.uid !== uid) this.premium.setAccount(uid, null);
    this.attaching ??= this.doAttach(uid).finally(() => {
      this.attaching = null;
    });
    return this.attaching;
  }

  private async doAttach(uid: string): Promise<void> {
    let snap: AccountSnapshot;
    try {
      snap = await this.client.account();
    } catch {
      return; // offline: dompet akun hanya dilihat dari salinan terakhir
    }
    if (snap.uid !== uid || this.premium.uid !== uid) return; // akun sudah berganti di tengah jalan
    this.attached = uid;
    this.premium.applySnapshot(snap);
    this.premium.setAccount(uid, new RemoteAccount(this.client));
    await this.importGuest(uid);
    await this.premium.resumePending();
    // Pass & booster dari akun ke save yang sedang dimainkan, hadiah tutorial yang tertunda.
    this.premium.syncSave();
    // Isi penawaran QRIS yang sudah lunas tetapi belum diterima (syncSave sudah memulainya; tunggu selesai).
    await this.premium.claimOffers();
    await this.resumeOrders();
    // Monthly Pass: status season & penutupan hari yang tertunda.
    void this.premium.refreshMonthly();
    void this.premium.flushSettlements();
  }

  /** Pemain keluar dari akun: kembali ke dompet tamu, salinan dompet akun dihapus dari perangkat. */
  detach(): void {
    this.attached = null;
    this.premium.setAccount(null, null, { signedOut: true });
  }

  /** Coba hubungkan lagi dompet akun yang masih offline. */
  reconnect(): Promise<void> {
    const uid = this.premium.uid;
    return uid && !this.premium.online ? this.attach(uid) : Promise.resolve();
  }

  /** Pindahkan dompet tamu perangkat ini ke akun (sekali; dibatasi server). */
  private async importGuest(uid: string): Promise<void> {
    const want = this.premium.guestImportable();
    const hasItems = Object.values(want.items).some((n) => (n ?? 0) > 0);
    if (!want.diamonds && !hasItems) return;
    try {
      const res = await this.client.importGuest(deviceId(), want.diamonds, want.items);
      this.premium.applySnapshot(res.account);
      this.premium.finishGuestImport(uid, res);
      if (res.diamonds > 0 || Object.keys(res.items).length) {
        this.notify(tr('{n} diamond dan item dari perangkat ini dipindah ke akunmu.', { n: res.diamonds }), 'success');
      }
    } catch (e) {
      if (e instanceof PaymentApiError && (e.code === 'device_imported' || e.code === 'import_limit')) this.premium.skipGuestImport(e.code);
    }
  }

  private offerCache: { key: string; at: number; data: OffersResponse } | null = null;

  /** Daftar penawaran terakhir yang berhasil dimuat (mis. untuk nama penawaran di riwayat). */
  get cachedOffers(): OffersResponse | null {
    return this.offerCache?.data ?? null;
  }

  /**
   * Penawaran Toko Dinamis dari server (cache singkat per akun). null = gagal dimuat: toko cukup menyembunyikan
   * tab Penawaran, tab lain tetap jalan. `force` = abaikan cache (mis. setelah membeli).
   */
  async loadOffers(force = false): Promise<OffersResponse | null> {
    const key = this.premium.uid ?? '';
    const c = this.offerCache;
    if (!force && c && c.key === key && Date.now() - c.at < OFFERS_CACHE_MS) return c.data;
    try {
      const data = await this.client.offers();
      if (!Array.isArray(data?.offers)) return null;
      if (typeof data.purchasesOpen === 'boolean') this.purchasesOpen = data.purchasesOpen;
      this.offerCache = { key, at: Date.now(), data };
      return data;
    } catch {
      return null;
    }
  }

  async startPurchase(productId: string): Promise<OrderView> {
    if (!productById(productId) && !offerIdOf(productId)) throw new PaymentApiError('unknown_product', 400);
    const view = await this.client.createOrder(productId, `k${randomId(20)}`);
    this.record(view);
    return view;
  }

  async refreshOrder(orderId: string): Promise<OrderView> {
    const view = await this.client.order(orderId);
    this.record(view);
    if (view.status === 'paid') {
      // Jumlah pembelian penawaran berubah: muat ulang daftar berikutnya dari server.
      if (offerIdOf(view.productId)) this.offerCache = null;
      await this.restore();
    }
    return view;
  }

  /** Cek ulang pesanan yang masih pending di perangkat ini. */
  async resumeOrders(): Promise<void> {
    const pending = this.premium.data.payments.records.filter((r) => r.status === 'pending');
    for (const r of pending) {
      try {
        const view = await this.client.order(r.orderId);
        this.record(view);
      } catch {
        /* coba lagi nanti */
      }
    }
  }

  /** Dipertahankan untuk pemanggil lama: cek pesanan pending lalu muat ulang dompet akun. */
  async resumePending(): Promise<void> {
    await this.resumeOrders();
  }

  /** Muat ulang dompet akun dari server. Mengembalikan selisih diamond yang baru masuk (pembelian). */
  restore(): Promise<number> {
    this.restoring ??= this.doRestore().finally(() => {
      this.restoring = null;
    });
    return this.restoring;
  }

  private async doRestore(): Promise<number> {
    const uid = this.premium.uid;
    if (!uid) throw new PaymentApiError('login_required', 401);
    if (!this.premium.online) await this.attach(uid);
    const before = this.premium.diamonds;
    const snap = await this.client.account();
    this.premium.applySnapshot(snap);
    await this.premium.resumePending();
    // Isi penawaran QRIS yang sudah lunas tetapi belum masuk dompet (uang kas ke permainan yang sedang dimainkan).
    await this.premium.claimOffers();
    // Pemulihan pembelian juga memuat ulang kepemilikan Monthly Pass season ini.
    void this.premium.refreshMonthly();
    return Math.max(0, this.premium.diamonds - before);
  }
}

/** Pesan pemain untuk error panggilan server apa pun (penolakan aturan atau gangguan koneksi). */
export function apiErrorText(e: unknown): string {
  return definiteRejection(e)?.message ?? paymentErrorText(e);
}
