#!/usr/bin/env node
/**
 * Uji E2E Pasar & kontrak (M5) terhadap server lokal (`npm run dev`, AUTH_MODE=dev).
 *   node test/e2e-market.mjs
 * Pengiriman (2 jam game ≈ 75 detik nyata) & kontrak harian diuji penuh di Vitest; di sini: migrasi v5,
 * etalase, pembelian lintas pemain, uang penjual, kiriman, kontrak & escrow di SQLite Durable Object sungguhan.
 */
import { api, check, connect, devToken, run, stats, waitFor } from './lib.mjs';

let seq = 0;
function act(c, body) {
  const id = `mk_${run}_${++seq}_aaaa`;
  c.ws.send(JSON.stringify({ t: 'act', id, ...body }));
  return waitFor(c, (m) => m.t === 'result' && m.id === id);
}
const lastOf = (c, t) => c.msgs.filter((m) => m.t === t).at(-1);

async function main() {
  console.log('E2E Pasar & kontrak');
  const ta = await devToken(`ma${run}`);
  const tb = await devToken(`mb${run}`);
  const roomId = (await api('POST', '/api/rooms', ta, { name: `Pasar ${run}` })).data.roomId;
  const a = await connect((await api('POST', `/api/rooms/${roomId}/join`, ta, {})).data.wsUrl);
  const b = await connect((await api('POST', `/api/rooms/${roomId}/join`, tb, {})).data.wsUrl);
  await waitFor(a, (m) => m.t === 'world');
  const bWorld = await waitFor(b, (m) => m.t === 'world');

  a.ws.send(JSON.stringify({ t: 'market', open: true }));
  b.ws.send(JSON.stringify({ t: 'market', open: true }));
  const m0 = await waitFor(b, (m) => m.t === 'market');
  check(m0 && m0.listings.length === 0, 'panel pasar terbuka, etalase kosong (migrasi v5 berjalan)');

  check((await act(a, { a: 'buyGoods', item: 'kedelai', qty: 40 })).ok, 'alice membeli 40 kedelai (pasar NPC)');
  check((await act(a, { a: 'listGoods', item: 'kedelai', qty: 30, price: 100 })).code === 'bad_price', 'harga terlalu murah ditolak');
  check((await act(a, { a: 'listGoods', item: 'kedelai', qty: 30, price: 1500 })).ok, 'alice memasang 30 kedelai @Rp1.500');
  const seen = await waitFor(b, (m) => m.t === 'market' && m.listings.length === 1);
  check(seen && seen.listings[0].qty === 30 && seen.listings[0].sellerName.startsWith('ma'), 'budi melihat etalase alice secara langsung');
  const aBal = lastOf(a, 'wallet')?.balance;
  const id = seen.listings[0].id;
  check((await act(a, { a: 'buyListing', listing: id, qty: 1 })).code === 'own_listing', 'alice tidak bisa membeli barangnya sendiri');
  const buy = await act(b, { a: 'buyListing', listing: id, qty: 10 });
  check(buy.ok, 'budi membeli 10 kedelai dari alice');
  const bAfter = bWorld.wallet - 10 * 1500 - 10 * 20;
  check(Boolean(await waitFor(b, (m) => m.t === 'wallet' && m.balance === bAfter)), 'saldo budi berkurang harga + ongkir');
  const paid = await waitFor(a, (m) => m.t === 'wallet' && m.balance === aBal + 15000 - 750);
  check(Boolean(paid), 'alice langsung menerima Rp15.000 − komisi 5%');
  const ship = await waitFor(b, (m) => m.t === 'market' && m.shipments.length === 1 && m.listings[0]?.qty === 20);
  check(Boolean(ship), 'kiriman 10 kedelai tercatat untuk budi; etalase sisa 20');
  check(!a.msgs.some((m) => m.t === 'market' && m.shipments.length), 'kiriman budi tidak terlihat oleh alice');

  const off = await act(b, { a: 'offerContract', item: 'gabah', qtyPerDay: 5, price: 900, days: 2 });
  check(off.ok && Boolean(await waitFor(b, (m) => m.t === 'wallet' && m.balance === bAfter - (5 * 900 + 5 * 20) * 2)), 'budi membuat pesanan kontrak; escrow dipotong di depan');
  const open = await waitFor(a, (m) => m.t === 'market' && m.contracts.some((c) => c.status === 'open'));
  const cid = open.contracts.find((c) => c.status === 'open').id;
  check((await act(a, { a: 'acceptContract', contract: cid })).ok, 'alice mengambil kontrak');
  const active = await waitFor(b, (m) => m.t === 'market' && m.contracts.some((c) => c.id === cid && c.status === 'active'));
  check(Boolean(active), 'budi melihat kontraknya berjalan');
  const cancel = await act(b, { a: 'cancelContract', contract: cid });
  check(cancel.ok, 'budi membatalkan kontrak sebelum hari pengiriman');
  await new Promise((r) => setTimeout(r, 400));
  const back = lastOf(b, 'wallet')?.balance === bAfter;
  check(Boolean(back), 'seluruh escrow kembali ke budi');

  a.ws.close();
  b.ws.close();
  console.log(`\nSemua ${stats.passed} pemeriksaan lulus.`);
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
