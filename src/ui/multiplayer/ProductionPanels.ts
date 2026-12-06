/**
 * UI produksi & gudang Multiplayer (M4).
 *
 * - Panel Gudang: isi gudang pribadi (dari pesan `inv` server), kapasitas, ringkasan hari ini, beli/jual ke pasar NPC.
 * - Bagian produksi di lembar plot: status bangunan, input → output per siklus, nyalakan/matikan, naik level.
 * Semua tombol hanya MENGIRIM permintaan; isi panel diperbarui dari pesan server.
 */
import { npcBuyUnit, npcSellUnit } from '../../multiplayer/shared/events/worldEvents';
import { CATALOG } from '../../data/catalog';
import { tr } from '../../i18n/i18n';
import type { ActResult, RoomConnection } from '../../multiplayer/client/RoomConnection';
import { cycleRecipe, GOOD_BY_ID, GOODS, PRODUCTION_CONFIG, upgradeCost, type HaltReason } from '../../multiplayer/shared/production/productionRules';
import type { BuildingState, InventoryMsg } from '../../multiplayer/shared/protocol';
import { BUILDING_BY_ID } from '../../multiplayer/shared/world/buildings';
import { formatWorldTime, MS_PER_GAME_DAY, toWorldDate } from '../../multiplayer/shared/worldClock';
import { formatRupiah } from '../../utils/formatting';
import { el } from '../dom';
import { picker } from './Picker';
import type { UIManager } from '../UIManager';
import { qualityText, stallActionError } from './StallPanels';

export function goodName(id: string): string {
  const raw: Record<string, string> = { gabah: tr('Gabah'), kedelai: tr('Kedelai'), daging: tr('Daging') };
  return raw[id] ?? CATALOG.ingredients.find((i) => i.id === id)?.name ?? id;
}

export function haltText(h: HaltReason | null, running: boolean): string {
  if (h === 'assist') return tr('Dijeda asisten: hasil melebihi batas gudang');
  if (!running && h !== 'funds') return tr('Dimatikan');
  switch (h) {
    case 'inputs':
      return tr('Berhenti: bahan input kurang');
    case 'storage':
      return tr('Berhenti: gudang penuh');
    case 'funds':
      return tr('Berhenti: saldo tidak cukup untuk biaya');
    case 'paused':
      return tr('Dimatikan');
    default:
      return tr('Berproduksi');
  }
}

export function productionActionError(r: ActResult): string {
  switch (r.code) {
    case 'storage_full':
      return tr('Gudang tidak muat. Bangun Gudang atau jual sebagian barang.');
    case 'not_enough':
      return tr('Barang di gudang tidak cukup.');
    case 'max_level':
      return tr('Bangunan sudah level maksimal.');
    case 'not_ready':
      return tr('Bangunan masih dibangun.');
    case 'not_owner':
      return tr('Bangunan ini bukan milikmu.');
    case 'bad_building':
      return tr('Bangunan ini sudah tidak ada.');
    case 'bad_item':
      return tr('Permintaan tidak valid.');
    default:
      return stallActionError(r);
  }
}

const list = (r: Record<string, number>): string =>
  Object.entries(r)
    .map(([k, v]) => `${v} ${goodName(k)}`)
    .join(', ');

function send(ui: UIManager, error: HTMLElement, p: Promise<ActResult>, okText?: string): void {
  error.textContent = tr('Memproses…');
  void p.then((r) => {
    error.textContent = r.ok ? '' : productionActionError(r);
    if (r.ok && okText) ui.toast(okText, 'success', 1800);
  });
}

