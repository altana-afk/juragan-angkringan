import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import { competitionFactor, dayReputation, nextReputation, priceScore, reputationTier } from '../../src/multiplayer/shared/rivalry/rivalryRules';
import type { RankMsg, ServerMessage, StallMsg } from '../../src/multiplayer/shared/protocol';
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

function room() {
  const storage = memoryRoomStorage();
  let now = Date.UTC(2026, 11, 2, 10, 0, 0);
  let n = 0;
  const conns: Conn[] = [];
  const core = new RoomCore(storage, () => conns.filter((c) => !c.closed), () => now, {}, () => `id${++n}`);
  core.init({ id: 'abcdefghjk', name: 'Uji Saingan', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 });
  const join = (uid: string, name: string) => {
    const c = new Conn();
    conns.push(c);
    core.admit(`n${++n}`);
    core.accept(c, { uid, username: name });
    return c;
  };
  const send = (c: Conn, body: Record<string, unknown>) => {
    now += 200;
    core.message(c, JSON.stringify(body));
  };
  return { core, join, send, sql: storage.sql, tick: (ms: number) => (now += ms) };
}

describe('Aturan reputasi & persaingan', () => {
  it('nilai harian dari pelayanan, mutu & harga', () => {
    expect(priceScore(0.9)).toBe(1);
    expect(priceScore(1.5)).toBeCloseTo(0.5);
    expect(priceScore(3)).toBe(0);
    expect(dayReputation({ sold: 10, lost: 0, avgQuality: 100, avgPriceRatio: 1 })).toBe(100);
    expect(dayReputation({ sold: 0, lost: 10, avgQuality: 0, avgPriceRatio: 2 })).toBe(0);
    expect(nextReputation(50, { customers: 10, sold: 10, lost: 0, avgQuality: 100, avgPriceRatio: 1 })).toBe(60);
    expect(nextReputation(50, { customers: 0, sold: 0, lost: 0, avgQuality: 0, avgPriceRatio: 1 })).toBe(50);
    expect(reputationTier(90)).toBe('legend');
    expect(reputationTier(30)).toBe('poor');
  });
  it('pesaing mengurangi pelanggan; reputasi lebih tinggi merebut bagian', () => {
    expect(competitionFactor(50, [])).toBe(1);
    const even = competitionFactor(50, [50, 50]);
    expect(even).toBeCloseTo(1 / 1.3);
    expect(competitionFactor(80, [50, 50])).toBeGreaterThan(even);
    expect(competitionFactor(20, [50, 50])).toBeLessThan(even);
    expect(competitionFactor(100, [0])).toBeCloseTo((1 / 1.15) * 1.25);
  });
});

describe('Persaingan di room', () => {
  it('angkringan menampilkan reputasi & jumlah pesaing; peringkat urut reputasi', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'bob');
    r.sql.exec("UPDATE stalls SET reputation = 72 WHERE uid = 'u_b'");
    r.send(a, { t: 'stall', uid: 'u_a' });
    const v = a.last('stall') as StallMsg;
    expect(v.stall.reputation).toBe(50);
    expect(v.stall.rivals).toBe(1); // keduanya di lokasi awal yang sama
    r.send(a, { t: 'rank' });
    const rank = a.last('rank') as RankMsg;
    expect(rank.rows.map((x) => x.name)).toEqual(['bob', 'alice']);
    expect(rank.rows[0]!.reputation).toBe(72);
    void b;
  });

  it('reputasi berubah setelah hari game berlalu (dihitung server saat settle)', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    r.tick(15 * 60_000 * 2); // 2 hari game
    r.send(a, { t: 'stall', uid: 'u_a' });
    const rep = (a.last('stall') as StallMsg).stall.reputation;
    // Tanpa stok: pelanggan pulang kecewa → reputasi turun dari 50.
    expect(rep).toBeLessThan(50);
  });
});
