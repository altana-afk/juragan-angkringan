import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import type { InventoryMsg, MarketMsg, ServerMessage, StallMsg } from '../../src/multiplayer/shared/protocol';
import { GOOD_BY_ID } from '../../src/multiplayer/shared/production/productionRules';
import { contractEscrow, MARKET_CONFIG, marketFee, priceBoundsFor, shippingCost } from '../../src/multiplayer/shared/market/marketRules';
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
const DAY = 1440 * GAME_MIN;
const inv = (c: Conn) => c.last('inv') as InventoryMsg;
const qty = (c: Conn, item: string) => inv(c).items.find((i) => i.item === item)?.qty ?? 0;
const market = (r: ReturnType<typeof room>, c: Conn) => {
  r.send(c, { t: 'market', open: true });
  return c.last('market') as MarketMsg;
};
const bal = (r: ReturnType<typeof room>, uid: string) => r.core.world.balance(uid);
const audit = (r: ReturnType<typeof room>) => {
  const t = r.core.world.auditTotals();
  expect(t.balances).toBe(t.ledger);
};
const KED = GOOD_BY_ID.get('kedelai')!;

describe('Pasar antar pemain (server, M5)', () => {
  it('pasang etalase → barang keluar gudang; pembeli bayar harga+ongkir, penjual terima harga−komisi; barang tiba setelah dikirim', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    r.act(a, { a: 'buyGoods', item: 'kedelai', qty: 50 });
    const price = KED.unitPrice;
    expect(r.act(a, { a: 'listGoods', item: 'kedelai', qty: 30, price }).ok).toBe(true);
    expect(qty(a, 'kedelai')).toBe(20);
    const m = market(r, b);
    expect(m.listings).toHaveLength(1);
    expect(m.listings[0]).toMatchObject({ sellerName: 'alice', item: 'kedelai', qty: 30, price });
    const aBal = bal(r, 'u_a');
    const bBal = bal(r, 'u_b');
    expect(r.act(b, { a: 'buyListing', listing: m.listings[0]!.id, qty: 10 }).ok).toBe(true);
    expect(bal(r, 'u_b')).toBe(bBal - price * 10 - shippingCost(10));
    expect(bal(r, 'u_a')).toBe(aBal + price * 10 - marketFee(price * 10));
    expect(a.last('wallet')!.balance).toBe(bal(r, 'u_a')); // penjual diberi tahu langsung
    const m2 = b.last('market')!;
    expect(m2.listings[0]!.qty).toBe(20);
    expect(m2.shipments).toEqual([expect.objectContaining({ item: 'kedelai', qty: 10, fromName: 'alice' })]);
    expect(qty(b, 'kedelai')).toBe(0); // masih di jalan
    r.tick(MARKET_CONFIG.deliveryMinutes * GAME_MIN + 1000);
    market(r, b);
    expect(qty(b, 'kedelai')).toBe(10);
    expect(b.last('market')!.shipments).toEqual([]);
    audit(r);
  });

  it('validasi: harga di luar batas, beli milik sendiri, stok kurang, saldo kurang, batas etalase, etalase habis', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    r.act(a, { a: 'buyGoods', item: 'kedelai', qty: 100 });
    const { min, max } = priceBoundsFor('kedelai')!;
    expect(r.act(a, { a: 'listGoods', item: 'kedelai', qty: 1, price: min - 1 }).code).toBe('bad_price');
    expect(r.act(a, { a: 'listGoods', item: 'kedelai', qty: 1, price: max + 1 }).code).toBe('bad_price');
    expect(r.act(a, { a: 'listGoods', item: 'kedelai', qty: 101, price: min }).code).toBe('not_enough');
    for (let i = 0; i < MARKET_CONFIG.maxListingsPerPlayer; i++) expect(r.act(a, { a: 'listGoods', item: 'kedelai', qty: 1, price: max }).ok).toBe(true);
    expect(r.act(a, { a: 'listGoods', item: 'kedelai', qty: 1, price: max }).code).toBe('listing_limit');
    const id = market(r, a).listings[0]!.id;
    expect(r.act(a, { a: 'buyListing', listing: id, qty: 1 }).code).toBe('own_listing');
    expect(r.act(b, { a: 'buyListing', listing: id, qty: 2 }).code).toBe('not_enough');
    r.core.world.charge('u_b', bal(r, 'u_b'), 'uji', 'kuras', 0, 0);
    expect(r.act(b, { a: 'buyListing', listing: id, qty: 1 }).code).toBe('insufficient_funds');
    expect(r.act(b, { a: 'cancelListing', listing: id }).code).toBe('not_owner');
    expect(r.act(a, { a: 'cancelListing', listing: id }).ok).toBe(true);
    expect(r.act(b, { a: 'buyListing', listing: id, qty: 1 }).code).toBe('listing_gone');
    audit(r);
  });

  it('batal & etalase berakhir mengembalikan barang ke penjual dengan umur simpan aslinya', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    r.act(a, { a: 'buyGoods', item: 'kedelai', qty: 40 });
    const exp = inv(a).items[0]!.expiresGameMs;
    r.act(a, { a: 'listGoods', item: 'kedelai', qty: 40, price: KED.unitPrice });
    expect(qty(a, 'kedelai')).toBe(0);
    r.tick(MARKET_CONFIG.listingDays * DAY + 1000);
    expect(market(r, a).listings).toEqual([]);
    expect(qty(a, 'kedelai')).toBe(40);
    expect(inv(a).items[0]!.expiresGameMs).toBe(exp);
  });

  it('ruang gudang pembeli dicadangkan untuk barang di jalan', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    r.core.world.credit('u_a', 1_000_000, 'uji', null, 0, 0);
    r.act(a, { a: 'buyGoods', item: 'kedelai', qty: 200 });
    r.act(a, { a: 'listGoods', item: 'kedelai', qty: 200, price: KED.unitPrice });
    const id = market(r, b).listings[0]!.id;
    r.act(b, { a: 'buyGoods', item: 'gabah', qty: 100 });
    expect(r.act(b, { a: 'buyListing', listing: id, qty: 100 }).ok).toBe(true);
    expect(r.act(b, { a: 'buyListing', listing: id, qty: 1 }).code).toBe('storage_full');
    expect(r.act(b, { a: 'buyGoods', item: 'gabah', qty: 1 }).code).toBe('storage_full');
    audit(r);
  });

  it('aksi pasar idempotent: ID sama tidak membeli dua kali', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    r.act(a, { a: 'buyGoods', item: 'kedelai', qty: 20 });
    r.act(a, { a: 'listGoods', item: 'kedelai', qty: 20, price: KED.unitPrice });
    const id = market(r, b).listings[0]!.id;
    const before = bal(r, 'u_b');
    r.act(b, { a: 'buyListing', listing: id, qty: 5 }, 'same_market_1');
    expect(r.act(b, { a: 'buyListing', listing: id, qty: 5 }, 'same_market_1').replay).toBe(true);
    expect(bal(r, 'u_b')).toBe(before - KED.unitPrice * 5 - shippingCost(5));
    expect(market(r, b).listings[0]!.qty).toBe(15);
  });
});

