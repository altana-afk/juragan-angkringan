/**
 * Pasar lahan antar pemain (M13) — logika server. Aturan & angka: `src/multiplayer/shared/land/landRules.ts`.
 *
 * Keamanan transaksi `buyLand` (semua di SATU transaksi `runAction`, idempotent lewat `processed_actions`):
 *  1. Penawaran masih ada, bukan milik pembeli, pembeli belum mencapai batas plot.
 *  2. Isi penawaran sama dengan yang dilihat pembeli (harga, jenis, jenis & level bangunan) → else `offer_changed`.
 *  3. Kondisi nyata plot cocok dengan penawaran (pemilik = penjual; plot kosong / bangunan yang sama & sudah berdiri).
 *  4. Produksi & pajak PENJUAL dan PEMBELI dihitung sampai sekarang dulu: siklus yang selesai & pajak hari-hari lalu
 *     tetap menjadi urusan penjual (settle memakai pemilik saat dihitung).
 *  5. Gudang/Cold storage: isi gudang penjual harus tetap muat setelah kapasitasnya pindah.
 *  6. Uang: pembeli dipotong harga penuh (gagal → batal tanpa perubahan); penjual menerima harga − komisi 5%.
 *  7. Pindah milik plot & bangunan dengan klausa `WHERE owner_uid = penjual` (harus tepat 1 baris).
 *     Siklus produksi mulai ulang untuk pemilik baru. Barang di gudang penjual tidak ikut.
 *  8. Penawaran dihapus, riwayat `land_trades` (offer_id UNIQUE = penjaga kedua terhadap jual dobel).
 * Room memproses pesan satu per satu, jadi dua pembeli "bersamaan" tetap berurutan dan hanya satu yang berhasil.
 */
import { landBookValue, landPriceBounds, landProceeds, LAND_CONFIG, type LandOfferKind } from '../../../../src/multiplayer/shared/land/landRules';
import type { ActMsg, BuildingState, LandOfferView, LandTradeView, PlotState } from '../../../../src/multiplayer/shared/protocol';
import { capacityLoss } from '../../../../src/multiplayer/shared/world/demolishRules';
import { PLOT_BY_ID, WORLD_CONFIG } from '../../../../src/multiplayer/shared/world/worldConfig';
import type { RoomStorageLike } from '../db/types';
import type { ProductionStore } from './ProductionStore';
import type { ActOutcome, WorldStore } from './WorldStore';

export type LandAct = Extract<ActMsg, { a: 'offerLand' | 'cancelLandOffer' | 'buyLand' }>;
export const LAND_ACTS = new Set<string>(['offerLand', 'cancelLandOffer', 'buyLand']);

interface OfferRow {
  id: string;
  plot_id: string;
  seller_uid: string;
  kind: LandOfferKind;
  building_id: string | null;
  building_type: string | null;
  building_level: number;
  price: number;
  book_value: number;
  created_at: number;
  created_game_ms: number;
}
interface BRow {
  id: string;
  type: string;
  level: number;
  ready_game_ms: number;
  running: number;
  halt: string | null;
  owner_uid: string;
}

export interface LandOutcome extends ActOutcome {
  /** Pihak yang saldo/gudangnya berubah (penjual & pembeli). */
  touched?: string[];
}

export class LandStore {
  constructor(
    private readonly storage: RoomStorageLike,
    private readonly world: WorldStore,
    private readonly production: ProductionStore,
    private readonly nameOf: (uid: string) => string,
    private readonly newId: () => string = () => `land_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`,
  ) {}

  private get sql() {
    return this.storage.sql;
  }

  /** Plot sedang ditawarkan? (dipakai untuk mengunci bangun/bongkar/naik level). */
  listed(plotId: string): boolean {
    return this.sql.exec('SELECT 1 AS x FROM land_offers WHERE plot_id = ?', plotId).toArray().length > 0;
  }

  forSale(plotId: string): PlotState['forSale'] {
    const r = this.sql.exec<{ id: string; price: number; kind: LandOfferKind }>('SELECT id, price, kind FROM land_offers WHERE plot_id = ?', plotId).toArray()[0];
    return r ? { offerId: r.id, price: r.price, kind: r.kind } : null;
  }

  plotState(plotId: string): PlotState {
    const owner = this.sql.exec<{ owner_uid: string | null }>('SELECT owner_uid FROM plots WHERE id = ?', plotId).toArray()[0]?.owner_uid ?? null;
    return { id: plotId, ownerUid: owner, ownerName: owner ? this.nameOf(owner) : null, forSale: this.forSale(plotId) };
  }

  /** Hapus penawaran yang tidak lagi sah (dipakai admin: lepas plot, hapus bangunan, reset pemain). */
  dropOffers(where: { plotId?: string; sellerUid?: string }): string[] {
    const rows = where.plotId
      ? this.sql.exec<{ plot_id: string }>('DELETE FROM land_offers WHERE plot_id = ? RETURNING plot_id', where.plotId).toArray()
      : this.sql.exec<{ plot_id: string }>('DELETE FROM land_offers WHERE seller_uid = ? RETURNING plot_id', where.sellerUid ?? '').toArray();
    return rows.map((r) => r.plot_id);
  }

