import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import { parseClientMessage, type ServerMessage, type WorldMsg } from '../../src/multiplayer/shared/protocol';
import { BUILDING_BY_ID, BUILDING_TYPES, buildingsForPlot } from '../../src/multiplayer/shared/world/buildings';
import { PLOTS, plotTiles, WORLD_CONFIG } from '../../src/multiplayer/shared/world/worldConfig';
import { memoryRoomStorage } from './helpers/sqlite';

const CAP = WORLD_CONFIG.startingCapital;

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
  all<T extends ServerMessage['t']>(t: T) {
    return this.sent.filter((m) => m.t === t) as Extract<ServerMessage, { t: T }>[];
  }
  last<T extends ServerMessage['t']>(t: T) {
    return this.all(t).at(-1);
  }
}

function room(storage = memoryRoomStorage()) {
  let now = Date.UTC(2026, 11, 2, 10, 0, 0);
  let n = 0;
  const conns: Conn[] = [];
  const core = new RoomCore(storage, () => conns.filter((c) => !c.closed), () => now, {}, () => `id${++n}`);
  core.init({ id: 'abcdefghjk', name: 'Uji Dunia', capacity: 25, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 });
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
  let actSeq = 0;
  const act = (c: Conn, body: Record<string, unknown>, id = `act_${++actSeq}_xx`) => {
    now += 1000; // jaga token bucket
    core.message(c, JSON.stringify({ t: 'act', id, ...body }));
    return c.all('result').filter((r) => r.id === id).at(-1)!;
  };
  return { core, storage, join, leave, act, tick: (ms: number) => (now += ms) };
}

const smallLivestock = PLOTS.find((p) => p.zone === 'livestock' && p.size === 'small')!;
const smallLogistics = PLOTS.filter((p) => p.zone === 'logistics');

describe('tata letak & katalog (data-driven)', () => {
  it('40 plot unik, di dalam peta, tidak saling tumpang tindih', () => {
    expect(PLOTS).toHaveLength(40);
    expect(new Set(PLOTS.map((p) => p.id)).size).toBe(40);
    const used = new Set<string>();
    for (const p of PLOTS) {
      const s = plotTiles(p);
      expect(p.x + s).toBeLessThanOrEqual(WORLD_CONFIG.mapWidth);
      expect(p.y + s).toBeLessThanOrEqual(WORLD_CONFIG.mapHeight);
      for (let i = 0; i < s; i++)
        for (let j = 0; j < s; j++) {
          const k = `${p.x + i},${p.y + j}`;
          expect(used.has(k)).toBe(false);
          used.add(k);
        }
    }
  });
  it('setiap plot punya minimal satu jenis bangunan yang boleh didirikan', () => {
    for (const p of PLOTS) expect(buildingsForPlot(p.zone, p.size).length).toBeGreaterThan(0);
    expect(BUILDING_TYPES.map((b) => b.id)).toEqual(expect.arrayContaining(['sawah', 'peternakan_ayam', 'kebun_sayur', 'pabrik_tahu', 'pabrik_tempe', 'olahan_daging', 'gudang', 'cold_storage']));
  });
});

