/**
 * Dunia Produksi Bersama + dompet pemain — logika server (M2).
 *
 * Semua perubahan uang/kepemilikan terjadi di sini, di dalam SATU transaksi per aksi:
 * cek → ubah plot/bangunan → potong saldo (CHECK ≥ 0) → catat ledger → catat aksi (idempotensi) → audit.
 * Jika satu langkah gagal, semuanya batal. Room memproses pesan satu per satu, sehingga dua pemain
 * yang membeli plot yang sama "bersamaan" tetap diproses berurutan dan hanya satu yang berhasil.
 */
import type { ActMsg, ActionCode, BuildingState, PlotState } from '../../../../src/multiplayer/shared/protocol';
import { BUILDING_BY_ID } from '../../../../src/multiplayer/shared/world/buildings';
import { PLOT_BY_ID, PLOTS, plotPrice, WORLD_CONFIG } from '../../../../src/multiplayer/shared/world/worldConfig';
import type { RoomStorageLike } from '../db/types';

export interface ActOutcome {
  ok: boolean;
  code?: ActionCode;
  replay?: boolean;
  /** Perubahan publik untuk disiarkan ke semua pemain. */
  plot?: PlotState;
  building?: BuildingState;
  /** Beberapa bangunan berubah (produksi M4) → disiarkan. */
  buildings?: BuildingState[];
  /** Gudang pemilik ini berubah → kirim inventaris baru ke pemiliknya saja. */
  invOf?: string;
  /** Pemain lain yang saldonya berubah (mis. pemilik resep menerima bayaran lisensi). */
  walletOf?: string[];
  /** Angkringan lain yang ikut berubah (mis. lisensi resep dicabut). */
  stallsOf?: string[];
  /** Saldo baru pelaku (hanya dikirim ke pelaku). */
  wallet?: number;
  /** Angkringan pemilik ini berubah → kirim tampilan baru ke pemilik & pengunjungnya. */
  stallOf?: string;
  /** Bangunan yang dihapus (M12: dihancurkan pemiliknya) → disiarkan `buildingGone`. */
  gone?: { plotId: string; buildingId: string };
}

interface BuildingRow {
  id: string;
  plot_id: string;
  owner_uid: string;
  type: string;
  level: number;
  ready_game_ms: number;
  running: number;
  halt: string | null;
  cycle_start_game_ms: number;
}
const B_COLS = 'id, plot_id, owner_uid, type, level, ready_game_ms, running, halt, cycle_start_game_ms';

export class WorldStore {
  constructor(
    private readonly storage: RoomStorageLike,
    private readonly nameOf: (uid: string) => string,
    private readonly newId: () => string = () => crypto.randomUUID(),
    /** Modal awal room ini (bisa diatur admin saat membuat room). */
    readonly startingCapital: () => number = () => WORLD_CONFIG.startingCapital,
  ) {}

  /** M13: info "sedang dijual" per plot & kunci bangun selama ditawarkan. Diisi RoomCore. */
  forSaleOf: (plotId: string) => PlotState['forSale'] = () => null;

  private get sql() {
    return this.storage.sql;
  }

  /** Pastikan semua plot tata letak ada di database (menambah plot baru tanpa menyentuh yang lama). */
  ensurePlots(): void {
    for (const p of PLOTS) this.sql.exec('INSERT INTO plots (id) VALUES (?) ON CONFLICT(id) DO NOTHING', p.id);
    this.sql.exec("INSERT INTO meta (key, value) VALUES ('layout_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", String(WORLD_CONFIG.layoutVersion));
  }

  /** Buat dompet + modal awal sekali saja per pemain. Dipanggil di dalam transaksi. */
  ensureWallet(uid: string, now: number, gameMs: number): void {
    const capital = this.startingCapital();
    const created = this.sql.exec<{ uid: string }>('INSERT INTO wallets (uid, balance, updated_at) VALUES (?, ?, ?) ON CONFLICT(uid) DO NOTHING RETURNING uid', uid, capital, now).toArray();
    if (created.length) {
      this.sql.exec('INSERT INTO ledger (uid, delta, balance_after, reason, ref, at, game_ms) VALUES (?, ?, ?, ?, NULL, ?, ?)', uid, capital, capital, 'modal_awal', now, gameMs);
    }
  }

