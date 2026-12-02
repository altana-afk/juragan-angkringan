/**
 * Klien HTTP lobby Multiplayer. Semua permintaan membawa token login (Authorization: Bearer).
 * Server memverifikasi token itu — client tidak pernah mengirim userId sendiri.
 */
import type { ApiErrorCode, CreateRoomRequest, JoinRoomResponse, MeResponse, RoomListResponse } from '../shared/lobby';

/** Alamat server Multiplayer dari variabel build. Kosong = menu Multiplayer disembunyikan. */
export function mpApiBase(): string {
  return ((import.meta.env.VITE_MP_API_URL as string | undefined) ?? '').trim().replace(/\/+$/, '');
}

export function mpConfigured(): boolean {
  return mpApiBase().length > 0;
}

/**
 * Login dev (hanya `npm run dev` + VITE_MP_DEV_AUTH=1 + server AUTH_MODE=dev): `?mpdev=nama` di alamat.
 * Di build produksi `import.meta.env.DEV` = false sehingga jalur ini tidak pernah aktif.
 */
export function devLoginName(): string | null {
  if (!import.meta.env.DEV || import.meta.env.VITE_MP_DEV_AUTH !== '1') return null;
  const name = new URLSearchParams(window.location.search).get('mpdev');
  return name && /^[A-Za-z0-9_]{3,16}$/.test(name) ? name : null;
}

export class MpApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode | 'network',
    message: string,
  ) {
    super(message);
  }
}

export type TokenProvider = (forceRefresh?: boolean) => Promise<string | null>;

export class MpApi {
  constructor(
    private readonly base: string,
    private readonly token: TokenProvider,
  ) {}

  private async request<T>(method: 'GET' | 'POST', path: string, body?: unknown, retried = false): Promise<T> {
    const token = await this.token(retried);
    if (!token) throw new MpApiError(401, 'unauthorized', 'not signed in');
    let res: Response;
    try {
      res = await fetch(this.base + path, {
        method,
        headers: { Authorization: `Bearer ${token}`, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new MpApiError(0, 'network', 'network');
    }
    // Token Firebase kedaluwarsa (berlaku ±1 jam): minta yang baru sekali lalu ulangi.
    if (res.status === 401 && !retried) return this.request<T>(method, path, body, true);
    const data = (await res.json().catch(() => null)) as (T & { error?: ApiErrorCode; message?: string }) | null;
    if (!res.ok) throw new MpApiError(res.status, data?.error ?? 'server_error', data?.message ?? `HTTP ${res.status}`);
    return data as T;
  }

  me(): Promise<MeResponse> {
    return this.request('GET', '/api/me');
  }

  rooms(): Promise<RoomListResponse> {
    return this.request('GET', '/api/rooms');
  }

  createRoom(req: CreateRoomRequest): Promise<{ roomId: string }> {
    return this.request('POST', '/api/rooms', req);
  }

  join(roomId: string, password?: string): Promise<JoinRoomResponse> {
    return this.request('POST', `/api/rooms/${roomId}/join`, password ? { password } : {});
  }
}

/** Token dev dari server lokal (lihat devLoginName). */
export async function fetchDevToken(base: string, name: string): Promise<string> {
  const res = await fetch(`${base}/api/dev/token`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
  if (!res.ok) throw new MpApiError(res.status, 'unauthorized', 'dev token');
  return ((await res.json()) as { token: string }).token;
}
