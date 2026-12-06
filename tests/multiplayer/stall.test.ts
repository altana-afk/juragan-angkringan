import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import type { ServerMessage, StallMsg } from '../../src/multiplayer/shared/protocol';
import { LOCATION_BY_ID, MP_RECIPES, MP_UPGRADES, RECIPE_BY_ID, STALL_CONFIG, unitCost } from '../../src/multiplayer/shared/stall/stallRules';
import { WORLD_CONFIG } from '../../src/multiplayer/shared/world/worldConfig';
import { memoryRoomStorage } from './helpers/sqlite';

class Conn implements RoomConn {
  state: ConnState | null = null;
  sent: ServerMessage[] = [];
  closed = false;
  send(t: string) {
    this.sent.push(JSON.parse(t) as ServerMessage);
  }
  close() {
    this.closed = true;
  }
  getState() {
    return this.state;
  }
  setState(s: ConnState | null) {
    this.state = s ? { ...s } : null;
  }
  last<T extends ServerMessage['t']>(t: T) {
    return this.sent.filter((m) => m.t === t).at(-1) as Extract<ServerMessage, { t: T }> | undefined;
  }
}

const GAME_HOUR_REAL_MS = 3_600_000 / 96; // 37,5 detik nyata

function room(storage = memoryRoomStorage()) {
  let now = Date.UTC(2026, 11, 2, 10, 0, 0);
  let n = 0;
  const conns: Conn[] = [];
  const core = new RoomCore(storage, () => conns.filter((c) => !c.closed), () => now, {}, () => `id${++n}`);
  core.init({ id: 'abcdefghjk', name: 'Uji Angkringan', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 });
  const join = (uid: string, name: string) => {
    const c = new Conn();
    conns.push(c);
    core.admit(`n${++n}`);
    core.accept(c, { uid, username: name });
    return c;
  };
  const leave = (c: Conn) => {
    core.closed(c);
    c.closed = true;
  };
  let seq = 0;
  const send = (c: Conn, body: Record<string, unknown>) => {
    now += 200;
    core.message(c, JSON.stringify(body));
  };
  const act = (c: Conn, body: Record<string, unknown>, id = `act_${++seq}_zzzz`) => {
    send(c, { t: 'act', id, ...body });
    return c.sent.filter((m) => m.t === 'result' && m.id === id).at(-1) as Extract<ServerMessage, { t: 'result' }>;
  };
  const view = (c: Conn, uid: string | null) => {
    send(c, { t: 'stall', uid });
    return c.last('stall') as StallMsg;
  };
  return { core, storage, join, leave, act, view, send, tick: (ms: number) => (now += ms), raw: storage.raw };
}

const START = MP_RECIPES.filter((r) => r.unlock.type === 'start');
const cheap = [...START].sort((a, b) => unitCost(a) - unitCost(b))[0]!;
const totals = (r: ReturnType<typeof room>) => r.core.world.auditTotals();

