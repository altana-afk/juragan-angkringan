/**
 * Pasar lahan (M13) — tampilan: daftar penawaran di Investasi › Peluang (cari & filter), detail + konfirmasi beli,
 * dialog jual plot, dan lahan milikku (Usahaku). Semua tombol hanya mengirim permintaan; keputusan di server.
 */
import { tr } from '../../i18n/i18n';
import type { ActResult, RoomConnection } from '../../multiplayer/client/RoomConnection';
import type { WorldModel } from '../../multiplayer/client/WorldModel';
import { landBookValue, landPriceBounds, landProceeds, LAND_CONFIG, type LandOfferKind } from '../../multiplayer/shared/land/landRules';
import { cycleRecipe, PRODUCTION_CONFIG } from '../../multiplayer/shared/production/productionRules';
import type { HaltReason } from '../../multiplayer/shared/production/productionRules';
import type { InvestMsg, LandOfferView } from '../../multiplayer/shared/protocol';
import { BUILDING_BY_ID, BUILDING_TYPES } from '../../multiplayer/shared/world/buildings';
import { PLOT_BY_ID, WORLD_CONFIG, type PlotSize } from '../../multiplayer/shared/world/worldConfig';
import { formatWorldTime, toWorldDate } from '../../multiplayer/shared/worldClock';
import { formatRupiah } from '../../utils/formatting';
import { el } from '../dom';
import { pairs, picker } from './Picker';
import type { UIManager } from '../UIManager';
import { actionError, buildingName, sizeName, zoneName } from './PlotSheet';
import { goodName, haltText } from './ProductionPanels';

export function landActionError(r: ActResult): string {
  switch (r.code) {
    case 'offer_gone':
      return tr('Penawaran ini sudah terjual atau dibatalkan.');
    case 'offer_changed':
      return tr('Isi penawaran sudah berubah. Buka lagi detailnya untuk melihat yang terbaru.');
    case 'own_offer':
      return tr('Tidak bisa membeli penawaranmu sendiri.');
    case 'offer_limit':
      return tr('Kamu sudah punya {n} penawaran lahan aktif (batas maksimal).', { n: LAND_CONFIG.maxOffersPerSeller });
    case 'already_offered':
      return tr('Plot ini sudah ditawarkan.');
    case 'bad_price':
      return tr('Harga di luar batas yang diizinkan.');
    case 'no_building':
      return tr('Plot ini tidak punya bangunan.');
    case 'under_construction':
      return tr('Bangunan yang masih dibangun belum bisa dijual.');
    case 'plot_occupied':
      return tr('Plot berbangunan hanya bisa dijual bersama bangunannya.');
    case 'storage_overflow':
      return tr('Gudang penjual tidak muat bila bangunan ini pindah. Coba lagi nanti.');
    default:
      return actionError(r);
  }
}

const row = (k: string, v: string) => el('div', { className: 'mp-plot-row', children: [el('span', { text: k }), el('strong', { text: v })] });

function gameTime(gameMs: number): string {
  const d = toWorldDate(gameMs);
  return tr('Hari {day} · {time}', { day: d.day, time: formatWorldTime(d) });
}

function offerTitle(o: Pick<LandOfferView, 'plotId' | 'building'>): string {
  return o.building
    ? tr('Plot {id} · {name} Lv {n}', { id: o.plotId, name: buildingName(o.building.type), n: o.building.level })
    : tr('Plot {id} · Lahan kosong', { id: o.plotId });
}

/** Judul ringkas untuk daftar (muat di ponsel): jenis bangunan dulu; detail plot di baris kedua. */
function listTitle(o: Pick<LandOfferView, 'building'>): string {
  return o.building ? tr('{name} Lv {n}', { name: buildingName(o.building.type), n: o.building.level }) : tr('Lahan kosong');
}

function offerMeta(o: LandOfferView): string {
  const def = PLOT_BY_ID.get(o.plotId);
  const where = def ? `${zoneName(def.zone)} · ${sizeName(def.size)}` : '';
  return tr('Plot {id} · {where} · {seller}', { id: o.plotId, where, seller: o.sellerName });
}

