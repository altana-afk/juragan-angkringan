import { exclusiveDef, exclusiveDescription, exclusiveName, type ExclusiveDef, type ExclusiveKind } from '../../config/luckyExclusives';
import type { LuckyBoxId } from '../../config/premiumConfig';
import type { GameContext } from '../../core/GameContext';
import { tr } from '../../i18n/i18n';
import { luckyTier, type LuckyResult, type LuckyTier } from '../../premium/lucky';
import { itemName } from '../../premium/PremiumService';
import { formatRupiah } from '../../utils/formatting';
import { el } from '../dom';
import type { UIManager } from '../UIManager';
import { premiumArt, type PremiumArt } from './art';
import { ITEM_ART } from './DiamondShopPanel';

/** Ikon tiap jenis hadiah khas (dipakai juga di daftar koleksi). */
export const EXCLUSIVE_ART: Record<ExclusiveKind, PremiumArt> = { cart: 'cart', canopy: 'tent', recipe: 'bowl', guest: 'guest' };

const BOX_ART: Record<LuckyBoxId, PremiumArt> = { lucky_box: 'box', lucky_box_special: 'box_special', lucky_box_premium: 'box_premium' };

export function tierLabel(t: LuckyTier): string {
  switch (t) {
    case 'biasa':
      return tr('Hadiah');
    case 'besar':
      return tr('Hadiah besar');
    case 'langka':
      return tr('Hadiah khas · Langka');
    case 'sangat_langka':
      return tr('Hadiah khas · Sangat langka');
  }
}

/** Apa yang terjadi setelah hadiah khas diterima, dalam satu kalimat. */
function exclusiveEffect(def: ExclusiveDef): string {
  switch (def.kind) {
    case 'cart':
    case 'canopy':
      return tr('Pakai sekarang, atau atur nanti di Diamond Shop > Koleksi.');
    case 'recipe':
      return tr('Resepnya sudah masuk daftar menu. Masak di Dapur seperti menu lain.');
    case 'guest':
      return tr('Mulai sekarang ia bisa mampir dan diajak mengobrol.');
  }
}

function prizeView(prize: LuckyResult): { art: PremiumArt; title: string; text: string; exclusive: ExclusiveDef | null } {
  switch (prize.kind) {
    case 'cash':
      return { art: 'coin', title: formatRupiah(prize.amount), text: tr('Masuk ke kas sebagai uang tambahan.'), exclusive: null };
    case 'diamonds':
      return {
        art: 'gem',
        title: tr('{n} diamond', { n: prize.amount }),
        text: prize.fromExclusive ? tr('Semua hadiah khas sudah kamu miliki, jadi diganti diamond.') : tr('Masuk ke saldo diamond.'),
        exclusive: null,
      };
    case 'item':
      return { art: ITEM_ART[prize.item], title: prize.qty > 1 ? tr('{name} ×{n}', { name: itemName(prize.item), n: prize.qty }) : itemName(prize.item), text: tr('Masuk ke tab Item.'), exclusive: null };
    case 'exclusive': {
      const def = exclusiveDef(prize.id);
      if (!def) return { art: 'box', title: prize.id, text: '', exclusive: null };
      return { art: EXCLUSIVE_ART[def.kind], title: exclusiveName(def), text: `${exclusiveDescription(def)} ${exclusiveEffect(def)}`, exclusive: def };
    }
  }
}

const prefersReducedMotion = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Animasi buka Lucky Box: kotak bergetar, lalu bercahaya dengan warna tingkat hadiah (petunjuk sebelum isi
 * terlihat), lalu isinya muncul. Tombol "Lewati" langsung menampilkan isi. Dengan
 * prefers-reduced-motion, isi langsung ditampilkan tanpa getar.
 */
export function revealLucky(ctx: GameContext, ui: UIManager, box: LuckyBoxId, prize: LuckyResult): void {
  const tier = luckyTier(prize);
  const view = prizeView(prize);
  const timers: number[] = [];
  const boxArt = el('div', { className: 'pm-reveal-box', children: [premiumArt(BOX_ART[box], 96)] });
  const status = el('p', { className: 'pm-reveal-status', text: tr('Membuka kotak…'), attrs: { 'aria-live': 'polite' } });
  const result = el('div', { className: 'pm-reveal-result', attrs: { hidden: '' } });
  const skip = el('button', { className: 'btn btn-secondary btn-sm pm-reveal-skip', text: tr('Lewati'), attrs: { type: 'button' } });
  const stage = el('div', { className: 'pm-reveal-stage', children: [el('div', { className: 'pm-reveal-glow', attrs: { 'aria-hidden': 'true' } }), boxArt] });
  const root = el('div', { className: `pm-reveal tier-${tier}`, children: [stage, status, result, skip] });

  let shown = false;
  const show = (): void => {
    if (shown) return;
    shown = true;
    timers.forEach((t) => window.clearTimeout(t));
    root.classList.remove('is-shaking');
    root.classList.add('is-glowing', 'is-open');
    skip.remove();
    status.textContent = tierLabel(tier);
    const buttons: HTMLElement[] = [];
    const def = view.exclusive;
    if (def && (def.kind === 'cart' || def.kind === 'canopy')) {
      const kind = def.kind;
      buttons.push(
        el('button', {
          className: 'btn btn-primary',
          text: tr('Pakai sekarang'),
          attrs: { type: 'button' },
          onClick: () => {
            const res = ctx.premium.setCosmetic(kind, def.id);
            ctx.notify(res.message, res.ok ? 'success' : 'error', 3500);
            if (res.ok) ctx.bus.emit('world:rebuild', { inPlace: true });
            handle.close();
          },
        }),
      );
    }
    buttons.push(el('button', { className: `btn ${buttons.length ? 'btn-secondary' : 'btn-primary'}`, text: tr('Tutup'), attrs: { type: 'button' }, onClick: () => handle.close() }));
    result.replaceChildren(
      el('div', { className: 'pm-reveal-prize', children: [premiumArt(view.art, 44)] }),
      el('strong', { className: 'pm-reveal-title', text: view.title }),
      ...(view.text ? [el('p', { className: 'pm-reveal-text', text: view.text })] : []),
      el('div', { className: 'pm-reveal-actions', children: buttons }),
    );
    result.hidden = false;
    (buttons[0] as HTMLButtonElement | undefined)?.focus();
  };

  const handle = ui.openModal({
    title: tr('Lucky Box'),
    className: 'pm-reveal-modal',
    closeButton: true,
    body: root,
    actions: [],
    onClose: () => timers.forEach((t) => window.clearTimeout(t)),
  });
  skip.addEventListener('click', show);

  if (prefersReducedMotion()) {
    show();
    return;
  }
  root.classList.add('is-shaking');
  // Getar dulu (antisipasi), lalu cahaya berwarna tingkat hadiah sebagai petunjuk, baru isinya.
  timers.push(window.setTimeout(() => root.classList.add('is-glowing'), 1100));
  timers.push(window.setTimeout(show, tier === 'biasa' ? 1500 : 2100));
  skip.focus();
}
