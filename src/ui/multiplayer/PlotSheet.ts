/**
 * Lembar info plot (dunia produksi). Menampilkan informasi PUBLIK (pemilik, jenis, status bangunan),
 * dan untuk pemilik/pembeli: tombol Beli plot / Bangun. Semua tombol hanya mengirim permintaan ke server;
 * hasil (berhasil/ditolak) datang dari server.
 */
import { tr } from '../../i18n/i18n';
import type { ActResult, RoomConnection } from '../../multiplayer/client/RoomConnection';
import type { WorldModel } from '../../multiplayer/client/WorldModel';
import type { BuildingState } from '../../multiplayer/shared/protocol';
import { cycleRecipe } from '../../multiplayer/shared/production/productionRules';
import { BUILDING_BY_ID, buildingsForPlot } from '../../multiplayer/shared/world/buildings';
import { capacityLoss, cycleProgress, DEMOLISH_CONFIG, demolishRefund, investedCost } from '../../multiplayer/shared/world/demolishRules';
import { PLOT_BY_ID, plotPrice, plotTiles, WORLD_CONFIG, type PlotSize, type PlotZone } from '../../multiplayer/shared/world/worldConfig';
import { formatWorldTime, toWorldDate } from '../../multiplayer/shared/worldClock';
import { formatRupiah } from '../../utils/formatting';
import { el } from '../dom';
import { productionRows } from './ProductionPanels';
import { cancelLandOffer, offerFromWorld, openLandOfferDetail, openSellLand } from './LandPanels';
import type { UIManager } from '../UIManager';

export function zoneName(z: PlotZone): string {
  return { farm: tr('Pertanian'), livestock: tr('Peternakan'), industry: tr('Industri'), logistics: tr('Logistik') }[z];
}
export function sizeName(s: PlotSize): string {
  return { small: tr('Kecil'), medium: tr('Sedang'), large: tr('Besar') }[s];
}
export function buildingName(type: string): string {
  const names: Record<string, string> = {
    sawah: tr('Sawah'),
    kebun_sayur: tr('Kebun sayur'),
    peternakan_ayam: tr('Peternakan ayam'),
    penggilingan_padi: tr('Penggilingan padi'),
    pabrik_tahu: tr('Pabrik tahu'),
    pabrik_tempe: tr('Pabrik tempe'),
    olahan_daging: tr('Pengolahan daging'),
    gudang: tr('Gudang'),
    cold_storage: tr('Cold storage'),
  };
  return names[type] ?? type;
}

export function actionError(r: ActResult): string {
  switch (r.code) {
    case 'plot_taken':
      return tr('Plot ini baru saja dibeli pemain lain.');
    case 'plot_limit':
      return tr('Kamu sudah memiliki {n} plot (batas maksimal).', { n: WORLD_CONFIG.maxPlotsPerPlayer });
    case 'reserved':
      return tr('Sisa plot dicadangkan untuk pemain yang belum punya lahan.');
    case 'insufficient_funds':
      return tr('Saldo tidak cukup.');
    case 'not_owner':
      return tr('Plot ini bukan milikmu.');
    case 'plot_occupied':
      return tr('Plot ini sudah ada bangunannya.');
    case 'storage_overflow':
      return tr('Isi gudang tidak muat setelah kapasitasnya berkurang. Jual, masak, atau pindahkan barang dulu.');
    case 'listed':
      return tr('Plot ini sedang ditawarkan. Batalkan penawarannya dulu.');
    case 'bad_building':
      return tr('Bangunan ini sudah tidak ada.');
    case 'bad_type':
    case 'bad_plot':
    case 'unknown_action':
      return tr('Permintaan tidak valid.');
    case 'timeout':
      return tr('Server belum menjawab. Periksa koneksi; status plot akan diperbarui otomatis.');
    default:
      return tr('Gagal diproses.');
  }
}

function gameTimeText(gameMs: number): string {
  const d = toWorldDate(gameMs);
  return tr('Hari {day} · {time}', { day: d.day, time: formatWorldTime(d) });
}

