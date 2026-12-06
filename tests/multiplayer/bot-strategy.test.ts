import { describe, expect, it } from 'vitest';
import { RoomCore } from '../../server/multiplayer/src/room/RoomCore';
import { addBot, listBots, runBots, setBotPaused, updateBotPersona } from '../../server/multiplayer/src/room/BotRunner';
import { applyPersonaPatch, BOT_INTERESTS, makePersona, normalizePersona } from '../../server/multiplayer/src/bot/persona';
import { chooseStrategy, emptyMemory, ownRecipeName, planGroup, planLand, planRecipe, planShares, planStaff, planUpgrade, type BotWorld } from '../../server/multiplayer/src/bot/strategy';
import { DAY_MS, sessionsOn } from '../../server/multiplayer/src/bot/schedule';
import { RECIPE_BY_ID } from '../../src/multiplayer/shared/stall/stallRules';
import { recipeNameOk } from '../../src/multiplayer/shared/quality/qualityRules';
import { memoryRoomStorage } from './helpers/sqlite';

const seq = (xs: number[]) => {
  let i = 0;
  return () => xs[i++ % xs.length]!;
};

function world(over: Partial<BotWorld> = {}): BotWorld {
  return {
    uid: 'bot_a',
    gameMs: 0,
    balance: 2_000_000,
    storageFree: 200,
    stall: { ownerUid: 'bot_a', ownerName: 'rina', location: 'main-street', upgrades: [], popularity: 10, reputation: 50, rivals: 0, menu: [], recipes: [], unlocked: ['tahu_goreng', 'es_teh'], today: { day: 1, customers: 0, sold: 0 }, settledGameMs: 0 },
    activeRecipes: [RECIPE_BY_ID.get('tahu_goreng')!],
    plots: [],
    buildings: [],
    inventory: [],
    market: { listings: [] },
    invest: { t: 'invest', offers: [], holdings: [], myStall: { ownerBp: 10_000, holders: [], dividends: [] }, groups: [], group: null },
    landOffers: [],
    staff: { employees: [], candidates: { stall: [{ key: 'k', spec: 'stall', slot: 0, day: 1, name: 'Sari', tier: 'pemula', wage: 5_000, hireCost: 25_000 }], promo: [], production: [] } },
    ...over,
  };
}

describe('persona strategi', () => {
  it('persona lama dilengkapi; patch admin dibatasi', () => {
    const p = makePersona(3);
    const { ambition: _a, interests: _i, ...old } = p;
    expect(normalizePersona(old as typeof p)).toEqual(p);
    for (const k of BOT_INTERESTS) expect(p.interests[k]).toBeGreaterThanOrEqual(0.2);
    expect(applyPersonaPatch(p, { markup: 1.3, interests: { land: 0 } })).toMatchObject({ ok: true, persona: { markup: 1.3, interests: { land: 0 } } });
    expect(applyPersonaPatch(p, { markup: 9 })).toEqual({ ok: false, field: 'markup' });
    expect(applyPersonaPatch(p, { batch: 2.5 })).toEqual({ ok: false, field: 'batch' });
    expect(applyPersonaPatch(p, { favorites: ['tidak_ada'] })).toEqual({ ok: false, field: 'favorites' });
  });
});

