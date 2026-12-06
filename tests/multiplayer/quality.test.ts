import { describe, expect, it } from 'vitest';
import { RoomCore, type ConnState, type RoomConn } from '../../server/multiplayer/src/room/RoomCore';
import { compatibility, cookStage, effectiveQuality, maxLicenseFee, orderBonus, ownSalePrice, qualityFactor, qualityLabel, QUALITY_CONFIG, rawOutputQuality, recipeNameOk, TIER_BONUS, weightedQuality } from '../../src/multiplayer/shared/quality/qualityRules';
import type { InventoryMsg, MarketMsg, ServerMessage, StallMsg } from '../../src/multiplayer/shared/protocol';
import { BUILDING_BY_ID } from '../../src/multiplayer/shared/world/buildings';
import { RECIPE_BY_ID } from '../../src/multiplayer/shared/stall/stallRules';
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
const q = (c: Conn, item: string) => inv(c).items.find((i) => i.item === item)?.quality;
const money = (r: ReturnType<typeof room>, uid: string, n = 5_000_000) => r.core.world.credit(uid, n, 'uji', null, 0, 0);
const audit = (r: ReturnType<typeof room>) => {
  const t = r.core.world.auditTotals();
  expect(t.balances).toBe(t.ledger);
};
function setup(r: ReturnType<typeof room>, c: Conn, plot: string, type: string) {
  expect(r.act(c, { a: 'buyPlot', plot }).ok).toBe(true);
  expect(r.act(c, { a: 'build', plot, type }).ok).toBe(true);
  r.tick(BUILDING_BY_ID.get(type)!.buildMinutes * GAME_MIN + 1000);
  r.send(c, { t: 'resync' });
  return ([...c.sent].reverse().flatMap((m) => (m.t === 'building' ? [m.building] : m.t === 'world' ? m.buildings : [])).find((b) => b.plotId === plot))!.id;
}
const nasi = RECIPE_BY_ID.get('nasi_goreng')!;
const teh = RECIPE_BY_ID.get('es_teh')!;

describe('Aturan kualitas & resep (bersama server/client)', () => {
  it('kesegaran menurunkan kualitas pelan; data lama (made=0) tidak turun', () => {
    expect(effectiveQuality(80, 1000, 11_000, 1000)).toBe(80);
    expect(effectiveQuality(80, 1000, 11_000, 11_000)).toBe(Math.round(80 * (1 - QUALITY_CONFIG.freshnessLoss)));
    expect(effectiveQuality(80, 1000, 11_000, 6000)).toBeLessThan(80);
    expect(effectiveQuality(80, 0, 11_000, 99_000)).toBe(80);
    expect(weightedQuality([{ qty: 3, quality: 100 }, { qty: 1, quality: 0 }])).toBe(75);
    expect(qualityFactor(50)).toBeCloseTo(1);
    expect(qualityFactor(100)).toBeGreaterThan(qualityFactor(50));
    expect(qualityLabel(90)).toBe('Istimewa');
    expect(rawOutputQuality(3)).toBe(80);
  });

  it('kecocokan: masuk akal, deterministik, lebih banyak bahan ≠ lebih baik, bahan salah tempat ditolak', () => {
    expect(compatibility(nasi, ['sosis']).tier).toBe('sangat_cocok');
    expect(compatibility(teh, ['ayam']).tier).toBe('tidak');
    expect(compatibility(nasi, ['susu']).notes).toContain('tabrakan');
    expect(compatibility(nasi, ['sosis', 'bakso', 'ati_ampela']).score).toBeLessThan(compatibility(nasi, ['sosis']).score);
    expect(compatibility(nasi, ['sosis'])).toEqual(compatibility(nasi, ['sosis']));
    expect(compatibility(nasi, ['telur']).tier).toBe('tidak'); // sudah ada di resep dasar
    expect(compatibility(nasi, ['sosis', 'sosis']).tier).toBe('tidak');
    expect(compatibility(nasi, ['sosis', 'bakso', 'ayam', 'usus']).tier).toBe('tidak');
    expect(compatibility(nasi, []).tier).toBe('tidak');
    expect(recipeNameOk('Nasgor Sosis')).toBe(true);
    expect(recipeNameOk('<b>x</b>')).toBe(false);
    expect(recipeNameOk('ab')).toBe(false);
    expect(ownSalePrice(nasi, ['sosis'])).toBeGreaterThan(nasi.salePrice);
  });
});