  private building(plotId: string): BRow | undefined {
    return this.sql.exec<BRow>('SELECT id, type, level, ready_game_ms, running, halt, owner_uid FROM buildings WHERE plot_id = ?', plotId).toArray()[0];
  }

  // ------------------------------------------------------------------ tampilan

  view(uid: string): { offers: LandOfferView[]; trades: LandTradeView[] } {
    const offers = this.sql.exec<OfferRow>('SELECT * FROM land_offers ORDER BY created_at DESC, id').toArray();
    const trades = this.sql
      .exec<{ plot_id: string; kind: LandOfferKind; building_type: string | null; building_level: number; seller_uid: string; buyer_uid: string; price: number; commission: number; game_ms: number }>(
        'SELECT plot_id, kind, building_type, building_level, seller_uid, buyer_uid, price, commission, game_ms FROM land_trades WHERE seller_uid = ? OR buyer_uid = ? ORDER BY id DESC LIMIT 20',
        uid,
        uid,
      )
      .toArray();
    return {
      offers: offers.map((o) => {
        const b = o.kind === 'plot_building' ? this.building(o.plot_id) : undefined;
        return {
          id: o.id,
          plotId: o.plot_id,
          kind: o.kind,
          sellerUid: o.seller_uid,
          sellerName: this.nameOf(o.seller_uid),
          price: o.price,
          bookValue: o.book_value,
          building: b ? { type: b.type, level: b.level, running: b.running === 1, halt: b.halt } : null,
          createdAt: o.created_at,
          createdGameMs: o.created_game_ms,
          mine: o.seller_uid === uid,
        };
      }),
      trades: trades.map((t) => {
        const seller = t.seller_uid === uid;
        return {
          plotId: t.plot_id,
          kind: t.kind,
          buildingType: t.building_type,
          level: t.building_level,
          price: t.price,
          commission: seller ? t.commission : 0,
          role: seller ? 'seller' : 'buyer',
          otherName: this.nameOf(seller ? t.buyer_uid : t.seller_uid),
          gameMs: t.game_ms,
        };
      }),
    };
  }

  // ------------------------------------------------------------------ aksi

  act(uid: string, msg: LandAct, now: number, gameMs: number): LandOutcome {
    return this.world.runAction(uid, msg, now, gameMs, () => {
      switch (msg.a) {
        case 'offerLand':
          return this.offer(uid, msg.plot, msg.kind, msg.price, now, gameMs);
        case 'cancelLandOffer':
          return this.cancel(uid, msg.offer);
        case 'buyLand':
          return this.buy(uid, msg, now, gameMs);
      }
    }) as LandOutcome;
  }

  private offer(uid: string, plotId: string, kind: LandOfferKind, price: number, now: number, gameMs: number): LandOutcome {
    if (!PLOT_BY_ID.has(plotId)) return { ok: false, code: 'bad_plot' };
    const owner = this.sql.exec<{ owner_uid: string | null }>('SELECT owner_uid FROM plots WHERE id = ?', plotId).toArray()[0]?.owner_uid;
    if (owner !== uid) return { ok: false, code: 'not_owner' };
    if (this.listed(plotId)) return { ok: false, code: 'already_offered' };
    const count = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM land_offers WHERE seller_uid = ?', uid).one().n;
    if (count >= LAND_CONFIG.maxOffersPerSeller) return { ok: false, code: 'offer_limit' };
    const b = this.building(plotId);
    // Plot saja: plot WAJIB kosong (tidak ada pembongkaran otomatis).
    if (kind === 'plot' && b) return { ok: false, code: 'plot_occupied' };
    if (kind === 'plot_building') {
      if (!b) return { ok: false, code: 'no_building' };
      if (b.ready_game_ms > gameMs) return { ok: false, code: 'under_construction' };
    }
    const snapshot = kind === 'plot_building' && b ? { type: b.type, level: b.level } : null;
    const book = landBookValue(plotId, snapshot);
    const bounds = landPriceBounds(book);
    if (price < bounds.min || price > bounds.max) return { ok: false, code: 'bad_price' };
    this.sql.exec(
      'INSERT INTO land_offers (id, plot_id, seller_uid, kind, building_id, building_type, building_level, price, book_value, created_at, created_game_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      this.newId(),
      plotId,
      uid,
      kind,
      snapshot ? b!.id : null,
      snapshot?.type ?? null,
      snapshot?.level ?? 0,
      price,
      book,
      now,
      gameMs,
    );
    return { ok: true, plot: this.plotState(plotId) };
  }