/** Penawaran yang dirangkai dari data dunia (dipakai lembar plot, bila panel Investasi belum dibuka). */
export function offerFromWorld(model: WorldModel, plotId: string): LandOfferView | null {
  const p = model.plots.get(plotId);
  if (!p?.forSale || !p.ownerUid) return null;
  const b = p.forSale.kind === 'plot_building' ? model.buildings.get(plotId) : undefined;
  const building = b ? { type: b.type, level: b.level, running: b.running, halt: b.halt } : null;
  return {
    id: p.forSale.offerId,
    plotId,
    kind: p.forSale.kind,
    sellerUid: p.ownerUid,
    sellerName: p.ownerName ?? '?',
    price: p.forSale.price,
    bookValue: landBookValue(plotId, building),
    building,
    createdAt: 0,
    createdGameMs: -1,
    mine: p.ownerUid === model.you(),
  };
}

// ---------------------------------------------------------------- detail & beli

export function openLandOfferDetail(ui: UIManager, conn: RoomConnection, model: WorldModel | null, o: LandOfferView, wallet: number): void {
  const def = PLOT_BY_ID.get(o.plotId);
  if (!def) return;
  const rows: HTMLElement[] = [
    row(tr('Penjual'), o.sellerName),
    row(tr('Lokasi'), tr('Plot {id} · {zone}', { id: o.plotId, zone: zoneName(def.zone) })),
    row(tr('Ukuran'), tr('{size} ({n}×{n} ubin)', { size: sizeName(def.size), n: WORLD_CONFIG.plotSizes[def.size].tiles })),
    row(tr('Jenis penawaran'), o.kind === 'plot' ? tr('Plot saja') : tr('Plot + bangunan')),
  ];
  const type = o.building ? BUILDING_BY_ID.get(o.building.type) : undefined;
  if (o.building && type) {
    rows.push(row(tr('Bangunan'), `${buildingName(o.building.type)} · ${tr('Level {n}', { n: o.building.level })}`));
    const cyc = cycleRecipe(type, o.building.level);
    if (cyc) {
      rows.push(row(tr('Kondisi'), haltText(o.building.halt as HaltReason | null, o.building.running)));
      const list = (r: Record<string, number>) => Object.entries(r).map(([k, v]) => `${v} ${goodName(k)}`).join(', ');
      rows.push(row(tr('Per siklus ({h} jam game)', { h: cyc.cycleMinutes / 60 }), (Object.keys(cyc.inputs).length ? `${list(cyc.inputs)} → ` : '') + list(cyc.outputs)));
      rows.push(row(tr('Biaya operasional'), tr('{cost}/siklus', { cost: formatRupiah(cyc.opCost) })));
    } else {
      const extra = o.building.type === 'gudang' ? PRODUCTION_CONFIG.capacityPerWarehouse : PRODUCTION_CONFIG.capacityPerColdStorage;
      rows.push(row(tr('Kapasitas'), tr('+{n} kapasitas gudang', { n: extra })));
      rows.push(row(tr('Perawatan'), tr('{cost}/hari game', { cost: formatRupiah(type.dailyUpkeep) })));
    }
  }
  rows.push(row(tr('Pajak lahan'), tr('{cost}/hari game', { cost: formatRupiah(WORLD_CONFIG.plotSizes[def.size].dailyTax) })));
  rows.push(row(tr('Nilai buku'), formatRupiah(o.bookValue)));
  if (o.createdGameMs >= 0) rows.push(row(tr('Ditawarkan'), gameTime(o.createdGameMs)));
  rows.push(el('div', { className: 'mp-plot-row mp-price-row', children: [el('span', { text: tr('Harga') }), el('strong', { text: formatRupiah(o.price) })] }));

  const notes = [tr('Barang di gudang penjual tidak ikut dijual.')];
  if (o.building) notes.push(tr('Level bangunan ikut. Siklus produksi mulai dari awal setelah serah terima.'));
  notes.push(tr('Pajak lahan menjadi tanggunganmu sejak dibeli.'));

  const myPlots = model ? model.myPlotCount() : 0;
  const blocked = o.mine
    ? tr('Ini penawaranmu sendiri.')
    : wallet < o.price
      ? tr('Saldo tidak cukup.')
      : myPlots >= WORLD_CONFIG.maxPlotsPerPlayer
        ? tr('Kamu sudah memiliki {n} plot (batas maksimal).', { n: WORLD_CONFIG.maxPlotsPerPlayer })
        : null;
  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' }, text: blocked ?? '' });
  const body = el('div', { className: 'mp-form', children: [...rows, el('ul', { className: 'mp-consequences', children: notes.map((t) => el('li', { text: t })) }), error] });

  const detail = ui.openModal({
    title: offerTitle(o),
    body,
    className: 'mp-modal',
    actions: [
      { label: tr('Tutup') },
      // Tombol Beli hanya muncul bila pembelian memang mungkin; alasannya tampil di atas tombol.
      ...(o.mine || blocked
        ? []
        : [
            {
              label: tr('Beli {price}', { price: formatRupiah(o.price) }),
              variant: 'primary' as const,
              onClick: () => {
                confirmBuy(ui, conn, o, wallet, () => detail.close());
                return false;
              },
            },
          ]),
    ],
  });
}

