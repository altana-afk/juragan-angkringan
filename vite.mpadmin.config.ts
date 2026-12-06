import { resolve } from 'node:path';
import { defineConfig } from 'vite';

/**
 * Panel Admin Multiplayer (docs/multiplayer/ADMIN.md).
 *   npm run mp:admin        → http://localhost:5182/ (memakai .env / .env.local: VITE_MP_API_URL, VITE_FIREBASE_*)
 *   npm run mp:admin:build  → dist-mp-admin/
 * Terpisah dari build game: tidak ada kode admin yang ikut ke pemain. Hak admin ditentukan server (ADMIN_UIDS).
 */
export default defineConfig({
  root: 'tools/mp-admin',
  envDir: resolve(__dirname),
  base: './',
  publicDir: false,
  server: { host: 'localhost', port: 5182 },
  build: {
    outDir: resolve(__dirname, 'dist-mp-admin'),
    emptyOutDir: true,
    target: 'es2022',
  },
});
