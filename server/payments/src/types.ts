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
  /** Pesanan penawaran (product_id 'offer:<id>'): JSON OfferSnapshot saat pesanan dibuat (0.28.0). */
  offer_snapshot?: string | null;
}

/** Isi penawaran yang dibekukan di pesanan QRIS (JSON di payment_orders.offer_snapshot). */
export interface OfferSnapshot {
  id: string;
  version: number;
  priceKind: 'idr' | 'diamonds';
  price: number;
  contents: unknown[];
}

/** Baris tabel shop_offers (teks & isi masih JSON). */
export interface OfferRow {
  id: string;
  name: string;
  description: string;
  price_kind: 'idr' | 'diamonds';
  price: number;
  contents: string;
  limit_per_account: number | null;
  starts_at: number | null;
  ends_at: number | null;
  badge: string | null;
  art: string | null;
  sort: number;
  active: number;
  version: number;
  created_at: number;
  updated_at: number;
}

/** Baris tabel offer_purchases. */
export interface OfferPurchaseRow {
  purchase_id: string;
  uid: string;
  offer_id: string;
  offer_version: number;
  contents: string;
  price_kind: 'idr' | 'diamonds';
  price: number;
  purchased_at: number;
  credited_at: number | null;
}

/** Baris tabel mail (0.29.0). Teks = JSON {"id","en"}; contents = JSON OfferContent[]. */
export interface MailRow {
  id: string;
  audience: 'all' | 'uids';
  title: string;
  body: string;
  contents: string;
  starts_at: number;
  expires_at: number | null;
  /** 'all': 1 = akun yang dibuat setelah surat dikirim juga menerima. */
  new_accounts: number;
  created_at: number;
  revoked_at: number | null;
}

/** Baris tabel mail_state: status surat untuk satu akun (juga surat sistem 'S-…'). */
export interface MailStateRow {
  mail_id: string;
  uid: string;
  read_at: number | null;
  claimed_at: number | null;
  deleted_at: number | null;
}

/** Statistik satu surat (halaman admin). `targets` = jumlah penerima (surat 'uids'); 'all' = null. */
export interface MailStat {
  mail_id: string;
  targets: number | null;
  read: number;
  claimed: number;
}

/** Baris tabel redeem_codes (0.29.0). */
export interface RedeemCodeRow {
  code: string;
  batch_id: string | null;
  kind: 'shared' | 'single';
  contents: string;
  title: string;
  max_uses: number | null;
  starts_at: number | null;
  expires_at: number | null;
  active: number;
  created_at: number;
}

/** Baris tabel redeem_uses (0.29.0). */
export interface RedeemUseRow {
  code: string;
  uid: string;
  used_at: number;
  mail_id: string;
}

/** Hasil tukar kode di repo: 'ok' = surat hadiah dibuat; 'used' = akun ini sudah memakai; 'invalid' = lainnya. */
export type RedeemResult = 'ok' | 'used' | 'invalid';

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
  /** Kepemilikan tema dari isi penawaran (0.28.0). ref = penanda unik per pembelian & tema. */
  offerEntitlements?: { productId: string; ref: string }[];
  /**
   * Pembelian penawaran dengan diamond (0.28.0), langsung tercatat sudah masuk dompet. Batas per akun dijaga
   * database: bila jumlah pembelian sudah mencapai `limit`, SELURUH penulisan dibatalkan.
   */
  offerPurchase?: { purchaseId: string; offerId: string; offerVersion: number; contents: string; price: number; limit: number | null };
  /** Pembelian penawaran (QRIS) yang isinya dimasukkan ke dompet pada penulisan ini. */
  offerCredit?: string;
  /**
   * Klaim hadiah surat (0.29.0): mail_state.claimed_at diisi pada penulisan ini. Sudah pernah diklaim →
   * SELURUH penulisan dibatalkan (hadiah tidak masuk dua kali).
   */
  mailClaim?: string;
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
