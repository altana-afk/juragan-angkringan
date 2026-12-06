/**
 * Pegawai Multiplayer (M14) — logika server. Aturan & angka: `src/multiplayer/shared/staff/staffRules.ts`.
 *
 * - Rekrut: kandidat dihitung ulang dari (room, pemain, spesialisasi, hari game) — klien hanya mengirim urutan & hari
 *   yang ia lihat, jadi harga/tingkat tidak bisa dimanipulasi. Biaya rekrut dipotong dalam transaksi yang sama.
 * - Gaji: dihitung "malas" per hari game (seperti pajak lahan) setiap kali pemilik dihitung (masuk room, melihat
 *   angkringan/gudang, snapshot dunia) — juga untuk hari-hari saat pemilik offline. `settled_day` maju di transaksi yang
 *   sama → gaji tidak pernah dobel walau dihitung berulang. Pegawai yang dijeda tidak digaji (dan tidak bekerja).
 * - Gaji tidak terbayar → status `strike` (mogok, tidak bekerja); terbayar lagi → kembali `active`;
 *   tertunggak 3 hari berturut-turut → keluar (baris dihapus, riwayat tetap).
 * - Hanya pemilik yang bisa mengelola pegawainya (semua query memakai uid pemilik).
 */
import { candidatesFor, cookJobsPerHour, hireCostOf, isStaffSpec, parseProductionSettings, parseStallSettings, productionCheckMs, tierDef, STAFF_CONFIG, STAFF_SPECS, wageDayOutcome, wageOf, type StaffSpec, type StaffStatus, type StaffTier } from '../../../../src/multiplayer/shared/staff/staffRules';
import type { AutoCookHost, AutoCookPlan } from './StallStore';
import type { ProdAssistantHost, ProdPlan } from './ProductionStore';
import { RECIPE_BY_ID } from '../../../../src/multiplayer/shared/stall/stallRules';
import type { ActMsg, StaffMsg } from '../../../../src/multiplayer/shared/protocol';
import { MS_PER_GAME_DAY } from '../../../../src/multiplayer/shared/worldClock';
import type { RoomStorageLike } from '../db/types';
import type { ActOutcome, WorldStore } from './WorldStore';

export type StaffAct = Extract<ActMsg, { a: 'hireStaff' | 'pauseStaff' | 'fireStaff' | 'setStaffSettings' }>;
export const STAFF_ACTS = new Set<string>(['hireStaff', 'pauseStaff', 'fireStaff', 'setStaffSettings']);

/** Data tersimpan di `employees.settings` (JSON): aturan + catatan belanja hari ini. */
interface StoredSettings {
  rules?: unknown;
  allowBuy?: unknown;
  dailyBudget?: unknown;
  spentDay?: number;
  spent?: number;
  /** Versi format pengaturan Asisten Produksi (2 = sakelar "Boleh beli" bawaan menyala). */
  v?: number;
  /** M17 (Asisten Produksi): pengaturan & keadaan kerja. */
  warehouse?: unknown;
  sellExpiring?: unknown;
  buyInputs?: unknown;
  state?: Partial<ProdPlan['state']>;
}

interface EmpRow {
  id: string;
  uid: string;
  spec: StaffSpec;
  name: string;
  tier: StaffTier;
  wage: number;
  hire_cost: number;
  status: StaffStatus;
  unpaid_days: number;
  hired_game_ms: number;
  settled_day: number;
}

const dayOf = (gameMs: number) => Math.floor(gameMs / MS_PER_GAME_DAY);

export class StaffStore implements AutoCookHost {
  /** M15: menu angkringan pemilik untuk layar pengaturan. Diisi RoomCore. */
  menuOf: (uid: string, gameMs: number) => StaffMsg['menu'] = () => ({ items: [], maxCook: 10 });
  /** M16: kontribusi promosi dari data angkringan. Diisi RoomCore. */
  promoStatsOf: (uid: string, gameMs: number) => Omit<StaffMsg['promo'], 'weekWages'> = () => ({
    today: { customers: 0, sold: 0, revenue: 0 },
    week: { customers: 0, sold: 0, revenue: 0 },
    seatsPerHour: 6,
    popularity: 0,
  });

