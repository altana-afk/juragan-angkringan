import { describe, expect, it } from 'vitest';
import { GameContext } from '../src/core/GameContext';
import { createInitialState, type GameState } from '../src/core/GameState';
import { CATALOG } from '../src/data/catalog';
import {
  BOOSTER_PASS_EFFECTS,
  BOOSTER_PASS_PRICES,
  ITEM_DIAMOND_VALUE,
  REAL_DAY_MS,
  CASH_PACKS,
  DAILY_REWARDS,
  DIAMOND_SHOP,
  PASS_EFFECTS,
  productById,
  PRODUCTS,
  TUTORIAL_REWARD,
} from '../src/config/premiumConfig';
import { MemoryStorage, migrateSave, SAVE_VERSION } from '../src/systems/SaveSystem';
import { arrivalChancePerMinute } from '../src/systems/DemandSystem';
import { modifiersOf } from '../src/systems/SalesSimulation';
import { dailyLimit } from '../src/systems/OnlineOrderSystem';
import { applySale, type OrderOutcome } from '../src/systems/SalesSystem';
import { addStock, totalQty } from '../src/systems/InventorySystem';
import { openBranch, closeBranches } from '../src/systems/BranchSystem';
import { hireStaff } from '../src/systems/BranchStaffSystem';
import { closeDay } from '../src/systems/DayCloseSystem';
import { takeLoan, openDeposit } from '../src/systems/BankSystem';
import { customerGroupMultiplier, revenueBonus, revenueBonusRate } from '../src/premium/modifiers';
import { grantPassDailyStock, stockCapPerMenu } from '../src/premium/freeStock';
import { debtEraserCost, massStockPreview, rollLuckyBox } from '../src/premium/effects';
import { createProfile, creditDiamonds, dailyStatus, debitDiamonds, nextWibMidnight, recordDailyClaim, rewardFor, wibDateKey } from '../src/premium/profile';
import { PROFILE_KEY } from '../src/premium/ProfileStore';
import { PremiumClock } from '../src/premium/PremiumService';
import { TUTORIAL_DONE } from '../src/systems/TutorialSystem';

/** 9 Des 2026 10:00 WIB = 03:00 UTC. */
const T0 = Date.UTC(2026, 11, 9, 3, 0, 0);
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function game(opts: { storage?: MemoryStorage; now?: () => number } = {}): GameContext {
  const ctx = new GameContext({ storage: opts.storage ?? new MemoryStorage() });
  if (opts.now) (ctx.premium.clock as unknown as { deviceNow: () => number }).deviceNow = opts.now;
  ctx.startNewGame();
  ctx.store.update('uji', (d) => {
    d.tutorial = TUTORIAL_DONE;
  });
  return ctx;
}

/** Hindari penjaga klik ganda (700 ms) di antara transaksi uji. */
function unguard(ctx: GameContext): void {
  (ctx.premium as unknown as { lastOp: null }).lastOp = null;
}

function giveDiamonds(ctx: GameContext, n: number): void {
  ctx.premium.profile.update('uji', (p) => void creditDiamonds(p, n, 'uji', T0));
}

function grantPass(ctx: GameContext): void {
  // Dompet tamu: Pass uji di perangkat (Pass yang dibeli sungguhan ada di dompet akun, diuji di tests/account.test.ts).
  ctx.premium.applyVerifiedProduct(productById('angkringan_pass')!, { orderId: null, source: 'dev' });
}

