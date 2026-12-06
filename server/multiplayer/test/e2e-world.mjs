#!/usr/bin/env node
/**
 * Uji E2E Dunia Produksi Bersama (M2) terhadap server lokal (`npm run dev`, AUTH_MODE=dev).
 * Dua klien WebSocket sungguhan (alice & budi) di room yang sama.
 *
 *   node test/e2e-world.mjs
 */
import { api, check, connect, devToken, run, sleep, stats, waitFor } from './lib.mjs';

let seq = 0;
function act(client, body, id = `e2e_${run}_${++seq}_aaaa`) {
  client.ws.send(JSON.stringify({ t: 'act', id, ...body }));
  return waitFor(client, (m) => m.t === 'result' && m.id === id && !m.__seen && (m.__seen = true));
}

async function main() {
  console.log('E2E Dunia Produksi Bersama');
  const ta = await devToken(`wa${run}`);
  const tb = await devToken(`wb${run}`);
  const created = await api('POST', '/api/rooms', ta, { name: `Dunia ${run}` });
  check(created.status === 201, 'room dibuat');
  const roomId = created.data.roomId;
  const ja = await api('POST', `/api/rooms/${roomId}/join`, ta, {});
  const jb = await api('POST', `/api/rooms/${roomId}/join`, tb, {});
  const a = await connect(ja.data.wsUrl);
  const b = await connect(jb.data.wsUrl);
  const wa = await waitFor(a, (m) => m.t === 'world');
  const wb = await waitFor(b, (m) => m.t === 'world');
  check(wa && wb && wa.plots.length === 40, 'kedua pemain menerima snapshot dunia (40 plot)');
  check(JSON.stringify(wa.plots) === JSON.stringify(wb.plots), 'peta & kepemilikan sama persis di kedua pemain');
  const CAP = wa.wallet;
  check(CAP > 0 && wb.wallet === CAP, `modal awal sama untuk semua (Rp${CAP})`);

  // Rebutan plot yang sama: kirim hampir bersamaan.
  const [ra, rb] = await Promise.all([act(a, { a: 'buyPlot', plot: 'L07' }), act(b, { a: 'buyPlot', plot: 'L07' })]);
  check([ra.ok, rb.ok].filter(Boolean).length === 1, 'dua pemain membeli plot sama bersamaan → hanya satu berhasil');
  const [winner, loser] = ra.ok ? [a, b] : [b, a];
  const winnerName = ra.ok ? `wa${run}` : `wb${run}`;
  check((ra.ok ? rb : ra).code === 'plot_taken', 'yang kalah mendapat kode plot_taken');
  const seen = await waitFor(loser, (m) => m.t === 'plot' && m.plot.id === 'L07');
  check(seen && seen.plot.ownerName === winnerName, 'pemain lain melihat pemilik baru plot L07');
  check(!loser.msgs.some((m) => m.t === 'wallet'), 'saldo pemenang tidak dikirim ke pemain lain');

  const notOwner = await act(loser, { a: 'build', plot: 'L07', type: 'peternakan_ayam' });
  check(notOwner.code === 'not_owner', 'tidak bisa membangun di plot milik orang lain');
  const idem = `idem_${run}_build_L07`;
  const built = await act(winner, { a: 'build', plot: 'L07', type: 'peternakan_ayam' }, idem);
  check(built.ok, 'pemilik membangun peternakan ayam');
  const bld = await waitFor(loser, (m) => m.t === 'building' && m.building.plotId === 'L07');
  check(bld && bld.building.type === 'peternakan_ayam', 'pemain lain melihat bangunan di plot yang sama');

  const wal1 = await waitFor(winner, (m) => m.t === 'wallet' && m.balance === CAP - 150000 - 300000);
  check(Boolean(wal1), 'saldo terpotong tepat (plot Rp150rb + bangun Rp300rb)');
  // Modal awal bisa diubah di worldConfig; batas 3 plot per pemain selalu berlaku (saldo kurang diuji di Vitest).
  check((await act(winner, { a: 'buyPlot', plot: 'G01' })).ok && (await act(winner, { a: 'buyPlot', plot: 'G02' })).ok, 'pemenang membeli plot ke-2 & ke-3');
  check((await act(winner, { a: 'buyPlot', plot: 'G03' })).code === 'plot_limit', 'plot ke-4 ditolak server (batas 3 plot)');

  // Putus, sambung lagi, kirim ulang aksi yang sama → tidak dobel.
  winner.ws.close(4000, 'leaving');
  await sleep(300);
  const tw = ra.ok ? ta : tb;
  const rejoin = await api('POST', `/api/rooms/${roomId}/join`, tw, {});
  const w2 = await connect(rejoin.data.wsUrl);
  const snap = await waitFor(w2, (m) => m.t === 'world');
  check(snap.buildings.some((x) => x.plotId === 'L07'), 'bangunan tetap ada setelah pemilik keluar & masuk lagi');
  const replay = await act(w2, { a: 'build', plot: 'L07', type: 'peternakan_ayam' }, idem);
  check(replay.ok && replay.replay === true, 'aksi yang dikirim ulang setelah reconnect dijawab ulang, tidak diproses lagi');
  const bal = await waitFor(w2, (m) => m.t === 'wallet');
  check(bal.balance === CAP - 450000 - 300000, `saldo tidak terpotong dua kali (Rp${bal.balance})`);

  const forged = await act(w2, { a: 'buyPlot', plot: 'Z99' });
  check(forged.code === 'bad_plot', 'plot palsu ditolak');
  w2.ws.send('{"t":"act","id":"abcdefgh12","a":"giveMoney","plot":"G01"}');
  check(Boolean(await waitFor(w2, (m) => m.t === 'error' && m.code === 'bad_message')), 'aksi tak dikenal ditolak');

  w2.ws.close(4000, 'leaving');
  loser.ws.close(4000, 'leaving');
  await sleep(200);
  console.log(`\nSemua ${stats.passed} pemeriksaan lulus.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