  /** M17: data bangunan & gudang untuk layar Asisten Produksi. Diisi RoomCore. */
  productionOf?: (uid: string, gameMs: number) => StaffMsg['production'];

  /** M17: Asisten Produksi (dipasang ke ProductionStore.assistant). */
  readonly production: ProdAssistantHost = {
    plan: (uid, gameMs) => this.prodPlan(uid, gameMs),
    finish: (uid, plan, now, gameMs) => this.prodFinish(uid, plan, now, gameMs),
  };

  /** M16: tambahan peluang kedatangan dari Asisten Promosi yang sedang bekerja (dijeda/mogok = 0). */
  promoBonus(uid: string): number {
    const e = this.working(uid, 'promo');
    return e ? (STAFF_CONFIG.specs.promo[e.tier].arrivalBonus ?? 0) : 0;
  }

  constructor(
    private readonly storage: RoomStorageLike,
    private readonly world: WorldStore,
    /** Benih kandidat (= ID room). */
    private readonly roomSeed: () => string,
    private readonly newId: () => string = () => `emp_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`,
  ) {}

  private get sql() {
    return this.storage.sql;
  }

  private log(uid: string, e: Pick<EmpRow, 'id' | 'name' | 'spec'>, kind: string, amount: number, detail: string | null, now: number, gameMs: number): void {
    this.sql.exec('INSERT INTO staff_log (uid, employee_id, name, spec, kind, amount, detail, game_ms, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', uid, e.id, e.name, e.spec, kind, amount, detail, gameMs, now);
  }

  private rows(uid: string): EmpRow[] {
    return this.sql.exec<EmpRow>('SELECT id, uid, spec, name, tier, wage, hire_cost, status, unpaid_days, hired_game_ms, settled_day FROM employees WHERE uid = ? ORDER BY hired_game_ms, id', uid).toArray();
  }

  /** Pegawai yang sedang bisa bekerja (dipakai M15–M17). */
  working(uid: string, spec: StaffSpec): EmpRow | null {
    return this.sql.exec<EmpRow>("SELECT * FROM employees WHERE uid = ? AND spec = ? AND status = 'active'", uid, spec).toArray()[0] ?? null;
  }

  private stored(id: string): StoredSettings {
    const raw = this.sql.exec<{ settings: string }>('SELECT settings FROM employees WHERE id = ?', id).toArray()[0]?.settings ?? '{}';
    try {
      return JSON.parse(raw) as StoredSettings;
    } catch {
      return {};
    }
  }

  // ---------------------------------------------------------------- M15: Asisten Angkringan

  /** Rencana kerja untuk satu settle angkringan: hanya bila Asisten Angkringan aktif (tidak dijeda/mogok). */
  plan(uid: string): AutoCookPlan | null {
    const e = this.working(uid, 'stall');
    if (!e) return null;
    const st = this.stored(e.id);
    const settings = parseStallSettings(st);
    if (!Object.values(settings.rules).some((r) => r.on)) return null;
    return { employeeId: e.id, name: e.name, jobsPerHour: cookJobsPerHour(e.tier), settings, spentDay: st.spentDay ?? -1, spent: st.spent ?? 0, done: new Map(), fails: new Map() };
  }

  /** Catat hasil kerja (satu baris per menu per settle) & kegagalan (sekali per menu per hari game); simpan belanja hari ini. */
  finish(uid: string, plan: AutoCookPlan, now: number, gameMs: number): void {
    const e = { id: plan.employeeId, name: plan.name, spec: 'stall' as StaffSpec };
    for (const [recipe, d] of plan.done) this.log(uid, e, 'cook', d.portions, `${recipe}:${d.jobs}`, now, d.firstMs);
    for (const [recipe, f] of plan.fails) {
      const day = Math.floor(f.gameMs / MS_PER_GAME_DAY);
      const detail = `${recipe}:${f.reason}${f.detail ? `:${f.detail}` : ''}`;
      const seen = this.sql
        .exec("SELECT 1 AS x FROM staff_log WHERE uid = ? AND employee_id = ? AND kind = 'cook_fail' AND detail LIKE ? AND game_ms >= ? AND game_ms < ?", uid, plan.employeeId, `${recipe}:${f.reason}%`, day * MS_PER_GAME_DAY, (day + 1) * MS_PER_GAME_DAY)
        .toArray().length;
      if (!seen) this.log(uid, e, 'cook_fail', 0, detail, now, f.gameMs);
    }
    const st = this.stored(plan.employeeId);
    if (st.spentDay !== plan.spentDay || st.spent !== plan.spent) {
      this.sql.exec('UPDATE employees SET settings = ? WHERE id = ?', JSON.stringify({ ...st, spentDay: plan.spentDay, spent: plan.spent }), plan.employeeId);
    }
    void gameMs;
  }