describe('dompet diamond', () => {
  it('setiap transaksi mencatat sumber, jenis, jumlah, waktu, saldo sebelum & sesudah', () => {
    const p = createProfile();
    creditDiamonds(p, 50, 'daily', T0);
    debitDiamonds(p, 20, 'shop:cash_s', T0 + 1);
    expect(p.wallet.diamonds).toBe(30);
    expect(p.wallet.ledger).toEqual([
      { id: 1, at: T0, source: 'daily', kind: 'credit', amount: 50, before: 0, after: 50 },
      { id: 2, at: T0 + 1, source: 'shop:cash_s', kind: 'debit', amount: 20, before: 50, after: 30 },
    ]);
  });

  it('saldo kurang: transaksi ditolak tanpa mengubah saldo', () => {
    const p = createProfile();
    creditDiamonds(p, 5, 'uji', T0);
    expect(() => debitDiamonds(p, 6, 'uji', T0)).toThrow(/Diamond tidak cukup/);
    expect(p.wallet.diamonds).toBe(5);
    expect(p.wallet.ledger).toHaveLength(1);
  });
});

describe('Diamond Shop', () => {
  it('Diamond to Cash: diamond berkurang, kas bertambah, dicatat di luar laba usaha', async () => {
    const ctx = game();
    giveDiamonds(ctx, 60);
    const pack = CASH_PACKS[1]!;
    const before = ctx.store.get().player.money;
    const res = await ctx.premium.exchangeCash(pack.id);
    expect(res.ok).toBe(true);
    expect(ctx.premium.diamonds).toBe(60 - pack.diamonds);
    expect(ctx.store.get().player.money).toBe(before + pack.cash);
    expect(ctx.store.get().ledger.premiumCash).toBe(pack.cash);
    expect(ctx.store.get().ledger.revenue).toBe(0);
  });

  it('saldo kurang: tidak ada perubahan di save maupun profil', async () => {
    const ctx = game();
    giveDiamonds(ctx, 9);
    const money = ctx.store.get().player.money;
    const res = await ctx.premium.exchangeCash('cash_001');
    expect(res.ok).toBe(false);
    expect(ctx.premium.diamonds).toBe(9);
    expect(ctx.store.get().player.money).toBe(money);
  });

  it('klik ganda dalam 700 ms ditolak (tidak membeli dua kali)', async () => {
    const ctx = game();
    giveDiamonds(ctx, 100);
    expect((await ctx.premium.exchangeCash('cash_001')).ok).toBe(true);
    const second = await ctx.premium.exchangeCash('cash_001');
    expect(second.ok).toBe(false);
    expect(ctx.premium.diamonds).toBe(90);
  });

  it('paket besar tidak pernah lebih buruk dari nilai dasar', () => {
    for (const p of CASH_PACKS) expect(p.cash / p.diamonds).toBeGreaterThanOrEqual(5_000);
  });

  it('Debt Eraser menghapus pokok + bunga, deposito tetap, harga mengikuti utang', async () => {
    const ctx = game();
    ctx.store.update('uji', (d) => {
      // Di bawah Rp1 jt supaya pencapaian "Jutawan" (hadiah kas) tidak ikut mengubah saldo uji.
      d.player.money = 700_000;
      openDeposit(d, 300_000, 14);
      takeLoan(d, 300_000, 14);
      d.bank.loan!.interest = 12_000;
    });
    const cost = debtEraserCost(ctx.store.get());
    expect(cost).toBe(Math.ceil(312_000 / DIAMOND_SHOP.debtEraserCashPerDiamond));
    giveDiamonds(ctx, cost);
    const money = ctx.store.get().player.money;
    const res = await ctx.premium.eraseDebt();
    expect(res.ok).toBe(true);
    const s = ctx.store.get();
    expect(s.bank.loan).toBeNull();
    expect(s.bank.deposits).toHaveLength(1);
    expect(s.player.money).toBe(money);
    expect(s.bank.loansRepaid).toBe(0);
    expect(s.bank.loansErased).toBe(1);
    expect(ctx.premium.diamonds).toBe(0);
  });

  it('Debt Eraser tidak bisa dipakai untuk untung: pinjam + hapus = tukar diamond ke kas dengan nilai dasar', () => {
    // Untuk utang berapa pun, diamond yang dibayar × nilai dasar ≥ utang yang dihapus.
    for (const debt of [50_000, 123_456, 800_000, 2_000_000]) {
      const s = createInitialState();
      s.bank.loan = { principal: debt, interest: 0, borrowed: debt, startDay: 1, termDays: 14 };
      expect(debtEraserCost(s) * DIAMOND_SHOP.debtEraserCashPerDiamond).toBeGreaterThanOrEqual(debt);
    }
  });

  it('Debt Eraser tanpa utang ditolak', async () => {
    const ctx = game();
    giveDiamonds(ctx, 100);
    expect((await ctx.premium.eraseDebt()).ok).toBe(false);
    expect(ctx.premium.diamonds).toBe(100);
  });

  it('Mass Food Stock menambah porsi tiap menu terbuka sampai batas kapasitas', async () => {
    const ctx = game();
    giveDiamonds(ctx, 200);
    const unlocked = ctx.store.get().unlockedRecipes;
    const cap = stockCapPerMenu(ctx.store.get());
    ctx.store.update('uji', (d) => addStock(d.inventory.products, unlocked[0]!, cap - 2, d.calendar.day + 1, 1000));
    expect((await ctx.premium.massStock()).ok).toBe(true);
    const s = ctx.store.get();
    expect(totalQty(s.inventory.products[unlocked[0]!])).toBe(cap);
    expect(totalQty(s.inventory.products[unlocked[1]!])).toBe(DIAMOND_SHOP.massStockPortions);
    expect(ctx.premium.diamonds).toBe(200 - DIAMOND_SHOP.massStockDiamonds);
  });

  it('Mass Food Stock mengisi racikan Food Lab yang ada di menu, bukan yang belum dijual', async () => {
    const ctx = game();
    giveDiamonds(ctx, 200);
    ctx.store.update('uji', (d) => {
      for (const id of ['beras', 'telur']) addStock(d.inventory.ingredients, id, 5, null, 500);
    });
    const make = (name: string, telur: number): string => {
      const res = ctx.actions.saveLabRecipe({ id: null, name, ingredients: { beras: 1, telur } });
      if (!res.ok) throw new Error(res.message);
      return res.value.id;
    };
    const sold = make('Nasi telur', 1);
    const draft = make('Nasi dua telur', 2);
    expect(ctx.actions.testLabRecipe(sold).ok).toBe(true);
    expect(ctx.actions.publishLabRecipe(sold).ok).toBe(true);
    const before = ctx.store.get();
    const preview = massStockPreview(before);
    expect(Object.keys(preview).sort()).toEqual([...before.unlockedRecipes].sort());
    expect((await ctx.premium.massStock()).ok).toBe(true);
    const s = ctx.store.get();
    const batch = s.inventory.products[sold]!;
    expect(totalQty(batch)).toBe(DIAMOND_SHOP.massStockPortions);
    // Modal Rp0, basi seperti hasil masak hari itu, dan bahan mentah tidak terpakai.
    expect(batch[0]).toMatchObject({ unitCost: 0, expiresDay: s.calendar.day });
    expect(s.inventory.ingredients).toEqual(before.inventory.ingredients);
    expect(s.inventory.products[draft]).toBeUndefined();
    expect(ctx.premium.diamonds).toBe(200 - DIAMOND_SHOP.massStockDiamonds);
    // Batas per menu tetap berlaku untuk racikan.
    const cap = stockCapPerMenu(s);
    ctx.store.update('uji', (d) => addStock(d.inventory.products, sold, cap - DIAMOND_SHOP.massStockPortions - 2, d.calendar.day, 0));
    unguard(ctx);
    expect((await ctx.premium.massStock()).ok).toBe(true);
    expect(totalQty(ctx.store.get().inventory.products[sold])).toBe(cap);
  });

  it('bonus stok harian Pass & Booster mengisi racikan Food Lab di menu, sekali sehari, di angkringan utama dan cabang', () => {
    const ctx = game();
    ctx.store.update('uji', (d) => {
      addStock(d.inventory.ingredients, 'beras', 2, null, 500);
      d.player.money = 50_000_000;
      d.player.popularity = 90;
      d.upgrades.push('gerobak_standar');
      openBranch(d, 'kampus');
    });
    const make = (name: string, qty: number): string => {
      const res = ctx.actions.saveLabRecipe({ id: null, name, ingredients: { beras: qty } });
      if (!res.ok) throw new Error(res.message);
      return res.value.id;
    };
    const sold = make('Nasi putih', 1);
    const draft = make('Nasi porsi besar', 2);
    ctx.actions.testLabRecipe(sold);
    expect(ctx.actions.publishLabRecipe(sold).ok).toBe(true);
    ctx.store.update('uji', (d) => {
      d.premium.perms = ['income'];
    });
    grantPass(ctx);
    ctx.actions.refreshPremium();
    ctx.actions.refreshPremium();
    const s = ctx.store.get();
    const builtin = CATALOG.recipes.find((r) => s.unlockedRecipes.includes(r.id))!.id;
    const branch = s.branches.list[0]!;
    // Sama banyak dengan resep bawaan, walau bonusnya diminta dua kali.
    expect(totalQty(s.inventory.products[sold])).toBeGreaterThanOrEqual(PASS_EFFECTS.mainStockPerMenu);
    expect(totalQty(s.inventory.products[sold])).toBe(totalQty(s.inventory.products[builtin]));
    expect(totalQty(branch.stock[sold])).toBe(PASS_EFFECTS.branchStockPerMenu);
    expect(s.inventory.products[draft]).toBeUndefined();
    expect(branch.stock[draft]).toBeUndefined();
  });

  it('Mass Food Stock saat semua menu penuh: ditolak & diamond utuh', async () => {
    const ctx = game();
    giveDiamonds(ctx, 200);
    const cap = stockCapPerMenu(ctx.store.get());
    ctx.store.update('uji', (d) => {
      for (const id of d.unlockedRecipes) addStock(d.inventory.products, id, cap, d.calendar.day + 1, 1000);
    });
    expect((await ctx.premium.massStock()).ok).toBe(false);
    expect(ctx.premium.diamonds).toBe(200);
  });

  it('Booster Pass sementara: diperpanjang dari masa aktif, efek tidak menumpuk dengan dirinya sendiri', async () => {
    const ctx = game();
    giveDiamonds(ctx, 200);
    expect((await ctx.premium.buyBoosterPass('customers', 1)).ok).toBe(true);
    const first = ctx.premium.boosterUntil('customers');
    unguard(ctx);
    expect((await ctx.premium.buyBoosterPass('customers', 1)).ok).toBe(true);
    expect(ctx.premium.boosterUntil('customers') - first).toBe(REAL_DAY_MS);
    expect(ctx.premium.diamonds).toBe(200 - 2 * BOOSTER_PASS_PRICES[1]);
    expect(ctx.store.get().premium.dayBoosters.kinds).toEqual(['customers']);
    expect(customerGroupMultiplier(ctx.store.get())).toBeCloseTo(1 + BOOSTER_PASS_EFFECTS.customers.customerGroup!);
  });

  it('Lucky Box: hasil tetap untuk benih yang sama', async () => {
    expect(rollLuckyBox('lucky_box', 7)).toEqual(rollLuckyBox('lucky_box', 7));
    const ctx = game();
    giveDiamonds(ctx, 100);
    const res = await ctx.premium.buyLuckyBox();
    expect(res.ok).toBe(true);
    expect(ctx.premium.data.flags.luckySeed).toBe(2);
  });

  it('Lucky Box ×10: semua kotak terbuka beruntun, berhenti saat diamond habis', async () => {
    const ctx = game();
    const cost = DIAMOND_SHOP.luckyBoxDiamonds;
    giveDiamonds(ctx, cost * 10);
    const all = await ctx.premium.openLuckyBatch('lucky_box', 'buy', 10);
    expect(all.error).toBeNull();
    expect(all.prizes).toHaveLength(10);
    expect(ctx.premium.data.flags.luckySeed).toBe(11);

    // Diamond cukup untuk 3 kotak: sisanya ditolak, hadiah yang sudah keluar tetap dikembalikan.
    const poor = game();
    giveDiamonds(poor, cost * 3);
    const part = await poor.premium.openLuckyBatch('lucky_box', 'buy', 10);
    expect(part.prizes.length).toBeGreaterThanOrEqual(3);
    expect(part.prizes.length).toBeLessThan(10);
    expect(part.error).toBeTruthy();
  });

  it('Lucky Box ×N dari inventaris memakai item sebanyak N', async () => {
    const ctx = game();
    ctx.premium.devItems({ lucky_box_special: 4 });
    const r = await ctx.premium.openLuckyBatch('lucky_box_special', 'item', 4);
    expect(r).toMatchObject({ error: null });
    expect(r.prizes).toHaveLength(4);
    expect(ctx.premium.items.lucky_box_special).toBe(0);
  });

  it('semua produk punya harga, nama, dan deskripsi', () => {
    for (const p of PRODUCTS) {
      expect(p.price > 0 || p.rewardOnly === true).toBe(true);
      expect(p.name.length).toBeGreaterThan(0);
      expect(p.description.length).toBeGreaterThan(0);
    }
  });
});