describe('Kualitas barang (server, M6)', () => {
  it('pasar NPC = 50; sawah level 1 = 60; penggilingan = rata-rata input + bonus level', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    r.act(a, { a: 'buyGoods', item: 'kedelai', qty: 10 });
    expect(q(a, 'kedelai')).toBe(QUALITY_CONFIG.npc);
    setup(r, a, 'F07', 'sawah');
    r.tick(DAY + 1000);
    r.send(a, { t: 'resync' });
    const gabahQ = q(a, 'gabah')!;
    expect(gabahQ).toBeLessThanOrEqual(60);
    expect(gabahQ).toBeGreaterThanOrEqual(58); // kesegaran gabah (60 hari) hampir tidak turun
    setup(r, a, 'I05', 'penggilingan_padi');
    r.act(a, { a: 'toggleBuilding', building: r.core.world.buildings().find((b) => b.plotId === 'I05')!.id, on: true });
    r.tick(240 * GAME_MIN + 1000);
    r.send(a, { t: 'resync' });
    expect(q(a, 'beras')).toBeGreaterThan(gabahQ); // diolah → +5/level
    audit(r);
  });

  it('barang mudah basi turun kualitasnya seiring waktu; cold storage memperlambat', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    r.act(a, { a: 'buyGoods', item: 'tahu', qty: 5 });
    r.tick(2 * DAY);
    r.send(a, { t: 'resync' });
    const plain = q(a, 'tahu')!;
    expect(plain).toBeLessThan(QUALITY_CONFIG.npc);
    const r2 = room();
    const b = r2.join('u_b', 'budi');
    money(r2, 'u_b');
    setup(r2, b, 'G02', 'cold_storage');
    r2.act(b, { a: 'buyGoods', item: 'tahu', qty: 5 });
    r2.tick(2 * DAY);
    r2.send(b, { t: 'resync' });
    expect(q(b, 'tahu')!).toBeGreaterThan(plain);
  });

  it('kualitas ikut barang di pasar: etalase menampilkan mutu, pembeli menerima mutu yang sama', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    money(r, 'u_a');
    setup(r, a, 'F07', 'sawah');
    r.tick(DAY + 1000);
    r.send(a, { t: 'resync' });
    r.act(a, { a: 'listGoods', item: 'gabah', qty: 20, price: 900 });
    r.send(b, { t: 'market', open: true });
    const l = (b.last('market') as MarketMsg).listings[0]!;
    expect(l.quality).toBeGreaterThan(QUALITY_CONFIG.npc);
    expect(r.act(b, { a: 'buyListing', listing: l.id, qty: 10 }).ok).toBe(true);
    expect((b.last('market') as MarketMsg).shipments[0]!.quality).toBe(l.quality);
    r.tick(130 * GAME_MIN);
    r.send(b, { t: 'market', open: true });
    expect(q(b, 'gabah')).toBeGreaterThanOrEqual(l.quality - 1);
    audit(r);
  });
});