  // ---------------------------------------------------------------- M17: Asisten Produksi

  private liveProdSettings(uid: string, st: StoredSettings): ReturnType<typeof parseProductionSettings> {
    const s = prodSettingsOf(st);
    const mine = new Set(this.sql.exec<{ id: string }>('SELECT id FROM buildings WHERE owner_uid = ?', uid).toArray().map((b) => b.id));
    s.buyInputs.buildings = s.buyInputs.buildings.filter((id) => mine.has(id));
    return s;
  }

  /**
   * Asisten Produksi kembali bekerja (dijeda/mogok → aktif): waktu periksa dimulai dari `atMs`, agar masa ketika ia tidak
   * bekerja tidak dikejar mundur.
   */
  private restartClock(e: EmpRow, atMs: number): void {
    if (e.spec !== 'production') return;
    const st = this.stored(e.id);
    this.sql.exec('UPDATE employees SET settings = ? WHERE id = ?', JSON.stringify({ ...st, state: { ...(st.state ?? {}), tickSlot: Math.floor(atMs / productionCheckMs(e.tier)) } }), e.id);
  }

  private prodPlan(uid: string, gameMs: number): ProdPlan | null {
    const e = this.working(uid, 'production');
    if (!e) return null;
    const st = this.stored(e.id);
    const settings = prodSettingsOf(st);
    // Bangunan yang sudah dibongkar/dijual tidak lagi dikelola. Bila tidak ada yang tersisa, kembali ke "Semua bangunan"
    // (sama dengan yang tampil di layar) — jangan sampai asisten diam tanpa terlihat karena daftar berisi ID lama.
    if (settings.buyInputs.buildings.length) {
      const mine = new Set(this.sql.exec<{ id: string }>('SELECT id FROM buildings WHERE owner_uid = ?', uid).toArray().map((b) => b.id));
      settings.buyInputs.buildings = settings.buyInputs.buildings.filter((id) => mine.has(id));
    }
    if (!settings.warehouse.on && !settings.sellExpiring.on && !settings.buyInputs.on) return null;
    const x = st.state ?? {};
    // Bahan satu kali masak tiap menu aktif Asisten Angkringan (yang sedang bekerja) ikut dicadangkan.
    const stallNeeds: Record<string, number> = {};
    const cook = this.working(uid, 'stall');
    if (cook) {
      for (const [id, r] of Object.entries(parseStallSettings(this.stored(cook.id)).rules)) {
        if (!r.on) continue;
        const rec = RECIPE_BY_ID.get(id);
        if (rec) for (const [item, per] of Object.entries(rec.ingredients)) stallNeeds[item] = (stallNeeds[item] ?? 0) + per * r.qty;
      }
    }
    return {
      employeeId: e.id,
      name: e.name,
      step: productionCheckMs(e.tier),
      settings,
      state: {
        day: x.day ?? dayOf(gameMs),
        spent: x.spent ?? 0,
        qty: x.qty ?? 0,
        tickSlot: x.tickSlot ?? (x as { sellSlot?: number }).sellSlot ?? -1,
        buySlots: x.buySlots ?? {},
        warnDay: x.warnDay ?? -1,
        whSlot: x.whSlot ?? -1,
      },
      stallNeeds,
      logs: { sold: new Map(), excess: new Map(), bought: new Map(), fails: new Map(), paused: [], resumed: [], warn: null },
    };
  }

