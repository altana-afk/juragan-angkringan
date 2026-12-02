/**
 * Entry Cloudflare Worker untuk Multiplayer Juragan Angkringan.
 * Semua alamat di bawah /api/. Logika ada di LobbyApi (HTTP) dan RoomDO (WebSocket per room).
 */
import { LobbyApi, type RoomGateway } from './api/LobbyApi';
import { FirebaseVerifier } from './auth/identity';
import { firestoreUsernameFetcher } from './auth/username';
import { ConfigError, parseConfig, type ServerConfig } from './config';
import type { D1Like } from './db/types';
import type { Env } from './env';
import { LobbyStore } from './lobby/LobbyStore';

export { RoomDO } from './room/RoomDO';

let cached: { api: LobbyApi; env: Env } | null = null;
let verifier: FirebaseVerifier | null = null;

function gateway(env: Env): RoomGateway {
  const stub = (roomId: string) => env.ROOM.get(env.ROOM.idFromName(roomId));
  return {
    async init(roomId, info) {
      const res = await stub(roomId).fetch('https://room/init', { method: 'POST', body: JSON.stringify(info) });
      if (!res.ok) throw new Error(`room_init_${res.status}`);
    },
    async connect(roomId, req, who) {
      const headers = new Headers(req.headers);
      headers.set('X-MP-Uid', who.uid);
      headers.set('X-MP-Username', who.username);
      headers.set('X-MP-Nonce', who.nonce);
      return stub(roomId).fetch(new Request('https://room/connect', { headers }));
    },
    async registerMember(roomId, who) {
      const res = await stub(roomId).fetch('https://room/member', { method: 'POST', body: JSON.stringify(who) });
      if (!res.ok) throw new Error(`room_member_${res.status}`);
    },
    async usage(roomId) {
      return (await stub(roomId).fetch('https://room/usage')).json();
    },
  };
}

function build(env: Env): LobbyApi {
  if (cached && cached.env === env) return cached.api;
  const config: ServerConfig = parseConfig(env);
  if (config.authMode === 'firebase') verifier ??= new FirebaseVerifier(config.firebaseProjectId);
  const api = new LobbyApi({
    config,
    store: new LobbyStore(env.DB as unknown as D1Like),
    rooms: gateway(env),
    verifyFirebase: (token) => {
      if (!verifier) throw new Error('verifier_missing');
      return verifier.verify(token);
    },
    fetchUsername: firestoreUsernameFetcher(config.firebaseProjectId),
  });
  cached = { api, env };
  return api;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    let api: LobbyApi;
    try {
      api = build(env);
    } catch (e) {
      if (e instanceof ConfigError) {
        console.error('config_error', e.message);
        return Response.json({ error: 'server_error', message: 'Konfigurasi server belum lengkap.' }, { status: 500 });
      }
      throw e;
    }
    return api.handle(req);
  },
} satisfies ExportedHandler<Env>;