describe('Porsi & resep sendiri (server, M6)', () => {
  it('porsi dari bahan bermutu lebih tinggi daripada bahan pasar NPC', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    expect(r.act(a, { a: 'cook', recipe: 'tempe_goreng', qty: 2 }).ok).toBe(true);
    let stall = r.view(a, 'u_a');
    expect(stall.own!.stock.find((s) => s.recipe === 'tempe_goreng')!.quality).toBe(QUALITY_CONFIG.npc);
    // Tempe bermutu 90 di gudang (mis. dibeli dari pemain lain).
    r.core.production.addBatch('u_a', 'tempe', 4, r.core.worldNow() + 3 * DAY, 90, r.core.worldNow());
    r.act(a, { a: 'cook', recipe: 'tempe_goreng', qty: 2 });
    stall = r.view(a, 'u_a');
    const qs = stall.own!.stock.filter((s) => s.recipe === 'tempe_goreng').map((s) => s.quality);
    expect(Math.max(...qs)).toBeGreaterThan(QUALITY_CONFIG.npc + 10);
    expect(stall.stall.menu.find((m) => m.recipe === 'tempe_goreng')!.quality).toBeGreaterThan(QUALITY_CONFIG.npc);
  });

  it('porsi bermutu lebih laku: dua angkringan identik, beda kualitas saja', () => {
    const sold = (quality: number) => {
      const r = room();
      const a = r.join('u_a', 'alice');
      money(r, 'u_a');
      r.act(a, { a: 'setPrice', recipe: 'es_teh', price: null });
      // Stok lebih banyak dari pelanggan sehari → yang menentukan hanya pilihan pelanggan.
      for (let i = 0; i < 4; i++) {
        r.act(a, { a: 'cook', recipe: 'tempe_goreng', qty: 10 });
        r.act(a, { a: 'cook', recipe: 'tahu_goreng', qty: 10 });
      }
      r.raw.prepare("UPDATE stall_stock SET quality = ? WHERE recipe_id = 'tempe_goreng'").run(quality);
      r.tick(DAY);
      const s = r.view(a, 'u_a');
      return 40 - s.own!.stock.filter((x) => x.recipe === 'tempe_goreng').reduce((n, x) => n + x.qty, 0);
    };
    expect(sold(95)).toBeGreaterThan(sold(10));
  });

  it('buat resep sendiri: uji coba memakai bahan sungguhan → 1 porsi + bonus kualitas; pengunjung melihat resepnya', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    const bal = r.core.world.balance('u_a');
    const res = r.act(a, { a: 'createRecipe', base: 'nasi_goreng', extras: ['sosis'], name: 'Nasgor Sosis Mantap' });
    expect(res.ok).toBe(true);
    expect(r.core.world.balance('u_a')).toBeLessThan(bal); // bahan uji coba dibayar
    const mine = r.view(a, 'u_a');
    const rec = mine.stall.recipes[0]!;
    expect(rec).toMatchObject({ name: 'Nasgor Sosis Mantap', base: 'nasi_goreng', extras: ['sosis'], tier: 'sangat_cocok' });
    const portion = mine.own!.stock.find((s) => s.recipe === rec.id)!;
    expect(portion.qty).toBe(1);
    expect(portion.quality).toBe(QUALITY_CONFIG.npc + TIER_BONUS.sangat_cocok);
    expect(mine.stall.menu.find((m) => m.recipe === rec.id)!.price).toBe(ownSalePrice(nasi, ['sosis']));
    expect(r.view(b, 'u_a').stall.recipes.map((x) => x.name)).toEqual(['Nasgor Sosis Mantap']);
    // Masak lagi dengan resep sendiri; pemain lain tidak bisa memakai ID resep alice.
    expect(r.act(a, { a: 'cook', recipe: rec.id, qty: 3 }).ok).toBe(true);
    expect(r.act(b, { a: 'cook', recipe: rec.id, qty: 1 }).code).toBe('bad_recipe');
    expect(r.act(a, { a: 'setPrice', recipe: rec.id, price: 9_000_000 }).code).toBe('bad_price');
    audit(r);
  });

  it('validasi resep: tidak cocok, nama, nama kembar, batas jumlah, resep dasar terkunci; hapus resep', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a');
    expect(r.act(a, { a: 'createRecipe', base: 'es_teh', extras: ['ayam'], name: 'Teh Ayam' }).code).toBe('incompatible');
    expect(r.act(a, { a: 'createRecipe', base: 'nasi_goreng', extras: ['sosis'], name: 'x' }).code).toBe('bad_name');
    const locked = [...RECIPE_BY_ID.values()].find((x) => x.unlock.type === 'popularity' && (x.unlock.min ?? 0) > 20)!;
    const ex = ['sosis', 'kacang', 'jahe', 'jeruk', 'pisang', 'cokelat', 'susu'].find((e) => compatibility(locked, [e]).tier !== 'tidak')!;
    expect(r.act(a, { a: 'createRecipe', base: locked.id, extras: [ex], name: 'Terkunci' }).code).toBe('locked');
    expect(r.act(a, { a: 'createRecipe', base: 'nasi_goreng', extras: ['sosis'], name: 'Nasgor A' }).ok).toBe(true);
    expect(r.act(a, { a: 'createRecipe', base: 'nasi_goreng', extras: ['bakso'], name: 'nasgor a' }).code).toBe('name_taken');
    for (const [i, e] of ['bakso', 'ayam', 'ati_ampela', 'usus'].entries()) expect(r.act(a, { a: 'createRecipe', base: 'nasi_goreng', extras: [e], name: `Nasgor ${'BCDE'[i]}` }).ok).toBe(true);
    // Isi sampai batas (50) langsung di tabel agar test cepat, lalu resep ke-51 ditolak.
    for (let i = 5; i < QUALITY_CONFIG.maxOwnRecipes; i++)
      r.raw.prepare("INSERT INTO own_recipes (id, uid, name, base, extras, tier, created_at) VALUES (?, 'u_a', ?, 'nasi_goreng', '[\"sosis\"]', 'sangat_cocok', ?)").run(`own_fill${i}`, `Isi ${i}`, i);
    expect(r.act(a, { a: 'createRecipe', base: 'mi_goreng', extras: ['sosis'], name: 'Mi Lebih' }).code).toBe('recipe_limit');
    const id = r.view(a, 'u_a').stall.recipes[0]!.id;
    expect(r.act(a, { a: 'deleteRecipe', recipe: id }).ok).toBe(true);
    const after = r.view(a, 'u_a');
    expect(after.stall.recipes).toHaveLength(QUALITY_CONFIG.maxOwnRecipes - 1);
    expect(after.stall.menu.some((m) => m.recipe === id)).toBe(false);
    expect(after.own!.stock.some((s) => s.recipe === id)).toBe(false);
    audit(r);
  });

  it('uji coba gagal karena saldo kurang → resep tidak tersimpan', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    r.core.world.charge('u_a', r.core.world.balance('u_a'), 'uji', 'kuras', 0, 0);
    expect(r.act(a, { a: 'createRecipe', base: 'nasi_goreng', extras: ['sosis'], name: 'Tanpa Modal' }).code).toBe('insufficient_funds');
    expect(r.view(a, 'u_a').stall.recipes).toEqual([]);
  });
});