  balance(uid: string): number {
    return this.sql.exec<{ balance: number }>('SELECT balance FROM wallets WHERE uid = ?', uid).toArray()[0]?.balance ?? 0;
  }

  plots(): PlotState[] {
    return this.sql
      .exec<{ id: string; owner_uid: string | null }>('SELECT id, owner_uid FROM plots ORDER BY id')
      .toArray()
      .map((r) => ({ id: r.id, ownerUid: r.owner_uid, ownerName: r.owner_uid ? this.nameOf(r.owner_uid) : null, forSale: r.owner_uid ? this.forSaleOf(r.id) : null }));
  }

  private toBuilding(r: BuildingRow): BuildingState {
    return {
      id: r.id,
      plotId: r.plot_id,
      ownerUid: r.owner_uid,
      ownerName: this.nameOf(r.owner_uid),
      type: r.type,
      level: r.level,
      readyGameMs: r.ready_game_ms,
      running: r.running === 1,
      halt: (r.halt as BuildingState['halt']) ?? null,
      cycleStartGameMs: r.cycle_start_game_ms,
    };
  }

  buildings(): BuildingState[] {
    return this.sql.exec<BuildingRow>(`SELECT ${B_COLS} FROM buildings ORDER BY plot_id`).toArray().map((r) => this.toBuilding(r));
  }

  buildingById(id: string): BuildingState | null {
    const r = this.sql.exec<BuildingRow>(`SELECT ${B_COLS} FROM buildings WHERE id = ?`, id).toArray()[0];
    return r ? this.toBuilding(r) : null;
  }

  charge(uid: string, amount: number, reason: string, ref: string, now: number, gameMs: number): number | null {
    const row = this.sql.exec<{ balance: number }>('UPDATE wallets SET balance = balance - ?, updated_at = ? WHERE uid = ? AND balance >= ? RETURNING balance', amount, now, uid, amount).toArray()[0];
    if (!row) return null;
    this.sql.exec('INSERT INTO ledger (uid, delta, balance_after, reason, ref, at, game_ms) VALUES (?, ?, ?, ?, ?, ?, ?)', uid, -amount, row.balance, reason, ref, now, gameMs);
    return row.balance;
  }

  /**
   * Jalankan satu aksi secara atomik & idempotent: aksi dengan `id` yang sama dari pemain yang sama hanya diproses
   * sekali; pengiriman ulang mendapat hasil yang sama (`replay: true`) tanpa mengubah apa pun.
   * Dipakai aksi dunia (plot/bangunan) dan aksi angkringan.
   */
  runAction(uid: string, msg: ActMsg, now: number, gameMs: number, handler: () => ActOutcome): ActOutcome {
    return this.storage.transactionSync(() => {
      const prev = this.sql.exec<{ result: string }>('SELECT result FROM processed_actions WHERE uid = ? AND action_id = ?', uid, msg.id).toArray()[0];
      if (prev) return { ...(JSON.parse(prev.result) as ActOutcome), replay: true, wallet: this.balance(uid) };
      this.ensureWallet(uid, now, gameMs);
      const outcome = handler();
      // Hanya hasil ringkas yang disimpan (cukup untuk menjawab ulang).
      this.sql.exec('INSERT INTO processed_actions (uid, action_id, kind, result, at) VALUES (?, ?, ?, ?, ?)', uid, msg.id, msg.a, JSON.stringify({ ok: outcome.ok, code: outcome.code }), now);
      if (outcome.ok) this.sql.exec('INSERT INTO audit_log (at, uid, action, detail) VALUES (?, ?, ?, ?)', now, uid, msg.a, JSON.stringify(msg));
      return outcome;
    });
  }

  act(uid: string, msg: Extract<ActMsg, { a: 'buyPlot' | 'build' }>, now: number, gameMs: number): ActOutcome {
    return this.runAction(uid, msg, now, gameMs, () => (msg.a === 'buyPlot' ? this.buyPlot(uid, msg.plot, now, gameMs) : this.build(uid, msg.plot, msg.type, now, gameMs)));
  }

