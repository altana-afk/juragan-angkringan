import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// Tes server VPS butuh paket server (better-sqlite3, ws) di server/multiplayer/node_modules.
// CI hanya memasang paket root, jadi tes-tes itu dilewati di sana; jalankan `npm --prefix server/multiplayer install` untuk ikut menguji.
const serverDeps = existsSync('server/multiplayer/node_modules/better-sqlite3');

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['**/node_modules/**', ...(serverDeps ? [] : ['tests/multiplayer/node-server.test.ts', 'tests/multiplayer/bot-activity-node.test.ts'])],
    environment: 'node',
  },
});
