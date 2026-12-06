/**
 * Panel Investasi Multiplayer (M7): beli saham angkringan pemain lain, jual sebagian angkringan sendiri,
 * portofolio & bagi hasil, serta kelompok usaha (kas bersama). Semua angka dari pesan `invest` server.
 */
import { tr } from '../../i18n/i18n';
import type { ActResult, RoomConnection } from '../../multiplayer/client/RoomConnection';
import { INVEST_CONFIG, pct, sharePrice } from '../../multiplayer/shared/invest/investRules';
import type { InvestMsg } from '../../multiplayer/shared/protocol';
import { formatRupiah } from '../../utils/formatting';
import { el } from '../dom';
import { picker } from './Picker';
import type { UIManager } from '../UIManager';
import type { WorldModel } from '../../multiplayer/client/WorldModel';
import { landActionError, landOffersSection, myLandSection, newLandFilter } from './LandPanels';

type Tab = 'offers' | 'mine' | 'portfolio' | 'group';

export interface InvestCtx {
  ui: UIManager;
  conn: RoomConnection;
  invest: () => InvestMsg | null;
  wallet: () => number;
  refreshers: Set<() => void>;
  /** Dunia produksi (M13: daftar plot milikku untuk dijual). */
  model: () => WorldModel | null;
}

export function investActionError(r: ActResult): string {
  switch (r.code) {
    case 'owner_min':
      return tr('Pemilik wajib tetap memegang minimal 51% angkringannya.');
    case 'not_holder':
      return tr('Saham yang dimiliki tidak cukup.');
    case 'offer_gone':
      return tr('Penawaran ini sudah habis atau dibatalkan.');
    case 'offer_limit':
      return tr('Penawaran sahammu sudah mencapai batas.');
    case 'own_offer':
      return tr('Tidak bisa membeli penawaran sendiri.');
    case 'bad_bp':
      return tr('Jumlah saham harus kelipatan 1% dan tidak melebihi yang ditawarkan.');
    case 'bad_price':
      return tr('Harga per 1% di luar batas.');
    case 'no_group':
      return tr('Kamu belum bergabung dengan kelompok usaha.');
    case 'not_leader':
      return tr('Hanya ketua kelompok yang bisa melakukan ini.');
    case 'group_full':
      return tr('Kelompok ini sudah penuh.');
    case 'in_group':
      return tr('Kamu sudah tergabung dalam kelompok lain.');
    case 'bad_group_name':
      return tr('Nama kelompok 3–24 karakter, huruf/angka saja.');
    case 'name_taken':
      return tr('Nama kelompok sudah dipakai.');
    case 'group_has_shares':
      return tr('Jual dulu semua saham kelompok sebelum anggota terakhir keluar.');
    case 'bad_amount':
      return tr('Jumlah setoran tidak valid.');
    case 'empty_kas':
      return tr('Kas kelompok kosong.');
    case 'bad_target':
      return tr('Anggota tidak ditemukan.');
    default:
      return landActionError(r);
  }
}

const pctText = (bp: number): string => tr('{n}%', { n: pct(bp).toLocaleString('id-ID') });

function numberInput(label: string, value: number, min: number, max: number, onChange: (n: number) => void): HTMLElement {
  const input = el('input', { className: 'mp-qty', attrs: { type: 'number', min: String(min), max: String(max), value: String(value), inputmode: 'numeric', 'aria-label': label } }) as HTMLInputElement;
  input.addEventListener('input', () => onChange(Math.max(min, Math.min(max, Math.floor(Number(input.value) || min)))));
  return el('label', { className: 'mp-field', children: [el('span', { className: 'mp-field-label', text: label }), input] });
}

const stat = (label: string, value: string): HTMLElement => el('div', { className: 'mp-stat', children: [el('span', { text: label }), el('strong', { text: value })] });

const row = (title: string, meta: string, action?: HTMLElement): HTMLElement =>
  el('li', {
    className: 'mp-player mp-listing',
    children: [el('span', { className: 'mp-player-text', children: [el('span', { className: 'mp-player-name', text: title }), el('span', { className: 'mp-player-meta', text: meta })] }), ...(action ? [action] : [])],
  });

const empty = (text: string): HTMLElement => el('p', { className: 'mp-muted', text });

