/**
 * Produksi & gudang pribadi Multiplayer (M4) — logika server.
 *
 * Dihitung "malas" (lazy) seperti penjualan angkringan: saat pemilik masuk/beraksi atau saat ada yang membuka
 * snapshot dunia, server menghitung semua siklus produksi yang sudah lewat sejak terakhir dihitung —
 * termasuk saat pemilik offline. Batas waktu yang sudah dihitung (`cycle_start_game_ms`, `owner_upkeep.settled_day`)
 * maju di transaksi yang sama, sehingga siklus/pajak tidak pernah dihitung dua kali.
 *
 * Satu siklus hanya jadi jika SEMUA syarat terpenuhi saat itu: bahan input ada di gudang, gudang muat,
 * dan saldo cukup untuk biaya operasional. Jika tidak, bangunan berhenti dengan alasan (`halt`) dan
 * jam siklus dimulai ulang dari saat dihitung — produksi tidak berjalan "mundur" ketika bahan baru dibeli.
 */
import { npcBuyUnit, npcSellUnit, opCostFactor } from '../../../../src/multiplayer/shared/events/worldEvents';
import type { EventSrc } from '../../../../src/multiplayer/shared/events/worldEvents';
import type { ActMsg, BuildingState, InventoryMsg, StaffMsg } from '../../../../src/multiplayer/shared/protocol';
import {
  cycleRecipe,
  GOOD_BY_ID,
  goodShelfDays,
  PRODUCTION_CONFIG,
  storageCapacity,
  upgradeCost,
  type HaltReason,
} from '../../../../src/multiplayer/shared/production/productionRules';
import { PRODUCTION_STAFF_LIMITS } from '../../../../src/multiplayer/shared/staff/staffRules';
import { clampQ, effectiveQuality, processedQuality, QUALITY_CONFIG, rawOutputQuality, weightedQuality } from '../../../../src/multiplayer/shared/quality/qualityRules';
import { BUILDING_BY_ID } from '../../../../src/multiplayer/shared/world/buildings';
import { capacityLoss, demolishRefund } from '../../../../src/multiplayer/shared/world/demolishRules';
import { PLOT_BY_ID, WORLD_CONFIG } from '../../../../src/multiplayer/shared/world/worldConfig';
import { MS_PER_GAME_DAY } from '../../../../src/multiplayer/shared/worldClock';
import type { RoomStorageLike } from '../db/types';
import type { ProductionStaffSettings } from '../../../../src/multiplayer/shared/staff/staffRules';
import type { ActOutcome, WorldStore } from './WorldStore';

/** M17: rencana kerja Asisten Produksi selama satu settle pemilik (dibuat StaffStore). */
export interface ProdPlan {
  employeeId: string;
  name: string;
  /** Interval pemeriksaan (ms game). */
  step: number;
  settings: ProductionStaffSettings;
  state: { day: number; spent: number; qty: number; tickSlot: number; buySlots: Record<string, number>; warnDay: number; whSlot: number };
  /** Kebutuhan bahan untuk satu kali masak tiap menu aktif Asisten Angkringan (ikut dicadangkan). */
  stallNeeds: Record<string, number>;
  logs: {
    sold: Map<string, { qty: number; revenue: number; firstMs: number }>;
    excess: Map<string, { qty: number; revenue: number; firstMs: number }>;
    bought: Map<string, { qty: number; cost: number; firstMs: number }>;
    fails: Map<string, { reason: string; gameMs: number; detail?: string }>;
    paused: { plot: string; item: string; gameMs: number }[];
    resumed: { plot: string; gameMs: number }[];
    warn: { pct: number; gameMs: number } | null;
  };
}
export interface ProdAssistantHost {
  plan(uid: string, gameMs: number): ProdPlan | null;
  finish(uid: string, plan: ProdPlan, now: number, gameMs: number): void;
}

export type ProductionAct = Extract<ActMsg, { a: 'buyGoods' | 'sellGoods' | 'toggleBuilding' | 'upgradeBuilding' | 'demolish' }>;

interface BRow {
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

const dayOf = (gameMs: number) => Math.floor(gameMs / MS_PER_GAME_DAY);

/** Batch yang diambil dari gudang: jumlah, kedaluwarsa, kualitas tersimpan & efektif (setelah kesegaran). */
export interface Batch {
  qty: number;
  expires: number;
  quality: number;
  made: number;
  effective: number;
}

export class ProductionStore {
  /** Benih jadwal event dunia (= ID room). Diisi RoomCore. */
  eventSeed: () => EventSrc = () => '';
  /** M17: Asisten Produksi (diisi RoomCore). */
  assistant?: ProdAssistantHost;
  /** M14: dipanggil di awal setiap settle pemilik (gaji pegawai). Diisi RoomCore. */
  afterOwnerSettle?: (uid: string, now: number, gameMs: number) => void;
  /** Plot sedang ditawarkan di pasar lahan (M13) → bangunan dikunci. Diisi RoomCore bila tersedia. */
  listed?: (plotId: string) => boolean;
  constructor(
    private readonly storage: RoomStorageLike,
    private readonly world: WorldStore,
  ) {}

  private get sql() {
    return this.storage.sql;
  }

  // ------------------------------------------------------------------ gudang

  private hasReady(uid: string, type: string, gameMs: number): number {
    return this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM buildings WHERE owner_uid = ? AND type = ? AND ready_game_ms <= ?', uid, type, gameMs).one().n;
  }

  capacity(uid: string, gameMs: number): number {
    return storageCapacity(this.hasReady(uid, 'gudang', gameMs), this.hasReady(uid, 'cold_storage', gameMs));
  }

  used(uid: string): number {
    return this.sql.exec<{ s: number | null }>('SELECT SUM(qty) AS s FROM inventory WHERE uid = ?', uid).one().s ?? 0;
  }