function confirmBuy(ui: UIManager, conn: RoomConnection, o: LandOfferView, wallet: number, done: () => void): void {
  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });
  let busy = false;
  const dialog = ui.openModal({
    title: tr('Konfirmasi pembelian'),
    body: el('div', {
      className: 'mp-form',
      children: [
        el('p', { className: 'mp-muted', text: offerTitle(o) }),
        row(tr('Harga'), formatRupiah(o.price)),
        row(tr('Saldo sekarang'), formatRupiah(wallet)),
        row(tr('Saldo setelah beli'), formatRupiah(wallet - o.price)),
        error,
      ],
    }),
    className: 'mp-modal mp-modal-confirm',
    actions: [
      { label: tr('Batal') },
      {
        label: tr('Beli sekarang'),
        variant: 'primary',
        onClick: () => {
          if (busy) return false;
          busy = true;
          error.textContent = tr('Memproses…');
          void conn.act({ a: 'buyLand', offer: o.id, price: o.price, kind: o.kind, buildingType: o.building?.type ?? null, level: o.building?.level ?? 0 }).then((r) => {
            busy = false;
            if (r.ok) {
              dialog.close();
              done();
              ui.toast(tr('Plot {id} sekarang milikmu.', { id: o.plotId }), 'success');
            } else error.textContent = landActionError(r);
          });
          return false;
        },
      },
    ],
  });
}

// ---------------------------------------------------------------- jual