describe('Perbaikan bug laporan 6 Des', () => {
  it('resep yang terbuka lewat saldo tetap terbuka setelah saldo turun; resep sendiri di atasnya tetap di menu & bisa dimasak', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    // Saldo ≥ Rp1,5 juta → mi goreng (syarat saldo) terbuka. Modal awal sebenarnya Rp500rb, jadi saldo ditambah dulu.
    r.core.world.credit('u_a', 1_500_000, 'uji', null, 0, 0);
    expect(r.view(a, 'u_a').stall.unlocked).toContain('mi_goreng');
    expect(r.act(a, { a: 'createRecipe', base: 'mi_goreng', extras: ['sosis'], name: 'Mi Sosis' }).ok).toBe(true);
    const id = r.view(a, 'u_a').stall.recipes[0]!.id;
    // Saldo turun di bawah Rp1,5 juta (mis. habis belanja).
    r.core.world.charge('u_a', r.core.world.balance('u_a') - 200_000, 'uji', 'belanja', 0, 0);
    const v = r.view(a, 'u_a');
    expect(v.stall.unlocked).toContain('mi_goreng');
    const res = r.act(a, { a: 'cook', recipe: id, qty: 5 });
    expect(res.ok).toBe(true);
    expect(r.view(a, 'u_a').own!.stock.filter((x) => x.recipe === id).reduce((n, x) => n + x.qty, 0)).toBe(6); // 1 uji coba + 5
  });

  it('saldo kurang saat masak → server mengirim saldo sebenarnya ke HUD', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    r.core.world.charge('u_a', r.core.world.balance('u_a') - 100, 'uji', 'sewa diam-diam', 0, 0);
    const res = r.act(a, { a: 'cook', recipe: 'nasi_goreng', qty: 5 });
    expect(res.code).toBe('insufficient_funds');
    expect(a.last('wallet')!.balance).toBe(100);
  });

  it('membuka ulang angkringan (penyegaran berkala) menghitung penjualan & mengirim saldo terbaru', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    r.act(a, { a: 'cook', recipe: 'tempe_goreng', qty: 10 });
    const before = r.core.world.balance('u_a');
    r.view(a, 'u_a');
    r.tick(DAY / 2);
    r.view(a, 'u_a'); // sama seperti yang dikirim client tiap 20 detik
    const after = r.core.world.balance('u_a');
    expect(after).not.toBe(before);
    expect(a.last('wallet')!.balance).toBe(after);
  });
});

