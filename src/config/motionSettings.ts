/**
 * Pengaturan Animasi (0.23.0): Normal / Minimal / Kurangi gerak. Bawaan mengikuti `prefers-reduced-motion`
 * perangkat. Disimpan per perangkat di LocalStorage (tidak masuk save). Animasi gameplay (pelanggan berjalan,
 * melayani) tetap berjalan; yang dikurangi hanya gerak hiasan.
 */
export type MotionMode = 'auto' | 'normal' | 'minimal' | 'kurangi';

export interface MotionProfile {
  /** Pengali jumlah partikel hiasan (asap, hujan, kilau). */
  readonly particles: number;
  /** Lampu berkedip. */
  readonly flicker: boolean;
  /** Gelembung naik-turun. */
  readonly bob: boolean;
  /** Kamera bergeser dengan animasi (false = langsung pindah). */
  readonly cameraTween: boolean;
  /** Penjual & kucing lebih tenang (jarang jalan santai). */
  readonly calmLife: boolean;
}

const KEY = 'juragan-angkringan:motion';

export const MOTION_PROFILES: Readonly<Record<Exclude<MotionMode, 'auto'>, MotionProfile>> = {
  normal: { particles: 1, flicker: true, bob: true, cameraTween: true, calmLife: false },
  minimal: { particles: 0.5, flicker: true, bob: false, cameraTween: true, calmLife: false },
  kurangi: { particles: 0.25, flicker: false, bob: false, cameraTween: false, calmLife: true },
};

export function parseMotion(raw: string | null): MotionMode {
  return raw === 'normal' || raw === 'minimal' || raw === 'kurangi' || raw === 'auto' ? raw : 'auto';
}

/** Mode yang berlaku: 'auto' mengikuti pengaturan "kurangi gerak" di perangkat. */
export function resolveMotion(mode: MotionMode, prefersReduced: boolean): Exclude<MotionMode, 'auto'> {
  if (mode !== 'auto') return mode;
  return prefersReduced ? 'kurangi' : 'normal';
}

function systemPrefersReduced(): boolean {
  try {
    return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

export const MOTION = {
  mode: 'auto' as MotionMode,
  active: 'normal' as Exclude<MotionMode, 'auto'>,
  get profile(): MotionProfile {
    return MOTION_PROFILES[this.active];
  },
  init(): void {
    try {
      this.mode = parseMotion(globalThis.localStorage?.getItem(KEY) ?? null);
    } catch {
      this.mode = 'auto';
    }
    this.apply();
  },
  set(mode: MotionMode): void {
    this.mode = mode;
    try {
      globalThis.localStorage?.setItem(KEY, mode);
    } catch {
      /* abaikan */
    }
    this.apply();
  },
  apply(): void {
    this.active = resolveMotion(this.mode, systemPrefersReduced());
    // Kelas di <html> supaya CSS bisa mematikan transisi hiasan (selain media query perangkat).
    globalThis.document?.documentElement.classList.toggle('reduce-motion', this.active === 'kurangi');
  },
};
