import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import { actId, kickBot, runBots, type BotRow } from '../../server/multiplayer/src/room/BotRunner';
import { generateUsername, isHumanLikeUsername, makePersona, type BotPersona } from '../../server/multiplayer/src/bot/persona';
import { DAY_MS, isWeekend, nextSessionStart, sessionAt, sessionsOn, wibDay } from '../../server/multiplayer/src/bot/schedule';
import { planTurn, targetPrice } from '../../server/multiplayer/src/bot/planner';
import { MP_RECIPES, RECIPE_BY_ID, priceBounds } from '../../src/multiplayer/shared/stall/stallRules';
import type { ServerMessage } from '../../src/multiplayer/shared/protocol';
import { memoryRoomStorage } from './helpers/sqlite';

describe('persona & nama bot', () => {
  it('nama bot terlihat seperti pemain dan tidak mengandung "bot"', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const name = generateUsername(seed);
      expect(isHumanLikeUsername(name), name).toBe(true);
      expect(name.toLowerCase()).not.toContain('bot');
    }
    expect(isHumanLikeUsername('botani')).toBe(false);
    expect(isHumanLikeUsername('rina_bot')).toBe(false);
    expect(isHumanLikeUsername('ab')).toBe(false);
  });

  it('persona deterministik dari seed dan nilainya dalam rentang', () => {
    expect(makePersona(42)).toEqual(makePersona(42));
    for (let seed = 1; seed <= 200; seed++) {
      const p = makePersona(seed);
      expect(p.markup).toBeGreaterThanOrEqual(0.9);
      expect(p.markup).toBeLessThanOrEqual(1.25);
      expect(p.wakeHour).toBeGreaterThanOrEqual(5);
      expect(p.wakeHour).toBeLessThanOrEqual(7);
      expect(p.sessionsPerDay).toBeGreaterThanOrEqual(2);
      expect(p.sessionsPerDay).toBeLessThanOrEqual(3);
      expect(p.sessionMinutes).toBeGreaterThanOrEqual(25);
      expect(p.sessionMinutes).toBeLessThanOrEqual(60);
      expect(p.favorites).toHaveLength(2);
      expect(p.favorites[0]).not.toBe(p.favorites[1]);
      for (const f of p.favorites) expect(RECIPE_BY_ID.get(f)?.unlock.type).toBe('start');
    }
  });
});

describe('jadwal online/offline', () => {
  it('sesi tidak tumpang tindih, berada di jam bangun, dan tidak lewat tengah malam WIB', () => {
    for (let seed = 1; seed <= 100; seed++) {
      // Tanpa hari libur acak, supaya jumlah sesi pasti.
      const p = { ...makePersona(seed), skipDayChance: 0 };
      for (let day = 20_000; day < 20_007; day++) {
        const sessions = sessionsOn(p, day);
        expect(sessions).toHaveLength(isWeekend(day) ? p.weekendSessions : p.sessionsPerDay);
        const dayStart = day * DAY_MS - 7 * 3_600_000;
        for (let i = 0; i < sessions.length; i++) {
          const s = sessions[i]!;
          expect(s.end).toBeGreaterThan(s.start);
          expect(s.start).toBeGreaterThanOrEqual(dayStart + p.wakeHour * 3_600_000);
          expect(s.end).toBeLessThan(dayStart + DAY_MS);
          expect(s.end).toBeLessThanOrEqual(dayStart + p.sleepHour * 3_600_000);
          if (i > 0) expect(s.start).toBeGreaterThanOrEqual(sessions[i - 1]!.end);
        }
      }
    }
  });

  it('bot offline saat tengah malam WIB dan online di dalam sesi', () => {
    const p = { ...makePersona(7), skipDayChance: 0 };
    const day = 20_000;
    const dayStart = day * DAY_MS - 7 * 3_600_000;
    expect(sessionAt(p, dayStart + 60_000)).toBeNull(); // 00:01 WIB
    const first = sessionsOn(p, day)[0]!;
    expect(sessionAt(p, first.start + 1)).toEqual(first);
    expect(sessionAt(p, first.end)).toBeNull();
    expect(wibDay(first.start)).toBe(day);
  });

  it('awal sesi berikutnya selalu di masa depan', () => {
    const p = makePersona(9);
    let t = Date.UTC(2026, 11, 6, 0, 0, 0);
    for (let i = 0; i < 10; i++) {
      const next = nextSessionStart(p, t);
      expect(next).toBeGreaterThan(t);
      t = next;
    }
  });
});

