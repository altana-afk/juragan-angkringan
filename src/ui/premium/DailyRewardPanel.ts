import { DAILY_REWARDS, ITEM_IDS, PASS_EFFECTS, type ItemId } from '../../config/premiumConfig';
import type { GameContext } from '../../core/GameContext';
import { itemName } from '../../premium/PremiumService';
import type { RewardGrant } from '../../premium/profile';
import { formatRupiah } from '../../utils/formatting';
import { el, setText } from '../dom';
import type { ModalHandle, UIManager } from '../UIManager';
import { premiumArt, type PremiumArt } from './art';
import { tr } from '../../i18n/i18n';
import { bundleCards, revealRewards } from './RewardReveal';

function rewardArt(g: RewardGrant): PremiumArt {
  const items = Object.keys(g.base.items) as ItemId[];
  if (items.includes('lucky_box_special')) return 'box_special';
  if (g.base.diamonds) return 'gem';
  if (items.includes('booster_customer')) return 'bolt';
  if (items.includes('booster_revenue')) return 'coin';
  if (items.includes('ingredient_pack') && !g.base.cash) return 'pack';
  return 'coin';
}

/** Ringkasan isi hadiah dasar: "Rp50.000 + 1 Paket Bahan Baku". */
export function rewardText(parts: { cash: number; diamonds: number; items: Partial<Record<ItemId, number>> }): string {
  const out: string[] = [];
  if (parts.cash) out.push(formatRupiah(parts.cash));
  if (parts.diamonds) out.push(tr('{n} diamond', { n: parts.diamonds }));
  for (const id of ITEM_IDS) {
    const n = parts.items[id] ?? 0;
    if (n) out.push(n > 1 ? tr('{n}× {name}', { n, name: itemName(id) }) : itemName(id));
  }
  return out.join(' + ');
}

export function bonusText(g: RewardGrant): string {
  const out: string[] = [];
  if (g.bonus.cash) out.push(`+${formatRupiah(g.bonus.cash)}`);
  const d = g.bonus.diamonds + g.bonus.itemDiamonds;
  if (d) out.push(tr('+{n} diamond', { n: d }));
  return out.join(' · ');
}

