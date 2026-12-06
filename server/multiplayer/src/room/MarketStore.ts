/**
 * Pasar antar pemain, pengiriman, dan kontrak pemasok (M5) — logika server.
 *
 * Semua perpindahan uang & barang terjadi dalam satu transaksi SQLite room bersama dompet dan gudang:
 * - Pasang etalase: barang keluar dari gudang penjual (batch FEFO; kedaluwarsa terdekat dicatat di etalase).
 * - Beli: pembeli bayar harga + ongkos kirim; penjual menerima harga − komisi; barang menjadi kiriman ke pembeli
 *   (ruang gudang pembeli dicadangkan saat membeli). Etalase berakhir → sisa barang dikirim kembali ke penjual.
 * - Kontrak: pembeli membayar seluruh nilai kontrak ke escrow; tiap hari game server mengirim dari gudang penjual.
 *   Hari gagal (stok/ruang kurang) dikembalikan ke pembeli. Escrow selalu = nilai hari yang belum diproses.
 */
import type { ActMsg, ContractView, MarketListing, MarketMsg } from '../../../../src/multiplayer/shared/protocol';
import { contractEscrow, MARKET_CONFIG, marketFee, shippingCost, validPrice } from '../../../../src/multiplayer/shared/market/marketRules';
import { GOOD_BY_ID } from '../../../../src/multiplayer/shared/production/productionRules';
import { effectiveQuality, weightedQuality } from '../../../../src/multiplayer/shared/quality/qualityRules';
import { MS_PER_GAME_DAY } from '../../../../src/multiplayer/shared/worldClock';
import type { RoomStorageLike } from '../db/types';
import type { ProductionStore } from './ProductionStore';
import type { ActOutcome, WorldStore } from './WorldStore';

export type MarketAct = Extract<ActMsg, { a: 'listGoods' | 'cancelListing' | 'buyListing' | 'offerContract' | 'acceptContract' | 'cancelContract' }>;

interface ListingRow {
  id: string;
  seller_uid: string;
  item: string;
  qty: number;
  unit_price: number;
  expires_game_ms: number;
  ends_game_ms: number;
  quality: number;
  made_game_ms: number;
}
interface ContractRow {
  id: string;
  buyer_uid: string;
  seller_uid: string | null;
  item: string;
  qty_per_day: number;
  unit_price: number;
  days: number;
  delivered: number;
  failed: number;
  status: ContractView['status'];
  escrow: number;
  start_day: number | null;
  settled_day: number | null;
  open_until_ms: number;
}

const dayOf = (gameMs: number) => Math.floor(gameMs / MS_PER_GAME_DAY);
const DELIVERY_MS = MARKET_CONFIG.deliveryMinutes * 60_000;

export class MarketStore {
  constructor(
    private readonly storage: RoomStorageLike,
    private readonly world: WorldStore,
    private readonly goods: ProductionStore,
    private readonly nameOf: (uid: string) => string,
  ) {}

  private get sql() {
    return this.storage.sql;
  }

  private newId(prefix: string): string {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }

  /** Kirim barang; kualitas & waktu dibuat ikut barang (kesegaran terus berjalan selama di jalan). */
  private ship(to: string, from: string | null, item: string, batches: { qty: number; expires: number; quality: number; made: number }[], arrives: number): void {
    for (const b of batches) {
      if (b.qty > 0)
        this.sql.exec('INSERT INTO shipments (to_uid, from_uid, item, qty, expires_game_ms, arrives_game_ms, quality, made_game_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', to, from, item, b.qty, b.expires, arrives, b.quality, b.made);
    }
  }

  // ------------------------------------------------------------------ settle

  /**
   * Proses yang sudah lewat waktunya: etalase berakhir, kontrak terbuka kedaluwarsa, pengiriman kontrak harian.
   * Dipanggil dalam transaksi. Mengembalikan uid yang saldo/gudangnya berubah.
   */
  settle(now: number, gameMs: number): Set<string> {
    const touched = new Set<string>();
    // 1) Etalase berakhir → barang kembali ke penjual (sebagai kiriman, tiba saat itu juga).
    for (const l of this.sql.exec<ListingRow>('SELECT * FROM market_listings WHERE ends_game_ms <= ?', gameMs).toArray()) {
      this.ship(l.seller_uid, null, l.item, [{ qty: l.qty, expires: l.expires_game_ms, quality: l.quality, made: l.made_game_ms }], l.ends_game_ms);
      this.sql.exec('DELETE FROM market_listings WHERE id = ?', l.id);
      touched.add(l.seller_uid);
    }
    // 2) Kontrak terbuka yang tidak diambil → batal, uang kembali.
    for (const c of this.sql.exec<ContractRow>("SELECT * FROM contracts WHERE status = 'open' AND open_until_ms <= ?", gameMs).toArray()) {
      this.closeContract(c, 'cancelled', now, gameMs);
      touched.add(c.buyer_uid);
    }
    // 3) Kontrak aktif: satu pengiriman per hari game yang sudah dimulai.
    const today = dayOf(gameMs);
    for (const c of this.sql.exec<ContractRow>("SELECT * FROM contracts WHERE status = 'active'").toArray()) {
      if (this.runContract(c, today, now, gameMs)) {
        touched.add(c.buyer_uid);
        touched.add(c.seller_uid!);
      }
    }
    return touched;
  }

