import type * as Phaser from 'phaser';

/**
 * Efek "muncul" untuk gelembung & ikon. Skala akhir = skala gambar saat ini (pixel art atlas tampil ½),
 * jadi gelembung tidak membesar dua kali lipat. Tanpa animasi di pengaturan "Kurangi gerak".
 */
export function popIn(scene: Phaser.Scene, targets: readonly Phaser.GameObjects.Image[], duration: number, animate = true): void {
  for (const t of targets) {
    const base = (t.getData('baseScale') as number | undefined) ?? t.scaleX;
    t.setData('baseScale', base);
    scene.tweens.killTweensOf(t);
    if (!animate) {
      t.setScale(base);
      continue;
    }
    t.setScale(base * 0.4);
    scene.tweens.add({ targets: t, scale: base, duration, ease: 'Back.easeOut' });
  }
}
