import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import { dividendShares, groupNameOk, sharePrice, splitByContribution } from '../../src/multiplayer/shared/invest/investRules';
import type { InvestMsg, ServerMessage } from '../../src/multiplayer/shared/protocol';
import { MS_PER_GAME_DAY } from '../../src/multiplayer/shared/worldClock';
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

const GAME_MIN = 60_000 / 96;
const HOUR = 60 * GAME_MIN;
const DAY = 24 * HOUR;

function room() {
  const storage = memoryRoomStorage();
  let now = Date.UTC(2026, 11, 2, 10, 0, 0);
  let n = 0;
  const conns: Conn[] = [];
  const core = new RoomCore(storage, () => conns.filter((c) => !c.closed), () => now, {}, () => `id${++n}`);
  core.init({ id: 'abcdefghjk', name: 'Uji Investasi', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 });
  const join = (uid: string, name: string) => {
    const c = new Conn();
    conns.push(c);
    core.admit(`n${++n}`);
    core.accept(c, { uid, username: name });
    return c;
  };
  let seq = 0;
  const send = (c: Conn, body: Record<string, unknown>) => {
    now += 200;
    core.message(c, JSON.stringify(body));
  };
  const act = (c: Conn, body: Record<string, unknown>) => {
    const id = `act_${++seq}_zzzz`;
    send(c, { t: 'act', id, ...body });
    return c.sent.filter((m) => m.t === 'result' && m.id === id).at(-1) as Extract<ServerMessage, { t: 'result' }>;
  };
  const invest = (c: Conn) => {
    send(c, { t: 'invest', open: true });
    return c.last('invest') as InvestMsg;
  };
  return { core, join, act, invest, send, tick: (ms: number) => (now += ms) };
}
const bal = (r: ReturnType<typeof room>, uid: string) => r.core.world.balance(uid);
const audit = (r: ReturnType<typeof room>) => {
  const t = r.core.world.auditTotals();
  expect(t.balances).toBe(t.ledger);
};

describe('Aturan investasi', () => {
  it('harga, dividen, pembagian kas, nama kelompok', () => {
    expect(sharePrice(500, 10_000)).toBe(50_000);
    expect(dividendShares(100_000, [{ holder: 'b', bp: 1000 }])).toEqual([{ holder: 'b', amount: 10_000 }]);
    expect(dividendShares(-5, [{ holder: 'b', bp: 1000 }])).toEqual([]);
    expect(splitByContribution(1000, [{ uid: 'a', contributed: 300 }, { uid: 'b', contributed: 100 }])).toEqual([{ uid: 'a', amount: 750 }, { uid: 'b', amount: 250 }]);
    expect(splitByContribution(1000, [{ uid: 'a', contributed: 0 }, { uid: 'b', contributed: 0 }])).toEqual([{ uid: 'a', amount: 500 }, { uid: 'b', amount: 500 }]);
    expect(groupNameOk('Kongsi Jogja')).toBe(true);
    expect(groupNameOk('ab')).toBe(false);
    expect(groupNameOk('<script>')).toBe(false);
  });
});

describe('Saham angkringan', () => {
  it('pemilik wajib memegang ≥ 51%, jual-beli memindahkan uang lewat ledger', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'bob');
    expect(r.act(a, { a: 'offerShares', stall: 'u_a', bp: 2000, price: 10_000, forGroup: false }).ok).toBe(true);
    expect(r.act(a, { a: 'offerShares', stall: 'u_a', bp: 3000, price: 10_000, forGroup: false }).code).toBe('owner_min'); // 49% sudah ditawarkan
    expect(r.act(b, { a: 'offerShares', stall: 'u_a', bp: 100, price: 10_000, forGroup: false }).code).toBe('not_holder');
    const offer = r.invest(b).offers[0]!;
    expect(offer).toMatchObject({ stallUid: 'u_a', bp: 2000, pricePerPct: 10_000, mine: false });
    expect(r.act(a, { a: 'buyShares', offer: offer.id, bp: 100, forGroup: false }).code).toBe('own_offer');
    const [ba, bb] = [bal(r, 'u_a'), bal(r, 'u_b')];
    expect(r.act(b, { a: 'buyShares', offer: offer.id, bp: 1000, forGroup: false }).ok).toBe(true);
    expect(bal(r, 'u_b')).toBe(bb - 100_000);
    expect(bal(r, 'u_a')).toBe(ba + 100_000);
    const vb = r.invest(b);
    expect(vb.holdings).toEqual([{ stallUid: 'u_a', ownerName: 'alice', bp: 1000, received: 0 }]);
    expect(vb.offers[0]!.bp).toBe(1000);
    const va = r.invest(a);
    expect(va.myStall.ownerBp).toBe(8000); // 100% − 10% bob − 10% masih ditawarkan
    // Batalkan sisa penawaran → kembali ke pemilik.
    expect(r.act(a, { a: 'cancelShareOffer', offer: offer.id }).ok).toBe(true);
    expect(r.invest(a).myStall.ownerBp).toBe(9000);
    audit(r);
  });

  it('bagi hasil dari laba harian dibayar sekali pada 17.00 hari berikutnya', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'bob');
    r.act(a, { a: 'offerShares', stall: 'u_a', bp: 2000, price: 1_000, forGroup: false });
    const offer = r.invest(b).offers[0]!;
    expect(r.act(b, { a: 'buyShares', offer: offer.id, bp: 2000, forGroup: false }).ok).toBe(true);
    // Masukkan laba hari ini langsung ke ringkasan harian agar uji tidak bergantung pada simulasi pembeli.
    const today = Math.floor(r.core.worldNow() / MS_PER_GAME_DAY) + 1;
    const sql = (r.core as unknown as { storage: { sql: { exec: (q: string, ...a: unknown[]) => unknown } } }).storage.sql;
    sql.exec('UPDATE stalls SET dividend_day = ? WHERE uid = ?', today - 1, 'u_a');
    sql.exec(
      `INSERT INTO stall_days (uid, game_day, customers, sold, lost, revenue, rent, wasted, cook_cost) VALUES ('u_a', ?, 0, 0, 0, 500000, 0, 0, 0)
       ON CONFLICT(uid, game_day) DO UPDATE SET revenue = 500000, rent = 0, cook_cost = 0`,
      today,
    );
    const dividen = () => (sql.exec("SELECT COALESCE(SUM(delta),0) AS s FROM ledger WHERE uid = 'u_b' AND reason = 'dividen'") as { one(): { s: number } }).one().s;
    r.tick(2 * DAY);
    const vb = r.invest(b);
    expect(dividen()).toBe(100_000); // 20% × 500.000
    expect(vb.holdings[0]!.received).toBe(100_000);
    expect(r.invest(a).myStall.dividends.find((d) => d.day === today)).toMatchObject({ profit: 500000, paid: 100_000 });
    // Membuka panel lagi tidak membayar dua kali.
    r.invest(b);
    expect(dividen()).toBe(100_000);
    audit(r);
  });
});

