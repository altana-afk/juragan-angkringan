import type { AccountCommit, AccountOpRow, AccountRow, EntitlementRow, GrantRow, MailRow, MailStat, MailStateRow, OfferPurchaseRow, RedeemCodeRow, RedeemResult, RedeemUseRow, OfferRow, OrderRow, OrderStatus, SettlementRow } from './types';

/** Data penawaran yang ditulis admin (status aktif, versi, dan waktu diatur repo). */
export type OfferWrite = Omit<OfferRow, 'active' | 'version' | 'created_at' | 'updated_at'>;

/** Ringkasan penjualan satu penawaran (halaman admin). */
export interface OfferStat {
  offer_id: string;
  sold: number;
  /** Rupiah (penawaran QRIS) atau diamond (penawaran diamond), sesuai harga snapshot. */
  revenue: number;
  buyers: number;
}

/**
 * Yang diberikan saat pesanan lunas. `offer` = catat pembelian penawaran dari snapshot pesanan (0.28.0).
 */
export interface PaidGrant {
  entitlement?: boolean;
  entitlementId?: string;
  diamonds?: number;
  grantId?: string;
  offer?: boolean;
}

/**
 * Penyimpanan data pembayaran. Dua implementasi: D1 (Cloudflare, produksi/sandbox) dan memori (pengujian).
 * Aturan idempotensi dijaga di sini dengan kunci unik:
 * - order_id unik; (uid, idem_key) unik → klik ganda / kirim ulang membuat pesanan yang sama;
 * - entitlement (uid, product_id) unik & order_id unik → produk sekali-beli tidak bisa dimiliki dua kali;
 * - grant diamond order_id unik → satu pembayaran = satu hibah diamond;
 * - klaim hibah hanya jika claimed_at masih kosong (sekali di seluruh perangkat).
 */
export interface PaymentRepo {
  insertOrder(o: OrderRow): Promise<void>;
  getOrder(orderId: string): Promise<OrderRow | null>;
  findByIdem(uid: string, idemKey: string): Promise<OrderRow | null>;
  listOrders(uid: string, limit: number): Promise<OrderRow[]>;
  /** Ubah status pesanan yang BELUM lunas. Mengembalikan true jika ada perubahan. */
  setStatus(orderId: string, status: Exclude<OrderStatus, 'paid'>, at: number, gatewayTxId?: string | null): Promise<boolean>;
  /**
   * Tandai lunas & berikan produk dalam satu transaksi. Mengembalikan true hanya pada pemanggilan pertama
   * (pemanggilan ulang dari webhook duplikat tidak memberi produk lagi).
   */
  /** `entitlementId` = product_id kepemilikan bila berbeda dari produk pesanan (Monthly Pass: 'monthly_pass:<season>'). */
  markPaidAndGrant(order: OrderRow, at: number, grant: PaidGrant, gatewayTxId: string | null): Promise<boolean>;
  ownsProduct(uid: string, productId: string): Promise<boolean>;
  entitlements(uid: string): Promise<EntitlementRow[]>;
  grants(uid: string): Promise<GrantRow[]>;
  claimGrant(grantId: string, uid: string, device: string, at: number): Promise<'ok' | 'claimed' | 'missing'>;
  logEvent(e: { orderId: string; status: string; valid: boolean; at: number; note: string }): Promise<void>;
  /** Pesanan pending yang belum kedaluwarsa untuk produk ini (mencegah bayar dua kali untuk produk sekali-beli). */
  findOpenOrder(uid: string, productId: string, now: number): Promise<OrderRow | null>;

  // ---- dompet akun (0.26.1)
  loadAccount(uid: string): Promise<AccountRow | null>;
  /** Hibah diamond yang sudah dibayar tetapi belum masuk dompet akun. */
  uncreditedGrants(uid: string): Promise<GrantRow[]>;
  getAccountOp(uid: string, idemKey: string): Promise<AccountOpRow | null>;
  /** Akun tujuan pemindahan diamond tamu dari perangkat ini (null = belum pernah). */
  guestImportOf(deviceId: string): Promise<string | null>;
  /** Tulis dompet secara atomik. false = versi sudah berubah (tulis bersamaan) → baca ulang & ulangi. */
  commitAccount(c: AccountCommit): Promise<boolean>;

  // ---- keamanan akun (0.27.0)
  /** Hitung satu permintaan untuk `key` di jendela `window`. Mengembalikan jumlah permintaan di jendela itu. */
  hitRateLimit(key: string, window: number): Promise<number>;
  /**
   * Hapus data permainan akun: dompet, operasi dompet, kepemilikan produk. Catatan pembayaran
   * (pesanan, hibah diamond, log notifikasi) dan catatan impor tamu per perangkat (supaya diamond tamu tidak bisa
   * dipindah dua kali) tetap disimpan. Mencatat penghapusan di account_deletions.
   */
  deleteAccountData(uid: string, at: number): Promise<void>;

  // ---- Monthly Pass (0.27.0)
  /** Catat season (sekali) dengan versi konfigurasi yang dipakai. */
  ensureSeason(row: { season: number; starts_at: number; ends_at: number; claim_until: number; config_version: string; created_at: number }): Promise<void>;
  mpPoints(uid: string, season: number): Promise<number>;
  mpClaims(uid: string, season: number): Promise<{ level: number; track: string }[]>;
  /** Season yang hadiah level `level` jalur `track`-nya sudah diklaim (untuk lencana). */
  mpClaimSeasons(uid: string, level: number, track: string): Promise<number[]>;
  /** Jumlah penutupan hari yang memberi poin pada hari WIB ini & waktu penutupan berpoin terakhir. */
  mpDayStats(uid: string, wibDay: number): Promise<{ counted: number; lastCountedAt: number | null }>;
  getSettlement(uid: string, settlementId: string): Promise<SettlementRow | null>;
  /** Simpan penutupan hari + tambah poin season secara atomik. false = ID sudah ada (dikirim dua kali). */
  insertSettlement(row: SettlementRow): Promise<boolean>;

  // ---- Toko Dinamis (0.28.0)
  listOffers(): Promise<OfferRow[]>;
  getOffer(id: string): Promise<OfferRow | null>;
  /** Buat penawaran (versi 1, nonaktif) atau ubah yang ada (versi naik, status aktif tetap). */
  saveOffer(o: OfferWrite, now: number): Promise<{ version: number; created: boolean }>;
  /** Nyalakan/matikan. false = penawaran tidak ada. */
  setOfferActive(id: string, active: boolean, now: number): Promise<boolean>;
  /** Hapus penawaran yang BELUM pernah dibeli/dipesan (pembelian lama merujuknya). */
  deleteOffer(id: string): Promise<'deleted' | 'missing' | 'has_purchases'>;
  /** Jumlah pembelian per penawaran untuk satu akun. */
  offerPurchaseCounts(uid: string): Promise<Record<string, number>>;
  /** Pembelian penawaran yang isinya belum masuk dompet akun. */
  uncreditedOfferPurchases(uid: string): Promise<OfferPurchaseRow[]>;
  getOfferPurchase(uid: string, purchaseId: string): Promise<OfferPurchaseRow | null>;
  /** Pembeli penawaran (terbaru dulu). */
  offerPurchases(offerId: string, limit: number): Promise<OfferPurchaseRow[]>;
  offerStats(): Promise<OfferStat[]>;

  // ---- Kotak Surat (0.29.0)
  /** Kirim surat (+ daftar penerima untuk 'uids') dalam satu transaksi. */
  insertMail(m: MailRow, targets: readonly string[]): Promise<void>;
  getMail(id: string): Promise<MailRow | null>;
  /** Surat terbaru dulu (halaman admin). */
  listMail(limit: number): Promise<MailRow[]>;
  /** Tarik surat (hadiah yang sudah diklaim tetap). false = tidak ada / sudah ditarik. */
  revokeMail(id: string, at: number): Promise<boolean>;
  /**
   * Surat yang berlaku untuk akun pada `now`: sudah mulai, belum kedaluwarsa, tidak ditarik, ditujukan ke akun ini
   * ('all' — dengan aturan new_accounts — atau daftar uid), dan tidak dihapus pemain. Terbaru dulu, maks `limit`.
   */
  mailFor(uid: string, now: number, limit: number): Promise<MailRow[]>;
  /** Semua status surat milik akun (termasuk surat sistem). */
  mailStates(uid: string): Promise<MailStateRow[]>;
  /** Tandai dibaca / dihapus (sekali; waktu pertama dipertahankan). */
  markMail(uid: string, mailId: string, field: 'read' | 'deleted', at: number): Promise<void>;
  /** Penerima surat 'uids' (halaman admin). */
  mailTargets(mailId: string, limit: number): Promise<string[]>;
  mailStats(mailIds: readonly string[]): Promise<MailStat[]>;
  /** Waktu akun pertama kali muncul di server (null = akun lama sebelum 0.29.0 / belum pernah). */
  accountCreatedAt(uid: string): Promise<number | null | undefined>;