describe('pilihan strategi', () => {
  it('tanpa ambisi tidak membaca dunia; bidang yang dicoba diberi jeda', () => {
    const p = { ...makePersona(1), ambition: 0 };
    let reads = 0;
    expect(chooseStrategy(p, emptyMemory(), 0, () => 0.5, () => (reads++, world()))).toBeNull();
    expect(reads).toBe(0);
    const mem = emptyMemory();
    const c = chooseStrategy({ ...p, ambition: 1 }, mem, 1000, seq([0.1, 0.9, 0.3, 0.7, 0.5]), () => world());
    expect(c).not.toBeNull();
    expect(mem.cd[c!.interest]).toBeGreaterThan(1000);
  });

  it('upgrade termurah yang terjangkau; tidak ada bila saldo kurang', () => {
    const p = { ...makePersona(1), risk: 0.5 };
    expect(planUpgrade(p, world())).toMatchObject({ a: 'upgrade' });
    expect(planUpgrade(p, world({ balance: 10 }))).toBeNull();
  });

  it('resep sendiri memakai bahan yang cocok dan nama yang sah; resep pribadi lalu dibagikan', () => {
    const p = { ...makePersona(1), maxOwnRecipes: 1 };
    const act = planRecipe(p, world(), () => 0.4);
    expect(act).toMatchObject({ a: 'createRecipe' });
    if (act?.a === 'createRecipe') expect(recipeNameOk(act.name)).toBe(true);
    expect(ownRecipeName(RECIPE_BY_ID.get('es_teh')!, 'gula')).not.toBeNull();
    const own = { id: 'own_abcd123', name: 'Tahu Pedas', base: 'tahu_goreng', extras: ['cabai'], category: 'gorengan', salePrice: 3000, unitCost: 1000, tier: 'cocok' as const, ownerUid: 'bot_a', ownerName: 'rina', share: 'private' as const, fee: 0 };
    const share = planRecipe(p, world({ stall: { ...world().stall, recipes: [own] } }), () => 0.9);
    expect(share).toMatchObject({ a: 'shareRecipe', recipe: own.id, share: 'licensed' });
  });

  it('tanah: bangun di plot kosong milik sendiri, beli plot bila belum punya', () => {
    const p = { ...makePersona(1), risk: 0.5, maxPlots: 1 };
    expect(planLand(p, world({ plots: [{ id: 'F07', ownerUid: 'bot_a', ownerName: 'rina' }] }), () => 0.9)).toMatchObject({ a: 'build', plot: 'F07' });
    expect(planLand(p, world({ plots: [{ id: 'L07', ownerUid: null, ownerName: null }] }), () => 0)).toEqual({ a: 'buyPlot', plot: 'L07' });
    expect(planLand({ ...p, maxPlots: 0 }, world({ plots: [{ id: 'L07', ownerUid: null, ownerName: null }] }), () => 0)).toBeNull();
  });

  it('saham, kelompok, pegawai', () => {
    const p = makePersona(1);
    expect(planShares(p, world(), () => 0.9)).toMatchObject({ a: 'offerShares', stall: 'bot_a' });
    expect(planShares(p, world({ invest: { ...world().invest, myStall: { ownerBp: 5_100, holders: [], dividends: [] } } }), () => 0.9)).toBeNull();
    expect(planGroup(p, world(), () => 0.9)).toMatchObject({ a: 'createGroup' });
    expect(planGroup(p, world({ invest: { ...world().invest, groups: [{ id: 'grp_abcdef', name: 'Guyub', members: 2, leaderName: 'x' }] } }), () => 0.1)).toEqual({ a: 'joinGroup', group: 'grp_abcdef' });
    expect(planStaff({ ...p, risk: 0.5 }, world(), () => 0.1)).toEqual({ a: 'hireStaff', spec: 'stall', slot: 0, day: 1 });
  });
});

