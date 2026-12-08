/**
 * Entry server Multiplayer untuk VPS (Node.js + SQLite), pengganti Worker + Durable Object + D1.
 *
 * - Hanya mendengarkan di loopback (127.0.0.1); publik masuk lewat Nginx 443 (TLS, wss).
 * - Logika HTTP sama persis dengan versi Cloudflare (LobbyApi), room memakai RoomHost yang sama.
 * - Cron harian (hapus room arsip ≥ 7 hari) diganti timer 03:17 UTC.
 *
 * Konfigurasi lewat variabel lingkungan (lihat deploy/vps/env.example).
 */
import { createServer, STATUS_CODES, type IncomingMessage, type ServerResponse } from 'node:http';
import type { Duplex } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { readdirSync, statSync } from 'node:fs';
import type { AdminServerInfo } from '../../../../src/multiplayer/shared/admin';
import { WebSocketServer } from 'ws';
import { LobbyApi } from '../api/LobbyApi';
import { FirebaseVerifier } from '../auth/identity';
import { firestoreUsernameFetcher } from '../auth/username';
import { ConfigError, parseConfig } from '../config';
import { LobbyStore } from '../lobby/LobbyStore';
import { BotActivityManager, DEFAULT_GBAM_CONFIG } from '../bot/activity/manager';
import { BotActivityStore } from '../bot/activity/registry';
import { PendingUpgrade, RoomManager } from './rooms';
import { LobbyDb, openDb } from './sqlite';

const LOOPBACK = new Set(['127.0.0.1', '::1', 'localhost']);
/** Batas body HTTP di lapisan Node (LobbyApi memakai batas lebih kecil per rute). */
const MAX_BODY_BYTES = 1024 * 1024;
/** Ping protokol WebSocket untuk membuang koneksi mati (klien juga mengirim heartbeat tiap 25 detik). */
const PING_INTERVAL_MS = 30_000;

function fail(msg: string): never {
  console.error(msg);
  process.exit(1);
}

const env = process.env as Record<string, string | undefined>;
const host = (env.HOST ?? '127.0.0.1').trim();
if (!LOOPBACK.has(host)) fail(`HOST harus alamat loopback (127.0.0.1 / ::1), bukan "${host}". Akses publik lewat Nginx.`);
const port = Number(env.PORT ?? 8787);
if (!Number.isInteger(port) || port < 1 || port > 65535) fail(`PORT tidak valid: ${env.PORT}`);
const dataDir = env.DATA_DIR ?? join(process.cwd(), 'data');
const publicUrl = (env.PUBLIC_URL ?? '').trim().replace(/\/+$/, '');
if (publicUrl && !/^https?:\/\/[^/]+$/.test(publicUrl)) fail(`PUBLIC_URL harus berbentuk https://domain (tanpa path): ${publicUrl}`);
const migrationsDir = env.MIGRATIONS_DIR ?? fileURLToPath(new URL('./migrations/', import.meta.url));

let config;
try {
  config = parseConfig(env);
} catch (e) {
  if (e instanceof ConfigError) fail(`config_error: ${e.message}`);
  throw e;
}

const lobbyDb = new LobbyDb(openDb(join(dataDir, 'lobby.sqlite'), { foreignKeys: true }));
const applied = lobbyDb.migrate(migrationsDir);
if (applied.length) console.log('lobby_migrated', applied);

const startedAt = Date.now();
const backupDir = env.BACKUP_DIR ?? '/var/backups/juragan-mp';
const backupKeepDays = Number(env.BACKUP_KEEP_DAYS ?? 14) || 14;

/** Untuk panel admin: proses ini, plus arsip backup harian terbaru (dibuat juragan-mp-backup). */
function serverInfo(): AdminServerInfo {
  let backup: AdminServerInfo['backup'] = null;
  try {
    const files = readdirSync(backupDir).filter((f) => /^juragan-mp-.*\.tar\.gz$/.test(f));
    let latestAt: number | null = null;
    for (const f of files) {
      const t = statSync(join(backupDir, f)).mtimeMs;
      if (latestAt === null || t > latestAt) latestAt = t;
    }
    backup = { latestAt, count: files.length, keepDays: backupKeepDays };
  } catch {
    // Folder belum ada atau tidak terbaca (mis. dev lokal).
  }
  return { platform: 'vps', rewind: false, startedAt, runtime: `Node ${process.version}`, backup };
}