  settleNow(now: number, gameMs: number): Set<string> {
    return this.storage.transactionSync(() => this.settle(now, gameMs));
  }

  private runContract(c: ContractRow, today: number, now: number, gameMs: number): boolean {
    const seller = c.seller_uid!;
    const from = c.settled_day === null ? c.start_day! : c.settled_day + 1;
    const last = Math.min(today, c.start_day! + c.days - 1, from + MARKET_CONFIG.maxCatchUpDays - 1);
    if (from > last) return false;
    let delivered = c.delivered;
    let failed = c.failed;
    const perDayPay = c.qty_per_day * c.unit_price;
    const perDayEscrow = perDayPay + shippingCost(c.qty_per_day);
    let escrow = c.escrow;
    let sellerIncome = 0;
    for (let d = from; d <= last; d++) {
      const at = d * MS_PER_GAME_DAY; // dikirim awal hari game d
      // Kiriman hari ini hanya jika penjual punya stok DAN pembeli masih punya ruang gudang.
      const fits = this.goods.freeSpace(c.buyer_uid, gameMs) >= c.qty_per_day;
      const batches = fits ? this.goods.takeBatches(seller, c.item, c.qty_per_day, gameMs) : null;
      escrow -= perDayEscrow;
      if (batches) {
        this.ship(c.buyer_uid, seller, c.item, batches, at + DELIVERY_MS);
        sellerIncome += perDayPay;
        delivered++;
      } else {
        failed++;
      }
    }
    const fee = marketFee(sellerIncome);
    if (sellerIncome > 0) this.world.credit(seller, sellerIncome - fee, 'kontrak_jual', c.id, now, gameMs);
    const refundNow = (failed - c.failed) * perDayEscrow;
    if (refundNow > 0) this.world.credit(c.buyer_uid, refundNow, 'kontrak_refund', c.id, now, gameMs);
    const done = delivered + failed >= c.days;
    this.sql.exec('UPDATE contracts SET delivered = ?, failed = ?, escrow = ?, settled_day = ?, status = ? WHERE id = ?', delivered, failed, escrow, last, done ? 'done' : 'active', c.id);
    return true;
  }

  /** Tutup kontrak & kembalikan sisa escrow ke pembeli. */
  private closeContract(c: ContractRow, status: 'done' | 'cancelled', now: number, gameMs: number): void {
    if (c.escrow > 0) this.world.credit(c.buyer_uid, c.escrow, 'kontrak_refund', c.id, now, gameMs);
    this.sql.exec('UPDATE contracts SET status = ?, escrow = 0 WHERE id = ?', status, c.id);
  }

  // ------------------------------------------------------------------ tampilan

