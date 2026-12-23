import { describe, expect, it } from 'vitest';
import { createInitialState, type GameState } from '../src/core/GameState';
import { CATALOG, FLAVOR_AXES, parseCatalog, type Catalog, type FlavorAxis } from '../src/data/catalog';
import { CUSTOMER_TYPES } from '../src/data/customers';
import { NAMED_CUSTOMERS, namedById } from '../src/data/story';
import ingredientsJson from '../src/data/ingredients.json';
import recipesJson from '../src/data/recipes.json';
import { previewFreePortions } from '../src/premium/freeStock';
import { buildCustomRecipe, withCustomRecipes, type CustomRecipeSource } from '../src/systems/CustomRecipeCatalog';
import { prepareProducts } from '../src/systems/CookingSystem';
import { planCustomer, planNamedCustomer, recipeAppeal, type CustomerPlan } from '../src/systems/DemandSystem';
import { addStock, totalQty } from '../src/systems/InventorySystem';
import { createOrder } from '../src/systems/OnlineOrderSystem';
import { setPrice } from '../src/systems/PricingSystem';
import { baseCost, fairPrice, flavorProfile, identicalBuiltins, inferCategory, recipeQuality, type Composition } from '../src/systems/RecipeAnalysis';
import { applySale, resolveOrder } from '../src/systems/SalesSystem';
import { customAppeal, matchTaste, namedTaste, personTaste, type TasteProfile } from '../src/systems/TasteSystem';
import { SeededRandom } from '../src/utils/random';

const quality = (c: Composition): number => recipeQuality(CATALOG, c).score;
const reason = (c: Composition, id: string): string => recipeQuality(CATALOG, c).factors.find((f) => f.id === id)!.reason;
const flat = (v: number): Record<FlavorAxis, number> => Object.fromEntries(FLAVOR_AXES.map((a) => [a, v])) as Record<FlavorAxis, number>;

const NASI_TELUR: Composition = { beras: 1, telur: 1, bawang: 1, cabai: 1 };
const PEDAS: Composition = { beras: 1, tempe: 1, cabai: 2, bawang: 1, minyak: 1 };

describe('metadata rasa bahan', () => {
  it('semua bahan punya peran; hanya cairan yang tawar', () => {
    for (const raw of ingredientsJson.ingredients) expect(raw.role, raw.id).toBeTruthy();
    const plain = CATALOG.ingredients.filter((i) => Object.keys(i.flavor).length === 0).map((i) => i.id);
    expect(plain.sort()).toEqual(['air_mineral', 'air_minum', 'es_batu']);
  });

  it('data tanpa metadata tetap valid; nilai yang salah ditolak', () => {
    const strip = { ingredients: ingredientsJson.ingredients.map(({ role: _r, flavor: _f, ...rest }) => rest) };
    expect(parseCatalog(strip, recipesJson).ingredient('cabai').flavor).toEqual({});
    const bad = (flavor: unknown) => ({ ingredients: ingredientsJson.ingredients.map((i) => (i.id === 'cabai' ? { ...i, flavor } : i)) });
    expect(() => parseCatalog(bad({ pedas: 4 }), recipesJson)).toThrow(/1–3/);
    expect(() => parseCatalog(bad({ gosong: 1 }), recipesJson)).toThrow(/tidak dikenal/);
  });
});

describe('profil rasa', () => {
  it('dihitung dari komposisi: cabai menambah pedas, nasi mengencerkan', () => {
    const one = flavorProfile(CATALOG, { beras: 1, cabai: 1 });
    expect(flavorProfile(CATALOG, { beras: 1, cabai: 2 }).pedas).toBeGreaterThan(one.pedas);
    expect(flavorProfile(CATALOG, { beras: 2, cabai: 1 }).pedas).toBeLessThan(one.pedas);
  });

  it('satu bahan, tidak bergantung urutan, dan tidak pernah lewat 10', () => {
    expect(flavorProfile(CATALOG, { cabai: 1 }).pedas).toBe(6);
    expect(flavorProfile(CATALOG, { cabai: 1, beras: 1 })).toEqual(flavorProfile(CATALOG, { beras: 1, cabai: 1 }));
    expect(flavorProfile(CATALOG, { cabai: 99 }).pedas).toBe(10);
  });
});

