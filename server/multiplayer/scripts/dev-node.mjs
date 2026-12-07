/**
 * Jalankan server Node secara lokal (uji sebelum VPS): build lalu start di 127.0.0.1.
 *
 *   npm run dev:node                 → port 8789, data di .node-data/
 *   PORT=9000 npm run dev:node
 *
 * Nilai default meniru bagian [vars] teratas wrangler.toml (login dev, tanpa Firebase).
 * Secret dibaca dari .dev.vars (sama dengan `npm run dev`).
 */
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
execFileSync(process.execPath, [join(root, 'scripts/build-node.mjs'), '--no-tar', '--host'], { stdio: 'inherit' });

const vars = {};
const file = join(root, '.dev.vars');
if (existsSync(file)) {
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m) vars[m[1]] = m[2].replace(/^"(.*)"$/, '$1');
  }
}

const env = {
  ENVIRONMENT: 'development',
  AUTH_MODE: 'dev',
  FIREBASE_PROJECT_ID: 'juragan-angkringan',
  ALLOWED_ORIGINS: 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173,http://localhost:5182',
  TIME_SCALE: '96',
  MAX_ACTIVE_ROOMS: '10',
  PORT: '8789',
  DATA_DIR: join(root, '.node-data'),
  ...vars,
  ...process.env,
};

const child = spawn(process.execPath, ['--enable-source-maps', join(root, 'dist-node/app/server.mjs')], { env, stdio: 'inherit' });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
child.on('exit', (code) => process.exit(code ?? 0));
