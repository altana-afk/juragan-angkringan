import type { MpReward } from '../../config/monthlyPassConfig';
import { ITEM_IDS, type ItemId } from '../../config/premiumConfig';
import type { GameContext } from '../../core/GameContext';
import { tr } from '../../i18n/i18n';
import type { LuckyTier } from '../../premium/lucky';
import { boosterPassName, themeLabel } from '../../premium/names';
import type { OfferContent } from '../../premium/offers';
import { itemName } from '../../premium/PremiumService';
import { formatRupiah } from '../../utils/formatting';
import { el } from '../dom';
import type { UIManager } from '../UIManager';
import { premiumArt, type PremiumArt } from './art';
import { BOOSTER_ART, ITEM_ART } from './DiamondShopPanel';

/** Satu hadiah yang ditampilkan di layar buka hadiah. */
export interface RewardCard {
  art: PremiumArt;
  title: string;
  /** Kalimat penjelas (hanya tampil saat hadiahnya satu). */
  text?: string;
  tier: LuckyTier;
  /** Aksi lanjutan untuk hadiah tunggal, mis. "Pakai sekarang" untuk kosmetik. */
  action?: { label: string; run: () => void };
}

/** Hadiah dari Monthly Pass, surat, dan penawaran: bentuk datanya sama per jenis. */
export type GrantedReward = MpReward | OfferContent;

export function grantedCard(r: GrantedReward): RewardCard {
  switch (r.kind) {
    case 'cash':
      return { art: 'coin', title: formatRupiah(r.amount), text: tr('Masuk ke kas sebagai uang tambahan.'), tier: r.amount >= 500_000 ? 'besar' : 'biasa' };
    case 'diamonds':
      return { art: 'gem', title: tr('{n} diamond', { n: r.amount }), text: tr('Masuk ke saldo diamond.'), tier: r.amount >= 100 ? 'besar' : 'biasa' };
    case 'item':
      return { art: ITEM_ART[r.item], title: r.qty > 1 ? tr('{name} ×{n}', { name: itemName(r.item), n: r.qty }) : itemName(r.item), text: tr('Masuk ke tab Item.'), tier: 'biasa' };
    case 'booster':
      return { art: BOOSTER_ART[r.booster], title: tr('{name} {days} hari', { name: boosterPassName(r.booster), days: r.days }), text: tr('Langsung aktif, berjalan walau game ditutup.'), tier: 'biasa' };
    case 'theme':
      return { art: 'palette', title: themeLabel(r.themeId), text: tr('Tema ini sekarang milikmu. Pakai di Toko Premium > Tema.'), tier: 'besar' };
    case 'badge':
      return { art: 'badge', title: tr('Lencana Juragan Bulanan'), text: tr('Tampil di Monthly Pass dan panel Akun.'), tier: 'besar' };
  }
}

/** Isi hadiah gabungan (kas, diamond, item) sebagai daftar kartu, mis. Hadiah Harian. */
export function bundleCards(parts: { cash: number; diamonds: number; items: Partial<Record<ItemId, number>> }): RewardCard[] {
  const out: RewardCard[] = [];
  if (parts.cash) out.push(grantedCard({ kind: 'cash', amount: parts.cash }));
  if (parts.diamonds) out.push(grantedCard({ kind: 'diamonds', amount: parts.diamonds }));
  for (const id of ITEM_IDS) {
    const qty = parts.items[id] ?? 0;
    if (qty) out.push(grantedCard({ kind: 'item', item: id, qty }));
  }
  return out;
}

const TIER_RANK: Record<LuckyTier, number> = { biasa: 0, besar: 1, langka: 2, sangat_langka: 3 };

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

const prefersReducedMotion = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export interface RevealOptions {
  /** Judul jendela, mis. "Lucky Box" atau "Monthly Pass". */
  title: string;
  /** Gambar wadah yang bergetar sebelum dibuka (kotak, kado, kalender). */
  art: PremiumArt;
  cards: RewardCard[];
  /** Catatan di bawah hadiah, mis. alasan berhenti di tengah klaim. */
  note?: string;
}