  /** Jumlah barang yang masih layak di gudang. */
  amount(uid: string, item: string, gameMs: number): number {
    return this.sql.exec<{ s: number | null }>('SELECT SUM(qty) AS s FROM inventory WHERE uid = ? AND item = ? AND expires_game_ms > ?', uid, item, gameMs).one().s ?? 0;
  }

  /** Tambah barang sebagai batch baru (umur simpan dari jam masuk). Pemanggil wajib cek kapasitas. */
  add(uid: string, item: string, qty: number, gameMs: number, quality: number = QUALITY_CONFIG.npc): void {
    const good = GOOD_BY_ID.get(item);
    if (!good || qty <= 0) return;
    const cold = this.hasReady(uid, 'cold_storage', gameMs) > 0;
    this.sql.exec('INSERT INTO inventory (uid, item, qty, expires_game_ms, quality, made_game_ms) VALUES (?, ?, ?, ?, ?, ?)', uid, item, qty, gameMs + goodShelfDays(good, cold) * MS_PER_GAME_DAY, clampQ(quality), gameMs);
  }

  /** Ambil barang FEFO (yang paling cepat basi dulu). false (tanpa mengubah apa pun) jika kurang. */
  take(uid: string, item: string, qty: number, gameMs: number): boolean {
    return this.takeBatches(uid, item, qty, gameMs) !== null;
  }

  /** Seperti `take`, tetapi mengembalikan batch yang diambil (jumlah & kedaluwarsa) — dipakai pasar agar umur simpan ikut barang. */
  takeBatches(uid: string, item: string, qty: number, gameMs: number): Batch[] | null {
    if (qty <= 0) return [];
    if (this.amount(uid, item, gameMs) < qty) return null;
    let left = qty;
    const out: Batch[] = [];
    const rows = this.sql
      .exec<{ id: number; qty: number; exp: number; quality: number; made: number }>('SELECT id, qty, expires_game_ms AS exp, quality, made_game_ms AS made FROM inventory WHERE uid = ? AND item = ? AND expires_game_ms > ? ORDER BY expires_game_ms, id', uid, item, gameMs)
      .toArray();
    for (const r of rows) {
      if (left <= 0) break;
      const use = Math.min(r.qty, left);
      left -= use;
      out.push({ qty: use, expires: r.exp, quality: r.quality, made: r.made, effective: effectiveQuality(r.quality, r.made, r.exp, gameMs) });
      if (use === r.qty) this.sql.exec('DELETE FROM inventory WHERE id = ?', r.id);
      else this.sql.exec('UPDATE inventory SET qty = qty - ? WHERE id = ?', use, r.id);
    }
    return out;
  }

  /** Tambah batch dengan kedaluwarsa tertentu (barang dari pasar/kiriman). */
  addBatch(uid: string, item: string, qty: number, expires: number, quality: number = QUALITY_CONFIG.npc, made = 0): void {
    if (qty > 0) this.sql.exec('INSERT INTO inventory (uid, item, qty, expires_game_ms, quality, made_game_ms) VALUES (?, ?, ?, ?, ?, ?)', uid, item, qty, expires, clampQ(quality), made);
  }

  /** Barang yang sedang dalam perjalanan ke pemain ini (sudah dipesan → ruang gudang dicadangkan). */
  incoming(uid: string): number {
    return this.sql.exec<{ s: number | null }>('SELECT SUM(qty) AS s FROM shipments WHERE to_uid = ?', uid).one().s ?? 0;
  }

  /** Ruang kosong gudang setelah memperhitungkan kiriman yang sedang di jalan. */
  freeSpace(uid: string, gameMs: number): number {
    return this.capacity(uid, gameMs) - this.used(uid) - this.incoming(uid);
  }

  /** Kiriman yang sudah tiba masuk gudang (jika muat); yang basi di jalan dibuang. */
  private receive(uid: string, gameMs: number): void {
    const rows = this.sql
      .exec<{ id: number; item: string; qty: number; exp: number; quality: number; made: number }>('SELECT id, item, qty, expires_game_ms AS exp, quality, made_game_ms AS made FROM shipments WHERE to_uid = ? AND arrives_game_ms <= ? ORDER BY arrives_game_ms, id', uid, gameMs)
      .toArray();
    for (const r of rows) {
      if (r.exp <= gameMs) {
        this.sql.exec('DELETE FROM shipments WHERE id = ?', r.id);
        this.addDay(uid, dayOf(gameMs), 'wasted', r.qty);
        continue;
      }
      if (this.used(uid) + r.qty > this.capacity(uid, gameMs)) continue; // tunggu sampai ada ruang
      this.sql.exec('DELETE FROM shipments WHERE id = ?', r.id);
      this.addBatch(uid, r.item, r.qty, r.exp, r.quality, r.made);
    }
  }

  private addDay(uid: string, day: number, field: 'produced' | 'op_cost' | 'upkeep' | 'wasted', n: number): void {
    if (n <= 0) return;
    this.sql.exec(`INSERT INTO owner_days (uid, game_day, ${field}) VALUES (?, ?, ?) ON CONFLICT(uid, game_day) DO UPDATE SET ${field} = ${field} + excluded.${field}`, uid, day, n);
  }

  // ------------------------------------------------------------------ settle

  /** Hitung semua yang sudah lewat untuk satu pemilik (dalam transaksi sendiri). Mengembalikan bangunan yang berubah. */
  settleNow(uid: string, now: number, gameMs: number): BuildingState[] {
    return this.storage.transactionSync(() => this.settle(uid, now, gameMs));
  }

