/** Status pesanan yang dikirim ke game. `refunded` hanya di server (lihat docs/premium/QRIS.md). */
export type OrderStatus = 'pending' | 'paid' | 'expired' | 'failed' | 'refunded';
export type PaymentMode = 'sandbox' | 'production';

export interface OrderRow {
  order_id: string;
  uid: string;
  product_id: string;
  amount: number;
  status: OrderStatus;
  mode: PaymentMode;
  idem_key: string;
  qr_string: string | null;
  qr_url: string | null;
  gateway_tx_id: string | null;
  created_at: number;
  expires_at: number;
  paid_at: number | null;
  updated_at: number;
}

export interface EntitlementRow {
  uid: string;
  product_id: string;
  order_id: string;
  granted_at: number;
}

export interface GrantRow {
  grant_id: string;
  uid: string;
  product_id: string;
  order_id: string;
  diamonds: number;
  granted_at: number;
  claimed_at: number | null;
  claim_device: string | null;
  /** Saat hibah dimasukkan ke dompet akun (0.26.1). */
  account_credited_at?: number | null;
}

/** Dompet akun (JSON di kolom state, lihat server/payments/src/account.ts). */
export interface AccountRow {
  uid: string;
  state: string;
  version: number;
  updated_at: number;
}

export interface AccountOpRow {
  uid: string;
  idem_key: string;
  op: string;
  outcome: string;
  at: number;
  refunded_at: number | null;
}

/** Satu penulisan dompet akun. Semua bagian berlaku bersama atau tidak sama sekali. */
export interface AccountCommit {
  uid: string;
  /** Versi yang dibaca (null = dompet baru). Versi berubah di tengah jalan → penulisan ditolak, pemanggil mengulang. */
  prevVersion: number | null;
  state: string;
  at: number;
  op?: AccountOpRow;
  /** Hibah pembayaran yang dimasukkan ke dompet pada penulisan ini. */
  creditedGrants: string[];
  /** Operasi yang dikembalikan (refund). */
  refundKey?: string;
  /** Perangkat tamu yang dipindah ke akun ini. */
  guestImport?: { deviceId: string; diamonds: number };
  /** Klaim hadiah Monthly Pass (0.27.0): satu baris unik per (akun, season, level, jalur). */
  mpClaim?: { season: number; level: number; track: 'free' | 'paid'; idemKey: string };
  /** Kepemilikan baru tanpa pembayaran (hadiah tema Monthly Pass). order_id = penanda unik hadiahnya. */
  rewardEntitlement?: { productId: string; ref: string };
}

/** Satu penutupan hari Monthly Pass (tabel mp_settlements). */
export interface SettlementRow {
  uid: string;
  settlement_id: string;
  season: number;
  wib_day: number;
  game_day: number;
  revenue: number;
  net_profit: number;
  satisfaction: number;
  points: number;
  status: string;
  at: number;
}

/** Bentuk pesanan yang dikirim ke game (tanpa data internal). */
export interface OrderView {
  orderId: string;
  productId: string;
  amount: number;
  status: OrderStatus;
  mode: PaymentMode;
  qrString: string | null;
  qrUrl: string | null;
  createdAt: number;
  expiresAt: number;
  paidAt: number | null;
}

export function toView(o: OrderRow): OrderView {
  return {
    orderId: o.order_id,
    productId: o.product_id,
    amount: o.amount,
    status: o.status,
    mode: o.mode,
    qrString: o.status === 'pending' ? o.qr_string : null,
    qrUrl: o.status === 'pending' ? o.qr_url : null,
    createdAt: o.created_at,
    expiresAt: o.expires_at,
    paidAt: o.paid_at,
  };
}