describe('Angkringan pribadi (server)', () => {
  it('setiap anggota punya angkringan bawaan: lokasi awal, menu resep awal, popularitas awal', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const v = r.view(a, 'u_a');
    expect(v.stall).toMatchObject({ ownerUid: 'u_a', ownerName: 'alice', location: STALL_CONFIG.defaultLocation, upgrades: [], popularity: STALL_CONFIG.startPopularity });
    expect(v.stall.menu.map((m) => m.recipe).sort()).toEqual(START.map((x) => x.id).sort());
    expect(v.own).toBeDefined();
  });

  it('masak: memotong saldo sebesar harga bahan pasar NPC, porsi masuk stok; batas & resep terkunci ditolak', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    expect(r.act(a, { a: 'cook', recipe: cheap.id, qty: 10 }).ok).toBe(true);
    expect(r.core.world.balance('u_a')).toBe(WORLD_CONFIG.startingCapital - unitCost(cheap) * 10);
    expect(r.view(a, 'u_a').own!.stock).toEqual([expect.objectContaining({ recipe: cheap.id, qty: 10 })]);
    expect(r.act(a, { a: 'cook', recipe: cheap.id, qty: STALL_CONFIG.baseMaxCook + 1 }).code).toBe('bad_qty');
    const locked = MP_RECIPES.find((x) => x.unlock.type === 'level')!;
    expect(r.act(a, { a: 'cook', recipe: locked.id, qty: 1 }).code).toBe('locked');
    expect(r.act(a, { a: 'cook', recipe: 'racun_tikus', qty: 1 }).code).toBe('bad_recipe');
  });

  it('penjualan berjalan 24 jam dari waktu server, juga saat pemilik offline; uang & porsi konsisten', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    for (const rec of START) r.act(a, { a: 'cook', recipe: rec.id, qty: 10 });
    const before = r.core.world.balance('u_a');
    r.leave(a);
    r.tick(24 * GAME_HOUR_REAL_MS); // 1 hari game (15 menit nyata) tanpa pemilik
    const b = r.join('u_b', 'budi');
    const seen = r.view(b, 'u_a'); // kunjungan memicu perhitungan
    expect(seen.stall.today.sold + (r.raw.prepare("SELECT SUM(sold) AS s FROM stall_days WHERE uid = 'u_a'").get() as { s: number }).s).toBeGreaterThan(0);
    const days = r.raw.prepare("SELECT SUM(sold) AS sold, SUM(revenue) AS revenue, SUM(rent) AS rent FROM stall_days WHERE uid = 'u_a'").get() as { sold: number; revenue: number; rent: number };
    expect(days.sold).toBeGreaterThan(0);
    expect(r.core.world.balance('u_a')).toBe(before + days.revenue - days.rent);
    const left = (r.raw.prepare("SELECT COALESCE(SUM(qty),0) AS q FROM stall_stock WHERE uid = 'u_a'").get() as { q: number }).q;
    expect(left).toBe(START.length * 10 - days.sold - (r.raw.prepare("SELECT SUM(wasted) AS w FROM stall_days WHERE uid = 'u_a'").get() as { w: number }).w);
    const t = totals(r);
    expect(t.balances).toBe(t.ledger);
  });

  it('perhitungan tidak pernah dobel: dilihat berkali-kali / pemilik reconnect pada waktu yang sama', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    r.act(a, { a: 'cook', recipe: cheap.id, qty: 10 });
    r.tick(30 * GAME_HOUR_REAL_MS);
    const b = r.join('u_b', 'budi');
    r.view(b, 'u_a');
    const snap = { bal: r.core.world.balance('u_a'), sold: (r.raw.prepare("SELECT SUM(sold) AS s FROM stall_days WHERE uid = 'u_a'").get() as { s: number }).s };
    r.view(b, 'u_a');
    r.view(a, 'u_a');
    r.leave(a);
    r.join('u_a', 'alice');
    expect(r.core.world.balance('u_a')).toBe(snap.bal);
    expect((r.raw.prepare("SELECT SUM(sold) AS s FROM stall_days WHERE uid = 'u_a'").get() as { s: number }).s).toBe(snap.sold);
  });

  it('pengunjung hanya melihat data publik dan tidak bisa mengubah angkringan pemilik', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    r.act(a, { a: 'cook', recipe: cheap.id, qty: 5 });
    const b = r.join('u_b', 'budi');
    const v = r.view(b, 'u_a');
    expect(v.own).toBeUndefined();
    expect(JSON.stringify(v)).not.toMatch(/revenue|qty|balance|wallet/);
    expect(v.stall.menu.find((m) => m.recipe === cheap.id)).toMatchObject({ available: true });
    // Tidak ada cara menyebut pemilik lain di aksi: field tambahan diabaikan, aksi berlaku untuk angkringan budi sendiri.
    r.act(b, { a: 'setPrice', recipe: cheap.id, price: null, owner: 'u_a', uid: 'u_a' });
    expect(r.view(a, 'u_a').stall.menu.some((m) => m.recipe === cheap.id)).toBe(true);
    expect(r.view(b, 'u_b').stall.menu.some((m) => m.recipe === cheap.id)).toBe(false);
    expect(b.sent.some((m) => m.t === 'wallet' && (m as { balance: number }).balance !== r.core.world.balance('u_b'))).toBe(false);
  });

  it('beberapa pengunjung melihat angkringan yang sama tanpa konflik & menerima pembaruan saat pemilik memasak', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const visitors = ['u_b', 'u_c', 'u_d'].map((u, i) => r.join(u, `v${i}`));
    for (const v of visitors) r.view(v, 'u_a');
    r.view(a, 'u_a');
    const before = visitors.map((v) => v.sent.length);
    r.act(a, { a: 'cook', recipe: cheap.id, qty: 3 });
    visitors.forEach((v, i) => {
      expect(v.sent.length).toBeGreaterThan(before[i]!);
      const last = v.last('stall')!;
      expect(last.own).toBeUndefined();
      expect(last.stall.menu.find((m) => m.recipe === cheap.id)!.available).toBe(true);
    });
    expect(a.last('stall')!.own!.stock[0]!.qty).toBe(3);
    // Berhenti melihat → tidak dikirimi lagi.
    r.view(visitors[0]!, null);
    const n = visitors[0]!.sent.length;
    r.act(a, { a: 'cook', recipe: cheap.id, qty: 1 });
    expect(visitors[0]!.sent.length).toBe(n);
  });

  it('angkringan tetap bisa dikunjungi saat pemilik offline (data dari server)', () => {
    const storage = memoryRoomStorage();
    const r = room(storage);
    const a = r.join('u_a', 'alice');
    r.act(a, { a: 'setPrice', recipe: cheap.id, price: cheap.salePrice + 1000 });
    r.leave(a);
    const r2 = room(storage); // room dibuat ulang (hibernasi / restart)
    const b = r2.join('u_b', 'budi');
    const v = r2.view(b, 'u_a');
    expect(v.stall.ownerName).toBe('alice');
    expect(v.stall.menu.find((m) => m.recipe === cheap.id)!.price).toBe(cheap.salePrice + 1000);
  });

  it('harga dibatasi 50%–200%; menghapus menu; upgrade: syarat & saldo; efek tersimpan', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    expect(r.act(a, { a: 'setPrice', recipe: cheap.id, price: cheap.salePrice * 5 }).code).toBe('bad_price');
    expect(r.act(a, { a: 'setPrice', recipe: cheap.id, price: 100 }).code).toBe('bad_price');
    const needsDay = MP_UPGRADES.find((u) => (u.requires?.day ?? 0) > 1 && !u.requires?.upgrades)!;
    expect(r.act(a, { a: 'upgrade', upgrade: needsDay.id }).code).toBe('requirements');
    const free = MP_UPGRADES.filter((u) => Object.keys(u.requires ?? {}).length === 0 && u.cost <= WORLD_CONFIG.startingCapital).sort((x, y) => x.cost - y.cost)[0]!;
    expect(r.act(a, { a: 'upgrade', upgrade: free.id }).ok).toBe(true);
    expect(r.act(a, { a: 'upgrade', upgrade: free.id }).code).toBe('owned');
    expect(r.view(a, 'u_a').stall.upgrades).toEqual([free.id]);
    expect(r.core.world.balance('u_a')).toBe(WORLD_CONFIG.startingCapital - free.cost);
  });

  it('pindah lokasi: biaya pindah, popularitas tinggal 70%, lokasi sama ditolak', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    expect(r.act(a, { a: 'move', location: STALL_CONFIG.defaultLocation }).code).toBe('same_location');
    expect(r.act(a, { a: 'move', location: 'mars' }).code).toBe('bad_location');
    expect(r.act(a, { a: 'move', location: 'kampus' }).ok).toBe(true);
    const v = r.view(a, 'u_a');
    expect(v.stall.location).toBe('kampus');
    expect(v.stall.popularity).toBe(Math.round(STALL_CONFIG.startPopularity * 0.7));
    expect(r.core.world.balance('u_a')).toBe(WORLD_CONFIG.startingCapital - LOCATION_BY_ID.get('kampus')!.moveCost);
  });

  it('porsi kedaluwarsa dibuang & tercatat sebagai terbuang', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    // Hapus semua menu agar tidak ada yang terjual, lalu masak.
    for (const rec of START) r.act(a, { a: 'setPrice', recipe: rec.id, price: null });
    r.act(a, { a: 'cook', recipe: cheap.id, qty: 4 }); // memasak menambahkan kembali ke menu
    r.act(a, { a: 'setPrice', recipe: cheap.id, price: null });
    r.tick(24 * 5 * GAME_HOUR_REAL_MS);
    r.view(a, 'u_a');
    const w = (r.raw.prepare("SELECT SUM(wasted) AS w FROM stall_days WHERE uid = 'u_a'").get() as { w: number }).w;
    expect(w).toBe(4);
    expect(r.view(a, 'u_a').own!.stock).toEqual([]);
  });

  it('aksi masak yang dikirim ulang (retry) tidak memotong saldo dua kali', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    r.act(a, { a: 'cook', recipe: cheap.id, qty: 5 }, 'masak_ulang_01');
    expect(r.act(a, { a: 'cook', recipe: cheap.id, qty: 5 }, 'masak_ulang_01')).toMatchObject({ ok: true, replay: true });
    expect(r.core.world.balance('u_a')).toBe(WORLD_CONFIG.startingCapital - unitCost(cheap) * 5);
  });

  it('catch-up dibatasi: offline sangat lama diproses bertahap tanpa macet', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    r.leave(a);
    r.tick(24 * 30 * GAME_HOUR_REAL_MS); // 30 hari game
    const t0 = performance.now();
    r.join('u_a', 'alice');
    expect(performance.now() - t0).toBeLessThan(1500);
    const settled = (r.raw.prepare("SELECT settled_hour AS h, opened_game_ms AS o FROM stalls WHERE uid = 'u_a'").get() as { h: number; o: number });
    expect(settled.h - Math.floor(settled.o / (3_600_000))).toBeLessThanOrEqual(STALL_CONFIG.maxCatchUpHours);
    expect(RECIPE_BY_ID.size).toBeGreaterThan(0);
  });
});
