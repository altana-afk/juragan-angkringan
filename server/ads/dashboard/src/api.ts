/**
 * Klien API admin. Token sesi disimpan di sessionStorage (hilang saat tab ditutup) dan dikirim sebagai Bearer.
 * Respons 401 = sesi habis → sesi dihapus dan event `admin:session-ended` dipancarkan.
 */
import type { Role } from './types';

export interface Session {
  token: string;
  role: Role;
  user: string;
  expiresAt: number;
}

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const KEY = 'ja_admin_session';
const TIMEOUT_MS = 15_000;

export function getSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (typeof s.token !== 'string' || (s.role !== 'admin' && s.role !== 'viewer') || s.expiresAt <= Date.now()) {
      sessionStorage.removeItem(KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* abaikan */
  }
}

async function request<T>(method: string, path: string, body: unknown, token: string | null): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      signal: ctrl.signal,
      credentials: 'same-origin',
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'network');
  } finally {
    clearTimeout(timer);
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* bukan JSON */
  }
  if (!res.ok) {
    const msg = data && typeof data === 'object' && 'error' in data ? String((data as { error: unknown }).error) : `HTTP ${res.status}`;
    throw new ApiError(res.status, msg);
  }
  return data as T;
}

export async function login(username: string, password: string): Promise<Session> {
  const r = await request<{ token: string; role: Role; expiresAt: number }>('POST', '/api/admin/login', { username, password }, null);
  const s: Session = { token: r.token, role: r.role, user: username, expiresAt: r.expiresAt };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* tetap bisa dipakai selama halaman terbuka */
  }
  return s;
}

let memory: Session | null = null;

/** Panggil API admin dengan sesi aktif. */
export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const s = getSession() ?? memory;
  if (!s) {
    window.dispatchEvent(new Event('admin:session-ended'));
    throw new ApiError(401, 'perlu login');
  }
  try {
    return await request<T>(method, path, body, s.token);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      clearSession();
      memory = null;
      window.dispatchEvent(new Event('admin:session-ended'));
    }
    throw e;
  }
}

/** Sesi cadangan di memori bila sessionStorage diblokir. */
export function rememberInMemory(s: Session | null): void {
  memory = s;
}
