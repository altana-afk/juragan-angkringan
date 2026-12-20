import type { GameContext } from '../../core/GameContext';
import { tr } from '../../i18n/i18n';
import { mailDeletable, mailHasReward, type MailView } from '../../premium/mail';
import type { MailReward } from '../../premium/MailBox';
import { seasonTitle } from '../../premium/monthly';
import { contentLabel, localText } from '../../premium/offers';
import { mpRewardLabel } from '../../premium/PremiumService';
import { openAccountPanel } from '../AccountPanel';
import { el } from '../dom';
import type { ModalHandle, UIManager } from '../UIManager';
import { premiumArt } from './art';
import { redeemForm } from './RedeemForm';
import { grantedCard, revealRewards } from './RewardReveal';
import { remainingText } from './DiamondShopPanel';
import { wib } from './PremiumStorePanel';

function seasonName(id: number): string {
  const t = seasonTitle(id);
  return t ? tr('Season {id} · {title}', { id, title: t }) : tr('Season {id}', { id });
}

/** Judul surat (surat sistem disusun game dalam bahasa pemain). */
export function mailTitle(m: MailView): string {
  if (m.title) return localText(m.title);
  const s = m.system;
  if (!s) return tr('Surat');
  if (s.kind === 'end') return tr('{season} segera berakhir', { season: seasonName(s.season) });
  if (s.kind === 'start') return tr('{season} dimulai!', { season: seasonName(s.season) });
  return tr('Hadiah {season} belum diklaim', { season: seasonName(s.season) });
}

function mailBody(m: MailView, now: number): string {
  if (m.body) return localText(m.body);
  const s = m.system;
  if (!s) return '';
  if (s.kind === 'end') return tr('Season ini berakhir {at} WIB. Selesaikan hari game untuk mengumpulkan poin terakhir, lalu klaim hadiah Monthly Pass-mu.', { at: m.expiresAt ? wib(m.expiresAt) : '-' });
  if (s.kind === 'start') return tr('Season baru Monthly Pass sudah dimulai. Poin dan level mulai dari nol; buka panel Monthly Pass untuk melihat hadiahnya.');
  return tr('Hadiah ini belum kamu klaim saat season berakhir. Klaim di sini sebelum {at} WIB ({left} lagi).', { at: m.expiresAt ? wib(m.expiresAt) : '-', left: m.expiresAt ? remainingText(m.expiresAt - now) : '-' });
}

function rewardLines(m: MailView): string[] {
  if (m.seasonRewards.length) return m.seasonRewards.map((r) => tr('Lv {level} {track}: {reward}', { level: r.level, track: r.track === 'free' ? 'Free' : 'Paid', reward: mpRewardLabel(r.reward) }));
  return m.contents.map(contentLabel);
}

/**
 * KOTAK SURAT (0.29.0): pengumuman, hadiah dari admin, hadiah kode redeem, dan hadiah season lalu.
 * Ponsel: satu kolom, detail tampil penuh. Desktop: daftar & detail berdampingan.
 * Semua teks surat dipasang sebagai TEKS (bukan HTML).
 */
