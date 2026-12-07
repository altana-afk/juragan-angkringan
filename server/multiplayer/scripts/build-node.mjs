/**
 * Build server Node/VPS menjadi paket rilis mandiri (tidak perlu `npm install` di VPS):
 *
 *   dist-node/app/server.mjs           bundle esbuild (src/node/main.ts + kode bersama)
 *   dist-node/app/import.mjs           impor hasil ekspor Cloudflare (src/node/import.ts)
 *   dist-node/app/migrations/*.sql     migrasi database lobby
 *   dist-node/app/node_modules/        ws + better-sqlite3 (hanya lib + binary prebuilt Linux x64/arm64)
 *   dist-node/app/RELEASE              versi, commit git, waktu build
 *   dist-node/juragan-mp-<versi>.tar.gz  (kecuali --no-tar)
 *
 * Opsi: --no-tar (lewati arsip), --host (ikutkan binary sqlite untuk OS ini, untuk uji lokal).
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist-node');
const app = join(out, 'app');
const args = new Set(process.argv.slice(2));

rmSync(app, { recursive: true, force: true });
mkdirSync(app, { recursive: true });

await build({
  entryPoints: { server: join(root, 'src/node/main.ts'), import: join(root, 'src/node/import.ts') },
  outdir: app,
  outExtension: { '.js': '.mjs' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  external: ['better-sqlite3', 'ws'],
  sourcemap: 'linked',
  legalComments: 'none',
  logLevel: 'warning',
});

cpSync(join(root, 'migrations'), join(app, 'migrations'), { recursive: true });

// Dependensi runtime: ws (JS murni) + better-sqlite3 (binary N-API prebuilt, tanpa sumber C).
const nm = join(app, 'node_modules');
const pkgOf = (name) => JSON.parse(readFileSync(join(root, 'node_modules', name, 'package.json'), 'utf8'));
cpSync(join(root, 'node_modules/ws'), join(nm, 'ws'), { recursive: true });
const bs = join(nm, 'better-sqlite3');
for (const f of ['package.json', 'LICENSE', 'lib']) cpSync(join(root, 'node_modules/better-sqlite3', f), join(bs, f), { recursive: true });
const targets = ['linux-x64', 'linux-arm64'];
if (args.has('--host')) targets.push(`${process.platform}-${process.arch}`);
for (const t of new Set(targets)) {
  const src = join(root, 'node_modules/better-sqlite3/prebuilds', `${t}.node`);
  if (!existsSync(src)) throw new Error(`binary better-sqlite3 untuk ${t} tidak ada di node_modules`);
  cpSync(src, join(bs, 'prebuilds', `${t}.node`));
}

let commit = 'unknown';
let dirty = false;
try {
  commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root }).toString().trim();
  dirty = execFileSync('git', ['status', '--porcelain', '--', '.'], { cwd: root }).toString().trim().length > 0;
} catch {
  /* bukan repo git */
}
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '').replace('T', '-');
const version = `${stamp}-${commit}${dirty ? '-dirty' : ''}`;
writeFileSync(
  join(app, 'package.json'),
  JSON.stringify(
    {
      name: 'juragan-mp-server',
      private: true,
      type: 'module',
      version: '0.0.0',
      engines: { node: '>=22' },
      dependencies: { 'better-sqlite3': pkgOf('better-sqlite3').version, ws: pkgOf('ws').version },
    },
    null,
    2,
  ) + '\n',
);
writeFileSync(join(app, 'RELEASE'), `version=${version}\ncommit=${commit}\ndirty=${dirty}\nbuilt_at=${new Date().toISOString()}\n`);

if (!args.has('--no-tar')) {
  const name = `juragan-mp-${version}.tar.gz`;
  // tar bawaan Windows 10+ / Linux / macOS. Path relatif: GNU tar menganggap "D:\..." sebagai host remote.
  // Isi arsip berada di folder "app/".
  execFileSync('tar', ['-czf', name, 'app'], { cwd: out, stdio: 'inherit' });
  console.log(`rilis: ${join(out, name)}`);
} else {
  console.log(`build: ${app}`);
}