  // ---- Kode redeem (0.29.0)
  /** Jumlah hitungan jendela rate limit tanpa menambah (untuk "N percobaan gagal"). */
  peekRateLimit(key: string, window: number): Promise<number>;
  /** Simpan kode baru (semua atau tidak sama sekali). false = ada kode yang sudah dipakai. */
  insertRedeemCodes(rows: readonly RedeemCodeRow[]): Promise<boolean>;
  getRedeemCode(code: string): Promise<RedeemCodeRow | null>;
  /** Kode terbaru dulu (halaman admin). */
  listRedeemCodes(limit: number): Promise<RedeemCodeRow[]>;
  /** Jumlah pemakaian per kode. */
  redeemUseCounts(codes: readonly string[]): Promise<{ code: string; uses: number }[]>;
  /** Aktif/nonaktifkan satu kode bersama atau satu batch kode unik. Mengembalikan jumlah kode yang berubah. */
  setRedeemActive(codeOrBatch: string, active: boolean): Promise<number>;
  /** Pemakai satu kode atau satu batch (terbaru dulu). */
  redeemUses(codeOrBatch: string, limit: number): Promise<RedeemUseRow[]>;
  /**
   * Tukar kode secara ATOMIK: periksa kode aktif, masa berlaku, sisa `max_uses`, dan akun belum pernah memakai;
   * bila lolos, catat pemakaian + buat surat pribadi `mail` untuk `uid` dalam satu transaksi.
   */
  redeemCode(uid: string, code: string, mail: MailRow, now: number): Promise<RedeemResult>;
}

/** Surat 'all' berlaku untuk akun? (aturan new_accounts; `created` undefined = akun belum ada di server). */
export function mailReachesAccount(m: Pick<MailRow, 'audience' | 'new_accounts' | 'created_at'>, created: number | null | undefined): boolean {
  if (m.audience !== 'all' || m.new_accounts === 1) return true;
  if (created === null) return true;
  if (created === undefined) return false;
  return created <= m.created_at;
}

export class MemoryRepo implements PaymentRepo {
  readonly orders = new Map<string, OrderRow>();
  readonly ents: EntitlementRow[] = [];
  readonly grantRows: GrantRow[] = [];
  readonly events: { orderId: string; status: string; valid: boolean; at: number; note: string }[] = [];
  readonly accounts = new Map<string, AccountRow>();
  readonly accountOps: AccountOpRow[] = [];
  readonly imports = new Map<string, { uid: string; diamonds: number; at: number }>();
  /** Penulisan dompet yang ditolak karena versi berubah (untuk pengujian). */
  conflicts = 0;
  /** Jalankan sekali sebelum commit berikutnya (meniru perangkat lain menulis bersamaan). */
  beforeCommit: (() => void) | null = null;