export function openMailBox(ctx: GameContext, ui: UIManager): ModalHandle {
  const box = ctx.mail;
  let selected: string | null = null;
  let busy = false;
  const listEl = el('div', { className: 'mail-list', attrs: { role: 'list', 'aria-label': tr('Daftar surat') } });
  const detailEl = el('div', { className: 'mail-detail', attrs: { 'aria-live': 'polite' } });
  const topEl = el('div', { className: 'mail-top' });
  const extraEl = box ? redeemForm((code) => box.redeem(code)) : el('div');
  const body = el('div', { className: 'mail-body', children: [topEl, el('div', { className: 'mail-cols', children: [listEl, detailEl] }), extraEl] });

  const now = (): number => ctx.premium.clock.now();

  const run = (task: () => Promise<void>): void => {
    if (busy) return;
    busy = true;
    render();
    void task().finally(() => {
      busy = false;
      render();
    });
  };

  /** Hadiah yang diterima tampil di layar buka hadiah; kegagalan tanpa hadiah tetap lewat notifikasi. */
  const showClaimed = (r: { rewards: MailReward[]; error: string | null }): void => {
    if (r.rewards.length) revealRewards(ctx, ui, { title: tr('Kotak Surat'), art: 'gift', cards: r.rewards.map(grantedCard), ...(r.error ? { note: tr('Sebagian belum diklaim: {error}', { error: r.error }) } : {}) });
    else if (r.error) ctx.notify(r.error, 'error', 6000);
  };

  const claim = (m: MailView): void =>
    run(async () => {
      const r = await box!.claim(m);
      showClaimed(r);
    });

  const claimAll = (): void =>
    run(async () => {
      showClaimed(await box!.claimAll());
    });

  const remove = (m: MailView): void =>
    run(async () => {
      const r = await box!.remove(m.id);
      ctx.notify(r.message, r.ok ? 'info' : 'error', r.ok ? 2500 : 6000);
      if (r.ok) selected = null;
    });

  const open = (m: MailView): void => {
    selected = m.id;
    box?.markRead(m.id);
    render();
    detailEl.focus?.();
  };

  const row = (m: MailView): HTMLElement => {
    const has = mailHasReward(m);
    return el('button', {
      className: `mail-row${m.id === selected ? ' is-selected' : ''}${m.read ? '' : ' is-unread'}`,
      attrs: { type: 'button', role: 'listitem', 'aria-current': m.id === selected ? 'true' : 'false' },
      onClick: () => open(m),
      children: [
        el('span', { className: 'mail-row-icon', children: [has ? premiumArt('gift', 22) : el('span', { text: m.read ? '📭' : '📬', attrs: { 'aria-hidden': 'true' } })] }),
        el('span', {
          className: 'mail-row-text',
          children: [
            el('strong', { className: 'mail-row-title', text: mailTitle(m) }),
            el('span', { className: 'item-meta', text: m.expiresAt ? tr('{date} · sisa {left}', { date: wib(m.startsAt), left: remainingText(m.expiresAt - now()) }) : wib(m.startsAt) }),
          ],
        }),
        m.read ? null : el('span', { className: 'mail-new', text: tr('Baru') }),
      ],
    });
  };

  const renderDetail = (m: MailView | undefined): void => {
    if (!m) {
      detailEl.replaceChildren(el('p', { className: 'panel-note muted mail-pick', text: tr('Pilih surat untuk membacanya.') }));
      return;
    }
    const lines = rewardLines(m);
    const has = mailHasReward(m);
    const parts: (HTMLElement | null)[] = [
      el('button', { className: 'btn btn-secondary btn-sm mail-back', text: tr('← Semua surat'), attrs: { type: 'button' }, onClick: () => ((selected = null), render()) }),
      el('h3', { className: 'mail-title', text: mailTitle(m) }),
      el('span', { className: 'item-meta', text: m.expiresAt ? tr('Dikirim {date} WIB · berlaku sampai {until} WIB', { date: wib(m.startsAt), until: wib(m.expiresAt) }) : tr('Dikirim {date} WIB', { date: wib(m.startsAt) }) }),
      el('p', { className: 'mail-text', text: mailBody(m, now()) }),
      lines.length
        ? el('div', {
            className: `mail-rewards${has ? '' : ' is-claimed'}`,
            children: [el('strong', { text: has ? tr('Hadiah') : tr('Hadiah (sudah diklaim)') }), el('ul', { children: lines.map((t) => el('li', { text: t })) })],
          })
        : null,
      el('div', {
        className: 'mail-actions',
        children: [
          has ? el('button', { className: 'btn btn-primary', text: m.seasonRewards.length ? tr('Klaim semua ({n})', { n: m.seasonRewards.length }) : tr('Klaim'), attrs: { type: 'button', ...(busy || !ctx.premium.online ? { disabled: '' } : {}) }, onClick: () => claim(m) }) : null,
          m.system?.kind === 'end' || m.system?.kind === 'start'
            ? el('button', { className: 'btn btn-secondary', text: tr('Buka Monthly Pass'), attrs: { type: 'button' }, onClick: () => { handle.close(); ctx.bus.emit('ui:open-panel', { panel: 'monthly' }); } })
            : null,
          mailDeletable(m) && !m.system ? el('button', { className: 'btn btn-secondary', text: tr('Hapus'), attrs: { type: 'button', ...(busy ? { disabled: '' } : {}) }, onClick: () => remove(m) }) : null,
        ],
      }),
    ];
    detailEl.replaceChildren(...parts.filter((x): x is HTMLElement => x !== null));
  };

  const render = (): void => {
    if (!box || !ctx.premium.uid) {
      body.classList.remove('is-detail');
      topEl.replaceChildren(
        el('div', {
          className: 'mp-empty',
          children: [
            el('span', { className: 'mail-big', text: '✉️', attrs: { 'aria-hidden': 'true' } }),
            el('p', { className: 'guide-text', text: tr('Kotak Surat butuh akun: pengumuman dan hadiah dikirim ke akunmu, jadi tidak hilang saat ganti perangkat.') }),
            ctx.cloud?.available && box ? el('button', { className: 'btn btn-primary', text: tr('Masuk akun'), attrs: { type: 'button' }, onClick: () => openAccountPanel(ui, ctx.cloud!) }) : el('p', { className: 'panel-note muted', text: tr('Fitur akun belum aktif di versi ini.') }),
          ],
        }),
      );
      listEl.replaceChildren();
      detailEl.replaceChildren();
      extraEl.hidden = true;
      return;
    }
    extraEl.hidden = false;
    const list = box.list;
    const rewards = list.filter(mailHasReward).length;
    topEl.replaceChildren(
      el('div', {
        className: 'mail-head',
        children: [
          el('span', { className: 'item-meta', text: box.loading ? tr('Memuat surat…') : box.error ?? tr('{n} surat · {u} belum dibaca', { n: list.length, u: box.unread }) }),
          el('div', {
            className: 'mail-head-actions',
            children: [
              rewards ? el('button', { className: 'btn btn-primary btn-sm', text: tr('Klaim semua ({n})', { n: rewards }), attrs: { type: 'button', ...(busy || !ctx.premium.online ? { disabled: '' } : {}) }, onClick: claimAll }) : null,
              el('button', { className: 'btn btn-secondary btn-sm', text: tr('Muat ulang'), attrs: { type: 'button', ...(box.loading ? { disabled: '' } : {}) }, onClick: () => void box.load() }),
            ],
          }),
        ],
      }),
    );
    if (!list.length) listEl.replaceChildren(el('p', { className: 'panel-note muted', text: box.loading ? tr('Memuat surat…') : tr('Belum ada surat.') }));
    else listEl.replaceChildren(...list.map(row));
    const current = list.find((m) => m.id === selected);
    if (!current) selected = null;
    body.classList.toggle('is-detail', !!current);
    renderDetail(current);
  };

  const offs = [box?.onChange(render) ?? (() => undefined), ctx.bus.on('profile:changed', ({ reason }) => (reason.startsWith('account') ? render() : undefined))];
  const handle = ui.openModal({
    title: tr('Kotak Surat'),
    className: 'sheet sheet-mail',
    closeButton: true,
    body,
    actions: [],
    onClose: () => offs.forEach((off) => off()),
  });
  detailEl.tabIndex = -1;
  render();
  if (box && ctx.premium.uid) void box.load();
  return handle;
}