export function openPlotSheet(ui: UIManager, model: WorldModel, conn: RoomConnection, plotId: string, onClose: () => void): void {
  const def = PLOT_BY_ID.get(plotId);
  if (!def) return;
  const tiles = plotTiles(def);
  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });
  const content = el('div', { className: 'mp-form' });
  let busy = false;

  const run = (p: Promise<ActResult>, okText: string): void => {
    if (busy) return;
    busy = true;
    error.textContent = tr('Memproses…');
    void p.then((r) => {
      busy = false;
      if (r.ok) {
        modal.close();
        ui.toast(okText, 'success');
      } else error.textContent = actionError(r);
    });
  };

  // Isi lembar digambar ulang setiap kali plot/bangunan ini berubah di server (mis. setelah Matikan/Nyalakan),
  // jadi status langsung terlihat tanpa menutup panel.
  const render = (): void => {
    const state = model.plots.get(plotId);
    const building = model.buildings.get(plotId);
    const you = model.you();
    const mine = state?.ownerUid === you;
    const free = !state?.ownerUid;
    const rows: HTMLElement[] = [
      el('p', { className: 'mp-plot-meta', text: tr('{zone} · {size} ({n}×{n} ubin)', { zone: zoneName(def.zone), size: sizeName(def.size), n: tiles }) }),
      el('div', {
        className: 'mp-plot-row',
        children: [el('span', { text: tr('Pemilik') }), el('strong', { text: free ? tr('Belum dimiliki') : mine ? tr('Kamu') : (state?.ownerName ?? '?') })],
      }),
    ];
    if (building) {
      const cons = model.underConstruction(building);
      rows.push(
        el('div', { className: 'mp-plot-row', children: [el('span', { text: tr('Bangunan') }), el('strong', { text: `${buildingName(building.type)} · ${tr('Level {n}', { n: building.level })}` })] }),
        el('div', {
          className: 'mp-plot-row',
          children: [el('span', { text: tr('Status') }), el('strong', { text: cons ? tr('Dibangun · selesai {when}', { when: gameTimeText(building.readyGameMs) }) : tr('Berdiri') })],
        }),
      );
      if (!cons) rows.push(...productionRows(ui, conn, building, building.ownerUid === you, conn.worldNow() ?? 0, model.wallet ?? 0, error));
    }
    if (free) {
      const price = plotPrice(def);
      rows.push(el('div', { className: 'mp-plot-row', children: [el('span', { text: tr('Harga') }), el('strong', { text: formatRupiah(price) })] }));
      const blocked =
        (model.wallet ?? 0) < price
          ? tr('Saldo tidak cukup.')
          : model.myPlotCount() >= WORLD_CONFIG.maxPlotsPerPlayer
            ? tr('Kamu sudah memiliki {n} plot (batas maksimal).', { n: WORLD_CONFIG.maxPlotsPerPlayer })
            : model.myPlotCount() > 0 && model.freePlotCount() <= WORLD_CONFIG.reservedForNewcomers
              ? tr('Sisa plot dicadangkan untuk pemain yang belum punya lahan.')
              : null;
      if (blocked && !busy) error.textContent = blocked;
    }
    // M13: status jual & tombol pasar lahan.
    if (state?.forSale) {
      rows.push(
        el('div', {
          className: 'mp-plot-row mp-price-row',
          children: [el('span', { text: state.forSale.kind === 'plot' ? tr('Dijual (plot saja)') : tr('Dijual (plot + bangunan)') }), el('strong', { text: formatRupiah(state.forSale.price) })],
        }),
      );
      const offerId = state.forSale.offerId;
      rows.push(
        mine
          ? el('div', {
              className: 'mp-row-actions',
              children: [el('button', { className: 'btn btn-secondary', text: tr('Batalkan penawaran'), attrs: { type: 'button' }, onClick: () => cancelLandOffer(ui, conn, offerId, plotId, error) })],
            })
          : el('div', {
              className: 'mp-row-actions',
              children: [
                el('button', {
                  className: 'btn btn-primary',
                  text: tr('Lihat penawaran'),
                  attrs: { type: 'button' },
                  onClick: () => {
                    const o = offerFromWorld(model, plotId);
                    if (o) openLandOfferDetail(ui, conn, model, o, model.wallet ?? 0);
                  },
                }),
              ],
            }),
      );
      if (mine) rows.push(el('p', { className: 'mp-note', text: tr('Selama ditawarkan, plot ini tidak bisa dibangun, dibongkar, atau dinaikkan levelnya.') }));
    } else if (mine && !(building && model.underConstruction(building))) {
      rows.push(
        el('div', {
          className: 'mp-row-actions',
          children: [el('button', { className: 'btn btn-secondary', text: tr('Jual plot…'), attrs: { type: 'button' }, onClick: () => openSellLand(ui, conn, model, plotId) })],
        }),
      );
    }
    // Tautan bongkar paling bawah, terpisah dari tombol utama (tidak tertekan tanpa sengaja).
    if (building && building.ownerUid === you && !state?.forSale) {
      const cons = model.underConstruction(building);
      rows.push(
        el('button', {
          className: 'mp-link-danger',
          text: cons ? tr('Batalkan pembangunan…') : tr('Hancurkan bangunan…'),
          attrs: { type: 'button' },
          onClick: () => confirmDemolish(ui, model, conn, building),
        }),
      );
    }
    if (mine && !building && !state?.forSale) {
      const list = el('div', { className: 'mp-build-list' });
      for (const type of buildingsForPlot(def.zone, def.size)) {
        const cant = (model.wallet ?? 0) < type.buildCost;
        list.append(
          el('button', {
            className: 'mp-build-option',
            attrs: { type: 'button', ...(cant ? { 'aria-disabled': 'true' } : {}) },
            children: [
              el('span', { className: 'mp-build-name', text: buildingName(type.id) }),
              el('span', { className: 'mp-build-meta', text: tr('{cost} · {h} jam game', { cost: formatRupiah(type.buildCost), h: Math.round(type.buildMinutes / 60) }) }),
            ],
            onClick: () => {
              if (cant) {
                error.textContent = tr('Saldo tidak cukup.');
                return;
              }
              run(conn.act({ a: 'build', plot: plotId, type: type.id }), tr('Pembangunan {name} dimulai.', { name: buildingName(type.id) }));
            },
          }),
        );
      }
      rows.push(el('h3', { className: 'mp-section-title', text: tr('Bangun di plot ini') }), list);
    }
    rows.push(error);
    content.replaceChildren(...rows);
  };
  render();

  const actions: { label: string; variant?: 'primary' | 'secondary'; onClick?: () => boolean | void }[] = [{ label: tr('Tutup') }];
  if (!model.plots.get(plotId)?.ownerUid) {
    actions.push({
      label: tr('Beli plot'),
      variant: 'primary',
      onClick: () => {
        run(conn.act({ a: 'buyPlot', plot: plotId }), tr('Plot {id} sekarang milikmu.', { id: plotId }));
        return false;
      },
    });
  }
  const off = model.onChange((change, id) => {
    if (change === 'snapshot' || ((change === 'building' || change === 'plot') && id === plotId) || change === 'wallet') render();
  });
  const modal = ui.openModal({
    title: tr('Plot {id}', { id: plotId }),
    body: content,
    className: 'mp-modal',
    actions,
    onClose: () => {
      off();
      onClose();
    },
  });
}

