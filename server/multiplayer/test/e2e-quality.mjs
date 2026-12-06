#!/usr/bin/env node
/**
 * Uji E2E Kualitas & resep sendiri (M6) terhadap server lokal (`npm run dev`, AUTH_MODE=dev).
 *   node test/e2e-quality.mjs
 * Menguji migrasi v7 di SQLite Durable Object sungguhan, mutu barang di gudang & pasar, resep sendiri & hak pemilik.
 */
import { api, check, connect, devToken, run, stats, waitFor } from './lib.mjs';

let seq = 0;
function act(c, body) {
  const id = `ql_${run}_${++seq}_aaaa`;
  c.ws.send(JSON.stringify({ t: 'act', id, ...body }));
  return waitFor(c, (m) => m.t === 'result' && m.id === id);
}

async function main() {
  console.log('E2E Kualitas & resep sendiri');
  const ta = await devToken(`qa${run}`);
  const tb = await devToken(`qb${run}`);
  const roomId = (await api('POST', '/api/rooms', ta, { name: `Mutu ${run}` })).data.roomId;
  const a = await connect((await api('POST', `/api/rooms/${roomId}/join`, ta, {})).data.wsUrl);
  const b = await connect((await api('POST', `/api/rooms/${roomId}/join`, tb, {})).data.wsUrl);
  await waitFor(a, (m) => m.t === 'world');
  await waitFor(b, (m) => m.t === 'world');

  check((await act(a, { a: 'buyGoods', item: 'tempe', qty: 10 })).ok, 'alice membeli tempe dari pasar NPC');
  const inv = await waitFor(a, (m) => m.t === 'inv' && m.items.some((i) => i.item === 'tempe'));
  check(inv.items.find((i) => i.item === 'tempe').quality === 50, 'mutu barang pasar NPC = 50 (migrasi v7 berjalan)');

  check((await act(a, { a: 'listGoods', item: 'tempe', qty: 5, price: 900 })).ok, 'alice memasang tempe di pasar');
  b.ws.send(JSON.stringify({ t: 'market', open: true }));
  const mk = await waitFor(b, (m) => m.t === 'market' && m.listings.length === 1);
  check(mk.listings[0].quality === 50, 'pembeli melihat mutu barang di etalase');

  check((await act(a, { a: 'createRecipe', base: 'es_teh', extras: ['ayam'], name: 'Teh Ayam' })).code === 'incompatible', 'kombinasi tidak cocok ditolak server');
  check((await act(a, { a: 'createRecipe', base: 'nasi_goreng', extras: ['sosis'], name: 'Nasgor Sosis' })).ok, 'alice membuat resep sendiri (uji coba 1 porsi)');
  a.ws.send(JSON.stringify({ t: 'stall', uid: null }));
  b.ws.send(JSON.stringify({ t: 'stall', uid: (await api('GET', '/api/me', ta)).data.uid }));
  const view = await waitFor(b, (m) => m.t === 'stall' && m.stall.recipes.length === 1);
  const rec = view.stall.recipes[0];
  check(rec.name === 'Nasgor Sosis' && rec.tier === 'sangat_cocok' && !view.own, 'pengunjung melihat resep & tingkat kecocokan, tanpa data pribadi');
  check(view.stall.menu.find((m) => m.recipe === rec.id)?.quality === 65, 'porsi uji coba bermutu 65 (50 + bonus 15)');
  check((await act(b, { a: 'cook', recipe: rec.id, qty: 1 })).code === 'bad_recipe', 'pemain lain tidak bisa memasak resep alice');
  check((await act(a, { a: 'deleteRecipe', recipe: rec.id })).ok, 'alice menghapus resepnya');

  a.ws.close();
  b.ws.close();
  console.log(`\nSemua ${stats.passed} pemeriksaan lulus.`);
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
