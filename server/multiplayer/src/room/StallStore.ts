/**
 * Angkringan pribadi Multiplayer (M3; kualitas & resep sendiri M6) — logika server.
 *
 * - Setiap anggota room punya satu angkringan (dibuat otomatis di lokasi awal).
 * - Penjualan dihitung server per JAM GAME, 24 jam, juga saat pemilik offline ("settle").
 *   Jam yang sudah dihitung dicatat di `settled_hour` dalam transaksi yang sama → tidak pernah dihitung dua kali.
 * - Yang disimpan hanya ringkasan per hari game (`stall_days`) + satu baris ledger penjualan & sewa per settle,
 *   bukan baris per pelanggan (hemat kuota tulis Durable Object).
 * - Aksi pemilik (masak, harga, upgrade, pindah lokasi) memakai runAction (atomik & idempotent).
 *   Tidak ada aksi yang menerima "uid pemilik" dari client: aksi selalu untuk angkringan pengirim,
 *   sehingga pengunjung tidak mungkin mengubah angkringan orang lain.
 */
import { buyFactor, demandFactor, eventUnitCost } from '../../../../src/multiplayer/shared/events/worldEvents';
import type { EventSrc } from '../../../../src/multiplayer/shared/events/worldEvents';
import { competitionFactor, nextReputation, RIVALRY_CONFIG } from '../../../../src/multiplayer/shared/rivalry/rivalryRules';
import type { RankMsg, ActMsg, OwnRecipeView, StallMsg } from '../../../../src/multiplayer/shared/protocol';
import {
  compatibility,
  extraAllowed,
  maxLicenseFee,
  normalizeRecipeName,
  orderBonus,
  ownAsRecipe,
  QUALITY_CONFIG,
  qualityFactor,
  recipeNameOk,
  TIER_BONUS,
  weightedQuality,
  type Tier,
} from '../../../../src/multiplayer/shared/quality/qualityRules';
import {
  businessLevel,
  hashString,
  LOCATION_BY_ID,
  popularityFactor,
  portionShelfDays,
  priceBounds,
  priceFactor,
  RECIPE_BY_ID,
  recipeUnlocked,
  rng,
  type MpRecipe,
  STALL_CONFIG,
  ingredientUnitCost,
  UPGRADE_BY_ID,
  upgradeBlock,
  upgradeEffect,
  type StallFacts,
} from '../../../../src/multiplayer/shared/stall/stallRules';
import { MS_PER_GAME_DAY, MS_PER_GAME_HOUR } from '../../../../src/multiplayer/shared/worldClock';
import type { RoomStorageLike } from '../db/types';
import type { CookFail, StallStaffSettings } from '../../../../src/multiplayer/shared/staff/staffRules';
import type { ActOutcome, WorldStore } from './WorldStore';

interface StallRow {
  uid: string;
  location_id: string;
  upgrades: string;
  popularity: number;
  reputation: number;
  opened_game_ms: number;
  settled_hour: number;
  unlocked: string;
}
interface StockRow {
  id: number;
  recipe_id: string;
  qty: number;
  expires_game_ms: number;
  quality: number;
}
interface OwnRow {
  id: string;
  uid: string;
  name: string;
  base: string;
  extras: string;
  tier: string;
  share: string;
  fee: number;
}
interface DayAgg {
  qualitySum?: number;
  priceRatioSum?: number;
  customers: number;
  sold: number;
  lost: number;
  revenue: number;
  rent: number;
  wasted: number;
  /** M16: pelanggan tambahan dari Asisten Promosi. */
  promoCustomers?: number;
  promoSold?: number;
  promoRevenue?: number;
}

/** M15: rencana kerja Asisten Angkringan selama satu settle (dibuat StaffStore). */
export interface AutoCookPlan {
  employeeId: string;
  name: string;
  jobsPerHour: number;
  settings: StallStaffSettings;
  /** Belanja (beli bahan NPC + lisensi) hari game `spentDay` — dibatasi `settings.dailyBudget`. */
  spentDay: number;
  spent: number;
  /** Hasil kerja settle ini per resep (untuk riwayat). */
  done: Map<string, { jobs: number; portions: number; firstMs: number }>;
  /** Kegagalan per resep (alasan & jam) — dicatat sekali per menu per hari game. */
  fails: Map<string, { reason: CookFail; gameMs: number; detail?: string }>;
}
export interface AutoCookHost {
  plan(uid: string): AutoCookPlan | null;
  finish(uid: string, plan: AutoCookPlan, now: number, gameMs: number): void;
}

export type StallAct = Extract<ActMsg, { a: 'cook' | 'setPrice' | 'upgrade' | 'move' | 'createRecipe' | 'deleteRecipe' | 'shareRecipe' | 'licenseRecipe' | 'dropLicense' }>;

/** Gudang pribadi (M4) yang dipakai saat memasak. Diisi RoomCore. */
export interface PantryLike {
  amount(uid: string, item: string, gameMs: number): number;
  take(uid: string, item: string, qty: number, gameMs: number): boolean;
  /** M6: ambil batch FEFO beserta kualitas efektifnya. */
  takeBatches(uid: string, item: string, qty: number, gameMs: number): { qty: number; effective: number }[] | null;
}

export class StallStore {
  pantry: PantryLike | null = null;
  /** Benih jadwal event dunia (= ID room). Diisi RoomCore. */
  eventSeed: () => EventSrc = () => '';
  /** Dipanggil di akhir setiap settle (dalam transaksi yang sama) — dipakai bagi hasil investasi (M7). */
  afterSettle: ((uid: string, now: number, gameMs: number) => void) | null = null;

  constructor(
    private readonly storage: RoomStorageLike,
    private readonly world: WorldStore,
    private readonly nameOf: (uid: string) => string,
  ) {}

  /** M15: Asisten Angkringan (diisi RoomCore). Tanpa ini, penjualan dihitung persis seperti sebelumnya. */
  autoCook?: AutoCookHost;
  /** M16: tambahan peluang kedatangan dari Asisten Promosi yang sedang bekerja (0 = tidak ada). Diisi RoomCore. */
  promoBonus?: (uid: string) => number;
  /** Dipanggil sebelum penjualan dihitung (gaji pegawai → status mogok/aktif terbaru). */
  beforeSettle?: (uid: string, now: number, gameMs: number) => void;

  private get sql() {
    return this.storage.sql;
  }