/**
 * Dialog konfirmasi penghancuran (M12). Menyebut semua konsekuensinya sebelum pemain setuju; angka uang kembali
 * dihitung dengan aturan yang sama dengan server (`demolishRules.ts`), tetapi keputusan akhir tetap di server.
 */
function confirmDemolish(ui: UIManager, model: WorldModel, conn: RoomConnection, b: BuildingState): void {
  const type = BUILDING_BY_ID.get(b.type);
  if (!type) return;
  const cons = model.underConstruction(b);
  const now = conn.worldNow() ?? 0;
  const refund = demolishRefund(type, b.level, cons);
  const paid = investedCost(type, b.level);
  const ratio = Math.round((cons ? DEMOLISH_CONFIG.cancelRefundRatio : DEMOLISH_CONFIG.refundRatio) * 100);
  const cyc = cycleRecipe(type, b.level);
  const progress = cyc && b.running && !b.halt && !cons ? Math.floor(cycleProgress(Math.max(b.cycleStartGameMs, b.readyGameMs), cyc.cycleMinutes, now) * 100) : 0;
  const loss = capacityLoss(b.type, cons);
  const name = buildingName(b.type);

  const row = (k: string, v: string) => el('div', { className: 'mp-plot-row', children: [el('span', { text: k }), el('strong', { text: v })] });
  const points: string[] = [tr('Plot {id} tetap milikmu dan bisa dibangun lagi.', { id: b.plotId })];
  if (b.level > 1) points.push(tr('Level {n} ikut hilang.', { n: b.level }));
  if (progress > 0) points.push(tr('Progres siklus produksi yang sedang berjalan ({pct}%) hilang.', { pct: progress }));
  if (cyc && !cons) points.push(tr('Hasil yang sudah jadi tetap ada di gudangmu.'));
  if (loss > 0) points.push(tr('Kapasitas gudang berkurang {n}. Ditolak jika isi gudang tidak muat lagi.', { n: loss }));
  points.push(tr('Pajak, biaya operasional, dan perawatan yang sudah dibayar tidak kembali.'));

  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });
  const body = el('div', {
    className: 'mp-form',
    children: [
      row(tr('Bangunan'), `${name} · ${tr('Level {n}', { n: b.level })}`),
      row(tr('Uang kembali'), formatRupiah(refund)),
      el('p', { className: 'mp-note', text: tr('{pct}% dari {paid} yang sudah kamu bayar untuk bangunan ini.', { pct: ratio, paid: formatRupiah(paid) }) }),
      el('ul', { className: 'mp-consequences', children: points.map((t) => el('li', { text: t })) }),
      error,
    ],
  });
  let busy = false;
  const dialog = ui.openModal({
    title: cons ? tr('Batalkan pembangunan?') : tr('Hancurkan {name}?', { name }),
    body,
    className: 'mp-modal mp-modal-confirm',
    actions: [
      { label: tr('Batal') },
      {
        label: cons ? tr('Batalkan pembangunan') : tr('Hancurkan'),
        variant: 'primary',
        onClick: () => {
          if (busy) return false;
          busy = true;
          error.textContent = tr('Memproses…');
          void conn.act({ a: 'demolish', building: b.id }).then((r) => {
            busy = false;
            if (r.ok) {
              dialog.close();
              ui.toast(cons ? tr('Pembangunan {name} dibatalkan. {refund} kembali ke saldo.', { name, refund: formatRupiah(refund) }) : tr('{name} dihancurkan. {refund} kembali ke saldo.', { name, refund: formatRupiah(refund) }), 'success');
            } else error.textContent = actionError(r);
          });
          return false;
        },
      },
    ],
  });
}
