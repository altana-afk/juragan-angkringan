/**
 * Panel Pasar Multiplayer (M5): etalase pemain, jual dari gudang, kontrak pemasok, kiriman masuk.
 * Isi panel selalu dari pesan `market`/`inv` server; tombol hanya mengirim permintaan.
 */
import { tr } from '../../i18n/i18n';
import type { ActResult, RoomConnection } from '../../multiplayer/client/RoomConnection';
import { contractEscrow, MARKET_CONFIG, marketFee, priceBoundsFor, shippingCost } from '../../multiplayer/shared/market/marketRules';
import { GOOD_BY_ID, GOODS } from '../../multiplayer/shared/production/productionRules';
import type { ContractView, InventoryMsg, MarketListing, MarketMsg } from '../../multiplayer/shared/protocol';
import { formatWorldTime, toWorldDate } from '../../multiplayer/shared/worldClock';
import { formatRupiah } from '../../utils/formatting';
import { el } from '../dom';
import { picker } from './Picker';
import type { UIManager } from '../UIManager';
import { goodName, productionActionError } from './ProductionPanels';
import { qualityText } from './StallPanels';

type Tab = 'buy' | 'sell' | 'contracts' | 'ship';

export function marketActionError(r: ActResult): string {
  switch (r.code) {
    case 'bad_price':
      return tr('Harga di luar batas pasar untuk barang ini.');
    case 'listing_limit':
      return tr('Etalasemu sudah penuh. Batalkan salah satu dulu.');
    case 'contract_limit':
      return tr('Kontrakmu sudah mencapai batas.');
    case 'listing_gone':
      return tr('Barang ini sudah terjual atau ditarik penjualnya.');
    case 'own_listing':
      return tr('Tidak bisa membeli barang sendiri.');
    case 'own_contract':
      return tr('Tidak bisa mengambil kontrak sendiri.');
    case 'contract_taken':
      return tr('Kontrak ini sudah diambil pemain lain.');
    case 'bad_contract':
      return tr('Kontrak tidak valid atau sudah selesai.');
    default:
      return productionActionError(r);
  }
}

export interface MarketCtx {
  ui: UIManager;
  conn: RoomConnection;
  you: () => string | null;
  market: () => MarketMsg | null;
  inv: () => InventoryMsg | null;
  wallet: () => number;
  worldNow: () => number | null;
  refreshers: Set<() => void>;
}

const when = (gameMs: number): string => {
  const d = toWorldDate(gameMs);
  return tr('Hari {day} · {time}', { day: d.day, time: formatWorldTime(d) });
};

function numberInput(label: string, value: number, min: number, max: number, onChange: (n: number) => void): HTMLElement {
  const input = el('input', { className: 'mp-qty', attrs: { type: 'number', min: String(min), max: String(max), value: String(value), inputmode: 'numeric', 'aria-label': label } }) as HTMLInputElement;
  input.addEventListener('input', () => onChange(Math.max(min, Math.min(max, Math.floor(Number(input.value) || min)))));
  return el('label', { className: 'mp-field', children: [el('span', { className: 'mp-field-label', text: label }), input] });
}

/** Pilihan barang. `hint` = keterangan rata kanan (mis. jumlah/harga); ID kosong = "Semua barang". */
function itemSelect(ids: string[], value: string, onChange: (id: string) => void, hint?: (id: string) => string): HTMLElement {
  const select = picker({
    label: tr('Barang'),
    value,
    options: ids.map((id) => ({ value: id, text: id ? goodName(id) : tr('Semua barang'), hint: id && hint ? hint(id) : undefined })),
  });
  select.addEventListener('change', () => onChange(select.value));
  return select;
}