  /** Resep (bawaan atau resep sendiri milik `uid`) + bonus kualitas resep sendiri. */
  /**
   * Resep bawaan, resep sendiri milik `uid`, atau resep pemain lain yang dipakai `uid` lewat lisensi
   * (selama pemiliknya masih membagikannya). `license` berisi pemilik & bayaran per porsi.
   */
  recipeFor(uid: string, id: string): { rec: MpRecipe; base: MpRecipe; bonus: number; own: boolean; license: { ownerUid: string; fee: number } | null } | null {
    const std = RECIPE_BY_ID.get(id);
    if (std) return { rec: std, base: std, bonus: 0, own: false, license: null };
    if (!id.startsWith('own_')) return null;
    const o = this.sql.exec<OwnRow>('SELECT * FROM own_recipes WHERE id = ?', id).toArray()[0];
    if (!o) return null;
    let license: { ownerUid: string; fee: number } | null = null;
    if (o.uid !== uid) {
      if (o.share === 'private') return null;
      if (!this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM recipe_licenses WHERE uid = ? AND recipe_id = ?', uid, id).one().n) return null;
      license = { ownerUid: o.uid, fee: o.share === 'licensed' ? o.fee : 0 };
    }
    const rec = ownAsRecipe({ id: o.id, name: o.name, base: o.base, extras: JSON.parse(o.extras) as string[] });
    const base = RECIPE_BY_ID.get(o.base);
    if (!rec || !base) return null;
    return { rec, base, bonus: TIER_BONUS[o.tier as Exclude<Tier, 'tidak'>] ?? 0, own: o.uid === uid, license };
  }

  /** Resep lengkap dari baris tabel (hanya untuk perhitungan server). */
  private full(o: OwnRow): MpRecipe {
    return ownAsRecipe({ id: o.id, name: o.name, base: o.base, extras: JSON.parse(o.extras) as string[] })!;
  }

  /** Tampilan resep untuk `viewer`: susunan bahan hanya untuk pemiliknya (resep yang dibagikan tetap rahasia). */
  /** Waktu game tampilan yang sedang dibuat (untuk modal per porsi sesuai event). */
  private viewMs = 0;

  private toView(o: OwnRow, viewer: string): OwnRecipeView {
    const rec = this.full(o);
    const mine = viewer === o.uid;
    return {
      id: o.id,
      name: o.name,
      base: mine ? o.base : null,
      extras: mine ? (JSON.parse(o.extras) as string[]) : null,
      category: rec.category,
      salePrice: rec.salePrice,
      // M9: modal mengikuti harga bahan NPC saat ini (event kelangkaan/pasokan melimpah).
      unitCost: eventUnitCost(rec.ingredients, this.eventSeed(), this.viewMs),
      tier: o.tier as OwnRecipeView['tier'],
      ownerUid: o.uid,
      ownerName: this.nameOf(o.uid),
      share: (o.share as OwnRecipeView['share']) ?? 'private',
      fee: o.fee ?? 0,
    };
  }

  /** Resep sendiri milik `uid` + resep pemain lain yang sedang dipakai lewat lisensi (untuk nama menu & panel). */
  ownRecipes(uid: string, viewer: string = uid): OwnRecipeView[] {
    const mine = this.sql.exec<OwnRow>('SELECT * FROM own_recipes WHERE uid = ? ORDER BY created_at', uid).toArray();
    const licensed = this.sql
      .exec<OwnRow>("SELECT o.* FROM recipe_licenses l JOIN own_recipes o ON o.id = l.recipe_id WHERE l.uid = ? AND o.share != 'private' ORDER BY l.created_at", uid)
      .toArray();
    return [...mine, ...licensed].map((o) => this.toView(o, viewer));
  }

  /** Cabut semua lisensi sebuah resep: menu & porsinya di angkringan pemakai ikut dibuang. Mengembalikan pemakai. */
  private revokeLicenses(recipeId: string): string[] {
    const users = this.sql.exec<{ uid: string }>('SELECT uid FROM recipe_licenses WHERE recipe_id = ?', recipeId).toArray().map((r) => r.uid);
    for (const u of users) {
      this.sql.exec('DELETE FROM stall_menu WHERE uid = ? AND recipe_id = ?', u, recipeId);
      this.sql.exec('DELETE FROM stall_stock WHERE uid = ? AND recipe_id = ?', u, recipeId);
    }
    this.sql.exec('DELETE FROM recipe_licenses WHERE recipe_id = ?', recipeId);
    return users;
  }

  /**
   * Masak `qty` porsi: bahan dari gudang dulu (FEFO, kualitas efektif), kekurangan dibeli dari pasar NPC (mutu standar).
   * Kualitas porsi = rata-rata berbobot + bonus resep sendiri. Dipakai aksi masak & uji coba resep.
   */
  private cookPortions(
    uid: string,
    rec: MpRecipe,
    bonus: number,
    qty: number,
    f: StallFacts,
    now: number,
    gameMs: number,
    license: { ownerUid: string; fee: number } | null = null,
  ): { ok: true; balance: number; pantry: boolean; quality: number } | { ok: false } {
    const parts: { qty: number; quality: number }[] = [];
    const fromPantry: Record<string, number> = {};
    let cost = 0;
    for (const [item, per] of Object.entries(rec.ingredients)) {
      const need = per * qty;
      const have = this.pantry ? Math.min(need, this.pantry.amount(uid, item, gameMs)) : 0;
      if (have > 0) fromPantry[item] = have;
      if (need - have > 0) parts.push({ qty: need - have, quality: QUALITY_CONFIG.npc });
      cost += ingredientUnitCost(item) * buyFactor(this.eventSeed(), gameMs, item) * (need - have);
    }
    cost = Math.ceil(cost);
    const fee = license ? license.fee * qty : 0;
    // Bahan + lisensi harus cukup sekaligus (tidak ada setengah jalan).
    if (this.world.balance(uid) < cost + fee) return { ok: false };
    let balance = this.world.balance(uid);
    if (fee > 0 && license) {
      balance = this.world.charge(uid, fee, 'lisensi_resep', `${rec.id}x${qty}`, now, gameMs)!;
      this.world.credit(license.ownerUid, fee, 'lisensi_resep', `${rec.id}x${qty}`, now, gameMs);
    }
    if (cost > 0) {
      const b = this.world.charge(uid, cost, 'masak', `${rec.id}x${qty}`, now, gameMs);
      if (b === null) return { ok: false };
      balance = b;
    }
    for (const [item, q] of Object.entries(fromPantry)) {
      const got = this.pantry!.takeBatches(uid, item, q, gameMs);
      if (!got) throw new Error('stok gudang berubah di tengah transaksi');
      for (const g of got) parts.push({ qty: g.qty, quality: g.effective });
    }
    const quality = Math.max(0, Math.min(100, weightedQuality(parts) + bonus));
    this.sql.exec('INSERT INTO stall_menu (uid, recipe_id, price) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', uid, rec.id, rec.salePrice);
    this.sql.exec(
      'INSERT INTO stall_stock (uid, recipe_id, qty, made_game_ms, expires_game_ms, quality) VALUES (?, ?, ?, ?, ?, ?)',
      uid,
      rec.id,
      qty,
      gameMs,
      gameMs + portionShelfDays(rec, f.upgrades) * MS_PER_GAME_DAY,
      quality,
    );
    // Biaya masak tercatat per hari game → dasar laba untuk bagi hasil (M7).
    if (cost + fee > 0)
      this.sql.exec(
        `INSERT INTO stall_days (uid, game_day, customers, sold, lost, revenue, rent, wasted, cook_cost) VALUES (?, ?, 0, 0, 0, 0, 0, 0, ?)
         ON CONFLICT(uid, game_day) DO UPDATE SET cook_cost = cook_cost + excluded.cook_cost`,
        uid,
        Math.floor(gameMs / MS_PER_GAME_DAY) + 1,
        cost + fee,
      );
    return { ok: true, balance, pantry: Object.keys(fromPantry).length > 0, quality };
  }

  /** Reputasi angkringan pemain lain di lokasi yang sama (M8). */
  rivalReputations(uid: string, location: string): number[] {
    return this.sql.exec<{ reputation: number }>('SELECT reputation FROM stalls WHERE location_id = ? AND uid != ?', location, uid).toArray().map((r) => r.reputation);
  }

  /** Papan peringkat room (M8): reputasi + omzet & porsi terjual N hari terakhir. */
  ranking(gameMs: number): RankMsg {
    const day = Math.floor(gameMs / MS_PER_GAME_DAY) + 1;
    const from = day - RIVALRY_CONFIG.rankDays + 1;
    const rows = this.sql
      .exec<{ uid: string; location_id: string; reputation: number; revenue: number | null; sold: number | null }>(
        `SELECT s.uid, s.location_id, s.reputation, SUM(d.revenue) AS revenue, SUM(d.sold) AS sold
         FROM stalls s LEFT JOIN stall_days d ON d.uid = s.uid AND d.game_day BETWEEN ? AND ?
         GROUP BY s.uid ORDER BY s.reputation DESC, revenue DESC LIMIT ?`,
        from,
        day,
        RIVALRY_CONFIG.rankLimit,
      )
      .toArray();
    return {
      t: 'rank',
      days: RIVALRY_CONFIG.rankDays,
      rows: rows.map((r) => ({ uid: r.uid, name: this.nameOf(r.uid), location: r.location_id, reputation: Math.round(r.reputation), revenue: r.revenue ?? 0, sold: r.sold ?? 0 })),
    };
  }

  private row(uid: string): StallRow | undefined {
    return this.sql.exec<StallRow>('SELECT * FROM stalls WHERE uid = ?', uid).toArray()[0];
  }

  /** Buat angkringan bawaan sekali (lokasi awal, popularitas awal, menu awal = resep "start"). */
  ensureStall(uid: string, now: number, gameMs: number): StallRow {
    const existing = this.row(uid);
    if (existing) return existing;
    const hour = Math.floor(gameMs / MS_PER_GAME_HOUR);
    this.sql.exec(
      'INSERT INTO stalls (uid, location_id, upgrades, popularity, opened_game_ms, settled_hour, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(uid) DO NOTHING',
      uid,
      STALL_CONFIG.defaultLocation,
      '[]',
      STALL_CONFIG.startPopularity,
      gameMs,
      hour,
      now,
    );
    for (const r of RECIPE_BY_ID.values()) if (r.unlock.type === 'start') this.sql.exec('INSERT INTO stall_menu (uid, recipe_id, price) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', uid, r.id, r.salePrice);
    return this.row(uid)!;
  }

  /**
   * Resep yang terbuka = yang pernah terbuka (tersimpan) ∪ yang memenuhi syarat sekarang. Syarat saldo & popularitas
   * naik-turun; tanpa ini resep (dan resep sendiri di atasnya) bisa "hilang" dari menu setelah memasak.
   */
  unlockedIds(row: StallRow, f: StallFacts): Set<string> {
    const set = new Set<string>(JSON.parse(row.unlocked || '[]') as string[]);
    for (const r of RECIPE_BY_ID.values()) if (!set.has(r.id) && recipeUnlocked(r, f)) set.add(r.id);
    return set;
  }

  /** Simpan resep yang baru terbuka (dipanggil dalam transaksi). */
  private syncUnlocked(uid: string, gameMs: number): Set<string> {
    const row = this.row(uid)!;
    const set = this.unlockedIds(row, this.facts(row, gameMs));
    const before = JSON.parse(row.unlocked || '[]') as string[];
    if (set.size !== before.length) this.sql.exec('UPDATE stalls SET unlocked = ? WHERE uid = ?', JSON.stringify([...set].sort()), uid);
    return set;
  }

  private facts(row: StallRow, gameMs: number): StallFacts {
    return {
      upgrades: JSON.parse(row.upgrades) as string[],
      popularity: row.popularity,
      balance: this.world.balance(row.uid),
      daysOpen: Math.floor((gameMs - row.opened_game_ms) / MS_PER_GAME_DAY) + 1,
    };
  }

  /**
   * Hitung penjualan semua jam game yang sudah lewat sejak settle terakhir (maks. STALL_CONFIG.maxCatchUpHours per panggilan).
   * Dipanggil di dalam transaksi. Hasil deterministik per (pemilik, jam) sehingga mudah diuji.
   */
  settle(uid: string, now: number, gameMs: number): void {
    this.beforeSettle?.(uid, now, gameMs);
    this.settleSales(uid, now, gameMs);
    this.afterSettle?.(uid, now, gameMs);
  }

  private settleSales(uid: string, now: number, gameMs: number): void {
    const row = this.ensureStall(uid, now, gameMs);
    const currentHour = Math.floor(gameMs / MS_PER_GAME_HOUR);
    const end = Math.min(currentHour, row.settled_hour + STALL_CONFIG.maxCatchUpHours);
    if (end <= row.settled_hour) return;

    const upgrades = JSON.parse(row.upgrades) as string[];
    const loc = LOCATION_BY_ID.get(row.location_id) ?? LOCATION_BY_ID.get(STALL_CONFIG.defaultLocation)!;
    const arrival = 1 + upgradeEffect(upgrades, 'arrivalBonus');
    const seats = STALL_CONFIG.baseSeatsPerHour + upgradeEffect(upgrades, 'seats');
    const satisfaction = upgradeEffect(upgrades, 'satisfaction');
    const menu = this.sql.exec<{ recipe_id: string; price: number }>('SELECT recipe_id, price FROM stall_menu WHERE uid = ?', uid).toArray();
    const stock = this.sql.exec<StockRow>('SELECT id, recipe_id, qty, expires_game_ms, quality FROM stall_stock WHERE uid = ? ORDER BY expires_game_ms, id', uid).toArray();
    const recipes = new Map(menu.map((m) => [m.recipe_id, this.recipeFor(uid, m.recipe_id)?.rec ?? null]));
    let qualitySum = 0;
    const touched = new Set<number>();
    let balance = this.world.balance(uid);
    let popularity = row.popularity;
    let reputation = row.reputation;
    // M8: pesaing = angkringan pemain lain di lokasi yang sama (reputasi saat ini). Dihitung sekali per settle.
    const rivals = this.rivalReputations(uid, row.location_id);
    const rivalry = competitionFactor(reputation, rivals);
    let priceRatioSum = 0;
    let qualityDaySum = 0;
    let revenueTotal = 0;
    let rentTotal = 0;
    const days = new Map<number, DayAgg>();
    const dayAgg = (d: number): DayAgg => {
      let a = days.get(d);
      if (!a) days.set(d, (a = { customers: 0, sold: 0, lost: 0, revenue: 0, rent: 0, wasted: 0 }));
      return a;
    };
    // Terjual/kecewa per hari untuk popularitas. Terpisah dari `days` karena `days` bisa disimpan (flush) di tengah
    // hari saat asisten memasak (M15); hasil tanpa asisten sama persis dengan sebelumnya.
    const popDays = new Map<number, { sold: number; lost: number }>();
    const popAgg = (d: number) => {
      let a = popDays.get(d);
      if (!a) popDays.set(d, (a = { sold: 0, lost: 0 }));
      return a;
    };

    /** Simpan semua yang sudah dihitung (stok, uang, ringkasan hari) agar saldo & stok di database terkini. */
    const flush = (gmAt: number, lastHour: number): void => {
      if (qualityDaySum || priceRatioSum) {
        const a = dayAgg(Math.floor(lastHour / 24) + 1);
        a.qualitySum = (a.qualitySum ?? 0) + qualityDaySum;
        a.priceRatioSum = (a.priceRatioSum ?? 0) + priceRatioSum;
        qualityDaySum = 0;
        priceRatioSum = 0;
      }
      for (const st of stock) {
        if (!touched.has(st.id)) continue;
        if (st.qty === 0) this.sql.exec('DELETE FROM stall_stock WHERE id = ?', st.id);
        else this.sql.exec('UPDATE stall_stock SET qty = ? WHERE id = ?', st.qty, st.id);
      }
      touched.clear();
      if (revenueTotal > 0) this.world.credit(uid, revenueTotal, 'penjualan', `jam ${flushedFrom}-${lastHour}`, now, gmAt);
      if (rentTotal > 0 && this.world.charge(uid, rentTotal, 'sewa', row.location_id, now, gmAt) === null) throw new Error('sewa melebihi saldo');
      revenueTotal = 0;
      rentTotal = 0;
      for (const [day, a] of days)
        this.sql.exec(
          `INSERT INTO stall_days (uid, game_day, customers, sold, lost, revenue, rent, wasted, quality_sum, price_ratio_sum, promo_customers, promo_sold, promo_revenue) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(uid, game_day) DO UPDATE SET customers = customers + excluded.customers, sold = sold + excluded.sold, lost = lost + excluded.lost,
             revenue = revenue + excluded.revenue, rent = rent + excluded.rent, wasted = wasted + excluded.wasted,
             quality_sum = quality_sum + excluded.quality_sum, price_ratio_sum = price_ratio_sum + excluded.price_ratio_sum,
             promo_customers = promo_customers + excluded.promo_customers, promo_sold = promo_sold + excluded.promo_sold, promo_revenue = promo_revenue + excluded.promo_revenue`,
          uid,
          day,
          a.customers,
          a.sold,
          a.lost,
          a.revenue,
          a.rent,
          a.wasted,
          a.qualitySum ?? 0,
          Math.round((a.priceRatioSum ?? 0) * 1000) / 1000,
          a.promoCustomers ?? 0,
          a.promoSold ?? 0,
          a.promoRevenue ?? 0,
        );
      days.clear();
      flushedFrom = lastHour + 1;
    };
    let flushedFrom = row.settled_hour;
    const assistant = this.autoCook?.plan(uid) ?? null;
    const promo = this.promoBonus?.(uid) ?? 0;

    for (let h = row.settled_hour; h < end; h++) {
      const startMs = h * MS_PER_GAME_HOUR;
      const day = Math.floor(h / 24) + 1;
      const hod = h % 24;
      const agg = dayAgg(day);
      const pop = popAgg(day);
      // Sewa tempat dibayar di awal setiap hari game (sebisanya dari saldo).
      if (hod === 0 && startMs > row.opened_game_ms) {
        const pay = Math.min(loc.rent, balance);
        balance -= pay;
        rentTotal += pay;
        agg.rent += pay;
      }
      // Porsi kedaluwarsa dibuang (FEFO).
      for (const s of stock) {
        if (s.qty > 0 && s.expires_game_ms <= startMs) {
          agg.wasted += s.qty;
          s.qty = 0;
          touched.add(s.id);
        }
      }
      const r = rng(hashString(`${uid}:${h}`));
      const lambda = STALL_CONFIG.baseCustomersPerHour * STALL_CONFIG.hourCurve[hod]! * popularityFactor(popularity) * (loc.weekday[(day - 1) % 7] ?? 1) * arrival * rivalry * demandFactor(this.eventSeed(), startMs, row.location_id);
      const rv = r();
      const baseArrivals = Math.floor(lambda + rv);
      // M16: Asisten Promosi menambah peluang datang, paling banyak sampai sisa kursi jam ini — promosi tidak pernah
      // menambah pelanggan yang pulang kecewa. Tanpa promosi, angka acak & hasilnya sama persis dengan sebelumnya.
      const extra = promo > 0 ? Math.min(lambda * promo, Math.max(0, seats - lambda)) : 0;
      const arrivals = extra > 0 ? Math.max(baseArrivals, Math.min(Math.floor(lambda + extra + rv), seats)) : baseArrivals;
      if (arrivals > baseArrivals) agg.promoCustomers = (agg.promoCustomers ?? 0) + arrivals - baseArrivals;
      for (let c = 0; c < arrivals; c++) {
        const fromPromo = c >= baseArrivals;
        agg.customers++;
        if (c >= seats) {
          agg.lost++;
          pop.lost++;
          continue;
        }
        const options = menu.filter((m) => stock.some((s) => s.recipe_id === m.recipe_id && s.qty > 0));
        // M6: pelanggan menimbang harga DAN kualitas porsi yang akan dilayani (porsi FEFO berikutnya).
        const weights = options.map((m) => {
          const rec = recipes.get(m.recipe_id);
          const next = stock.find((s) => s.recipe_id === m.recipe_id && s.qty > 0);
          return rec && next ? priceFactor(m.price, rec) * qualityFactor(next.quality) : 0;
        });
        const total = weights.reduce((a, b) => a + b, 0);
        if (total <= 0) {
          agg.lost++;
          pop.lost++;
          continue;
        }
        let pick = r() * total;
        let chosen = options[0]!;
        for (let i = 0; i < options.length; i++) {
          pick -= weights[i]!;
          if (pick <= 0) {
            chosen = options[i]!;
            break;
          }
        }
        const portion = stock.find((s) => s.recipe_id === chosen.recipe_id && s.qty > 0)!; // sudah urut FEFO
        portion.qty--;
        touched.add(portion.id);
        agg.sold++;
        pop.sold++;
        qualitySum += portion.quality;
        qualityDaySum += portion.quality;
        const base = recipes.get(chosen.recipe_id)?.salePrice ?? chosen.price;
        priceRatioSum += base > 0 ? chosen.price / base : 1;
        agg.revenue += chosen.price;
        if (fromPromo) {
          agg.promoSold = (agg.promoSold ?? 0) + 1;
          agg.promoRevenue = (agg.promoRevenue ?? 0) + chosen.price;
        }
        revenueTotal += chosen.price;
        balance += chosen.price;
      }
      // Akhir hari: popularitas naik karena pelanggan terlayani, turun karena yang pulang kecewa.
      if (hod === 23) {
        // M6: porsi berkualitas membuat pelanggan lebih puas (rata-rata kualitas porsi terjual hari ini).
        const avgQ = pop.sold > 0 ? qualitySum / pop.sold : QUALITY_CONFIG.npc;
        qualitySum = 0;
        const delta = pop.sold * 0.04 * (1 + satisfaction / 20) * qualityFactor(avgQ) - pop.lost * 0.06;
        popularity = Math.max(0, Math.min(100, popularity + Math.max(-4, Math.min(4, delta))));
        // M8: reputasi dinilai dari seluruh hari (termasuk bagian hari yang sudah dihitung pada settle sebelumnya).
        const prev = this.sql.exec<{ customers: number; sold: number; lost: number; quality_sum: number; price_ratio_sum: number }>('SELECT customers, sold, lost, quality_sum, price_ratio_sum FROM stall_days WHERE uid = ? AND game_day = ?', uid, day).toArray()[0];
        const sold = agg.sold + (prev?.sold ?? 0);
        reputation = nextReputation(reputation, {
          customers: agg.customers + (prev?.customers ?? 0),
          sold,
          lost: agg.lost + (prev?.lost ?? 0),
          avgQuality: sold > 0 ? (qualityDaySum + (prev?.quality_sum ?? 0)) / sold : QUALITY_CONFIG.npc,
          avgPriceRatio: sold > 0 ? (priceRatioSum + (prev?.price_ratio_sum ?? 0)) / sold : 1,
        });
      }
      if (hod === 23 || h === end - 1) {
        agg.qualitySum = (agg.qualitySum ?? 0) + qualityDaySum;
        agg.priceRatioSum = (agg.priceRatioSum ?? 0) + priceRatioSum;
        qualityDaySum = 0;
        priceRatioSum = 0;
      }
      // M15: Asisten Angkringan memeriksa stok di akhir jam ini (hasil masak siap dijual mulai jam berikutnya).
      if (assistant) {
        const nextMs = (h + 1) * MS_PER_GAME_HOUR;
        const jobs = this.autoCookHour(uid, assistant, stock, nextMs, now, () => flush(nextMs, h));
        if (jobs) {
          // Stok & saldo dibaca ulang dari database setelah memasak.
          stock.length = 0;
          stock.push(...this.sql.exec<StockRow>('SELECT id, recipe_id, qty, expires_game_ms, quality FROM stall_stock WHERE uid = ? ORDER BY expires_game_ms, id', uid).toArray());
          balance = this.world.balance(uid);
        }
      }
    }

    const gm = end * MS_PER_GAME_HOUR;
    flush(gm, end - 1);
    if (assistant) this.autoCook!.finish(uid, assistant, now, gm);
    this.sql.exec('UPDATE stalls SET settled_hour = ?, popularity = ?, reputation = ? WHERE uid = ?', end, Math.round(popularity * 100) / 100, reputation, uid);
    this.syncUnlocked(uid, gm);
  }

  /**
   * M15: Asisten Angkringan di akhir satu jam game. Untuk tiap menu yang diatur pemain (aktif & ada di menu & terbuka)
   * dengan stok ≤ pemicu, masak `qty` porsi (dibatasi porsi sekali masak dari upgrade) — urut dari stok paling sedikit,
   * maks. `jobsPerHour` pekerjaan. Bahan dari gudang (FEFO); bila kurang: gagal ("Gudang saja") atau beli dari NPC dalam
   * batas anggaran harian. Pengecekan dilakukan SEBELUM apa pun dipotong; memasak memakai `cookPortions` yang sama
   * dengan masak manual (atomik), jadi tidak ada makanan gratis atau bahan terpotong tanpa hasil.
   * `flush` dipanggil sekali sebelum memasak pertama agar saldo/stok di database memuat penjualan jam-jam sebelumnya.
   * Satu menu paling banyak satu pekerjaan per jam → tidak ada pemicu berulang. Mengembalikan jumlah pekerjaan.
   */
  private autoCookHour(uid: string, plan: AutoCookPlan, stock: readonly StockRow[], atMs: number, now: number, flush: () => void): number {
    const rules = Object.entries(plan.settings.rules).filter(([, r]) => r.on);
    if (!rules.length) return 0;
    const day = Math.floor(atMs / MS_PER_GAME_DAY);
    if (plan.spentDay !== day) {
      plan.spentDay = day;
      plan.spent = 0;
    }
    const menu = new Set(this.sql.exec<{ recipe_id: string }>('SELECT recipe_id FROM stall_menu WHERE uid = ?', uid).toArray().map((m) => m.recipe_id));
    const due: { id: string; qty: number; have: number }[] = [];
    for (const [id, rule] of rules) {
      if (!menu.has(id)) continue;
      const have = stock.reduce((a, st) => a + (st.recipe_id === id && st.qty > 0 && st.expires_game_ms > atMs ? st.qty : 0), 0);
      if (have <= rule.trigger) due.push({ id, qty: rule.qty, have });
    }
    if (!due.length) return 0;
    due.sort((a, b) => a.have - b.have || a.id.localeCompare(b.id));
    const row = this.row(uid)!;
    const f = this.facts(row, atMs);
    const open = this.unlockedIds(row, f);
    const max = STALL_CONFIG.baseMaxCook + upgradeEffect(f.upgrades, 'maxCookPortions');
    const fail = (id: string, reason: CookFail, detail?: string) => {
      if (!plan.fails.has(id)) plan.fails.set(id, { reason, gameMs: atMs, ...(detail ? { detail } : {}) });
    };
    let jobs = 0;
    let flushed = false;
    for (const d of due) {
      if (jobs >= plan.jobsPerHour) break;
      const found = this.recipeFor(uid, d.id);
      if (!found) {
        fail(d.id, 'resep');
        continue;
      }
      if (!found.license && !open.has(found.base.id)) {
        fail(d.id, 'terkunci');
        continue;
      }
      const qty = Math.min(d.qty, max);
      const short: string[] = [];
      let buyCost = 0;
      for (const [item, per] of Object.entries(found.rec.ingredients)) {
        const need = per * qty;
        const have = this.pantry ? this.pantry.amount(uid, item, atMs) : 0;
        if (have < need) {
          short.push(item);
          buyCost += ingredientUnitCost(item) * buyFactor(this.eventSeed(), atMs, item) * (need - have);
        }
      }
      const fee = found.license ? found.license.fee * qty : 0;
      if (short.length && !plan.settings.allowBuy) {
        fail(d.id, 'bahan', short.join(','));
        continue;
      }
      const spend = Math.ceil(buyCost) + fee;
      if (plan.settings.allowBuy && spend > 0 && plan.spent + spend > plan.settings.dailyBudget) {
        fail(d.id, 'anggaran');
        continue;
      }
      if (!flushed) {
        flush();
        flushed = true;
      }
      const before = this.world.balance(uid);
      const r = this.cookPortions(uid, found.rec, found.bonus, qty, f, now, atMs, found.license);
      if (!r.ok) {
        fail(d.id, 'saldo');
        continue;
      }
      plan.spent += before - r.balance;
      const done = plan.done.get(d.id) ?? { jobs: 0, portions: 0, firstMs: atMs };
      done.jobs++;
      done.portions += qty;
      plan.done.set(d.id, done);
      plan.fails.delete(d.id);
      jobs++;
    }
    return jobs;
  }

  /** M16: kontribusi promosi hari ini & 7 hari game terakhir + kursi per jam (untuk menu Pegawai). */
  promoStats(uid: string, gameMs: number): { today: { customers: number; sold: number; revenue: number }; week: { customers: number; sold: number; revenue: number }; seatsPerHour: number; popularity: number } {
    const day = Math.floor(gameMs / MS_PER_GAME_DAY) + 1;
    const sum = (from: number) =>
      this.sql.exec<{ c: number | null; s: number | null; r: number | null }>('SELECT SUM(promo_customers) AS c, SUM(promo_sold) AS s, SUM(promo_revenue) AS r FROM stall_days WHERE uid = ? AND game_day BETWEEN ? AND ?', uid, from, day).one();
    const t = sum(day);
    const w = sum(day - 6);
    const row = this.row(uid);
    const upgrades = row ? (JSON.parse(row.upgrades) as string[]) : [];
    return {
      today: { customers: t.c ?? 0, sold: t.s ?? 0, revenue: t.r ?? 0 },
      week: { customers: w.c ?? 0, sold: w.s ?? 0, revenue: w.r ?? 0 },
      seatsPerHour: STALL_CONFIG.baseSeatsPerHour + upgradeEffect(upgrades, 'seats'),
      popularity: Math.round(row?.popularity ?? 0),
    };
  }

  /** Menu angkringan untuk pengaturan Asisten Angkringan: id, nama, stok siap jual, resep sendiri/pinjaman. */
  assistantMenu(uid: string, gameMs: number): { items: { id: string; name: string; own: boolean; stock: number }[]; maxCook: number } {
    const row = this.row(uid);
    if (!row) return { items: [], maxCook: STALL_CONFIG.baseMaxCook };
    const f = this.facts(row, gameMs);
    const stockBy = new Map<string, number>();
    for (const st of this.sql.exec<{ recipe_id: string; qty: number }>('SELECT recipe_id, SUM(qty) AS qty FROM stall_stock WHERE uid = ? AND expires_game_ms > ? GROUP BY recipe_id', uid, gameMs).toArray()) stockBy.set(st.recipe_id, st.qty);
    const items = this.sql
      .exec<{ recipe_id: string }>('SELECT recipe_id FROM stall_menu WHERE uid = ? ORDER BY recipe_id', uid)
      .toArray()
      .flatMap((m) => {
        const found = this.recipeFor(uid, m.recipe_id);
        return found ? [{ id: m.recipe_id, name: found.rec.name, own: found.own || !!found.license, stock: stockBy.get(m.recipe_id) ?? 0 }] : [];
      });
    return { items, maxCook: STALL_CONFIG.baseMaxCook + upgradeEffect(f.upgrades, 'maxCookPortions') };
  }

  /** Settle dalam transaksi sendiri (dipakai saat melihat angkringan / pemain masuk). */
  settleNow(uid: string, now: number, gameMs: number): void {
    this.storage.transactionSync(() => {
      this.world.ensureWallet(uid, now, gameMs);
      this.settle(uid, now, gameMs);
    });
  }

  /** Tampilan angkringan. Data privat (stok, uang) hanya disertakan jika `viewerUid` = pemilik. */
  view(ownerUid: string, viewerUid: string, gameMs: number): StallMsg | null {
    this.viewMs = gameMs;
    const row = this.row(ownerUid);
    if (!row) return null;
    const day = Math.floor(gameMs / MS_PER_GAME_DAY) + 1;
    const stock = this.sql.exec<StockRow>('SELECT id, recipe_id, qty, expires_game_ms, quality FROM stall_stock WHERE uid = ? AND qty > 0 ORDER BY recipe_id, expires_game_ms', ownerUid).toArray();
    const menu = this.sql.exec<{ recipe_id: string; price: number }>('SELECT recipe_id, price FROM stall_menu WHERE uid = ? ORDER BY recipe_id', ownerUid).toArray();
    const dayRow = (d: number) => this.sql.exec<DayAgg>('SELECT customers, sold, lost, revenue, rent, wasted FROM stall_days WHERE uid = ? AND game_day = ?', ownerUid, d).toArray()[0];
    const today = dayRow(day);
    const msg: StallMsg = {
      t: 'stall',
      stall: {
        ownerUid,
        ownerName: this.nameOf(ownerUid),
        location: row.location_id,
        upgrades: JSON.parse(row.upgrades) as string[],
        popularity: Math.round(row.popularity),
        reputation: Math.round(row.reputation),
        rivals: this.rivalReputations(ownerUid, row.location_id).length,
        menu: menu.map((m) => {
          const st = stock.filter((s) => s.recipe_id === m.recipe_id);
          return { recipe: m.recipe_id, price: m.price, available: st.length > 0, quality: st.length ? weightedQuality(st.map((x) => ({ qty: x.qty, quality: x.quality }))) : null };
        }),
        recipes: this.ownRecipes(ownerUid, viewerUid),
        unlocked: [...this.unlockedIds(row, this.facts(row, gameMs))].sort(),
        today: { day, customers: today?.customers ?? 0, sold: today?.sold ?? 0 },
        settledGameMs: row.settled_hour * MS_PER_GAME_HOUR,
      },
    };
    if (viewerUid === ownerUid) {
      const y = dayRow(day - 1);
      msg.own = {
        stock: stock.map((s) => ({ recipe: s.recipe_id, qty: s.qty, expiresGameMs: s.expires_game_ms, quality: s.quality })),
        today: { revenue: today?.revenue ?? 0, lost: today?.lost ?? 0, rent: today?.rent ?? 0, wasted: today?.wasted ?? 0 },
        yesterday: y ? { customers: y.customers, sold: y.sold, revenue: y.revenue, lost: y.lost } : null,
        recipeMarket: this.sql
          .exec<OwnRow & { lic: number }>(
            "SELECT o.*, (SELECT COUNT(*) FROM recipe_licenses l WHERE l.uid = ? AND l.recipe_id = o.id) AS lic FROM own_recipes o WHERE o.uid != ? AND o.share != 'private' ORDER BY o.created_at DESC LIMIT 40",
            ownerUid,
            ownerUid,
          )
          .toArray()
          .map((o) => ({ ...this.toView(o, ownerUid), licensed: o.lic > 0 })),
      };
    }
    return msg;
  }

  act(uid: string, msg: StallAct, now: number, gameMs: number): ActOutcome {
    return this.world.runAction(uid, msg, now, gameMs, () => {
      this.settle(uid, now, gameMs); // hitung penjualan yang sudah lewat dulu agar urutan kejadian benar
      const row = this.row(uid)!;
      const f = this.facts(row, gameMs);
      const open = this.syncUnlocked(uid, gameMs);
      switch (msg.a) {
        case 'cook': {
          const found = this.recipeFor(uid, msg.recipe);
          if (!found) return { ok: false, code: 'bad_recipe' };
          // Resep sendiri terbuka jika resep dasarnya terbuka.
          // Resep lisensi tidak butuh resep dasar terbuka (justru itu gunanya memakai resep orang lain).
          if (!found.license && !open.has(found.base.id)) return { ok: false, code: 'locked' };
          const max = STALL_CONFIG.baseMaxCook + upgradeEffect(f.upgrades, 'maxCookPortions');
          if (msg.qty < 1 || msg.qty > max) return { ok: false, code: 'bad_qty' };
          // Minigame racik (opsional): urutan bahan dinilai server → bonus mutu ≤ +5.
          const r = this.cookPortions(uid, found.rec, found.bonus + orderBonus(found.rec.ingredients, msg.order), msg.qty, f, now, gameMs, found.license);
          if (!r.ok) return { ok: false, code: 'insufficient_funds' };
          return { ok: true, wallet: r.balance, stallOf: uid, ...(r.pantry ? { invOf: uid } : {}), ...(found.license && found.license.fee > 0 ? { walletOf: [found.license.ownerUid] } : {}) };
        }
        case 'createRecipe': {
          const base = RECIPE_BY_ID.get(msg.base);
          if (!base) return { ok: false, code: 'bad_recipe' };
          if (!open.has(base.id)) return { ok: false, code: 'locked' };
          const name = normalizeRecipeName(msg.name);
          if (!recipeNameOk(name)) return { ok: false, code: 'bad_name' };
          if (!msg.extras.every(extraAllowed)) return { ok: false, code: 'incompatible' };
          const c = compatibility(base, msg.extras);
          if (c.tier === 'tidak') return { ok: false, code: 'incompatible' };
          const n = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM own_recipes WHERE uid = ?', uid).one().n;
          if (n >= QUALITY_CONFIG.maxOwnRecipes) return { ok: false, code: 'recipe_limit' };
          if (this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM own_recipes WHERE uid = ? AND lower(name) = lower(?)', uid, name).one().n) return { ok: false, code: 'name_taken' };
          const id = `own_${hashString(`${uid}:${name}:${now}:${msg.id}`).toString(36).padStart(7, '0')}`;
          this.sql.exec('INSERT INTO own_recipes (id, uid, name, base, extras, tier, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', id, uid, name, base.id, JSON.stringify(msg.extras), c.tier, now);
          // Uji coba: 1 porsi dimasak dengan bahan sungguhan (gudang dulu, sisanya pasar NPC) dan masuk stok jualan.
          const rec = ownAsRecipe({ id, name, base: base.id, extras: msg.extras })!;
          const r = this.cookPortions(uid, rec, TIER_BONUS[c.tier], 1, f, now, gameMs);
          if (!r.ok) {
            // Uji coba gagal (saldo kurang): batalkan resep. Belum ada yang tertulis selain baris resep.
            this.sql.exec('DELETE FROM own_recipes WHERE id = ?', id);
            return { ok: false, code: 'insufficient_funds' };
          }
          return { ok: true, wallet: r.balance, stallOf: uid, ...(r.pantry ? { invOf: uid } : {}) };
        }
        case 'deleteRecipe': {
          const o = this.sql.exec<OwnRow>('SELECT * FROM own_recipes WHERE id = ? AND uid = ?', msg.recipe, uid).toArray()[0];
          if (!o) return { ok: false, code: 'bad_recipe' };
          // Resep dihapus → keluar dari menu; porsinya ikut dibuang (tidak bisa dijual tanpa resep).
          this.sql.exec('DELETE FROM stall_menu WHERE uid = ? AND recipe_id = ?', uid, o.id);
          this.sql.exec('DELETE FROM stall_stock WHERE uid = ? AND recipe_id = ?', uid, o.id);
          const users = this.revokeLicenses(o.id);
          this.sql.exec('DELETE FROM own_recipes WHERE id = ?', o.id);
          return { ok: true, stallOf: uid, stallsOf: users };
        }
        case 'shareRecipe': {
          const o = this.sql.exec<OwnRow>('SELECT * FROM own_recipes WHERE id = ? AND uid = ?', msg.recipe, uid).toArray()[0];
          if (!o) return { ok: false, code: 'bad_recipe' };
          const rec = this.full(o);
          let fee = 0;
          if (msg.share === 'licensed') {
            if (msg.fee < 100 || msg.fee > maxLicenseFee(rec.salePrice) || msg.fee % 100 !== 0) return { ok: false, code: 'bad_fee' };
            fee = msg.fee;
          }
          this.sql.exec('UPDATE own_recipes SET share = ?, fee = ? WHERE id = ?', msg.share, fee, o.id);
          // Jadi privat → semua lisensi dicabut. Bayaran berubah → berlaku untuk masakan berikutnya.
          const users = msg.share === 'private' ? this.revokeLicenses(o.id) : this.sql.exec<{ uid: string }>('SELECT uid FROM recipe_licenses WHERE recipe_id = ?', o.id).toArray().map((r) => r.uid);
          return { ok: true, stallOf: uid, stallsOf: users };
        }
        case 'licenseRecipe': {
          const o = this.sql.exec<OwnRow>('SELECT * FROM own_recipes WHERE id = ?', msg.recipe).toArray()[0];
          if (!o) return { ok: false, code: 'bad_recipe' };
          if (o.uid === uid) return { ok: false, code: 'own_recipe' };
          if (o.share === 'private') return { ok: false, code: 'not_shared' };
          const n = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM recipe_licenses WHERE uid = ?', uid).one().n;
          if (n >= QUALITY_CONFIG.maxLicenses) return { ok: false, code: 'license_limit' };
          this.sql.exec('INSERT INTO recipe_licenses (uid, recipe_id, owner_uid, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING', uid, o.id, o.uid, now);
          const rec = this.full(o);
          this.sql.exec('INSERT INTO stall_menu (uid, recipe_id, price) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', uid, o.id, rec.salePrice);
          return { ok: true, stallOf: uid };
        }
        case 'dropLicense': {
          if (!this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM recipe_licenses WHERE uid = ? AND recipe_id = ?', uid, msg.recipe).one().n) return { ok: false, code: 'bad_recipe' };
          this.sql.exec('DELETE FROM recipe_licenses WHERE uid = ? AND recipe_id = ?', uid, msg.recipe);
          this.sql.exec('DELETE FROM stall_menu WHERE uid = ? AND recipe_id = ?', uid, msg.recipe);
          this.sql.exec('DELETE FROM stall_stock WHERE uid = ? AND recipe_id = ?', uid, msg.recipe);
          return { ok: true, stallOf: uid };
        }
        case 'setPrice': {
          const found = this.recipeFor(uid, msg.recipe);
          if (!found) return { ok: false, code: 'bad_recipe' };
          const rec = found.rec;
          if (msg.price === null) {
            this.sql.exec('DELETE FROM stall_menu WHERE uid = ? AND recipe_id = ?', uid, rec.id);
            return { ok: true, stallOf: uid };
          }
          if (!found.license && !open.has(found.base.id)) return { ok: false, code: 'locked' };
          const b = priceBounds(rec);
          if (msg.price < b.min || msg.price > b.max) return { ok: false, code: 'bad_price' };
          this.sql.exec('INSERT INTO stall_menu (uid, recipe_id, price) VALUES (?, ?, ?) ON CONFLICT(uid, recipe_id) DO UPDATE SET price = excluded.price', uid, rec.id, msg.price);
          return { ok: true, stallOf: uid };
        }
        case 'upgrade': {
          const up = UPGRADE_BY_ID.get(msg.upgrade);
          if (!up) return { ok: false, code: 'bad_upgrade' };
          const block = upgradeBlock(up, f);
          if (block === 'owned') return { ok: false, code: 'owned' };
          if (block === 'funds') return { ok: false, code: 'insufficient_funds' };
          if (block) return { ok: false, code: 'requirements' };
          const balance = this.world.charge(uid, up.cost, 'upgrade', up.id, now, gameMs);
          if (balance === null) return { ok: false, code: 'insufficient_funds' };
          this.sql.exec('UPDATE stalls SET upgrades = ? WHERE uid = ?', JSON.stringify([...f.upgrades, up.id]), uid);
          return { ok: true, wallet: balance, stallOf: uid };
        }
        case 'move': {
          const loc = LOCATION_BY_ID.get(msg.location);
          if (!loc) return { ok: false, code: 'bad_location' };
          if (loc.id === row.location_id) return { ok: false, code: 'same_location' };
          const balance = this.world.charge(uid, loc.moveCost, 'pindah', loc.id, now, gameMs);
          if (balance === null) return { ok: false, code: 'insufficient_funds' };
          // Sama seperti Single-player: pindah lokasi menyisakan 70% popularitas.
          this.sql.exec('UPDATE stalls SET location_id = ?, popularity = ? WHERE uid = ?', loc.id, Math.round(row.popularity * 70) / 100, uid);
          return { ok: true, wallet: balance, stallOf: uid };
        }
      }
    });
  }

  /** Untuk test & laporan: level usaha pemilik. */
  level(uid: string): number {
    const row = this.row(uid);
    return row ? businessLevel(JSON.parse(row.upgrades) as string[]) : 1;
  }
}