  /** Hitung untuk semua pemilik bangunan/plot (dipakai saat snapshot dunia dikirim). */
  settleAll(now: number, gameMs: number): { buildings: BuildingState[]; walletsChanged: string[] } {
    const owners = this.sql.exec<{ uid: string }>('SELECT DISTINCT owner_uid AS uid FROM plots WHERE owner_uid IS NOT NULL').toArray();
    const buildings: BuildingState[] = [];
    const walletsChanged: string[] = [];
    for (const o of owners) {
      const before = this.world.balance(o.uid);
      buildings.push(...this.settleNow(o.uid, now, gameMs));
      if (this.world.balance(o.uid) !== before) walletsChanged.push(o.uid);
    }
    return { buildings, walletsChanged };
  }

  /** Dipanggil di dalam transaksi. */
  settle(uid: string, now: number, gameMs: number): BuildingState[] {
    this.world.ensureWallet(uid, now, gameMs);
    // M14: gaji pegawai hari-hari yang lewat dibayar sebelum biaya produksi (urutan sama dengan pajak harian).
    this.afterOwnerSettle?.(uid, now, gameMs);
    // M17: Asisten Produksi (hanya bila bekerja: tidak dijeda/mogok).
    const plan = this.assistant?.plan(uid, gameMs) ?? null;
    const changed = new Map<string, BRow>();
    const unpaid = this.payDaily(uid, now, gameMs);
    const extra = new Map<string, BuildingState>();
    if (unpaid) {
      this.expire(uid, gameMs);
      this.receive(uid, gameMs);
      // Pajak/perawatan tidak terbayar penuh → semua produksi berhenti sampai pemilik menyalakannya lagi.
      for (const r of this.sql.exec<BRow>('SELECT * FROM buildings WHERE owner_uid = ? ORDER BY plot_id', uid).toArray()) {
        if (r.running && BUILDING_BY_ID.get(r.type)?.production) {
          this.sql.exec("UPDATE buildings SET running = 0, halt = 'funds', cycle_start_game_ms = ? WHERE id = ?", gameMs, r.id);
          changed.set(r.id, { ...r, running: 0, halt: 'funds', cycle_start_game_ms: gameMs });
        }
      }
    } else {
      if (plan) {
        // M18 (lockstep): waktu yang lewat dijalani per waktu periksa asisten — produksi sampai titik itu, lalu asisten
        // bekerja (jual hampir basi sebelum barang basi dibuang, beli bahan, atur gudang), lalu bangunan yang
        // penyebab berhentinya hilang dijalankan lagi. Hasilnya sama dengan bila pemilik online terus.
        const last = this.slotOf(plan, gameMs);
        let from = plan.state.tickSlot < 0 ? last - 1 : plan.state.tickSlot;
        from = Math.max(from, last - PRODUCTION_STAFF_LIMITS.maxCatchUpChecks);
        for (let slot = from + 1; slot <= last; slot++) this.assistStep(uid, plan, now, slot * plan.step, changed, extra);
        plan.state.tickSlot = last;
      }
      this.expire(uid, gameMs);
      this.receive(uid, gameMs);
      this.runAll(uid, now, gameMs, plan, changed);
    }
    const states = new Map([...changed.values()].map((r) => [r.id, this.toState(r)]));
    for (const [id, b] of extra) states.set(id, b);
    // Barang kedaluwarsa dibuang di atas → ruang gudang bisa kembali tersedia.
    if (!unpaid) for (const b of this.resume(uid, now, gameMs)) states.set(b.id, b);
    // Jeda dari asisten dilepas bila asisten tidak lagi mengelola gudang (dimatikan, dijeda, mogok, keluar).
    if (!plan?.settings.warehouse.on || !plan.settings.warehouse.pauseOverCap) {
      for (const r of this.sql.exec<BRow>("SELECT * FROM buildings WHERE owner_uid = ? AND running = 0 AND halt = 'assist'", uid).toArray()) {
        this.sql.exec('UPDATE buildings SET running = 1, halt = NULL, cycle_start_game_ms = ? WHERE id = ?', Math.max(gameMs, r.ready_game_ms), r.id);
        states.set(r.id, this.world.buildingById(r.id)!);
      }
    }
    if (plan) this.assistant!.finish(uid, plan, now, gameMs);
    // Kirim keadaan akhir (bukan keadaan sementara selama langkah).
    for (const id of states.keys()) states.set(id, this.world.buildingById(id)!);
    return [...states.values()];
  }

  /** Jalankan semua bangunan pemilik sampai `gameMs` (asisten membeli bahan di akhir siklus bila `plan`). */
  private runAll(uid: string, now: number, gameMs: number, plan: ProdPlan | null, changed: Map<string, BRow>): void {
    for (const r of this.sql.exec<BRow>('SELECT id, plot_id, owner_uid, type, level, ready_game_ms, running, halt, cycle_start_game_ms FROM buildings WHERE owner_uid = ? ORDER BY plot_id', uid).toArray()) {
      const after = this.runBuilding(r, now, gameMs, plan);
      if (after) changed.set(r.id, after);
    }
  }

  /** Satu waktu periksa Asisten Produksi pada `t` (≤ sekarang). */
  private assistStep(uid: string, plan: ProdPlan, now: number, t: number, changed: Map<string, BRow>, extra: Map<string, BuildingState>): void {
    if (plan.settings.sellExpiring.on) this.assistSellExpiringAt(uid, plan, now, t);
    this.expire(uid, t);
    this.receive(uid, t);
    this.runAll(uid, now, t, plan, changed);
    // Bangunan menyala (berjalan / berhenti karena bahan) yang bahannya kurang untuk siklus berikutnya → beli sekarang.
    // Bahan diambil di akhir siklus, jadi membeli lebih awal tidak rugi; menunggu berarti bangunan berhenti satu siklus.
    if (plan.settings.buyInputs.on) {
      for (const r of this.sql.exec<BRow>("SELECT * FROM buildings WHERE owner_uid = ? AND running = 1 AND (halt IS NULL OR halt = 'inputs') AND ready_game_ms <= ? ORDER BY plot_id", uid, t).toArray()) {
        const cyc = cycleRecipe(BUILDING_BY_ID.get(r.type)!, r.level);
        if (cyc && Object.entries(cyc.inputs).some(([item, q]) => this.amount(uid, item, t) < q)) this.assistBuy(uid, plan, r, cyc, t, this.world.balance(uid));
      }
    }
    if (plan.settings.warehouse.on) for (const b of this.assistWarehouse(uid, plan, now, t)) extra.set(b.id, b);
    for (const b of this.resume(uid, now, t)) extra.set(b.id, b);
  }