export function openSellLand(ui: UIManager, conn: RoomConnection, model: WorldModel, plotId: string): void {
  const def = PLOT_BY_ID.get(plotId);
  if (!def) return;
  const b = model.buildings.get(plotId);
  const cons = b ? model.underConstruction(b) : false;
  let kind: LandOfferKind = b ? 'plot_building' : 'plot';
  let price = 0;
  let busy = false;
  const body = el('div', { className: 'mp-form' });
  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });
  const priceInput = el('input', { className: 'mp-qty', attrs: { type: 'number', inputmode: 'numeric', step: '1000', 'aria-label': tr('Harga jual') } }) as HTMLInputElement;
  const summary = el('div', { className: 'mp-form' });

  const book = () => landBookValue(plotId, kind === 'plot_building' && b ? { type: b.type, level: b.level } : null);
  const kindBlock = (k: LandOfferKind): string | null => {
    if (k === 'plot' && b) return tr('Plot ini punya bangunan. "Plot saja" hanya untuk plot kosong (bangunan tidak dihancurkan otomatis).');
    if (k === 'plot_building' && !b) return tr('Plot ini kosong.');
    if (k === 'plot_building' && cons) return tr('Bangunan yang masih dibangun belum bisa dijual.');
    return null;
  };

  const renderSummary = () => {
    const bounds = landPriceBounds(book());
    const ok = price >= bounds.min && price <= bounds.max;
    const { commission, net } = landProceeds(Math.max(0, price));
    summary.replaceChildren(
      el('p', { className: 'mp-note', text: tr('Nilai buku {book}. Harga boleh {min} – {max}.', { book: formatRupiah(book()), min: formatRupiah(bounds.min), max: formatRupiah(bounds.max) }) }),
      row(tr('Komisi ({pct}%)', { pct: Math.round(LAND_CONFIG.commission * 100) }), ok ? `− ${formatRupiah(commission)}` : '-'),
      el('div', { className: 'mp-plot-row mp-price-row', children: [el('span', { text: tr('Kamu terima') }), el('strong', { text: ok ? formatRupiah(net) : '-' })] }),
    );
    if (!busy) error.textContent = price > 0 && !ok ? tr('Harga di luar batas yang diizinkan.') : '';
  };
  priceInput.addEventListener('input', () => {
    price = Math.floor(Number(priceInput.value) || 0);
    renderSummary();
  });

  const render = () => {
    const blockedNow = kindBlock(kind);
    if (!price || blockedNow) {
      price = book();
      priceInput.value = String(price);
    }
    const chips = el('div', {
      className: 'mp-chips mp-seg',
      attrs: { role: 'radiogroup', 'aria-label': tr('Jenis penawaran') },
      children: (['plot', 'plot_building'] as LandOfferKind[]).map((k) =>
        el('button', {
          className: `mp-chip${kind === k ? ' is-on' : ''}`,
          text: k === 'plot' ? tr('Plot saja') : tr('Plot + bangunan'),
          attrs: { type: 'button', role: 'radio', 'aria-checked': String(kind === k), ...(kindBlock(k) ? { disabled: 'disabled' } : {}) },
          onClick: () => {
            if (kindBlock(k)) return;
            kind = k;
            price = 0;
            render();
          },
        }),
      ),
    });
    const reason = kindBlock(kind === 'plot' ? 'plot_building' : 'plot');
    body.replaceChildren(
      row(tr('Lokasi'), tr('Plot {id} · {zone} · {size}', { id: plotId, zone: zoneName(def.zone), size: sizeName(def.size) })),
      row(tr('Bangunan'), b ? `${buildingName(b.type)} · ${tr('Level {n}', { n: b.level })}` : tr('Kosong')),
      chips,
      ...(reason ? [el('p', { className: 'mp-note', text: reason })] : []),
      el('label', { className: 'mp-field', children: [el('span', { className: 'mp-field-label', text: tr('Harga jual') }), priceInput] }),
      summary,
      el('p', { className: 'mp-note', text: kind === 'plot_building' ? tr('Selama ditawarkan, plot & bangunan dikunci: tidak bisa dibongkar atau naik level. Nyala/mati tetap bisa. Barang di gudangmu tidak ikut.') : tr('Selama ditawarkan, plot tidak bisa dibangun.') }),
      error,
    );
    renderSummary();
  };
  if (kindBlock(kind) && !kindBlock(kind === 'plot' ? 'plot_building' : 'plot')) kind = kind === 'plot' ? 'plot_building' : 'plot';
  render();
  const noKind = !!kindBlock('plot') && !!kindBlock('plot_building');
  if (noKind) error.textContent = kindBlock('plot_building') ?? '';

  const dialog = ui.openModal({
    title: tr('Jual plot {id}', { id: plotId }),
    body,
    className: 'mp-modal',
    actions: [
      { label: tr('Batal') },
      {
        label: tr('Terbitkan penawaran'),
        variant: 'primary',
        onClick: () => {
          if (busy || noKind) return false;
          const bounds = landPriceBounds(book());
          if (price < bounds.min || price > bounds.max) {
            error.textContent = tr('Harga di luar batas yang diizinkan.');
            return false;
          }
          busy = true;
          error.textContent = tr('Memproses…');
          void conn.act({ a: 'offerLand', plot: plotId, kind, price }).then((r) => {
            busy = false;
            if (r.ok) {
              dialog.close();
              ui.toast(tr('Plot {id} ditawarkan di Investasi › Peluang.', { id: plotId }), 'success');
            } else error.textContent = landActionError(r);
          });
          return false;
        },
      },
    ],
  });
}

export function cancelLandOffer(ui: UIManager, conn: RoomConnection, offerId: string, plotId: string, error: HTMLElement): void {
  error.textContent = tr('Memproses…');
  void conn.act({ a: 'cancelLandOffer', offer: offerId }).then((r) => {
    error.textContent = r.ok ? '' : landActionError(r);
    if (r.ok) ui.toast(tr('Penawaran plot {id} dibatalkan.', { id: plotId }), 'success', 2000);
  });
}

// ---------------------------------------------------------------- daftar Peluang

type KindFilter = 'all' | 'plot' | 'plot_building';
type PriceFilter = 'all' | 'lt500' | '500to1m' | '1to2m' | 'gt2m';
type SortBy = 'new' | 'cheap' | 'pricey';

export interface LandFilterState {
  q: string;
  kind: KindFilter;
  building: string;
  size: PlotSize | 'all';
  price: PriceFilter;
  sort: SortBy;
}

export const newLandFilter = (): LandFilterState => ({ q: '', kind: 'all', building: 'all', size: 'all', price: 'all', sort: 'new' });

const PRICE_RANGES: Record<PriceFilter, [number, number]> = {
  all: [0, Infinity],
  lt500: [0, 500_000],
  '500to1m': [500_000, 1_000_000],
  '1to2m': [1_000_000, 2_000_000],
  gt2m: [2_000_000, Infinity],
};

