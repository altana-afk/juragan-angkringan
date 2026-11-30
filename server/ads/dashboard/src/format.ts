/** Format angka, tanggal, rentang, dan CSV. Fungsi murni (diuji di tests/adminDashboard.test.ts). */

export const DASH = '–';

export function fmtInt(v: number | null | undefined, loc: string): string {
  return typeof v === 'number' && Number.isFinite(v) ? new Intl.NumberFormat(loc, { maximumFractionDigits: 0 }).format(v) : DASH;
}

export function fmtPct(v: number | null | undefined, loc: string): string {
  return typeof v === 'number' && Number.isFinite(v) ? `${new Intl.NumberFormat(loc, { maximumFractionDigits: 1 }).format(v)}%` : DASH;
}

export function fmtMoney(v: number | null | undefined, currency: string, loc: string): string {
  if (typeof v !== 'number' || !Number.isFinite(v)) return DASH;
  try {
    return new Intl.NumberFormat(loc, { style: 'currency', currency, maximumFractionDigits: 2 }).format(v);
  } catch {
    return `${v.toFixed(2)} ${currency}`;
  }
}

export function fmtBytes(v: number, loc: string): string {
  if (v < 1024) return `${fmtInt(v, loc)} B`;
  return `${new Intl.NumberFormat(loc, { maximumFractionDigits: 1 }).format(v / 1024)} KB`;
}

/** Waktu (ms) → "30 Nov 2026 17.10". */
export function fmtDateTime(ms: number, loc: string): string {
  return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(ms);
}

/** "2026-11-30" (UTC, sama dengan backend) → "30 Nov". */
export function fmtDay(day: string, loc: string, withYear = false): string {
  const ms = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(ms)) return day;
  return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(ms);
}

/** Tanggal UTC "YYYY-MM-DD". */
export function isoDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** n hari terakhir termasuk hari ini (UTC, seperti backend). */
export function lastDays(n: number, nowMs: number): { from: string; to: string } {
  return { from: isoDay(nowMs - (n - 1) * 86400_000), to: isoDay(nowMs) };
}

/**
 * CSV yang aman dibuka di Excel/Sheets: kutip bila perlu, dan sel yang diawali = + - @ diberi apostrof
 * agar tidak dijalankan sebagai rumus (CSV injection).
 */
export function toCsv(header: string[], rows: (string | number | null)[][]): string {
  const cell = (v: string | number | null): string => {
    if (v === null) return '';
    let s = String(v);
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}