  /** M17: data layar pengaturan Asisten Produksi — bangunan produksi (bahan/hasil) & isi gudang. */
  assistContext(uid: string, gameMs: number): NonNullable<StaffMsg['production']> {
    const buildings = this.sql
      .exec<BRow>('SELECT * FROM buildings WHERE owner_uid = ? ORDER BY plot_id', uid)
      .toArray()
      .flatMap((r) => {
        const cyc = cycleRecipe(BUILDING_BY_ID.get(r.type)!, r.level);
        return cyc ? [{ id: r.id, plot: r.plot_id, type: r.type, level: r.level, inputs: cyc.inputs, outputs: Object.keys(cyc.outputs) }] : [];
      });
    const items = this.sql
      .exec<{ item: string; q: number; e: number }>('SELECT item, SUM(qty) AS q, MIN(expires_game_ms) AS e FROM inventory WHERE uid = ? AND qty > 0 AND expires_game_ms > ? GROUP BY item ORDER BY item', uid, gameMs)
      .toArray()
      .map((r) => ({ id: r.item, qty: r.q, nextExpiryGameMs: r.e }));
    return { capacity: this.capacity(uid, gameMs), used: this.used(uid) + this.incoming(uid), buildings, items };
  }

  // ------------------------------------------------------------------ M17: Asisten Produksi

  /**
   * Stok yang TIDAK boleh dijual asisten: bahan siklus berikutnya bangunan yang menyala, jatah kontrak pemasok aktif
   * (sebagai penjual) per hari, dan bahan satu kali masak tiap menu aktif Asisten Angkringan.
   */
  reservedFor(uid: string, plan: ProdPlan | null): Map<string, number> {
    const out = new Map<string, number>();
    const add = (item: string, q: number) => out.set(item, (out.get(item) ?? 0) + q);
    for (const b of this.sql.exec<{ type: string; level: number }>('SELECT type, level FROM buildings WHERE owner_uid = ? AND running = 1', uid).toArray()) {
      const cyc = cycleRecipe(BUILDING_BY_ID.get(b.type)!, b.level);
      if (cyc) for (const [item, q] of Object.entries(cyc.inputs)) add(item, q);
    }
    for (const c of this.sql.exec<{ item: string; qty_per_day: number }>("SELECT item, qty_per_day FROM contracts WHERE seller_uid = ? AND status = 'active'", uid).toArray()) add(c.item, c.qty_per_day);
    for (const [item, q] of Object.entries(plan?.stallNeeds ?? {})) add(item, q);
    return out;
  }

  private slotOf(plan: ProdPlan, gameMs: number): number {
    return Math.floor(gameMs / plan.step);
  }

  private resetDay(plan: ProdPlan, atMs: number): void {
    const day = dayOf(atMs);
    if (plan.state.day !== day) {
      plan.state.day = day;
      plan.state.spent = 0;
      plan.state.qty = 0;
    }
  }

  /** Jual batch FEFO `item` ke NPC (maks. `qty`, hanya yang belum basi pada `atMs`). Mengembalikan [terjual, uang]. */
  private sellToNpc(uid: string, item: string, qty: number, atMs: number, filter: (b: { exp: number }) => boolean, now: number, reason: string): [number, number] {
    const good = GOOD_BY_ID.get(item);
    if (!good || qty <= 0) return [0, 0];
    const rows = this.sql
      .exec<{ id: number; qty: number; exp: number }>('SELECT id, qty, expires_game_ms AS exp FROM inventory WHERE uid = ? AND item = ? AND expires_game_ms > ? AND qty > 0 ORDER BY expires_game_ms, id', uid, item, atMs)
      .toArray();
    let left = qty;
    let sold = 0;
    for (const r of rows) {
      if (left <= 0) break;
      if (!filter(r)) continue;
      const use = Math.min(r.qty, left);
      if (use === r.qty) this.sql.exec('DELETE FROM inventory WHERE id = ?', r.id);
      else this.sql.exec('UPDATE inventory SET qty = qty - ? WHERE id = ?', use, r.id);
      left -= use;
      sold += use;
    }
    if (!sold) return [0, 0];
    const unit = npcSellUnit(good, this.eventSeed(), atMs);
    this.world.credit(uid, unit * sold, reason, `${item}x${sold}`, now, atMs);
    return [sold, unit * sold];
  }

  /** B. Jual barang hampir basi pada waktu periksa `t` (kecuali stok yang dicadangkan). */
  private assistSellExpiringAt(uid: string, plan: ProdPlan, now: number, t: number): void {
    const window = plan.settings.sellExpiring.hours * 60 * 60_000;
    const reserved = this.reservedFor(uid, plan);
    const items = this.sql.exec<{ item: string }>('SELECT DISTINCT item FROM inventory WHERE uid = ? AND expires_game_ms > ? AND expires_game_ms <= ? AND qty > 0', uid, t, t + window).toArray();
    for (const { item } of items) {
      const free = this.amount(uid, item, t) - (reserved.get(item) ?? 0);
      if (free <= 0) {
        plan.logs.fails.set(`sell:${item}`, { reason: 'reserved', gameMs: t, detail: item });
        continue;
      }
      const [sold, revenue] = this.sellToNpc(uid, item, free, t, (x) => x.exp <= t + window, now, 'asisten_jual');
      if (!sold) continue;
      const l = plan.logs.sold.get(item) ?? { qty: 0, revenue: 0, firstMs: t };
      l.qty += sold;
      l.revenue += revenue;
      plan.logs.sold.set(item, l);
    }
  }

