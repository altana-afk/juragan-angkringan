/**
 * Menjalankan backend iklan: npm run ads:server
 *
 * Variabel lingkungan (lihat server/ads/.env.example):
 *   ADS_PORT (8787), ADS_HOST (127.0.0.1), ADS_DATA_DIR (server/ads/data)
 *   ADS_CORS_ORIGINS   daftar asal dipisah koma, mis. https://altana-afk.github.io
 *   ADS_SESSION_SECRET dan ADS_SECRET_KEY  rahasia acak ≥ 32 karakter (wajib)
 *   ADS_ADMIN_USER + ADS_ADMIN_PASSWORD_HASH   (buat hash: npm run ads:hash-password -- "<sandi>")
 *   ADS_VIEWER_USER + ADS_VIEWER_PASSWORD_HASH (opsional, akses baca saja)
 *   ADS_REQUIRE_HTTPS (true di produksi), ADS_TRUST_PROXY (true bila di belakang proxy TLS)
 */
import { join } from 'node:path';
import { createAdsApp } from './app.ts';
import type { Role } from './types.ts';

const env = process.env;
const root = join(import.meta.dirname, '..', '..');

function required(name: string): string {
  const v = env[name]?.trim();
  if (!v || v.length < 32) {
    console.error(`[iklan] ${name} wajib diisi (≥ 32 karakter acak). Contoh: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`);
    process.exit(1);
  }
  return v;
}

const users: { name: string; role: Role; passwordHash: string }[] = [];
if (env.ADS_ADMIN_USER && env.ADS_ADMIN_PASSWORD_HASH) users.push({ name: env.ADS_ADMIN_USER, role: 'admin', passwordHash: env.ADS_ADMIN_PASSWORD_HASH });
if (env.ADS_VIEWER_USER && env.ADS_VIEWER_PASSWORD_HASH) users.push({ name: env.ADS_VIEWER_USER, role: 'viewer', passwordHash: env.ADS_VIEWER_PASSWORD_HASH });
if (!users.length) console.warn('[iklan] belum ada pengguna admin (ADS_ADMIN_USER / ADS_ADMIN_PASSWORD_HASH): dashboard tidak bisa login.');

const app = createAdsApp({
  dataDir: env.ADS_DATA_DIR ?? join(root, 'server', 'ads', 'data'),
  mapsDir: join(root, 'src', 'data', 'maps'),
  slotsFile: join(root, 'src', 'data', 'adSlots.json'),
  demoDir: join(root, 'public', 'ads-demo'),
  adminDir: join(root, 'server', 'ads', 'dashboard-dist'),
  corsOrigins: (env.ADS_CORS_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  sessionSecret: required('ADS_SESSION_SECRET'),
  secretKey: required('ADS_SECRET_KEY'),
  users,
  requireHttps: env.ADS_REQUIRE_HTTPS === 'true',
  trustProxy: env.ADS_TRUST_PROXY === 'true',
});

const port = Number(env.ADS_PORT ?? 8787);
const host = env.ADS_HOST ?? '127.0.0.1';
app.server.listen(port, host, () => console.log(`[iklan] backend berjalan di http://${host}:${port} (provider aktif: ${app.store.data.settings.activeProvider})`));
for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => void app.close().then(() => process.exit(0)));
