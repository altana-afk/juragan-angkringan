import { MOTION } from '../config/motionSettings';
import { skinFlicker } from './seasonSkin';

/** Kedip lampu yang halus (gabungan dua gelombang sinus dengan fase acak per lampu). */
export function flickerFactor(light: { readonly flicker: number; readonly seed: number }, timeMs: number): number {
  // Tema season bisa membuat semua lampu berkedip (mis. tema horor).
  const strength = Math.max(light.flicker, skinFlicker());
  if (strength <= 0 || !MOTION.profile.flicker) return 1;
  const t = timeMs + light.seed * 997;
  const wave = 0.5 + 0.35 * Math.sin(t * 0.011 + light.seed) + 0.15 * Math.sin(t * 0.037 + light.seed * 3);
  // Kedip kuat: sesekali lampu nyaris padam sesaat.
  const drop = strength > 0.5 && Math.sin(t * 0.0023 + light.seed * 7) > 0.985 ? 0.75 : 0;
  return Math.max(0.05, 1 - strength * wave - drop);
}
