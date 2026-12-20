import { MONTHLY_SEASON, type MpReward, type MpTrack } from '../../config/monthlyPassConfig';
import { productById } from '../../config/premiumConfig';
import type { GameContext } from '../../core/GameContext';
import { tr } from '../../i18n/i18n';
import { availableRewards, levelFor, rewardAt, rewardStatus, seasonTitle, type MonthlySeasonView } from '../../premium/monthly';
import { mpRewardLabel } from '../../premium/PremiumService';
import { formatRupiah } from '../../utils/formatting';
import { openAccountPanel } from '../AccountPanel';
import { el, setText } from '../dom';
import type { ModalHandle, UIManager } from '../UIManager';
import { premiumArt, type PremiumArt } from './art';
import { ITEM_ART, notifyResult, remainingText } from './DiamondShopPanel';
import { wib } from './PremiumStorePanel';
import { grantedCard, revealRewards } from './RewardReveal';

function rewardArt(r: MpReward): PremiumArt {
  switch (r.kind) {
    case 'cash':
      return 'coin';
    case 'diamonds':
      return 'gem';
    case 'item':
      return ITEM_ART[r.item];
    case 'theme':
      return 'palette';
    case 'badge':
      return 'badge';
  }
}

/** Jumlah hadiah yang bisa diklaim sekarang (titik merah di tombol Monthly Pass). */
export function monthlyClaimable(ctx: GameContext): number {
  const m = ctx.premium.monthly;
  if (!m) return 0;
  return (m.current ? availableRewards(m.current).length : 0) + (m.previous ? availableRewards(m.previous).length : 0);
}

/**
 * MONTHLY PASS (0.27.0): season 30 hari, 60 level, Free Track & Paid Track.
 * Semua angka (level, poin, klaim, kepemilikan) dari server; panel ini hanya menampilkan dan meminta klaim.
 * Animasi klaim hanya hiasan: hadiah dianggap diterima setelah server menjawab.
 */
