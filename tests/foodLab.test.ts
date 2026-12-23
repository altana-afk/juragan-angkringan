import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { GameContext } from '../src/core/GameContext';
import { createInitialState, type GameState } from '../src/core/GameState';
import { CATALOG } from '../src/data/catalog';
import { CUSTOMER_TYPES } from '../src/data/customers';
import { catalogOf, LAB_RULES, labRecipes } from '../src/systems/FoodLabSystem';
import { addStock, totalQty } from '../src/systems/InventorySystem';
import { salePriceOf } from '../src/systems/PricingSystem';
import { ingredientsInUse } from '../src/systems/RecipeSystem';
import { MemoryStorage, migrateSave, SAVE_KEY, SAVE_VERSION, SaveSystem } from '../src/systems/SaveSystem';
import { SalesSimulation } from '../src/systems/SalesSimulation';
import { activeAnchors } from '../src/world/MapData';
import { getMap } from '../src/world/maps';

const ORAK_ARIK = { beras: 1, telur: 1, cabai: 1, bawang: 1 };

function start(storage = new MemoryStorage()): GameContext {
  const ctx = new GameContext({ storage });
  ctx.startNewGame('main-street');
  return ctx;
}

/** Isi gudang langsung supaya tes tidak bergantung pada harga belanja. */
function stock(ctx: GameContext, items: Record<string, number>): void {
  ctx.store.update('uji-stok', (d) => {
    for (const [id, qty] of Object.entries(items)) addStock(d.inventory.ingredients, id, qty, null, 500);
  });
}

function create(ctx: GameContext, name = 'Nasi orak-arik', ingredients: Record<string, number> = ORAK_ARIK): string {
  const res = ctx.actions.saveLabRecipe({ id: null, name, ingredients });
  if (!res.ok) throw new Error(res.message);
  return res.value.id;
}

/** Racikan yang sudah diuji dan dijual. */
function publish(ctx: GameContext, portions = 20): string {
  stock(ctx, Object.fromEntries(Object.entries(ORAK_ARIK).map(([id, n]) => [id, n * (portions + 1)])));
  const id = create(ctx);
  expect(ctx.actions.testLabRecipe(id).ok).toBe(true);
  expect(ctx.actions.publishLabRecipe(id).ok).toBe(true);
  return id;
}

const qty = (s: Readonly<GameState>, id: string): number => totalQty(s.inventory.ingredients[id]);

describe('Food Lab: simpan & validasi', () => {
  it('menyimpan draft tanpa memakai bahan, uang, atau mengubah menu', () => {
    const ctx = start();
    const before = ctx.store.snapshot();
    const id = create(ctx, '  Nasi   orak-arik ');
    const s = ctx.store.get();
    expect(labRecipes(s)).toEqual([{ id, name: 'Nasi orak-arik', ingredients: ORAK_ARIK, status: 'draft', createdDay: 1, testedDay: null }]);
    expect(s.inventory).toEqual(before.inventory);
    expect(s.player.money).toBe(before.player.money);
    expect(s.unlockedRecipes).toEqual(before.unlockedRecipes);
    expect(ctx.catalog.recipes.map((r) => r.id)).not.toContain(id);
    expect(ctx.catalog.recipe(id).name).toBe('Nasi orak-arik');
  });

  it('menolak nama kosong, nama kembar, komposisi kosong, dan takaran tidak wajar tanpa mengubah state', () => {
    const ctx = start();
    create(ctx);
    const before = ctx.store.snapshot();
    const builtin = CATALOG.recipes[0]!.name;
    const cases: [string, Record<string, number>, string][] = [
      ['  ', ORAK_ARIK, 'lab-name'],
      ['x'.repeat(LAB_RULES.maxName + 1), ORAK_ARIK, 'lab-name'],
      [builtin.toUpperCase(), ORAK_ARIK, 'lab-name'],
      ['nasi ORAK-arik', ORAK_ARIK, 'lab-name'],
      ['Kosong', {}, 'lab-empty'],
      ['Aneh', { bukan_bahan: 1 }, 'lab-ingredient'],
      ['Nol', { beras: 0 }, 'qty-invalid'],
      ['Pecahan', { beras: 1.5 }, 'qty-invalid'],
      ['Kebanyakan', { beras: LAB_RULES.maxQty + 1 }, 'qty-invalid'],
    ];
    for (const [name, ingredients, code] of cases) {
      const res = ctx.actions.saveLabRecipe({ id: null, name, ingredients });
      expect(res.ok ? 'ok' : res.code, name).toBe(code);
    }
    expect(ctx.store.get()).toEqual(before);
  });

  it('membatasi jumlah racikan tersimpan', () => {
    const ctx = start();
    for (let i = 0; i < LAB_RULES.maxRecipes; i++) create(ctx, `Racikan ${i}`, { beras: 1 });
    const res = ctx.actions.saveLabRecipe({ id: null, name: 'Satu lagi', ingredients: { beras: 1 } });
    expect(res.ok ? 'ok' : res.code).toBe('lab-full');
  });

  it('bahan racikan bisa dibeli walau belum dipakai menu mana pun', () => {
    const ctx = start();
    const locked = CATALOG.ingredients.find((i) => !ingredientsInUse(ctx.store.get(), ctx.catalog).has(i.id))!;
    const id = create(ctx, 'Percobaan', { [locked.id]: 1 });
    expect(ingredientsInUse(ctx.store.get(), ctx.catalog).has(locked.id)).toBe(true);
    ctx.actions.deleteLabRecipe(id);
    expect(ingredientsInUse(ctx.store.get(), ctx.catalog).has(locked.id)).toBe(false);
  });
});