  private buyPlot(uid: string, plotId: string, now: number, gameMs: number): ActOutcome {
    const def = PLOT_BY_ID.get(plotId);
    if (!def) return { ok: false, code: 'bad_plot' };
    const owned = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM plots WHERE owner_uid = ?', uid).one().n;
    if (owned >= WORLD_CONFIG.maxPlotsPerPlayer) return { ok: false, code: 'plot_limit' };
    const current = this.sql.exec<{ owner_uid: string | null }>('SELECT owner_uid FROM plots WHERE id = ?', plotId).toArray()[0];
    if (!current) return { ok: false, code: 'bad_plot' };
    if (current.owner_uid) return { ok: false, code: 'plot_taken' };
    if (owned > 0) {
      const free = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM plots WHERE owner_uid IS NULL').one().n;
      if (free <= WORLD_CONFIG.reservedForNewcomers) return { ok: false, code: 'reserved' };
    }
    const price = plotPrice(def);
    if (this.balance(uid) < price) return { ok: false, code: 'insufficient_funds' };
    // Klaim plot hanya jika masih kosong (penjaga kedua selain urutan pesan room).
    const claimed = this.sql.exec('UPDATE plots SET owner_uid = ?, purchased_at = ?, price_paid = ? WHERE id = ? AND owner_uid IS NULL RETURNING id', uid, now, price, plotId).toArray();
    if (!claimed.length) return { ok: false, code: 'plot_taken' };
    const balance = this.charge(uid, price, 'beli_plot', plotId, now, gameMs);
    if (balance === null) throw new Error('saldo berubah di tengah transaksi'); // memicu rollback
    return { ok: true, plot: { id: plotId, ownerUid: uid, ownerName: this.nameOf(uid) }, wallet: balance };
  }

  private build(uid: string, plotId: string, typeId: string, now: number, gameMs: number): ActOutcome {
    const def = PLOT_BY_ID.get(plotId);
    if (!def) return { ok: false, code: 'bad_plot' };
    const type = BUILDING_BY_ID.get(typeId);
    if (!type || type.zone !== def.zone || !type.sizes.includes(def.size)) return { ok: false, code: 'bad_type' };
    const plot = this.sql.exec<{ owner_uid: string | null }>('SELECT owner_uid FROM plots WHERE id = ?', plotId).toArray()[0];
    if (!plot || plot.owner_uid !== uid) return { ok: false, code: 'not_owner' };
    const occupied = this.sql.exec('SELECT 1 AS x FROM buildings WHERE plot_id = ?', plotId).toArray();
    if (occupied.length) return { ok: false, code: 'plot_occupied' };
    if (this.forSaleOf(plotId)) return { ok: false, code: 'listed' };
    if (this.balance(uid) < type.buildCost) return { ok: false, code: 'insufficient_funds' };
    const id = this.newId();
    const ready = gameMs + type.buildMinutes * 60_000;
    this.sql.exec('INSERT INTO buildings (id, plot_id, owner_uid, type, level, started_game_ms, ready_game_ms, created_at, running, cycle_start_game_ms) VALUES (?, ?, ?, ?, 1, ?, ?, ?, 1, ?)', id, plotId, uid, typeId, gameMs, ready, now, ready);
    const balance = this.charge(uid, type.buildCost, 'bangun', `${plotId}:${typeId}`, now, gameMs);
    if (balance === null) throw new Error('saldo berubah di tengah transaksi');
    return { ok: true, building: this.buildingById(id)!, wallet: balance };
  }

  /** Tambah saldo + catat ledger (dipanggil di dalam transaksi). */
  credit(uid: string, amount: number, reason: string, ref: string | null, now: number, gameMs: number): number {
    const row = this.sql.exec<{ balance: number }>('UPDATE wallets SET balance = balance + ?, updated_at = ? WHERE uid = ? RETURNING balance', amount, now, uid).one();
    this.sql.exec('INSERT INTO ledger (uid, delta, balance_after, reason, ref, at, game_ms) VALUES (?, ?, ?, ?, ?, ?, ?)', uid, amount, row.balance, reason, ref, now, gameMs);
    return row.balance;
  }

  /** Total uang tercatat = jumlah saldo; dipakai test untuk memastikan tidak ada uang tercipta/hilang. */
  auditTotals(): { balances: number; ledger: number } {
    return {
      balances: this.sql.exec<{ s: number | null }>('SELECT SUM(balance) AS s FROM wallets').one().s ?? 0,
      ledger: this.sql.exec<{ s: number | null }>('SELECT SUM(delta) AS s FROM ledger').one().s ?? 0,
    };
  }
}
