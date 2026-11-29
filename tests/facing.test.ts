import { describe, expect, it } from 'vitest';
import { facingFromDelta, sheetFacing } from '../src/world/facing';

describe('arah hadap karakter isometrik', () => {
  it('jalan ke x+ (kanan-bawah layar) = se, ke y+ (kiri-bawah) = sw', () => {
    expect(facingFromDelta(1, 0)).toBe('se');
    expect(facingFromDelta(0, 1)).toBe('sw');
  });
  it('jalan ke x− (kiri-atas) = nw, ke y− (kanan-atas) = ne', () => {
    expect(facingFromDelta(-1, 0)).toBe('nw');
    expect(facingFromDelta(0, -1)).toBe('ne');
  });
  it('diam mempertahankan arah sebelumnya', () => {
    expect(facingFromDelta(0, 0, 'nw')).toBe('nw');
  });
  it('gerak lurus layar (dx = dy) mempertahankan kiri/kanan sebelumnya', () => {
    expect(facingFromDelta(1, 1, 'sw')).toBe('sw');
    expect(facingFromDelta(-1, -1, 'se')).toBe('ne');
  });
  it('sw & nw memakai gambar se & ne yang dicerminkan', () => {
    expect(sheetFacing('sw')).toEqual({ dir: 'se', flip: true });
    expect(sheetFacing('nw')).toEqual({ dir: 'ne', flip: true });
    expect(sheetFacing('ne')).toEqual({ dir: 'ne', flip: false });
  });
});