describe('hadiah harian (WIB)', () => {
  it('tanggal & reset mengikuti WIB', () => {
    expect(wibDateKey(Date.UTC(2026, 11, 9, 16, 59))).toBe('2026-12-09');
    expect(wibDateKey(Date.UTC(2026, 11, 9, 17, 0))).toBe('2026-12-10');
    expect(nextWibMidnight(T0)).toBe(Date.UTC(2026, 11, 9, 17, 0));
  });

  it('klaim pertama berhasil, klaim kedua di hari yang sama ditolak', () => {
    const p = createProfile();
    expect(recordDailyClaim(p, T0, 0).cycleDay).toBe(1);
    expect(() => recordDailyClaim(p, T0 + HOUR, 0)).toThrow(/sudah diklaim/);
    expect(dailyStatus(p.daily, T0 + HOUR).block).toBe('claimed');
  });

  it('reset tepat pukul 00.00 WIB', () => {
    const p = createProfile();
    recordDailyClaim(p, Date.UTC(2026, 11, 9, 16, 58), 0);
    expect(dailyStatus(p.daily, Date.UTC(2026, 11, 9, 16, 59, 59)).canClaim).toBe(false);
    expect(dailyStatus(p.daily, Date.UTC(2026, 11, 9, 17, 0, 0)).canClaim).toBe(true);
  });

  it('streak naik tiap hari, hari ke-7 Lucky Box spesial, lalu kembali ke hari 1', () => {
    const p = createProfile();
    const days: number[] = [];
    for (let i = 0; i < 8; i++) days.push(recordDailyClaim(p, T0 + i * DAY, 0).cycleDay);
    expect(days).toEqual([1, 2, 3, 4, 5, 6, 7, 1]);
    expect(p.daily.streak).toBe(8);
    expect(rewardFor(7, 0).total.items.lucky_box_special).toBe(1);
  });

  it('melewatkan satu hari memutus streak (kembali ke hari 1)', () => {
    const p = createProfile();
    recordDailyClaim(p, T0, 0);
    recordDailyClaim(p, T0 + DAY, 0);
    const st = dailyStatus(p.daily, T0 + 3 * DAY);
    expect(st.broken).toBe(true);
    expect(st.cycleDay).toBe(1);
    expect(recordDailyClaim(p, T0 + 3 * DAY, 0).cycleDay).toBe(1);
    expect(p.daily.streak).toBe(1);
  });

  it('jam perangkat dimundurkan: klaim diblokir', () => {
    const p = createProfile();
    recordDailyClaim(p, T0 + 2 * DAY, 0);
    // Pemain memajukan jam, klaim, lalu mengembalikan jam ke waktu sebenarnya.
    const st = dailyStatus(p.daily, T0 + DAY);
    expect(st.block).toBe('clock');
    expect(() => recordDailyClaim(p, T0 + DAY, 0)).toThrow(/mundur/);
  });

  it('bonus Pass +50%: uang & diamond dikali, item tidak dibelah (diganti diamond setara)', () => {
    const d1 = rewardFor(1, PASS_EFFECTS.dailyRewardBonus);
    expect(d1.total.cash).toBe(DAILY_REWARDS[0]!.cash! * 1.5);
    const d3 = rewardFor(3, PASS_EFFECTS.dailyRewardBonus);
    expect(d3.bonus.diamonds).toBe(Math.round(DAILY_REWARDS[2]!.diamonds! * PASS_EFFECTS.dailyRewardBonus));
    const d4 = rewardFor(4, PASS_EFFECTS.dailyRewardBonus);
    expect(d4.total.items.booster_customer).toBe(1);
    expect(d4.bonus.itemDiamonds).toBe(Math.round(ITEM_DIAMOND_VALUE.booster_customer * PASS_EFFECTS.dailyRewardBonus));
    expect(rewardFor(4, 0).bonus.itemDiamonds).toBe(0);
  });

  it('klaim lewat game: kas & diamond masuk, item ke inventaris; muat ulang tidak memberi klaim lagi', async () => {
    const storage = new MemoryStorage();
    let now = T0;
    const ctx = game({ storage, now: () => now });
    const money = ctx.store.get().player.money;
    expect((await ctx.premium.claimDaily()).ok).toBe(true);
    expect(ctx.store.get().player.money).toBe(money + DAILY_REWARDS[0]!.cash!);
    ctx.saveNow();
    // "Tutup & buka game": profil dibaca ulang dari penyimpanan yang sama.
    const again = new GameContext({ storage });
    (again.premium.clock as unknown as { deviceNow: () => number }).deviceNow = () => now;
    expect(again.continueGame().ok).toBe(true);
    expect((await again.premium.claimDaily()).ok).toBe(false);
    // Mulai permainan baru juga tidak membuka klaim baru.
    again.startNewGame();
    expect((await again.premium.claimDaily()).ok).toBe(false);
    now = T0 + DAY;
    unguard(again);
    const res = await again.premium.claimDaily();
    expect(res.ok).toBe(true);
    expect(again.premium.data.items.ingredient_pack).toBe(1);
  });
});

