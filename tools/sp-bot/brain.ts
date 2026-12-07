/**
 * "Otak" bot single player: memainkan SATU hari permainan memakai mesin game yang asli (tanpa layar).
 *
 * Alurnya sama seperti pemain: belanja bahan → masak → buka lapak (simulasi pembeli asli) → tutup → hari
 * berikutnya. Persona membuat setiap bot berbeda dan tidak sempurna:
 * - `skill` rendah = perkiraan pembeli meleset (stok kurang/sisa), lebih sering lupa upgrade;
 * - `priceFactor` / `stockBias` = gaya dagang;
 * - `upgradeAppetite` & `cashReserve` = keberanian belanja upgrade.
 * Dipakai runner (tools/sp-bot/runner.ts) dan tes.
 */
import { GAME_CONFIG } from '../../src/config/gameConfig';
import type { GameContext } from '../../src/core/GameContext';
import { CATALOG } from '../../src/data/catalog';
import { CUSTOMER_TYPES } from '../../src/data/customers';
import type { SpBotPersona } from '../../src/multiplayer/shared/spBot';
import { maxPortionsPerOrder } from '../../src/systems/CookingSystem';
import { arrivalChancePerMinute } from '../../src/systems/DemandSystem';
import { storageCapacity, storedUnits } from '../../src/systems/EconomySystem';
import { totalQty } from '../../src/systems/InventorySystem';
import { SalesSimulation, modifiersOf } from '../../src/systems/SalesSimulation';
import { TUTORIAL_DONE } from '../../src/systems/TutorialSystem';
import { UPGRADES, upgradeBlockers } from '../../src/systems/UpgradeSystem';
import { getMap } from '../../src/world/maps';
import { activeAnchors } from '../../src/world/MapData';

export interface DayResult {
  day: number;
  revenue: number;
  net: number;
  money: number;
  bankrupt: boolean;
}

