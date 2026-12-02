#!/usr/bin/env node
/**
 * Uji E2E Multiplayer M1 terhadap server lokal (`npm run dev`, port 8788, AUTH_MODE=dev).
 *
 * Meniru dua perangkat (alice & budi) + beberapa pemain lain:
 *   login → buat room ber-password → gabung (password salah/benar) → WebSocket → saling melihat
 *   → bergerak → keluar → masuk lagi tanpa kehilangan data → room penuh → isolasi room
 *   → tiket tidak bisa dipakai ulang → satu akun satu koneksi → batas pesan.
 *
 * Pemakaian:
 *   node test/e2e-two-clients.mjs                 # alur lengkap, simpan state ke .e2e-state.json
 *   node test/e2e-two-clients.mjs --after-restart # setelah server di-restart: data room masih ada?
 */
import { readFileSync, writeFileSync } from 'node:fs';
import http from 'node:http';

const BASE = process.env.MP_BASE ?? 'http://localhost:8788';
const STATE = new URL('../.e2e-state.json', import.meta.url);
const run = Date.now().toString(36).slice(-5);
let passed = 0;

function check(cond, label) {
  if (!cond) {
    console.error(`  ✗ ${label}`);
    process.exit(1);
  }
  passed++;
  console.log(`  ✓ ${label}`);
}

async function api(method, path, token, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

async function devToken(name) {
  const r = await api('POST', '/api/dev/token', null, { name });
  if (r.status !== 200) throw new Error(`dev token ${name}: ${JSON.stringify(r.data)}`);
  return r.data.token;
}

/** Klien WebSocket kecil yang mengumpulkan pesan. */
function connect(wsUrl) {
  return new Promise((resolve) => {
    const ws = new WebSocket(wsUrl);
    const client = { ws, msgs: [], closed: null, waiters: [] };
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data);
      client.msgs.push(m);
      for (const w of [...client.waiters]) if (w.pred(m)) {
        client.waiters.splice(client.waiters.indexOf(w), 1);
        w.resolve(m);
      }
    });
    ws.addEventListener('close', (e) => {
      client.closed = { code: e.code, reason: e.reason };
      for (const w of client.waiters.splice(0)) w.resolve(null);
    });
    ws.addEventListener('open', () => resolve(client));
    ws.addEventListener('error', () => resolve(client));
  });
}

function waitFor(client, pred, ms = 4000) {
  const found = client.msgs.find(pred);
  if (found) return Promise.resolve(found);
  return new Promise((resolve) => {
    const w = { pred, resolve };
    client.waiters.push(w);
    setTimeout(() => {
      const i = client.waiters.indexOf(w);
      if (i >= 0) {
        client.waiters.splice(i, 1);
        resolve(null);
      }
    }, ms);
  });
}

function waitClose(client, ms = 4000) {
  if (client.closed) return Promise.resolve(client.closed);
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(client.closed), ms);
    client.ws.addEventListener('close', () => {
      clearTimeout(t);
      resolve(client.closed);
    });
  });
}