describe('Food Lab: uji resep', () => {
  it('memakai bahan tepat satu porsi, sekali, dan mencatat biayanya', () => {
    const ctx = start();
    stock(ctx, { beras: 3, telur: 3, cabai: 3, bawang: 3 });
    const id = create(ctx);
    const res = ctx.actions.testLabRecipe(id);
    expect(res.ok).toBe(true);
    const s = ctx.store.get();
    for (const ing of Object.keys(ORAK_ARIK)) expect(qty(s, ing), ing).toBe(2);
    expect(s.ledger.cookingCost).toBe(2000);
    expect(s.inventory.products[id]).toBeUndefined();
    expect(labRecipes(s)[0]).toMatchObject({ status: 'teruji', testedDay: 1 });
    if (res.ok) {
      expect(res.value.cost).toBe(2000);
      expect(new Set(res.value.reactions.map((r) => r.match.score)).size).toBeGreaterThan(1);
    }
  });

  it('bahan kurang: ditolak dengan nama bahan, stok tidak berkurang', () => {
    const ctx = start();
    stock(ctx, { beras: 1, telur: 1 });
    const id = create(ctx);
    const before = ctx.store.snapshot();
    const res = ctx.actions.testLabRecipe(id);
    expect(res.ok ? 'ok' : res.code).toBe('ingredients-short');
    if (!res.ok) expect(res.message).toContain(CATALOG.ingredient('cabai').name);
    expect(ctx.store.get()).toEqual(before);
  });

  it('Hendra tidak disebut sebelum ia muncul di cerita', () => {
    const ctx = start();
    stock(ctx, { beras: 2, telur: 2, cabai: 2, bawang: 2 });
    const id = create(ctx);
    const res = ctx.actions.testLabRecipe(id);
    expect(res.ok && res.value.reactions.map((r) => r.who)).not.toContain('hendra');
  });
});

describe('Food Lab: menu, ubah, hapus', () => {
  it('draft harus diuji dulu; setelah itu dimasak dengan sistem dapur biasa', () => {
    const ctx = start();
    stock(ctx, { beras: 6, telur: 6, cabai: 6, bawang: 6 });
    const id = create(ctx);
    const early = ctx.actions.publishLabRecipe(id);
    expect(early.ok ? 'ok' : early.code).toBe('lab-untested');
    expect(ctx.actions.prepare([{ recipeId: id, portions: 1 }]).ok).toBe(false);
    ctx.actions.testLabRecipe(id);
    expect(ctx.actions.publishLabRecipe(id).ok).toBe(true);
    expect(ctx.catalog.recipes.map((r) => r.id)).toContain(id);
    expect(ctx.actions.prepare([{ recipeId: id, portions: 5 }]).ok).toBe(true);
    const s = ctx.store.get();
    expect(totalQty(s.inventory.products[id])).toBe(5);
    expect(qty(s, 'beras')).toBe(0);
  });

  it('harga jual racikan bisa diatur dan dibersihkan saat turun dari menu', () => {
    const ctx = start();
    const id = publish(ctx);
    const fair = ctx.catalog.recipe(id).salePrice;
    expect(ctx.actions.setPrice(id, fair + 500).ok).toBe(true);
    expect(salePriceOf(ctx.store.get(), ctx.catalog.recipe(id))).toBe(fair + 500);
    expect(ctx.actions.withdrawLabRecipe(id).ok).toBe(true);
    const s = ctx.store.get();
    expect(s.prices[id]).toBeUndefined();
    expect(s.unlockedRecipes).not.toContain(id);
    expect(labRecipes(s)[0]!.status).toBe('teruji');
  });

  it('ganti nama tidak perlu uji ulang; ganti takaran kembali jadi draft', () => {
    const ctx = start();
    const id = publish(ctx);
    expect(ctx.actions.saveLabRecipe({ id, name: 'Nasi baru', ingredients: ORAK_ARIK }).ok).toBe(true);
    expect(labRecipes(ctx.store.get())[0]).toMatchObject({ name: 'Nasi baru', status: 'menu' });
    expect(ctx.actions.saveLabRecipe({ id, name: 'Nasi baru', ingredients: { ...ORAK_ARIK, cabai: 2 } }).ok).toBe(true);
    expect(labRecipes(ctx.store.get())[0]).toMatchObject({ status: 'draft', testedDay: null });
    expect(ctx.store.get().unlockedRecipes).not.toContain(id);
  });

  it('takaran tidak bisa diubah selama porsi matangnya masih ada', () => {
    const ctx = start();
    const id = publish(ctx);
    ctx.actions.prepare([{ recipeId: id, portions: 2 }]);
    const res = ctx.actions.saveLabRecipe({ id, name: 'Nasi orak-arik', ingredients: { beras: 1 } });
    expect(res.ok ? 'ok' : res.code).toBe('lab-in-use');
    expect(labRecipes(ctx.store.get())[0]).toMatchObject({ status: 'menu', ingredients: ORAK_ARIK });
  });

  it('hapus: langsung hilang bila tidak disebut, diarsipkan selama stoknya masih ada', () => {
    const ctx = start();
    const plain = create(ctx, 'Sekali coba', { beras: 1 });
    expect(ctx.actions.deleteLabRecipe(plain).ok).toBe(true);
    expect(ctx.store.get().foodLab.recipes).toEqual([]);
    const id = publish(ctx);
    ctx.actions.prepare([{ recipeId: id, portions: 1 }]);
    expect(ctx.actions.deleteLabRecipe(id).ok).toBe(true);
    const s = ctx.store.get();
    expect(labRecipes(s)).toEqual([]);
    expect(s.foodLab.recipes[0]!.status).toBe('arsip');
    expect(ctx.catalog.recipe(id).name).toBe('Nasi orak-arik');
    // Id tidak pernah dipakai ulang.
    expect(create(ctx, 'Berikutnya', { beras: 1 })).not.toBe(id);
  });
});

