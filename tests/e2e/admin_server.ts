/**
 * Backend iklan untuk uji dashboard (Milestone 5). Data DEMO di folder sementara, pengguna uji, dan riwayat 14 hari
 * yang dibuat lewat endpoint sungguhan (/api/ads/request & /api/ads/impression) dengan jam yang dimajukan per hari.
 *
 *   npm run admin:build
 *   node --experimental-strip-types tests/e2e/admin_server.ts [port=8799]
 *   python tests/e2e/admin_dashboard.py [http://127.0.0.1:8799]
 *
 * Pengguna: admin / sandi-admin-uji-123 · lihat / sandi-viewer-uji-123 (hanya untuk uji lokal).
 */
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAdsApp } from '../../server/ads/app.ts';
import { hashPassword } from '../../server/ads/security.ts';

const root = join(import.meta.dirname, '..', '..');
const port = Number(process.argv[2] ?? 8799);
const DAY = 86400_000;
let offset = -13 * DAY;

const app = createAdsApp({
  dataDir: mkdtempSync(join(tmpdir(), 'ads-admin-e2e-')),
  mapsDir: join(root, 'src/data/maps'),
  slotsFile: join(root, 'src/data/adSlots.json'),
  demoDir: join(root, 'public/ads-demo'),
  adminDir: join(root, 'server/ads/dashboard-dist'),
  corsOrigins: [],
  sessionSecret: randomBytes(32).toString('hex'),
  secretKey: randomBytes(32).toString('hex'),
  users: [
    { name: 'admin', role: 'admin', passwordHash: hashPassword('sandi-admin-uji-123') },
    { name: 'lihat', role: 'viewer', passwordHash: hashPassword('sandi-viewer-uji-123') },
  ],
  requireHttps: false,
  trustProxy: false,
  now: () => Date.now() + offset,
  log: () => undefined,
});

async function post(base: string, path: string, body: unknown): Promise<void> {
  const r = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${path} ${r.status} ${await r.text()}`);
}

app.server.listen(port, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;
  await app.ready;
  const maps = JSON.parse(readFileSync(join(root, 'src/data/maps/main-street.json'), 'utf8')) as { objects: { id?: string; ad?: unknown }[] };
  const ids = maps.objects.filter((o) => o.ad && o.id).map((o) => o.id as string);
  // 14 hari: jumlah pemain naik-turun supaya grafik punya bentuk; tiap hari jam dimajukan (batas laju terisi lagi).
  for (let d = 0; d < 14; d++) {
    offset = (d - 13) * DAY;
    const loads = 2 + ((d * 5) % 7);
    for (let i = 0; i < loads; i++) await post(base, '/api/ads/request', { mapId: 'main-street', billboardIds: ids });
    const at = Date.now() + offset;
    await post(base, '/api/ads/impression', {
      nonce: randomBytes(12).toString('hex'),
      sentAt: at,
      events: ids.flatMap((id, k) => [
        { kind: 'render', billboardId: id, mapId: 'main-street', creativeId: 'teh-ndeso', at: at - 1000 - k, offline: false, demo: false },
        { kind: 'visible', billboardId: id, mapId: 'main-street', creativeId: 'teh-ndeso', at: at - 500 - k, offline: false, demo: false },
      ]),
    });
    offset += 60_000;
  }
  offset = 0;
  console.log(`[uji-admin] siap di ${base}/admin/ (${ids.length} billboard main-street, 14 hari data DEMO)`);
});
for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => void app.close().then(() => process.exit(0)));