  /**
   * C. Beli bahan input bangunan `r` yang kurang untuk satu siklus pada `atMs`: sampai target (min. kebutuhan siklus),
   * sekali per bahan per waktu periksa, dalam batas harga, anggaran & jumlah per hari game, ruang gudang, dan `available`
   * (saldo yang belum terpakai biaya siklus sebelumnya). Mengembalikan uang yang dipakai.
   */
  private assistBuy(uid: string, plan: ProdPlan, r: BRow, cyc: { inputs: Record<string, number> }, atMs: number, available: number): number {
    const s = plan.settings.buyInputs;
    if (!s.on) return 0;
    if (s.buildings.length && !s.buildings.includes(r.id)) return 0;
    this.resetDay(plan, atMs);
    const slot = this.slotOf(plan, atMs);
    let spentNow = 0;
    for (const [item, need] of Object.entries(cyc.inputs)) {
      const have = this.amount(uid, item, atMs);
      if (have >= need) continue;
      // Bahan tanpa aturan = diizinkan dengan target satu siklus (pemain sudah menyalakan "beli bahan" untuk bangunan ini).
      const rule = s.items[item] ?? { on: true, min: 0, target: need };
      if (!rule.on) {
        plan.logs.fails.set(`buy:${item}`, { reason: 'not_allowed', gameMs: atMs, detail: item });
        continue;
      }
      if (plan.state.buySlots[item] === slot) continue; // sudah dicoba di waktu periksa ini
      plan.state.buySlots[item] = slot;
      const good = GOOD_BY_ID.get(item);
      if (!good) continue;
      const unit = npcBuyUnit(good, this.eventSeed(), atMs);
      if (unit > Math.ceil((good.unitPrice * s.maxPricePct) / 100)) {
        plan.logs.fails.set(`buy:${item}`, { reason: 'price', gameMs: atMs, detail: item });
        continue;
      }
      let qty = Math.max(rule.target, need) - have;
      qty = Math.min(qty, s.maxQtyPerDay - plan.state.qty, this.freeSpace(uid, atMs));
      const money = Math.min(s.dailyBudget - plan.state.spent, available - spentNow);
      qty = Math.min(qty, Math.floor(money / unit));
      // Beli sebagian tidak berguna bila tetap kurang untuk satu siklus.
      if (qty < need - have) {
        const reason = s.maxQtyPerDay - plan.state.qty < need - have ? 'qty_limit' : this.freeSpace(uid, atMs) < need - have ? 'storage' : s.dailyBudget - plan.state.spent < unit * (need - have) ? 'budget' : 'funds';
        plan.logs.fails.set(`buy:${item}`, { reason, gameMs: atMs, detail: item });
        continue;
      }
      const after = this.world.charge(uid, unit * qty, 'asisten_beli', `${item}x${qty}`, Date.now(), atMs);
      if (after === null) {
        plan.logs.fails.set(`buy:${item}`, { reason: 'funds', gameMs: atMs, detail: item });
        continue;
      }
      this.add(uid, item, qty, atMs);
      spentNow += unit * qty;
      plan.state.spent += unit * qty;
      plan.state.qty += qty;
      plan.logs.fails.delete(`buy:${item}`);
      const l = plan.logs.bought.get(item) ?? { qty: 0, cost: 0, firstMs: atMs };
      l.qty += qty;
      l.cost += unit * qty;
      plan.logs.bought.set(item, l);
    }
    return spentNow;
  }

  /**
   * A. Manajemen gudang (sekali per waktu periksa): barang di atas batas → jual kelebihannya bila diizinkan (kecuali yang
   * dicadangkan); jeda bangunan yang semua hasilnya sudah di atas batas & lanjutkan lagi saat turun di bawah batas;
   * peringatan sekali per hari bila gudang hampir penuh. Tidak pernah membuang barang.
   */
  private assistWarehouse(uid: string, plan: ProdPlan, now: number, gameMs: number): BuildingState[] {
    const slot = this.slotOf(plan, gameMs);
    if (plan.state.whSlot === slot) return [];
    plan.state.whSlot = slot;
    const w = plan.settings.warehouse;
    const reserved = this.reservedFor(uid, plan);
    for (const [item, c] of Object.entries(w.caps)) {
      if (c.cap <= 0 && !c.sellExcess) continue;
      const have = this.amount(uid, item, gameMs);
      if (have <= c.cap) continue;
      if (!c.sellExcess) {
        plan.logs.fails.set(`cap:${item}`, { reason: 'over_cap', gameMs, detail: item });
        continue;
      }
      const sellable = Math.min(have - c.cap, have - (reserved.get(item) ?? 0));
      if (sellable <= 0) continue;
      const [sold, revenue] = this.sellToNpc(uid, item, sellable, gameMs, () => true, now, 'asisten_jual');
      if (!sold) continue;
      const l = plan.logs.excess.get(item) ?? { qty: 0, revenue: 0, firstMs: gameMs };
      l.qty += sold;
      l.revenue += revenue;
      plan.logs.excess.set(item, l);
    }
    const out: BuildingState[] = [];
    if (w.pauseOverCap) {
      const over = (item: string) => {
        const c = w.caps[item];
        return !!c && c.cap > 0 && this.amount(uid, item, gameMs) >= c.cap;
      };
      for (const r of this.sql.exec<BRow>('SELECT * FROM buildings WHERE owner_uid = ? AND ready_game_ms <= ?', uid, gameMs).toArray()) {
        const cyc = cycleRecipe(BUILDING_BY_ID.get(r.type)!, r.level);
        if (!cyc) continue;
        const outs = Object.keys(cyc.outputs);
        if (r.running === 1 && r.halt !== 'funds' && outs.every(over)) {
          this.sql.exec("UPDATE buildings SET running = 0, halt = 'assist', cycle_start_game_ms = ? WHERE id = ?", gameMs, r.id);
          plan.logs.paused.push({ plot: r.plot_id, item: outs[0]!, gameMs });
          out.push(this.world.buildingById(r.id)!);
        } else if (r.running === 0 && r.halt === 'assist' && !outs.some(over)) {
          this.sql.exec('UPDATE buildings SET running = 1, halt = NULL, cycle_start_game_ms = ? WHERE id = ?', Math.max(gameMs, r.ready_game_ms), r.id);
          plan.logs.resumed.push({ plot: r.plot_id, gameMs });
          out.push(this.world.buildingById(r.id)!);
        }
      }
    }
    const cap = this.capacity(uid, gameMs);
    const pct = cap > 0 ? Math.round(((this.used(uid) + this.incoming(uid)) / cap) * 100) : 0;
    if (pct >= w.warnPct && plan.state.warnDay !== dayOf(gameMs)) {
      plan.state.warnDay = dayOf(gameMs);
      plan.logs.warn = { pct, gameMs };
    }
    return out;
  }