describe('Kontrak pemasok (server, M5)', () => {
  it('escrow di depan; pengiriman otomatis harian dari gudang penjual; hari gagal dikembalikan; uang tidak hilang', () => {
    const r = room();
    const a = r.join('u_a', 'alice'); // pembeli
    const b = r.join('u_b', 'budi'); // pemasok
    const price = KED.unitPrice;
    const escrow = contractEscrow(10, price, 3);
    const aBal = bal(r, 'u_a');
    expect(r.act(a, { a: 'offerContract', item: 'kedelai', qtyPerDay: 10, price, days: 3 }).ok).toBe(true);
    expect(bal(r, 'u_a')).toBe(aBal - escrow);
    expect(r.core.market.escrowTotal()).toBe(escrow);
    const c = market(r, b).contracts[0]!;
    expect(c).toMatchObject({ status: 'open', buyerName: 'alice', qtyPerDay: 10, days: 3 });
    expect(r.act(a, { a: 'acceptContract', contract: c.id }).code).toBe('own_contract');
    expect(r.act(b, { a: 'acceptContract', contract: c.id }).ok).toBe(true);
    expect(r.act(b, { a: 'acceptContract', contract: c.id }).code).toBe('contract_taken');
    r.act(b, { a: 'buyGoods', item: 'kedelai', qty: 20 }); // cukup untuk 2 hari saja
    const bBal = bal(r, 'u_b');
    r.tick(4 * DAY);
    market(r, a);
    const done = a.last('market')!.contracts.find((x) => x.id === c.id)!;
    expect(done).toMatchObject({ status: 'done', delivered: 2, failed: 1 });
    expect(bal(r, 'u_b')).toBe(bBal + 2 * (10 * price) - marketFee(2 * 10 * price));
    expect(bal(r, 'u_a')).toBe(aBal - escrow + (10 * price + shippingCost(10)));
    expect(r.core.market.escrowTotal()).toBe(0);
    market(r, a);
    expect(qty(a, 'kedelai')).toBe(20);
    audit(r);
  });

  it('kontrak terbuka tak diambil batal sendiri; pembatalan mengembalikan sisa escrow; hanya pihak kontrak boleh batal', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    const c3 = r.join('u_c', 'citra');
    const aBal = bal(r, 'u_a');
    r.act(a, { a: 'offerContract', item: 'gabah', qtyPerDay: 5, price: GOOD_BY_ID.get('gabah')!.unitPrice, days: 2 });
    r.tick(MARKET_CONFIG.contractOpenDays * DAY + 1000);
    expect(market(r, a).contracts[0]!.status).toBe('cancelled');
    expect(bal(r, 'u_a')).toBe(aBal);
    r.act(a, { a: 'offerContract', item: 'gabah', qtyPerDay: 5, price: GOOD_BY_ID.get('gabah')!.unitPrice, days: 2 });
    const id = market(r, b).contracts.find((x) => x.status === 'open')!.id;
    r.act(b, { a: 'acceptContract', contract: id });
    expect(r.act(c3, { a: 'cancelContract', contract: id }).code).toBe('not_owner');
    expect(r.act(b, { a: 'cancelContract', contract: id }).ok).toBe(true);
    expect(bal(r, 'u_a')).toBe(aBal);
    expect(r.core.market.escrowTotal()).toBe(0);
    audit(r);
  });

  it('kontrak saldo kurang & batas jumlah kontrak', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    expect(r.act(a, { a: 'offerContract', item: 'daging', qtyPerDay: 200, price: priceBoundsFor('daging')!.max, days: 14 }).code).toBe('insufficient_funds');
    for (let i = 0; i < MARKET_CONFIG.maxContractsPerPlayer; i++) expect(r.act(a, { a: 'offerContract', item: 'gabah', qtyPerDay: 1, price: 900, days: 1 }).ok).toBe(true);
    expect(r.act(a, { a: 'offerContract', item: 'gabah', qtyPerDay: 1, price: 900, days: 1 }).code).toBe('contract_limit');
  });
});

describe('Migrasi room v4 → v5', () => {
  it('room M4 dengan gudang terisi tetap utuh setelah migrasi', async () => {
    const { ROOM_MIGRATIONS, migrateRoom } = await import('../../server/multiplayer/src/room/schema');
    const storage = memoryRoomStorage();
    const sql = storage.sql;
    for (let v = 0; v < 4; v++) {
      sql.exec(ROOM_MIGRATIONS[v]!);
      sql.exec("INSERT INTO meta (key, value) VALUES ('schema_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", String(v + 1));
    }
    sql.exec("INSERT INTO inventory (uid, item, qty, expires_game_ms) VALUES ('u_a', 'gabah', 10, 99999)");
    expect(migrateRoom(sql)).toBe(ROOM_MIGRATIONS.length);
    expect(sql.exec<{ qty: number }>("SELECT qty FROM inventory WHERE uid='u_a'").one().qty).toBe(10);
    expect(sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM market_listings').one().n).toBe(0);
  });
});