describe('Dunia Produksi Bersama (server)', () => {
  it('dua pemain menerima peta & kepemilikan yang sama; saldo hanya milik sendiri', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    const wa = a.last('world') as WorldMsg;
    const wb = b.last('world') as WorldMsg;
    expect(wa.plots).toEqual(wb.plots);
    expect(wa.plots).toHaveLength(40);
    expect(wa.wallet).toBe(WORLD_CONFIG.startingCapital);
    expect(JSON.stringify(wb)).not.toContain('balance');
  });

  it('A membeli plot → B melihat pemilik baru; saldo A berkurang; B tidak menerima saldo A', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    const res = r.act(a, { a: 'buyPlot', plot: smallLivestock.id });
    expect(res).toMatchObject({ ok: true });
    expect(b.last('plot')).toEqual({ t: 'plot', plot: { id: smallLivestock.id, ownerUid: 'u_a', ownerName: 'alice' } });
    expect(a.last('wallet')).toEqual({ t: 'wallet', balance: CAP - 150_000 });
    expect(b.all('wallet')).toHaveLength(0);
  });

  it('dua pemain membeli plot yang sama: hanya satu berhasil, uang tidak tercipta/hilang', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    const ra = r.act(a, { a: 'buyPlot', plot: 'L07' });
    const rb = r.act(b, { a: 'buyPlot', plot: 'L07' });
    expect([ra.ok, rb.ok]).toEqual([true, false]);
    expect(rb.code).toBe('plot_taken');
    expect(r.core.world.balance('u_b')).toBe(CAP);
    const t = r.core.world.auditTotals();
    expect(t.balances).toBe(t.ledger); // setiap rupiah tercatat
    expect(t.balances).toBe(2 * CAP - 150_000);
  });

  it('bangun: pemilik bisa, orang lain tidak; B melihat bangunan di plot yang sama', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    r.act(a, { a: 'buyPlot', plot: smallLivestock.id });
    expect(r.act(b, { a: 'build', plot: smallLivestock.id, type: 'peternakan_ayam' }).code).toBe('not_owner');
    expect(r.act(a, { a: 'build', plot: smallLivestock.id, type: 'sawah' }).code).toBe('bad_type'); // zona salah
    const ok = r.act(a, { a: 'build', plot: smallLivestock.id, type: 'peternakan_ayam' });
    expect(ok.ok).toBe(true);
    const bld = b.last('building')!.building;
    expect(bld).toMatchObject({ plotId: smallLivestock.id, ownerName: 'alice', type: 'peternakan_ayam', level: 1 });
    expect(bld.readyGameMs - r.core.worldNow()).toBeLessThanOrEqual(BUILDING_BY_ID.get('peternakan_ayam')!.buildMinutes * 60_000);
    expect(r.act(a, { a: 'build', plot: smallLivestock.id, type: 'peternakan_ayam' }).code).toBe('plot_occupied');
    expect(r.core.world.balance('u_a')).toBe(CAP - 150_000 - 300_000);
  });

  it('saldo tidak cukup & batas 3 plot per pemain', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    // Saldo dibuat tinggal Rp500rb (angka modal awal bisa diubah di worldConfig).
    r.core.world.charge('u_a', CAP - 500_000, 'uji', 'atur', 0, 0);
    expect(r.act(a, { a: 'buyPlot', plot: 'F01' }).code).toBe('insufficient_funds'); // plot besar Rp900rb
    for (const p of smallLogistics.slice(0, 3)) expect(r.act(a, { a: 'buyPlot', plot: p.id }).ok).toBe(true);
    // Sisa Rp50.000 → tidak cukup; tetapi batas dicek lebih dulu.
    expect(r.act(a, { a: 'buyPlot', plot: smallLogistics[3]!.id }).code).toBe('plot_limit');
    expect(r.core.world.balance('u_a')).toBe(50_000);
  });

  it('cadangan pendatang baru: pemilik plot tidak bisa membeli saat sisa plot ≤ cadangan', () => {
    const storage = memoryRoomStorage();
    const r = room(storage);
    const a = r.join('u_a', 'alice');
    r.act(a, { a: 'buyPlot', plot: 'G01' });
    // Isi semua plot lain kecuali 8 lewat database (simulasi dunia yang hampir penuh).
    const free = PLOTS.map((p) => p.id).filter((id) => id !== 'G01');
    for (const id of free.slice(0, free.length - WORLD_CONFIG.reservedForNewcomers)) storage.raw.prepare("UPDATE plots SET owner_uid = 'u_lain' WHERE id = ?").run(id);
    const lastFree = free.at(-1)!;
    expect(r.act(a, { a: 'buyPlot', plot: lastFree }).code).toBe('reserved');
    const b = r.join('u_b', 'budi');
    expect(PLOTS.find((p) => p.id === lastFree)).toBeDefined();
    const res = r.act(b, { a: 'buyPlot', plot: lastFree });
    expect(res.code === undefined || res.code === 'insufficient_funds').toBe(true); // pendatang baru boleh (asal uang cukup)
  });

  it('aksi yang sama dikirim ulang (retry / setelah reconnect) tidak diproses dua kali', () => {
    const r = room();
    let a = r.join('u_a', 'alice');
    const first = r.act(a, { a: 'buyPlot', plot: 'G02' }, 'beli_G02_0001');
    expect(first.ok).toBe(true);
    const again = r.act(a, { a: 'buyPlot', plot: 'G02' }, 'beli_G02_0001');
    expect(again).toMatchObject({ ok: true, replay: true });
    r.leave(a);
    a = r.join('u_a', 'alice');
    expect(r.act(a, { a: 'buyPlot', plot: 'G02' }, 'beli_G02_0001')).toMatchObject({ ok: true, replay: true });
    expect(r.core.world.balance('u_a')).toBe(CAP - 150_000);
    expect(r.storage.raw.prepare("SELECT COUNT(*) AS n FROM ledger WHERE reason = 'beli_plot'").get()).toEqual({ n: 1 });
  });

  it('bangunan tetap ada saat pemilik offline & setelah room dibuat ulang (restart/hibernasi)', () => {
    const storage = memoryRoomStorage();
    const r = room(storage);
    const a = r.join('u_a', 'alice');
    r.act(a, { a: 'buyPlot', plot: 'G03' });
    r.act(a, { a: 'build', plot: 'G03', type: 'gudang' });
    r.leave(a);
    const r2 = room(storage);
    const c = r2.join('u_c', 'cici');
    const w = c.last('world') as WorldMsg;
    expect(w.plots.find((p) => p.id === 'G03')).toMatchObject({ ownerName: 'alice' });
    expect(w.buildings).toEqual([expect.objectContaining({ plotId: 'G03', type: 'gudang', ownerName: 'alice' })]);
  });

  it('manipulasi client ditolak: aksi palsu, ID plot aneh, jenis tak dikenal', () => {
    expect(parseClientMessage('{"t":"act","id":"abcdefgh12","a":"setBalance","plot":"G01"}').ok).toBe(false);
    expect(parseClientMessage('{"t":"act","id":"x","a":"buyPlot","plot":"G01"}').ok).toBe(false);
    expect(parseClientMessage('{"t":"act","id":"abcdefgh12","a":"buyPlot","plot":"G01; DROP"}').ok).toBe(false);
    const r = room();
    const a = r.join('u_a', 'alice');
    expect(r.act(a, { a: 'buyPlot', plot: 'Z99' }).code).toBe('bad_plot');
    r.act(a, { a: 'buyPlot', plot: 'G04' });
    expect(r.act(a, { a: 'build', plot: 'G04', type: 'istana_emas' }).code).toBe('bad_type');
    expect(r.core.world.balance('u_a')).toBe(CAP - 150_000);
  });

  it('25 pemain berebut plot: setiap plot paling banyak satu pemilik, total uang konsisten', () => {
    const r = room();
    const conns = Array.from({ length: 25 }, (_, i) => r.join(`u_${i}`, `p${i}`));
    for (let round = 0; round < 3; round++)
      conns.forEach((c, i) => {
        const p = PLOTS[(i * 7 + round * 3) % PLOTS.length]!;
        r.act(c, { a: 'buyPlot', plot: p.id });
      });
    const owners = r.storage.raw.prepare('SELECT owner_uid, COUNT(*) AS n FROM plots WHERE owner_uid IS NOT NULL GROUP BY owner_uid').all() as { n: number }[];
    for (const o of owners) expect(o.n).toBeLessThanOrEqual(WORLD_CONFIG.maxPlotsPerPlayer);
    const t = r.core.world.auditTotals();
    expect(t.balances).toBe(t.ledger);
    const spent = (r.storage.raw.prepare('SELECT SUM(price_paid) AS s FROM plots').get() as { s: number }).s;
    expect(t.balances + spent).toBe(26 * CAP); // 25 + pemilik room
  });
});
