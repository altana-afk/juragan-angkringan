import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import { parseServerMessage } from '../../src/multiplayer/shared/protocol';
import type { BuildingState, InventoryMsg, InvestMsg, ServerMessage, StallMsg } from '../../src/multiplayer/shared/protocol';

import { investedCost } from '../../src/multiplayer/shared/world/demolishRules';
import { landBookValue, landPriceBounds, landProceeds, LAND_CONFIG } from '../../src/multiplayer/shared/land/landRules';
import { PLOT_BY_ID, plotPrice } from '../../src/multiplayer/shared/world/worldConfig';
import { BUILDING_BY_ID } from '../../src/multiplayer/shared/world/buildings';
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


const GAME_MIN = 60_000 / 96;
const money = (r: ReturnType<typeof room>, uid: string, n = 5_000_000) => r.core.world.credit(uid, n, 'uji', null, 0, 0);
const inv = (c: Conn) => c.last('inv') as InventoryMsg;
const qty = (c: Conn, item: string) => inv(c).items.find((i) => i.item === item)?.qty ?? 0;
const buildingOn = (c: Conn, plot: string) =>
  [...c.sent].reverse().flatMap((m) => (m.t === 'building' ? [m.building] : m.t === 'world' ? m.buildings : [])).find((b: BuildingState) => b.plotId === plot)!;
const audit = (r: ReturnType<typeof room>) => {
  const t = r.core.world.auditTotals();
  expect(t.balances).toBe(t.ledger);
};

function setup(r: ReturnType<typeof room>, c: Conn, plot: string, type: string, wait = true) {
  expect(r.act(c, { a: 'buyPlot', plot }).ok).toBe(true);
  expect(r.act(c, { a: 'build', plot, type }).ok).toBe(true);
  if (wait) r.tick(BUILDING_BY_ID.get(type)!.buildMinutes * GAME_MIN + 1000);
  r.send(c, { t: 'resync' });
  return buildingOn(c, plot).id;
}


const offers = (r: ReturnType<typeof room>, c: Conn) => {
  r.send(c, { t: 'invest', open: true });
  return (c.last('invest') as InvestMsg).land;
};
const offerOf = (r: ReturnType<typeof room>, c: Conn, plot: string) => offers(r, c).offers.find((o) => o.plotId === plot)!;
const buy = (r: ReturnType<typeof room>, c: Conn, o: InvestMsg['land']['offers'][number], id?: string) =>
  r.act(c, { a: 'buyLand', offer: o.id, price: o.price, kind: o.kind, buildingType: o.building?.type ?? null, level: o.building?.level ?? 0 }, id);
const plotRow = (r: ReturnType<typeof room>, plot: string) => r.raw.prepare('SELECT owner_uid AS o, price_paid AS p FROM plots WHERE id = ?').get(plot) as { o: string | null; p: number | null };
const bRow = (r: ReturnType<typeof room>, plot: string) => r.raw.prepare('SELECT id, owner_uid AS o, level FROM buildings WHERE plot_id = ?').get(plot) as { id: string; o: string; level: number } | undefined;
const count = (r: ReturnType<typeof room>, sql: string) => (r.raw.prepare(sql).get() as { n: number }).n;

describe('Aturan pasar lahan (shared, M13)', () => {
  it('nilai buku, batas harga 50–300%, komisi 5%, maks 3 penawaran', () => {
    expect(LAND_CONFIG).toEqual({ minPriceRatio: 0.5, maxPriceRatio: 3, commission: 0.05, maxOffersPerSeller: 3 });
    const small = plotPrice(PLOT_BY_ID.get('I05')!);
    expect(landBookValue('I05', null)).toBe(small);
    expect(landBookValue('I05', { type: 'pabrik_tahu', level: 2 })).toBe(small + investedCost(BUILDING_BY_ID.get('pabrik_tahu')!, 2));
    expect(landPriceBounds(150_000)).toEqual({ min: 75_000, max: 450_000 });
    expect(landProceeds(200_000)).toEqual({ commission: 10_000, net: 190_000 });
  });
});