// Global Bot Activity Manager: satu scheduler pusat untuk semua bot (SP & MP). BOT_ACTIVITY_MANAGER=off → perilaku lama
// (jadwal per room), hanya untuk darurat; jangan dinyalakan/dimatikan bolak-balik tanpa restart.
const gbamEnabled = (env.BOT_ACTIVITY_MANAGER ?? 'on').trim().toLowerCase() !== 'off';
const envMs = (name: string, fallback: number, min: number) => {
  const v = Number(env[name]);
  return Number.isFinite(v) && v >= min ? v : fallback;
};
const gbamCfg = {
  tickMs: envMs('BOT_ACTIVITY_TICK_MS', DEFAULT_GBAM_CONFIG.tickMs, 10_000),
  maxBotsPerRoom: envMs('BOT_ACTIVITY_MAX_BOTS_PER_ROOM', DEFAULT_GBAM_CONFIG.maxBotsPerRoom, 1),
};
const activityStore = gbamEnabled ? new BotActivityStore(lobbyDb) : null;
const rooms = new RoomManager({ dataDir, lobby: lobbyDb, env, activity: activityStore ? { store: activityStore, leaseMs: DEFAULT_GBAM_CONFIG.mpLeaseMs } : null });
const botActivity = activityStore ? new BotActivityManager(activityStore, rooms.directory(), gbamCfg) : null;
const verifier = config.authMode === 'firebase' ? new FirebaseVerifier(config.firebaseProjectId) : null;
const api = new LobbyApi({
  config,
  store: new LobbyStore(lobbyDb),
  rooms: rooms.gateway(),
  verifyFirebase: (token) => {
    if (!verifier) throw new Error('verifier_missing');
    return verifier.verify(token);
  },
  fetchUsername: firestoreUsernameFetcher(config.firebaseProjectId),
  serverInfo,
  botActivity,
});

// ---------------------------------------------------------------------------
// Jembatan http.IncomingMessage ↔ Request/Response (Fetch API)
// ---------------------------------------------------------------------------

function originOf(req: IncomingMessage): string {
  if (publicUrl) return publicUrl;
  // Hanya Nginx lokal yang bisa menghubungi server ini, jadi header proxy-nya dipercaya.
  const proto = String(req.headers['x-forwarded-proto'] ?? 'http').split(',')[0]!.trim() === 'https' ? 'https' : 'http';
  const hostHeader = String(req.headers['x-forwarded-host'] ?? req.headers.host ?? `${host}:${port}`).split(',')[0]!.trim();
  return `${proto}://${hostHeader}`;
}

function toHeaders(req: IncomingMessage): Headers {
  const h = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) for (const x of v) h.append(k, x);
    else h.set(k, v);
  }
  return h;
}

class BodyTooLarge extends Error {}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const declared = Number(req.headers['content-length'] ?? 0);
  if (declared > MAX_BODY_BYTES) throw new BodyTooLarge();
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) throw new BodyTooLarge();
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}

async function toRequest(req: IncomingMessage, withBody: boolean): Promise<Request> {
  const method = req.method ?? 'GET';
  const init: RequestInit = { method, headers: toHeaders(req) };
  if (withBody && method !== 'GET' && method !== 'HEAD') {
    const body = await readBody(req);
    if (body.length) init.body = body;
  }
  return new Request(originOf(req) + (req.url ?? '/'), init);
}

async function writeResponse(res: ServerResponse, out: Response): Promise<void> {
  const headers: Record<string, string> = {};
  out.headers.forEach((v, k) => (headers[k] = v));
  const body = Buffer.from(await out.arrayBuffer());
  headers['content-length'] = String(body.length);
  res.writeHead(out.status, headers);
  res.end(body);
}

async function writeRaw(socket: Duplex, out: Response): Promise<void> {
  const body = Buffer.from(await out.arrayBuffer());
  const lines = [`HTTP/1.1 ${out.status} ${STATUS_CODES[out.status] ?? ''}`];
  out.headers.forEach((v, k) => {
    if (k !== 'content-length' && k !== 'connection') lines.push(`${k}: ${v}`);
  });
  lines.push(`content-length: ${body.length}`, 'connection: close', '', '');
  socket.end(Buffer.concat([Buffer.from(lines.join('\r\n')), body]));
}

