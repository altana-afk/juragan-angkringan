import { defineConfig } from 'vitest/config';

/** Hanya untuk simulasi ekonomi Monthly Pass (bukan bagian `npm test`). */
export default defineConfig({
  test: { include: ['tools/monthly-pass-sim/*.sim.ts'], environment: 'node', root: '../../' },
});