describe('kategori', () => {
  it('sama dengan kategori semua resep bawaan', () => {
    for (const r of CATALOG.recipes) expect(inferCategory(CATALOG, r.ingredients), r.id).toBe(r.category);
  });
});

describe('mutu komposisi', () => {
  it('resep bawaan dinilai layak (kecuali air mineral yang memang tawar)', () => {
    for (const r of CATALOG.recipes) if (r.id !== 'air_mineral') expect(quality(r.ingredients), r.id).toBeGreaterThan(50);
    expect(quality(CATALOG.recipe('air_mineral').ingredients)).toBeLessThan(30);
  });

  it('komposisi ekstrem dinilai rendah dengan alasan yang sesuai', () => {
    expect(quality({ beras: 1, cabai: 8 })).toBeLessThan(35);
    expect(reason({ beras: 1, cabai: 8 }, 'takaran')).toBe('terlalu-banyak-bumbu');
    expect(recipeQuality(CATALOG, { beras: 1, cabai: 8 }).factors.find((f) => f.id === 'dominasi')).toMatchObject({ reason: 'bahan-dominan', ingredients: ['cabai'] });
    expect(recipeQuality(CATALOG, { beras: 1, cabai: 2, bawang: 2 }).factors.find((f) => f.id === 'dominasi')).toMatchObject({ reason: 'rasa-ekstrem', axis: 'pedas' });
    expect(quality({ cabai: 1 })).toBeLessThan(30);
    expect(reason({ cabai: 1 }, 'takaran')).toBe('tanpa-badan');
    expect(reason({ ayam: 1, sirup: 1 }, 'padu')).toBe('bentrok');
  });

  it('menambah bahan atau memakai bahan mahal tidak otomatis menaikkan mutu', () => {
    const everything = Object.fromEntries(CATALOG.ingredients.map((i) => [i.id, 1]));
    expect(quality(everything)).toBeLessThan(quality(NASI_TELUR));
    const pricey = { ...NASI_TELUR, ayam: 3, ati_ampela: 3 };
    expect(baseCost(CATALOG, pricey)).toBeGreaterThan(baseCost(CATALOG, NASI_TELUR) * 2);
    expect(quality(pricey)).toBeLessThan(quality(NASI_TELUR));
  });

  it('terpisah dari selera: mutu sama, kecocokan tiap orang berbeda', () => {
    const profile = flavorProfile(CATALOG, PEDAS);
    const scores = CUSTOMER_TYPES.flatMap((t) => t.names.map((n) => matchTaste(profile, personTaste(t.id, n)).score));
    expect(Math.max(...scores) - Math.min(...scores)).toBeGreaterThan(40);
  });
});

describe('harga wajar', () => {
  it('jiplakan resep bawaan tidak lebih mahal dari aslinya', () => {
    for (const r of CATALOG.recipes) {
      expect(identicalBuiltins(CATALOG, r.ingredients)).toContain(r);
      expect(fairPrice(CATALOG, r.ingredients), r.id).toBeLessThanOrEqual(r.salePrice);
    }
  });

  it('kelipatan Rp500, dan bahan mahal di luar rentang tidak menambah untung', () => {
    const base = { beras: 1, telur: 1, ayam: 2, bawang: 2, kecap: 1 };
    const more = { ...base, ayam: 4 };
    expect(fairPrice(CATALOG, base) % 500).toBe(0);
    const margin = (c: Composition): number => fairPrice(CATALOG, c) - baseCost(CATALOG, c);
    expect(margin(more)).toBeLessThanOrEqual(margin(base) + 500);
  });
});

