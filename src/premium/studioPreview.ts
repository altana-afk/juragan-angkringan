import { seasonThemeDef } from '../config/premiumConfig';
import type { SeasonThemeInput } from '../config/seasonThemes';
import type { GameContext } from '../core/GameContext';
import { applyTheme, applyThemeDef } from './ThemeManager';

/**
 * PRATINJAU STUDIO TEMA SEASON (hanya saat pengembangan, `npm run editor`).
 * Studio (tools/season-studio) membuka game di iframe dan mengirim draf tema lewat postMessage; game
 * menerapkannya langsung (panel, dunia, pelanggan, lembar sprite) tanpa menyimpan apa pun.
 * Tidak ada di build rilis: dipanggil hanya bila import.meta.env.DEV.
 */
export function initStudioPreview(ctx: GameContext): void {
  if (typeof window === 'undefined' || window.parent === window) return;
  window.addEventListener('message', (e: MessageEvent) => {
    if (e.origin !== window.location.origin) return;
    const d = e.data as { type?: string; theme?: SeasonThemeInput } | null;
    if (d?.type === 'season-studio:preview' && d.theme) {
      try {
        ctx.bus.emit('theme:changed', { theme: applyThemeDef(seasonThemeDef(d.theme)).id });
      } catch (err) {
        console.warn('[studio] draf tema tidak valid', err);
      }
    } else if (d?.type === 'season-studio:reset') {
      const t = ctx.premium.data.entitlements.activeTheme;
      ctx.bus.emit('theme:changed', { theme: applyTheme(ctx.premium.ownsTheme(t) ? t : 'classic_night').id });
    }
  });
  window.parent.postMessage({ type: 'season-studio:ready' }, window.location.origin);
}
