import type { OrderStatus, PaymentMode } from './types';

/**
 * Adapter payment gateway Midtrans (Core API, QRIS). Hanya dipakai di server: Server Key tidak pernah
 * dikirim ke game. Semua pemanggilan bisa diganti `fetchFn` untuk pengujian.
 *
 * Dokumentasi: https://docs.midtrans.com/reference/qris (charge), .../handle-notifications (signature),
 * GET /v2/{order_id}/status (pemeriksaan ulang status).
 */

export const MIDTRANS_BASE: Record<PaymentMode, string> = {
  sandbox: 'https://api.sandbox.midtrans.com',
  production: 'https://api.midtrans.com',
};

export interface ChargeInput {
  orderId: string;
  amount: number;
  itemId: string;
  itemName: string;
  /** Lama QR berlaku (menit). */
  expiryMinutes: number;
  /** URL webhook (X-Override-Notification). Kosong = pakai URL di dashboard Midtrans. */
  notifyUrl?: string;
}

export interface ChargeResult {
  transactionId: string | null;
  qrString: string | null;
  qrUrl: string | null;
  /** ms sejak epoch, atau null jika gateway tidak mengirim. */
  expiresAt: number | null;
  status: OrderStatus;
}

export interface GatewayStatus {
  orderId: string;
  status: OrderStatus;
  grossAmount: number;
  transactionId: string | null;
}

export class GatewayError extends Error {
  constructor(
    readonly reason: string,
    readonly httpStatus = 502,
  ) {
    super(reason);
  }
}

/** Petakan transaction_status Midtrans ke status pesanan game. */
export function mapMidtransStatus(transactionStatus: string, fraudStatus?: string): OrderStatus {
  switch (transactionStatus) {
    case 'settlement':
      return 'paid';
    case 'capture':
      // QRIS tidak memakai capture, tapi tetap aman: hanya diterima jika lolos pemeriksaan fraud.
      return fraudStatus === undefined || fraudStatus === 'accept' ? 'paid' : 'pending';
    case 'pending':
      return 'pending';
    case 'expire':
      return 'expired';
    case 'refund':
    case 'partial_refund':
    case 'chargeback':
    case 'partial_chargeback':
      return 'refunded';
    default:
      // deny, cancel, failure, dan status lain yang tidak dikenal.
      return 'failed';
  }
}

async function sha512Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-512', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** signature_key = SHA512(order_id + status_code + gross_amount + Signature Secret Key). Akun lama: Server Key. */
export async function midtransSignature(orderId: string, statusCode: string, grossAmount: string, serverKey: string): Promise<string> {
  return sha512Hex(orderId + statusCode + grossAmount + serverKey);
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifyMidtransSignature(body: Record<string, unknown>, serverKey: string): Promise<boolean> {
  const { order_id, status_code, gross_amount, signature_key } = body;
  if (typeof order_id !== 'string' || typeof status_code !== 'string' || typeof gross_amount !== 'string' || typeof signature_key !== 'string') return false;
  return safeEqual(await midtransSignature(order_id, status_code, gross_amount, serverKey), signature_key.toLowerCase());
}

/** "15000.00" → 15000 (Rupiah bulat). NaN jika bukan angka. */
export function parseGross(v: unknown): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : Number.NaN;
  return Number.isFinite(n) ? Math.round(n) : Number.NaN;
}

/** Waktu Midtrans "2026-12-09 17:15:00" (WIB) → ms. */
export function parseMidtransTime(v: unknown): number | null {
  if (typeof v !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(v.trim());
  if (!m) return null;
  return Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]! - 7, +m[5]!, +m[6]!);
}