describe('perencana aksi', () => {
  const persona: BotPersona = { ...makePersona(3), favorites: ['nasi_goreng', 'tempe_goreng'], restockBelow: 3, batch: 4 };

  it('menetapkan harga sesuai markup persona dalam batas harga', () => {
    const r = RECIPE_BY_ID.get('nasi_goreng')!;
    const t = targetPrice(persona, r);
    const b = priceBounds(r);
    expect(t).toBeGreaterThanOrEqual(b.min);
    expect(t).toBeLessThanOrEqual(b.max);
    const acts = planTurn({ persona, unlocked: ['nasi_goreng', 'tempe_goreng'], menuPrice: new Map(), stockOf: () => 10, pantryOf: () => 99, balance: 1e9 });
    expect(acts).toContainEqual({ a: 'setPrice', recipe: 'nasi_goreng', price: t });
  });

  it('tidak memasak resep yang belum terbuka', () => {
    const acts = planTurn({ persona, unlocked: [], menuPrice: new Map(), stockOf: () => 0, pantryOf: () => 99, balance: 1e9 });
    expect(acts).toEqual([]);
  });

  it('memasak langsung saat stok menipis (bahan kurang dibeli otomatis oleh server, tanpa aksi beli terpisah)', () => {
    const acts = planTurn({ persona, unlocked: ['nasi_goreng'], menuPrice: new Map([['nasi_goreng', RECIPE_BY_ID.get('nasi_goreng')!.salePrice]]), stockOf: () => 0, pantryOf: () => 0, balance: 1e9 });
    expect(acts.some((a) => a.a === 'buyGoods')).toBe(false);
    expect(acts.at(-1)).toEqual({ a: 'cook', recipe: 'nasi_goreng', qty: persona.batch });
  });

  it('porsi masak dibatasi maxCook', () => {
    const acts = planTurn({ persona, unlocked: ['nasi_goreng'], menuPrice: new Map(), stockOf: () => 0, pantryOf: () => 0, balance: 1e9, maxCook: 2 });
    expect(acts.at(-1)).toEqual({ a: 'cook', recipe: 'nasi_goreng', qty: 2 });
  });

  it('tidak memasak bila anggaran tidak cukup untuk bahan', () => {
    const acts = planTurn({ persona, unlocked: ['nasi_goreng'], menuPrice: new Map(), stockOf: () => 0, pantryOf: () => 0, balance: 0 });
    expect(acts.some((a) => a.a === 'cook')).toBe(false);
  });

  it('tidak melakukan apa-apa bila stok cukup dan harga sudah sesuai', () => {
    const r = RECIPE_BY_ID.get('nasi_goreng')!;
    const acts = planTurn({ persona, unlocked: ['nasi_goreng'], menuPrice: new Map([['nasi_goreng', targetPrice(persona, r)]]), stockOf: () => 50, pantryOf: () => 0, balance: 1e9 });
    expect(acts).toEqual([]);
  });

  it('jumlah aksi per tick dibatasi', () => {
    const acts = planTurn({ persona: { ...persona, favorites: [MP_RECIPES[0]!.id, MP_RECIPES[1]!.id] }, unlocked: MP_RECIPES.map((r) => r.id), menuPrice: new Map(), stockOf: () => 0, pantryOf: () => 0, balance: 1e12 });
    expect(acts.length).toBeLessThanOrEqual(16);
  });
});

/** Koneksi uji untuk pemain asli (soket palsu). */
class Conn implements RoomConn {
  state: ConnState | null = null;
  sent: ServerMessage[] = [];
  send(t: string) {
    this.sent.push(JSON.parse(t) as ServerMessage);
  }
  close() {}
  getState() {
    return this.state;
  }
  setState(s: ConnState | null) {
    this.state = s ? { ...s } : null;
  }
}

