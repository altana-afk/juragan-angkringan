/**
 * Validasi input & output backend. Setiap body JSON lewat skema kecil di sini; nilai di luar batas = 400.
 */
import type { GameAdSettings, Mime, ServerSettings } from './types.ts';

export class BadRequest extends Error {
  status = 400;
}

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;
export const BILLBOARD_ID = /^bb-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MIMES: Mime[] = ['image/png', 'image/jpeg', 'image/webp'];

export function obj(v: unknown, name = 'body'): Record<string, unknown> {
  if (!isRecord(v)) throw new BadRequest(`${name} harus objek JSON`);
  return v;
}

/** Tolak kunci yang tidak dikenal (mencegah field tersembunyi / salah ketik). */
export function onlyKeys(o: Record<string, unknown>, keys: string[], name = 'body'): void {
  for (const k of Object.keys(o)) if (!keys.includes(k)) throw new BadRequest(`${name}.${k} tidak dikenal`);
}

export function int(v: unknown, name: string, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) throw new BadRequest(`${name} harus bilangan bulat ${min}–${max}`);
  return v;
}

export function bool(v: unknown, name: string): boolean {
  if (typeof v !== 'boolean') throw new BadRequest(`${name} harus true/false`);
  return v;
}

export function str(v: unknown, name: string, max: number, pattern?: RegExp): string {
  if (typeof v !== 'string' || !v.trim() || v.length > max) throw new BadRequest(`${name} harus teks 1–${max} karakter`);
  if (pattern && !pattern.test(v)) throw new BadRequest(`${name} tidak valid`);
  return v.trim();
}

/** Perbarui pengaturan game sebagian; hanya kunci yang dikirim yang berubah. */
export function patchGameSettings(cur: GameAdSettings, raw: unknown): GameAdSettings {
  const o = obj(raw, 'game');
  onlyKeys(o, ['enabled', 'rotationSeconds', 'minRotationSeconds', 'cacheTtlSeconds', 'maxCreativeBytes', 'allowedMimes', 'timeoutMs', 'offlineFallback', 'refreshSeconds'], 'game');
  const n: GameAdSettings = { ...cur, allowedMimes: [...cur.allowedMimes] };
  if ('enabled' in o) n.enabled = bool(o.enabled, 'game.enabled');
  if ('rotationSeconds' in o) n.rotationSeconds = int(o.rotationSeconds, 'game.rotationSeconds', 10, 3600);
  if ('minRotationSeconds' in o) n.minRotationSeconds = int(o.minRotationSeconds, 'game.minRotationSeconds', 10, 3600);
  if ('cacheTtlSeconds' in o) n.cacheTtlSeconds = int(o.cacheTtlSeconds, 'game.cacheTtlSeconds', 60, 7 * 24 * 3600);
  if ('maxCreativeBytes' in o) n.maxCreativeBytes = int(o.maxCreativeBytes, 'game.maxCreativeBytes', 1024, 2 * 1024 * 1024);
  if ('timeoutMs' in o) n.timeoutMs = int(o.timeoutMs, 'game.timeoutMs', 1000, 20000);
  if ('offlineFallback' in o) n.offlineFallback = bool(o.offlineFallback, 'game.offlineFallback');
  if ('refreshSeconds' in o) n.refreshSeconds = int(o.refreshSeconds, 'game.refreshSeconds', 120, 24 * 3600);
  if ('allowedMimes' in o) {
    if (!Array.isArray(o.allowedMimes) || !o.allowedMimes.length) throw new BadRequest('game.allowedMimes harus array tidak kosong');
    n.allowedMimes = o.allowedMimes.map((m) => {
      if (!MIMES.includes(m as Mime)) throw new BadRequest(`MIME "${String(m)}" tidak diizinkan (hanya PNG, JPEG, WebP)`);
      return m as Mime;
    });
  }
  if (n.rotationSeconds < n.minRotationSeconds) throw new BadRequest('rotationSeconds tidak boleh lebih kecil dari minRotationSeconds');
  return n;
}

export function patchSettings(cur: ServerSettings, raw: unknown, providerIds: string[]): ServerSettings {
  const o = obj(raw);
  onlyKeys(o, ['game', 'activeProvider', 'logging', 'collectDiagnostics', 'requireConsent', 'retentionDays']);
  const n: ServerSettings = { ...cur };
  if ('game' in o) n.game = patchGameSettings(cur.game, o.game);
  if ('activeProvider' in o) {
    const p = str(o.activeProvider, 'activeProvider', 64, ID);
    if (!providerIds.includes(p)) throw new BadRequest(`provider "${p}" tidak ada`);
    n.activeProvider = p;
  }
  if ('logging' in o) n.logging = bool(o.logging, 'logging');
  if ('collectDiagnostics' in o) n.collectDiagnostics = bool(o.collectDiagnostics, 'collectDiagnostics');
  if ('requireConsent' in o) n.requireConsent = bool(o.requireConsent, 'requireConsent');
  if ('retentionDays' in o) n.retentionDays = int(o.retentionDays, 'retentionDays', 7, 400);
  return n;
}

/** Tanggal "YYYY-MM-DD" (UTC). */
export function day(t: number): string {
  return new Date(t).toISOString().slice(0, 10);
}

export function parseDay(v: unknown, name: string): string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(`${v}T00:00:00Z`))) throw new BadRequest(`${name} harus YYYY-MM-DD`);
  return v;
}