describe('Angkringan Pass', () => {
  it('status Pass di save selalu disamakan dengan profil (save yang diedit tidak memberi Pass)', () => {
    const storage = new MemoryStorage();
    const ctx = game({ storage });
    ctx.store.update('edit', (d) => {
      d.premium.passActive = true;
    });
    ctx.saveNow();
    const again = new GameContext({ storage });
    again.continueGame();
    expect(again.store.get().premium.passActive).toBe(false);
    grantPass(again);
    expect(again.store.get().premium.passActive).toBe(true);
    expect(again.premium.ownsPass()).toBe(true);
  });

  it('+45% rombongan: peluang kedatangan per menit naik 1,45×', () => {
    const ctx = game();
    const s0 = ctx.store.get();
    const base = arrivalChancePerMinute(19 * 60, s0.player.popularity, modifiersOf(s0));
    grantPass(ctx);
    const s1 = ctx.store.get();
    expect(arrivalChancePerMinute(19 * 60, s1.player.popularity, modifiersOf(s1)) / base).toBeCloseTo(1 + PASS_EFFECTS.customerGroupBonus, 5);
  });

  it('+35% pendapatan: dicatat terpisah, omzet & HPP tidak berubah, tidak dobel', () => {
    const s = createInitialState();
    s.premium.passActive = true;
    addStock(s.inventory.products, 'nasi_goreng', 5, 3, 4000);
    const outcome: OrderOutcome = { kind: 'served', sold: [{ recipeId: 'nasi_goreng', qty: 2, price: 10_000 }], missed: [], substitutions: [], total: 20_000, satisfaction: 90 };
    const money = s.player.money;
    applySale(s, outcome);
    expect(s.ledger.revenue).toBe(20_000);
    expect(s.ledger.premiumBonus).toBe(7_000);
    expect(s.player.money).toBe(money + 27_000);
    expect(revenueBonusRate(s)).toBeCloseTo(0.35);
    expect(revenueBonus(s, 0)).toBe(0);
    const report = closeDay(s, CATALOG);
    expect(report.revenue).toBe(20_000);
    expect(report.premiumBonus).toBe(7_000);
    expect(report.netProfit).toBe(20_000 + 7_000 - report.operationalCost);
  });

  it('+12 pesanan online per hari, dihitung ulang (tidak menumpuk)', () => {
    const s = createInitialState();
    const base = dailyLimit(s);
    s.premium.passActive = true;
    expect(dailyLimit(s)).toBe(base + PASS_EFFECTS.onlineOrdersBonus);
    expect(dailyLimit(s)).toBe(base + PASS_EFFECTS.onlineOrdersBonus);
  });

  it('bonus stok utama +10 per menu, sekali per hari game, tidak dobel saat dimuat ulang', () => {
    const storage = new MemoryStorage();
    const ctx = game({ storage });
    grantPass(ctx);
    const s = ctx.store.get();
    for (const id of s.unlockedRecipes) expect(totalQty(s.inventory.products[id])).toBe(PASS_EFFECTS.mainStockPerMenu);
    expect(s.premium.passStockDay).toBe(1);
    ctx.actions.refreshPremium();
    ctx.saveNow();
    const again = new GameContext({ storage });
    again.continueGame();
    for (const id of s.unlockedRecipes) expect(totalQty(again.store.get().inventory.products[id])).toBe(PASS_EFFECTS.mainStockPerMenu);
    // Hari baru → bonus lagi (stok kemarin masih ada sampai batas kapasitas).
    again.store.update('uji', (d) => {
      d.phase = 'evaluasi';
    });
    expect(again.actions.startNextDay().ok).toBe(true);
    const id0 = s.unlockedRecipes[0]!;
    expect(totalQty(again.store.get().inventory.products[id0])).toBeGreaterThanOrEqual(PASS_EFFECTS.mainStockPerMenu);
    expect(again.store.get().premium.passStockDay).toBe(2);
  });

  it('bonus stok tidak melewati batas kapasitas per menu', () => {
    const s = createInitialState();
    s.premium.passActive = true;
    const cap = stockCapPerMenu(s);
    addStock(s.inventory.products, 'es_teh', cap - 3, 5, 500);
    grantPassDailyStock(s, CATALOG);
    expect(totalQty(s.inventory.products.es_teh)).toBe(cap);
  });

  it('bonus stok cabang +15 per menu di setiap cabang buka, sekali per hari, cabang baru ikut aturan sama', () => {
    const s = createInitialState();
    s.player.money = 50_000_000;
    s.player.popularity = 90;
    s.calendar.day = 10;
    s.upgrades.push('gerobak_standar', 'gerobak_modern', 'gerobak_premium');
    s.premium.passActive = true;
    openBranch(s, 'kampus');
    grantPassDailyStock(s, CATALOG);
    const b0 = s.branches.list[0]!;
    for (const id of s.unlockedRecipes) expect(totalQty(b0.stock[id])).toBe(PASS_EFFECTS.branchStockPerMenu);
    expect(b0.dayStart[s.unlockedRecipes[0]!]).toBe(PASS_EFFECTS.branchStockPerMenu);
    grantPassDailyStock(s, CATALOG);
    expect(totalQty(b0.stock[s.unlockedRecipes[0]!])).toBe(PASS_EFFECTS.branchStockPerMenu);
    openBranch(s, 'pasar');
    const r = grantPassDailyStock(s, CATALOG);
    expect(Object.keys(r.main)).toHaveLength(0);
    expect(Object.keys(r.branches)).toEqual(['1']);
  });

  it('pendapatan cabang mendapat bonus terpisah yang masuk ke laba bersih cabang', () => {
    const s = createInitialState();
    s.player.money = 50_000_000;
    s.player.popularity = 90;
    s.calendar.day = 10;
    s.upgrades.push('gerobak_standar');
    s.premium.passActive = true;
    openBranch(s, 'kampus');
    hireStaff(s, 0, 'harian');
    grantPassDailyStock(s, CATALOG);
    s.phase = 'berjualan';
    const [rep] = closeBranches(s, CATALOG);
    expect(rep!.revenue).toBeGreaterThan(0);
    expect(rep!.premiumBonus).toBe(Math.round(rep!.revenue * PASS_EFFECTS.revenueBonus));
    expect(rep!.net).toBe(rep!.revenue - rep!.shrink - rep!.operational - rep!.wage + rep!.premiumBonus!);
  });

  it('membeli/memulihkan Pass dua kali tidak menumpuk efek', () => {
    const ctx = game();
    grantPass(ctx);
    expect(ctx.premium.applyVerifiedProduct(productById('angkringan_pass')!, { orderId: 'ORDER-2', source: 'restore' })).toBe(false);
    expect(customerGroupMultiplier(ctx.store.get())).toBeCloseTo(1.45);
  });
});

