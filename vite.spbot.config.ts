import { builtinModules } from 'node:module';
import { defineConfig } from 'vite';

/**
 * Build runner bot single player (docs/multiplayer/SP_BOT.md): `npm run spbot:build` → dist-sp-bot/main.js
 * (satu file ESM untuk Node ≥ 20, mesin game ikut dibundel). firebase-admin dipasang di VPS dari
 * tools/sp-bot/deploy/package.json, jadi tidak dibundel.
 */
export default defineConfig({
  publicDir: false,
  build: {
    ssr: 'tools/sp-bot/main.ts',
    outDir: 'dist-sp-bot',
    emptyOutDir: true,
    target: 'node20',
    minify: false,
    sourcemap: false,
    rollupOptions: {
      external: [...builtinModules, ...builtinModules.map((m) => `node:${m}`), /^firebase-admin(\/.*)?$/],
      output: { format: 'es', entryFileNames: 'main.js', codeSplitting: false },
    },
  },
  ssr: { noExternal: true, target: 'node' },
});