function jsonError(status: number, error: string, message: string): Response {
  return Response.json({ error, message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

// ---------------------------------------------------------------------------
// Server
// ---------------------------------------------------------------------------

let stopping = false;

const server = createServer(async (req, res) => {
  if (stopping) {
    res.writeHead(503, { 'content-type': 'application/json', connection: 'close' }).end('{"error":"server_error","message":"Server sedang dimulai ulang."}');
    return;
  }
  try {
    let request: Request;
    try {
      request = await toRequest(req, true);
    } catch (e) {
      if (e instanceof BodyTooLarge) return void (await writeResponse(res, jsonError(413, 'payload_too_large', 'Data terlalu besar.')));
      throw e;
    }
    await writeResponse(res, await api.handle(request));
  } catch (e) {
    console.error('http_error', e);
    if (!res.headersSent) await writeResponse(res, jsonError(500, 'server_error', 'Terjadi kesalahan di server.')).catch(() => res.destroy());
    else res.destroy();
  }
});
server.headersTimeout = 15_000;
server.requestTimeout = 30_000;
server.keepAliveTimeout = 65_000;

const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024, perMessageDeflate: false });
const alive = new WeakMap<object, boolean>();

server.on('upgrade', async (req: IncomingMessage, socket: Duplex, head: Buffer) => {
  socket.on('error', () => socket.destroy());
  if (stopping) return void (await writeRaw(socket, jsonError(503, 'server_error', 'Server sedang dimulai ulang.')));
  try {
    const out = await api.handle(await toRequest(req, false));
    if (out instanceof PendingUpgrade) {
      wss.handleUpgrade(req, socket, head, (ws) => {
        alive.set(ws, true);
        ws.on('pong', () => alive.set(ws, true));
        out.complete(ws);
      });
      return;
    }
    await writeRaw(socket, out);
  } catch (e) {
    console.error('upgrade_error', e);
    await writeRaw(socket, jsonError(500, 'server_error', 'Terjadi kesalahan di server.')).catch(() => socket.destroy());
  }
});

const pinger = setInterval(() => {
  for (const ws of wss.clients) {
    if (!alive.get(ws)) {
      ws.terminate();
      continue;
    }
    alive.set(ws, false);
    ws.ping();
  }
}, PING_INTERVAL_MS);

// Pengganti Cron Trigger "17 3 * * *": hapus permanen room yang diarsipkan ≥ 7 hari.
let cronTimer: NodeJS.Timeout | null = null;
function scheduleCron(): void {
  const now = new Date();
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 3, 17, 0));
  if (next.getTime() <= now.getTime()) next.setUTCDate(next.getUTCDate() + 1);
  cronTimer = setTimeout(async () => {
    try {
      const r = await api.admin.purgeExpired('cron');
      if (r.purged.length) console.log('cron_purged', r.purged);
    } catch (e) {
      console.error('cron_failed', e);
    }
    scheduleCron();
  }, next.getTime() - now.getTime());
}

const boot = rooms.start();
scheduleCron();
// Rekonsiliasi registry ↔ room SEBELUM menerima koneksi: bot yang tercatat online tanpa lease sah (sisa crash)
// dibuat offline, lease tanpa sesi room dilepas. Setelah itu scheduler pusat berjalan.
const ready = botActivity
  ? botActivity
      .reconcile(Date.now())
      .then((r) => console.log('gbam_reconciled', r))
      .catch((e) => console.error('gbam_reconcile_failed', e))
      .finally(() => botActivity.start())
  : Promise.resolve();
void ready.then(() =>
  server.listen(port, host, () => {
    console.log('listening', { host, port, dataDir, environment: config.environment, authMode: config.authMode, roomsLoaded: boot.loaded, roomsWithAlarm: boot.withAlarm, botActivityManager: gbamEnabled });
  }),
);

async function shutdown(signal: string): Promise<void> {
  if (stopping) return;
  stopping = true;
  console.log('shutdown', signal, rooms.stats());
  clearInterval(pinger);
  botActivity?.stop();
  if (cronTimer) clearTimeout(cronTimer);
  server.close();
  const force = setTimeout(() => process.exit(1), 10_000);
  force.unref();
  try {
    await rooms.stop();
    lobbyDb.db.close();
  } catch (e) {
    console.error('shutdown_error', e);
  }
  // Beri waktu frame close WebSocket terkirim.
  setTimeout(() => process.exit(0), 200).unref();
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('unhandledRejection', (e) => console.error('unhandled_rejection', e));
