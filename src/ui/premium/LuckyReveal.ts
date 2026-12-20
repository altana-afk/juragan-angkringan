import { exclusiveDef, exclusiveDescription, exclusiveName, type ExclusiveDef, type ExclusiveKind } from '../../config/luckyExclusives';
import type { LuckyBoxId } from '../../config/premiumConfig';
import type { GameContext } from '../../core/GameContext';
import { tr } from '../../i18n/i18n';
import { luckyTier, type LuckyResult } from '../../premium/lucky';
import type { UIManager } from '../UIManager';
import type { PremiumArt } from './art';
import { grantedCard, revealRewards, type RewardCard } from './RewardReveal';

export { tierLabel } from './RewardReveal';

/** Ikon tiap jenis hadiah khas (dipakai juga di daftar koleksi). */
export const EXCLUSIVE_ART: Record<ExclusiveKind, PremiumArt> = { cart: 'cart', canopy: 'tent', recipe: 'bowl', guest: 'guest' };

export const BOX_ART: Record<LuckyBoxId, PremiumArt> = { lucky_box: 'box', lucky_box_special: 'box_special', lucky_box_premium: 'box_premium' };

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

/** Kartu hadiah Lucky Box. Kosmetik membawa aksi "Pakai sekarang" (hanya tampil saat hadiahnya satu). */
export function luckyCard(ctx: GameContext, prize: LuckyResult): RewardCard {
  const tier = luckyTier(prize);
  switch (prize.kind) {
    case 'cash':
      return { ...grantedCard(prize), tier };
    case 'diamonds':
      return { ...grantedCard(prize), tier, text: prize.fromExclusive ? tr('Semua hadiah khas sudah kamu miliki, jadi diganti diamond.') : tr('Masuk ke saldo diamond.') };
    case 'item':
      return { ...grantedCard(prize), tier };
    case 'exclusive': {
      const def = exclusiveDef(prize.id);
      if (!def) return { art: 'box', title: prize.id, tier };
      const card: RewardCard = { art: EXCLUSIVE_ART[def.kind], title: exclusiveName(def), text: `${exclusiveDescription(def)} ${exclusiveEffect(def)}`, tier };
      if (def.kind === 'cart' || def.kind === 'canopy') {
        const kind = def.kind;
        card.action = {
          label: tr('Pakai sekarang'),
          run: () => {
            const res = ctx.premium.setCosmetic(kind, def.id);
            if (res.ok) ctx.bus.emit('world:rebuild', { inPlace: true });
            else ctx.notify(res.message, 'error', 3500);
          },
        };
      }
      return card;
    }
  }
}

/** Buka satu atau banyak Lucky Box sekaligus. `note` dipakai bila pembukaan berhenti di tengah. */
export function revealLucky(ctx: GameContext, ui: UIManager, box: LuckyBoxId, prizes: LuckyResult | readonly LuckyResult[], note?: string): void {
  const list: readonly LuckyResult[] = Array.isArray(prizes) ? prizes : [prizes as LuckyResult];
  const cosmetic = list.some((p) => {
    const k = p.kind === 'exclusive' ? exclusiveDef(p.id)?.kind : undefined;
    return k === 'cart' || k === 'canopy';
  });
  const notes = [note, list.length > 1 && cosmetic ? tr('Kosmetik baru bisa dipakai di Diamond Shop > Koleksi.') : undefined].filter((s): s is string => !!s);
  revealRewards(ctx, ui, {
    title: list.length > 1 ? tr('Lucky Box ×{n}', { n: list.length }) : tr('Lucky Box'),
    art: BOX_ART[box],
    cards: list.map((p) => luckyCard(ctx, p)),
    ...(notes.length ? { note: notes.join(' ') } : {}),
  });
}