  /**
   * Lanjutkan bangunan yang berhenti karena gudang penuh / bahan kurang / saldo kurang begitu penyebabnya hilang
   * (mis. setelah menjual, memasak, memasang di etalase, membeli bahan, atau mendapat uang). Jam siklus mulai dari sekarang.
   */
  resume(uid: string, now: number, gameMs: number): BuildingState[] {
    const halted = this.sql.exec<BRow>("SELECT * FROM buildings WHERE owner_uid = ? AND running = 1 AND halt IN ('storage', 'inputs', 'funds')", uid).toArray();
    if (!halted.length) return [];
    const out: BuildingState[] = [];
    const cap = this.capacity(uid, gameMs);
    let balance = this.world.balance(uid);
    for (const r of halted) {
      const cyc = cycleRecipe(BUILDING_BY_ID.get(r.type)!, r.level);
      if (!cyc) continue;
      const inSum = Object.values(cyc.inputs).reduce((a, b) => a + b, 0);
      const outSum = Object.values(cyc.outputs).reduce((a, b) => a + b, 0);
      const okStorage = this.used(uid) + this.incoming(uid) - inSum + outSum <= cap;
      const okInputs = Object.entries(cyc.inputs).every(([item, q]) => this.amount(uid, item, gameMs) >= q);
      const okFunds = balance >= Math.ceil(cyc.opCost * opCostFactor(this.eventSeed(), gameMs));
      if (!(okStorage && okInputs && okFunds)) continue;
      this.sql.exec('UPDATE buildings SET halt = NULL, cycle_start_game_ms = ? WHERE id = ?', Math.max(gameMs, r.ready_game_ms), r.id);
      out.push(this.toState({ ...r, halt: null }));
    }
    void now;
    return out;
  }

  /** Lanjutkan produksi dalam transaksi sendiri (setelah aksi angkringan/pasar yang memakai gudang). */
  resumeNow(uid: string, now: number, gameMs: number): BuildingState[] {
    return this.storage.transactionSync(() => this.resume(uid, now, gameMs));
  }

  private expire(uid: string, gameMs: number): void {
    const dead = this.sql.exec<{ s: number | null }>('SELECT SUM(qty) AS s FROM inventory WHERE uid = ? AND expires_game_ms <= ?', uid, gameMs).one().s ?? 0;
    if (dead > 0) {
      this.sql.exec('DELETE FROM inventory WHERE uid = ? AND expires_game_ms <= ?', uid, gameMs);
      this.addDay(uid, dayOf(gameMs), 'wasted', dead);
    }
    this.sql.exec('DELETE FROM inventory WHERE uid = ? AND qty = 0', uid);
  }

  /** Pajak lahan + perawatan gudang per hari game yang sudah lewat. true jika ada yang tidak terbayar. */
  private payDaily(uid: string, now: number, gameMs: number): boolean {
    const today = dayOf(gameMs);
    const row = this.sql.exec<{ settled_day: number }>('SELECT settled_day FROM owner_upkeep WHERE uid = ?', uid).toArray()[0];
    if (!row) {
      // Hari pertama gratis: tagihan dimulai hari game berikutnya.
      this.sql.exec('INSERT INTO owner_upkeep (uid, settled_day) VALUES (?, ?)', uid, today);
      return false;
    }
    if (row.settled_day >= today) return false;
    // M14 (perbaikan): semua hari yang lewat ditagih. Dulu dibatasi 7 hari lalu sisanya hilang (pajak "dimaafkan"
    // bila pemain offline lama). Tagihan dihitung sekali (perkalian), jadi tidak ada beban CPU tambahan.
    const days = today - row.settled_day;
    const plots = this.sql.exec<{ id: string }>('SELECT id FROM plots WHERE owner_uid = ?', uid).toArray();
    let perDay = 0;
    for (const p of plots) {
      const def = PLOT_BY_ID.get(p.id);
      if (def) perDay += WORLD_CONFIG.plotSizes[def.size].dailyTax;
    }
    for (const b of this.sql.exec<{ type: string }>('SELECT type FROM buildings WHERE owner_uid = ? AND ready_game_ms <= ?', uid, gameMs).toArray()) {
      perDay += BUILDING_BY_ID.get(b.type)?.dailyUpkeep ?? 0;
    }
    this.sql.exec('UPDATE owner_upkeep SET settled_day = ? WHERE uid = ?', today, uid);
    const due = perDay * days;
    if (due <= 0) return false;
    const pay = Math.min(due, this.world.balance(uid));
    if (pay > 0) this.world.charge(uid, pay, 'pajak_perawatan', `${days}h`, now, gameMs);
    this.addDay(uid, today, 'upkeep', pay);
    return pay < due;
  }

