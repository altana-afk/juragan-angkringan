import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ WEBGL: 2 }));
vi.mock('../src/config/graphicsSettings', () => ({ GRAPHICS: { lowPower: false } }));

function fakeScene() {
  const removed: unknown[] = [];
  const g = new Proxy({}, { get: (_t, k) => (k === 'destroy' ? vi.fn() : () => g) });
  const cam = {
    zoom: 1, width: 800, height: 600, originX: 0.5, originY: 0.5,
    postFX: { addColorMatrix: () => ({ brightness() {}, saturate() {}, contrast() {}, hue() {} }), remove: (x: unknown) => removed.push(x) },
  };
  const scene = {
    cameras: { main: cam as unknown },
    add: { graphics: () => g, image: () => g },
    textures: { exists: () => true, addImage: () => undefined },
    sys: { isActive: () => true, game: { renderer: { type: 2 } } },
  };
  return { scene, cam, removed };
}

describe('SeasonFx (efek dunia tema season)', () => {
  it('bisa dibongkar setelah Phaser mematikan kamera (kembali ke menu / pindah lokasi)', async () => {
    const { setWorldSkin } = await import('../src/world/seasonSkin');
    const { SeasonFx } = await import('../src/world/SeasonFx');
    setWorldSkin({ grade: { brightness: -0.2 }, overlay: { color: '#000000', alpha: 0.2 }, particles: 'confetti' });
    const { scene, cam, removed } = fakeScene();
    const fx = new SeasonFx(scene as never);
    fx.update(16, cam as never);
    // Urutan Phaser saat SHUTDOWN: kamera dibongkar dulu, baru handler kita jalan.
    scene.cameras.main = undefined;
    expect(() => fx.destroy()).not.toThrow();
    expect(removed).toHaveLength(1);
    expect(() => fx.destroy()).not.toThrow();
    expect(() => fx.update(16, undefined)).not.toThrow();
    expect(() => fx.refresh()).not.toThrow();
    setWorldSkin(null);
  });
});