  async insertOrder(o: OrderRow): Promise<void> {
    if (this.orders.has(o.order_id)) throw new Error('duplicate order_id');
    if ([...this.orders.values()].some((x) => x.uid === o.uid && x.idem_key === o.idem_key)) throw new Error('duplicate idem_key');
    this.orders.set(o.order_id, { ...o });
  }
  async getOrder(orderId: string): Promise<OrderRow | null> {
    const o = this.orders.get(orderId);
    return o ? { ...o } : null;
  }
  async findByIdem(uid: string, idemKey: string): Promise<OrderRow | null> {
    const o = [...this.orders.values()].find((x) => x.uid === uid && x.idem_key === idemKey);
    return o ? { ...o } : null;
  }
  async listOrders(uid: string, limit: number): Promise<OrderRow[]> {
    return [...this.orders.values()].filter((o) => o.uid === uid).sort((a, b) => b.created_at - a.created_at).slice(0, limit).map((o) => ({ ...o }));
  }
  async setStatus(orderId: string, status: Exclude<OrderStatus, 'paid'>, at: number, gatewayTxId?: string | null): Promise<boolean> {
    const o = this.orders.get(orderId);
    if (!o || o.status === 'paid' || o.status === status) return false;
    o.status = status;
    o.updated_at = at;
    if (gatewayTxId) o.gateway_tx_id = gatewayTxId;
    return true;
  }
  async markPaidAndGrant(order: OrderRow, at: number, grant: PaidGrant, gatewayTxId: string | null): Promise<boolean> {
    const o = this.orders.get(order.order_id);
    if (!o || o.status === 'paid') return false;
    o.status = 'paid';
    o.paid_at = at;
    o.updated_at = at;
    if (gatewayTxId) o.gateway_tx_id = gatewayTxId;
    const pid = grant.entitlementId ?? o.product_id;
    if (grant.entitlement && !this.ents.some((e) => e.uid === o.uid && e.product_id === pid)) {
      this.ents.push({ uid: o.uid, product_id: pid, order_id: o.order_id, granted_at: at });
    }
    if (grant.diamonds && grant.grantId && !this.grantRows.some((g) => g.order_id === o.order_id)) {
      this.grantRows.push({ grant_id: grant.grantId, uid: o.uid, product_id: o.product_id, order_id: o.order_id, diamonds: grant.diamonds, granted_at: at, claimed_at: null, claim_device: null });
    }
    if (grant.offer && o.offer_snapshot && !this.offerBuys.some((p) => p.purchase_id === o.order_id)) {
      const snap = JSON.parse(o.offer_snapshot) as { id: string; version: number; contents: unknown };
      this.offerBuys.push({ purchase_id: o.order_id, uid: o.uid, offer_id: snap.id, offer_version: snap.version, contents: JSON.stringify(snap.contents), price_kind: 'idr', price: o.amount, purchased_at: at, credited_at: null });
    }
    return true;
  }
  async ownsProduct(uid: string, productId: string): Promise<boolean> {
    return this.ents.some((e) => e.uid === uid && e.product_id === productId);
  }
  async entitlements(uid: string): Promise<EntitlementRow[]> {
    return this.ents.filter((e) => e.uid === uid).map((e) => ({ ...e }));
  }
  async grants(uid: string): Promise<GrantRow[]> {
    return this.grantRows.filter((g) => g.uid === uid).map((g) => ({ ...g }));
  }
  async claimGrant(grantId: string, uid: string, device: string, at: number): Promise<'ok' | 'claimed' | 'missing'> {
    const g = this.grantRows.find((x) => x.grant_id === grantId && x.uid === uid);
    if (!g) return 'missing';
    if (g.claimed_at !== null) return 'claimed';
    g.claimed_at = at;
    g.claim_device = device;
    return 'ok';
  }
  async logEvent(e: { orderId: string; status: string; valid: boolean; at: number; note: string }): Promise<void> {
    this.events.push(e);
  }
  async findOpenOrder(uid: string, productId: string, now: number): Promise<OrderRow | null> {
    const o = [...this.orders.values()].filter((x) => x.uid === uid && x.product_id === productId && x.status === 'pending' && x.expires_at > now).sort((a, b) => b.created_at - a.created_at)[0];
    return o ? { ...o } : null;
  }
  async loadAccount(uid: string): Promise<AccountRow | null> {
    const a = this.accounts.get(uid);
    return a ? { ...a } : null;
  }
  async uncreditedGrants(uid: string): Promise<GrantRow[]> {
    return this.grantRows.filter((g) => g.uid === uid && !g.account_credited_at).map((g) => ({ ...g }));
  }
  async getAccountOp(uid: string, idemKey: string): Promise<AccountOpRow | null> {
    const o = this.accountOps.find((x) => x.uid === uid && x.idem_key === idemKey);
    return o ? { ...o } : null;
  }
  async guestImportOf(deviceId: string): Promise<string | null> {
    return this.imports.get(deviceId)?.uid ?? null;
  }
  async commitAccount(c: AccountCommit): Promise<boolean> {
    const hook = this.beforeCommit;
    this.beforeCommit = null;
    hook?.();
    const cur = this.accounts.get(c.uid);
    if ((c.prevVersion === null && cur) || (c.prevVersion !== null && cur?.version !== c.prevVersion)) {
      this.conflicts++;
      return false;
    }
    if (c.op && this.accountOps.some((x) => x.uid === c.uid && x.idem_key === c.op!.idem_key)) {
      this.conflicts++;
      return false;
    }
    if (c.guestImport && this.imports.has(c.guestImport.deviceId)) {
      this.conflicts++;
      return false;
    }
    if (c.mpClaim && this.claims.some((x) => x.uid === c.uid && x.season === c.mpClaim!.season && x.level === c.mpClaim!.level && x.track === c.mpClaim!.track)) {
      this.conflicts++;
      return false;
    }
    if (c.mailClaim && this.mailStateRows.some((r) => r.uid === c.uid && r.mail_id === c.mailClaim && r.claimed_at !== null)) {
      this.conflicts++;
      return false;
    }
    const buy = c.offerPurchase;
    if (buy && (this.offerBuys.some((p) => p.purchase_id === buy.purchaseId) || (buy.limit !== null && this.offerBuys.filter((p) => p.uid === c.uid && p.offer_id === buy.offerId).length >= buy.limit))) {
      this.conflicts++;
      return false;
    }
    if (buy) this.offerBuys.push({ purchase_id: buy.purchaseId, uid: c.uid, offer_id: buy.offerId, offer_version: buy.offerVersion, contents: buy.contents, price_kind: 'diamonds', price: buy.price, purchased_at: c.at, credited_at: c.at });
    if (c.offerCredit) {
      const p = this.offerBuys.find((x) => x.purchase_id === c.offerCredit && x.uid === c.uid && x.credited_at === null);
      if (p) p.credited_at = c.at;
    }
    for (const e of c.offerEntitlements ?? []) {
      if (!this.ents.some((x) => x.uid === c.uid && x.product_id === e.productId)) this.ents.push({ uid: c.uid, product_id: e.productId, order_id: e.ref, granted_at: c.at });
    }
    if (c.mpClaim) this.claims.push({ uid: c.uid, season: c.mpClaim.season, level: c.mpClaim.level, track: c.mpClaim.track, at: c.at });
    if (c.rewardEntitlement && !this.ents.some((e) => e.uid === c.uid && e.product_id === c.rewardEntitlement!.productId)) {
      this.ents.push({ uid: c.uid, product_id: c.rewardEntitlement.productId, order_id: c.rewardEntitlement.ref, granted_at: c.at });
    }
    if (c.mailClaim) this.stateRow(c.uid, c.mailClaim).claimed_at = c.at;
    if (!cur && !this.accountCreated.has(c.uid)) this.accountCreated.set(c.uid, c.at);
    this.accounts.set(c.uid, { uid: c.uid, state: c.state, version: (cur?.version ?? 0) + 1, updated_at: c.at });
    if (c.op) this.accountOps.push({ ...c.op });
    for (const id of c.creditedGrants) {
      const g = this.grantRows.find((x) => x.grant_id === id && x.uid === c.uid && !x.account_credited_at);
      if (g) g.account_credited_at = c.at;
    }
    if (c.refundKey) {
      const o = this.accountOps.find((x) => x.uid === c.uid && x.idem_key === c.refundKey && x.refunded_at === null);
      if (o) o.refunded_at = c.at;
    }
    if (c.guestImport) this.imports.set(c.guestImport.deviceId, { uid: c.uid, diamonds: c.guestImport.diamonds, at: c.at });
    return true;
  }
  readonly rate = new Map<string, number>();
  readonly deletions = new Map<string, number>();
  readonly seasons = new Map<number, { config_version: string }>();
  readonly progress = new Map<string, number>();
  readonly settlements: SettlementRow[] = [];
  readonly claims: { uid: string; season: number; level: number; track: string; at: number }[] = [];
  async ensureSeason(row: { season: number; config_version: string }): Promise<void> {
    if (!this.seasons.has(row.season)) this.seasons.set(row.season, { config_version: row.config_version });
  }
  async mpPoints(uid: string, season: number): Promise<number> {
    return this.progress.get(`${uid}@${season}`) ?? 0;
  }
  async mpClaims(uid: string, season: number): Promise<{ level: number; track: string }[]> {
    return this.claims.filter((c) => c.uid === uid && c.season === season).map((c) => ({ level: c.level, track: c.track }));
  }
  async mpClaimSeasons(uid: string, level: number, track: string): Promise<number[]> {
    return this.claims.filter((c) => c.uid === uid && c.level === level && c.track === track).map((c) => c.season);
  }
  async mpDayStats(uid: string, wibDay: number): Promise<{ counted: number; lastCountedAt: number | null }> {
    const rows = this.settlements.filter((r) => r.uid === uid && r.points > 0);
    return { counted: rows.filter((r) => r.wib_day === wibDay).length, lastCountedAt: rows.length ? Math.max(...rows.map((r) => r.at)) : null };
  }
  async getSettlement(uid: string, settlementId: string): Promise<SettlementRow | null> {
    const r = this.settlements.find((x) => x.uid === uid && x.settlement_id === settlementId);
    return r ? { ...r } : null;
  }
  async insertSettlement(row: SettlementRow): Promise<boolean> {
    if (this.settlements.some((x) => x.uid === row.uid && x.settlement_id === row.settlement_id)) return false;
    this.settlements.push({ ...row });
    const k = `${row.uid}@${row.season}`;
    if (row.points > 0) this.progress.set(k, (this.progress.get(k) ?? 0) + row.points);
    return true;
  }
  // ---- Toko Dinamis (0.28.0)
  readonly offers = new Map<string, OfferRow>();
  readonly offerBuys: OfferPurchaseRow[] = [];
  async listOffers(): Promise<OfferRow[]> {
    return [...this.offers.values()].sort((a, b) => a.sort - b.sort || a.id.localeCompare(b.id)).map((o) => ({ ...o }));
  }
  async getOffer(id: string): Promise<OfferRow | null> {
    const o = this.offers.get(id);
    return o ? { ...o } : null;
  }
  async saveOffer(o: OfferWrite, now: number): Promise<{ version: number; created: boolean }> {
    const cur = this.offers.get(o.id);
    const row: OfferRow = { ...o, active: cur?.active ?? 0, version: (cur?.version ?? 0) + 1, created_at: cur?.created_at ?? now, updated_at: now };
    this.offers.set(o.id, row);
    return { version: row.version, created: !cur };
  }
  async setOfferActive(id: string, active: boolean, now: number): Promise<boolean> {
    const o = this.offers.get(id);
    if (!o) return false;
    o.active = active ? 1 : 0;
    o.updated_at = now;
    return true;
  }
  async deleteOffer(id: string): Promise<'deleted' | 'missing' | 'has_purchases'> {
    if (!this.offers.has(id)) return 'missing';
    if (this.offerBuys.some((p) => p.offer_id === id) || [...this.orders.values()].some((x) => x.product_id === `offer:${id}`)) return 'has_purchases';
    this.offers.delete(id);
    return 'deleted';
  }
  async offerPurchaseCounts(uid: string): Promise<Record<string, number>> {
    const out: Record<string, number> = {};
    for (const p of this.offerBuys) if (p.uid === uid) out[p.offer_id] = (out[p.offer_id] ?? 0) + 1;
    return out;
  }
  async uncreditedOfferPurchases(uid: string): Promise<OfferPurchaseRow[]> {
    return this.offerBuys.filter((p) => p.uid === uid && p.credited_at === null).sort((a, b) => a.purchased_at - b.purchased_at).map((p) => ({ ...p }));
  }
  async getOfferPurchase(uid: string, purchaseId: string): Promise<OfferPurchaseRow | null> {
    const p = this.offerBuys.find((x) => x.uid === uid && x.purchase_id === purchaseId);
    return p ? { ...p } : null;
  }
  async offerPurchases(offerId: string, limit: number): Promise<OfferPurchaseRow[]> {
    return this.offerBuys.filter((p) => p.offer_id === offerId).sort((a, b) => b.purchased_at - a.purchased_at).slice(0, limit).map((p) => ({ ...p }));
  }
  async offerStats(): Promise<OfferStat[]> {
    const by = new Map<string, OfferStat & { uids: Set<string> }>();
    for (const p of this.offerBuys) {
      const s = by.get(p.offer_id) ?? { offer_id: p.offer_id, sold: 0, revenue: 0, buyers: 0, uids: new Set<string>() };
      s.sold++;
      s.revenue += p.price;
      s.uids.add(p.uid);
      s.buyers = s.uids.size;
      by.set(p.offer_id, s);
    }
    return [...by.values()].map(({ uids: _u, ...s }) => s);
  }

