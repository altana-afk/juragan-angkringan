#!/usr/bin/env node
/**
 * Uji E2E Produksi & gudang (M4) terhadap server lokal (`npm run dev`, AUTH_MODE=dev).
 *   node test/e2e-production.mjs
 * Konstruksi asli butuh menit nyata, jadi siklus produksi penuh diuji di Vitest (jam dimajukan);
 * di sini: migrasi v4 di SQLite Durable Object, gudang pribadi, beli/jual, status bangunan publik, hak pemilik.
 */
import { api, check, connect, devToken, run, stats, waitFor } from './lib.mjs';

let seq = 0;
function act(c, body) {
  const id = `pr_${run}_${++seq}_aaaa`;
  c.ws.send(JSON.stringify({ t: 'act', id, ...body }));
  return waitFor(c, (m) => m.t === 'result' && m.id === id);
}
const lastInv = (c) => c.msgs.filter((m) => m.t === 'inv').at(-1);

async function main() {
  console.log('E2E Produksi & gudang');
  const ta = await devToken(`pa${run}`);
  const tb = await devToken(`pb${run}`);
  const roomId = (await api('POST', '/api/rooms', ta, { name: `Produksi ${run}` })).data.roomId;
  const a = await connect((await api('POST', `/api/rooms/${roomId}/join`, ta, {})).data.wsUrl);
  const b = await connect((await api('POST', `/api/rooms/${roomId}/join`, tb, {})).data.wsUrl);
  await waitFor(a, (m) => m.t === 'welcome');
  await waitFor(b, (m) => m.t === 'welcome');
  const invA = await waitFor(a, (m) => m.t === 'inv');
  check(invA && invA.items.length === 0 && invA.capacity === 200, 'gudang awal kosong, kapasitas 200 (migrasi v4 berjalan)');
  const world = await waitFor(a, (m) => m.t === 'world');
  const startBal = world.wallet;

  const buy = await act(a, { a: 'buyGoods', item: 'kedelai', qty: 30 });
  check(buy.ok, 'alice membeli 30 kedelai dari pasar NPC');
  const inv2 = await waitFor(a, (m) => m.t === 'inv' && m.items.some((i) => i.item === 'kedelai' && i.qty === 30));
  check(Boolean(inv2), 'kedelai masuk gudang alice');
  const w = await waitFor(a, (m) => m.t === 'wallet' && m.balance === startBal - 30 * 1200);
  check(Boolean(w), 'saldo alice berkurang 30 × Rp1.200');
  check(!b.msgs.some((m) => m.t === 'inv' && m.items.length), 'budi tidak menerima isi gudang alice');

  check((await act(a, { a: 'sellGoods', item: 'kedelai', qty: 40 })).code === 'not_enough', 'jual melebihi stok ditolak');
  check((await act(a, { a: 'sellGoods', item: 'kedelai', qty: 10 })).ok, 'alice menjual 10 kedelai ke pasar NPC');
  check((await act(a, { a: 'buyGoods', item: 'kedelai', qty: 300 })).code === 'storage_full', 'beli melebihi kapasitas gudang ditolak');

  check((await act(a, { a: 'buyPlot', plot: 'I05' })).ok, 'alice membeli plot industri I05');
  check((await act(a, { a: 'build', plot: 'I05', type: 'pabrik_tahu' })).ok, 'alice membangun pabrik tahu');
  const bld = await waitFor(b, (m) => m.t === 'building' && m.building.plotId === 'I05');
  check(bld && bld.building.running === true && bld.building.halt === null, 'budi melihat bangunan alice (status produksi publik)');
  check((await act(b, { a: 'toggleBuilding', building: bld.building.id, on: false })).code === 'not_owner', 'budi tidak bisa mematikan bangunan alice');
  check((await act(b, { a: 'upgradeBuilding', building: bld.building.id })).code === 'not_owner', 'budi tidak bisa menaikkan level bangunan alice');
  check((await act(a, { a: 'upgradeBuilding', building: bld.building.id })).code === 'not_ready', 'naik level ditolak selama konstruksi');
  check((await act(a, { a: 'toggleBuilding', building: bld.building.id, on: false })).ok, 'alice mematikan pabrik tahunya');
  const off = await waitFor(b, (m) => m.t === 'building' && m.building.plotId === 'I05' && m.building.running === false);
  check(Boolean(off), 'perubahan status disiarkan ke budi');
  check(lastInv(a).used === 20, 'isi gudang alice konsisten (20 kedelai)');

  a.ws.close();
  b.ws.close();
  console.log(`\nSemua ${stats.passed} pemeriksaan lulus.`);
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
