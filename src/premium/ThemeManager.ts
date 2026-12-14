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

const hex = (v: string | undefined): string | null => {
  if (!v) return null;
  const m = /^#([0-9a-f]{6})$/i.exec(v.trim());
  if (m) return `#${m[1]!.toLowerCase()}`;
  const r = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(v);
  return r ? '#' + [r[1], r[2], r[3]].map((x) => Number(x).toString(16).padStart(2, '0')).join('') : null;
};

/** Campur dua warna #rrggbb (t = 0 → a, 1 → b). */
export function mixHex(a: string, b: string, t: number): string {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const c = (s: number): string => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t).toString(16).padStart(2, '0');
  return `#${c(16)}${c(8)}${c(0)}`;
}

/**
 * Warna tombol & permukaan kayu. Tema bawaan (classic_night) memakai warna kayu dari CSS; tema lain yang tidak
 * menulis --c-btn-* sendiri mendapat warna turunan dari panel & aksennya, jadi SEMUA tombol ikut berganti tema.
 */
export function buttonColors(theme: ThemeDef): Record<string, string> {
  if (theme.id === DEFAULT_THEME) return {};
  const panel = hex(theme.css['--c-panel-solid']);
  const edge = hex(theme.css['--c-panel-edge']) ?? panel;
  const accent = hex(theme.css['--c-accent']);
  const bg = hex(theme.css['--c-bg']) ?? panel;
  if (!panel || !edge || !accent || !bg) return {};
  const top = mixHex(edge, accent, 0.12);
  return {
    '--c-btn-top': top,
    '--c-btn-bottom': mixHex(edge, panel, 0.45),
    '--c-btn-hover': mixHex(top, '#ffffff', 0.15),
    '--c-btn-edge': mixHex(bg, '#000000', 0.45),
  };
}

/** Terapkan definisi tema langsung (dipakai juga pratinjau Studio Tema Season saat pengembangan). */
export function applyThemeDef(theme: ThemeDef): ThemeDef {
  current = theme;
  setWorldSkin(theme.world);
  if (typeof document === 'undefined') return theme;
  const root = document.documentElement;
  for (const key of applied) root.style.removeProperty(key);
  applied.clear();
  for (const [key, value] of Object.entries({ ...buttonColors(theme), ...theme.css })) {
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
