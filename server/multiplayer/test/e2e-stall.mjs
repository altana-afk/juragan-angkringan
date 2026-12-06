#!/usr/bin/env node
/**
 * Uji E2E Angkringan pribadi & kunjungan (M3) terhadap server lokal (`npm run dev`, AUTH_MODE=dev).
 *   node test/e2e-stall.mjs
 */
import { api, check, connect, devToken, run, sleep, stats, waitFor } from './lib.mjs';

let seq = 0;
function act(c, body) {
  const id = `st_${run}_${++seq}_aaaa`;
  c.ws.send(JSON.stringify({ t: 'act', id, ...body }));
  return waitFor(c, (m) => m.t === 'result' && m.id === id);
}
function view(c, uid) {
  const before = c.msgs.length;
  c.ws.send(JSON.stringify({ t: 'stall', uid }));
  return waitFor(c, (m) => m.t === 'stall' && c.msgs.indexOf(m) >= before && m.stall.ownerUid === uid);
}

async function main() {
  console.log('E2E Angkringan pribadi & kunjungan');
  const ta = await devToken(`sa${run}`);
  const tb = await devToken(`sb${run}`);
  const roomId = (await api('POST', '/api/rooms', ta, { name: `Angkringan ${run}` })).data.roomId;
  const a = await connect((await api('POST', `/api/rooms/${roomId}/join`, ta, {})).data.wsUrl);
  const b = await connect((await api('POST', `/api/rooms/${roomId}/join`, tb, {})).data.wsUrl);
  const wa = await waitFor(a, (m) => m.t === 'welcome');
  await waitFor(b, (m) => m.t === 'welcome');
  const ua = wa.you;

  const mine = await view(a, ua);
  check(mine && mine.own && mine.stall.location === 'main-street', 'pemilik membuka angkringannya sendiri (data privat ada)');
  const recipe = mine.stall.menu[0].recipe;
  const cooked = await act(a, { a: 'cook', recipe, qty: 5 });
  check(cooked.ok, `alice memasak 5 porsi ${recipe}`);
  const upd = await waitFor(a, (m) => m.t === 'stall' && m.own && m.own.stock.some((s) => s.recipe === recipe && s.qty === 5));
  check(Boolean(upd), 'stok porsi tampil untuk pemilik');

  const visit = await view(b, ua);
  check(visit && !visit.own && visit.stall.ownerName === `sa${run}`, 'budi mengunjungi angkringan alice (tanpa data privat)');
  check(visit.stall.menu.find((m) => m.recipe === recipe).available === true, 'pengunjung melihat menu tersedia');
  check(!JSON.stringify(visit).match(/revenue|balance|"qty"/), 'stok, pendapatan, dan saldo alice tidak bocor');

  // Pemilik mengubah harga → pengunjung yang sedang melihat menerima pembaruan tanpa meminta.
  const before = b.msgs.length;
  await act(a, { a: 'setPrice', recipe, price: visit.stall.menu.find((m) => m.recipe === recipe).price + 500 });
  const pushed = await waitFor(b, (m) => m.t === 'stall' && b.msgs.indexOf(m) >= before);
  check(pushed && !pushed.own, 'pengunjung menerima pembaruan harga secara langsung (tanpa polling)');

  // Pengunjung mencoba mengubah: aksi hanya berlaku untuk angkringannya sendiri.
  await act(b, { a: 'setPrice', recipe, price: null, owner: ua });
  const recheck = await view(a, ua);
  check(recheck.stall.menu.some((m) => m.recipe === recipe), 'aksi pengunjung tidak mengubah angkringan alice');

  // Pemilik offline → tetap bisa dikunjungi.
  a.ws.close(4000, 'leaving');
  await sleep(300);
  const offline = await view(b, ua);
  check(offline && offline.stall.ownerName === `sa${run}`, 'angkringan alice tetap bisa dikunjungi saat alice offline');

  // Kembali ke dunia: berhenti melihat; koneksi room tetap hidup.
  b.ws.send(JSON.stringify({ t: 'stall', uid: null }));
  b.ws.send(JSON.stringify({ t: 'ping', c: 1 }));
  check(Boolean(await waitFor(b, (m) => m.t === 'pong' && m.c === 1)), 'kembali ke dunia produksi tanpa memutus koneksi room');

  b.ws.close(4000, 'leaving');
  await sleep(200);
  console.log(`\nSemua ${stats.passed} pemeriksaan lulus.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
