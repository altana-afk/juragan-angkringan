import { MOTION } from '../config/motionSettings';

/** Kedip lampu yang halus (gabungan dua gelombang sinus dengan fase acak per lampu). */
export function flickerFactor(light: { readonly flicker: number; readonly seed: number }, timeMs: number): number {
  if (light.flicker <= 0 || !MOTION.profile.flicker) return 1;
  const t = timeMs + light.seed * 997;
  const wave = 0.5 + 0.35 * Math.sin(t * 0.011 + light.seed) + 0.15 * Math.sin(t * 0.037 + light.seed * 3);
  return 1 - light.flicker * wave;
}