  view(uid: string, gameMs: number): MarketMsg {
    const listings: MarketListing[] = this.sql
      .exec<ListingRow>('SELECT * FROM market_listings WHERE qty > 0 AND ends_game_ms > ? ORDER BY item, unit_price, created_at', gameMs)
      .toArray()
      .map((l) => ({
        id: l.id,
        sellerUid: l.seller_uid,
        sellerName: this.nameOf(l.seller_uid),
        item: l.item,
        qty: l.qty,
        price: l.unit_price,
        endsGameMs: l.ends_game_ms,
        expiresGameMs: l.expires_game_ms,
        quality: effectiveQuality(l.quality, l.made_game_ms, l.expires_game_ms, gameMs),
      }));
    const contracts: ContractView[] = this.sql
      .exec<ContractRow>("SELECT * FROM contracts WHERE status = 'open' OR buyer_uid = ? OR seller_uid = ? ORDER BY created_at DESC LIMIT 60", uid, uid)
      .toArray()
      .map((c) => ({
        id: c.id,
        buyerUid: c.buyer_uid,
        buyerName: this.nameOf(c.buyer_uid),
        sellerUid: c.seller_uid,
        sellerName: c.seller_uid ? this.nameOf(c.seller_uid) : null,
        item: c.item,
        qtyPerDay: c.qty_per_day,
        price: c.unit_price,
        days: c.days,
        delivered: c.delivered,
        failed: c.failed,
        status: c.status,
        startDay: c.start_day,
      }));
    const shipments = this.sql
      .exec<{ item: string; qty: number; arrives: number; from_uid: string | null; quality: number; made: number; exp: number }>(
        'SELECT item, qty, arrives_game_ms AS arrives, from_uid, quality, made_game_ms AS made, expires_game_ms AS exp FROM shipments WHERE to_uid = ? ORDER BY arrives_game_ms LIMIT 40',
        uid,
      )
      .toArray()
      .map((s) => ({ item: s.item, qty: s.qty, arrivesGameMs: s.arrives, fromName: s.from_uid ? this.nameOf(s.from_uid) : '', quality: effectiveQuality(s.quality, s.made, s.exp, gameMs) }));
    return { t: 'market', listings, contracts, shipments };
  }

  // ------------------------------------------------------------------ aksi

  /** Aksi pasar dalam satu transaksi idempotent. `touched` = pemain yang dompet/gudangnya berubah. */
  act(uid: string, msg: MarketAct, now: number, gameMs: number): ActOutcome & { touched?: string[] } {
    let touched = new Set<string>();
    const out = this.world.runAction(uid, msg, now, gameMs, () => {
      touched = this.settle(now, gameMs);
      this.goods.settle(uid, now, gameMs);
      const r = this.handle(uid, msg, now, gameMs, touched);
      touched.add(uid);
      return r.ok ? { ...r, invOf: uid } : r;
    });
    return { ...out, touched: [...touched] };
  }