/** Baris produksi di lembar plot milik sendiri (atau info publik untuk pemain lain). */
export function productionRows(ui: UIManager, conn: RoomConnection, b: BuildingState, mine: boolean, nowGame: number, wallet: number, error: HTMLElement): HTMLElement[] {
  const type = BUILDING_BY_ID.get(b.type);
  if (!type) return [];
  const row = (k: string, v: string) => el('div', { className: 'mp-plot-row', children: [el('span', { text: k }), el('strong', { text: v })] });
  if (!type.production) {
    const extra = b.type === 'gudang' ? PRODUCTION_CONFIG.capacityPerWarehouse : PRODUCTION_CONFIG.capacityPerColdStorage;
    return [
      row(tr('Fungsi'), b.type === 'gudang' ? tr('+{n} kapasitas gudang', { n: extra }) : tr('+{n} kapasitas, barang mudah basi awet {x}×', { n: extra, x: PRODUCTION_CONFIG.coldShelfMultiplier })),
      ...(mine ? [row(tr('Perawatan'), tr('{cost}/hari game', { cost: formatRupiah(type.dailyUpkeep) }))] : []),
    ];
  }
  const cyc = cycleRecipe(type, b.level)!;
  const rows: HTMLElement[] = [
    row(tr('Produksi'), haltText(b.halt, b.running)),
    row(tr('Per siklus ({h} jam game)', { h: cyc.cycleMinutes / 60 }), (Object.keys(cyc.inputs).length ? `${list(cyc.inputs)} → ` : '') + list(cyc.outputs)),
  ];
  if (!mine) return rows;
  rows.push(row(tr('Biaya operasional'), tr('{cost}/siklus', { cost: formatRupiah(cyc.opCost) })));
  if (b.running && !b.halt && b.readyGameMs <= nowGame) {
    const end = Math.max(b.cycleStartGameMs, b.readyGameMs) + cyc.cycleMinutes * 60_000;
    const pct = Math.max(0, Math.min(100, ((nowGame - (end - cyc.cycleMinutes * 60_000)) / (cyc.cycleMinutes * 60_000)) * 100));
    const d = toWorldDate(end);
    rows.push(
      el('div', { className: 'mp-progress', attrs: { role: 'progressbar', 'aria-valuenow': String(Math.round(pct)), 'aria-valuemin': '0', 'aria-valuemax': '100' }, children: [el('span', { attrs: { style: `width:${pct.toFixed(0)}%` } })] }),
      el('p', { className: 'mp-muted', text: tr('Siklus berikutnya selesai Hari {day} · {time}. Hasil masuk gudang otomatis, juga saat kamu offline.', { day: d.day, time: formatWorldTime(d) }) }),
    );
  }
  if (b.halt === 'inputs') rows.push(el('p', { className: 'mp-note', text: tr('Beli {items} di Gudang, atau hasilkan dari bangunan lain. Produksi lanjut otomatis.', { items: list(cyc.inputs) }) }));
  const cost = upgradeCost(type, b.level);
  const buttons: HTMLElement[] = [
    el('button', {
      className: 'btn btn-secondary',
      text: b.running ? tr('Matikan') : tr('Nyalakan'),
      attrs: { type: 'button' },
      onClick: () => send(ui, error, conn.act({ a: 'toggleBuilding', building: b.id, on: !b.running }), b.running ? tr('Produksi dimatikan.') : tr('Produksi dinyalakan.')),
    }),
  ];
  if (cost !== null) {
    const next = cycleRecipe(type, b.level + 1)!;
    buttons.push(
      el('button', {
        className: 'btn btn-primary',
        text: tr('Naik level {n} · {cost}', { n: b.level + 1, cost: formatRupiah(cost) }),
        attrs: { type: 'button', title: list(next.outputs), ...(wallet < cost || b.readyGameMs > nowGame ? { 'aria-disabled': 'true' } : {}) },
        onClick: () => send(ui, error, conn.act({ a: 'upgradeBuilding', building: b.id }), tr('{name} naik ke level {n}.', { name: type.name, n: b.level + 1 })),
      }),
    );
  }
  rows.push(el('div', { className: 'mp-row-actions', children: buttons }));
  return rows;
}

export interface WarehouseCtx {
  ui: UIManager;
  conn: RoomConnection;
  current: () => InventoryMsg | null;
  worldNow: () => number | null;
  refreshers: Set<() => void>;
}