/** Normal acak (Box–Muller) dari pengacak 0–1. */
function gauss(r: () => number): number {
  const u = Math.max(1e-9, r());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

/** Tutorial dilewati seperti pemain yang sudah paham (tutorial hanya UI). */
export function skipTutorial(ctx: GameContext): void {
  if (ctx.store.get().tutorial !== TUTORIAL_DONE) ctx.store.update('bot-lewati-tutorial', (d) => {
    d.tutorial = TUTORIAL_DONE;
  });
}

function maxPortionsOf(ctx: GameContext, recipeId: string): number {
  const s = ctx.store.get();
  let max = Infinity;
  for (const [ing, per] of Object.entries(CATALOG.recipe(recipeId).ingredients)) max = Math.min(max, Math.floor(totalQty(s.inventory.ingredients[ing]) / per));
  return Number.isFinite(max) ? max : 0;
}

/** Mainkan satu hari. `r` = pengacak khusus hari ini (deterministik per bot & hari). */
export function playDay(ctx: GameContext, p: SpBotPersona, r: () => number): DayResult {
  let s = ctx.store.get();

  // 1) Upgrade: hanya kadang-kadang (manusia tidak membuka menu upgrade setiap hari).
  if (r() < 0.25 + p.upgradeAppetite * 0.5) {
    for (const u of UPGRADES) {
      s = ctx.store.get();
      const margin = 1 + (1 - p.upgradeAppetite) * 2.5;
      if (upgradeBlockers(s, u).length === 0 && s.player.money > u.cost * margin + p.cashReserve && r() < 0.4 + p.skill * 0.5) ctx.actions.buyUpgrade(u.id);
    }
  }

  // 2) Harga: gaya persona, sesekali diutak-atik sedikit.
  s = ctx.store.get();
  const wobble = 1 + (r() < 0.2 ? (r() - 0.5) * 0.1 : 0);
  const miss = 1 - p.skill;
  for (const id of s.unlockedRecipes) {
    // Kurang ahli → kadang salah pasang harga satu menu (terlalu murah/mahal).
    const mistake = r() < miss * 0.4 ? 1 + (r() - 0.5) * 0.4 : 1;
    const target = Math.round((CATALOG.recipe(id).salePrice * p.priceFactor * wobble * mistake) / 500) * 500;
    if (s.prices?.[id] !== target) ctx.actions.setPrice(id, Math.max(500, target));
  }

  // 3) Perkiraan pembeli: makin rendah skill, makin meleset.
  s = ctx.store.get();
  let groups = 0;
  const mods = modifiersOf(s);
  for (let m = GAME_CONFIG.dayCycle.openMinutes; m < GAME_CONFIG.dayCycle.closeMinutes; m++) groups += arrivalChancePerMinute(m, s.player.popularity, mods);
  const guessError = Math.max(0.35, 1 + gauss(r) * (1 - p.skill) * 0.6);
  const persons = groups * 2 * guessError * p.stockBias;
  const menu = s.unlockedRecipes.map((id) => CATALOG.recipe(id));
  const foods = menu.filter((x) => x.category !== 'minuman');
  const drinks = menu.filter((x) => x.category === 'minuman');
  const target = new Map<string, number>();
  for (const x of foods) target.set(x.id, Math.ceil((persons * 1.5) / Math.max(1, foods.length)));
  for (const x of drinks) target.set(x.id, Math.ceil((persons * 0.8) / Math.max(1, drinks.length)));
  // Kurang ahli → kadang lupa memasak satu menu hari ini.
  if (target.size > 1 && r() < miss * 0.5) target.delete([...target.keys()][Math.floor(r() * target.size)]!);

  // 4) Belanja bahan yang kurang, muat gudang, kurangi bila uang tidak cukup.
  const need = new Map<string, number>();
  for (const [id, n] of target) {
    const portions = Math.max(0, Math.min(n - totalQty(s.inventory.products[id]), maxPortionsPerOrder(s)));
    target.set(id, portions);
    for (const [ing, per] of Object.entries(CATALOG.recipe(id).ingredients)) need.set(ing, (need.get(ing) ?? 0) + per * portions);
  }
  let room = storageCapacity(s) - storedUnits(s);
  let cart = [...need.entries()]
    .map(([ing, units]) => {
      const def = CATALOG.ingredient(ing);
      const missing = units - totalQty(s.inventory.ingredients[ing]);
      return { ingredientId: ing, packs: Math.max(0, Math.min(50, Math.ceil(missing / def.packSize))) };
    })
    .filter((l) => l.packs > 0)
    .map((l) => {
      const size = CATALOG.ingredient(l.ingredientId).packSize;
      const packs = Math.max(0, Math.min(l.packs, Math.floor(room / size)));
      room -= packs * size;
      return { ...l, packs };
    })
    .filter((l) => l.packs > 0);
  for (let k = 0; k < 30 && cart.length; k++) {
    if (ctx.actions.buyIngredients(cart).ok) break;
    cart = cart.some((l) => l.packs > 1) ? cart.map((l) => ({ ...l, packs: Math.max(1, Math.floor(l.packs / 2)) })) : cart.slice(0, -1);
  }

  // 5) Masak.
  for (const [recipeId, portions] of target) {
    const n = Math.min(portions, maxPortionsOf(ctx, recipeId));
    if (n > 0) ctx.actions.prepare([{ recipeId, portions: n }]);
  }

  // 6) Jualan: simulasi pembeli yang sama dengan game (tanpa layar).
  ctx.actions.startSelling();
  const state = ctx.store.get();
  const sim = new SalesSimulation(
    activeAnchors(getMap(state.mapId).customers!, state.upgrades),
    CATALOG,
    CUSTOMER_TYPES,
    {
      getState: () => ctx.store.get(),
      order: (plan, waited, rng) => ctx.actions.serveCustomer(plan, waited, rng),
      walkAway: (plan) => ctx.actions.customerWalkedAway(plan),
      setClock: (m) => ctx.actions.setClock(m),
    },
    { seed: `sp-${p.seed}-${state.calendar.day}`, startMinutes: GAME_CONFIG.dayCycle.openMinutes },
  );
  for (let guard = 0; !sim.isEnded && guard < 40_000; guard++) sim.advance(0.5);
  const report = ctx.actions.finishSelling();
  s = ctx.store.get();
  const result: DayResult = { day: s.calendar.day, revenue: report?.revenue ?? 0, net: report?.netProfit ?? 0, money: s.player.money, bankrupt: s.bankrupt };
  if (!s.bankrupt) ctx.actions.startNextDay();
  ctx.saveNow();
  return result;
}