  // ---- Kotak Surat (0.29.0)
  readonly mails = new Map<string, MailRow>();
  readonly mailTargetRows: { mail_id: string; uid: string }[] = [];
  readonly mailStateRows: MailStateRow[] = [];
  readonly accountCreated = new Map<string, number | null>();
  async insertMail(m: MailRow, targets: readonly string[]): Promise<void> {
    if (this.mails.has(m.id)) throw new Error('duplicate mail id');
    this.mails.set(m.id, { ...m });
    for (const uid of new Set(targets)) this.mailTargetRows.push({ mail_id: m.id, uid });
  }
  async getMail(id: string): Promise<MailRow | null> {
    const m = this.mails.get(id);
    return m ? { ...m } : null;
  }
  async listMail(limit: number): Promise<MailRow[]> {
    return [...this.mails.values()].sort((a, b) => b.created_at - a.created_at).slice(0, limit).map((m) => ({ ...m }));
  }
  async revokeMail(id: string, at: number): Promise<boolean> {
    const m = this.mails.get(id);
    if (!m || m.revoked_at !== null) return false;
    m.revoked_at = at;
    return true;
  }
  async mailFor(uid: string, now: number, limit: number): Promise<MailRow[]> {
    const created = this.accountCreated.has(uid) ? this.accountCreated.get(uid) : this.accounts.has(uid) ? null : undefined;
    const deleted = new Set(this.mailStateRows.filter((r) => r.uid === uid && r.deleted_at !== null).map((r) => r.mail_id));
    return [...this.mails.values()]
      .filter((m) => m.starts_at <= now && m.revoked_at === null && (m.expires_at === null || m.expires_at > now) && !deleted.has(m.id))
      .filter((m) => (m.audience === 'all' ? mailReachesAccount(m, created) : this.mailTargetRows.some((t) => t.mail_id === m.id && t.uid === uid)))
      .sort((a, b) => b.created_at - a.created_at)
      .slice(0, limit)
      .map((m) => ({ ...m }));
  }
  async mailStates(uid: string): Promise<MailStateRow[]> {
    return this.mailStateRows.filter((r) => r.uid === uid).map((r) => ({ ...r }));
  }
  private stateRow(uid: string, mailId: string): MailStateRow {
    let r = this.mailStateRows.find((x) => x.uid === uid && x.mail_id === mailId);
    if (!r) {
      r = { mail_id: mailId, uid, read_at: null, claimed_at: null, deleted_at: null };
      this.mailStateRows.push(r);
    }
    return r;
  }
  async markMail(uid: string, mailId: string, field: 'read' | 'deleted', at: number): Promise<void> {
    const r = this.stateRow(uid, mailId);
    if (field === 'read') r.read_at ??= at;
    else r.deleted_at ??= at;
  }
  async mailTargets(mailId: string, limit: number): Promise<string[]> {
    return this.mailTargetRows.filter((t) => t.mail_id === mailId).slice(0, limit).map((t) => t.uid);
  }
  async mailStats(mailIds: readonly string[]): Promise<MailStat[]> {
    return mailIds.map((id) => {
      const rows = this.mailStateRows.filter((r) => r.mail_id === id);
      const m = this.mails.get(id);
      return {
        mail_id: id,
        targets: m?.audience === 'uids' ? this.mailTargetRows.filter((t) => t.mail_id === id).length : null,
        read: rows.filter((r) => r.read_at !== null).length,
        claimed: rows.filter((r) => r.claimed_at !== null).length,
      };
    });
  }
  async accountCreatedAt(uid: string): Promise<number | null | undefined> {
    if (this.accountCreated.has(uid)) return this.accountCreated.get(uid);
    return this.accounts.has(uid) ? null : undefined;
  }

  async hitRateLimit(key: string, window: number): Promise<number> {
    const k = `${key}@${window}`;
    const n = (this.rate.get(k) ?? 0) + 1;
    this.rate.set(k, n);
    return n;
  }
  // ---- Kode redeem (0.29.0)
  readonly redeemCodes = new Map<string, RedeemCodeRow>();
  readonly redeemUseRows: RedeemUseRow[] = [];

  async peekRateLimit(key: string, window: number): Promise<number> {
    return this.rate.get(`${key}@${window}`) ?? 0;
  }
  async insertRedeemCodes(rows: readonly RedeemCodeRow[]): Promise<boolean> {
    if (rows.some((r) => this.redeemCodes.has(r.code)) || new Set(rows.map((r) => r.code)).size !== rows.length) return false;
    for (const r of rows) this.redeemCodes.set(r.code, { ...r });
    return true;
  }
  async getRedeemCode(code: string): Promise<RedeemCodeRow | null> {
    const r = this.redeemCodes.get(code);
    return r ? { ...r } : null;
  }
  async listRedeemCodes(limit: number): Promise<RedeemCodeRow[]> {
    return [...this.redeemCodes.values()].sort((a, b) => b.created_at - a.created_at || a.code.localeCompare(b.code)).slice(0, limit).map((r) => ({ ...r }));
  }
  async redeemUseCounts(codes: readonly string[]): Promise<{ code: string; uses: number }[]> {
    return codes.map((code) => ({ code, uses: this.redeemUseRows.filter((u) => u.code === code).length }));
  }
  async setRedeemActive(codeOrBatch: string, active: boolean): Promise<number> {
    let n = 0;
    for (const r of this.redeemCodes.values()) {
      if ((r.code === codeOrBatch || r.batch_id === codeOrBatch) && r.active !== (active ? 1 : 0)) {
        r.active = active ? 1 : 0;
        n++;
      }
    }
    return n;
  }
  async redeemUses(codeOrBatch: string, limit: number): Promise<RedeemUseRow[]> {
    const codes = new Set([...this.redeemCodes.values()].filter((r) => r.code === codeOrBatch || r.batch_id === codeOrBatch).map((r) => r.code));
    return this.redeemUseRows.filter((u) => codes.has(u.code)).sort((a, b) => b.used_at - a.used_at).slice(0, limit).map((u) => ({ ...u }));
  }
  async redeemCode(uid: string, code: string, mail: MailRow, now: number): Promise<RedeemResult> {
    const c = this.redeemCodes.get(code);
    if (this.redeemUseRows.some((u) => u.code === code && u.uid === uid)) return 'used';
    if (!c || c.active !== 1 || (c.starts_at !== null && c.starts_at > now) || (c.expires_at !== null && c.expires_at <= now)) return 'invalid';
    if (c.max_uses !== null && this.redeemUseRows.filter((u) => u.code === code).length >= c.max_uses) return 'invalid';
    this.redeemUseRows.push({ code, uid, used_at: now, mail_id: mail.id });
    await this.insertMail(mail, [uid]);
    return 'ok';
  }

  async deleteAccountData(uid: string, at: number): Promise<void> {
    this.accounts.delete(uid);
    for (let i = this.accountOps.length - 1; i >= 0; i--) if (this.accountOps[i]!.uid === uid) this.accountOps.splice(i, 1);
    for (let i = this.ents.length - 1; i >= 0; i--) if (this.ents[i]!.uid === uid) this.ents.splice(i, 1);
    for (const k of [...this.progress.keys()]) if (k.startsWith(`${uid}@`)) this.progress.delete(k);
    for (let i = this.settlements.length - 1; i >= 0; i--) if (this.settlements[i]!.uid === uid) this.settlements.splice(i, 1);
    for (let i = this.claims.length - 1; i >= 0; i--) if (this.claims[i]!.uid === uid) this.claims.splice(i, 1);
    // Kotak Surat: status surat, target, dan surat pribadi (hanya untuk akun ini).
    for (let i = this.mailStateRows.length - 1; i >= 0; i--) if (this.mailStateRows[i]!.uid === uid) this.mailStateRows.splice(i, 1);
    const mine = this.mailTargetRows.filter((t) => t.uid === uid).map((t) => t.mail_id);
    for (let i = this.mailTargetRows.length - 1; i >= 0; i--) if (this.mailTargetRows[i]!.uid === uid) this.mailTargetRows.splice(i, 1);
    for (const id of mine) if (this.mails.get(id)?.audience === 'uids' && !this.mailTargetRows.some((t) => t.mail_id === id)) this.mails.delete(id);
    this.accountCreated.delete(uid);
    // Kode redeem: pemakaian dianonimkan (tetap dihitung untuk batas max_uses).
    for (const u of this.redeemUseRows) if (u.uid === uid) u.uid = `deleted:${u.mail_id}`;
    this.deletions.set(uid, at);
  }
}

