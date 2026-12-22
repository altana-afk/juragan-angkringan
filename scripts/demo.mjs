/**
 * Versi demo untuk peninjauan Midtrans (docs/premium/DEMO-MIDTRANS.md).
 *   npm run demo:build   → membuat dist-demo/ dan memeriksanya
 *   npm run demo:deploy  → build, lalu pasang server pembayaran SANDBOX dan situs demo ke Cloudflare
 * Game utama dan server pembayaran produksi tidak disentuh.
 */
import { execSync } from 'node:child_process';
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';

const SANDBOX = 'https://juragan-payments.itoram004.workers.dev';
const run = (cmd, cwd = '.') => execSync(cmd, { cwd, stdio: 'inherit' });
const stop = (msg) => {
  console.error(`\nBERHENTI: ${msg}`);
  process.exit(1);
};

const mode = process.argv[2];
if (mode !== 'build' && mode !== 'deploy') stop('pakai "build" atau "deploy".');

run('npx vite build --mode demo --outDir dist-demo --emptyOutDir');

const js = readdirSync('dist-demo/assets').filter((f) => f.endsWith('.js')).map((f) => readFileSync(`dist-demo/assets/${f}`, 'utf8')).join('\n');
if (!js.includes(SANDBOX)) stop('alamat server sandbox tidak ada di hasil build.');
if (js.includes('juragan-payments-prod')) stop('hasil build memuat alamat server PRODUKSI.');
if (!js.includes('DEMO · SANDBOX')) stop('penanda demo tidak ada di hasil build.');
if (!/AIza[\w-]{30,}/.test(js)) stop('konfigurasi Firebase kosong, login tidak akan jalan. Isi VITE_FIREBASE_* di .env.local.');
// Demo tidak perlu muncul di mesin pencari.
appendFileSync('dist-demo/_headers', '\n/*\n  X-Robots-Tag: noindex\n');
console.log('\nBuild demo siap di dist-demo/.');

if (mode === 'deploy') {
  if (!existsSync('server/payments/node_modules')) run('npm ci', 'server/payments');
  run('npm run deploy:sandbox', 'server/payments');
  run('npx wrangler deploy --config ../demo/wrangler.toml', 'server/payments');
  console.log('\nSelesai. Buka: https://juragan-demo.itoram004.workers.dev');
}