  private runBuilding(r: BRow, now: number, gameMs: number, plan: ProdPlan | null = null): BRow | null {
    const type = BUILDING_BY_ID.get(r.type);
    const cyc = type ? cycleRecipe(type, r.level) : null;
    if (!cyc || !r.running || r.ready_game_ms > gameMs) return null;
    const len = cyc.cycleMinutes * 60_000;
    const start = Math.max(r.cycle_start_game_ms, r.ready_game_ms);
    const maxCycles = Math.max(1, Math.floor((PRODUCTION_CONFIG.maxCatchUpDays * MS_PER_GAME_DAY) / len));
    const due = Math.min(Math.floor((gameMs - start) / len), maxCycles);
    if (due <= 0) return null;
    const uid = r.owner_uid;
    const cap = this.capacity(uid, gameMs);
    const inSum = Object.values(cyc.inputs).reduce((a, b) => a + b, 0);
    const outSum = Object.values(cyc.outputs).reduce((a, b) => a + b, 0);
    let balance = this.world.balance(uid);
    let cost = 0;
    let done = 0;
    let halt: HaltReason | null = null;
    for (let i = 0; i < due; i++) {
      const end = start + len * (i + 1);
      // M17: bahan kurang → Asisten Produksi mencoba membeli (juga saat offline), memakai saldo yang belum terpakai.
      if (plan && Object.entries(cyc.inputs).some(([item, q]) => this.amount(uid, item, end) < q)) balance -= this.assistBuy(uid, plan, r, cyc, end, balance);
      if (Object.entries(cyc.inputs).some(([item, q]) => this.amount(uid, item, end) < q)) halt = 'inputs';
      else if (this.used(uid) + this.incoming(uid) - inSum + outSum > cap) halt = 'storage';
      else if (balance < Math.ceil(cyc.opCost * opCostFactor(this.eventSeed(), end))) halt = 'funds';
      if (halt) break;
      // M6: hasil bahan mentah bermutu sesuai level; hasil olahan mengikuti mutu bahan masuk + bonus level.
      const used: { qty: number; quality: number }[] = [];
      for (const [item, q] of Object.entries(cyc.inputs)) for (const b of this.takeBatches(uid, item, q, end) ?? []) used.push({ qty: b.qty, quality: b.effective });
      const outQ = used.length ? processedQuality(weightedQuality(used), r.level) : rawOutputQuality(r.level);
      for (const [item, q] of Object.entries(cyc.outputs)) this.add(uid, item, q, end, outQ);
      // M9: event "listrik mahal" menaikkan biaya operasional siklus yang selesai saat event berlangsung.
      const op = Math.ceil(cyc.opCost * opCostFactor(this.eventSeed(), end));
      balance -= op;
      cost += op;
      done++;
      this.addDay(uid, dayOf(end), 'produced', outSum);
      this.addDay(uid, dayOf(end), 'op_cost', op);
    }
    if (cost > 0) {
      const after = this.world.charge(uid, cost, 'produksi', `${r.plot_id}x${done}`, now, gameMs);
      if (after === null) throw new Error('saldo berubah di tengah transaksi');
    }
    // Berhenti → jam siklus mulai ulang dari sekarang; berjalan → maju sebanyak siklus yang jadi.
    const nextStart = halt ? gameMs : start + done * len;
    if (nextStart === r.cycle_start_game_ms && halt === r.halt) return null;
    this.sql.exec('UPDATE buildings SET halt = ?, cycle_start_game_ms = ? WHERE id = ?', halt, nextStart, r.id);
    // Tetap berhenti karena alasan yang sama → tidak perlu disiarkan ulang.
    if (halt && halt === r.halt) return null;
    return { ...r, halt, cycle_start_game_ms: nextStart };
  }

  private toState(r: BRow): BuildingState {
    return this.world.buildingById(r.id)!;
  }

  // ------------------------------------------------------------------ tampilan

  view(uid: string, gameMs: number): InventoryMsg {
    const raw = this.sql
      .exec<{ item: string; qty: number; exp: number; quality: number; made: number }>('SELECT item, qty, expires_game_ms AS exp, quality, made_game_ms AS made FROM inventory WHERE uid = ? AND expires_game_ms > ? AND qty > 0 ORDER BY item', uid, gameMs)
      .toArray();
    const groups = new Map<string, { qty: number; exp: number; parts: { qty: number; quality: number }[] }>();
    for (const r of raw) {
      const g = groups.get(r.item) ?? { qty: 0, exp: Infinity, parts: [] };
      g.qty += r.qty;
      g.exp = Math.min(g.exp, r.exp);
      g.parts.push({ qty: r.qty, quality: effectiveQuality(r.quality, r.made, r.exp, gameMs) });
      groups.set(r.item, g);
    }
    const rows = [...groups].map(([item, g]) => ({ item, qty: g.qty, exp: g.exp, quality: weightedQuality(g.parts) }));
    const day = dayOf(gameMs);
    const d = this.sql.exec<{ produced: number; op_cost: number; upkeep: number; wasted: number }>('SELECT produced, op_cost, upkeep, wasted FROM owner_days WHERE uid = ? AND game_day = ?', uid, day).toArray()[0];
    return {
      t: 'inv',
      items: rows.map((r) => ({ item: r.item, qty: r.qty, expiresGameMs: r.exp, quality: r.quality })),
      capacity: this.capacity(uid, gameMs),
      used: this.used(uid),
      today: { day, produced: d?.produced ?? 0, opCost: d?.op_cost ?? 0, upkeep: d?.upkeep ?? 0, wasted: d?.wasted ?? 0 },
    };
  }

  // ------------------------------------------------------------------ aksi

