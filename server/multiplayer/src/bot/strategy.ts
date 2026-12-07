/**
 * Langkah strategis bot (di luar rutinitas jualan di `planner.ts`). Murni: dari snapshot keadaan
 * yang sudah dibaca runner, memilih paling banyak SATU aksi (bentuk sama dengan pesan `act` client).
 * Aksi dijalankan runner lewat jalur perintah room, jadi validator & aturan ekonomi tetap berlaku;
 * strategi hanya menghindari aksi yang jelas tidak mungkin, server tetap yang memutuskan.
 *
 * Bidang: upgrade angkringan, pindah lokasi, resep sendiri & cara berbaginya, tanah & bangunan,
 * pasar antar pemain, saham, kelompok usaha, dan pegawai. Setiap bidang punya jeda (cooldown)
 * sendiri agar bot tidak mengulang langkah yang sama terus-menerus.
 */
import type { ActMsg, BuildingState, InvestMsg, LandOfferView, MarketMsg, PlotState, StaffMsg, StallPrivate, StallPublic } from '../../../../src/multiplayer/shared/protocol';
import { contractEscrow, MARKET_CONFIG } from '../../../../src/multiplayer/shared/market/marketRules';
import { defaultProductionSettings } from '../../../../src/multiplayer/shared/staff/staffRules';
import { INVEST_CONFIG, normalizeGroupName, groupNameOk, sharePrice } from '../../../../src/multiplayer/shared/invest/investRules';
import { landBookValue, landPriceBounds } from '../../../../src/multiplayer/shared/land/landRules';
import { priceBoundsFor } from '../../../../src/multiplayer/shared/market/marketRules';
import { GOOD_BY_ID, PRODUCTION_CONFIG, upgradeCost } from '../../../../src/multiplayer/shared/production/productionRules';
import { compatibility, extraAllowed, maxLicenseFee, QUALITY_CONFIG, normalizeRecipeName, recipeNameOk, RECIPE_EXTRA_CHOICES } from '../../../../src/multiplayer/shared/quality/qualityRules';
import { LOCATION_BY_ID, MP_LOCATIONS, MP_UPGRADES, RECIPE_BY_ID, type MpRecipe } from '../../../../src/multiplayer/shared/stall/stallRules';
import { BUILDING_BY_ID, buildingsForPlot } from '../../../../src/multiplayer/shared/world/buildings';
import { PLOT_BY_ID, plotPrice } from '../../../../src/multiplayer/shared/world/worldConfig';
import { BOT_INTERESTS, type BotInterest, type BotPersona } from './persona';

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
/** Aksi tanpa `t` & `id` (diisi runner). */
export type StrategicAct = DistributiveOmit<ActMsg, 't' | 'id'>;

/** Jeda per bidang setelah mencoba (berhasil atau tidak), ms nyata. */
export const STRATEGY_COOLDOWN_MS: Record<BotInterest, number> = {
  upgrade: 2 * 3_600_000,
  move: 24 * 3_600_000,
  recipe: 6 * 3_600_000,
  land: 3 * 3_600_000,
  market: 1 * 3_600_000,
  shares: 6 * 3_600_000,
  group: 6 * 3_600_000,
  staff: 4 * 3_600_000,
};

/** Ingatan bot antar tick (disimpan runner di tabel `bots.memory_json`). */
export interface BotMemory {
  /** Bidang → waktu (ms) bidang itu boleh dicoba lagi. */
  cd: Partial<Record<BotInterest, number>>;
}

export const emptyMemory = (): BotMemory => ({ cd: {} });

/** Keadaan yang dibaca runner untuk satu keputusan strategis. Semuanya milik/terlihat oleh bot sendiri. */
export interface BotWorld {
  uid: string;
  /** Waktu dunia (ms game) saat snapshot dibaca. */
  gameMs: number;
  balance: number;
  /** Sisa kapasitas gudang (satuan). */
  storageFree: number;
  stall: StallPublic;
  /** Resep yang sedang dijual bot (untuk aturan Asisten Angkringan & kebutuhan bahan). */
  activeRecipes: readonly MpRecipe[];
  plots: readonly PlotState[];
  buildings: readonly BuildingState[];
  inventory: readonly { item: string; qty: number }[];
  market: Pick<MarketMsg, 'listings'> & Partial<Pick<MarketMsg, 'contracts'>>;
  /** Resep pemain lain yang dibagikan (publik/berlisensi) + apakah sudah dipakai bot. */
  recipeMarket?: StallPrivate['recipeMarket'];
  invest: Omit<InvestMsg, 'land'>;
  landOffers: readonly LandOfferView[];
  staff: Pick<StaffMsg, 'employees' | 'candidates'>;
}

