/**
 * Membaca & memvalidasi konfigurasi Worker dari variabel lingkungan (wrangler.toml + secret).
 * Konfigurasi berbahaya ditolak di sini, misalnya mode login dev di produksi.
 */
import { MP_CONFIG } from '../../../src/multiplayer/shared/config';
import { clampScale } from '../../../src/multiplayer/shared/worldClock';

export interface RawEnv {
  ENVIRONMENT?: string;
  AUTH_MODE?: string;
  FIREBASE_PROJECT_ID?: string;
  ALLOWED_ORIGINS?: string;
  TICKET_SECRET?: string;
  DEV_AUTH_SECRET?: string;
  TIME_SCALE?: string;
  MAX_ACTIVE_ROOMS?: string;
  ADMIN_UIDS?: string;
  /** Jatah baris ditulis bot per room per hari (default 20000). */
  BOT_DAILY_WRITES?: string;
  /** Bot berhenti bila room sudah menulis sebanyak ini hari ini (default 60000). */
  ROOM_WRITE_GUARD?: string;
  /** Secret runner bot single player di VPS (≥ 32 karakter). Kosong = runner ditolak. */
  SP_BOT_SECRET?: string;
}

export interface ServerConfig {
  environment: 'development' | 'staging' | 'production';
  authMode: 'firebase' | 'dev';
  firebaseProjectId: string;
  allowedOrigins: string[];
  ticketSecret: string;
  devAuthSecret: string;
  timeScale: number;
  maxActiveRooms: number;
  adminUids: Set<string>;
  spBotSecret: string;
}

export class ConfigError extends Error {}

export function parseConfig(env: RawEnv): ServerConfig {
  const environment = (env.ENVIRONMENT ?? 'development').trim();
  if (environment !== 'development' && environment !== 'staging' && environment !== 'production') throw new ConfigError(`ENVIRONMENT tidak dikenal: ${environment}`);
  const authMode = (env.AUTH_MODE ?? 'firebase').trim();
  if (authMode !== 'firebase' && authMode !== 'dev') throw new ConfigError(`AUTH_MODE tidak dikenal: ${authMode}`);
  if (authMode === 'dev' && environment !== 'development') throw new ConfigError('AUTH_MODE=dev hanya boleh di ENVIRONMENT=development');
  const ticketSecret = env.TICKET_SECRET ?? '';
  if (ticketSecret.length < 32) throw new ConfigError('TICKET_SECRET wajib diisi (minimal 32 karakter) lewat secret / .dev.vars');
  const devAuthSecret = env.DEV_AUTH_SECRET ?? '';
  if (authMode === 'dev' && devAuthSecret.length < 16) throw new ConfigError('DEV_AUTH_SECRET wajib diisi untuk AUTH_MODE=dev');
  const firebaseProjectId = (env.FIREBASE_PROJECT_ID ?? '').trim();
  if (authMode === 'firebase' && !firebaseProjectId) throw new ConfigError('FIREBASE_PROJECT_ID wajib diisi');
  const maxActiveRooms = Number(env.MAX_ACTIVE_ROOMS ?? 10);
  return {
    environment,
    authMode,
    firebaseProjectId,
    allowedOrigins: (env.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    ticketSecret,
    devAuthSecret,
    timeScale: clampScale(Number(env.TIME_SCALE ?? MP_CONFIG.time.defaultScale)),
    maxActiveRooms: Number.isInteger(maxActiveRooms) && maxActiveRooms > 0 ? Math.min(maxActiveRooms, 1000) : 10,
    adminUids: new Set(
      (env.ADMIN_UIDS ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ),
    spBotSecret: (env.SP_BOT_SECRET ?? '').trim(),
  };
}