function room() {
  let now = Date.UTC(2026, 11, 6, 0, 0, 0);
  let n = 0;
  const conns: Conn[] = [];
  const storage = memoryRoomStorage();
  const core = new RoomCore(storage, () => conns.filter((c) => c.state !== null), () => now, {}, () => `id${++n}`);
  core.init({ id: 'abcdefghjk', name: 'Uji Bot', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 });
  core.registerMember('u_a', 'alice');
  return {
    core,
    storage,
    conns,
    get now() {
      return now;
    },
    set now(v: number) {
      now = v;
    },
  };
}

describe('bot di dalam room', () => {
  const seed = 11;
  // Bot yang selalu main & selalu bertindak: tes ini menguji mekanisme sesi, bukan kebiasaan acak.
  const persona: BotPersona = { ...makePersona(seed), skipDayChance: 0, idleChance: 0, weekendSessions: makePersona(seed).sessionsPerDay };
  const username = generateUsername(seed);

  function addBot(r: ReturnType<typeof room>, uid = 'bot_a1') {
    r.core.registerMember(uid, username);
    r.storage.sql.exec('INSERT INTO bots (uid, username, persona_json, state_json, session_end, next_tick) VALUES (?, ?, ?, NULL, 0, 0)', uid, username, JSON.stringify(persona));
    return uid;
  }

  it('bot online selama sesi, offline setelahnya, dan melakukan aksi lewat jalur perintah', () => {
    const r = room();
    const uid = addBot(r);
    const isAssigned = () => true;
    const session = sessionsOn(persona, Math.floor((r.now + 7 * 3_600_000) / DAY_MS))[0]!;

    r.now = session.start + 1;
    const next = runBots(r.core, r.storage.sql, r.now, isAssigned);
    expect(next).not.toBeNull();
    const online = r.core.players().find((p) => p.uid === uid);
    expect(online?.online).toBe(true);

    // Jalankan tick berulang selama sesi: bot harus mengatur harga menu favoritnya.
    for (let t = session.start + 1; t < session.end; t += 3 * 60_000) {
      r.now = t;
      runBots(r.core, r.storage.sql, r.now, isAssigned);
    }
    const view = r.core.stalls.view(uid, uid, r.core.worldNow());
    expect(view).not.toBeNull();
    const menu = view!.stall.menu.map((m) => m.recipe);
    expect(menu).toContain(persona.favorites[0]);

    // Sesi berakhir: bot offline dan tidak lagi dihitung online.
    r.now = session.end + 1;
    runBots(r.core, r.storage.sql, r.now, isAssigned);
    expect(r.core.players().find((p) => p.uid === uid)?.online).toBe(false);
    expect(r.core.onlineCount()).toBe(0);
  });

  it('bot yang slotnya sudah dilepas dihapus dari jadwal', () => {
    const r = room();
    const uid = addBot(r);
    const session = sessionsOn(persona, Math.floor((r.now + 7 * 3_600_000) / DAY_MS))[0]!;
    r.now = session.start + 1;
    runBots(r.core, r.storage.sql, r.now, () => true);
    expect(r.storage.sql.exec<BotRow>('SELECT * FROM bots WHERE uid = ?', uid).toArray()).toHaveLength(1);
    runBots(r.core, r.storage.sql, r.now + 1000, () => false);
    expect(r.storage.sql.exec<BotRow>('SELECT * FROM bots WHERE uid = ?', uid).toArray()).toHaveLength(0);
    expect(r.core.players().find((p) => p.uid === uid)?.online).toBe(false);
  });

  it('aksi bot lolos validator: tidak ada error, bot tidak diputus, bahan dibeli dan dimasak', () => {
    const r = room();
    const uid = addBot(r);
    const session = sessionsOn(persona, Math.floor((r.now + 7 * 3_600_000) / DAY_MS))[0]!;
    const errors: unknown[] = [];
    const message = r.core.message.bind(r.core);
    r.core.message = (conn, raw) => {
      const send = conn.send.bind(conn);
      conn.send = (t: string) => {
        const m = JSON.parse(t) as { t: string; ok?: boolean };
        if (m.t === 'error' || (m.t === 'result' && !m.ok)) errors.push(m);
        send(t);
      };
      message(conn, raw);
      conn.send = send;
    };
    const before = r.core.world.balance(uid);
    for (let t = session.start + 1; t < session.end; t += 60_000) {
      r.now = t;
      runBots(r.core, r.storage.sql, r.now, () => true);
      expect(r.storage.sql.exec<BotRow>('SELECT * FROM bots WHERE uid = ?', uid).toArray()[0]?.state_json).not.toBeNull();
    }
    expect(errors).toEqual([]);
    expect(r.core.world.balance(uid)).toBeLessThan(before);
    const own = r.core.stalls.view(uid, uid, r.core.worldNow())!.own!;
    expect(own.stock.length).toBeGreaterThan(0);
  });

  it('id aksi bot memenuhi format id client', () => {
    expect(actId(Date.UTC(2026, 11, 6), 0)).toMatch(/^[A-Za-z0-9_-]{8,40}$/);
    expect(actId(Date.UTC(2099, 11, 31), 15)).toMatch(/^[A-Za-z0-9_-]{8,40}$/);
  });

  it('pemain lain melihat bot online saat sesi pertamanya dimulai', () => {
    const r = room();
    const uid = addBot(r);
    const c = new Conn();
    r.conns.push(c);
    r.core.accept(c, { uid: 'u_b', username: 'budi' });
    c.sent = [];
    const session = sessionsOn(persona, Math.floor((r.now + 7 * 3_600_000) / DAY_MS))[0]!;
    r.now = session.start + 1;
    runBots(r.core, r.storage.sql, r.now, () => true);
    const announced = c.sent.filter((m) => m.t === 'player' && m.player.uid === uid);
    expect(announced.length).toBeGreaterThan(0);
    expect(announced.at(-1)).toMatchObject({ player: { online: true } });
    expect(r.core.onlineCount()).toBe(2);
  });

  it('room diarsipkan: sesi bot berakhir dan alarm tidak dijadwalkan', () => {
    const r = room();
    const uid = addBot(r);
    const session = sessionsOn(persona, Math.floor((r.now + 7 * 3_600_000) / DAY_MS))[0]!;
    r.now = session.start + 1;
    runBots(r.core, r.storage.sql, r.now, () => true);
    expect(r.core.onlineCount()).toBe(1);
    r.core.setMeta('archived', '1');
    expect(runBots(r.core, r.storage.sql, r.now + 1000, () => true)).toBeNull();
    expect(r.core.players().find((p) => p.uid === uid)?.online).toBe(false);
  });

  it('bot yang dilarang admin tidak masuk room selama larangan berlaku', () => {
    const r = room();
    const uid = addBot(r);
    r.storage.sql.exec('INSERT INTO bans (uid, until_ms, reason, by_uid, at) VALUES (?, NULL, NULL, ?, ?)', uid, 'admin', r.now);
    const session = sessionsOn(persona, Math.floor((r.now + 7 * 3_600_000) / DAY_MS))[0]!;
    r.now = session.start + 1;
    expect(runBots(r.core, r.storage.sql, r.now, () => true)).not.toBeNull();
    expect(r.core.players().find((p) => p.uid === uid)?.online).toBe(false);
  });

  it('admin memutus bot: sesi berakhir dan bot diumumkan offline', () => {
    const r = room();
    const uid = addBot(r);
    const session = sessionsOn(persona, Math.floor((r.now + 7 * 3_600_000) / DAY_MS))[0]!;
    r.now = session.start + 1;
    runBots(r.core, r.storage.sql, r.now, () => true);
    expect(kickBot(r.core, r.storage.sql, uid)).toBe(true);
    expect(r.core.onlineCount()).toBe(0);
    expect(kickBot(r.core, r.storage.sql, 'bot_tidakada')).toBe(false);
  });

  it('pemain asli tetap bisa masuk saat ada bot di room', () => {
    const r = room();
    addBot(r);
    const c = new Conn();
    r.conns.push(c);
    r.core.accept(c, { uid: 'u_b', username: 'budi' });
    expect(c.sent.some((m) => m.t === 'welcome')).toBe(true);
  });
});