/**
 * Layar buka hadiah (dipakai Lucky Box, Monthly Pass, Kotak Surat, Hadiah Harian, dan penawaran):
 * wadah bergetar, bercahaya dengan warna hadiah terbaik sebagai petunjuk, lalu isinya muncul.
 * Satu hadiah tampil besar dengan penjelasan; banyak hadiah tampil sebagai kisi yang muncul berurutan.
 * Tombol "Lewati" langsung menampilkan isi; dengan prefers-reduced-motion isi langsung tampil.
 */
export function revealRewards(_ctx: GameContext, ui: UIManager, opts: RevealOptions): void {
  if (!opts.cards.length) return;
  const best = opts.cards.reduce<LuckyTier>((t, c) => (TIER_RANK[c.tier] > TIER_RANK[t] ? c.tier : t), 'biasa');
  const many = opts.cards.length > 1;
  const timers: number[] = [];
  const boxArt = el('div', { className: 'pm-reveal-box', children: [premiumArt(opts.art, 96)] });
  const status = el('p', { className: 'pm-reveal-status', text: tr('Membuka…'), attrs: { 'aria-live': 'polite' } });
  const result = el('div', { className: 'pm-reveal-result', attrs: { hidden: '' } });
  const skip = el('button', { className: 'btn btn-secondary btn-sm pm-reveal-skip', text: tr('Lewati'), attrs: { type: 'button' } });
  const stage = el('div', { className: 'pm-reveal-stage', children: [el('div', { className: 'pm-reveal-glow', attrs: { 'aria-hidden': 'true' } }), boxArt] });
  const root = el('div', { className: `pm-reveal tier-${best}${many ? ' is-many' : ''}`, children: [stage, status, result, skip] });

  let shown = false;
  const show = (): void => {
    if (shown) return;
    shown = true;
    timers.forEach((t) => window.clearTimeout(t));
    root.classList.remove('is-shaking');
    root.classList.add('is-glowing', 'is-open');
    skip.remove();
    status.textContent = many ? tr('{n} hadiah · terbaik: {tier}', { n: opts.cards.length, tier: tierLabel(best) }) : tierLabel(best);

    const buttons: HTMLButtonElement[] = [];
    const single = many ? null : opts.cards[0]!;
    if (single?.action) {
      const action = single.action;
      buttons.push(el('button', { className: 'btn btn-primary', text: action.label, attrs: { type: 'button' }, onClick: () => (action.run(), handle.close()) }) as HTMLButtonElement);
    }
    buttons.push(el('button', { className: `btn ${buttons.length ? 'btn-secondary' : 'btn-primary'}`, text: tr('Tutup'), attrs: { type: 'button' }, onClick: () => handle.close() }) as HTMLButtonElement);

    const content: HTMLElement[] = single
      ? [
          el('div', { className: 'pm-reveal-prize', children: [premiumArt(single.art, 44)] }),
          el('strong', { className: 'pm-reveal-title', text: single.title }),
          ...(single.text ? [el('p', { className: 'pm-reveal-text', text: single.text })] : []),
        ]
      : [
          el('ul', {
            className: 'pm-reveal-grid',
            attrs: { 'aria-label': tr('Hadiah yang didapat') },
            children: opts.cards.map((c, i) =>
              el('li', {
                className: `pm-reveal-cell tier-${c.tier}`,
                attrs: { style: `--i: ${i}`, title: c.text ?? '' },
                children: [premiumArt(c.art, 28), el('span', { className: 'pm-reveal-cell-title', text: c.title }), c.tier === 'langka' || c.tier === 'sangat_langka' ? el('span', { className: 'pm-reveal-cell-tier', text: tr('Hadiah khas') }) : null],
              }),
            ),
          }),
        ];
    result.replaceChildren(...content, ...(opts.note ? [el('p', { className: 'pm-reveal-note', text: opts.note })] : []), el('div', { className: 'pm-reveal-actions', children: buttons }));
    result.hidden = false;
    buttons[0]?.focus();
  };

  const handle = ui.openModal({
    title: opts.title,
    className: many ? 'pm-reveal-modal is-many' : 'pm-reveal-modal',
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
  // Getar dulu (antisipasi), lalu cahaya warna hadiah terbaik sebagai petunjuk, baru isinya.
  timers.push(window.setTimeout(() => root.classList.add('is-glowing'), 900));
  timers.push(window.setTimeout(show, best === 'biasa' ? 1300 : 1900));
  skip.focus();
}