describe('selera pelanggan', () => {
  it('individual dan tetap: orang yang sama selalu sama, setipe tetap berbeda', () => {
    const type = CUSTOMER_TYPES[0]!;
    const [a, b] = type.names as [string, string];
    expect(personTaste(type.id, a)).toEqual(personTaste(type.id, a));
    expect(personTaste(type.id, a).preference).not.toEqual(personTaste(type.id, b).preference);
    const profile = flavorProfile(CATALOG, PEDAS);
    const scores = new Set(type.names.map((n) => matchTaste(profile, personTaste(type.id, n)).score));
    expect(scores.size).toBeGreaterThan(3);
  });

  it('pelanggan bernama lebih cocok dengan favoritnya daripada yang tidak disukainya', () => {
    for (const c of NAMED_CUSTOMERS.filter((n) => n.dislikes.length)) {
      const taste = namedTaste(CATALOG, c);
      const score = (id: string): number => matchTaste(flavorProfile(CATALOG, CATALOG.recipe(id).ingredients), taste).score;
      const avg = c.favorites.reduce((s, id) => s + score(id), 0) / c.favorites.length;
      expect(avg, c.id).toBeGreaterThan(score(c.dislikes[0]!));
    }
  });

  it('suka berbeda dari batas: penyuka pedas bertoleransi rendah menolak yang terlalu pedas', () => {
    const lover = (limit: number): TasteProfile => ({ preference: { ...flat(0), pedas: 1 }, tolerance: { ...flat(10), pedas: limit } });
    const mild = { ...flat(0), pedas: 3, gurih: 3 };
    const extreme = { ...flat(0), pedas: 10, gurih: 3 };
    expect(matchTaste(mild, lover(4)).over).toEqual([]);
    expect(matchTaste(extreme, lover(4)).likes).toContain('pedas');
    expect(matchTaste(extreme, lover(4)).over).toEqual(['pedas']);
    expect(matchTaste(extreme, lover(4)).score).toBeLessThan(matchTaste(mild, lover(4)).score);
    expect(matchTaste(extreme, lover(10)).score).toBeGreaterThan(matchTaste(extreme, lover(4)).score);
  });
});

// ---------- lewat sistem yang sudah ada ----------

const source = (id: string, ingredients: Composition, listed = true): CustomRecipeSource => ({ id, name: `Uji ${id}`, ingredients: { ...ingredients }, status: listed ? 'menu' : 'draft' });
const catalogOf = (...list: CustomRecipeSource[]): Catalog => withCustomRecipes(CATALOG, () => list);

function stateWith(ids: string[]): GameState {
  const s = createInitialState();
  s.unlockedRecipes.push(...ids);
  return s;
}

describe('katalog dengan resep kustom', () => {
  it('resep di luar menu tidak terdaftar tetapi tetap bisa dicari', () => {
    const cat = catalogOf(source('racikan_1', NASI_TELUR), source('racikan_2', PEDAS, false));
    expect(cat.recipes.map((r) => r.id)).toContain('racikan_1');
    expect(cat.recipes.map((r) => r.id)).not.toContain('racikan_2');
    expect(cat.recipe('racikan_2').ingredients).toEqual(PEDAS);
    expect(cat.hasRecipe('racikan_3')).toBe(false);
    expect(() => cat.recipe('racikan_3')).toThrow();
    expect(cat.recipes.slice(0, CATALOG.recipes.length)).toEqual(CATALOG.recipes);
    expect(CATALOG.hasRecipe(cat.recipe('racikan_1').custom!.iconOf)).toBe(true);
  });
});