  act(uid: string, msg: ProductionAct, now: number, gameMs: number): ActOutcome {
    return this.world.runAction(uid, msg, now, gameMs, () => {
      const changed = this.settle(uid, now, gameMs);
      const out = this.handle(uid, msg, now, gameMs);
      if (!out.ok) return out;
      const all = new Map(changed.map((b) => [b.id, b]));
      for (const b of out.buildings ?? []) all.set(b.id, b);
      // Aksi bisa mengosongkan gudang (jual ke NPC) → bangunan yang berhenti karena gudang penuh langsung jalan lagi.
      for (const b of this.resume(uid, now, gameMs)) all.set(b.id, b);
      // Bangunan yang baru dihancurkan tidak boleh ikut disiarkan sebagai "berubah" (akan muncul lagi di client).
      if (out.gone) all.delete(out.gone.buildingId);
      return { ...out, buildings: [...all.values()], invOf: uid };
    });
  }

  private handle(uid: string, msg: ProductionAct, now: number, gameMs: number): ActOutcome {
    switch (msg.a) {
      case 'buyGoods': {
        const good = GOOD_BY_ID.get(msg.item);
        if (!good) return { ok: false, code: 'bad_item' };
        if (this.freeSpace(uid, gameMs) < msg.qty) return { ok: false, code: 'storage_full' };
        const balance = this.world.charge(uid, npcBuyUnit(good, this.eventSeed(), gameMs) * msg.qty, 'beli_bahan', `${good.id}x${msg.qty}`, now, gameMs);
        if (balance === null) return { ok: false, code: 'insufficient_funds' };
        this.add(uid, good.id, msg.qty, gameMs);
        return { ok: true, wallet: balance };
      }
      case 'sellGoods': {
        const good = GOOD_BY_ID.get(msg.item);
        if (!good) return { ok: false, code: 'bad_item' };
        if (!this.take(uid, good.id, msg.qty, gameMs)) return { ok: false, code: 'not_enough' };
        const balance = this.world.credit(uid, npcSellUnit(good, this.eventSeed(), gameMs) * msg.qty, 'jual_bahan', `${good.id}x${msg.qty}`, now, gameMs);
        return { ok: true, wallet: balance };
      }
      case 'toggleBuilding': {
        const b = this.sql.exec<BRow>('SELECT * FROM buildings WHERE id = ?', msg.building).toArray()[0];
        if (!b) return { ok: false, code: 'bad_building' };
        if (b.owner_uid !== uid) return { ok: false, code: 'not_owner' };
        if (!BUILDING_BY_ID.get(b.type)?.production) return { ok: false, code: 'bad_building' };
        // Menyalakan = siklus baru mulai sekarang (atau saat konstruksi selesai).
        this.sql.exec('UPDATE buildings SET running = ?, halt = ?, cycle_start_game_ms = ? WHERE id = ?', msg.on ? 1 : 0, msg.on ? null : 'paused', Math.max(gameMs, b.ready_game_ms), b.id);
        return { ok: true, buildings: [this.world.buildingById(b.id)!] };
      }
      case 'upgradeBuilding': {
        const b = this.sql.exec<BRow>('SELECT * FROM buildings WHERE id = ?', msg.building).toArray()[0];
        if (!b) return { ok: false, code: 'bad_building' };
        if (b.owner_uid !== uid) return { ok: false, code: 'not_owner' };
        const type = BUILDING_BY_ID.get(b.type);
        if (!type?.production) return { ok: false, code: 'bad_building' };
        if (b.ready_game_ms > gameMs) return { ok: false, code: 'not_ready' };
        // M13: isi penawaran lahan tidak boleh berubah selama ditawarkan.
        if (this.listed?.(b.plot_id)) return { ok: false, code: 'listed' };
        const cost = upgradeCost(type, b.level);
        if (cost === null) return { ok: false, code: 'max_level' };
        const balance = this.world.charge(uid, cost, 'upgrade_bangunan', `${b.plot_id}:${b.level + 1}`, now, gameMs);
        if (balance === null) return { ok: false, code: 'insufficient_funds' };
        this.sql.exec('UPDATE buildings SET level = level + 1 WHERE id = ?', b.id);
        return { ok: true, wallet: balance, buildings: [this.world.buildingById(b.id)!] };
      }
      case 'demolish': {
        // Produksi & pajak pemilik sudah dihitung sampai sekarang oleh `act` (siklus yang selesai sudah di gudang).
        const b = this.sql.exec<BRow>('SELECT * FROM buildings WHERE id = ?', msg.building).toArray()[0];
        if (!b) return { ok: false, code: 'bad_building' };
        if (b.owner_uid !== uid) return { ok: false, code: 'not_owner' };
        const type = BUILDING_BY_ID.get(b.type);
        if (!type) return { ok: false, code: 'bad_building' };
        if (this.listed?.(b.plot_id)) return { ok: false, code: 'listed' };
        const building = b.ready_game_ms > gameMs;
        // Gudang/Cold storage: isi gudang (termasuk kiriman di jalan) harus muat di kapasitas yang tersisa.
        const loss = capacityLoss(b.type, building);
        if (loss > 0 && this.used(uid) + this.incoming(uid) > this.capacity(uid, gameMs) - loss) return { ok: false, code: 'storage_overflow' };
        const refund = demolishRefund(type, b.level, building);
        const del = this.sql.exec('DELETE FROM buildings WHERE id = ? AND owner_uid = ? RETURNING id', b.id, uid).toArray();
        if (!del.length) return { ok: false, code: 'bad_building' };
        const balance = refund > 0 ? this.world.credit(uid, refund, building ? 'batal_bangun' : 'bongkar_bangunan', `${b.plot_id}:${b.type}:${b.level}`, now, gameMs) : this.world.balance(uid);
        return { ok: true, wallet: balance, gone: { plotId: b.plot_id, buildingId: b.id } };
      }
    }
  }
}
