/**
 * Menulis ulang daftar tema (seasonThemes.ts) dan rencana hadiah (monthlySeasons.ts) dari data Studio,
 * dengan format rapi yang tetap enak disunting tangan. Komentar di atas daftar tetap dipertahankan.
 */
const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function key(k: string): string {
  if (/^\d+$/.test(k)) return k;
  return IDENT.test(k) ? k : `'${k.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

function str(v: string): string {
  return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
}

/** Nilai → teks TypeScript. `hexKeys` = kunci yang angkanya ditulis heksadesimal (warna 0xrrggbb). */
export function toTs(v: unknown, indent = 0, hexKeys: ReadonlySet<string> = new Set(['lightTint']), keyName = ''): string {
  const pad = '  '.repeat(indent);
  const inner = '  '.repeat(indent + 1);
  if (v === null || v === undefined) return 'undefined';
  if (typeof v === 'string') return str(v);
  if (typeof v === 'number') return hexKeys.has(keyName) && Number.isInteger(v) && v >= 0 ? `0x${v.toString(16).padStart(6, '0')}` : String(v);
  if (typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) {
    if (v.length === 0) return '[]';
    return `[\n${v.map((x) => `${inner}${toTs(x, indent + 1, hexKeys)},`).join('\n')}\n${pad}]`;
  }
  const entries = Object.entries(v as Record<string, unknown>).filter(([, x]) => x !== undefined && x !== null);
  if (entries.length === 0) return '{}';
  const oneLine = `{ ${entries.map(([k, x]) => `${key(k)}: ${toTs(x, 0, hexKeys, k)}`).join(', ')} }`;
  if (!oneLine.includes('\n') && oneLine.length + indent * 2 <= 110) return oneLine;
  return `{\n${entries.map(([k, x]) => `${inner}${key(k)}: ${toTs(x, indent + 1, hexKeys, k)},`).join('\n')}\n${pad}}`;
}

/** Ganti isi `export const NAME = <buka> ... <tutup>` dengan isi baru; teks di luar dipertahankan. */
export function replaceBlock(source: string, start: string, end: string, body: string): string {
  const i = source.indexOf(start);
  if (i < 0) throw new Error(`Penanda "${start}" tidak ditemukan`);
  const j = source.indexOf(end, i + start.length);
  if (j < 0) throw new Error(`Penanda "${end}" tidak ditemukan`);
  return source.slice(0, i) + start + body + source.slice(j);
}

export function themesFile(source: string, themes: readonly unknown[]): string {
  const body = '\n' + themes.map((t) => `  ${toTs(t, 1)},`).join('\n') + '\n';
  return replaceBlock(source, 'export const SEASON_THEMES = [', '] as const satisfies', body);
}

export function plansFile(source: string, plans: Readonly<Record<string, unknown>>): string {
  const ids = Object.keys(plans).map(Number).filter((n) => Number.isInteger(n) && n >= 1).sort((a, b) => a - b);
  const body = '\n' + ids.map((id) => `  ${id}: ${toTs(plans[String(id)], 1)},`).join('\n') + '\n';
  return replaceBlock(source, 'export const SEASON_PLANS: Readonly<Record<number, SeasonPlan>> = {', '\n};', body.replace(/\n$/, ''));
}
