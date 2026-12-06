import { describe, expect, it } from 'vitest';
import { msUntilNextSettle, stockDeltas } from '../../src/multiplayer/client/stallRefresh';
import { MS_PER_GAME_HOUR } from '../../src/multiplayer/shared/worldClock';

describe('Penyegaran papan Siap Dijual (perbaikan 6 Des)', () => {
  it('diminta tepat setelah jam game berikutnya selesai (skala 96: 1 jam game = 37,5 detik)', () => {
    expect(msUntilNextSettle(0, 96, 0)).toBe(37_500);
    expect(msUntilNextSettle(MS_PER_GAME_HOUR / 2, 96, 0)).toBe(18_750);
    expect(msUntilNextSettle(MS_PER_GAME_HOUR - 96, 96, 800)).toBe(801);
    // Tepat di batas jam → jam berikutnya; selalu minimal 0,5 detik.
    expect(msUntilNextSettle(5 * MS_PER_GAME_HOUR, 96, 0)).toBe(37_500);
    expect(msUntilNextSettle(MS_PER_GAME_HOUR - 1, 96, 0)).toBe(500);
  });

  it('menandai menu yang berubah: terjual (−) & dimasak (+); tampilan pertama tanpa tanda', () => {
    const a = new Map([['teh_hangat', 10], ['nasi_goreng', 4], ['es_teh', 0]]);
    expect(stockDeltas(null, a).size).toBe(0);
    const b = new Map([['teh_hangat', 7], ['nasi_goreng', 14], ['es_teh', 0], ['sate_ayam', 2]]);
    expect([...stockDeltas(a, b)]).toEqual([['teh_hangat', -3], ['nasi_goreng', 10], ['sate_ayam', 2]]);
  });
});