describe('resep kustom di alur memasak, permintaan, dan penjualan', () => {
  const cat = catalogOf(source('racikan_1', NASI_TELUR));

  it('dimasak dengan prepareProducts: bahan berkurang tepat sekali, kurang bahan ditolak utuh', () => {
    const s = stateWith(['racikan_1']);
    for (const id of Object.keys(NASI_TELUR)) addStock(s.inventory.ingredients, id, 5, null, 100);
    prepareProducts(s, cat, [{ recipeId: 'racikan_1', portions: 3 }]);
    for (const id of Object.keys(NASI_TELUR)) expect(totalQty(s.inventory.ingredients[id])).toBe(2);
    expect(totalQty(s.inventory.products['racikan_1'])).toBe(3);
    const before = structuredClone(s);
    expect(() => prepareProducts(s, cat, [{ recipeId: 'racikan_1', portions: 3 }])).toThrow(/Bahan tidak cukup/);
    expect(s).toEqual(before);
  });

  it('minat dipengaruhi selera DAN harga; resep bawaan tidak terpengaruh selera', () => {
    const type = CUSTOMER_TYPES[0]!;
    const recipe = cat.recipe('racikan_1');
    const fan: TasteProfile = { preference: flat(1), tolerance: flat(10) };
    const hater: TasteProfile = { preference: flat(-1), tolerance: flat(10) };
    const appeal = (taste: TasteProfile, price: number, r = recipe): number => recipeAppeal(r, type, 1200, 18_000, { price, weather: 'cerah', drinkAppeal: 0, taste });
    expect(appeal(fan, recipe.salePrice)).toBeGreaterThan(appeal(hater, recipe.salePrice));
    expect(appeal(fan, recipe.salePrice * 2)).toBeLessThan(appeal(hater, recipe.salePrice));
    expect(appeal(hater, recipe.salePrice)).toBeGreaterThan(0);
    const nasi = CATALOG.recipe('nasi_goreng');
    expect(appeal(fan, nasi.salePrice, nasi)).toBe(appeal(hater, nasi.salePrice, nasi));
    expect(customAppeal(nasi, hater)).toBe(1);
  });

  it('tanpa resep kustom di menu, rencana pelanggan sama persis dengan sebelumnya', () => {
    const s = stateWith([]);
    const plans = (c: Catalog): CustomerPlan[] => {
      const rng = new SeededRandom('sama');
      return Array.from({ length: 50 }, () => planCustomer(rng, CUSTOMER_TYPES, s, c, 1200));
    };
    expect(plans(cat)).toEqual(plans(CATALOG));
  });

  it('pelanggan memesan, membeli dengan harga aturan pemain, dan penjualan tercatat', () => {
    const s = stateWith(['racikan_1']);
    const price = setPrice(s, cat.recipe('racikan_1'), 10_000);
    addStock(s.inventory.products, 'racikan_1', 200, 1, 2000);
    const rng = new SeededRandom('jual');
    let sold = 0;
    for (let i = 0; i < 200; i++) {
      const plan = planCustomer(rng, CUSTOMER_TYPES, s, cat, 1200);
      if (!plan.wants.includes('racikan_1')) continue;
      const out = resolveOrder(s, cat, plan, rng);
      const line = out.sold.find((l) => l.recipeId === 'racikan_1');
      if (line) expect(line.price).toBe(price);
      sold += line?.qty ?? 0;
      applySale(s, out);
    }
    expect(sold).toBeGreaterThan(10);
    expect(s.ledger.sold['racikan_1']).toBe(sold);
    expect(totalQty(s.inventory.products['racikan_1'])).toBe(200 - sold);
    expect(s.ledger.revenue).toBeGreaterThanOrEqual(sold * price);
  });

  it('pelanggan yang sama lebih puas dengan resep bermutu; pelanggan bernama ikut memakai seleranya', () => {
    const two = catalogOf(source('racikan_1', NASI_TELUR), source('racikan_2', { beras: 1, cabai: 8 }));
    const s = stateWith(['racikan_1', 'racikan_2']);
    for (const id of ['racikan_1', 'racikan_2']) addStock(s.inventory.products, id, 50, 1, 1000);
    const satisfaction = (id: string): number =>
      resolveOrder(s, two, { typeId: 'pekerja', name: 'Pak Budi', partySize: 1, budget: 50_000, patience: 10, wants: [id], paletteIndex: 0 }, new SeededRandom('puas')).satisfaction;
    expect(satisfaction('racikan_1')).toBeGreaterThan(satisfaction('racikan_2'));
    const gito = namedById('gito');
    const plan = planNamedCustomer(new SeededRandom('gito'), gito, CUSTOMER_TYPES.find((t) => t.id === gito.baseType)!, s, two, 1100);
    expect(plan.name).toBe(gito.name);
    expect(() => resolveOrder(s, two, plan, new SeededRandom('x'))).not.toThrow();
  });

  it('pesanan online bisa berisi resep kustom', () => {
    const s = stateWith(['racikan_1']);
    const rng = new SeededRandom('online');
    const orders = Array.from({ length: 80 }, (_, i) => createOrder(s, cat, rng, 1200, i));
    expect(orders.some((o) => o?.items.some((l) => l.recipeId === 'racikan_1'))).toBe(true);
  });

  it('porsi gratis premium juga dihitung untuk resep kustom di menu', () => {
    const s = stateWith(['racikan_1']);
    const builtin = Object.fromEntries(createInitialState().unlockedRecipes.map((id) => [id, 10]));
    expect(previewFreePortions(s, {}, 10)).toEqual({ ...builtin, racikan_1: 10 });
  });
});