describe('Kelompok usaha', () => {
  it('setor kas, beli saham atas nama kelompok, keluar menerima bagian, bagikan kas', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'bob');
    const c = r.join('u_c', 'cici');
    expect(r.act(b, { a: 'createGroup', name: 'ab' }).code).toBe('bad_group_name');
    expect(r.act(b, { a: 'createGroup', name: 'Kongsi Jogja' }).ok).toBe(true);
    expect(r.act(c, { a: 'createGroup', name: 'kongsi jogja' }).code).toBe('name_taken');
    const g = r.invest(c).groups[0]!;
    expect(r.act(c, { a: 'joinGroup', group: g.id }).ok).toBe(true);
    expect(r.act(c, { a: 'createGroup', name: 'Lain' }).code).toBe('in_group');
    expect(r.act(b, { a: 'groupDeposit', amount: 300_000 }).ok).toBe(true);
    expect(r.act(c, { a: 'groupDeposit', amount: 100_000 }).ok).toBe(true);
    expect(r.invest(b).group?.kas).toBe(400_000);

    r.act(a, { a: 'offerShares', stall: 'u_a', bp: 1000, price: 20_000, forGroup: false });
    const offer = r.invest(b).offers[0]!;
    expect(r.act(c, { a: 'buyShares', offer: offer.id, bp: 1000, forGroup: true }).code).toBe('not_leader');
    expect(r.act(b, { a: 'buyShares', offer: offer.id, bp: 1000, forGroup: true }).ok).toBe(true);
    const vg = r.invest(b).group!;
    expect(vg.kas).toBe(200_000);
    expect(vg.holdings).toEqual([{ stallUid: 'u_a', ownerName: 'alice', bp: 1000, received: 0 }]);
    expect(r.invest(a).myStall.holders).toEqual([{ holder: g.id, name: 'Kongsi Jogja', bp: 1000 }]);

    // cici keluar: 1/4 kas (setoran 100rb dari 400rb).
    const cb = bal(r, 'u_c');
    expect(r.act(c, { a: 'leaveGroup' }).ok).toBe(true);
    expect(bal(r, 'u_c')).toBe(cb + 50_000);
    // bob sendirian & kelompok masih punya saham → tidak boleh bubar.
    expect(r.act(b, { a: 'leaveGroup' }).code).toBe('group_has_shares');
    // Ketua menjual saham kelompok lagi, lalu membagikan kas.
    expect(r.act(b, { a: 'offerShares', stall: 'u_a', bp: 1000, price: 20_000, forGroup: true }).ok).toBe(true);
    const back = r.invest(a).offers.find((o) => o.seller === g.id)!;
    expect(r.act(a, { a: 'buyShares', offer: back.id, bp: 1000, forGroup: false }).ok).toBe(true); // buyback pemilik
    expect(r.invest(a).myStall.ownerBp).toBe(10_000);
    const bb = bal(r, 'u_b');
    expect(r.act(b, { a: 'groupDistribute' }).ok).toBe(true);
    expect(bal(r, 'u_b')).toBe(bb + 350_000);
    expect(r.act(b, { a: 'leaveGroup' }).ok).toBe(true);
    expect(r.invest(b).groups).toEqual([]);
    audit(r);
  });

  it('kelompok maks. 5 anggota & ketua bisa mengeluarkan anggota', () => {
    const r = room();
    const cs = ['a', 'b', 'c', 'd', 'e', 'f'].map((x) => r.join(`u_${x}`, `p${x}x`));
    r.act(cs[0]!, { a: 'createGroup', name: 'Penuh Sekali' });
    const gid = r.invest(cs[0]!).groups[0]!.id;
    for (const c of cs.slice(1, 5)) expect(r.act(c, { a: 'joinGroup', group: gid }).ok).toBe(true);
    expect(r.act(cs[5]!, { a: 'joinGroup', group: gid }).code).toBe('group_full');
    expect(r.act(cs[1]!, { a: 'groupKick', member: 'u_c' }).code).toBe('not_leader');
    expect(r.act(cs[0]!, { a: 'groupKick', member: 'u_c' }).ok).toBe(true);
    expect(r.act(cs[5]!, { a: 'joinGroup', group: gid }).ok).toBe(true);
    audit(r);
  });
});