describe('Pasar lahan (server, M13)', () => {
  it('plot kosong: ditawarkan, terlihat pemain lain, dibeli atomik (uang & kepemilikan pindah, komisi 5%)', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    money(r, 'u_b');
    expect(r.act(a, { a: 'buyPlot', plot: 'I05' }).ok).toBe(true);
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot', price: 200_000 }).ok).toBe(true);
    // Semua pemain melihat tanda "dijual" pada plot.
    expect((b.last('plot') as Extract<ServerMessage, { t: 'plot' }>).plot.forSale).toMatchObject({ price: 200_000, kind: 'plot' });
    const o = offerOf(r, b, 'I05');
    expect(o).toMatchObject({ kind: 'plot', sellerName: 'alice', price: 200_000, building: null, mine: false });
    const aBefore = r.core.world.balance('u_a');
    const bBefore = r.core.world.balance('u_b');
    expect(buy(r, b, o).ok).toBe(true);
    expect(plotRow(r, 'I05')).toEqual({ o: 'u_b', p: 200_000 });
    expect(r.core.world.balance('u_b')).toBe(bBefore - 200_000);
    expect(r.core.world.balance('u_a')).toBe(aBefore + 190_000);
    expect(count(r, 'SELECT COUNT(*) AS n FROM land_offers')).toBe(0);
    expect(offers(r, a).trades[0]).toMatchObject({ plotId: 'I05', role: 'seller', price: 200_000, commission: 10_000, otherName: 'budi' });
    expect(offers(r, b).trades[0]).toMatchObject({ role: 'buyer', commission: 0, otherName: 'alice' });
    // Semua pemain menerima pemilik baru.
    expect((a.last('plot') as Extract<ServerMessage, { t: 'plot' }>).plot).toMatchObject({ id: 'I05', ownerUid: 'u_b', forSale: null });
    // Pembeli boleh membangun di plot barunya.
    expect(r.act(b, { a: 'build', plot: 'I05', type: 'pabrik_tempe' }).ok).toBe(true);
    audit(r);
  });

  it('plot berbangunan tidak bisa ditawarkan sebagai plot saja; plot kosong tidak bisa sebagai plot + bangunan', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    setup(r, a, 'I05', 'pabrik_tahu');
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot', price: 200_000 }).code).toBe('plot_occupied');
    expect(bRow(r, 'I05')).toBeDefined(); // tidak ada pembongkaran otomatis
    expect(r.act(a, { a: 'buyPlot', plot: 'I06' }).ok).toBe(true);
    expect(r.act(a, { a: 'offerLand', plot: 'I06', kind: 'plot_building', price: 200_000 }).code).toBe('no_building');
  });

  it('plot + bangunan: bangunan (dengan level) pindah tanpa duplikasi; barang gudang penjual tidak ikut; siklus mulai ulang', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    money(r, 'u_b');
    const id = setup(r, a, 'L01', 'peternakan_ayam');
    expect(r.act(a, { a: 'upgradeBuilding', building: id }).ok).toBe(true);
    const ayam = BUILDING_BY_ID.get('peternakan_ayam')!.production!;
    r.tick(ayam.cycleMinutes * GAME_MIN * 1.5); // 1 siklus selesai (milik penjual) + setengah
    const book = landBookValue('L01', { type: 'peternakan_ayam', level: 2 });
    expect(r.act(a, { a: 'offerLand', plot: 'L01', kind: 'plot_building', price: book }).ok).toBe(true);
    const o = offerOf(r, b, 'L01');
    expect(o.building).toMatchObject({ type: 'peternakan_ayam', level: 2 });
    expect(o.bookValue).toBe(book);
    expect(buy(r, b, o).ok).toBe(true);
    expect(bRow(r, 'L01')).toEqual({ id, o: 'u_b', level: 2 });
    expect(count(r, "SELECT COUNT(*) AS n FROM buildings WHERE type = 'peternakan_ayam'")).toBe(1);
    // Siklus yang selesai sebelum serah terima tetap milik penjual.
    r.send(a, { t: 'resync' });
    expect(qty(a, 'telur')).toBe(32 + 16);
    r.send(b, { t: 'resync' });
    expect(qty(b, 'telur')).toBe(0);
    // Siklus baru untuk pemilik baru (dihitung dari saat serah terima, bukan sisa setengah siklus penjual).
    r.tick(ayam.cycleMinutes * GAME_MIN * 0.6);
    r.send(b, { t: 'resync' });
    expect(qty(b, 'telur')).toBe(0);
    r.tick(ayam.cycleMinutes * GAME_MIN * 0.5);
    r.send(b, { t: 'resync' });
    expect(qty(b, 'telur')).toBe(48);
    r.send(a, { t: 'resync' });
    expect(qty(a, 'telur')).toBe(48); // penjual tidak lagi menerima hasil
    // Penjual tidak bisa lagi mengelola bangunan.
    expect(r.act(a, { a: 'toggleBuilding', building: id, on: false }).code).toBe('not_owner');
    expect(r.act(a, { a: 'demolish', building: id }).code).toBe('not_owner');
    expect(r.act(b, { a: 'toggleBuilding', building: id, on: false }).ok).toBe(true);
    audit(r);
  });

  it('bangunan yang masih dibangun tidak bisa dijual', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    setup(r, a, 'I05', 'pabrik_tahu', false);
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot_building', price: 500_000 }).code).toBe('under_construction');
  });

  it('validasi penjual: bukan pemilik, harga di luar batas, plot yang sama dua kali, maks 3 penawaran', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    for (const p of ['I05', 'I06', 'I07']) expect(r.act(a, { a: 'buyPlot', plot: p }).ok).toBe(true);
    expect(r.act(b, { a: 'offerLand', plot: 'I05', kind: 'plot', price: 150_000 }).code).toBe('not_owner');
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot', price: 74_000 }).code).toBe('bad_price');
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot', price: 451_000 }).code).toBe('bad_price');
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot', price: 450_000 }).ok).toBe(true);
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot', price: 300_000 }).code).toBe('already_offered');
    expect(r.act(a, { a: 'offerLand', plot: 'I06', kind: 'plot', price: 150_000 }).ok).toBe(true);
    expect(r.act(a, { a: 'offerLand', plot: 'I07', kind: 'plot', price: 150_000 }).ok).toBe(true);
    expect(count(r, 'SELECT COUNT(*) AS n FROM land_offers')).toBe(3);
  });

  it('pembeli: saldo kurang ditolak tanpa perubahan; penawaran sendiri; batas 3 plot', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    expect(r.act(a, { a: 'buyPlot', plot: 'I05' }).ok).toBe(true);
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot', price: 450_000 }).ok).toBe(true);
    const o = offerOf(r, b, 'I05');
    expect(buy(r, a, o).code).toBe('own_offer');
    r.core.world.charge('u_b', r.core.world.balance('u_b') - 1000, 'uji', 'kuras', 0, 0);
    const aBefore = r.core.world.balance('u_a');
    expect(buy(r, b, o).code).toBe('insufficient_funds');
    expect(plotRow(r, 'I05').o).toBe('u_a');
    expect(r.core.world.balance('u_a')).toBe(aBefore);
    expect(count(r, 'SELECT COUNT(*) AS n FROM land_offers')).toBe(1);
    // Batas plot pembeli.
    money(r, 'u_b');
    for (const p of ['I06', 'I07', 'I08']) expect(r.act(b, { a: 'buyPlot', plot: p }).ok).toBe(true);
    expect(buy(r, b, o).code).toBe('plot_limit');
    audit(r);
  });

  it('dua pembeli bersamaan: hanya satu berhasil; kiriman ulang aksi tidak membayar dua kali', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    const c = r.join('u_c', 'cici');
    money(r, 'u_a');
    money(r, 'u_b');
    money(r, 'u_c');
    expect(r.act(a, { a: 'buyPlot', plot: 'I05' }).ok).toBe(true);
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot', price: 200_000 }).ok).toBe(true);
    const o = offerOf(r, b, 'I05');
    const first = buy(r, b, o, 'act_buy_land_b1');
    const second = buy(r, c, o);
    const replay = buy(r, b, o, 'act_buy_land_b1');
    expect(first.ok).toBe(true);
    expect(second.code).toBe('offer_gone');
    expect(replay).toMatchObject({ ok: true, replay: true });
    expect(count(r, "SELECT COUNT(*) AS n FROM ledger WHERE reason = 'beli_lahan'")).toBe(1);
    expect(count(r, "SELECT COUNT(*) AS n FROM ledger WHERE reason = 'jual_lahan'")).toBe(1);
    expect(plotRow(r, 'I05').o).toBe('u_b');
    audit(r);
  });

  it('versi penawaran: harga/isi yang berbeda dari yang dilihat pembeli ditolak', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    money(r, 'u_b');
    setup(r, a, 'I05', 'pabrik_tahu');
    const book = landBookValue('I05', { type: 'pabrik_tahu', level: 1 });
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot_building', price: book }).ok).toBe(true);
    const seen = offerOf(r, b, 'I05');
    // Penjual membatalkan lalu menawarkan lagi lebih mahal → penawaran lama hilang.
    expect(r.act(a, { a: 'cancelLandOffer', offer: seen.id }).ok).toBe(true);
    expect(buy(r, b, seen).code).toBe('offer_gone');
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot_building', price: book + 100_000 }).ok).toBe(true);
    const now = offerOf(r, b, 'I05');
    expect(r.act(b, { a: 'buyLand', offer: now.id, price: book, kind: 'plot_building', buildingType: 'pabrik_tahu', level: 1 }).code).toBe('offer_changed');
    expect(r.act(b, { a: 'buyLand', offer: now.id, price: now.price, kind: 'plot_building', buildingType: 'pabrik_tahu', level: 2 }).code).toBe('offer_changed');
    expect(buy(r, b, now).ok).toBe(true);
    audit(r);
  });

  it('selama ditawarkan: bangun, bongkar, naik level dikunci; nyala/mati boleh; batal → semua tetap milik penjual', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    const id = setup(r, a, 'I05', 'pabrik_tahu');
    expect(r.act(a, { a: 'buyPlot', plot: 'I06' }).ok).toBe(true);
    expect(r.act(a, { a: 'offerLand', plot: 'I06', kind: 'plot', price: 150_000 }).ok).toBe(true);
    expect(r.act(a, { a: 'build', plot: 'I06', type: 'pabrik_tahu' }).code).toBe('listed');
    const book = landBookValue('I05', { type: 'pabrik_tahu', level: 1 });
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot_building', price: book }).ok).toBe(true);
    expect(r.act(a, { a: 'demolish', building: id }).code).toBe('listed');
    expect(r.act(a, { a: 'upgradeBuilding', building: id }).code).toBe('listed');
    expect(r.act(a, { a: 'toggleBuilding', building: id, on: false }).ok).toBe(true);
    const o = offers(r, a).offers.find((x) => x.plotId === 'I05')!;
    expect(o.mine).toBe(true);
    expect(o.building?.running).toBe(false);
    expect(r.act(a, { a: 'cancelLandOffer', offer: o.id }).ok).toBe(true);
    expect(r.act(a, { a: 'cancelLandOffer', offer: o.id }).code).toBe('offer_gone');
    expect(plotRow(r, 'I05').o).toBe('u_a');
    expect(bRow(r, 'I05')?.o).toBe('u_a');
    expect(r.act(a, { a: 'upgradeBuilding', building: id }).ok).toBe(true);
  });

  it('pemain lain tidak bisa membatalkan penawaran; penawaran yang sudah terjual tidak bisa dibatalkan', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    money(r, 'u_b');
    expect(r.act(a, { a: 'buyPlot', plot: 'I05' }).ok).toBe(true);
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot', price: 150_000 }).ok).toBe(true);
    const o = offerOf(r, b, 'I05');
    expect(r.act(b, { a: 'cancelLandOffer', offer: o.id }).code).toBe('not_owner');
    expect(buy(r, b, o).ok).toBe(true);
    expect(r.act(a, { a: 'cancelLandOffer', offer: o.id }).code).toBe('offer_gone');
    expect(plotRow(r, 'I05').o).toBe('u_b');
  });

  it('menjual gudang: ditolak bila isi gudang penjual tidak muat lagi', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    money(r, 'u_b');
    setup(r, a, 'G01', 'gudang');
    const book = landBookValue('G01', { type: 'gudang', level: 1 });
    expect(r.act(a, { a: 'offerLand', plot: 'G01', kind: 'plot_building', price: book }).ok).toBe(true);
    expect(r.act(a, { a: 'buyGoods', item: 'gabah', qty: 300 }).ok).toBe(true);
    const o = offerOf(r, b, 'G01');
    const before = r.core.world.balance('u_b');
    expect(buy(r, b, o).code).toBe('storage_overflow');
    expect(r.core.world.balance('u_b')).toBe(before);
    expect(r.act(a, { a: 'sellGoods', item: 'gabah', qty: 150 }).ok).toBe(true);
    expect(buy(r, b, o).ok).toBe(true);
    r.send(b, { t: 'resync' });
    expect(inv(b).capacity).toBe(800);
    r.send(a, { t: 'resync' });
    expect(inv(a).capacity).toBe(200);
    audit(r);
  });

  it('pajak lahan hari-hari sebelum serah terima ditagih ke penjual, sesudahnya ke pembeli', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    money(r, 'u_b');
    expect(r.act(a, { a: 'buyPlot', plot: 'I05' }).ok).toBe(true);
    expect(r.act(b, { a: 'buyPlot', plot: 'I06' }).ok).toBe(true);
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot', price: 150_000 }).ok).toBe(true);
    // Snapshot dunia (seperti saat pemain membuka peta) memulai hitungan pajak kedua pemilik.
    r.send(a, { t: 'resync' });
    r.leave(a);
    r.tick(1440 * GAME_MIN * 3); // 3 hari game: penjual offline, belum dihitung
    const o = offerOf(r, b, 'I05');
    expect(buy(r, b, o).ok).toBe(true);
    const taxA = -(r.raw.prepare("SELECT COALESCE(SUM(delta),0) AS s FROM ledger WHERE uid = 'u_a' AND reason = 'pajak_perawatan'").get() as { s: number }).s;
    expect(taxA).toBe(3 * 2_000);
    const taxB0 = -(r.raw.prepare("SELECT COALESCE(SUM(delta),0) AS s FROM ledger WHERE uid = 'u_b' AND reason = 'pajak_perawatan'").get() as { s: number }).s;
    expect(taxB0).toBe(3 * 2_000); // hanya plot I06 miliknya sendiri
    r.tick(1440 * GAME_MIN);
    r.send(b, { t: 'resync' });
    const taxB1 = -(r.raw.prepare("SELECT COALESCE(SUM(delta),0) AS s FROM ledger WHERE uid = 'u_b' AND reason = 'pajak_perawatan'").get() as { s: number }).s;
    expect(taxB1 - taxB0).toBe(2 * 2_000); // sekarang dua plot
    audit(r);
  });

  it('semua pesan alur pasar lahan lolos parser client', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    money(r, 'u_b');
    setup(r, a, 'I05', 'pabrik_tahu');
    a.sent.length = 0;
    b.sent.length = 0;
    expect(r.act(a, { a: 'offerLand', plot: 'I05', kind: 'plot_building', price: landBookValue('I05', { type: 'pabrik_tahu', level: 1 }) }).ok).toBe(true);
    expect(buy(r, b, offerOf(r, b, 'I05')).ok).toBe(true);
    for (const m of [...a.sent, ...b.sent]) expect(parseServerMessage(JSON.stringify(m)), m.t).not.toBeNull();
  });
});
