/**
 * CLI impor hasil ekspor Cloudflare ke database VPS (ikut dalam rilis sebagai import.mjs).
 * Biasanya dipanggil lewat `sudo juragan-mp-import <file>` (layanan dihentikan & di-backup dulu).
 *
 *   DATA_DIR=/var/lib/juragan-mp node import.mjs juragan-mp-export-*.json.gz [--replace]
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { importBundle } from './migrate';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
if (!file) {
  console.error('pemakaian: node import.mjs <juragan-mp-export-*.json.gz> [--replace]');
  process.exit(2);
}
const dataDir = process.env.DATA_DIR ?? join(process.cwd(), 'data');
const raw = readFileSync(file);
const text = raw[0] === 0x1f && raw[1] === 0x8b ? gunzipSync(raw).toString('utf8') : raw.toString('utf8');

try {
  const r = importBundle(JSON.parse(text), dataDir, {
    replace: args.includes('--replace'),
    migrationsDir: fileURLToPath(new URL('./migrations/', import.meta.url)),
  });
  console.log(`impor selesai → ${dataDir}`);
  console.log(`  lobby : ${r.lobbyRows} baris`);
  console.log(`  room  : ${r.rooms} room, ${r.roomRows} baris, ${r.alarms} alarm bot`);
  if (r.skipped.length) console.log(`  dilewati (tidak ada data di Cloudflare): ${r.skipped.map((s) => s.id).join(', ')}`);
  if (r.movedAside) console.log(`  data lama dipindah ke ${r.movedAside}`);
  for (const w of r.warnings) console.log(`  peringatan: ${w}`);
} catch (e) {
  console.error(`impor gagal: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}