  /** Catat hasil kerja (satu baris per barang per settle), kegagalan sekali per alasan per barang per hari game; simpan keadaan. */
  private prodFinish(uid: string, plan: ProdPlan, now: number, gameMs: number): void {
    const e = { id: plan.employeeId, name: plan.name, spec: 'production' as StaffSpec };
    for (const [item, l] of plan.logs.sold) this.log(uid, e, 'sell_expiring', l.revenue, `${item}:${l.qty}`, now, l.firstMs);
    for (const [item, l] of plan.logs.excess) this.log(uid, e, 'sell_excess', l.revenue, `${item}:${l.qty}`, now, l.firstMs);
    for (const [item, l] of plan.logs.bought) this.log(uid, e, 'buy_input', l.cost, `${item}:${l.qty}`, now, l.firstMs);
    for (const p of plan.logs.paused) this.log(uid, e, 'prod_pause', 0, `${p.plot}:${p.item}`, now, p.gameMs);
    for (const r of plan.logs.resumed) this.log(uid, e, 'prod_resume', 0, r.plot, now, r.gameMs);
    if (plan.logs.warn) this.log(uid, e, 'storage_warn', plan.logs.warn.pct, null, now, plan.logs.warn.gameMs);
    for (const f of plan.logs.fails.values()) {
      const day = dayOf(f.gameMs);
      const detail = `${f.detail ?? ''}:${f.reason}`;
      const seen = this.sql
        .exec("SELECT 1 AS x FROM staff_log WHERE uid = ? AND employee_id = ? AND kind = 'prod_fail' AND detail = ? AND game_ms >= ? AND game_ms < ?", uid, plan.employeeId, detail, day * MS_PER_GAME_DAY, (day + 1) * MS_PER_GAME_DAY)
        .toArray().length;
      if (!seen) this.log(uid, e, 'prod_fail', 0, detail, now, f.gameMs);
    }
    const st = this.stored(plan.employeeId);
    this.sql.exec('UPDATE employees SET settings = ? WHERE id = ?', JSON.stringify({ ...st, state: plan.state }), plan.employeeId);
    void gameMs;
  }

  /** Bayar gaji hari-hari yang sudah lewat. Dipanggil DI DALAM transaksi. Mengembalikan true bila saldo berubah. */
  settle(uid: string, now: number, gameMs: number): boolean {
    const today = dayOf(gameMs);
    let changed = false;
    for (const e of this.rows(uid)) {
      if (e.settled_day >= today) continue;
      const days = Math.min(today - e.settled_day, STAFF_CONFIG.maxCatchUpDays);
      const upTo = e.settled_day + days;
      if (e.status === 'paused') {
        this.sql.exec('UPDATE employees SET settled_day = ? WHERE id = ?', upTo, e.id);
        continue;
      }
      let unpaid = e.unpaid_days;
      let paidDays = 0;
      let quit = false;
      let balance = this.world.balance(uid);
      let lastDay = e.settled_day;
      for (let d = e.settled_day + 1; d <= upTo; d++) {
        lastDay = d;
        const o = wageDayOutcome(balance, e.wage, unpaid);
        unpaid = o.unpaidDays;
        if (o.paid) {
          balance -= e.wage;
          paidDays++;
        }
        if (o.quit) {
          quit = true;
          break;
        }
      }
      const dayMs = lastDay * MS_PER_GAME_DAY;
      if (paidDays > 0) {
        const after = this.world.charge(uid, paidDays * e.wage, 'gaji_pegawai', `${e.id}x${paidDays}`, now, dayMs);
        if (after === null) throw new Error('saldo berubah di tengah transaksi');
        this.log(uid, e, 'wage', paidDays * e.wage, String(paidDays), now, dayMs);
        changed = true;
      }
      if (quit) {
        this.sql.exec('DELETE FROM employees WHERE id = ?', e.id);
        this.log(uid, e, 'quit', 0, String(unpaid), now, dayMs);
        continue;
      }
      const status: StaffStatus = unpaid > 0 ? 'strike' : 'active';
      if (status === 'strike' && e.status !== 'strike') this.log(uid, e, 'strike', 0, String(unpaid), now, dayMs);
      if (status === 'active' && e.status === 'strike') {
        this.log(uid, e, 'back', 0, null, now, dayMs);
        this.restartClock(e, dayMs);
      }
      this.sql.exec('UPDATE employees SET settled_day = ?, unpaid_days = ?, status = ? WHERE id = ?', upTo, unpaid, status, e.id);
    }
    return changed;
  }

