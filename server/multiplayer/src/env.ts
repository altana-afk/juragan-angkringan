/** Binding & variabel Worker (lihat wrangler.toml). */
import type { RawEnv } from './config';
import type { RoomDO } from './room/RoomDO';

export interface Env extends RawEnv {
  /** Database global D1. */
  DB: D1Database;
  /** Durable Object room. */
  ROOM: DurableObjectNamespace<RoomDO>;
  /** Secret ekspor pindah server (src/api/MigrationApi.ts). Kosong = /api/migrate/* nonaktif. */
  MIGRATION_SECRET?: string;
}