export function filterLandOffers(offers: readonly LandOfferView[], f: LandFilterState): LandOfferView[] {
  const q = f.q.trim().toLowerCase();
  const [lo, hi] = PRICE_RANGES[f.price];
  const out = offers.filter((o) => {
    if (f.kind !== 'all' && o.kind !== f.kind) return false;
    if (f.building !== 'all' && o.building?.type !== f.building) return false;
    if (f.size !== 'all' && PLOT_BY_ID.get(o.plotId)?.size !== f.size) return false;
    if (o.price < lo || o.price >= hi) return false;
    if (q) {
      const hay = [o.plotId, o.sellerName, o.building ? buildingName(o.building.type) : tr('Lahan kosong')].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  if (f.sort === 'cheap') out.sort((a, b) => a.price - b.price);
  else if (f.sort === 'pricey') out.sort((a, b) => b.price - a.price);
  else out.sort((a, b) => b.createdAt - a.createdAt);
  return out;
}

export interface LandListCtx {
  ui: UIManager;
  conn: RoomConnection;
  model: () => WorldModel | null;
  wallet: () => number;
}

/** Bagian "Lahan & bangunan" di tab Peluang. `rerender` dipanggil setelah filter berubah. */
export function landOffersSection(ctx: LandListCtx, m: InvestMsg, f: LandFilterState, rerender: () => void): HTMLElement[] {
  const all = m.land.offers.filter((o) => !o.mine);
  const select = <T extends string>(label: string, value: T, options: [T, string][], on: (v: T) => void): HTMLElement => {
    const s = picker({ label, value, options: pairs(options) });
    s.addEventListener('change', () => {
      on(s.value as T);
      rerender();
    });
    return el('label', { className: 'mp-field', children: [el('span', { className: 'mp-field-label', text: label }), s] });
  };
  const search = el('input', { className: 'mp-input mp-search', attrs: { type: 'search', placeholder: tr('Cari plot, bangunan, atau penjual'), value: f.q, 'aria-label': tr('Cari penawaran lahan') } }) as HTMLInputElement;
  // Filter teks dijalankan saat berhenti mengetik / Enter agar fokus tidak hilang di ponsel.
  search.addEventListener('change', () => {
    f.q = search.value;
    rerender();
  });
  const kinds = el('div', {
    className: 'mp-kind-chips',
    children: (
      [
        ['all', tr('Semua')],
        ['plot', tr('Kosong')],
        ['plot_building', tr('Bangunan')],
      ] as [KindFilter, string][]
    ).map(([k, t]) =>
      el('button', {
        className: `mp-chip${f.kind === k ? ' is-on' : ''}`,
        text: t,
        attrs: { type: 'button', 'aria-pressed': String(f.kind === k) },
        onClick: () => {
          f.kind = k;
          rerender();
        },
      }),
    ),
  });
  const extraOn = f.building !== 'all' || f.size !== 'all' || f.price !== 'all' || f.sort !== 'new';
  const more = el('details', {
    className: 'mp-filters',
    attrs: extraOn ? { open: 'open' } : {},
    children: [
      el('summary', { text: extraOn ? tr('Filter & urutan (aktif)') : tr('Filter & urutan') }),
      el('div', {
        className: 'mp-field-row mp-filter-grid',
        children: [
          select(tr('Bangunan'), f.building, [['all', tr('Semua')], ...BUILDING_TYPES.map((t) => [t.id, buildingName(t.id)] as [string, string])], (v) => (f.building = v)),
          select(tr('Ukuran'), f.size, [['all', tr('Semua')], ['small', sizeName('small')], ['medium', sizeName('medium')], ['large', sizeName('large')]], (v) => (f.size = v)),
          select(
            tr('Harga'),
            f.price,
            [
              ['all', tr('Semua')],
              ['lt500', tr('< Rp500rb')],
              ['500to1m', tr('Rp500rb – 1 jt')],
              ['1to2m', tr('Rp1 – 2 jt')],
              ['gt2m', tr('> Rp2 jt')],
            ],
            (v) => (f.price = v),
          ),
          select(
            tr('Urutkan'),
            f.sort,
            [
              ['new', tr('Terbaru')],
              ['cheap', tr('Termurah')],
              ['pricey', tr('Termahal')],
            ],
            (v) => (f.sort = v),
          ),
        ],
      }),
    ],
  });
  const list = filterLandOffers(all, f);
  const model = ctx.model();
  return [
    search,
    kinds,
    more,
    list.length
      ? el('ul', {
          className: 'mp-player-list mp-list-1col',
          children: list.map((o) =>
            el('li', {
              className: 'mp-player mp-listing',
              children: [
                el('span', { className: 'mp-player-text', children: [el('span', { className: 'mp-player-name', text: listTitle(o) }), el('span', { className: 'mp-player-meta', text: offerMeta(o) })] }),
                el('button', {
                  className: 'btn btn-secondary mp-small-btn',
                  text: formatRupiah(o.price),
                  attrs: { type: 'button', 'aria-label': tr('Lihat detail {title}, harga {price}', { title: offerTitle(o), price: formatRupiah(o.price) }) },
                  onClick: () => openLandOfferDetail(ctx.ui, ctx.conn, model, o, ctx.wallet()),
                }),
              ],
            }),
          ),
        })
      : el('p', { className: 'mp-muted', text: all.length ? tr('Tidak ada penawaran yang cocok dengan pencarian atau filter.') : tr('Belum ada lahan yang dijual di room ini.') }),
  ];
}

/** Bagian "Lahan milikku" + riwayat di tab Usahaku. */
export function myLandSection(ctx: LandListCtx, m: InvestMsg, error: HTMLElement): HTMLElement[] {
  const model = ctx.model();
  const mine = model ? [...model.plots.values()].filter((p) => p.ownerUid === model.you()).sort((a, b) => a.id.localeCompare(b.id)) : [];
  const out: HTMLElement[] = [el('h3', { className: 'mp-section-title', text: tr('Lahan milikku') })];
  if (!mine.length) out.push(el('p', { className: 'mp-muted', text: tr('Kamu belum punya plot. Beli plot di peta produksi atau di Peluang.') }));
  else
    out.push(
      el('ul', {
        className: 'mp-player-list mp-list-1col',
        children: mine.map((p) => {
          const b = model!.buildings.get(p.id);
          const offer = m.land.offers.find((o) => o.plotId === p.id && o.mine);
          const title = b ? tr('{name} Lv {n}', { name: buildingName(b.type), n: b.level }) : tr('Lahan kosong');
          const meta = offer
            ? tr('Plot {id} · ditawarkan {price}', { id: p.id, price: formatRupiah(offer.price) })
            : tr('Plot {id} · tidak ditawarkan', { id: p.id });
          return el('li', {
            className: 'mp-player mp-listing',
            children: [
              el('span', { className: 'mp-player-text', children: [el('span', { className: 'mp-player-name', text: title }), el('span', { className: 'mp-player-meta', text: meta })] }),
              offer
                ? el('button', { className: 'btn btn-secondary mp-small-btn', text: tr('Batalkan'), attrs: { type: 'button' }, onClick: () => cancelLandOffer(ctx.ui, ctx.conn, offer.id, p.id, error) })
                : el('button', { className: 'btn btn-secondary mp-small-btn', text: tr('Jual…'), attrs: { type: 'button' }, onClick: () => openSellLand(ctx.ui, ctx.conn, model!, p.id) }),
            ],
          });
        }),
      }),
    );
  out.push(el('h3', { className: 'mp-section-title', text: tr('Riwayat jual beli lahan') }));
  out.push(
    m.land.trades.length
      ? el('ul', {
          className: 'mp-player-list mp-list-1col',
          children: m.land.trades.map((t) => {
            const what = t.buildingType ? tr('Plot {id} · {name} Lv {n}', { id: t.plotId, name: buildingName(t.buildingType), n: t.level }) : tr('Plot {id} · Lahan kosong', { id: t.plotId });
            const meta =
              t.role === 'seller'
                ? tr('Dijual ke {name} · {price} (komisi {fee}) · {when}', { name: t.otherName, price: formatRupiah(t.price), fee: formatRupiah(t.commission), when: gameTime(t.gameMs) })
                : tr('Dibeli dari {name} · {price} · {when}', { name: t.otherName, price: formatRupiah(t.price), when: gameTime(t.gameMs) });
            return el('li', { className: 'mp-player', children: [el('span', { className: 'mp-player-text', children: [el('span', { className: 'mp-player-name', text: what }), el('span', { className: 'mp-player-meta', text: meta })] })] });
          }),
        })
      : el('p', { className: 'mp-muted', text: tr('Belum ada transaksi lahan.') }),
  );
  return out;
}
