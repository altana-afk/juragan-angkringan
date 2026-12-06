/** Helper bersama uji E2E Multiplayer (server lokal `npm run dev`). */
import http from 'node:http';

export const BASE = process.env.MP_BASE ?? 'http://localhost:8788';
export const STATE = new URL('../.e2e-state.json', import.meta.url);
export const run = Date.now().toString(36).slice(-5);
export const stats = { passed: 0 };

export function check(cond, label) {
  if (!cond) {
    console.error(`  ✗ ${label}`);
    process.exit(1);
  }
  stats.passed++;
  console.log(`  ✓ ${label}`);
}

export async function api(method, path, token, body) {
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

export async function devToken(name) {
  const r = await api('POST', '/api/dev/token', null, { name });
  if (r.status !== 200) throw new Error(`dev token ${name}: ${JSON.stringify(r.data)}`);
  return r.data.token;
}

/** Klien WebSocket kecil yang mengumpulkan pesan. */
export function connect(wsUrl) {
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

export function waitFor(client, pred, ms = 4000) {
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

export function waitClose(client, ms = 4000) {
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
export function upgradeStatus(wsUrl) {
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

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

