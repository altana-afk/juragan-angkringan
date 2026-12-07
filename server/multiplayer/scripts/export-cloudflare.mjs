/**
 * Ekspor seluruh data server Multiplayer Cloudflare (D1 + database tiap room) ke satu file
 * untuk diimpor di VPS (`sudo juragan-mp-import <file>`). Hanya membaca; server Cloudflare tetap jalan.
 *
 * Syarat: Worker sudah memuat src/api/MigrationApi.ts dan secret MIGRATION_SECRET terpasang
 * (lihat docs/multiplayer/VPS_DEPLOYMENT.md, bagian "Pindahkan data").
 *
 *   $env:MIGRATION_SECRET='<secret>'; node scripts/export-cloudflare.mjs --url https://<worker>.workers.dev
 *   node scripts/export-cloudflare.mjs --url <url> --secret-file secret.txt --out ekspor.json.gz
 *
 * Hasil berisi hash password room, uid, dan username: simpan pribadi, hapus setelah impor.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};

const base = (opt('--url') ?? '').trim().replace(/\/+$/, '');
if (!/^https?:\/\/[^/]+$/.test(base)) {
  console.error('pemakaian: node scripts/export-cloudflare.mjs --url https://<worker>.workers.dev [--secret-file f] [--out f]');
  process.exit(2);
}
const secretFile = opt('--secret-file');
const secret = (secretFile ? readFileSync(secretFile, 'utf8') : (process.env.MIGRATION_SECRET ?? '')).trim();
if (secret.length < 32) {
  console.error('secret kosong/pendek: isi env MIGRATION_SECRET atau --secret-file (≥ 32 karakter, sama dengan secret Worker)');
  process.exit(2);
}
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '').replace('T', '-');
const out = opt('--out') ?? join(root, 'dist-node', `juragan-mp-export-${stamp}.json.gz`);

async function get(path, { allow404 = false } = {}) {
  for (let attempt = 1; ; attempt++) {
    let res;
    try {
      res = await fetch(base + path, { headers: { Authorization: `Bearer ${secret}` } });
    } catch (e) {
      if (attempt < 4) {
        await new Promise((r) => setTimeout(r, attempt * 1000));
        continue;
      }
      throw new Error(`${path}: ${e.message}`);
    }
    if (res.ok) return { status: res.status, data: await res.json() };
    if (res.status === 404 && allow404) return { status: 404, data: null };
    // Secret baru butuh waktu menyebar ke semua lokasi Cloudflare: 401 sesaat → coba lagi.
    if (res.status === 401 && attempt < 15) {
      await new Promise((r) => setTimeout(r, 4000));
      continue;
    }
    if (res.status >= 500 && attempt < 4) {
      await new Promise((r) => setTimeout(r, attempt * 1000));
      continue;
    }
    const text = (await res.text()).slice(0, 300);
    if (res.status === 401) throw new Error('secret ditolak (401) — harus sama dengan MIGRATION_SECRET di Worker');
    if (res.status === 404 && path === '/api/migrate/lobby') throw new Error('endpoint ekspor tidak aktif (404) — Worker belum di-deploy dengan MigrationApi atau MIGRATION_SECRET belum dipasang');
    throw new Error(`${path}: HTTP ${res.status} ${text}`);
  }
}

console.log(`ekspor dari ${base}`);
const info = (await get('/api/migrate/lobby')).data;
const lobby = { schema: info.schema, tables: {} };
for (const t of info.tables) {
  const rows = [];
  let columns = [];
  for (let offset = 0; ; ) {
    const page = (await get(`/api/migrate/lobby/table?name=${encodeURIComponent(t.name)}&offset=${offset}&limit=1000`)).data;
    if (page.columns.length) columns = page.columns;
    rows.push(...page.rows);
    offset += page.rows.length;
    if (page.done || page.rows.length === 0) break;
  }
  if (rows.length !== t.count) console.warn(`  peringatan: ${t.name} berubah selama ekspor (${t.count} → ${rows.length} baris)`);
  lobby.tables[t.name] = { columns, rows };
  console.log(`  lobby.${t.name}: ${rows.length}`);
}

const rooms = {};
const skipped = [];
let roomRows = 0;
for (const r of info.rooms) {
  const res = await get(`/api/migrate/rooms/${r.id}`, { allow404: true });
  if (res.status === 404) {
    skipped.push({ id: r.id, status: 404 });
    console.log(`  room ${r.id} (${r.status}): tidak ada data — dilewati`);
    continue;
  }
  rooms[r.id] = res.data;
  const n = Object.values(res.data.tables).reduce((s, td) => s + td.rows.length, 0);
  roomRows += n;
  console.log(`  room ${r.id} (${r.status}): ${n} baris${res.data.alarm ? ', alarm bot' : ''}`);
}

const bundle = { format: 'juragan-mp-export', version: 1, exportedAt: Date.now(), source: base, lobby, rooms, skipped };
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, gzipSync(JSON.stringify(bundle)), { mode: 0o600 });
console.log(`\nselesai: ${Object.keys(rooms).length} room (${roomRows} baris), ${skipped.length} dilewati`);
console.log(`file   : ${out}`);
console.log('berisi data pemain & hash password room — jangan dibagikan, hapus setelah impor.');