export function openMonthlyPass(ctx: GameContext, ui: UIManager): ModalHandle {
  let busy = false;
  let loading = false;
  let loadError: string | null = null;
  let scrolledTo: number | null = null;
  const head = el('div', { className: 'mp-head' });
  const banner = el('div', { className: 'mp-banner' });
  const jump = el('div', { className: 'mp-jump', attrs: { role: 'group', 'aria-label': tr('Lompat ke level') } });
  const track = el('div', { className: 'mp-track', attrs: { role: 'list', 'aria-label': tr('Hadiah per level'), tabindex: '0' } });
  const foot = el('p', { className: 'panel-note muted mp-foot' });

  const season = (): MonthlySeasonView | null => {
    const m = ctx.premium.monthly;
    return m?.current ?? null;
  };

  const load = (): void => {
    if (loading) return;
    loading = true;
    render();
    void ctx.premium
      .refreshMonthly()
      .then((res) => {
        loadError = res.ok ? null : res.message;
      })
      .finally(() => {
        loading = false;
        render();
      });
  };

  const claim = (level: number, trackId: MpTrack, card: HTMLElement): void => {
    const st = season();
    if (!st || busy) return;
    busy = true;
    card.classList.add('is-claiming');
    render();
    void ctx.premium
      .claimMonthly(st.season, level, trackId)
      .then((res) => {
        if (res.ok && res.value.mpReward) {
          card.classList.add('is-claimed-anim');
          revealRewards(ctx, ui, { title: tr('Monthly Pass · Level {level}', { level }), art: 'calendar', cards: [grantedCard(res.value.mpReward.reward)] });
        } else notifyResult(ctx, res);
      })
      .finally(() => {
        busy = false;
        render();
      });
  };

  const claimAll = (): void => {
    const st = season();
    if (!st || busy) return;
    busy = true;
    render();
    void ctx.premium
      .claimAllMonthly(st.season)
      .then((r) => {
        if (r.rewards.length) revealRewards(ctx, ui, { title: tr('Monthly Pass'), art: 'calendar', cards: r.rewards.map(grantedCard), ...(r.error ? { note: tr('Sebagian belum diklaim: {error}', { error: r.error }) } : {}) });
        else if (r.error) ctx.notify(r.error, 'error', 6000);
      })
      .finally(() => {
        busy = false;
        render();
      });
  };

  const rewardCard = (st: MonthlySeasonView, level: number, trackId: MpTrack): HTMLElement => {
    const r = rewardAt(level, trackId, st.season)!;
    const status = rewardStatus(st, level, trackId);
    const card = el('div', {
      className: `mp-card is-${trackId} is-${status}`,
      attrs: { role: 'listitem', 'aria-label': tr('Level {level} {track}: {reward}, {status}', { level, track: trackId === 'free' ? 'Free' : 'Paid', reward: mpRewardLabel(r), status: status === 'claimed' ? tr('sudah diklaim') : status === 'available' ? tr('bisa diklaim') : tr('terkunci') }) },
    });
    const btn =
      status === 'available'
        ? el('button', { className: 'btn btn-primary btn-sm mp-claim', text: tr('Klaim'), attrs: { type: 'button' }, onClick: () => claim(level, trackId, card) })
        : el('span', { className: 'mp-state', children: status === 'claimed' ? [el('span', { text: '✓' })] : [premiumArt('lock', 12)] });
    if (btn instanceof HTMLButtonElement) btn.disabled = busy || !ctx.premium.online;
    card.append(el('div', { className: 'mp-card-art', children: [premiumArt(rewardArt(r), 26)] }), el('span', { className: 'mp-card-label', text: mpRewardLabel(r) }), btn);
    return card;
  };

  const renderTrack = (st: MonthlySeasonView): void => {
    const lv = levelFor(st.points).level;
    const cols: HTMLElement[] = [];
    for (let level = 1; level <= MONTHLY_SEASON.maxLevel; level++) {
      cols.push(
        el('div', {
          className: `mp-col${level <= lv ? ' is-reached' : ''}${level === lv + 1 ? ' is-next' : ''}`,
          attrs: { 'data-level': String(level) },
          children: [el('span', { className: 'mp-col-level', text: tr('Lv {n}', { n: level }) }), rewardCard(st, level, 'free'), rewardCard(st, level, 'paid')],
        }),
      );
    }
    track.replaceChildren(el('div', { className: 'mp-rail', children: [el('span', { className: 'mp-rail-label', text: 'Free' }), el('span', { className: 'mp-rail-label is-paid', text: 'Paid' })] }), ...cols);
  };

  const scrollToLevel = (level: number, smooth = true): void => {
    const col = track.querySelector<HTMLElement>(`[data-level="${Math.max(1, Math.min(MONTHLY_SEASON.maxLevel, level))}"]`);
    if (!col) return;
    track.scrollTo({ left: col.offsetLeft - track.clientWidth / 2 + col.clientWidth / 2, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  };

  const render = (): void => {
    const m = ctx.premium.monthly;
    // Belum login / server belum aktif: Monthly Pass butuh akun (K2).
    if (!ctx.premium.uid) {
      head.replaceChildren(
        el('div', {
          className: 'mp-empty',
          children: [
            premiumArt('calendar', 48),
            el('p', { className: 'guide-text', text: tr('Monthly Pass butuh akun: poin dan hadiah disimpan & diperiksa di server supaya tidak bisa hilang atau digandakan. Game tetap bisa dimainkan tanpa akun.') }),
            ctx.cloud?.available ? el('button', { className: 'btn btn-primary', text: tr('Masuk akun'), attrs: { type: 'button' }, onClick: () => openAccountPanel(ui, ctx.cloud!) }) : el('p', { className: 'panel-note muted', text: tr('Fitur akun belum aktif di versi ini.') }),
          ],
        }),
      );
      banner.replaceChildren();
      jump.replaceChildren();
      track.replaceChildren();
      setText(foot, '');
      return;
    }
    const st = season();
    if (!m || !st) {
      head.replaceChildren(
        el('div', {
          className: 'mp-empty',
          children: [
            premiumArt('calendar', 48),
            el('p', { className: 'guide-text', text: loading ? tr('Memuat Monthly Pass…') : m && !m.current ? tr('Season pertama belum dimulai.') : loadError ?? tr('Monthly Pass belum dimuat.') }),
            !loading ? el('button', { className: 'btn btn-secondary btn-sm', text: tr('Coba lagi'), attrs: { type: 'button' }, onClick: load }) : null,
          ],
        }),
      );
      banner.replaceChildren();
      jump.replaceChildren();
      track.replaceChildren();
      setText(foot, '');
      return;
    }
    const now = ctx.premium.clock.now();
    const prog = levelFor(st.points);
    const ended = now >= st.info.endsAt;
    const avail = availableRewards(st).length;
    const pct = prog.maxed ? 100 : Math.round((prog.intoLevel / Math.max(1, prog.nextCost)) * 100);
    head.replaceChildren(
      el('div', {
        className: 'mp-season',
        children: [
          el('div', {
            className: 'mp-season-title',
            children: [
              el('strong', { text: seasonTitle(st.season) ? tr('Season {id} · {title}', { id: st.season, title: seasonTitle(st.season)! }) : tr('Season {id}', { id: st.season }) }),
              el('span', { className: 'item-meta', text: ended ? tr('Berakhir · sisa hadiah ada di Kotak Surat sampai {at} WIB', { at: wib(st.info.claimUntil) }) : tr('Berakhir dalam {left} · {at} WIB', { left: remainingText(st.info.endsAt - now), at: wib(st.info.endsAt) }) }),
            ],
          }),
          avail ? el('button', { className: 'btn btn-primary btn-sm', text: tr('Klaim semua ({n})', { n: avail }), attrs: { type: 'button', ...(busy || !ctx.premium.online ? { disabled: '' } : {}) }, onClick: claimAll }) : null,
        ],
      }),
      el('div', {
        className: 'mp-level',
        children: [
          el('div', { className: 'mp-level-badge', children: [el('span', { className: 'hud-sub', text: tr('Level') }), el('strong', { text: String(prog.level) })] }),
          el('div', {
            className: 'mp-level-info',
            children: [
              el('div', { className: 'mp-bar', attrs: { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct), 'aria-label': tr('Progres ke level berikutnya') }, children: [el('span', { attrs: { style: `width:${pct}%` } })] }),
              el('span', { className: 'item-meta', text: prog.maxed ? tr('Level maksimum! {p} poin', { p: st.points }) : tr('{into}/{need} poin ke Lv {next} · total {p} poin', { into: prog.intoLevel, need: prog.nextCost, next: prog.level + 1, p: st.points }) }),
              el('span', { className: 'item-meta', text: tr('Hari ini: {n}/{max} hari game memberi poin', { n: m.today.counted, max: m.today.limit }) }),
            ],
          }),
        ],
      }),
    );
    const parts: HTMLElement[] = [];
    // Hadiah season lalu yang belum diklaim pindah ke Kotak Surat selama 30 hari (D2).
    if (m.previous && availableRewards(m.previous).length && ctx.mail) {
      parts.push(el('button', { className: 'mp-grace', attrs: { type: 'button' }, text: tr('Hadiah season lalu ada di Kotak Surat ({n}). Buka →', { n: availableRewards(m.previous).length }), onClick: () => { handle.close(); ctx.bus.emit('ui:open-panel', { panel: 'mail' }); } }));
    }
    if (st.ownsPaid) parts.push(el('div', { className: 'mp-paid is-owned', children: [premiumArt('pass', 22), el('span', { text: tr('Paid Track aktif untuk Season {id}', { id: st.season }) })] }));
    else if (!ended) {
      const p = productById('monthly_pass')!;
      parts.push(
        el('div', {
          className: 'mp-paid',
          children: [
            premiumArt('pass', 22),
            el('div', { className: 'mp-paid-text', children: [el('strong', { text: tr('Buka Paid Track') }), el('span', { className: 'item-meta', text: tr('Hadiah lebih besar: tema & lencana eksklusif, voucher, Lucky Box Premium. Hadiah Paid di level yang sudah dicapai langsung terbuka.') })] }),
            ctx.payments?.purchasesOpen === false
              ? el('span', { className: 'item-meta', text: tr('Segera hadir') })
              : el('button', { className: 'btn btn-primary btn-sm', text: formatRupiah(p.price), attrs: { type: 'button' }, onClick: () => { handle.close(); ctx.bus.emit('ui:open-panel', { panel: 'store', tab: 'monthly' }); } }),
          ],
        }),
      );
    }
    banner.replaceChildren(...parts);
    const lvNow = prog.level;
    jump.replaceChildren(
      el('button', { className: 'btn btn-secondary btn-sm', text: tr('Level saya'), attrs: { type: 'button' }, onClick: () => scrollToLevel(lvNow + 1) }),
      ...[1, 10, 20, 30, 40, 50, 60].map((n) => el('button', { className: 'chip', text: String(n), attrs: { type: 'button', 'aria-label': tr('Ke level {n}', { n }) }, onClick: () => scrollToLevel(n) })),
    );
    const left = track.scrollLeft;
    renderTrack(st);
    if (scrolledTo === null) {
      scrolledTo = lvNow;
      requestAnimationFrame(() => scrollToLevel(lvNow + 1, false));
    } else track.scrollLeft = left;
    setText(foot, tr('Poin didapat setiap hari game selesai dari pendapatan, laba bersih, dan kepuasan pelanggan. Hadiah yang belum diklaim pindah ke Kotak Surat dan masih bisa diklaim {d} hari setelah season berakhir.', { d: MONTHLY_SEASON.claimGraceDays }));
  };

  const tick = window.setInterval(() => (!busy ? render() : undefined), 60_000);
  const offs = [ctx.bus.on('profile:changed', ({ reason }) => (reason.startsWith('account') ? render() : undefined)), () => window.clearInterval(tick)];
  const handle = ui.openModal({
    title: tr('Monthly Pass'),
    className: 'sheet sheet-monthly',
    closeButton: true,
    body: el('div', { className: 'mp-body', children: [head, banner, jump, track, foot] }),
    actions: [],
    onClose: () => offs.forEach((off) => off()),
  });
  render();
  if (ctx.premium.uid) {
    void ctx.payments?.reconnect();
    load();
  }
  return handle;
}