describe('Food Lab: save', () => {
  it('simpan lalu muat ulang memberi racikan yang sama', () => {
    const storage = new MemoryStorage();
    const ctx = start(storage);
    const id = publish(ctx);
    ctx.actions.prepare([{ recipeId: id, portions: 3 }]);
    const saves = new SaveSystem(storage);
    expect(saves.save(ctx.store.snapshot())).toBe(true);
    const again = new GameContext({ storage });
    expect(again.continueGame()).toEqual({ ok: true });
    expect(again.store.get().foodLab).toEqual(ctx.store.get().foodLab);
    expect(totalQty(again.store.get().inventory.products[id])).toBe(3);
    expect(again.catalog.recipe(id)).toEqual(ctx.catalog.recipe(id));
  });

  it('save v17 tanpa Food Lab dimuat dengan buku racikan kosong, isi lain tetap', () => {
    const old = createInitialState() as unknown as Record<string, unknown>;
    delete old['foodLab'];
    const s = migrateSave({ version: 17, state: old });
    expect(SAVE_VERSION).toBe(18);
    expect(s.foodLab).toEqual({ nextId: 1, recipes: [] });
    const { foodLab: _lab, ...rest } = s;
    expect(rest).toEqual(old);
  });

  it('menolak save yang racikannya rusak', () => {
    const broken: ((s: GameState) => void)[] = [
      (s) => { s.foodLab.recipes[0]!.ingredients = { bukan_bahan: 1 }; },
      (s) => { s.foodLab.recipes[0]!.ingredients = { beras: -1 }; },
      (s) => { s.foodLab.recipes[0]!.status = 'menu'; },
      (s) => { s.foodLab.recipes.push({ ...s.foodLab.recipes[0]! }); },
      (s) => { s.unlockedRecipes.push('racikan_99'); },
    ];
    for (const breakIt of broken) {
      const ctx = start();
      create(ctx);
      const s = ctx.store.snapshot();
      breakIt(s);
      const storage = new MemoryStorage();
      storage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state: s }));
      expect(() => new SaveSystem(storage).load()).toThrow(/tidak valid/);
    }
  });
});

describe('Food Lab: hari jualan', () => {
  it('racikan terjual lewat simulasi biasa, masuk laporan, dan namanya tetap terbaca setelah dihapus', () => {
    const ctx = start();
    ctx.store.update('uji', (d) => { d.player.popularity = 60; });
    const id = publish(ctx, 30);
    expect(ctx.actions.prepare([{ recipeId: id, portions: 30 }]).ok).toBe(true);
    expect(ctx.actions.startSelling().ok).toBe(true);
    const sim = new SalesSimulation(activeAnchors(getMap('main-street').customers!, ctx.store.get().upgrades), ctx.catalog, CUSTOMER_TYPES, {
      getState: () => ctx.store.get(),
      order: (p, w, rng) => ctx.actions.serveCustomer(p, w, rng),
      walkAway: (p) => ctx.actions.customerWalkedAway(p),
      setClock: (m) => ctx.actions.setClock(m),
    }, { seed: 'food-lab', startMinutes: GAME_CONFIG.dayCycle.openMinutes });
    let guard = 0;
    while (!sim.isEnded && guard++ < 40_000) sim.advance(0.5);
    const left = totalQty(ctx.store.get().inventory.products[id]);
    expect(left).toBeLessThan(30);
    const report = ctx.actions.finishSelling()!;
    expect(report.revenue).toBeGreaterThan(0);
    expect(JSON.stringify(report)).toContain(id);
    expect(ctx.actions.deleteLabRecipe(id).ok).toBe(true);
    expect(ctx.actions.startNextDay().ok).toBe(true);
    expect(catalogOf(ctx.store.get(), CATALOG).recipe(id).name).toBe('Nasi orak-arik');
  });
});