  view(uid: string, gameMs: number): StaffMsg {
    const day = dayOf(gameMs);
    const employees = this.rows(uid).map((e) => {
      const base = { id: e.id, spec: e.spec, name: e.name, tier: e.tier, wage: e.wage, status: e.status, unpaidDays: e.unpaid_days, hiredGameMs: e.hired_game_ms };
      if (e.spec === 'production') {
        const st = this.stored(e.id);
        const x = st.state ?? {};
        const today = x.day === day;
        return { ...base, prodSettings: { ...this.liveProdSettings(uid, st), spentToday: today ? (x.spent ?? 0) : 0, qtyToday: today ? (x.qty ?? 0) : 0 }, checkHours: tierDef('production', e.tier).checkHours ?? 4 };
      }
      if (e.spec !== 'stall') return base;
      const st = this.stored(e.id);
      const s = parseStallSettings(st);
      return { ...base, settings: { ...s, spentToday: st.spentDay === day ? (st.spent ?? 0) : 0 }, jobsPerHour: cookJobsPerHour(e.tier) };
    });
    const log = this.sql
      .exec<{ name: string; spec: StaffSpec; kind: string; amount: number; detail: string | null; game_ms: number }>('SELECT name, spec, kind, amount, detail, game_ms FROM staff_log WHERE uid = ? ORDER BY id DESC LIMIT ?', uid, STAFF_CONFIG.logLimit)
      .toArray()
      .map((r) => ({ name: r.name, spec: r.spec, kind: r.kind, amount: r.amount, detail: r.detail, gameMs: r.game_ms }));
    const candidates = Object.fromEntries(STAFF_SPECS.map((s) => [s, candidatesFor(this.roomSeed(), uid, s, day)])) as StaffMsg['candidates'];
    const weekWages =
      this.sql.exec<{ s: number | null }>("SELECT SUM(amount) AS s FROM staff_log WHERE uid = ? AND spec = 'promo' AND kind IN ('wage', 'hire') AND game_ms >= ?", uid, (day - 6) * MS_PER_GAME_DAY).one().s ?? 0;
    return { t: 'staff', day, nextDayGameMs: (day + 1) * MS_PER_GAME_DAY, employees, candidates, log, menu: this.menuOf(uid, gameMs), production: this.productionOf?.(uid, gameMs), promo: { ...this.promoStatsOf(uid, gameMs), weekWages } };
  }

