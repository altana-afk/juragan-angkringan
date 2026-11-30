import { defineConfig } from 'vite';

/**
 * Dashboard admin iklan (Milestone 5).
 *   npm run admin:dev    → http://localhost:5181/admin/ (API diteruskan ke backend lokal :8787)
 *   npm run admin:build  → server/ads/dashboard-dist, dilayani backend di /admin/
 * Terpisah dari build game: tidak ada kode dashboard yang ikut ke pemain.
 */
export default defineConfig({
  root: 'server/ads/dashboard',
  base: '/admin/',
  publicDir: false,
  server: { host: 'localhost', port: 5181, proxy: { '/api': 'http://127.0.0.1:8787' } },
  build: {
    outDir: '../dashboard-dist',
    emptyOutDir: true,
    target: 'es2022',
    assetsInlineLimit: 0,
  },
});