// export class MidtransClient {
//   constructor(
//     private readonly serverKey: string,
//     readonly mode: PaymentMode,
//     private readonly fetchFn: typeof fetch = fetch,
//   ) {
//     if (!serverKey) throw new Error('MIDTRANS_SERVER_KEY kosong');
//     // Pengaman: kunci sandbox Midtrans berawalan "SB-". Kunci tertukar = server menolak jalan.
//     const isSandboxKey = serverKey.startsWith('SB-');
//     if (mode === 'sandbox' && !isSandboxKey) throw new Error('Mode sandbox tetapi MIDTRANS_SERVER_KEY bukan kunci sandbox (SB-…)');
//     if (mode === 'production' && isSandboxKey) throw new Error('Mode production tetapi MIDTRANS_SERVER_KEY adalah kunci sandbox');
//   }


export class MidtransClient {
  private readonly fetchFn: typeof fetch;

  constructor(
    private readonly serverKey: string,
    readonly mode: PaymentMode,
    fetchFn: typeof fetch = fetch,
  ) {
    // Pastikan fetch dipanggil dengan konteks global yang benar.
    this.fetchFn = fetchFn.bind(globalThis);

    if (!serverKey) {
      throw new Error('MIDTRANS_SERVER_KEY kosong');
    }

    // Pengaman: kunci sandbox Midtrans berawalan "SB-".
    const isSandboxKey = serverKey.startsWith('SB-');

    if (mode === 'sandbox' && !isSandboxKey) {
      throw new Error(
        'Mode sandbox tetapi MIDTRANS_SERVER_KEY bukan kunci sandbox (SB-...)'
      );
    }

    if (mode === 'production' && isSandboxKey) {
      throw new Error(
        'Mode production tetapi MIDTRANS_SERVER_KEY adalah kunci sandbox'
      );
    }
  }


  private headers(extra: Record<string, string> = {}): Record<string, string> {
    return {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Basic ${btoa(`${this.serverKey}:`)}`,
      ...extra,
    };
  }

  async chargeQris(input: ChargeInput): Promise<ChargeResult> {
    const body = {
      payment_type: 'qris',
      transaction_details: { order_id: input.orderId, gross_amount: input.amount },
      item_details: [{ id: input.itemId, price: input.amount, quantity: 1, name: input.itemName.slice(0, 50) }],
      qris: { acquirer: 'gopay' },
      custom_expiry: { expiry_duration: input.expiryMinutes, unit: 'minute' },
    };
    const res = await this.fetchFn(`${MIDTRANS_BASE[this.mode]}/v2/charge`, {
      method: 'POST',
      headers: this.headers(input.notifyUrl ? { 'X-Override-Notification': input.notifyUrl } : {}),
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const code = String(json.status_code ?? res.status);
    if (!res.ok || !(code === '201' || code === '200')) throw new GatewayError(`charge_failed:${code}`);
    const actions = Array.isArray(json.actions) ? (json.actions as { name?: string; url?: string }[]) : [];
    const qrUrl = actions.find((a) => a.name === 'generate-qr-code')?.url ?? null;
    return {
      transactionId: typeof json.transaction_id === 'string' ? json.transaction_id : null,
      qrString: typeof json.qr_string === 'string' ? json.qr_string : null,
      qrUrl,
      expiresAt: parseMidtransTime(json.expiry_time),
      status: mapMidtransStatus(String(json.transaction_status ?? 'pending'), typeof json.fraud_status === 'string' ? json.fraud_status : undefined),
    };
  }

  /** Tanya status asli ke Midtrans (dipakai untuk memastikan notifikasi & memulihkan pesanan). */
  async status(orderId: string): Promise<GatewayStatus | null> {
    const res = await this.fetchFn(`${MIDTRANS_BASE[this.mode]}/v2/${encodeURIComponent(orderId)}/status`, { headers: this.headers() });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (String(json.status_code) === '404') return null;
    if (!res.ok || typeof json.transaction_status !== 'string') throw new GatewayError(`status_failed:${String(json.status_code ?? res.status)}`);
    return {
      orderId,
      status: mapMidtransStatus(json.transaction_status, typeof json.fraud_status === 'string' ? json.fraud_status : undefined),
      grossAmount: parseGross(json.gross_amount),
      transactionId: typeof json.transaction_id === 'string' ? json.transaction_id : null,
    };
  }
}