/** Panel Gudang pribadi. */
export function openWarehouse(ctx: WarehouseCtx): void {
  const body = el('div', { className: 'mp-form' });
  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });
  let buyItem = 'gabah';
  let buyQty = 10;
  // M9: harga NPC mengikuti event dunia (jadwal dihitung dari ID room, sama dengan server).
  const seed = () => ctx.conn.eventSource();
  const gameNow = () => ctx.worldNow() ?? 0;

  const render = (): void => {
    const inv = ctx.current();
    if (!inv) {
      body.replaceChildren(el('p', { className: 'mp-muted', text: tr('Memuat gudang…') }));
      return;
    }
    const now = ctx.worldNow() ?? 0;
    const pct = Math.min(100, (inv.used / Math.max(1, inv.capacity)) * 100);
    const keep = body.parentElement?.scrollTop ?? 0;

    const items = inv.items.length
      ? el('ul', {
          className: 'mp-player-list',
          children: inv.items.map((i) => {
            const good = GOOD_BY_ID.get(i.item);
            const days = Math.max(0, (i.expiresGameMs - now) / MS_PER_GAME_DAY);
            const sellN = Math.min(i.qty, 10);
            return el('li', {
              className: 'mp-player',
              children: [
                el('span', {
                  className: 'mp-player-text',
                  children: [
                    el('span', { className: 'mp-player-name', text: `${goodName(i.item)} · ${i.qty}` }),
                    el('span', {
                      className: 'mp-player-meta',
                      text: `${qualityText(i.quality)} · ${days < 1 ? tr('Sebagian basi kurang dari sehari') : tr('Sebagian basi dalam {n} hari', { n: Math.floor(days) })}`,
                    }),
                  ],
                }),
                ...(good
                  ? [
                      el('button', {
                        className: 'btn btn-secondary mp-small-btn',
                        text: tr('Jual {n} · {sum}', { n: sellN, sum: formatRupiah(npcSellUnit(good, seed(), gameNow()) * sellN) }),
                        attrs: { type: 'button' },
                        onClick: () => send(ctx.ui, error, ctx.conn.act({ a: 'sellGoods', item: i.item, qty: sellN })),
                      }),
                    ]
                  : []),
              ],
            });
          }),
        })
      : el('p', { className: 'mp-muted', text: tr('Gudang kosong. Hasil bangunan produksi masuk ke sini otomatis.') });

    const select = picker({
      label: tr('Barang'),
      value: buyItem,
      options: GOODS.map((g) => {
        const unit = npcBuyUnit(g, seed(), gameNow());
        return { value: g.id, text: goodName(g.id), hint: `${formatRupiah(unit)}${unit !== g.unitPrice ? ' ⚡' : ''}` };
      }),
    });
    select.addEventListener('change', () => (buyItem = select.value));
    const qtyInput = el('input', { className: 'mp-qty', attrs: { type: 'number', min: '1', max: String(PRODUCTION_CONFIG.maxTrade), value: String(buyQty), 'aria-label': tr('Jumlah') } }) as HTMLInputElement;
    qtyInput.addEventListener('input', () => (buyQty = Math.max(1, Math.min(PRODUCTION_CONFIG.maxTrade, Math.floor(Number(qtyInput.value) || 1)))));

    body.replaceChildren(
      el('div', {
        className: 'mp-plot-row',
        children: [el('span', { text: tr('Terisi') }), el('strong', { text: tr('{used} / {cap}', { used: inv.used, cap: inv.capacity }) })],
      }),
      el('div', { className: `mp-progress${pct >= 90 ? ' is-warn' : ''}`, children: [el('span', { attrs: { style: `width:${pct.toFixed(0)}%` } })] }),
      el('p', {
        className: 'mp-muted',
        text: tr('Hari ini: {p} barang dihasilkan · biaya produksi {c} · pajak & perawatan {u} · {w} terbuang', { p: inv.today.produced, c: formatRupiah(inv.today.opCost), u: formatRupiah(inv.today.upkeep), w: inv.today.wasted }),
      }),
      el('h3', { className: 'mp-section-title', text: tr('Isi gudang') }),
      items,
      el('h3', { className: 'mp-section-title', text: tr('Beli dari pasar NPC') }),
      el('div', {
        className: 'mp-buy-row',
        children: [
          select,
          qtyInput,
          el('button', {
            className: 'btn btn-primary',
            text: tr('Beli'),
            attrs: { type: 'button' },
            onClick: () => {
              const g = GOOD_BY_ID.get(buyItem);
              send(ctx.ui, error, ctx.conn.act({ a: 'buyGoods', item: buyItem, qty: buyQty }), g ? tr('{n} {name} masuk gudang.', { n: buyQty, name: goodName(g.id) }) : undefined);
            },
          }),
        ],
      }),
      el('p', { className: 'mp-note', text: tr('Bahan di gudang dipakai lebih dulu saat memasak di angkringan. Jual ke pasar NPC dihargai {p}% harga beli; untuk harga lebih baik, pasang di Pasar.', { p: Math.round(PRODUCTION_CONFIG.npcSellRatio * 100) }) }),
      error,
    );
    if (body.parentElement) body.parentElement.scrollTop = keep;
  };
  ctx.refreshers.add(render);
  render();
  ctx.ui.openModal({ title: tr('Gudang'), body, className: 'mp-modal', actions: [{ label: tr('Tutup') }], onClose: () => ctx.refreshers.delete(render) });
}