/** Coba upgrade WebSocket mentah dan kembalikan status HTTP (101 = diterima). */
function upgradeStatus(wsUrl) {
  return new Promise((resolve, reject) => {
    const u = new URL(wsUrl.replace(/^ws/, 'http'));
    const req = http.request({ host: u.hostname, port: u.port, path: u.pathname + u.search, headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==', 'Sec-WebSocket-Version': '13' } });
    req.on('response', (res) => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on('upgrade', (res, socket) => {
      socket.destroy();
      resolve(101);
    });
    req.on('error', reject);
    req.end();
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fullFlow() {
  console.log(`E2E Multiplayer M1 → ${BASE}`);
  const health = await api('GET', '/api/health');
  check(health.status === 200 && health.data.ok, 'server sehat (/api/health)');

  const names = { alice: `alice${run}`, budi: `budi${run}`, cici: `cici${run}`, dodi: `dodi${run}`, eko: `eko${run}` };
  const tok = {};
  for (const [k, v] of Object.entries(names)) tok[k] = await devToken(v);

  // --- Login wajib ---
  check((await api('GET', '/api/rooms')).status === 401, 'tanpa login ditolak (401)');
  check((await api('GET', '/api/rooms', 'token.palsu.sekali')).status === 401, 'token palsu ditolak (401)');

  // --- Buat room ---
  const bad = await api('POST', '/api/rooms', tok.alice, { name: 'x' });
  check(bad.status === 400, 'nama room terlalu pendek ditolak');
  const created = await api('POST', '/api/rooms', tok.alice, { name: `Kampung Uji ${run}`, password: 'rahasia1', capacity: 3 });
  check(created.status === 201 && typeof created.data.roomId === 'string', 'alice membuat room ber-password (kapasitas 3)');
  const roomA = created.data.roomId;

  const listB = await api('GET', '/api/rooms', tok.budi);
  const itemA = listB.data.rooms.find((r) => r.id === roomA);
  check(itemA && itemA.hasPassword && !itemA.isMember && itemA.memberCount === 1 && itemA.capacity === 3, 'budi melihat room di daftar (🔒, 1/3, belum anggota)');
  check(!('password_hash' in itemA) && !JSON.stringify(listB.data).includes('pbkdf2'), 'hash password tidak pernah dikirim ke client');

  // --- Gabung ---
  const wrong = await api('POST', `/api/rooms/${roomA}/join`, tok.budi, { password: 'salah' });
  check(wrong.status === 403 && wrong.data.error === 'wrong_password', 'password salah ditolak (403)');
  const joinB = await api('POST', `/api/rooms/${roomA}/join`, tok.budi, { password: 'rahasia1' });
  check(joinB.status === 200 && joinB.data.wsUrl.startsWith('ws'), 'budi bergabung dengan password benar');
  const joinA = await api('POST', `/api/rooms/${roomA}/join`, tok.alice, {});
  check(joinA.status === 200, 'pemilik masuk tanpa password (sudah anggota)');

  // --- WebSocket: saling melihat ---
  const a = await connect(joinA.data.wsUrl);
  const aWelcome = await waitFor(a, (m) => m.t === 'welcome');
  check(aWelcome && aWelcome.you === `dev_${names.alice.toLowerCase()}` && aWelcome.room.id === roomA, 'alice terhubung & menerima welcome');
  check(aWelcome.clock && aWelcome.clock.scale === 96 && typeof aWelcome.serverNow === 'number', 'welcome membawa jam dunia (skala 96) & jam server');

  const b = await connect(joinB.data.wsUrl);
  const bWelcome = await waitFor(b, (m) => m.t === 'welcome');
  check(bWelcome && bWelcome.firstVisit === true, 'budi terhubung (kunjungan pertama)');
  const aliceInB = bWelcome.players.find((p) => p.username === names.alice);
  check(aliceInB && aliceInB.online, 'budi melihat alice online');
  const budiOnline = await waitFor(a, (m) => m.t === 'player' && m.player.username === names.budi && m.player.online);
  check(Boolean(budiOnline), 'alice menerima kabar budi online (realtime)');

  // --- Gerak & ping ---
  b.ws.send(JSON.stringify({ t: 'move', x: 12.3, y: 20 }));
  const moved = await waitFor(a, (m) => m.t === 'player' && m.player.username === names.budi && m.player.x === 12.25);
  check(Boolean(moved), 'gerak budi tersinkron ke alice (dibulatkan 1/4 ubin)');
  const sentAt = Date.now();
  a.ws.send(JSON.stringify({ t: 'ping', c: sentAt }));
  const pong = await waitFor(a, (m) => m.t === 'pong' && m.c === sentAt);
  check(pong && Math.abs(pong.s - Date.now()) < 5000, 'ping/pong jam server');
  a.ws.send(JSON.stringify({ t: 'hb' }));
  const hb = await waitFor(a, (m) => m.t === 'hb_ok');
  check(Boolean(hb), 'heartbeat dijawab otomatis');
  a.ws.send('{"t":"setMoney","amount":999999}');
  const badMsg = await waitFor(a, (m) => m.t === 'error' && m.code === 'bad_message');
  check(Boolean(badMsg), 'pesan tak dikenal (mis. ubah saldo) ditolak');

  // --- Keluar & masuk lagi ---
  b.ws.close(4000, 'leaving');
  const budiOff = await waitFor(a, (m) => m.t === 'player' && m.player.username === names.budi && !m.player.online);
  check(Boolean(budiOff), 'alice melihat budi offline setelah keluar');
  const rejoin = await api('POST', `/api/rooms/${roomA}/join`, tok.budi, {});
  check(rejoin.status === 200, 'budi masuk lagi tanpa password (keanggotaan tersimpan)');
  const b2 = await connect(rejoin.data.wsUrl);
  const b2Welcome = await waitFor(b2, (m) => m.t === 'welcome');
  const meAgain = b2Welcome.players.find((p) => p.username === names.budi);
  const meBefore = bWelcome.players.find((p) => p.username === names.budi);
  check(b2Welcome.firstVisit === false && meAgain.joinedAt === meBefore.joinedAt, 'data budi tetap (tanggal bergabung sama)');
  check(meAgain.x === 12.25 && meAgain.y === 20, 'posisi terakhir budi tersimpan');

  // --- Tiket sekali pakai ---
  check((await upgradeStatus(rejoin.data.wsUrl)) === 403, 'tiket yang sama tidak bisa dipakai dua kali (403)');

  // --- Satu akun satu koneksi ---
  const again = await api('POST', `/api/rooms/${roomA}/join`, tok.budi, {});
  const b3 = await connect(again.data.wsUrl);
  await waitFor(b3, (m) => m.t === 'welcome');
  const replacedMsg = await waitFor(b2, (m) => m.t === 'error' && m.code === 'replaced');
  check(Boolean(replacedMsg), 'koneksi lama akun yang sama diberi tahu "digantikan"');
  b2.ws.send(JSON.stringify({ t: 'ping', c: 1 }));
  const replacedClose = await waitClose(b2);
  check(Boolean(replacedClose), 'koneksi lama tidak bisa dipakai lagi (ditutup server)');

  // --- Kapasitas ---
  const joinC = await api('POST', `/api/rooms/${roomA}/join`, tok.cici, { password: 'rahasia1' });
  check(joinC.status === 200, 'cici bergabung (3/3)');
  const joinD = await api('POST', `/api/rooms/${roomA}/join`, tok.dodi, { password: 'rahasia1' });
  check(joinD.status === 409 && joinD.data.error === 'room_full', 'dodi ditolak: room penuh (409)');

  // --- Penguncian password ---
  for (let i = 0; i < 5; i++) await api('POST', `/api/rooms/${roomA}/join`, tok.eko, { password: `salah${i}` });
  const locked = await api('POST', `/api/rooms/${roomA}/join`, tok.eko, { password: 'rahasia1' });
  check(locked.status === 429 && locked.data.error === 'locked_out', 'setelah 5 password salah akun dikunci sementara');

  // --- Isolasi room ---
  const createdB = await api('POST', '/api/rooms', tok.dodi, { name: `Room Lain ${run}` });
  check(createdB.status === 201, 'dodi membuat room kedua (tanpa password) ' + JSON.stringify(createdB.data));
  const roomB = createdB.data.roomId;
  const forged = again.data.wsUrl.replace(`/rooms/${roomA}/`, `/rooms/${roomB}/`);
  check((await upgradeStatus(forged)) === 401, 'tiket room A tidak bisa membuka room B');
  const listAfter = await api('GET', '/api/rooms', tok.budi);
  const bItem = listAfter.data.rooms.find((r) => r.id === roomB);
  check(bItem && !bItem.isMember && bItem.memberCount === 1, 'room B terpisah (budi bukan anggota, 1 pemain)');

  // --- Daftar room menampilkan jumlah online ---
  await sleep(300);
  const listOnline = await api('GET', '/api/rooms', tok.alice);
  const online = listOnline.data.rooms.find((r) => r.id === roomA).onlineCount;
  check(online === 2, `jumlah online di daftar room = 2 (alice & budi), dapat ${online}`);

  // --- Batas pesan ---
  for (let i = 0; i < 40; i++) a.ws.send(JSON.stringify({ t: 'status', status: i % 2 ? 'market' : 'stall' }));
  const limited = await waitFor(a, (m) => m.t === 'error' && m.code === 'rate_limited');
  check(Boolean(limited), 'banjir pesan dibatasi (rate_limited)');
  const kicked = await waitClose(a);
  check(kicked && kicked.code === 4008, 'pengirim banjir pesan berulang diputus (4008)');

  const me = await api('GET', '/api/me', tok.budi);
  check(me.data.lastRoomId === roomA && me.data.rooms.includes(roomA), 'profil budi mengingat room terakhir');

  b3.ws.close(4000, 'leaving');
  await sleep(300);
  writeFileSync(STATE, JSON.stringify({ roomA, budi: names.budi, joinedAt: meBefore.joinedAt }));
  console.log(`\nSemua ${passed} pemeriksaan lulus.`);
}

async function afterRestart() {
  console.log(`E2E setelah restart server → ${BASE}`);
  const st = JSON.parse(readFileSync(STATE, 'utf8'));
  const tok = await devToken(st.budi);
  const list = await api('GET', '/api/rooms', tok);
  const item = list.data.rooms.find((r) => r.id === st.roomA);
  check(item && item.isMember && item.memberCount === 3, 'room masih ada setelah restart (3 anggota)');
  check(item.onlineCount === 0, 'semua offline tercatat 0 online');
  const join = await api('POST', `/api/rooms/${st.roomA}/join`, tok, {});
  const c = await connect(join.data.wsUrl);
  const w = await waitFor(c, (m) => m.t === 'welcome');
  const me = w.players.find((p) => p.username === st.budi);
  check(me && me.joinedAt === st.joinedAt && me.x === 12.25, 'data pemain pulih setelah restart (tanggal gabung & posisi)');
  check(w.players.length === 3, 'daftar pemain room lengkap (3)');
  c.ws.close(4000, 'leaving');
  await sleep(200);
  console.log(`\nSemua ${passed} pemeriksaan lulus.`);
}

(process.argv.includes('--after-restart') ? afterRestart() : fullFlow()).catch((e) => {
  console.error(e);
  process.exit(1);
});