describe('bot di room: strategi, jeda, persona, modal awal', () => {
  function room() {
    let now = Date.UTC(2026, 11, 6, 0, 0, 0);
    let n = 0;
    const storage = memoryRoomStorage();
    const core = new RoomCore(storage, () => [], () => now, {}, () => `id${++n}`);
    core.init({ id: 'abcdefghjk', name: 'Uji Strategi', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 });
    return { core, storage, get now() { return now; }, set now(v: number) { now = v; } };
  }

  it('modal awal admin dipakai; langkah strategis diterima server tanpa error', () => {
    const r = room();
    const persona = addBot(r.core, r.storage.sql, { uid: 'bot_s1', username: 'sari99', seed: 7, startingCapital: 3_000_000 }, r.now);
    expect(r.core.world.balance('bot_s1')).toBe(3_000_000);
    updateBotPersona(r.storage.sql, 'bot_s1', { ambition: 1, maxPlots: 1, maxOwnRecipes: 1, sessionsPerDay: 4, sessionMinutes: 120 }, r.now);
    const strategic = new Set(['upgrade', 'move', 'createRecipe', 'shareRecipe', 'buyPlot', 'build', 'upgradeBuilding', 'offerLand', 'buyLand', 'listGoods', 'buyListing', 'offerShares', 'buyShares', 'createGroup', 'joinGroup', 'groupDeposit', 'groupDistribute', 'hireStaff', 'setStaffSettings', 'pauseStaff', 'fireStaff']);
    const ok: string[] = [];
    const bad: string[] = [];
    const message = r.core.message.bind(r.core);
    r.core.message = (conn, raw) => {
      const a = (JSON.parse(raw as string) as { a: string }).a;
      const send = conn.send.bind(conn);
      conn.send = (t: string) => {
        const m = JSON.parse(t) as { t: string; ok?: boolean; code?: string };
        if (m.t === 'error') bad.push(`${a}:error`);
        if (m.t === 'result') (m.ok ? strategic.has(a) && ok.push(a) : m.code !== 'storage_full' && bad.push(`${a}:${m.code}`));
        send(t);
      };
      message(conn, raw);
      conn.send = send;
    };
    const end = r.now + 2 * DAY_MS;
    while (r.now < end) r.now = Math.max(r.now + 1000, runBots(r.core, r.storage.sql, r.now, () => true) ?? r.now + 60_000);
    expect(bad).toEqual([]);
    expect(ok.length).toBeGreaterThan(0);
    void persona;
  }, 60_000);

  it('bot yang dijeda keluar dan tidak online; dilanjutkan → masuk lagi di sesinya', () => {
    const r = room();
    const persona = addBot(r.core, r.storage.sql, { uid: 'bot_p1', username: 'dewi07', seed: 21 }, r.now);
    const s = sessionsOn(persona, Math.floor((r.now + 7 * 3_600_000) / DAY_MS))[0]!;
    r.now = s.start + 1;
    runBots(r.core, r.storage.sql, r.now, () => true);
    expect(r.core.onlineCount()).toBe(1);
    expect(setBotPaused(r.core, r.storage.sql, 'bot_p1', true, r.now)).toBe(true);
    expect(r.core.onlineCount()).toBe(0);
    expect(runBots(r.core, r.storage.sql, r.now + 1000, () => true)).toBeNull();
    expect(listBots(r.storage.sql, r.now)[0]).toMatchObject({ paused: true, online: false });
    setBotPaused(r.core, r.storage.sql, 'bot_p1', false, r.now);
    runBots(r.core, r.storage.sql, r.now + 2000, () => true);
    expect(r.core.onlineCount()).toBe(1);
    expect(setBotPaused(r.core, r.storage.sql, 'bot_tidakada', true, r.now)).toBe(false);
  });

  it('ubah persona: tersimpan dan nilai salah ditolak', () => {
    const r = room();
    addBot(r.core, r.storage.sql, { uid: 'bot_q1', username: 'wulan_ar', seed: 5 }, r.now);
    expect(updateBotPersona(r.storage.sql, 'bot_q1', { sessionsPerDay: 5 }, r.now)).toMatchObject({ ok: true });
    expect(listBots(r.storage.sql, r.now)[0]?.persona.sessionsPerDay).toBe(5);
    expect(updateBotPersona(r.storage.sql, 'bot_q1', { sessionsPerDay: 50 }, r.now)).toEqual({ ok: false, code: 'bad_request', field: 'sessionsPerDay' });
    expect(updateBotPersona(r.storage.sql, 'bot_x', {}, r.now)).toEqual({ ok: false, code: 'not_found' });
  });
});