// ---------------------------------------------------------------- D1 (Cloudflare)

/** Bagian API D1 yang dipakai (tanpa bergantung pada paket @cloudflare/workers-types). */
export interface D1Stmt {
  bind(...values: unknown[]): D1Stmt;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}
export interface D1Like {
  prepare(sql: string): D1Stmt;
  batch(stmts: D1Stmt[]): Promise<{ meta: { changes: number } }[]>;
}

export class D1Repo implements PaymentRepo {
  constructor(private readonly db: D1Like) {}

  async insertOrder(o: OrderRow): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO payment_orders (order_id, uid, product_id, amount, status, mode, idem_key, qr_string, qr_url, gateway_tx_id, created_at, expires_at, paid_at, updated_at, offer_snapshot)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(o.order_id, o.uid, o.product_id, o.amount, o.status, o.mode, o.idem_key, o.qr_string, o.qr_url, o.gateway_tx_id, o.created_at, o.expires_at, o.paid_at, o.updated_at, o.offer_snapshot ?? null)
      .run();
  }
  getOrder(orderId: string): Promise<OrderRow | null> {
    return this.db.prepare('SELECT * FROM payment_orders WHERE order_id = ?').bind(orderId).first<OrderRow>();
  }
  findByIdem(uid: string, idemKey: string): Promise<OrderRow | null> {
    return this.db.prepare('SELECT * FROM payment_orders WHERE uid = ? AND idem_key = ?').bind(uid, idemKey).first<OrderRow>();
  }
  async listOrders(uid: string, limit: number): Promise<OrderRow[]> {
    return (await this.db.prepare('SELECT * FROM payment_orders WHERE uid = ? ORDER BY created_at DESC LIMIT ?').bind(uid, limit).all<OrderRow>()).results;
  }
  async setStatus(orderId: string, status: Exclude<OrderStatus, 'paid'>, at: number, gatewayTxId?: string | null): Promise<boolean> {
    const r = await this.db
      .prepare("UPDATE payment_orders SET status = ?, updated_at = ?, gateway_tx_id = COALESCE(?, gateway_tx_id) WHERE order_id = ? AND status != 'paid' AND status != ?")
      .bind(status, at, gatewayTxId ?? null, orderId, status)
      .run();
    return r.meta.changes > 0;
  }
  async markPaidAndGrant(order: OrderRow, at: number, grant: PaidGrant, gatewayTxId: string | null): Promise<boolean> {
    // Satu batch = satu transaksi D1. Pernyataan pemberian hanya berlaku jika pesanan baru saja berubah
    // menjadi lunas (paid_at = at), jadi webhook duplikat tidak memberi produk lagi.
    const stmts: D1Stmt[] = [
      this.db
        .prepare("UPDATE payment_orders SET status = 'paid', paid_at = ?, updated_at = ?, gateway_tx_id = COALESCE(?, gateway_tx_id) WHERE order_id = ? AND status != 'paid'")
        .bind(at, at, gatewayTxId, order.order_id),
    ];
    if (grant.entitlement) {
      stmts.push(
        this.db
          .prepare("INSERT OR IGNORE INTO entitlements (uid, product_id, order_id, granted_at) SELECT uid, COALESCE(?, product_id), order_id, ? FROM payment_orders WHERE order_id = ? AND status = 'paid' AND paid_at = ?")
          .bind(grant.entitlementId ?? null, at, order.order_id, at),
      );
    }
    if (grant.diamonds && grant.grantId) {
      stmts.push(
        this.db
          .prepare("INSERT OR IGNORE INTO diamond_grants (grant_id, uid, product_id, order_id, diamonds, granted_at) SELECT ?, uid, product_id, order_id, ?, ? FROM payment_orders WHERE order_id = ? AND status = 'paid' AND paid_at = ?")
          .bind(grant.grantId, grant.diamonds, at, order.order_id, at),
      );
    }
    if (grant.offer) {
      // Pembelian penawaran dicatat dari SNAPSHOT pesanan (isi & harga saat pesanan dibuat), bukan isi terbaru.
      stmts.push(
        this.db
          .prepare(
            `INSERT OR IGNORE INTO offer_purchases (purchase_id, uid, offer_id, offer_version, contents, price_kind, price, purchased_at, credited_at)
             SELECT order_id, uid, json_extract(offer_snapshot, '$.id'), json_extract(offer_snapshot, '$.version'), json_extract(offer_snapshot, '$.contents'), 'idr', amount, ?, NULL
             FROM payment_orders WHERE order_id = ? AND status = 'paid' AND paid_at = ? AND offer_snapshot IS NOT NULL`,
          )
          .bind(at, order.order_id, at),
      );
    }
    const res = await this.db.batch(stmts);
    return (res[0]?.meta.changes ?? 0) > 0;
  }
  async ownsProduct(uid: string, productId: string): Promise<boolean> {
    return (await this.db.prepare('SELECT 1 AS x FROM entitlements WHERE uid = ? AND product_id = ?').bind(uid, productId).first()) !== null;
  }
  async entitlements(uid: string): Promise<EntitlementRow[]> {
    return (await this.db.prepare('SELECT * FROM entitlements WHERE uid = ?').bind(uid).all<EntitlementRow>()).results;
  }
  async grants(uid: string): Promise<GrantRow[]> {
    return (await this.db.prepare('SELECT * FROM diamond_grants WHERE uid = ? ORDER BY granted_at').bind(uid).all<GrantRow>()).results;
  }
  async claimGrant(grantId: string, uid: string, device: string, at: number): Promise<'ok' | 'claimed' | 'missing'> {
    const r = await this.db.prepare('UPDATE diamond_grants SET claimed_at = ?, claim_device = ? WHERE grant_id = ? AND uid = ? AND claimed_at IS NULL').bind(at, device, grantId, uid).run();
    if (r.meta.changes > 0) return 'ok';
    const exists = await this.db.prepare('SELECT 1 AS x FROM diamond_grants WHERE grant_id = ? AND uid = ?').bind(grantId, uid).first();
    return exists ? 'claimed' : 'missing';
  }
  async logEvent(e: { orderId: string; status: string; valid: boolean; at: number; note: string }): Promise<void> {
    await this.db.prepare('INSERT INTO payment_events (order_id, status, valid, received_at, note) VALUES (?, ?, ?, ?, ?)').bind(e.orderId, e.status, e.valid ? 1 : 0, e.at, e.note.slice(0, 500)).run();
  }  async findOpenOrder(uid: string, productId: string, now: number): Promise<OrderRow | null> {
    return this.db
      .prepare("SELECT * FROM payment_orders WHERE uid = ? AND product_id = ? AND status = 'pending' AND expires_at > ? ORDER BY created_at DESC LIMIT 1")
      .bind(uid, productId, now)
      .first<OrderRow>();
  }
  loadAccount(uid: string): Promise<AccountRow | null> {
    return this.db.prepare('SELECT uid, state, version, updated_at FROM premium_accounts WHERE uid = ?').bind(uid).first<AccountRow>();
  }
  async uncreditedGrants(uid: string): Promise<GrantRow[]> {
    return (await this.db.prepare('SELECT * FROM diamond_grants WHERE uid = ? AND account_credited_at IS NULL ORDER BY granted_at').bind(uid).all<GrantRow>()).results;
  }
  getAccountOp(uid: string, idemKey: string): Promise<AccountOpRow | null> {
    return this.db.prepare('SELECT * FROM account_ops WHERE uid = ? AND idem_key = ?').bind(uid, idemKey).first<AccountOpRow>();
  }
  async guestImportOf(deviceId: string): Promise<string | null> {
    return (await this.db.prepare('SELECT uid FROM guest_imports WHERE device_id = ?').bind(deviceId).first<{ uid: string }>())?.uid ?? null;
  }
  async commitAccount(c: AccountCommit): Promise<boolean> {
    // Satu batch = satu transaksi D1. Pernyataan pertama menulis dompet HANYA jika versinya masih sama, dan
    // memasang `stamp` acak. Pernyataan berikutnya hanya berlaku jika stamp itu ada, jadi kalau dompet ditulis
    // perangkat lain lebih dulu, tidak ada satu pun yang berubah dan pemanggil mengulang dari awal.
    const stamp = crypto.randomUUID();
    const mine = 'EXISTS (SELECT 1 FROM premium_accounts WHERE uid = ? AND stamp = ?)';
    const stmts: D1Stmt[] = [
      c.prevVersion === null
        ? this.db.prepare('INSERT INTO premium_accounts (uid, state, version, stamp, updated_at, created_at) VALUES (?, ?, 1, ?, ?, ?) ON CONFLICT(uid) DO NOTHING').bind(c.uid, c.state, stamp, c.at, c.at)
        : this.db.prepare('UPDATE premium_accounts SET state = ?, version = version + 1, stamp = ?, updated_at = ? WHERE uid = ? AND version = ?').bind(c.state, stamp, c.at, c.uid, c.prevVersion),
    ];
    if (c.op) {
      stmts.push(
        this.db
          .prepare(`INSERT INTO account_ops (uid, idem_key, op, outcome, at, refunded_at) SELECT ?, ?, ?, ?, ?, NULL WHERE ${mine}`)
          .bind(c.op.uid, c.op.idem_key, c.op.op, c.op.outcome, c.op.at, c.uid, stamp),
      );
    }
    for (const id of c.creditedGrants) {
      stmts.push(this.db.prepare(`UPDATE diamond_grants SET account_credited_at = ? WHERE grant_id = ? AND uid = ? AND account_credited_at IS NULL AND ${mine}`).bind(c.at, id, c.uid, c.uid, stamp));
    }
    if (c.refundKey) {
      stmts.push(this.db.prepare(`UPDATE account_ops SET refunded_at = ? WHERE uid = ? AND idem_key = ? AND refunded_at IS NULL AND ${mine}`).bind(c.at, c.uid, c.refundKey, c.uid, stamp));
    }
    if (c.guestImport) {
      stmts.push(this.db.prepare(`INSERT INTO guest_imports (device_id, uid, diamonds, at) SELECT ?, ?, ?, ? WHERE ${mine}`).bind(c.guestImport.deviceId, c.uid, c.guestImport.diamonds, c.at, c.uid, stamp));
    }
    if (c.mpClaim) {
      // Kunci utama (uid, season, level, track): klaim ganda membatalkan SELURUH batch (dompet tidak berubah).
      stmts.push(
        this.db
          .prepare(`INSERT INTO mp_claims (uid, season, level, track, idem_key, at) SELECT ?, ?, ?, ?, ?, ? WHERE ${mine}`)
          .bind(c.uid, c.mpClaim.season, c.mpClaim.level, c.mpClaim.track, c.mpClaim.idemKey, c.at, c.uid, stamp),
      );
    }
    if (c.rewardEntitlement) {
      stmts.push(
        this.db
          .prepare(`INSERT OR IGNORE INTO entitlements (uid, product_id, order_id, granted_at) SELECT ?, ?, ?, ? WHERE ${mine}`)
          .bind(c.uid, c.rewardEntitlement.productId, c.rewardEntitlement.ref, c.at, c.uid, stamp),
      );
    }
    for (const e of c.offerEntitlements ?? []) {
      stmts.push(this.db.prepare(`INSERT OR IGNORE INTO entitlements (uid, product_id, order_id, granted_at) SELECT ?, ?, ?, ? WHERE ${mine}`).bind(c.uid, e.productId, e.ref, c.at, c.uid, stamp));
    }
    if (c.offerPurchase) {
      // Batas per akun dijaga database: bila pembelian sudah mencapai batas, uid diisi NULL → NOT NULL gagal →
      // SELURUH batch dibatalkan (diamond tidak terpotong). Pemanggil mengulang dan melihat batasnya habis.
      const b = c.offerPurchase;
      stmts.push(
        this.db
          .prepare(
            `INSERT INTO offer_purchases (purchase_id, uid, offer_id, offer_version, contents, price_kind, price, purchased_at, credited_at)
             SELECT ?, CASE WHEN ? IS NULL OR (SELECT COUNT(*) FROM offer_purchases WHERE uid = ? AND offer_id = ?) < ? THEN ? ELSE NULL END, ?, ?, ?, 'diamonds', ?, ?, ? WHERE ${mine}`,
          )
          .bind(b.purchaseId, b.limit, c.uid, b.offerId, b.limit, c.uid, b.offerId, b.offerVersion, b.contents, b.price, c.at, c.at, c.uid, stamp),
      );
    }
    if (c.offerCredit) {
      stmts.push(this.db.prepare(`UPDATE offer_purchases SET credited_at = ? WHERE purchase_id = ? AND uid = ? AND credited_at IS NULL AND ${mine}`).bind(c.at, c.offerCredit, c.uid, c.uid, stamp));
    }
    if (c.mailClaim) {
      // Sudah pernah diklaim → uid diisi NULL → NOT NULL gagal → SELURUH batch dibatalkan (hadiah tidak dobel).
      stmts.push(
        this.db
          .prepare(
            `INSERT INTO mail_state (mail_id, uid, claimed_at, stamp)
             SELECT ?, CASE WHEN EXISTS (SELECT 1 FROM mail_state WHERE mail_id = ? AND uid = ? AND claimed_at IS NOT NULL) THEN NULL ELSE ? END, ?, ? WHERE ${mine}
             ON CONFLICT(mail_id, uid) DO UPDATE SET claimed_at = excluded.claimed_at, stamp = excluded.stamp`,
          )
          .bind(c.mailClaim, c.mailClaim, c.uid, c.uid, c.at, stamp, c.uid, stamp),
      );
    }
    try {
      const res = await this.db.batch(stmts);
      return (res[0]?.meta.changes ?? 0) > 0;
    } catch (e) {
      // Kunci unik bentrok (permintaan sama dikirim bersamaan): seluruh batch dibatalkan D1 → ulangi.
      if (String(e).includes('UNIQUE') || String(e).includes('constraint')) return false;
      throw e;
    }
  }

  async hitRateLimit(key: string, window: number): Promise<number> {
    const row = await this.db
      .prepare('INSERT INTO rate_limits (key, win, count) VALUES (?, ?, 1) ON CONFLICT(key, win) DO UPDATE SET count = count + 1 RETURNING count')
      .bind(key, window)
      .first<{ count: number }>();
    // Bersihkan jendela lama sesekali (±1% permintaan) supaya tabel tidak tumbuh terus.
    if (Math.random() < 0.01) await this.db.prepare('DELETE FROM rate_limits WHERE win < ?').bind(window - 5).run();
    return row?.count ?? 1;
  }
  // ---- Kode redeem (0.29.0)
  async peekRateLimit(key: string, window: number): Promise<number> {
    const row = await this.db.prepare('SELECT count FROM rate_limits WHERE key = ? AND win = ?').bind(key, window).first<{ count: number }>();
    return row?.count ?? 0;
  }
  async insertRedeemCodes(rows: readonly RedeemCodeRow[]): Promise<boolean> {
    if (!rows.length) return true;
    const stmts = rows.map((r) =>
      this.db
        .prepare('INSERT INTO redeem_codes (code, batch_id, kind, contents, title, max_uses, starts_at, expires_at, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(r.code, r.batch_id, r.kind, r.contents, r.title, r.max_uses, r.starts_at, r.expires_at, r.active, r.created_at),
    );
    try {
      await this.db.batch(stmts);
      return true;
    } catch (e) {
      if (String(e).includes('UNIQUE')) return false;
      throw e;
    }
  }
  getRedeemCode(code: string): Promise<RedeemCodeRow | null> {
    return this.db.prepare('SELECT * FROM redeem_codes WHERE code = ?').bind(code).first<RedeemCodeRow>();
  }
  async listRedeemCodes(limit: number): Promise<RedeemCodeRow[]> {
    return (await this.db.prepare('SELECT * FROM redeem_codes ORDER BY created_at DESC, code ASC LIMIT ?').bind(limit).all<RedeemCodeRow>()).results;
  }
  async redeemUseCounts(codes: readonly string[]): Promise<{ code: string; uses: number }[]> {
    const out: { code: string; uses: number }[] = [];
    for (let i = 0; i < codes.length; i += 90) {
      const part = codes.slice(i, i + 90);
      const rows = (await this.db.prepare(`SELECT code, COUNT(*) AS uses FROM redeem_uses WHERE code IN (${part.map(() => '?').join(',')}) GROUP BY code`).bind(...part).all<{ code: string; uses: number }>()).results;
      const m = new Map(rows.map((r) => [r.code, r.uses]));
      for (const code of part) out.push({ code, uses: m.get(code) ?? 0 });
    }
    return out;
  }
  async setRedeemActive(codeOrBatch: string, active: boolean): Promise<number> {
    const a = active ? 1 : 0;
    const r = await this.db.prepare('UPDATE redeem_codes SET active = ? WHERE (code = ? OR batch_id = ?) AND active != ?').bind(a, codeOrBatch, codeOrBatch, a).run();
    return r.meta.changes;
  }
  async redeemUses(codeOrBatch: string, limit: number): Promise<RedeemUseRow[]> {
    return (
      await this.db
        .prepare('SELECT u.* FROM redeem_uses u JOIN redeem_codes c ON c.code = u.code WHERE c.code = ? OR c.batch_id = ? ORDER BY u.used_at DESC LIMIT ?')
        .bind(codeOrBatch, codeOrBatch, limit)
        .all<RedeemUseRow>()
    ).results;
  }
  async redeemCode(uid: string, code: string, mail: MailRow, now: number): Promise<RedeemResult> {
    // Satu batch = satu transaksi: hitungan max_uses & PK (code, uid) diperiksa di dalam transaksi yang sama.
    // Surat & targetnya hanya dibuat bila baris pemakaian DENGAN id surat ini benar-benar masuk.
    const used = 'EXISTS (SELECT 1 FROM redeem_uses WHERE code = ? AND uid = ? AND mail_id = ?)';
    const res = await this.db.batch([
      this.db
        .prepare(
          `INSERT OR IGNORE INTO redeem_uses (code, uid, used_at, mail_id)
           SELECT c.code, ?, ?, ? FROM redeem_codes c
           WHERE c.code = ? AND c.active = 1
             AND (c.starts_at IS NULL OR c.starts_at <= ?) AND (c.expires_at IS NULL OR c.expires_at > ?)
             AND (c.max_uses IS NULL OR (SELECT COUNT(*) FROM redeem_uses u WHERE u.code = c.code) < c.max_uses)`,
        )
        .bind(uid, now, mail.id, code, now, now),
      this.db
        .prepare(`INSERT INTO mail (id, audience, title, body, contents, starts_at, expires_at, new_accounts, created_at, revoked_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${used}`)
        .bind(mail.id, mail.audience, mail.title, mail.body, mail.contents, mail.starts_at, mail.expires_at, mail.new_accounts, mail.created_at, mail.revoked_at, code, uid, mail.id),
      this.db.prepare(`INSERT OR IGNORE INTO mail_targets (mail_id, uid) SELECT ?, ? WHERE ${used}`).bind(mail.id, uid, code, uid, mail.id),
    ]);
    if ((res[0]?.meta.changes ?? 0) > 0) return 'ok';
    const prior = await this.db.prepare('SELECT 1 AS x FROM redeem_uses WHERE code = ? AND uid = ?').bind(code, uid).first<{ x: number }>();
    return prior ? 'used' : 'invalid';
  }

  async deleteAccountData(uid: string, at: number): Promise<void> {
    await this.db.batch([
      this.db.prepare('DELETE FROM premium_accounts WHERE uid = ?').bind(uid),
      this.db.prepare('DELETE FROM account_ops WHERE uid = ?').bind(uid),
      this.db.prepare('DELETE FROM entitlements WHERE uid = ?').bind(uid),
      this.db.prepare('DELETE FROM mp_progress WHERE uid = ?').bind(uid),
      this.db.prepare('DELETE FROM mp_settlements WHERE uid = ?').bind(uid),
      this.db.prepare('DELETE FROM mp_claims WHERE uid = ?').bind(uid),
      // Kotak Surat: surat pribadi akun ini (hanya dia penerimanya), lalu target & status suratnya.
      this.db
        .prepare("DELETE FROM mail WHERE audience = 'uids' AND id IN (SELECT mail_id FROM mail_targets WHERE uid = ?) AND NOT EXISTS (SELECT 1 FROM mail_targets t WHERE t.mail_id = mail.id AND t.uid != ?)")
        .bind(uid, uid),
      this.db.prepare('DELETE FROM mail_targets WHERE uid = ?').bind(uid),
      this.db.prepare('DELETE FROM mail_state WHERE uid = ?').bind(uid),
      // Kode redeem: pemakaian dianonimkan (tetap dihitung untuk batas max_uses).
      this.db.prepare("UPDATE redeem_uses SET uid = 'deleted:' || mail_id WHERE uid = ?").bind(uid),
      this.db.prepare('INSERT INTO account_deletions (uid, deleted_at) VALUES (?, ?) ON CONFLICT(uid) DO UPDATE SET deleted_at = excluded.deleted_at').bind(uid, at),
    ]);
  }

  async ensureSeason(row: { season: number; starts_at: number; ends_at: number; claim_until: number; config_version: string; created_at: number }): Promise<void> {
    await this.db
      .prepare('INSERT OR IGNORE INTO mp_seasons (season, starts_at, ends_at, claim_until, config_version, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(row.season, row.starts_at, row.ends_at, row.claim_until, row.config_version, row.created_at)
      .run();
  }
  async mpPoints(uid: string, season: number): Promise<number> {
    return (await this.db.prepare('SELECT points FROM mp_progress WHERE uid = ? AND season = ?').bind(uid, season).first<{ points: number }>())?.points ?? 0;
  }
  async mpClaims(uid: string, season: number): Promise<{ level: number; track: string }[]> {
    return (await this.db.prepare('SELECT level, track FROM mp_claims WHERE uid = ? AND season = ?').bind(uid, season).all<{ level: number; track: string }>()).results;
  }
  async mpClaimSeasons(uid: string, level: number, track: string): Promise<number[]> {
    return (await this.db.prepare('SELECT season FROM mp_claims WHERE uid = ? AND level = ? AND track = ? ORDER BY season').bind(uid, level, track).all<{ season: number }>()).results.map((r) => r.season);
  }
  async mpDayStats(uid: string, wibDay: number): Promise<{ counted: number; lastCountedAt: number | null }> {
    const row = await this.db
      .prepare('SELECT (SELECT COUNT(*) FROM mp_settlements WHERE uid = ? AND wib_day = ? AND points > 0) AS counted, (SELECT MAX(at) FROM mp_settlements WHERE uid = ? AND points > 0) AS last')
      .bind(uid, wibDay, uid)
      .first<{ counted: number; last: number | null }>();
    return { counted: row?.counted ?? 0, lastCountedAt: row?.last ?? null };
  }
  getSettlement(uid: string, settlementId: string): Promise<SettlementRow | null> {
    return this.db.prepare('SELECT uid, settlement_id, season, wib_day, game_day, revenue, net_profit, satisfaction, points, status, at FROM mp_settlements WHERE uid = ? AND settlement_id = ?').bind(uid, settlementId).first<SettlementRow>();
  }
  async insertSettlement(r: SettlementRow): Promise<boolean> {
    // Satu batch: catat penutupan hari (kunci unik uid+settlement_id) lalu tambah poin HANYA jika baris dengan
    // stamp ini baru saja masuk. Dikirim dua kali → INSERT diabaikan, poin tidak bertambah.
    const stamp = crypto.randomUUID();
    const res = await this.db.batch([
      this.db
        .prepare('INSERT OR IGNORE INTO mp_settlements (uid, settlement_id, season, wib_day, game_day, revenue, net_profit, satisfaction, points, status, stamp, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(r.uid, r.settlement_id, r.season, r.wib_day, r.game_day, r.revenue, r.net_profit, r.satisfaction, r.points, r.status, stamp, r.at),
      this.db
        .prepare(
          'INSERT INTO mp_progress (uid, season, points, updated_at) SELECT ?, ?, ?, ? WHERE ? > 0 AND EXISTS (SELECT 1 FROM mp_settlements WHERE uid = ? AND settlement_id = ? AND stamp = ?) ON CONFLICT(uid, season) DO UPDATE SET points = points + excluded.points, updated_at = excluded.updated_at',
        )
        .bind(r.uid, r.season, r.points, r.at, r.points, r.uid, r.settlement_id, stamp),
    ]);
    return (res[0]?.meta.changes ?? 0) > 0;
  }

  // ---- Toko Dinamis (0.28.0)
  async listOffers(): Promise<OfferRow[]> {
    return (await this.db.prepare('SELECT * FROM shop_offers ORDER BY sort, id').all<OfferRow>()).results;
  }
  getOffer(id: string): Promise<OfferRow | null> {
    return this.db.prepare('SELECT * FROM shop_offers WHERE id = ?').bind(id).first<OfferRow>();
  }
  async saveOffer(o: OfferWrite, now: number): Promise<{ version: number; created: boolean }> {
    const row = await this.db
      .prepare(
        `INSERT INTO shop_offers (id, name, description, price_kind, price, contents, limit_per_account, starts_at, ends_at, badge, art, sort, active, version, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name, description = excluded.description, price_kind = excluded.price_kind, price = excluded.price,
           contents = excluded.contents, limit_per_account = excluded.limit_per_account, starts_at = excluded.starts_at, ends_at = excluded.ends_at,
           badge = excluded.badge, art = excluded.art, sort = excluded.sort, version = shop_offers.version + 1, updated_at = excluded.updated_at
         RETURNING version`,
      )
      .bind(o.id, o.name, o.description, o.price_kind, o.price, o.contents, o.limit_per_account, o.starts_at, o.ends_at, o.badge, o.art, o.sort, now, now)
      .first<{ version: number }>();
    const version = row?.version ?? 1;
    return { version, created: version === 1 };
  }
  async setOfferActive(id: string, active: boolean, now: number): Promise<boolean> {
    const r = await this.db.prepare('UPDATE shop_offers SET active = ?, updated_at = ? WHERE id = ?').bind(active ? 1 : 0, now, id).run();
    return r.meta.changes > 0;
  }
  async deleteOffer(id: string): Promise<'deleted' | 'missing' | 'has_purchases'> {
    const r = await this.db
      .prepare('DELETE FROM shop_offers WHERE id = ? AND NOT EXISTS (SELECT 1 FROM offer_purchases WHERE offer_id = ?) AND NOT EXISTS (SELECT 1 FROM payment_orders WHERE product_id = ?)')
      .bind(id, id, `offer:${id}`)
      .run();
    if (r.meta.changes > 0) return 'deleted';
    return (await this.getOffer(id)) ? 'has_purchases' : 'missing';
  }
  async offerPurchaseCounts(uid: string): Promise<Record<string, number>> {
    const rows = (await this.db.prepare('SELECT offer_id, COUNT(*) AS n FROM offer_purchases WHERE uid = ? GROUP BY offer_id').bind(uid).all<{ offer_id: string; n: number }>()).results;
    return Object.fromEntries(rows.map((r) => [r.offer_id, Number(r.n)]));
  }
  async uncreditedOfferPurchases(uid: string): Promise<OfferPurchaseRow[]> {
    return (await this.db.prepare('SELECT * FROM offer_purchases WHERE uid = ? AND credited_at IS NULL ORDER BY purchased_at').bind(uid).all<OfferPurchaseRow>()).results;
  }
  getOfferPurchase(uid: string, purchaseId: string): Promise<OfferPurchaseRow | null> {
    return this.db.prepare('SELECT * FROM offer_purchases WHERE uid = ? AND purchase_id = ?').bind(uid, purchaseId).first<OfferPurchaseRow>();
  }
  async offerPurchases(offerId: string, limit: number): Promise<OfferPurchaseRow[]> {
    return (await this.db.prepare('SELECT * FROM offer_purchases WHERE offer_id = ? ORDER BY purchased_at DESC LIMIT ?').bind(offerId, limit).all<OfferPurchaseRow>()).results;
  }
  async offerStats(): Promise<OfferStat[]> {
    const rows = (
      await this.db.prepare('SELECT offer_id, COUNT(*) AS sold, COALESCE(SUM(price), 0) AS revenue, COUNT(DISTINCT uid) AS buyers FROM offer_purchases GROUP BY offer_id').all<OfferStat>()
    ).results;
    return rows.map((r) => ({ offer_id: r.offer_id, sold: Number(r.sold), revenue: Number(r.revenue), buyers: Number(r.buyers) }));
  }

  // ---- Kotak Surat (0.29.0)
  async insertMail(m: MailRow, targets: readonly string[]): Promise<void> {
    const stmts: D1Stmt[] = [
      this.db
        .prepare('INSERT INTO mail (id, audience, title, body, contents, starts_at, expires_at, new_accounts, created_at, revoked_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(m.id, m.audience, m.title, m.body, m.contents, m.starts_at, m.expires_at, m.new_accounts, m.created_at, m.revoked_at),
    ];
    for (const uid of new Set(targets)) stmts.push(this.db.prepare('INSERT OR IGNORE INTO mail_targets (mail_id, uid) VALUES (?, ?)').bind(m.id, uid));
    await this.db.batch(stmts);
  }
  getMail(id: string): Promise<MailRow | null> {
    return this.db.prepare('SELECT * FROM mail WHERE id = ?').bind(id).first<MailRow>();
  }
  async listMail(limit: number): Promise<MailRow[]> {
    return (await this.db.prepare('SELECT * FROM mail ORDER BY created_at DESC LIMIT ?').bind(limit).all<MailRow>()).results;
  }
  async revokeMail(id: string, at: number): Promise<boolean> {
    const r = await this.db.prepare('UPDATE mail SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL').bind(at, id).run();
    return r.meta.changes > 0;
  }
  async mailFor(uid: string, now: number, limit: number): Promise<MailRow[]> {
    // Akun 'all' + new_accounts = 0: hanya akun yang sudah ada saat surat dikirim (created_at NULL = akun lama).
    return (
      await this.db
        .prepare(
          `SELECT m.* FROM mail m
           WHERE m.starts_at <= ? AND m.revoked_at IS NULL AND (m.expires_at IS NULL OR m.expires_at > ?)
             AND NOT EXISTS (SELECT 1 FROM mail_state s WHERE s.mail_id = m.id AND s.uid = ? AND s.deleted_at IS NOT NULL)
             AND (
               (m.audience = 'uids' AND EXISTS (SELECT 1 FROM mail_targets t WHERE t.mail_id = m.id AND t.uid = ?))
               OR (m.audience = 'all' AND (m.new_accounts = 1
                   OR EXISTS (SELECT 1 FROM premium_accounts a WHERE a.uid = ? AND (a.created_at IS NULL OR a.created_at <= m.created_at))))
             )
           ORDER BY m.created_at DESC LIMIT ?`,
        )
        .bind(now, now, uid, uid, uid, limit)
        .all<MailRow>()
    ).results;
  }
  async mailStates(uid: string): Promise<MailStateRow[]> {
    return (await this.db.prepare('SELECT mail_id, uid, read_at, claimed_at, deleted_at FROM mail_state WHERE uid = ?').bind(uid).all<MailStateRow>()).results;
  }
  async markMail(uid: string, mailId: string, field: 'read' | 'deleted', at: number): Promise<void> {
    const col = field === 'read' ? 'read_at' : 'deleted_at';
    await this.db
      .prepare(`INSERT INTO mail_state (mail_id, uid, ${col}) VALUES (?, ?, ?) ON CONFLICT(mail_id, uid) DO UPDATE SET ${col} = COALESCE(mail_state.${col}, excluded.${col})`)
      .bind(mailId, uid, at)
      .run();
  }
  async mailTargets(mailId: string, limit: number): Promise<string[]> {
    return (await this.db.prepare('SELECT uid FROM mail_targets WHERE mail_id = ? ORDER BY uid LIMIT ?').bind(mailId, limit).all<{ uid: string }>()).results.map((r) => r.uid);
  }
  async mailStats(mailIds: readonly string[]): Promise<MailStat[]> {
    const out: MailStat[] = [];
    for (const id of mailIds) {
      const r = await this.db
        .prepare(
          `SELECT (SELECT audience FROM mail WHERE id = ?) AS audience, (SELECT COUNT(*) FROM mail_targets WHERE mail_id = ?) AS targets,
             (SELECT COUNT(*) FROM mail_state WHERE mail_id = ? AND read_at IS NOT NULL) AS read,
             (SELECT COUNT(*) FROM mail_state WHERE mail_id = ? AND claimed_at IS NOT NULL) AS claimed`,
        )
        .bind(id, id, id, id)
        .first<{ audience: string | null; targets: number; read: number; claimed: number }>();
      out.push({ mail_id: id, targets: r?.audience === 'uids' ? Number(r.targets) : null, read: Number(r?.read ?? 0), claimed: Number(r?.claimed ?? 0) });
    }
    return out;
  }
  async accountCreatedAt(uid: string): Promise<number | null | undefined> {
    const r = await this.db.prepare('SELECT created_at FROM premium_accounts WHERE uid = ?').bind(uid).first<{ created_at: number | null }>();
    return r ? r.created_at : undefined;
  }
}