export function openMarket(ctx: MarketCtx): void {
  let tab: Tab = 'buy';
  let filter = '';
  const buyQty = new Map<string, number>();
  const sell = { item: '', qty: 10, price: 0 };
  const offer = { item: 'kedelai', qtyPerDay: 10, price: GOOD_BY_ID.get('kedelai')!.unitPrice, days: 3 };

  const body = el('div', { className: 'mp-form mp-market' });
  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });

  const send = (p: Promise<ActResult>, okText?: string) => {
    error.textContent = tr('Memproses…');
    void p.then((r) => {
      error.textContent = r.ok ? '' : marketActionError(r);
      if (r.ok && okText) ctx.ui.toast(okText, 'success', 2000);
    });
  };

  const tabs = (): HTMLElement =>
    el('div', {
      className: 'mp-tabs',
      attrs: { role: 'tablist' },
      children: (
        [
          ['buy', tr('Etalase')],
          ['sell', tr('Jual')],
          ['contracts', tr('Kontrak')],
          ['ship', tr('Kiriman')],
        ] as [Tab, string][]
      ).map(([id, label]) => {
        const count = id === 'ship' ? (ctx.market()?.shipments.length ?? 0) : 0;
        return el('button', {
          className: `mp-chip${tab === id ? ' is-on' : ''}`,
          text: count ? `${label} (${count})` : label,
          attrs: { type: 'button', role: 'tab', 'aria-selected': String(tab === id) },
          onClick: () => {
            tab = id;
            error.textContent = '';
            render();
          },
        });
      }),
    });

  const listingRow = (l: MarketListing, mine: boolean): HTMLElement => {
    const n = Math.min(buyQty.get(l.id) ?? Math.min(10, l.qty), l.qty);
    const total = l.price * n + shippingCost(n);
    const npc = GOOD_BY_ID.get(l.item)?.unitPrice ?? 0;
    return el('li', {
      className: 'mp-player mp-listing',
      children: [
        el('span', {
          className: 'mp-player-text',
          children: [
            el('span', { className: 'mp-player-name', text: tr('{name} · {qty} tersedia', { name: goodName(l.item), qty: l.qty }) }),
            el('span', {
              className: 'mp-player-meta',
              text: `${qualityText(l.quality)} · ${tr('{price}/satuan · {seller} · pasar NPC {npc}', { price: formatRupiah(l.price), seller: mine ? tr('kamu') : l.sellerName, npc: formatRupiah(npc) })}`,
            }),
          ],
        }),
        mine
          ? el('button', { className: 'btn btn-secondary mp-small-btn', text: tr('Tarik'), attrs: { type: 'button' }, onClick: () => send(ctx.conn.act({ a: 'cancelListing', listing: l.id }), tr('Barang ditarik kembali ke gudang.')) })
          : el('div', {
              className: 'mp-listing-buy',
              children: [
                (() => {
                  const i = el('input', { className: 'mp-qty mp-qty-sm', attrs: { type: 'number', min: '1', max: String(l.qty), value: String(n), inputmode: 'numeric', 'aria-label': tr('Jumlah') } }) as HTMLInputElement;
                  i.addEventListener('change', () => {
                    buyQty.set(l.id, Math.max(1, Math.min(l.qty, Math.floor(Number(i.value) || 1))));
                    render();
                  });
                  return i;
                })(),
                el('button', {
                  className: 'btn btn-primary mp-small-btn',
                  text: tr('Beli · {sum}', { sum: formatRupiah(total) }),
                  attrs: { type: 'button', title: tr('Termasuk ongkos kirim {ship}', { ship: formatRupiah(shippingCost(n)) }), ...(ctx.wallet() < total ? { 'aria-disabled': 'true' } : {}) },
                  onClick: () => send(ctx.conn.act({ a: 'buyListing', listing: l.id, qty: n }), tr('Dibeli. Barang dikirim, tiba sekitar {h} jam game.', { h: MARKET_CONFIG.deliveryMinutes / 60 })),
                }),
              ],
            }),
      ],
    });
  };

  const buyTab = (m: MarketMsg): HTMLElement[] => {
    const me = ctx.you();
    const items = [...new Set(m.listings.map((l) => l.item))];
    const shown = m.listings.filter((l) => !filter || l.item === filter);
    const others = shown.filter((l) => l.sellerUid !== me);
    const mine = shown.filter((l) => l.sellerUid === me);
    const out: HTMLElement[] = [];
    if (items.length > 1) {
      out.push(itemSelect(['', ...items], filter, (v) => ((filter = v), render())));
    }
    out.push(
      others.length
        ? el('ul', { className: 'mp-player-list mp-list-1col', children: others.map((l) => listingRow(l, false)) })
        : el('p', { className: 'mp-muted', text: tr('Belum ada barang dari pemain lain. Pasar NPC di Gudang selalu buka.') }),
    );
    if (mine.length) out.push(el('h3', { className: 'mp-section-title', text: tr('Etalasemu') }), el('ul', { className: 'mp-player-list mp-list-1col', children: mine.map((l) => listingRow(l, true)) }));
    out.push(el('p', { className: 'mp-note', text: tr('Harga sudah termasuk ongkos kirim {ship}/satuan. Barang tiba di gudang ±{h} jam game setelah dibeli.', { ship: formatRupiah(MARKET_CONFIG.shippingPerUnit), h: MARKET_CONFIG.deliveryMinutes / 60 }) }));
    return out;
  };

  const sellTab = (): HTMLElement[] => {
    const inv = ctx.inv();
    const have = inv?.items ?? [];
    if (!have.length) return [el('p', { className: 'mp-muted', text: tr('Gudangmu kosong. Hasilkan barang dari bangunan produksi atau beli dulu.') })];
    if (!have.some((i) => i.item === sell.item)) {
      sell.item = have[0]!.item;
      sell.price = GOOD_BY_ID.get(sell.item)?.unitPrice ?? 1;
    }
    const stock = have.find((i) => i.item === sell.item)!.qty;
    sell.qty = Math.min(sell.qty, stock);
    const b = priceBoundsFor(sell.item)!;
    sell.price = Math.max(b.min, Math.min(b.max, sell.price));
    const gross = sell.price * sell.qty;
    return [
      el('div', {
        className: 'mp-field',
        children: [
          el('span', { className: 'mp-field-label', text: tr('Barang dari gudang') }),
          itemSelect(have.map((i) => i.item), sell.item, (v) => {
            sell.item = v;
            sell.price = GOOD_BY_ID.get(v)?.unitPrice ?? 1;
            render();
          }, (id) => {
            const it = have.find((i) => i.item === id);
            return `${it?.qty ?? 0} · ${tr('mutu')} ${it?.quality ?? 0}`;
          }),
        ],
      }),
      el('div', {
        className: 'mp-field-row',
        children: [
          numberInput(tr('Jumlah (maks. {n})', { n: stock }), sell.qty, 1, Math.min(stock, MARKET_CONFIG.maxQty), (n) => ((sell.qty = n), refreshSummary())),
          numberInput(tr('Harga/satuan'), sell.price, b.min, b.max, (n) => ((sell.price = n), refreshSummary())),
        ],
      }),
      el('p', { className: 'mp-muted mp-sell-summary', text: summary(gross, b) }),
      el('button', {
        className: 'btn btn-primary',
        text: tr('Pasang di etalase'),
        attrs: { type: 'button' },
        onClick: () => send(ctx.conn.act({ a: 'listGoods', item: sell.item, qty: sell.qty, price: sell.price }), tr('Barang dipasang di etalase.')),
      }),
      el('p', { className: 'mp-note', text: tr('Barang keluar dari gudang selama dipajang. Tidak laku dalam {d} hari game → kembali otomatis.', { d: MARKET_CONFIG.listingDays }) }),
    ];
  };
  const summary = (gross: number, b: { min: number; max: number }) =>
    tr('Kamu terima {net} (komisi pasar {fee}). Batas harga {min}–{max}.', { net: formatRupiah(gross - marketFee(gross)), fee: formatRupiah(marketFee(gross)), min: formatRupiah(b.min), max: formatRupiah(b.max) });
  const refreshSummary = () => {
    const p = body.querySelector('.mp-sell-summary');
    const b = priceBoundsFor(sell.item);
    if (p && b) p.textContent = summary(sell.price * sell.qty, b);
    const o = body.querySelector('.mp-offer-summary');
    if (o) o.textContent = offerSummary();
  };

  const contractRow = (c: ContractView): HTMLElement => {
    const me = ctx.you();
    const role = c.buyerUid === me ? 'buyer' : c.sellerUid === me ? 'seller' : 'other';
    const statusText: Record<ContractView['status'], string> = { open: tr('Menunggu pemasok'), active: tr('Berjalan'), done: tr('Selesai'), cancelled: tr('Dibatalkan') };
    const meta =
      c.status === 'open'
        ? tr('Pemesan {buyer} · {n}/hari × {d} hari · {price}/satuan', { buyer: role === 'buyer' ? tr('kamu') : c.buyerName, n: c.qtyPerDay, d: c.days, price: formatRupiah(c.price) })
        : tr('{status} · terkirim {ok}/{d} hari, gagal {bad} · {buyer} ← {seller}', {
            status: statusText[c.status],
            ok: c.delivered,
            d: c.days,
            bad: c.failed,
            buyer: role === 'buyer' ? tr('kamu') : c.buyerName,
            seller: role === 'seller' ? tr('kamu') : (c.sellerName ?? '–'),
          });
    const actions: HTMLElement[] = [];
    if (c.status === 'open' && role === 'other')
      actions.push(el('button', { className: 'btn btn-primary mp-small-btn', text: tr('Ambil'), attrs: { type: 'button' }, onClick: () => send(ctx.conn.act({ a: 'acceptContract', contract: c.id }), tr('Kontrak diambil. Pengiriman pertama besok (hari game).')) }));
    if ((c.status === 'open' || c.status === 'active') && role !== 'other')
      actions.push(el('button', { className: 'btn btn-secondary mp-small-btn', text: tr('Batalkan'), attrs: { type: 'button' }, onClick: () => send(ctx.conn.act({ a: 'cancelContract', contract: c.id }), tr('Kontrak dibatalkan. Sisa uang kembali ke pemesan.')) }));
    return el('li', {
      className: `mp-player${c.status === 'done' || c.status === 'cancelled' ? ' is-muted' : ''}`,
      children: [
        el('span', { className: 'mp-player-text', children: [el('span', { className: 'mp-player-name', text: `${goodName(c.item)} · ${c.qtyPerDay}/${tr('hari')}` }), el('span', { className: 'mp-player-meta', text: meta })] }),
        ...actions,
      ],
    });
  };
  const offerSummary = () => tr('Uang ditahan di depan: {sum} (termasuk ongkir). Hari yang gagal dikirim dikembalikan.', { sum: formatRupiah(contractEscrow(offer.qtyPerDay, offer.price, offer.days)) });

  const contractsTab = (m: MarketMsg): HTMLElement[] => {
    const me = ctx.you();
    const open = m.contracts.filter((c) => c.status === 'open' && c.buyerUid !== me);
    const mine = m.contracts.filter((c) => c.buyerUid === me || c.sellerUid === me);
    const b = priceBoundsFor(offer.item)!;
    offer.price = Math.max(b.min, Math.min(b.max, offer.price));
    return [
      el('h3', { className: 'mp-section-title', text: tr('Pesanan terbuka') }),
      open.length ? el('ul', { className: 'mp-player-list mp-list-1col', children: open.map(contractRow) }) : el('p', { className: 'mp-muted', text: tr('Belum ada pesanan dari pemain lain.') }),
      el('h3', { className: 'mp-section-title', text: tr('Kontrakku') }),
      mine.length ? el('ul', { className: 'mp-player-list mp-list-1col', children: mine.map(contractRow) }) : el('p', { className: 'mp-muted', text: tr('Belum ada kontrak.') }),
      el('h3', { className: 'mp-section-title', text: tr('Pesan pasokan rutin') }),
      el('div', {
        className: 'mp-field',
        children: [
          el('span', { className: 'mp-field-label', text: tr('Barang') }),
          itemSelect(GOODS.map((g) => g.id), offer.item, (v) => {
            offer.item = v;
            offer.price = GOOD_BY_ID.get(v)?.unitPrice ?? 1;
            render();
          }),
        ],
      }),
      el('div', {
        className: 'mp-field-row mp-field-row-3',
        children: [
          numberInput(tr('Per hari'), offer.qtyPerDay, 1, MARKET_CONFIG.contractMaxPerDay, (n) => ((offer.qtyPerDay = n), refreshSummary())),
          numberInput(tr('Hari'), offer.days, 1, MARKET_CONFIG.contractMaxDays, (n) => ((offer.days = n), refreshSummary())),
          numberInput(tr('Harga/satuan'), offer.price, b.min, b.max, (n) => ((offer.price = n), refreshSummary())),
        ],
      }),
      el('p', { className: 'mp-muted mp-offer-summary', text: offerSummary() }),
      el('button', {
        className: 'btn btn-primary',
        text: tr('Buat pesanan'),
        attrs: { type: 'button' },
        onClick: () => send(ctx.conn.act({ a: 'offerContract', item: offer.item, qtyPerDay: offer.qtyPerDay, price: offer.price, days: offer.days }), tr('Pesanan dibuat. Menunggu pemasok mengambilnya.')),
      }),
      el('p', { className: 'mp-note', text: tr('Pemasok mengirim otomatis tiap hari game dari gudangnya. Pesanan yang tidak diambil dalam {d} hari batal dan uang kembali.', { d: MARKET_CONFIG.contractOpenDays }) }),
    ];
  };

  const shipTab = (m: MarketMsg): HTMLElement[] =>
    m.shipments.length
      ? [
          el('ul', {
            className: 'mp-player-list mp-list-1col',
            children: m.shipments.map((s) =>
              el('li', {
                className: 'mp-player',
                children: [
                  el('span', {
                    className: 'mp-player-text',
                    children: [
                      el('span', { className: 'mp-player-name', text: `${goodName(s.item)} · ${s.qty} · ${qualityText(s.quality)}` }),
                      el('span', {
                        className: 'mp-player-meta',
                        text: (s.fromName ? tr('Dari {name}', { name: s.fromName }) : tr('Kembali dari etalase')) + ' · ' + ((ctx.worldNow() ?? 0) >= s.arrivesGameMs ? tr('menunggu ruang gudang') : tr('tiba {when}', { when: when(s.arrivesGameMs) })),
                      }),
                    ],
                  }),
                ],
              }),
            ),
          }),
          el('p', { className: 'mp-note', text: tr('Ruang gudang untuk kiriman sudah dicadangkan saat membeli.') }),
        ]
      : [el('p', { className: 'mp-muted', text: tr('Tidak ada kiriman di jalan.') })];

  function render(): void {
    const m = ctx.market();
    const keep = body.parentElement?.scrollTop ?? 0;
    if (!m) {
      body.replaceChildren(el('p', { className: 'mp-muted', text: tr('Memuat pasar…') }));
      return;
    }
    // Jangan menggambar ulang saat pengguna sedang mengetik angka (agar input tidak hilang fokus).
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && body.contains(active)) return;
    const content = tab === 'buy' ? buyTab(m) : tab === 'sell' ? sellTab() : tab === 'contracts' ? contractsTab(m) : shipTab(m);
    body.replaceChildren(tabs(), ...content, error);
    if (body.parentElement) body.parentElement.scrollTop = keep;
  }

  ctx.refreshers.add(render);
  ctx.conn.viewMarket(true);
  render();
  ctx.ui.openModal({
    title: tr('Pasar'),
    body,
    className: 'mp-modal mp-modal-wide',
    actions: [{ label: tr('Tutup') }],
    onClose: () => {
      ctx.refreshers.delete(render);
      ctx.conn.viewMarket(false);
    },
  });
}