describe('Lisensi resep & minigame racik (M6 lanjutan)', () => {
  it('minigame racik: urutan benar +5, sebagian +2, salah/tak lengkap 0 (dinilai server)', () => {
    const ing = nasi.ingredients; // beras, telur, minyak, bawang, cabai, kecap
    const ids = Object.keys(ing);
    const right = [...ids].sort((a, b) => cookStage(a) - cookStage(b));
    expect(orderBonus(ing, right)).toBe(QUALITY_CONFIG.orderBonusFull);
    expect(orderBonus(ing, [...right].reverse())).toBe(0);
    const swapped = [...right];
    [swapped[0], swapped[5]] = [swapped[5]!, swapped[0]!];
    expect(orderBonus(ing, swapped)).toBe(QUALITY_CONFIG.orderBonusPartial);
    expect(orderBonus(ing, right.slice(1))).toBe(0);
    expect(orderBonus(ing, undefined)).toBe(0);
    const r = room();
    const a = r.join('u_a', 'alice');
    r.act(a, { a: 'cook', recipe: 'nasi_goreng', qty: 1, order: right });
    r.act(a, { a: 'cook', recipe: 'tempe_goreng', qty: 1, order: ['tempe', 'zzz'] });
    const st = r.view(a, 'u_a').own!.stock;
    expect(st.find((x) => x.recipe === 'nasi_goreng')!.quality).toBe(QUALITY_CONFIG.npc + QUALITY_CONFIG.orderBonusFull);
    expect(st.find((x) => x.recipe === 'tempe_goreng')!.quality).toBe(QUALITY_CONFIG.npc);
  });

  it('lisensi: pemilik membagikan berbayar; pemain lain memakai, membayar per porsi; uang masuk ke pemilik', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    r.act(a, { a: 'createRecipe', base: 'nasi_goreng', extras: ['sosis'], name: 'Nasgor Sosis' });
    const id = r.view(a, 'u_a').stall.recipes[0]!.id;
    expect(r.act(b, { a: 'licenseRecipe', recipe: id }).code).toBe('not_shared');
    const max = maxLicenseFee(ownSalePrice(nasi, ['sosis']));
    expect(r.act(a, { a: 'shareRecipe', recipe: id, share: 'licensed', fee: max + 100 }).code).toBe('bad_fee');
    expect(r.act(a, { a: 'shareRecipe', recipe: id, share: 'licensed', fee: 1000 }).ok).toBe(true);
    expect(r.act(a, { a: 'licenseRecipe', recipe: id }).code).toBe('own_recipe');
    const market = r.view(b, 'u_b').own!.recipeMarket;
    expect(market[0]).toMatchObject({ id, name: 'Nasgor Sosis', ownerName: 'alice', share: 'licensed', fee: 1000, licensed: false });
    expect(r.act(b, { a: 'licenseRecipe', recipe: id }).ok).toBe(true);
    const bv = r.view(b, 'u_b');
    expect(bv.stall.recipes.map((x) => x.name)).toContain('Nasgor Sosis');
    expect(bv.stall.menu.some((m) => m.recipe === id)).toBe(true);
    const aBal = r.core.world.balance('u_a');
    expect(r.act(b, { a: 'cook', recipe: id, qty: 3 }).ok).toBe(true);
    expect(r.core.world.balance('u_a')).toBe(aBal + 3000);
    expect(a.last('wallet')!.balance).toBe(aBal + 3000); // pemilik resep langsung tahu
    expect(r.view(b, 'u_b').own!.stock.find((x) => x.recipe === id)!.quality).toBe(QUALITY_CONFIG.npc + TIER_BONUS.sangat_cocok);
    // Pemilik menjadikan privat → lisensi dicabut, menu & porsi budi dibuang, budi tidak bisa memasak lagi.
    expect(r.act(a, { a: 'shareRecipe', recipe: id, share: 'private', fee: 0 }).ok).toBe(true);
    const after = r.view(b, 'u_b');
    expect(after.stall.menu.some((m) => m.recipe === id)).toBe(false);
    expect(after.own!.stock.some((x) => x.recipe === id)).toBe(false);
    expect(r.act(b, { a: 'cook', recipe: id, qty: 1 }).code).toBe('bad_recipe');
    const t = r.core.world.auditTotals();
    expect(t.balances).toBe(t.ledger);
  });

  it('lisensi gratis (publik), lepas lisensi, saldo kurang untuk bahan + lisensi ditolak utuh', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    r.act(a, { a: 'createRecipe', base: 'nasi_goreng', extras: ['sosis'], name: 'Nasgor Gratis' });
    const id = r.view(a, 'u_a').stall.recipes[0]!.id;
    r.act(a, { a: 'shareRecipe', recipe: id, share: 'public', fee: 5000 });
    expect(r.view(b, 'u_b').own!.recipeMarket[0]!.fee).toBe(0);
    r.act(b, { a: 'licenseRecipe', recipe: id });
    const aBal = r.core.world.balance('u_a');
    r.act(b, { a: 'cook', recipe: id, qty: 2 });
    expect(r.core.world.balance('u_a')).toBe(aBal);
    expect(r.act(b, { a: 'dropLicense', recipe: id }).ok).toBe(true);
    expect(r.view(b, 'u_b').stall.menu.some((m) => m.recipe === id)).toBe(false);
    r.act(a, { a: 'shareRecipe', recipe: id, share: 'licensed', fee: 1000 });
    r.act(b, { a: 'licenseRecipe', recipe: id });
    r.core.world.charge('u_b', r.core.world.balance('u_b') - 500, 'uji', 'kuras', 0, 0);
    const before = r.core.world.balance('u_a');
    expect(r.act(b, { a: 'cook', recipe: id, qty: 1 }).code).toBe('insufficient_funds');
    expect(r.core.world.balance('u_a')).toBe(before);
    expect(r.core.world.balance('u_b')).toBe(500);
  });
});