function countdown(ms: number): string {
  const s = Math.floor(ms / 1000);
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/**
 * Hadiah harian: tujuh kartu, status klaim, sorotan hari ini, streak, hitung mundur ke 00.00 WIB,
 * dan bonus Angkringan Pass (nilai dasar + bonus ditampilkan terpisah).
 */
export function openDailyReward(ctx: GameContext, ui: UIManager): ModalHandle {
  ctx.premium.observeTime();
  const grid = el('div', { className: 'pm-daily-grid' });
  const streak = el('strong', { className: 'pm-streak' });
  const timer = el('span', { className: 'pm-timer' });
  const clockNote = el('span', { className: 'item-meta' });
  const passNote = el('p', { className: 'pm-pass-note' });
  const warn = el('p', { className: 'panel-warning', attrs: { role: 'alert' } });
  const claim = el('button', { className: 'btn btn-primary pm-claim', attrs: { type: 'button' } });
  let claiming = false;

  const render = (): void => {
    const st = ctx.premium.dailyStatus();
    const rate = ctx.premium.dailyBonusRate();
    const pass = rate > 0;
    const claimedToday = st.block === 'claimed';
    setText(streak, tr('🔥 Streak {n} hari', { n: claimedToday ? st.streak : Math.max(0, st.streak - 1) }));
    setText(clockNote, ctx.premium.clock.trusted || ctx.premium.mode === 'account' ? tr('Waktu server · reset 00.00 WIB') : tr('Waktu perangkat · reset 00.00 WIB'));
    setText(passNote, pass ? tr('🎟️ Bonus premium aktif: hadiah +{pct}%. Bonus Pass dan Booster Pass dijumlahkan. Uang dan diamond ikut bertambah, sedangkan item diganti diamond yang senilai.', { pct: Math.round(rate * 100) }) : tr('Pemilik Angkringan Pass mendapat +{pct}% hadiah harian; Booster Pass menambah bonusnya.', { pct: PASS_EFFECTS.dailyRewardBonus * 100 }));
    passNote.classList.toggle('is-on', pass);
    setText(
      warn,
      st.block === 'clock'
        ? tr('Jam perangkat terlihat mundur. Atur jam ke waktu yang benar untuk mengklaim.')
        : st.block === 'offline'
          ? tr('Hadiah harian akunmu butuh koneksi ke server. Periksa internet lalu buka lagi.')
          : st.broken
          ? tr('Streak terputus karena ada hari yang terlewat. Mulai lagi dari Hari 1.')
          : !ctx.autosaveRunning
            ? tr('Masuk ke permainan untuk mengklaim (uang masuk ke kas angkringanmu).')
            : '',
    );
    warn.hidden = !warn.textContent;
    grid.replaceChildren(
      ...DAILY_REWARDS.map((def) => {
        const g = ctx.premium.dailyPreview(def.day);
        const isToday = def.day === st.cycleDay;
        const done = def.day < st.cycleDay || (isToday && claimedToday);
        const state = done ? 'is-claimed' : isToday ? 'is-today' : 'is-upcoming';
        const bonus = pass ? bonusText(g) : '';
        return el('div', {
          className: `pm-day ${state}${def.day === 7 ? ' is-special' : ''}`,
          attrs: { 'aria-label': tr('Hari {day}: {reward}', { day: def.day, reward: rewardText(g.base) }) },
          children: [
            el('span', { className: 'pm-day-label', text: def.day === 7 ? tr('Hari 7 · Spesial') : tr('Hari {day}', { day: def.day }) }),
            el('div', { className: 'pm-day-art', children: [premiumArt(rewardArt(g), 34)] }),
            el('span', { className: 'pm-day-reward', text: rewardText(g.base) }),
            bonus ? el('span', { className: 'pm-day-bonus', text: tr('Bonus {bonus}', { bonus }) }) : null,
            el('span', { className: 'pm-day-state', text: done ? tr('✓ Diklaim') : isToday ? tr('Hari ini') : tr('Berikutnya') }),
          ],
        });
      }),
    );
    claim.disabled = claiming || !st.canClaim || !ctx.autosaveRunning || ctx.store.get().bankrupt;
    setText(claim, claimedToday ? tr('Sudah diklaim hari ini') : tr('Klaim hadiah Hari {day}', { day: st.cycleDay }));
  };

  const tick = (): void => {
    const st = ctx.premium.dailyStatus();
    setText(timer, tr('Reset dalam {time}', { time: countdown(st.msToReset) }));
    // Lewat tengah malam WIB saat panel terbuka: tampilkan hari berikutnya.
    if (st.msToReset < 1000) window.setTimeout(render, 1200);
  };

  claim.addEventListener('click', () => {
    if (claiming) return;
    claiming = true;
    claim.disabled = true;
    void ctx.premium
      .claimDaily()
      .then((res) => {
        if (res.ok) {
          const g = res.value;
          revealRewards(ctx, ui, { title: tr('Hadiah Hari {day}', { day: g.cycleDay }), art: 'gift', cards: bundleCards(g.total), ...(bonusText(g) ? { note: tr('Sudah termasuk bonus {bonus}.', { bonus: bonusText(g) }) } : {}) });
        } else ctx.notify(res.message, res.code === 'unconfirmed' || res.code === 'unsettled' ? 'warning' : 'error', 6000);
      })
      .finally(() => {
        claiming = false;
        render();
      });
  });

  const interval = window.setInterval(tick, 1000);
  const off = ctx.bus.on('profile:changed', () => render());
  const handle = ui.openModal({
    title: tr('Hadiah Harian'),
    className: 'sheet sheet-daily sheet-centered',
    closeButton: true,
    body: el('div', {
      className: 'pm-daily',
      children: [
        el('div', { className: 'pm-daily-head', children: [streak, el('div', { className: 'pm-daily-time', children: [timer, clockNote] })] }),
        passNote,
        warn,
        grid,
      ],
    }),
    footer: el('div', { className: 'panel-footer pm-daily-foot', children: [claim] }),
    actions: [],
    onClose: () => {
      window.clearInterval(interval);
      off();
    },
  });
  render();
  tick();
  void ctx.payments?.reconnect();
  return handle;
}
