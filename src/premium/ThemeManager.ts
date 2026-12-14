import { DEFAULT_THEME, themeById, type ThemeDef, type ThemeId } from '../config/premiumConfig';

/**
 * Menerapkan tema tampilan ke sistem tampilan yang sudah ada:
 * - antarmuka: variabel CSS di :root (warna panel, tepi, aksen, teks) + atribut data-theme untuk aturan khusus;
 * - dunia game: warna cahaya lampu & pendar (LightingSystem.setThemeTint), dibaca lewat `currentTheme()`.
 * Tema hanya bisa dipakai jika dimiliki (diperiksa PremiumService.setTheme & saat game dibuka).
 */

let current: ThemeDef = themeById(DEFAULT_THEME)!;
const applied = new Set<string>();

export function currentTheme(): ThemeDef {
  return current;
}

export function applyTheme(id: ThemeId): ThemeDef {
  const theme = themeById(id) ?? themeById(DEFAULT_THEME)!;
  current = theme;
  if (typeof document === 'undefined') return theme;
  const root = document.documentElement;
  for (const key of applied) root.style.removeProperty(key);
  applied.clear();
  for (const [key, value] of Object.entries(theme.css)) {
    root.style.setProperty(key, value);
    applied.add(key);
  }
  root.dataset.theme = theme.id;
  return theme;
}