export interface StrategyChoice {
  interest: BotInterest;
  act: StrategicAct;
}

const GROUP_NAMES = ['Paguyuban Angkringan', 'Guyub Rukun', 'Sedulur Dagang', 'Wedangan Bersama', 'Warga Usaha', 'Kancane Dewe', 'Rukun Makmur', 'Sumber Rejeki'];

const round = (n: number, step: number) => Math.round(n / step) * step;
const pick = <T>(xs: readonly T[], rand: () => number): T | undefined => (xs.length ? xs[Math.floor(rand() * xs.length)] : undefined);

/** Bidang yang boleh dicoba sekarang, diurutkan acak berbobot minat persona. */
export function interestOrder(p: BotPersona, memory: BotMemory, now: number, rand: () => number): BotInterest[] {
  const open = BOT_INTERESTS.filter((k) => (memory.cd[k] ?? 0) <= now && p.interests[k] > 0);
  const keyed = open.map((k) => ({ k, w: Math.pow(rand(), 1 / p.interests[k]) }));
  return keyed.sort((a, b) => b.w - a.w).map((x) => x.k);
}

/**
 * Pilih satu langkah strategis, atau null. `read` dipanggil hanya bila bot memutuskan untuk berpikir
 * strategis pada tick ini (menghemat baca database). Bidang yang dicoba dicatat ke `memory.cd`.
 */
export function chooseStrategy(p: BotPersona, memory: BotMemory, now: number, rand: () => number, read: () => BotWorld | null): StrategyChoice | null {
  if (rand() >= p.ambition) return null;
  const order = interestOrder(p, memory, now, rand);
  if (!order.length) return null;
  const w = read();
  if (!w) return null;
  // Paling banyak tiga bidang dicoba per tick; bidang yang tidak menghasilkan aksi juga diberi jeda.
  for (const interest of order.slice(0, 3)) {
    memory.cd[interest] = now + Math.round(STRATEGY_COOLDOWN_MS[interest] * (0.7 + 0.6 * rand()));
    const act = STRATEGIES[interest](p, w, rand);
    if (act) return { interest, act };
  }
  return null;
}

// ------------------------------------------------------------------------------------------- bidang

const STRATEGIES: Record<BotInterest, (p: BotPersona, w: BotWorld, rand: () => number) => StrategicAct | null> = {
  upgrade: planUpgrade,
  move: planMove,
  recipe: planRecipe,
  land: planLand,
  market: planMarket,
  shares: planShares,
  group: planGroup,
  staff: planStaff,
};

/** Upgrade angkringan termurah yang syaratnya sudah terpenuhi dan masih dalam anggaran. */
export function planUpgrade(p: BotPersona, w: BotWorld): StrategicAct | null {
  const owned = new Set(w.stall.upgrades);
  const budget = w.balance * p.risk;
  const ok = MP_UPGRADES.filter((u) => {
    if (owned.has(u.id) || u.cost > budget) return false;
    const r = u.requires ?? {};
    if (r.popularity && w.stall.popularity < r.popularity) return false;
    return !r.upgrades || r.upgrades.every((id) => owned.has(id));
  }).sort((a, b) => a.cost - b.cost);
  return ok[0] ? { a: 'upgrade', upgrade: ok[0].id } : null;
}

/** Pindah lokasi bila pesaing di lokasi ini banyak. Biaya pindah kecil dibanding saldo. */
export function planMove(_p: BotPersona, w: BotWorld, rand: () => number): StrategicAct | null {
  if (w.stall.rivals < 2 && rand() > 0.25) return null;
  const here = LOCATION_BY_ID.get(w.stall.location);
  const choices = MP_LOCATIONS.filter((l) => l.id !== w.stall.location && l.moveCost <= w.balance * 0.15 && (!here || l.rent <= here.rent * 1.5 + 1000));
  const to = pick(choices, rand);
  return to ? { a: 'move', location: to.id } : null;
}

