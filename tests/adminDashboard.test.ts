/**
 * Milestone 5 — dashboard admin: kamus Inggris lengkap, format angka/tanggal, CSV aman, dan aturan teks.
 * (Alur klik di browser diuji tests/e2e/admin_dashboard.py.)
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EN } from '../server/ads/dashboard/src/en';
import { DASH, fmtDay, fmtInt, fmtMoney, fmtPct, isoDay, lastDays, toCsv } from '../server/ads/dashboard/src/format';

const SRC = join(__dirname, '..', 'server', 'ads', 'dashboard', 'src');

function sources(dir = SRC): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? sources(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : []));
}

/** Semua teks di dalam t('…') pada kode dashboard. */
function keys(): string[] {
  const out = new Set<string>();
  for (const f of sources()) {
    if (f.endsWith('en.ts')) continue;
    const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const m of code.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)) out.add(m[1]!.replace(/\\'/g, "'"));
  }
  return [...out];
}

describe('dashboard admin: bahasa', () => {
  it('setiap teks t(…) punya terjemahan Inggris', () => {
    const missing = keys().filter((k) => !(k in EN));
    expect(missing).toEqual([]);
  });

  it('placeholder {nama} sama di teks Indonesia dan Inggris', () => {
    for (const [id, en] of Object.entries(EN)) {
      const ph = (s: string): string[] => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
      expect(ph(en), id).toEqual(ph(id));
    }
  });

  it('tidak ada em dash di teks yang dilihat pengguna', () => {
    for (const [id, en] of Object.entries(EN)) {
      expect(id.includes('—'), id).toBe(false);
      expect(en.includes('—'), en).toBe(false);
    }
  });

  it('kode dashboard tidak memakai innerHTML (data server selalu lewat textContent)', () => {
    for (const f of sources()) expect(readFileSync(f, 'utf8'), f).not.toMatch(/\.innerHTML\s*=|insertAdjacentHTML/);
  });
});

describe('dashboard admin: format', () => {
  it('angka & persen; kosong ditampilkan sebagai tanda strip', () => {
    expect(fmtInt(1234567, 'id-ID')).toBe('1.234.567');
    expect(fmtInt(1234567, 'en-US')).toBe('1,234,567');
    expect(fmtPct(66.666, 'en-US')).toBe('66.7%');
    expect(fmtPct(null, 'id-ID')).toBe(DASH);
    expect(fmtMoney(null, 'USD', 'en-US')).toBe(DASH);
    expect(fmtMoney(1.5, 'USD', 'en-US')).toBe('$1.50');
  });

  it('rentang hari memakai UTC seperti backend', () => {
    const now = Date.parse('2026-11-30T23:30:00Z');
    expect(isoDay(now)).toBe('2026-11-30');
    expect(lastDays(7, now)).toEqual({ from: '2026-11-24', to: '2026-11-30' });
    expect(lastDays(1, now)).toEqual({ from: '2026-11-30', to: '2026-11-30' });
    expect(fmtDay('2026-11-30', 'en-US')).toBe('Nov 30');
  });

  it('CSV: kutip bila perlu dan sel berawalan = + - @ tidak dijalankan sebagai rumus', () => {
    const csv = toCsv(['Billboard', 'Permintaan'], [['=HYPERLINK("x")', 5], ['a,b', null], ['ok "kutip"', -3]]);
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('Billboard,Permintaan');
    expect(lines[1]).toBe(`"'=HYPERLINK(""x"")",5`);
    expect(lines[2]).toBe('"a,b",');
    expect(lines[3]).toBe('"ok ""kutip""",-3'); // angka negatif bukan teks → tidak diberi apostrof
  });
});