describe('hadiah tutorial', () => {
  it('hanya sekali per profil, walau mulai baru & mengulang tutorial', async () => {
    const storage = new MemoryStorage();
    const ctx = game({ storage });
    const money = ctx.store.get().player.money;
    const first = await ctx.premium.grantTutorialReward();
    expect(first.ok && first.value).toBe(true);
    expect(ctx.premium.diamonds).toBe(TUTORIAL_REWARD.diamonds);
    expect(ctx.store.get().player.money).toBe(money + TUTORIAL_REWARD.cash);
    ctx.startNewGame();
    unguard(ctx);
    const again = await ctx.premium.grantTutorialReward();
    expect(again.ok && again.value).toBe(false);
    expect(ctx.premium.diamonds).toBe(TUTORIAL_REWARD.diamonds);
  });
});

describe('profil & save', () => {
  it('profil yang diedit di luar game ditandai, dan efeknya menandai save', async () => {
    const storage = new MemoryStorage();
    const ctx = game({ storage });
    giveDiamonds(ctx, 20);
    const text = storage.getItem(PROFILE_KEY)!;
    storage.setItem(PROFILE_KEY, text.replace('"diamonds":20', '"diamonds":9999'));
    const again = new GameContext({ storage });
    again.startNewGame();
    expect(again.premium.data.tampered).toBe(true);
    expect((await again.premium.exchangeCash('cash_001')).ok).toBe(true);
    expect(again.store.get().tampered).toBe(true);
  });

  it(`migrasi save v15 → v${SAVE_VERSION}: bagian premium kosong, tutorial lama dipetakan`, () => {
    const st = createInitialState() as Partial<GameState>;
    delete st.premium;
    st.tutorial = 2;
    st.calendar = { day: 5, clockMinutes: 1020 };
    const migrated = migrateSave({ version: 15, savedAt: '', state: st });
    expect(migrated.premium).toEqual({ passActive: false, passStockDay: 0, branchStockDays: {}, boosters: [], appliedOps: [], perms: [], dayBoosters: { day: 0, kinds: [] }, stockDays: {}, vouchers: { upgrade: 0, branch: 0 } });
    expect(migrated.tutorial).toBeGreaterThan(0);
    const done = migrateSave({ version: 15, savedAt: '', state: { ...st, tutorial: 99 } });
    expect(done.tutorial).toBe(TUTORIAL_DONE);
  });

  it('PremiumClock memakai selisih waktu server bila tersedia', () => {
    const c = new PremiumClock(() => 1_000);
    expect(c.trusted).toBe(false);
    c.offsetMs = 500;
    expect(c.now()).toBe(1_500);
    expect(c.trusted).toBe(true);
  });
});