/** Nama resep sendiri dari resep dasar + bahan tambahan, dibersihkan agar lolos aturan nama. */
export function ownRecipeName(base: MpRecipe, extra: string): string | null {
  const clean = (s: string) => normalizeRecipeName(s.replace(/[^\p{L}\p{N} '\-]+/gu, ' '));
  for (const name of [clean(`${base.name} ${GOOD_BY_ID.get(extra)?.name ?? ''}`), clean(`${base.name} Spesial`), clean(`${base.name} Khas`)]) if (recipeNameOk(name)) return name;
  return null;
}

/** Buat resep sendiri yang cocok, atau bagikan resep sendiri yang masih pribadi. */
export function planRecipe(p: BotPersona, w: BotWorld, rand: () => number): StrategicAct | null {
  const own = w.stall.recipes.filter((r) => r.ownerUid === w.uid);
  if (own.length < p.maxOwnRecipes && w.balance > 30_000) {
    const bases = [...w.stall.unlocked].sort(() => rand() - 0.5);
    for (const id of bases) {
      const base = RECIPE_BY_ID.get(id);
      if (!base) continue;
      const extras = RECIPE_EXTRA_CHOICES.filter((e) => extraAllowed(e) && base.ingredients[e] === undefined).sort(() => rand() - 0.5);
      for (const e of extras) {
        const tier = compatibility(base, [e]).tier;
        if (tier !== 'sangat_cocok' && tier !== 'cocok') continue;
        const name = ownRecipeName(base, e);
        if (!name || own.some((r) => r.name.toLowerCase() === name.toLowerCase())) continue;
        return { a: 'createRecipe', base: base.id, extras: [e], name };
      }
    }
  }
  // Lisensi resep pemain lain yang untungnya per porsi paling besar (harga dasar − modal − biaya lisensi).
  const market = w.recipeMarket ?? [];
  const licensed = market.filter((r) => r.licensed).length;
  if (licensed < Math.min(p.maxLicenses, QUALITY_CONFIG.maxLicenses) && rand() < 0.6) {
    const best = market
      .filter((r) => !r.licensed && r.ownerUid !== w.uid)
      .map((r) => ({ r, margin: r.salePrice - r.unitCost - (r.share === 'licensed' ? r.fee : 0) }))
      .filter((x) => x.margin > x.r.salePrice * 0.2)
      .sort((a, b) => b.margin - a.margin)[0];
    if (best) return { a: 'licenseRecipe', recipe: best.r.id };
  }
  const priv = own.find((r) => r.share === 'private');
  if (priv) {
    if (rand() < 0.5) return { a: 'shareRecipe', recipe: priv.id, share: 'public', fee: 0 };
    const fee = Math.max(100, Math.min(maxLicenseFee(priv.salePrice), round(priv.salePrice * 0.05, 100)));
    if (fee >= 100 && fee <= maxLicenseFee(priv.salePrice)) return { a: 'shareRecipe', recipe: priv.id, share: 'licensed', fee };
  }
  return null;
}

/** Bangunan produksi yang cocok di plot, termurah dulu; yang tidak butuh bahan masukan diutamakan. */
function buildableOn(plotId: string): string[] {
  const plot = PLOT_BY_ID.get(plotId);
  if (!plot) return [];
  return buildingsForPlot(plot.zone, plot.size)
    .sort((a, b) => Number(Object.keys(a.production?.inputs ?? {}).length > 0) - Number(Object.keys(b.production?.inputs ?? {}).length > 0) || a.buildCost - b.buildCost)
    .map((b) => b.id);
}

/** Tanah & bangunan: bangun di plot kosong, naikkan level, beli plot/penawaran lahan, atau jual saat butuh uang. */
export function planLand(p: BotPersona, w: BotWorld, rand: () => number): StrategicAct | null {
  const budget = w.balance * p.risk;
  const mine = w.plots.filter((x) => x.ownerUid === w.uid);
  const mineBuildings = w.buildings.filter((b) => b.ownerUid === w.uid);
  const builtOn = new Set(w.buildings.map((b) => b.plotId));

  // Butuh uang: tawarkan satu lahan (sekali saja; penawaran yang masih ada tidak diulang).
  if (mine.length && w.balance < 50_000 && !w.landOffers.some((o) => o.mine)) {
    const plot = mine[0]!;
    const b = mineBuildings.find((x) => x.plotId === plot.id) ?? null;
    const book = landBookValue(plot.id, b ? { type: b.type, level: b.level } : null);
    const bounds = landPriceBounds(book);
    const price = Math.max(bounds.min, Math.min(bounds.max, round(book * 1.1, 1000)));
    return { a: 'offerLand', plot: plot.id, kind: b ? 'plot_building' : 'plot', price };
  }

  for (const plot of mine) {
    if (builtOn.has(plot.id) || plot.forSale) continue;
    const type = buildableOn(plot.id).find((t) => (BUILDING_BY_ID.get(t)?.buildCost ?? Infinity) <= budget);
    if (type) return { a: 'build', plot: plot.id, type };
  }

  if (rand() < 0.5) {
    const up = mineBuildings
      // Bangunan yang masih dibangun belum bisa dinaikkan levelnya.
      .filter((b) => b.level < PRODUCTION_CONFIG.maxLevel && b.readyGameMs <= w.gameMs && BUILDING_BY_ID.get(b.type)?.production)
      .map((b) => ({ b, cost: upgradeCost(BUILDING_BY_ID.get(b.type)!, b.level) }))
      .filter((x) => x.cost !== null && x.cost <= budget)
      .sort((a, b) => a.cost! - b.cost!)[0];
    if (up) return { a: 'upgradeBuilding', building: up.b.id };
  }

  if (mine.length >= p.maxPlots) return null;
  const offer = w.landOffers.filter((o) => !o.mine && o.price <= o.bookValue * 1.05 && o.price <= budget).sort((a, b) => a.price - b.price)[0];
  if (offer) return { a: 'buyLand', offer: offer.id, price: offer.price, kind: offer.kind, buildingType: offer.building?.type ?? null, level: offer.building?.level ?? 0 };
  // Plot kosong yang terjangkau berikut bangunan termurahnya.
  const free = w.plots
    .filter((x) => x.ownerUid === null && !x.forSale)
    .map((x) => {
      const def = PLOT_BY_ID.get(x.id);
      const cheapest = buildableOn(x.id).map((t) => BUILDING_BY_ID.get(t)!.buildCost)[0];
      return def && cheapest !== undefined ? { id: x.id, total: plotPrice(def) + cheapest } : null;
    })
    .filter((x): x is { id: string; total: number } => x !== null && x.total <= budget * 1.5 && x.total <= w.balance * 0.8);
  const plot = pick(free, rand);
  return plot ? { a: 'buyPlot', plot: plot.id } : null;
}

/** Pasar antar pemain: jual barang berlebih ke etalase, atau beli bahan yang dijual lebih murah dari pasar NPC. */
export function planMarket(p: BotPersona, w: BotWorld, rand: () => number): StrategicAct | null {
  const need = new Set<string>();
  for (const r of w.activeRecipes) for (const item of Object.keys(r.ingredients)) need.add(item);
  const myListings = w.market.listings.filter((l) => l.sellerUid === w.uid).length;

  const cheap = w.market.listings
    .filter((l) => l.sellerUid !== w.uid && need.has(l.item) && l.price < (GOOD_BY_ID.get(l.item)?.unitPrice ?? 0))
    .sort((a, b) => a.price - b.price)[0];
  if (cheap && rand() < 0.6) {
    const qty = Math.min(cheap.qty, p.batch * 3, Math.floor((w.balance * 0.2) / cheap.price), w.storageFree);
    if (qty >= 1) return { a: 'buyListing', listing: cheap.id, qty };
  }

  // Kontrak: penuhi kontrak terbuka untuk barang yang bot punya cukup/hasil produksinya; atau pesan bahan sendiri.
  const contracts = w.market.contracts ?? [];
  const produces = new Set<string>();
  for (const b of w.buildings) if (b.ownerUid === w.uid) for (const o of Object.keys(BUILDING_BY_ID.get(b.type)?.production?.outputs ?? {})) produces.add(o);
  const have = new Map(w.inventory.map((i) => [i.item, i.qty] as const));
  const asSeller = contracts.filter((c) => c.sellerUid === w.uid && c.status === 'active').length;
  const supply = contracts.find(
    (c) => c.status === 'open' && c.buyerUid !== w.uid && (produces.has(c.item) || (have.get(c.item) ?? 0) >= c.qtyPerDay * 2) && c.price >= (GOOD_BY_ID.get(c.item)?.unitPrice ?? Infinity) * 0.9,
  );
  if (supply && asSeller < MARKET_CONFIG.maxContractsPerPlayer && rand() < 0.7) return { a: 'acceptContract', contract: supply.id };
  const asBuyer = contracts.filter((c) => c.buyerUid === w.uid && (c.status === 'open' || c.status === 'active')).length;
  if (asBuyer === 0 && rand() < 0.3) {
    const item = pick([...need].filter((i) => GOOD_BY_ID.has(i) && !produces.has(i)), rand);
    const good = item ? GOOD_BY_ID.get(item) : undefined;
    const bounds = item ? priceBoundsFor(item) : null;
    if (item && good && bounds) {
      const price = Math.max(bounds.min, Math.min(bounds.max, Math.round(good.unitPrice * 0.95)));
      const qtyPerDay = Math.max(1, Math.min(MARKET_CONFIG.contractMaxPerDay, p.batch));
      const days = 3;
      if (contractEscrow(qtyPerDay, price, days) <= w.balance * p.risk * 0.5) return { a: 'offerContract', item, qtyPerDay, price, days };
    }
  }

  if (myListings >= 2) return null;
  const surplus = w.inventory
    .filter((i) => (!need.has(i.item) && i.qty >= 10) || i.qty >= 80)
    .sort((a, b) => b.qty - a.qty)[0];
  if (!surplus) return null;
  const good = GOOD_BY_ID.get(surplus.item);
  const bounds = priceBoundsFor(surplus.item);
  if (!good || !bounds) return null;
  const keep = need.has(surplus.item) ? 40 : 0;
  const qty = Math.min(PRODUCTION_CONFIG.maxTrade, surplus.qty - keep);
  if (qty < 1) return null;
  const price = Math.max(bounds.min, Math.min(bounds.max, Math.round(good.unitPrice * (0.85 + 0.3 * rand()))));
  return { a: 'listGoods', item: surplus.item, qty, price };
}

/** Saham: beli 1% angkringan pemain lain yang terjangkau, atau tawarkan sebagian kecil angkringan sendiri. */
export function planShares(p: BotPersona, w: BotWorld, rand: () => number): StrategicAct | null {
  const buy = w.invest.offers
    .filter((o) => !o.mine && !o.mineGroup && o.stallUid !== w.uid && o.bp >= INVEST_CONFIG.stepBp && sharePrice(INVEST_CONFIG.stepBp, o.pricePerPct) <= w.balance * p.risk * 0.5)
    .sort((a, b) => a.pricePerPct - b.pricePerPct)[0];
  if (buy && rand() < 0.6) return { a: 'buyShares', offer: buy.id, bp: INVEST_CONFIG.stepBp, forGroup: false };

  if (w.invest.offers.some((o) => o.mine)) return null;
  const bp = INVEST_CONFIG.stepBp * (1 + Math.floor(rand() * 3));
  if (w.invest.myStall.ownerBp - bp < INVEST_CONFIG.ownerMinBp) return null;
  const price = Math.max(INVEST_CONFIG.minPricePerPct, Math.min(INVEST_CONFIG.maxPricePerPct, round(5_000 + w.stall.popularity * 400 + w.stall.reputation * 200, 1000)));
  return { a: 'offerShares', stall: w.uid, bp, price, forGroup: false };
}

/** Kelompok usaha: gabung atau bentuk kelompok; anggota menyetor kas, ketua sesekali membagikannya. */
export function planGroup(_p: BotPersona, w: BotWorld, rand: () => number): StrategicAct | null {
  const g = w.invest.group;
  if (!g) {
    const open = w.invest.groups.filter((x) => x.members < INVEST_CONFIG.groupMaxMembers);
    const join = pick(open, rand);
    if (join && rand() < 0.7) return { a: 'joinGroup', group: join.id };
    const taken = new Set(w.invest.groups.map((x) => x.name.toLowerCase()));
    const name = [...GROUP_NAMES].sort(() => rand() - 0.5).map(normalizeGroupName).find((n) => groupNameOk(n) && !taken.has(n.toLowerCase()));
    return name ? { a: 'createGroup', name } : null;
  }
  if (g.leaderUid === w.uid && g.kas > 0 && rand() < 0.3) return { a: 'groupDistribute' };
  if (w.balance > 150_000) return { a: 'groupDeposit', amount: Math.min(INVEST_CONFIG.maxDeposit, round(w.balance * 0.05, 1000)) };
  return null;
}

/** Pegawai: rekrut Asisten Angkringan/Promosi saat mampu, atur kerjanya, jeda saat uang menipis. */
export function planStaff(p: BotPersona, w: BotWorld, rand: () => number): StrategicAct | null {
  const emps = w.staff.employees;
  const wages = emps.filter((e) => e.status === 'active').reduce((a, e) => a + e.wage, 0);

  const striking = emps.find((e) => e.status === 'strike');
  if (striking) return { a: 'fireStaff', employee: striking.id };
  const active = emps.find((e) => e.status === 'active');
  if (active && w.balance < wages * 3) return { a: 'pauseStaff', employee: active.id, paused: true };
  const paused = emps.find((e) => e.status === 'paused');
  if (paused && w.balance > (wages + paused.wage) * 15) return { a: 'pauseStaff', employee: paused.id, paused: false };

  // Asisten Angkringan tanpa aturan: masak otomatis menu yang dijual bot.
  const stallEmp = emps.find((e) => e.spec === 'stall' && e.status === 'active' && Object.keys(e.settings?.rules ?? {}).length === 0);
  if (stallEmp && w.activeRecipes.length) {
    const rules: Record<string, { on: boolean; trigger: number; qty: number }> = {};
    for (const r of w.activeRecipes) rules[r.id] = { on: true, trigger: p.restockBelow, qty: p.batch };
    return { a: 'setStaffSettings', employee: stallEmp.id, settings: { rules, allowBuy: true, dailyBudget: Math.max(10_000, round(w.balance * 0.05, 1000)) } };
  }

  // Asisten Produksi tanpa tugas: jual barang hampir basi, jaga gudang, dan beli bahan masukan bangunan.
  const prodEmp = emps.find((e) => e.spec === 'production' && e.status === 'active' && e.prodSettings && !e.prodSettings.sellExpiring.on && !e.prodSettings.buyInputs.on);
  if (prodEmp) {
    const s = defaultProductionSettings();
    s.sellExpiring.on = true;
    s.warehouse.on = true;
    s.warehouse.pauseOverCap = true;
    const inputs = new Set<string>();
    for (const b of w.buildings) if (b.ownerUid === w.uid) for (const i of Object.keys(BUILDING_BY_ID.get(b.type)?.production?.inputs ?? {})) inputs.add(i);
    if (inputs.size) {
      s.buyInputs.on = true;
      s.buyInputs.dailyBudget = Math.max(10_000, round(w.balance * 0.05, 1000));
      for (const i of inputs) s.buyInputs.items[i] = { on: true, min: 10, target: 40 };
    }
    return { a: 'setStaffSettings', employee: prodEmp.id, settings: s };
  }

  const has = (spec: string) => emps.some((e) => e.spec === spec);
  const ownsProduction = w.buildings.some((b) => b.ownerUid === w.uid && BUILDING_BY_ID.get(b.type)?.production);
  const spec = !has('stall') ? 'stall' : ownsProduction && !has('production') ? 'production' : !has('promo') && w.balance > 1_000_000 ? 'promo' : null;
  if (!spec) return null;
  const c = [...w.staff.candidates[spec]].sort((a, b) => a.hireCost - b.hireCost)[rand() < 0.7 ? 0 : 1];
  if (!c || c.hireCost + c.wage * 10 > w.balance * p.risk) return null;
  return { a: 'hireStaff', spec, slot: c.slot, day: c.day };
}