  private cancel(uid: string, offerId: string): LandOutcome {
    const o = this.sql.exec<OfferRow>('SELECT * FROM land_offers WHERE id = ?', offerId).toArray()[0];
    // Sudah terjual/dibatalkan → tidak ada yang bisa dibatalkan (transaksi yang berhasil tidak bisa dibatalkan).
    if (!o) return { ok: false, code: 'offer_gone' };
    if (o.seller_uid !== uid) return { ok: false, code: 'not_owner' };
    this.sql.exec('DELETE FROM land_offers WHERE id = ?', offerId);
    return { ok: true, plot: this.plotState(o.plot_id) };
  }

  private buy(uid: string, msg: Extract<LandAct, { a: 'buyLand' }>, now: number, gameMs: number): LandOutcome {
    const o = this.sql.exec<OfferRow>('SELECT * FROM land_offers WHERE id = ?', msg.offer).toArray()[0];
    if (!o) return { ok: false, code: 'offer_gone' };
    const seller = o.seller_uid;
    if (seller === uid) return { ok: false, code: 'own_offer' };
    const owned = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM plots WHERE owner_uid = ?', uid).one().n;
    if (owned >= WORLD_CONFIG.maxPlotsPerPlayer) return { ok: false, code: 'plot_limit' };
    // Versi penawaran: pembeli membeli tepat yang ia lihat.
    if (msg.price !== o.price || msg.kind !== o.kind || msg.buildingType !== o.building_type || msg.level !== o.building_level) return { ok: false, code: 'offer_changed' };
    // Kondisi nyata harus masih sama dengan penawaran (penjaga bila data berubah lewat jalur lain, mis. admin).
    const owner = this.sql.exec<{ owner_uid: string | null }>('SELECT owner_uid FROM plots WHERE id = ?', o.plot_id).toArray()[0]?.owner_uid;
    const b = this.building(o.plot_id);
    const realOk =
      owner === seller &&
      (o.kind === 'plot' ? !b : !!b && b.id === o.building_id && b.type === o.building_type && b.level === o.building_level && b.owner_uid === seller && b.ready_game_ms <= gameMs);
    if (!realOk) return { ok: false, code: 'offer_changed' };

    // Hitung produksi & pajak kedua pihak sampai sekarang sebelum kepemilikan berpindah.
    const changed = new Map<string, BuildingState>();
    for (const u of [seller, uid]) for (const s of this.production.settle(u, now, gameMs)) changed.set(s.id, s);

    // Gudang/Cold storage yang dijual: isi gudang penjual harus tetap muat.
    if (b) {
      const loss = capacityLoss(b.type, false);
      if (loss > 0 && this.production.used(seller) + this.production.incoming(seller) > this.production.capacity(seller, gameMs) - loss) return { ok: false, code: 'storage_overflow' };
    }

    const paid = this.world.charge(uid, o.price, 'beli_lahan', `${o.plot_id}:${o.id}`, now, gameMs);
    if (paid === null) return { ok: false, code: 'insufficient_funds' };
    const { commission, net } = landProceeds(o.price);
    this.world.ensureWallet(seller, now, gameMs);
    this.world.credit(seller, net, 'jual_lahan', `${o.plot_id}:${o.id}`, now, gameMs);

    const movedPlot = this.sql.exec('UPDATE plots SET owner_uid = ?, purchased_at = ?, price_paid = ? WHERE id = ? AND owner_uid = ? RETURNING id', uid, now, o.price, o.plot_id, seller).toArray();
    if (movedPlot.length !== 1) throw new Error('kepemilikan plot berubah di tengah transaksi'); // rollback
    if (b) {
      // Siklus produksi mulai ulang untuk pemilik baru; status nyala/mati dipertahankan, alasan berhenti dihitung ulang.
      const movedB = this.sql.exec('UPDATE buildings SET owner_uid = ?, halt = CASE WHEN running = 1 THEN NULL ELSE halt END, cycle_start_game_ms = ? WHERE id = ? AND owner_uid = ? RETURNING id', uid, Math.max(gameMs, b.ready_game_ms), b.id, seller).toArray();
      if (movedB.length !== 1) throw new Error('kepemilikan bangunan berubah di tengah transaksi');
    }
    this.sql.exec('DELETE FROM land_offers WHERE id = ?', o.id);
    this.sql.exec(
      'INSERT INTO land_trades (offer_id, plot_id, kind, building_id, building_type, building_level, seller_uid, buyer_uid, price, commission, at, game_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      o.id,
      o.plot_id,
      o.kind,
      o.building_id,
      o.building_type,
      o.building_level,
      seller,
      uid,
      o.price,
      commission,
      now,
      gameMs,
    );
    // Gudang & saldo kedua pihak berubah → bangunan yang berhenti (gudang penuh/saldo) bisa lanjut.
    for (const u of [seller, uid]) for (const s of this.production.resume(u, now, gameMs)) changed.set(s.id, s);
    if (b) changed.set(b.id, this.world.buildingById(b.id)!);
    return { ok: true, wallet: paid, plot: this.plotState(o.plot_id), buildings: [...changed.values()], walletOf: [seller], touched: [seller, uid] };
  }
}
