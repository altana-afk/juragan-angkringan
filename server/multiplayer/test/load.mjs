#!/usr/bin/env node
/**
 * Uji beban Multiplayer (M10) terhadap server lokal (`npm run dev`, AUTH_MODE=dev) atau server dev Cloudflare
 * (MP_BASE=https://… — JANGAN ke produksi). Meniru satu room PENUH (25 pemain) yang bermain bersamaan:
 *
 *   - tiap pemain membuka angkringan (sesekali bergerak), memasak, beli bahan NPC, membuka pasar/peringkat
 *   - mengukur: waktu jawab aksi (p50/p95/maks), pesan diterima per pemain, aksi gagal tak terduga, koneksi putus
 *   - di akhir: semua pemain masuk lagi → dunia & angkringan tetap utuh
 *
 * Pakai:  node test/load.mjs [jumlahPemain=25] [detik=60]
 * Lulus bila: tidak ada koneksi putus, tidak ada error server, p95 jawaban aksi < 500 ms (lokal).
 */
import { BASE, api, check, connect, devToken, run, sleep, stats, waitFor } from './lib.mjs';

const PLAYERS = Math.max(2, Math.min(25, Number(process.argv[2] ?? 25)));
const SECONDS = Math.max(10, Number(process.argv[3] ?? 60));

let seq = 0;
const latencies = [];
let unexpected = 0;
const EXPECTED_FAIL = new Set(['insufficient_funds', 'storage_full', 'not_enough', 'rate_limited', 'locked', 'no_menu', 'bad_recipe']);

async function act(client, body) {
  const id = `ld_${run}_${++seq}_aaaa`;
  const t0 = performance.now();
  client.ws.send(JSON.stringify({ t: 'act', id, ...body }));
  const r = await waitFor(client, (m) => m.t === 'result' && m.id === id, 8000);
  if (!r) {
    unexpected++;
    return null;
  }
  latencies.push(performance.now() - t0);
  if (!r.ok && !EXPECTED_FAIL.has(r.code)) unexpected++;
  return r;
}

const pct = (arr, p) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
};

async function main() {
  console.log(`Uji beban Multiplayer → ${BASE} · ${PLAYERS} pemain · ${SECONDS} detik`);
  const health = await api('GET', '/api/health');
  check(health.status === 200, 'server sehat');

  const tokens = [];
  for (let i = 0; i < PLAYERS; i++) tokens.push(await devToken(`ld${i}${run}`));
  const created = await api('POST', '/api/rooms', tokens[0], { name: `Beban ${run}`, capacity: 25 });
  check(created.status === 201, 'room dibuat (kapasitas 25)');
  const roomId = created.data.roomId;

  const clients = [];
  for (const t of tokens) {
    const j = await api('POST', `/api/rooms/${roomId}/join`, t, {});
    if (j.status !== 200) {
      console.log('gagal gabung', j.status, j.data);
      continue;
    }
    clients.push(await connect(j.data.wsUrl));
  }
  check(clients.length === PLAYERS, `${PLAYERS} pemain tersambung`);
  const welcomes = await Promise.all(clients.map((c) => waitFor(c, (m) => m.t === 'welcome', 8000)));
  check(welcomes.every(Boolean), 'semua menerima welcome');
  const me = welcomes.map((w) => w.you);

  const until = Date.now() + SECONDS * 1000;
  const loops = clients.map(async (c, i) => {
    let x = 10 + (i % 5) * 4;
    let y = 10 + Math.floor(i / 5) * 4;
    let tick = 0;
    c.ws.send(JSON.stringify({ t: 'stall', uid: me[i] }));
    while (Date.now() < until && !c.closed) {
      tick++;
      // Client game saat ini tidak mengirim posisi (dunia produksi tanpa avatar); sesekali saja agar jalur `move` ikut teruji.
      if (tick % 8 === 0) {
        x = Math.max(1, Math.min(60, x + (Math.random() < 0.5 ? -1 : 1)));
        y = Math.max(1, Math.min(60, y + (Math.random() < 0.5 ? -1 : 1)));
        c.ws.send(JSON.stringify({ t: 'move', x, y }));
      }
      if (tick % 4 === 0) await act(c, { a: 'cook', recipe: 'es_teh', qty: 1 });
      if (tick % 6 === 0) await act(c, { a: 'buyGoods', item: 'kedelai', qty: 1 });
      if (tick % 10 === 0) c.ws.send(JSON.stringify({ t: 'rank' }));
      if (tick % 15 === 0) {
        c.ws.send(JSON.stringify({ t: 'market', open: true }));
        c.ws.send(JSON.stringify({ t: 'market', open: false }));
      }
      if (tick % 20 === 0) c.ws.send(JSON.stringify({ t: 'stall', uid: me[(i + 1) % me.length] }));
      await sleep(450 + Math.random() * 150);
    }
  });
  await Promise.all(loops);

  const dropped = clients.filter((c) => c.closed).length;
  const errors = clients.reduce((a, c) => a + c.msgs.filter((m) => m.t === 'error' && m.code !== 'rate_limited').length, 0);
  const msgs = clients.map((c) => c.msgs.length);
  const p50 = pct(latencies, 50);
  const p95 = pct(latencies, 95);
  console.log(
    `  aksi: ${latencies.length} · p50 ${p50.toFixed(0)} ms · p95 ${p95.toFixed(0)} ms · maks ${Math.max(0, ...latencies).toFixed(0)} ms` +
      ` · pesan/pemain rata-rata ${(msgs.reduce((a, b) => a + b, 0) / msgs.length).toFixed(0)}`,
  );
  check(dropped === 0, `tidak ada koneksi putus (${dropped})`);
  check(errors === 0, `tidak ada error server (${errors})`);
  check(unexpected === 0, `tidak ada aksi gagal tak terduga (${unexpected})`);
  check(p95 < 500, `p95 waktu jawab aksi < 500 ms (${p95.toFixed(0)} ms)`);

  // Pemulihan: semua keluar lalu masuk lagi → dunia & angkringan masing-masing kembali utuh.
  // (Saldo bisa berubah sedikit karena penjualan/sewa selama offline dihitung server saat masuk — itu benar.)
  for (const c of clients) c.ws.close();
  await sleep(500);
  let back = 0;
  for (let i = 0; i < tokens.length; i++) {
    const j = await api('POST', `/api/rooms/${roomId}/join`, tokens[i], {});
    const c = await connect(j.data.wsUrl);
    const w = await waitFor(c, (m) => m.t === 'world', 8000);
    c.ws.send(JSON.stringify({ t: 'stall', uid: me[i] }));
    const st = await waitFor(c, (m) => m.t === 'stall' && m.stall.ownerUid === me[i] && !!m.own, 8000);
    if (w && typeof w.wallet === 'number' && st && st.stall.menu.length > 0) back++;
    c.ws.close();
  }
  check(back === tokens.length, `masuk lagi: dunia & angkringan semua pemain utuh (${back}/${tokens.length})`);
  console.log(`\nSemua ${stats.passed} pemeriksaan lulus.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
