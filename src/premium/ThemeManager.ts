import { DEFAULT_THEME, themeById, type ThemeDef, type ThemeId } from '../config/premiumConfig';
import { assetUrl, setWorldSkin } from '../world/seasonSkin';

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
  return applyThemeDef(themeById(id) ?? themeById(DEFAULT_THEME)!);
}

/** Terapkan definisi tema langsung (dipakai juga pratinjau Studio Tema Season saat pengembangan). */
export function applyThemeDef(theme: ThemeDef): ThemeDef {
  current = theme;
  setWorldSkin(theme.world);
  if (typeof document === 'undefined') return theme;
  const root = document.documentElement;
  for (const key of applied) root.style.removeProperty(key);
  applied.clear();
  for (const [key, value] of Object.entries(theme.css)) {
    root.style.setProperty(key, value);
    applied.add(key);
  }
  root.dataset.theme = theme.id;
  // Tekstur panel tema season: gambar di bawah lapisan warna panel agar teks tetap terbaca.
  if (theme.panelImage) {
    root.style.setProperty('--theme-panel-image', `url("${assetUrl(theme.panelImage)}")`);
    root.style.setProperty('--theme-panel-veil', String(theme.panelVeil ?? 0.75));
    applied.add('--theme-panel-image');
    applied.add('--theme-panel-veil');
    root.classList.add('has-theme-panel');
  } else root.classList.remove('has-theme-panel');
  return theme;
}