describe('Rahasia resep & slot 50 (permintaan 6 Des)', () => {
  it('susunan resep tidak pernah dikirim ke pemain lain (pengunjung, daftar resep, pemakai lisensi)', () => {
    const r = room();
    const a = r.join('u_a', 'alice');
    const b = r.join('u_b', 'budi');
    r.act(a, { a: 'createRecipe', base: 'nasi_goreng', extras: ['sosis'], name: 'Nasgor Rahasia' });
    const id = r.view(a, 'u_a').stall.recipes[0]!.id;
    expect(r.view(a, 'u_a').stall.recipes[0]).toMatchObject({ base: 'nasi_goreng', extras: ['sosis'] });
    r.act(a, { a: 'shareRecipe', recipe: id, share: 'licensed', fee: 1000 });
    const visit = r.view(b, 'u_a');
    expect(visit.stall.recipes[0]).toMatchObject({ name: 'Nasgor Rahasia', base: null, extras: null });
    const market = r.view(b, 'u_b').own!.recipeMarket[0]!;
    expect(market).toMatchObject({ base: null, extras: null, salePrice: ownSalePrice(nasi, ['sosis']) });
    expect(market.unitCost).toBeGreaterThan(0);
    r.act(b, { a: 'licenseRecipe', recipe: id });
    const mine = r.view(b, 'u_b').stall.recipes.find((x) => x.id === id)!;
    expect(mine).toMatchObject({ base: null, extras: null });
    expect(JSON.stringify(b.sent)).not.toContain('"sosis"');
    expect(r.act(b, { a: 'cook', recipe: id, qty: 2 }).ok).toBe(true); // server tetap tahu bahannya
  });

  it('slot resep sendiri 50', () => {
    expect(QUALITY_CONFIG.maxOwnRecipes).toBe(50);
    const r = room();
    const a = r.join('u_a', 'alice');
    money(r, 'u_a', 50_000_000);
    for (let i = 0; i < 6; i++) expect(r.act(a, { a: 'createRecipe', base: 'nasi_goreng', extras: ['sosis'], name: `Resep Ke ${i + 1}` }).ok).toBe(true);
  });
});

describe('Migrasi room v6 → v7', () => {
  it('gudang & stok lama tetap utuh dengan kualitas standar', async () => {
    const { ROOM_MIGRATIONS, migrateRoom } = await import('../../server/multiplayer/src/room/schema');
    const storage = memoryRoomStorage();
    const sql = storage.sql;
    for (let v = 0; v < 6; v++) {
      sql.exec(ROOM_MIGRATIONS[v]!);
      sql.exec("INSERT INTO meta (key, value) VALUES ('schema_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", String(v + 1));
    }
    sql.exec("INSERT INTO inventory (uid, item, qty, expires_game_ms) VALUES ('u_a', 'tahu', 7, 99999)");
    expect(migrateRoom(sql)).toBe(ROOM_MIGRATIONS.length);
    expect(sql.exec<{ qty: number; quality: number; made_game_ms: number }>("SELECT qty, quality, made_game_ms FROM inventory WHERE uid='u_a'").one()).toEqual({ qty: 7, quality: 50, made_game_ms: 0 });
  });
});
