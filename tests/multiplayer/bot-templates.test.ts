import { describe, expect, it } from 'vitest';
import { RoomCore } from '../../server/multiplayer/src/room/RoomCore';
import { RoomAdmin } from '../../server/multiplayer/src/room/RoomAdmin';
import { addBot, deleteBot, listBots, runBots } from '../../server/multiplayer/src/room/BotRunner';
import { applyPersonaPatch, makePersona, personaFromTemplate } from '../../server/multiplayer/src/bot/persona';
import { planTurn } from '../../server/multiplayer/src/bot/planner';
import { planMarket, planRecipe, planStaff, type BotWorld } from '../../server/multiplayer/src/bot/strategy';
import { DAY_MS, sessionAt } from '../../server/multiplayer/src/bot/schedule';
import { BOT_TEMPLATES } from '../../src/multiplayer/shared/botTemplates';
import { RECIPE_BY_ID } from '../../src/multiplayer/shared/stall/stallRules';
import { memoryRoomStorage } from './helpers/sqlite';

describe('template persona', () => {
  it('banyak template, id unik, dan semua nilainya lolos batas persona', () => {
    expect(BOT_TEMPLATES.length).toBeGreaterThanOrEqual(40);
    expect(new Set(BOT_TEMPLATES.map((t) => t.id)).size).toBe(BOT_TEMPLATES.length);
    for (const t of BOT_TEMPLATES) {
      expect(applyPersonaPatch(makePersona(1), t.patch as Record<string, unknown>), t.id).toMatchObject({ ok: true });
      expect(personaFromTemplate(9, t.id)?.template).toBe(t.id);
    }
    expect(personaFromTemplate(9, 'tidak_ada')).toBeNull();
    expect(personaFromTemplate(9, undefined)).toEqual(makePersona(9));
  });

  it('template menimpa sebagian; dua bot dengan template sama tetap berbeda', () => {
    const a = personaFromTemplate(1, 'sepanjang_hari')!;
    const b = personaFromTemplate(2, 'sepanjang_hari')!;
    expect(a).toMatchObject({ wakeHour: 0, sessionsPerDay: 6, sessionMinutes: 150 });
    expect(a.markup === b.markup && a.favorites.join() === b.favorites.join() && a.batch === b.batch).toBe(false);
  });
});

describe('jadwal ditampilkan ke admin', () => {
  it('daftar bot memuat sesi hari ini dan sesi berikutnya; offline di luar sesi', () => {
    let now = Date.UTC(2026, 11, 6, 17, 9); // 00:09 WIB
    const storage = memoryRoomStorage();
    const core = new RoomCore(storage, () => [], () => now, {}, () => 'x');
    core.init({ id: 'abcdefghjk', name: 'Jadwal', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 });
    const p = addBot(core, storage.sql, { uid: 'bot_j1', username: 'yoga07', seed: 4, template: 'sepanjang_hari' }, now);
    runBots(core, storage.sql, now, () => true);
    const b = listBots(storage.sql, now)[0]!;
    expect(b.schedule).toHaveLength(6);
    expect(b.online).toBe(sessionAt(p, now) !== null);
    if (!b.online) expect(b.nextSession).toBe(b.schedule.find((s) => s.start > now)?.start ?? b.nextSession);
    // Pada awal sesi berikutnya bot online.
    now = b.nextSession! + 1;
    runBots(core, storage.sql, now, () => true);
    expect(listBots(storage.sql, now)[0]?.online).toBe(true);
    void DAY_MS;
  });
});

function world(over: Partial<BotWorld> = {}): BotWorld {
  return {
    uid: 'bot_a', gameMs: 0, balance: 2_000_000, storageFree: 200,
    stall: { ownerUid: 'bot_a', ownerName: 'rina', location: 'main-street', upgrades: [], popularity: 10, reputation: 50, rivals: 0, menu: [], recipes: [], unlocked: ['tahu_goreng'], today: { day: 1, customers: 0, sold: 0 }, settledGameMs: 0 },
    activeRecipes: [RECIPE_BY_ID.get('tahu_goreng')!], plots: [], buildings: [], inventory: [], market: { listings: [], contracts: [] },
    invest: { t: 'invest', offers: [], holdings: [], myStall: { ownerBp: 10_000, holders: [], dividends: [] }, groups: [], group: null },
    landOffers: [], staff: { employees: [], candidates: { stall: [], promo: [], production: [{ key: 'k', spec: 'production', slot: 1, day: 2, name: 'Bayu', tier: 'pemula', wage: 5_000, hireCost: 25_000 }] } },
    ...over,
  };
}