describe('keseimbangan (simulasi 1.500 rombongan, stok tidak terbatas)', () => {
  /** Laba kotor per rombongan & porsi pembeli tiap menu. */
  function simulate(custom: Composition[]): { profit: number; share: number; buyers: Set<string> } {
    const list = custom.map((c, i) => source(`racikan_${i + 1}`, c));
    const cat = catalogOf(...list);
    const s = stateWith(['mi_goreng', 'mi_rebus', 'sate_ayam', 'bihun_goreng', 'kopi_panas', 'es_jeruk', ...list.map((r) => r.id)]);
    for (const id of s.unlockedRecipes) addStock(s.inventory.products, id, 1_000_000, null, 0);
    const rng = new SeededRandom('keseimbangan');
    let profit = 0;
    let all = 0;
    let own = 0;
    const buyers = new Set<string>();
    for (let i = 0; i < 1500; i++) {
      const plan = planCustomer(rng, CUSTOMER_TYPES, s, cat, 1200);
      for (const l of resolveOrder(s, cat, plan, rng).sold) {
        profit += l.qty * (l.price - baseCost(CATALOG, cat.recipe(l.recipeId).ingredients));
        all += l.qty;
        if (cat.recipe(l.recipeId).custom) {
          own += l.qty;
          buyers.add(`${plan.typeId}:${plan.name}`);
        }
      }
    }
    return { profit: profit / 1500, share: own / all, buyers };
  }

  const candidates: Record<string, Composition> = {
    seimbang: NASI_TELUR,
    pedas: PEDAS,
    mewah: { beras: 1, ayam: 2, ati_ampela: 2, telur: 1, bawang: 2, kecap: 2, cabai: 1 },
    manis: { roti: 1, pisang: 1, cokelat: 1, susu: 1 },
    minuman: { jahe: 1, jeruk: 1, gula: 1, air_minum: 1 },
  };

  it('tidak ada satu resep yang menguasai pasar atau melipatgandakan laba', () => {
    const base = simulate([]).profit;
    for (const [name, c] of Object.entries(candidates)) {
      const r = simulate([c]);
      expect(r.share, `${name}: pangsa`).toBeGreaterThan(0.01);
      expect(r.share, `${name}: pangsa`).toBeLessThan(0.35);
      expect(r.profit / base, `${name}: laba`).toBeLessThan(1.25);
      expect(r.profit / base, `${name}: laba`).toBeGreaterThan(0.75);
    }
  });

  it('resep berbeda punya ceruk pembeli berbeda', () => {
    const taste = (c: Composition): Map<string, number> => {
      const recipe = buildCustomRecipe(CATALOG, { id: 'racikan_9', name: 'x', ingredients: c });
      return new Map(CUSTOMER_TYPES.flatMap((t) => t.names.map((n): [string, number] => [`${t.id}:${n}`, customAppeal(recipe, personTaste(t.id, n))])));
    };
    const [a, b] = [taste(candidates.pedas!), taste(candidates.manis!)];
    const preferA = [...a].filter(([k, v]) => v > b.get(k)!).length;
    expect(preferA).toBeGreaterThan(a.size * 0.15);
    expect(preferA).toBeLessThan(a.size * 0.85);
  });
});