  act(uid: string, msg: StaffAct, now: number, gameMs: number): ActOutcome {
    return this.world.runAction(uid, msg, now, gameMs, () => {
      this.settle(uid, now, gameMs);
      switch (msg.a) {
        case 'hireStaff':
          return this.hire(uid, msg.spec, msg.slot, msg.day, now, gameMs);
        case 'pauseStaff': {
          const e = this.sql.exec<EmpRow>('SELECT * FROM employees WHERE id = ?', msg.employee).toArray()[0];
          if (!e) return { ok: false, code: 'staff_gone' };
          if (e.uid !== uid) return { ok: false, code: 'not_owner' };
          // Melanjutkan: gaji berikutnya menentukan apakah langsung bekerja (aktif) atau mogok.
          const status: StaffStatus = msg.paused ? 'paused' : e.unpaid_days > 0 ? 'strike' : 'active';
          if (status === e.status) return { ok: true };
          this.sql.exec('UPDATE employees SET status = ? WHERE id = ?', status, e.id);
          if (status === 'active') this.restartClock(e, gameMs);
          this.log(uid, e, msg.paused ? 'pause' : 'resume', 0, null, now, gameMs);
          return { ok: true };
        }
        case 'setStaffSettings': {
          const e = this.sql.exec<EmpRow>('SELECT * FROM employees WHERE id = ?', msg.employee).toArray()[0];
          if (!e) return { ok: false, code: 'staff_gone' };
          if (e.uid !== uid) return { ok: false, code: 'not_owner' };
          if (e.spec === 'production') {
            const clean = parseProductionSettings(msg.settings);
            const st = this.stored(e.id);
            const state = { ...(st.state ?? {}) };
            // Waktu periksa dihitung mulai sekarang (produksi sudah dihitung sampai saat ini sebelum aksi pegawai). Tanpa ini,
            // waktu periksa pertama baru ditentukan saat produksi dihitung berikutnya (mis. setelah offline lama) dan masa
            // offline itu terlewat tanpa asisten bekerja.
            state.tickSlot = Math.floor(gameMs / productionCheckMs(e.tier));
            this.sql.exec('UPDATE employees SET settings = ? WHERE id = ?', JSON.stringify({ ...clean, v: 2, state }), e.id);
            this.log(uid, e, 'settings', [clean.warehouse.on, clean.sellExpiring.on, clean.buyInputs.on].filter(Boolean).length, null, now, gameMs);
            return { ok: true };
          }
          if (e.spec !== 'stall') return { ok: false, code: 'bad_spec' };
          const clean = parseStallSettings(msg.settings);
          const st = this.stored(e.id);
          this.sql.exec('UPDATE employees SET settings = ? WHERE id = ?', JSON.stringify({ ...clean, spentDay: st.spentDay, spent: st.spent }), e.id);
          this.log(uid, e, 'settings', Object.values(clean.rules).filter((r) => r.on).length, null, now, gameMs);
          return { ok: true };
        }
        case 'fireStaff': {
          const e = this.sql.exec<EmpRow>('SELECT * FROM employees WHERE id = ?', msg.employee).toArray()[0];
          if (!e) return { ok: false, code: 'staff_gone' };
          if (e.uid !== uid) return { ok: false, code: 'not_owner' };
          this.sql.exec('DELETE FROM employees WHERE id = ? AND uid = ?', e.id, uid);
          this.log(uid, e, 'fire', 0, null, now, gameMs);
          return { ok: true, wallet: this.world.balance(uid) };
        }
      }
    });
  }

  private hire(uid: string, spec: string, slot: number, day: number, now: number, gameMs: number): ActOutcome {
    if (!isStaffSpec(spec)) return { ok: false, code: 'bad_spec' };
    // Kandidat yang dilihat pemain sudah berganti (hari game berganti) → harus melihat daftar baru.
    if (day !== dayOf(gameMs)) return { ok: false, code: 'offer_changed' };
    const c = candidatesFor(this.roomSeed(), uid, spec, day)[slot];
    if (!c) return { ok: false, code: 'bad_slot' };
    if (this.sql.exec('SELECT 1 AS x FROM employees WHERE uid = ? AND spec = ?', uid, spec).toArray().length) return { ok: false, code: 'staff_exists' };
    const cost = hireCostOf(spec, c.tier);
    const balance = this.world.charge(uid, cost, 'rekrut_pegawai', c.key, now, gameMs);
    if (balance === null) return { ok: false, code: 'insufficient_funds' };
    const id = this.newId();
    // Biaya rekrut menutup hari ini; gaji harian mulai hari game berikutnya.
    this.sql.exec(
      "INSERT INTO employees (id, uid, spec, name, tier, wage, hire_cost, candidate_key, status, unpaid_days, hired_game_ms, settled_day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', 0, ?, ?, ?)",
      id,
      uid,
      spec,
      c.name,
      c.tier,
      wageOf(spec, c.tier),
      cost,
      c.key,
      gameMs,
      day,
      now,
    );
    this.log(uid, { id, name: c.name, spec }, 'hire', cost, c.tier, now, gameMs);
    return { ok: true, wallet: balance };
  }
}

/**
 * Pengaturan Asisten Produksi yang tersimpan. Versi pertama layar pengaturan menyimpan bahan dengan "Boleh beli" mati
 * walau pemain sudah mengisi "Beli sampai" (sakelar bawaannya mati) — akibatnya asisten tidak pernah membeli. Pengaturan
 * lama (tanpa `v: 2`) yang punya target dianggap diizinkan; setelah disimpan ulang berlaku apa adanya.
 */
function prodSettingsOf(st: StoredSettings): ReturnType<typeof parseProductionSettings> {
  const s = parseProductionSettings(st);
  if (st.v !== 2) for (const r of Object.values(s.buyInputs.items)) if (!r.on && r.target > 0) r.on = true;
  return s;
}