export function openInvest(ctx: InvestCtx): void {
  let tab: Tab = 'offers';
  /** M13: Peluang dibagi dua — lahan & bangunan (bawaan) atau saham angkringan. */
  let market: 'land' | 'shares' = 'land';
  const landFilter = newLandFilter();
  const landCtx = { ui: ctx.ui, conn: ctx.conn, model: ctx.model, wallet: ctx.wallet };
  const buyPct = new Map<string, number>();
  const sellMine = { pct: 5, price: 50_000 };
  const sellHold = { stall: '', pct: 1, price: 50_000, forGroup: false };
  const groupForm = { name: '', deposit: 100_000 };

  const body = el('div', { className: 'mp-form mp-market' });
  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });

  const send = (p: Promise<ActResult>, okText?: string) => {
    error.textContent = tr('Memproses…');
    void p.then((r) => {
      error.textContent = r.ok ? '' : investActionError(r);
      if (r.ok && okText) ctx.ui.toast(okText, 'success', 2000);
    });
  };

  const tabs = (): HTMLElement =>
    el('div', {
      className: 'mp-tabs',
      attrs: { role: 'tablist' },
      children: (
        [
          ['offers', tr('Peluang')],
          ['mine', tr('Usahaku')],
          ['portfolio', tr('Portofolio')],
          ['group', tr('Kelompok')],
        ] as [Tab, string][]
      ).map(([id, label]) =>
        el('button', {
          className: `mp-chip${tab === id ? ' is-on' : ''}`,
          text: label,
          attrs: { type: 'button', role: 'tab', 'aria-selected': String(tab === id) },
          onClick: () => {
            tab = id;
            error.textContent = '';
            render();
          },
        }),
      ),
    });

  // ---------------------------------------------------------------- Peluang
  const offersTab = (m: InvestMsg): HTMLElement[] => {
    const landCount = m.land.offers.filter((o) => !o.mine).length;
    const shareCount = m.offers.filter((o) => !o.mine && !o.mineGroup).length;
    const seg = el('div', {
      className: 'mp-chips mp-seg',
      attrs: { role: 'tablist', 'aria-label': tr('Jenis peluang') },
      children: (
        [
          ['land', tr('Lahan ({n})', { n: landCount })],
          ['shares', tr('Saham ({n})', { n: shareCount })],
        ] as ['land' | 'shares', string][]
      ).map(([id, label]) =>
        el('button', {
          className: `mp-chip${market === id ? ' is-on' : ''}`,
          text: label,
          attrs: { type: 'button', role: 'tab', 'aria-selected': String(market === id) },
          onClick: () => {
            market = id;
            error.textContent = '';
            render();
          },
        }),
      ),
    });
    if (market === 'land') return [seg, el('p', { className: 'mp-muted', text: tr('Beli plot pemain lain, kosong atau beserta bangunannya.') }), ...landOffersSection(landCtx, m, landFilter, () => render(true))];
    return [seg, ...sharesTab(m)];
  };

  const sharesTab = (m: InvestMsg): HTMLElement[] => {
    const canGroup = !!m.group && m.group.leaderUid === ctx.conn.you;
    const others = m.offers.filter((o) => !o.mine && !o.mineGroup);
    return [
      el('p', { className: 'mp-muted', text: tr('Beli sebagian angkringan pemain lain. Bagi hasil dibayar setiap pukul 17.00 dari laba hari sebelumnya.') }),
      others.length
        ? el('ul', {
            className: 'mp-player-list mp-list-1col',
            children: others.map((o) => {
              const n = Math.min(buyPct.get(o.id) ?? 1, o.bp / 100);
              const cost = sharePrice(n * 100, o.pricePerPct);
              const qty = el('input', { className: 'mp-qty mp-qty-sm', attrs: { type: 'number', min: '1', max: String(o.bp / 100), value: String(n), inputmode: 'numeric', 'aria-label': tr('Persen dibeli') } }) as HTMLInputElement;
              qty.addEventListener('change', () => {
                buyPct.set(o.id, Math.max(1, Math.min(o.bp / 100, Math.floor(Number(qty.value) || 1))));
                render();
              });
              const buy = (forGroup: boolean) => send(ctx.conn.act({ a: 'buyShares', offer: o.id, bp: n * 100, forGroup }), tr('Saham dibeli.'));
              return row(
                tr('Angkringan {name} · {pct} tersedia', { name: o.stallOwnerName, pct: pctText(o.bp) }),
                tr('{price} per 1% · penjual {seller}', { price: formatRupiah(o.pricePerPct), seller: o.sellerName }),
                el('div', {
                  className: 'mp-listing-buy',
                  children: [
                    qty,
                    el('button', { className: 'btn btn-primary mp-small-btn', text: tr('Beli {total}', { total: formatRupiah(cost) }), attrs: { type: 'button' }, onClick: () => buy(false) }),
                    ...(canGroup ? [el('button', { className: 'btn btn-secondary mp-small-btn', text: tr('Pakai kas'), attrs: { type: 'button', title: tr('Beli atas nama kelompok') }, onClick: () => buy(true) })] : []),
                  ],
                }),
              );
            }),
          })
        : empty(tr('Belum ada saham yang dijual di room ini.')),
    ];
  };

  // ---------------------------------------------------------------- Usahaku
  const mineTab = (m: InvestMsg): HTMLElement[] => {
    const s = m.myStall;
    const holdersBp = s.holders.reduce((a, h) => a + h.bp, 0);
    const offeredBp = INVEST_CONFIG.totalBp - s.ownerBp - holdersBp;
    const maxSell = Math.max(0, Math.floor((s.ownerBp - INVEST_CONFIG.ownerMinBp) / 100));
    const myOffers = m.offers.filter((o) => o.mine && o.stallUid === ctx.conn.you);
    const bar = el('div', {
      className: 'mp-share-bar',
      attrs: { role: 'img', 'aria-label': tr('Kepemilikan: kamu {pct}', { pct: pctText(s.ownerBp) }) },
      children: [
        el('span', { className: 'is-owner', attrs: { style: `width:${s.ownerBp / 100}%` } }),
        el('span', { className: 'is-other', attrs: { style: `width:${holdersBp / 100}%` } }),
        el('span', { className: 'is-offer', attrs: { style: `width:${offeredBp / 100}%` } }),
      ],
    });
    return [
      ...myLandSection(landCtx, m, error),
      el('h3', { className: 'mp-section-title', text: tr('Saham angkringanku') }),
      el('div', { className: 'mp-stat-row', children: [stat(tr('Bagianmu'), pctText(s.ownerBp)), stat(tr('Investor'), pctText(holdersBp)), stat(tr('Ditawarkan'), pctText(offeredBp))] }),
      bar,
      el('h3', { className: 'mp-section-title', text: tr('Jual sebagian angkringan') }),
      maxSell > 0
        ? el('div', {
            className: 'mp-form',
            children: [
              el('div', {
                className: 'mp-field-row',
                children: [
                  numberInput(tr('Persen (maks. {n}%)', { n: maxSell }), Math.min(sellMine.pct, maxSell), 1, maxSell, (n) => (sellMine.pct = n)),
                  numberInput(tr('Harga per 1%'), sellMine.price, INVEST_CONFIG.minPricePerPct, INVEST_CONFIG.maxPricePerPct, (n) => (sellMine.price = n)),
                ],
              }),
              el('button', {
                className: 'btn btn-primary',
                text: tr('Tawarkan saham'),
                attrs: { type: 'button' },
                onClick: () => send(ctx.conn.act({ a: 'offerShares', stall: ctx.conn.you ?? '', bp: Math.min(sellMine.pct, maxSell) * 100, price: sellMine.price, forGroup: false }), tr('Saham ditawarkan.')),
              }),
            ],
          })
        : empty(tr('Kamu sudah menawarkan atau menjual bagian maksimal (pemilik tetap memegang 51%).')),
      ...offerList(myOffers),
      el('h3', { className: 'mp-section-title', text: tr('Pemegang saham') }),
      s.holders.length ? el('ul', { className: 'mp-player-list mp-list-1col', children: s.holders.map((h) => row(h.name, pctText(h.bp))) }) : empty(tr('Belum ada investor.')),
      el('h3', { className: 'mp-section-title', text: tr('Bagi hasil terakhir') }),
      s.dividends.length
        ? el('ul', {
            className: 'mp-player-list mp-list-1col',
            children: s.dividends.map((d) => row(tr('Hari {day}', { day: d.day }), tr('Laba {profit} · dibagikan {paid}', { profit: formatRupiah(d.profit), paid: formatRupiah(d.paid) }))),
          })
        : empty(tr('Belum ada bagi hasil.')),
    ];
  };

  const offerList = (offers: InvestMsg['offers']): HTMLElement[] =>
    offers.length
      ? [
          el('h3', { className: 'mp-section-title', text: tr('Penawaran aktif') }),
          el('ul', {
            className: 'mp-player-list mp-list-1col',
            children: offers.map((o) =>
              row(
                tr('Angkringan {name} · {pct}', { name: o.stallOwnerName, pct: pctText(o.bp) }),
                tr('{price} per 1%', { price: formatRupiah(o.pricePerPct) }),
                el('button', { className: 'btn btn-secondary mp-small-btn', text: tr('Batalkan'), attrs: { type: 'button' }, onClick: () => send(ctx.conn.act({ a: 'cancelShareOffer', offer: o.id }), tr('Penawaran dibatalkan.')) }),
              ),
            ),
          }),
        ]
      : [];

  // ---------------------------------------------------------------- Portofolio
  const sellHoldingForm = (holdings: InvestMsg['holdings'], forGroup: boolean): HTMLElement[] => {
    if (!holdings.length) return [];
    if (!holdings.some((h) => h.stallUid === sellHold.stall) || sellHold.forGroup !== forGroup) {
      sellHold.stall = holdings[0]!.stallUid;
      sellHold.forGroup = forGroup;
    }
    const cur = holdings.find((h) => h.stallUid === sellHold.stall)!;
    const max = Math.floor(cur.bp / 100);
    const select = picker({
      label: tr('Saham'),
      value: sellHold.stall,
      options: holdings.map((h) => ({ value: h.stallUid, text: h.ownerName, hint: pctText(h.bp) })),
    });
    select.addEventListener('change', () => {
      sellHold.stall = select.value;
      render();
    });
    return [
      el('h3', { className: 'mp-section-title', text: tr('Jual kembali saham') }),
      el('div', {
        className: 'mp-form',
        children: [
          select,
          el('div', {
            className: 'mp-field-row',
            children: [
              numberInput(tr('Persen (maks. {n}%)', { n: max }), Math.min(sellHold.pct, max), 1, max, (n) => (sellHold.pct = n)),
              numberInput(tr('Harga per 1%'), sellHold.price, INVEST_CONFIG.minPricePerPct, INVEST_CONFIG.maxPricePerPct, (n) => (sellHold.price = n)),
            ],
          }),
          el('button', {
            className: 'btn btn-secondary',
            text: tr('Tawarkan saham'),
            attrs: { type: 'button' },
            onClick: () => send(ctx.conn.act({ a: 'offerShares', stall: sellHold.stall, bp: Math.min(sellHold.pct, max) * 100, price: sellHold.price, forGroup }), tr('Saham ditawarkan.')),
          }),
        ],
      }),
    ];
  };

  const holdingList = (holdings: InvestMsg['holdings']): HTMLElement =>
    holdings.length
      ? el('ul', { className: 'mp-player-list mp-list-1col', children: holdings.map((h) => row(tr('Angkringan {name}', { name: h.ownerName }), tr('{pct} · bagi hasil diterima {total}', { pct: pctText(h.bp), total: formatRupiah(h.received) }))) })
      : empty(tr('Belum memegang saham.'));

  const portfolioTab = (m: InvestMsg): HTMLElement[] => {
    const received = m.holdings.reduce((a, h) => a + h.received, 0);
    return [
      el('div', { className: 'mp-stat-row', children: [stat(tr('Angkringan dimiliki'), String(m.holdings.length)), stat(tr('Total bagi hasil'), formatRupiah(received))] }),
      holdingList(m.holdings),
      ...sellHoldingForm(m.holdings, false),
      ...offerList(m.offers.filter((o) => o.mine && o.stallUid !== ctx.conn.you)),
    ];
  };

  // ---------------------------------------------------------------- Kelompok
  const groupTab = (m: InvestMsg): HTMLElement[] => {
    const g = m.group;
    if (!g) {
      const name = el('input', { className: 'mp-input', attrs: { type: 'text', maxlength: String(INVEST_CONFIG.groupNameMax), placeholder: tr('Nama kelompok'), value: groupForm.name, 'aria-label': tr('Nama kelompok') } }) as HTMLInputElement;
      name.addEventListener('input', () => (groupForm.name = name.value));
      return [
        el('p', { className: 'mp-muted', text: tr('Kumpulkan modal bersama (maks. {n} anggota). Ketua membeli saham dengan kas; bagi hasil masuk kas dan dibagi sesuai setoran.', { n: INVEST_CONFIG.groupMaxMembers }) }),
        el('div', {
          className: 'mp-form',
          children: [name, el('button', { className: 'btn btn-primary', text: tr('Buat kelompok'), attrs: { type: 'button' }, onClick: () => send(ctx.conn.act({ a: 'createGroup', name: groupForm.name }), tr('Kelompok dibuat.')) })],
        }),
        el('h3', { className: 'mp-section-title', text: tr('Kelompok di room ini') }),
        m.groups.length
          ? el('ul', {
              className: 'mp-player-list mp-list-1col',
              children: m.groups.map((x) =>
                row(
                  x.name,
                  tr('{n}/{max} anggota · ketua {name}', { n: x.members, max: INVEST_CONFIG.groupMaxMembers, name: x.leaderName }),
                  x.members < INVEST_CONFIG.groupMaxMembers ? el('button', { className: 'btn btn-secondary mp-small-btn', text: tr('Gabung'), attrs: { type: 'button' }, onClick: () => send(ctx.conn.act({ a: 'joinGroup', group: x.id }), tr('Bergabung dengan kelompok.')) }) : undefined,
                ),
              ),
            })
          : empty(tr('Belum ada kelompok.')),
      ];
    }
    const leader = g.leaderUid === ctx.conn.you;
    const total = g.members.reduce((a, x) => a + x.contributed, 0);
    return [
      el('div', { className: 'mp-stat-row', children: [stat(g.name, tr('{n} anggota', { n: g.members.length })), stat(tr('Kas'), formatRupiah(g.kas))] }),
      el('div', {
        className: 'mp-form',
        children: [
          numberInput(tr('Setor ke kas'), groupForm.deposit, 1, INVEST_CONFIG.maxDeposit, (n) => (groupForm.deposit = n)),
          el('button', { className: 'btn btn-primary', text: tr('Setor'), attrs: { type: 'button' }, onClick: () => send(ctx.conn.act({ a: 'groupDeposit', amount: groupForm.deposit }), tr('Setoran masuk kas.')) }),
        ],
      }),
      el('h3', { className: 'mp-section-title', text: tr('Anggota') }),
      el('ul', {
        className: 'mp-player-list mp-list-1col',
        children: g.members.map((x) =>
          row(
            x.uid === g.leaderUid ? tr('{name} (ketua)', { name: x.name }) : x.name,
            tr('Setoran {amount} · {pct}', { amount: formatRupiah(x.contributed), pct: total ? `${Math.round((x.contributed / total) * 100)}%` : '-' }),
            leader && x.uid !== ctx.conn.you ? el('button', { className: 'btn btn-secondary mp-small-btn', text: tr('Keluarkan'), attrs: { type: 'button' }, onClick: () => send(ctx.conn.act({ a: 'groupKick', member: x.uid }), tr('Anggota dikeluarkan.')) }) : undefined,
          ),
        ),
      }),
      el('h3', { className: 'mp-section-title', text: tr('Saham kelompok') }),
      holdingList(g.holdings),
      ...(leader ? sellHoldingForm(g.holdings, true) : []),
      ...(leader ? offerList(m.offers.filter((o) => o.mineGroup)) : []),
      el('div', {
        className: 'mp-row-actions',
        children: [
          ...(leader ? [el('button', { className: 'btn btn-secondary', text: tr('Bagikan kas'), attrs: { type: 'button' }, onClick: () => send(ctx.conn.act({ a: 'groupDistribute' }), tr('Kas dibagikan ke anggota.')) })] : []),
          el('button', { className: 'btn btn-secondary', text: tr('Keluar kelompok'), attrs: { type: 'button' }, onClick: () => send(ctx.conn.act({ a: 'leaveGroup' }), tr('Kamu keluar dari kelompok.')) }),
        ],
      }),
    ];
  };

  function render(force = false): void {
    const m = ctx.invest();
    const keep = body.parentElement?.scrollTop ?? 0;
    if (!m) {
      body.replaceChildren(el('p', { className: 'mp-muted', text: tr('Memuat investasi…') }));
      return;
    }
    const active = document.activeElement;
    // Jangan menggambar ulang saat pemain sedang mengetik (kecuali pencarian lahan yang memintanya sendiri).
    if (!force && active instanceof HTMLInputElement && body.contains(active)) return;
    const content = tab === 'offers' ? offersTab(m) : tab === 'mine' ? mineTab(m) : tab === 'portfolio' ? portfolioTab(m) : groupTab(m);
    body.replaceChildren(tabs(), ...content, error);
    if (body.parentElement) body.parentElement.scrollTop = keep;
  }

  ctx.refreshers.add(render);
  ctx.conn.viewInvest(true);
  render();
  ctx.ui.openModal({
    title: tr('Investasi'),
    body,
    className: 'mp-modal mp-modal-wide',
    actions: [{ label: tr('Tutup') }],
    onClose: () => {
      ctx.refreshers.delete(render);
      ctx.conn.viewInvest(false);
    },
  });
}