describe('lisensi, kontrak, Asisten Produksi', () => {
  const shared = { id: 'own_xyz1234', name: 'Tahu Spesial', base: null, extras: null, category: 'gorengan', salePrice: 4000, unitCost: 1500, tier: 'cocok' as const, ownerUid: 'u_b', ownerName: 'budi', share: 'licensed' as const, fee: 200, licensed: false };

  it('melisensi resep yang untung, lalu menjualnya tanpa tahu bahannya', () => {
    const p = { ...makePersona(1), maxLicenses: 1, maxOwnRecipes: 0 };
    expect(planRecipe(p, world({ recipeMarket: [shared] }), () => 0.1)).toEqual({ a: 'licenseRecipe', recipe: shared.id });
    expect(planRecipe(p, world({ recipeMarket: [{ ...shared, licensed: true }] }), () => 0.1)).toBeNull();
    const acts = planTurn({ persona: { ...p, favorites: [] }, unlocked: [], menuPrice: new Map(), stockOf: () => 0, pantryOf: () => 0, balance: 1_000_000, licensed: [{ id: shared.id, salePrice: 4000, unitCost: 1500, fee: 200 }] });
    expect(acts.map((a) => a.a)).toEqual(['setPrice', 'cook']);
    expect(acts.some((a) => a.a === 'buyGoods')).toBe(false);
  });

  it('memenuhi kontrak terbuka untuk barang hasil produksinya', () => {
    const contract = { id: 'ct_abc', buyerUid: 'u_b', buyerName: 'budi', sellerUid: null, sellerName: null, item: 'tahu', qtyPerDay: 5, price: 2000, days: 3, delivered: 0, failed: 0, status: 'open' as const, startDay: null };
    const w = world({ buildings: [{ id: 'b1', plotId: 'I05', ownerUid: 'bot_a', ownerName: 'rina', type: 'pabrik_tahu', level: 1, readyGameMs: 0, running: true, halt: null, cycleStartGameMs: 0 }], market: { listings: [], contracts: [contract] } });
    expect(planMarket(makePersona(1), w, () => 0.1)).toEqual({ a: 'acceptContract', contract: 'ct_abc' });
  });

  it('merekrut Asisten Produksi bila punya bangunan produksi, lalu memberinya tugas', () => {
    const p = { ...makePersona(1), risk: 0.5 };
    const b = { id: 'b1', plotId: 'I05', ownerUid: 'bot_a', ownerName: 'rina', type: 'pabrik_tahu', level: 1, readyGameMs: 0, running: true, halt: null, cycleStartGameMs: 0 };
    const emp = { id: 'e1', spec: 'stall' as const, name: 'Sari', tier: 'pemula' as const, wage: 5000, status: 'active' as const, unpaidDays: 0, hiredGameMs: 0, settings: { rules: { tahu_goreng: { on: true, trigger: 3, qty: 5 } }, allowBuy: true, dailyBudget: 1, spentToday: 0 } };
    expect(planStaff(p, world({ buildings: [b], staff: { ...world().staff, employees: [emp] } }), () => 0.1)).toEqual({ a: 'hireStaff', spec: 'production', slot: 1, day: 2 });
    const prod = { ...emp, id: 'e2', spec: 'production' as const, settings: undefined, prodSettings: { warehouse: { on: false, pauseOverCap: false, warnPct: 90, caps: {} }, sellExpiring: { on: false, hours: 12 }, buyInputs: { on: false, buildings: [], items: {}, dailyBudget: 1, maxQtyPerDay: 1, maxPricePct: 120 }, spentToday: 0, qtyToday: 0 } };
    const act = planStaff(p, world({ buildings: [b], staff: { ...world().staff, employees: [emp, prod] } }), () => 0.1);
    expect(act).toMatchObject({ a: 'setStaffSettings', employee: 'e2', settings: { sellExpiring: { on: true }, buyInputs: { on: true, items: { kedelai: { on: true } } } } });
  });
});

describe('hapus bot dari daftar pemain', () => {
  it('bot keluar, progres & baris pemainnya hilang; pemain asli tidak tersentuh', () => {
    const now = Date.UTC(2026, 11, 6, 3, 0, 0);
    const storage = memoryRoomStorage();
    const core = new RoomCore(storage, () => [], () => now, {}, () => `id${Math.random()}`);
    core.init({ id: 'abcdefghjk', name: 'Hapus', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 });
    core.registerMember('u_a', 'alice');
    const admin = new RoomAdmin(core, storage);
    addBot(core, storage.sql, { uid: 'bot_d1', username: 'nisa99', seed: 3, startingCapital: 900_000 }, now);
    expect(admin.players().players.find((p) => p.uid === 'bot_d1')?.bot).toBe(true);
    expect(admin.players().players.find((p) => p.uid === 'u_a')?.bot).toBe(false);
    expect(deleteBot(core, storage.sql, 'bot_d1', now, () => admin.act('admin', 'bot_d1', { action: 'reset' }))).toBe(true);
    expect(admin.players().players.map((p) => p.uid)).toEqual(['u_a']);
    expect(listBots(storage.sql, now)).toEqual([]);
    expect(deleteBot(core, storage.sql, 'bot_d1', now, () => undefined)).toBe(false);
  });
});