  private handle(uid: string, msg: MarketAct, now: number, gameMs: number, touched: Set<string>): ActOutcome {
    switch (msg.a) {
      case 'listGoods': {
        if (!GOOD_BY_ID.has(msg.item)) return { ok: false, code: 'bad_item' };
        if (!validPrice(msg.item, msg.price)) return { ok: false, code: 'bad_price' };
        const n = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM market_listings WHERE seller_uid = ?', uid).one().n;
        if (n >= MARKET_CONFIG.maxListingsPerPlayer) return { ok: false, code: 'listing_limit' };
        const batches = this.goods.takeBatches(uid, msg.item, msg.qty, gameMs);
        if (!batches) return { ok: false, code: 'not_enough' };
        const expires = Math.min(...batches.map((b) => b.expires));
        this.sql.exec(
          'INSERT INTO market_listings (id, seller_uid, item, qty, unit_price, expires_game_ms, ends_game_ms, created_at, quality, made_game_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          this.newId('ls'),
          uid,
          msg.item,
          msg.qty,
          msg.price,
          expires,
          Math.min(expires, gameMs + MARKET_CONFIG.listingDays * MS_PER_GAME_DAY),
          now,
          // Satu etalase = satu mutu: rata-rata mutu efektif batch yang dipajang, kesegaran lanjut dari sekarang.
          weightedQuality(batches.map((b) => ({ qty: b.qty, quality: b.effective }))),
          gameMs,
        );
        return { ok: true };
      }
      case 'cancelListing': {
        const l = this.sql.exec<ListingRow>('SELECT * FROM market_listings WHERE id = ?', msg.listing).toArray()[0];
        if (!l) return { ok: false, code: 'listing_gone' };
        if (l.seller_uid !== uid) return { ok: false, code: 'not_owner' };
        // Kembali ke gudang sebagai kiriman yang langsung tiba (menunggu jika gudang penuh).
        this.ship(uid, null, l.item, [{ qty: l.qty, expires: l.expires_game_ms, quality: l.quality, made: l.made_game_ms }], gameMs);
        this.sql.exec('DELETE FROM market_listings WHERE id = ?', l.id);
        this.goods.settle(uid, now, gameMs);
        return { ok: true };
      }
      case 'buyListing': {
        const l = this.sql.exec<ListingRow>('SELECT * FROM market_listings WHERE id = ?', msg.listing).toArray()[0];
        if (!l || l.qty <= 0 || l.ends_game_ms <= gameMs) return { ok: false, code: 'listing_gone' };
        if (l.seller_uid === uid) return { ok: false, code: 'own_listing' };
        if (msg.qty > l.qty) return { ok: false, code: 'not_enough' };
        if (this.goods.freeSpace(uid, gameMs) < msg.qty) return { ok: false, code: 'storage_full' };
        const price = l.unit_price * msg.qty;
        const balance = this.world.charge(uid, price + shippingCost(msg.qty), 'beli_pasar', l.id, now, gameMs);
        if (balance === null) return { ok: false, code: 'insufficient_funds' };
        this.world.credit(l.seller_uid, price - marketFee(price), 'jual_pasar', l.id, now, gameMs);
        touched.add(l.seller_uid);
        if (msg.qty === l.qty) this.sql.exec('DELETE FROM market_listings WHERE id = ?', l.id);
        else this.sql.exec('UPDATE market_listings SET qty = qty - ? WHERE id = ?', msg.qty, l.id);
        this.ship(uid, l.seller_uid, l.item, [{ qty: msg.qty, expires: l.expires_game_ms, quality: l.quality, made: l.made_game_ms }], gameMs + DELIVERY_MS);
        return { ok: true, wallet: balance };
      }
      case 'offerContract': {
        if (!GOOD_BY_ID.has(msg.item)) return { ok: false, code: 'bad_item' };
        if (!validPrice(msg.item, msg.price)) return { ok: false, code: 'bad_price' };
        if (msg.qtyPerDay > MARKET_CONFIG.contractMaxPerDay || msg.days > MARKET_CONFIG.contractMaxDays) return { ok: false, code: 'bad_contract' };
        const n = this.sql.exec<{ n: number }>("SELECT COUNT(*) AS n FROM contracts WHERE buyer_uid = ? AND status IN ('open', 'active')", uid).one().n;
        if (n >= MARKET_CONFIG.maxContractsPerPlayer) return { ok: false, code: 'contract_limit' };
        const escrow = contractEscrow(msg.qtyPerDay, msg.price, msg.days);
        const id = this.newId('ct');
        const balance = this.world.charge(uid, escrow, 'kontrak_escrow', id, now, gameMs);
        if (balance === null) return { ok: false, code: 'insufficient_funds' };
        this.sql.exec(
          "INSERT INTO contracts (id, buyer_uid, item, qty_per_day, unit_price, days, status, escrow, open_until_ms, created_at) VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)",
          id,
          uid,
          msg.item,
          msg.qtyPerDay,
          msg.price,
          msg.days,
          escrow,
          gameMs + MARKET_CONFIG.contractOpenDays * MS_PER_GAME_DAY,
          now,
        );
        return { ok: true, wallet: balance };
      }
      case 'acceptContract': {
        const c = this.sql.exec<ContractRow>('SELECT * FROM contracts WHERE id = ?', msg.contract).toArray()[0];
        if (!c) return { ok: false, code: 'bad_contract' };
        if (c.status !== 'open') return { ok: false, code: 'contract_taken' };
        if (c.buyer_uid === uid) return { ok: false, code: 'own_contract' };
        const n = this.sql.exec<{ n: number }>("SELECT COUNT(*) AS n FROM contracts WHERE seller_uid = ? AND status = 'active'", uid).one().n;
        if (n >= MARKET_CONFIG.maxContractsPerPlayer) return { ok: false, code: 'contract_limit' };
        // Pengiriman pertama: hari game berikutnya (penjual sempat menyiapkan stok).
        this.sql.exec("UPDATE contracts SET seller_uid = ?, status = 'active', start_day = ? WHERE id = ?", uid, dayOf(gameMs) + 1, c.id);
        touched.add(c.buyer_uid);
        return { ok: true };
      }
      case 'cancelContract': {
        const c = this.sql.exec<ContractRow>('SELECT * FROM contracts WHERE id = ?', msg.contract).toArray()[0];
        if (!c) return { ok: false, code: 'bad_contract' };
        if (c.buyer_uid !== uid && c.seller_uid !== uid) return { ok: false, code: 'not_owner' };
        if (c.status !== 'open' && c.status !== 'active') return { ok: false, code: 'bad_contract' };
        // Hari yang sudah diproses tetap; sisa escrow kembali ke pembeli (siapa pun yang membatalkan).
        this.closeContract(c, 'cancelled', now, gameMs);
        touched.add(c.buyer_uid);
        if (c.seller_uid) touched.add(c.seller_uid);
        return { ok: true };
      }
    }
  }

  /** Untuk audit/test: uang yang sedang ditahan escrow. */
  escrowTotal(): number {
    return this.sql.exec<{ s: number | null }>("SELECT SUM(escrow) AS s FROM contracts WHERE status IN ('open', 'active')").one().s ?? 0;
  }
}
