/**
 * Panel angkringan pribadi Multiplayer (M3; kualitas & resep sendiri M6).
 *
 * Mode pemilik: Menu & masak, Upgrade, Lokasi, Laporan hari ini.
 * Mode pengunjung: hanya lihat menu & harga (tanpa tombol apa pun yang mengubah data).
 * Semua tombol pemilik hanya MENGIRIM permintaan; isi panel diperbarui dari pesan `stall` server.
 */
import { eventUnitCost } from '../../multiplayer/shared/events/worldEvents';
import { reputationTier } from '../../multiplayer/shared/rivalry/rivalryRules';
import { CATALOG } from '../../data/catalog';
import { locationById } from '../../data/locations';
import { tr } from '../../i18n/i18n';
import type { ActResult, RoomConnection } from '../../multiplayer/client/RoomConnection';
import type { OwnRecipeView, StallMsg } from '../../multiplayer/shared/protocol';
import {
  compatibility,
  maxLicenseFee,
  normalizeRecipeName,
  orderBonus,
  ownAsRecipe,
  QUALITY_CONFIG,
  qualityLabel,
  RECIPE_EXTRA_CHOICES,
  recipeNameOk,
  TIER_BONUS,
  weightedQuality,
  type Tier,
} from '../../multiplayer/shared/quality/qualityRules';
import {
  MP_LOCATIONS,
  MP_RECIPES,
  MP_UPGRADES,
  hashString,
  priceBounds,
  type MpRecipe,
  STALL_CONFIG,
  upgradeBlock,
  upgradeEffect,
  type StallFacts,
} from '../../multiplayer/shared/stall/stallRules';
import { MS_PER_GAME_DAY } from '../../multiplayer/shared/worldClock';
import { upgradeById } from '../../systems/UpgradeSystem';
import { formatRupiah } from '../../utils/formatting';
import { el } from '../dom';
import { pairs, picker } from './Picker';
import type { UIManager } from '../UIManager';
import { goodName } from './ProductionPanels';

export function recipeName(id: string, msg?: StallMsg | null): string {
  const own = msg?.stall.recipes.find((r) => r.id === id);
  if (own) return own.name;
  return CATALOG.recipes.find((r) => r.id === id)?.name ?? id;
}

/** Label mutu (M6) — ditulis eksplisit agar terdeteksi pemeriksa terjemahan. */
function qualityLabelText(q: number): string {
  switch (qualityLabel(q)) {
    case 'Istimewa':
      return tr('Istimewa');
    case 'Bagus':
      return tr('Bagus');
    case 'Standar':
      return tr('Standar');
    case 'Kurang':
      return tr('Kurang');
    default:
      return tr('Buruk');
  }
}

/** "Mutu 72 · Bagus" (M6). */
export function qualityText(q: number): string {
  return tr('Mutu {q} · {label}', { q, label: qualityLabelText(q) });
}

/** Label tingkat kecocokan resep sendiri. */
export function tierText(t: Tier): string {
  switch (t) {
    case 'sangat_cocok':
      return tr('Sangat cocok');
    case 'cocok':
      return tr('Cocok');
    case 'cukup':
      return tr('Cukup cocok');
    case 'kurang':
      return tr('Kurang cocok');
    default:
      return tr('Tidak dapat diproses');
  }
}
export function locationName(id: string): string {
  try {
    return locationById(id).name;
  } catch {
    return id;
  }
}
function upgradeName(id: string): string {
  try {
    return upgradeById(id).name;
  } catch {
    return id;
  }
}

export function stallActionError(r: ActResult): string {
  switch (r.code) {
    case 'insufficient_funds':
      return tr('Saldo tidak cukup.');
    case 'locked':
      return tr('Resep ini belum terbuka.');
    case 'bad_qty':
      return tr('Jumlah porsi melebihi batas sekali masak.');
    case 'bad_price':
      return tr('Harga di luar batas yang diizinkan.');
    case 'owned':
      return tr('Upgrade ini sudah dimiliki.');
    case 'requirements':
      return tr('Syarat upgrade belum terpenuhi.');
    case 'same_location':
      return tr('Angkringanmu sudah di lokasi ini.');
    case 'bad_name':
      return tr('Nama resep 3–24 huruf/angka.');
    case 'name_taken':
      return tr('Kamu sudah punya resep dengan nama ini.');
    case 'recipe_limit':
      return tr('Resep sendiri maksimal {n}. Hapus salah satu dulu.', { n: QUALITY_CONFIG.maxOwnRecipes });
    case 'incompatible':
      return tr('Kombinasi ini tidak dapat diproses.');
    case 'timeout':
      return tr('Server belum menjawab. Periksa koneksi; data akan diperbarui otomatis.');
    default:
      return tr('Gagal diproses.');
  }
}

export interface StallPanelCtx {
  ui: UIManager;
  conn: RoomConnection;
  /** Pesan `stall` terakhir dari server. */
  current: () => StallMsg | null;
  wallet: () => number;
  worldNow: () => number | null;
  /** Daftar pembaru panel yang sedang terbuka (dipanggil saat pesan stall baru datang). */
  refreshers: Set<() => void>;
}

function facts(ctx: StallPanelCtx, msg: StallMsg): StallFacts {
  const now = ctx.worldNow() ?? 0;
  return { upgrades: msg.stall.upgrades, popularity: msg.stall.popularity, balance: ctx.wallet(), daysOpen: Math.floor(now / MS_PER_GAME_DAY) + 1 };
}

/** Buka modal yang isinya dibangun ulang setiap ada data baru dari server. */
function liveModal(ctx: StallPanelCtx, title: string, build: (msg: StallMsg, error: HTMLElement) => HTMLElement[]): void {
  const body = el('div', { className: 'mp-form' });
  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });
  const render = (): void => {
    const msg = ctx.current();
    if (!msg) return;
    const keepScroll = body.parentElement?.scrollTop ?? 0;
    body.replaceChildren(...build(msg, error), error);
    if (body.parentElement) body.parentElement.scrollTop = keepScroll;
  };
  ctx.refreshers.add(render);
  render();
  ctx.ui.openModal({ title, body, className: 'mp-modal', actions: [{ label: tr('Tutup') }], onClose: () => ctx.refreshers.delete(render) });
}

function send(ctx: StallPanelCtx, error: HTMLElement, p: Promise<ActResult>, okText?: string): void {
  error.textContent = tr('Memproses…');
  void p.then((r) => {
    error.textContent = r.ok ? '' : stallActionError(r);
    if (r.ok && okText) ctx.ui.toast(okText, 'success', 1800);
  });
}

/** Menu & masak (pemilik) atau daftar menu (pengunjung). */
export function openMenuPanel(ctx: StallPanelCtx, own: boolean): void {
  liveModal(ctx, own ? tr('Menu & masak') : tr('Menu'), (msg, error) => {
    if (!own) {
      if (!msg.stall.menu.length) return [el('p', { className: 'mp-muted', text: tr('Angkringan ini belum menjual menu apa pun.') })];
      return [
        el('ul', {
          className: 'mp-player-list mp-list-1col',
          children: msg.stall.menu.map((m) =>
            el('li', {
              className: `mp-player${m.available ? ' is-online' : ''}`,
              children: [
                el('span', {
                  className: 'mp-player-text',
                  children: [
                    el('span', { className: 'mp-player-name', text: recipeName(m.recipe, msg) }),
                    el('span', { className: 'mp-player-meta', text: m.available ? (m.quality !== null ? `${tr('Tersedia')} · ${qualityText(m.quality)}` : tr('Tersedia')) : tr('Habis') }),
                  ],
                }),
                el('strong', { text: formatRupiah(m.price) }),
              ],
            }),
          ),
        }),
      ];
    }
    const f = facts(ctx, msg);
    const maxCook = STALL_CONFIG.baseMaxCook + upgradeEffect(f.upgrades, 'maxCookPortions');
    // Daftar resep terbuka dari server (sekali terbuka tetap terbuka) — tidak dihitung ulang dari saldo di client.
    const open = new Set(msg.stall.unlocked);
    const unlocked = MP_RECIPES.filter((r) => open.has(r.id));
    const lockedCount = MP_RECIPES.length - unlocked.length;
    // M6: resep sendiri tampil paling atas (terbuka bila resep dasarnya terbuka).
    const ownList = msg.stall.recipes.flatMap((o) => {
      const rec = viewAsRecipe(o);
      // Resep pinjaman tidak butuh resep dasar terbuka (dan susunannya memang tidak dikirim).
      const licensed = o.ownerUid !== msg.stall.ownerUid;
      return licensed || (o.base !== null && open.has(o.base)) ? [{ rec, own: o }] : [];
    });
    const all = [...ownList, ...unlocked.map((rec) => ({ rec, own: null as OwnRecipeView | null }))];
    const rows = all.map(({ rec: r, own: o }) => {
      const onMenu = msg.stall.menu.find((m) => m.recipe === r.id);
      const stock = (msg.own?.stock ?? []).filter((s) => s.recipe === r.id);
      const qty = stock.reduce((a, s) => a + s.qty, 0);
      const q = stock.length ? weightedQuality(stock) : null;
      const b = priceBounds(r);
      const price = onMenu?.price ?? r.salePrice;
      const step = (d: number) => send(ctx, error, ctx.conn.act({ a: 'setPrice', recipe: r.id, price: Math.min(b.max, Math.max(b.min, price + d)) }));
      const lic = o && o.ownerUid !== msg.stall.ownerUid ? o : null;
      // Modal per porsi = bahan + bayaran lisensi (bila resep pinjaman berlisensi).
      // M9: bahan bawaan mengikuti harga event saat ini; resep sendiri/pinjaman sudah dihitung server dengan event.
      const cost = (o ? o.unitCost : eventUnitCost(r.ingredients, ctx.conn.eventSource(), ctx.worldNow() ?? 0)) + (lic && lic.share === 'licensed' ? lic.fee : 0);
      return el('li', {
        className: 'mp-menu-row',
        children: [
          el('div', {
            className: 'mp-menu-head',
            children: [
              el('span', {
                className: 'mp-player-name',
                children: [el('span', { text: o ? o.name : recipeName(r.id) }), ...(o ? [el('span', { className: `mp-tier is-${o.tier}`, text: tierText(o.tier) })] : [])],
              }),
              el('span', {
                className: 'mp-player-meta',
                text:
                  (lic ? `${tr('Resep {owner}', { owner: lic.ownerName })} · ` : '') +
                  (onMenu ? tr('{n} porsi siap · modal {cost}/porsi', { n: qty, cost: formatRupiah(cost) }) + (q !== null ? ` · ${qualityText(q)}` : '') : tr('Tidak dijual')),
              }),
            ],
          }),
          el('div', {
            className: 'mp-menu-controls',
            children: onMenu
              ? [
                  el('button', { className: 'mp-step', text: '−', attrs: { type: 'button', 'aria-label': tr('Turunkan harga') }, onClick: () => step(-500) }),
                  el('strong', { className: 'mp-price', text: formatRupiah(price) }),
                  el('button', { className: 'mp-step', text: '+', attrs: { type: 'button', 'aria-label': tr('Naikkan harga') }, onClick: () => step(500) }),
                  el('button', {
                    className: 'btn btn-primary mp-cook',
                    text: tr('Masak {n}', { n: Math.min(5, maxCook) }),
                    attrs: { type: 'button', title: formatRupiah(cost * Math.min(5, maxCook)) },
                    onClick: () => {
                      const n = Math.min(5, maxCook);
                      error.textContent = tr('Memproses…');
                      void ctx.conn.act({ a: 'cook', recipe: r.id, qty: n }).then((res) => {
                        // Saldo kurang: sebutkan perkiraan biaya bahan (server sudah mengirim saldo terbaru ke HUD).
                        error.textContent = res.ok
                          ? ''
                          : res.code === 'insufficient_funds'
                            ? tr('Saldo tidak cukup untuk membeli bahan dari pasar NPC (butuh sekitar {cost}). Saldo di atas sudah diperbarui; sewa, pajak & biaya produksi ikut memotong saldo.', { cost: formatRupiah(cost * n) })
                            : stallActionError(res);
                        if (res.ok) ctx.ui.toast(tr('{n} porsi {name} siap dijual.', { n, name: o ? o.name : recipeName(r.id) }), 'success', 1800);
                      });
                    },
                  }),
                  // Racik butuh daftar bahan → tidak tersedia untuk resep pinjaman (bahannya rahasia pemilik).
                  ...(lic
                    ? []
                    : [
                  el('button', {
                    className: 'link-btn',
                    text: tr('🍳 Racik (+mutu)'),
                    attrs: { type: 'button' },
                    onClick: () => openCookMinigame(ctx, r, o ? o.name : recipeName(r.id), Math.min(5, maxCook), cost),
                  }),
                      ]),
                  el('button', { className: 'link-btn', text: tr('Berhenti jual'), attrs: { type: 'button' }, onClick: () => send(ctx, error, ctx.conn.act({ a: 'setPrice', recipe: r.id, price: null })) }),
                ]
              : [el('button', { className: 'btn btn-secondary', text: tr('Jual menu ini'), attrs: { type: 'button' }, onClick: () => send(ctx, error, ctx.conn.act({ a: 'setPrice', recipe: r.id, price: r.salePrice })) })],
          }),
        ],
      });
    });
    return [
      el('p', { className: 'mp-note', text: tr('Bahan diambil dari Gudang dulu; kekurangannya dibeli otomatis dari pasar NPC. Penjualan berjalan 24 jam, juga saat kamu offline.') }),
      el('div', {
        className: 'mp-row-actions',
        children: [el('button', { className: 'btn btn-secondary', text: tr('🧪 Resep sendiri ({n}/{max})', { n: msg.stall.recipes.filter((x) => x.ownerUid === msg.stall.ownerUid).length, max: QUALITY_CONFIG.maxOwnRecipes }), attrs: { type: 'button' }, onClick: () => openRecipeLab(ctx) })],
      }),
      el('ul', { className: 'mp-menu-list', children: rows }),
      ...(lockedCount ? [el('p', { className: 'mp-muted', text: tr('{n} resep lain terbuka lewat popularitas, level usaha, atau saldo.', { n: lockedCount }) })] : []),
    ];
  });
}

const BLOCK_TEXT = (b: string, up: (typeof MP_UPGRADES)[number]): string =>
  b === 'owned'
    ? tr('Dimiliki')
    : b === 'day'
      ? tr('Buka hari ke-{n}', { n: up.requires?.day ?? 0 })
      : b === 'popularity'
        ? tr('Butuh popularitas {n}', { n: up.requires?.popularity ?? 0 })
        : b === 'requires'
          ? tr('Butuh upgrade lain dulu')
          : tr('Saldo kurang');

export function openUpgradePanel(ctx: StallPanelCtx): void {
  liveModal(ctx, tr('Upgrade angkringan'), (msg, error) => {
    const f = facts(ctx, msg);
    const list = [...MP_UPGRADES].sort((a, b) => a.cost - b.cost);
    return [
      el('p', { className: 'mp-note', text: tr('Upgrade tampil di angkringanmu dan terlihat pengunjung. Efek yang berlaku di Multiplayer saat ini: pelanggan datang, kursi, kepuasan, batas masak, level usaha, dan umur porsi.') }),
      el('ul', {
        className: 'mp-player-list',
        children: list.map((u) => {
          const block = upgradeBlock(u, f);
          return el('li', {
            className: `mp-player${block === 'owned' ? ' is-online' : ''}`,
            children: [
              el('span', { className: 'mp-player-text', children: [el('span', { className: 'mp-player-name', text: upgradeName(u.id) }), el('span', { className: 'mp-player-meta', text: block ? BLOCK_TEXT(block, u) : formatRupiah(u.cost) })] }),
              block === null || block === 'funds'
                ? el('button', {
                    className: 'btn btn-secondary',
                    text: tr('Beli'),
                    attrs: { type: 'button', ...(block ? { 'aria-disabled': 'true' } : {}) },
                    onClick: () => (block ? (error.textContent = tr('Saldo tidak cukup.')) : send(ctx, error, ctx.conn.act({ a: 'upgrade', upgrade: u.id }), tr('{name} terpasang.', { name: upgradeName(u.id) }))),
                  })
                : el('span'),
            ],
          });
        }),
      }),
    ];
  });
}

export function openLocationPanel(ctx: StallPanelCtx): void {
  liveModal(ctx, tr('Lokasi angkringan'), (msg, error) => [
    el('p', { className: 'mp-note', text: tr('Pindah lokasi membayar biaya pindah dan menyisakan 70% popularitas. Sewa dibayar otomatis setiap awal hari game.') }),
    el('ul', {
      className: 'mp-player-list',
      children: MP_LOCATIONS.map((l) => {
        const here = l.id === msg.stall.location;
        return el('li', {
          className: `mp-player${here ? ' is-online' : ''}`,
          children: [
            el('span', { className: 'mp-player-text', children: [el('span', { className: 'mp-player-name', text: locationName(l.id) }), el('span', { className: 'mp-player-meta', text: tr('Sewa {rent}/hari · pindah {cost}', { rent: formatRupiah(l.rent), cost: formatRupiah(l.moveCost) }) })] }),
            here
              ? el('strong', { text: tr('Di sini') })
              : el('button', { className: 'btn btn-secondary', text: tr('Pindah'), attrs: { type: 'button' }, onClick: () => send(ctx, error, ctx.conn.act({ a: 'move', location: l.id }), tr('Angkringan pindah ke {name}.', { name: locationName(l.id) })) }),
          ],
        });
      }),
    }),
  ]);
}

/** Label tingkat reputasi (M8). */
export function reputationText(rep: number): string {
  switch (reputationTier(rep)) {
    case 'legend':
      return tr('Legendaris');
    case 'great':
      return tr('Sangat baik');
    case 'good':
      return tr('Baik');
    case 'fair':
      return tr('Cukup');
    default:
      return tr('Kurang');
  }
}

export function openReportPanel(ctx: StallPanelCtx): void {
  liveModal(ctx, tr('Laporan hari ini'), (msg) => {
    const o = msg.own;
    const row = (label: string, value: string) => el('div', { className: 'mp-plot-row', children: [el('span', { text: label }), el('strong', { text: value })] });
    const out = [
      row(tr('Reputasi'), `${msg.stall.reputation} · ${reputationText(msg.stall.reputation)}`),
      row(tr('Pesaing di lokasi ini'), msg.stall.rivals ? tr('{n} angkringan', { n: msg.stall.rivals }) : tr('Belum ada')),
      row(tr('Pelanggan'), String(msg.stall.today.customers)),
      row(tr('Porsi terjual'), String(msg.stall.today.sold)),
      ...(o
        ? [
            row(tr('Pendapatan'), formatRupiah(o.today.revenue)),
            row(tr('Pelanggan pulang (habis/penuh)'), String(o.today.lost)),
            row(tr('Sewa dibayar'), formatRupiah(o.today.rent)),
            row(tr('Porsi terbuang'), String(o.today.wasted)),
          ]
        : []),
    ];
    if (o?.yesterday) out.push(el('h3', { className: 'mp-section-title', text: tr('Kemarin') }), row(tr('Porsi terjual'), String(o.yesterday.sold)), row(tr('Pendapatan'), formatRupiah(o.yesterday.revenue)));
    out.push(el('p', { className: 'mp-note', text: tr('Penjualan dihitung server per jam game dan diperbarui saat angkringan dibuka.') }));
    return out;
  });
}

/**
 * Racik resep sendiri (M6): pilih resep dasar + 1–3 bahan tambahan, lihat kecocokan langsung (dihitung dengan aturan
 * yang sama dengan server), beri nama, lalu "Uji coba & simpan" — server memasak 1 porsi dengan bahan sungguhan.
 */
export function openRecipeLab(ctx: StallPanelCtx): void {
  const msg0 = ctx.current();
  if (!msg0) return;
  // Satu modal saja di layar (ponsel): tutup panel menu sebelum membuka peracik.
  ctx.ui.closeAllModals();
  const openIds = new Set(msg0.stall.unlocked);
  const bases = MP_RECIPES.filter((r) => openIds.has(r.id));
  let base = bases.find((r) => r.id === 'nasi_goreng') ?? bases[0]!;
  let extras: string[] = [];
  let name = '';
  let labTab: 'make' | 'market' = 'make';
  const body = el('div', { className: 'mp-form mp-lab' });
  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });

  const render = (): void => {
    const msg = ctx.current();
    if (!msg) return;
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && body.contains(active)) return; // jangan ganggu saat mengetik nama
    const keep = body.parentElement?.scrollTop ?? 0;
    const c = extras.length ? compatibility(base, extras) : null;
    const preview = extras.length ? ownAsRecipe({ id: 'own_preview', name: 'x', base: base.id, extras }) : null;
    const choices = RECIPE_EXTRA_CHOICES.filter((e) => base.ingredients[e] === undefined);
    const full = msg.stall.recipes.filter((x) => x.ownerUid === msg.stall.ownerUid).length >= QUALITY_CONFIG.maxOwnRecipes;
    const canSave = !!c && c.tier !== 'tidak' && recipeNameOk(normalizeRecipeName(name)) && !full;

    const baseSel = picker({ label: tr('Resep dasar'), value: base.id, options: bases.map((r) => ({ value: r.id, text: recipeName(r.id) })) });
    baseSel.addEventListener('change', () => {
      base = bases.find((r) => r.id === baseSel.value) ?? base;
      extras = extras.filter((e) => base.ingredients[e] === undefined);
      render();
    });
    const addSel = picker({
      label: tr('Tambah bahan'),
      value: '',
      options: [{ value: '', text: tr('＋ Tambah bahan…') }, ...choices.filter((id) => !extras.includes(id)).map((id) => ({ value: id, text: goodName(id) }))],
    });
    addSel.addEventListener('change', () => {
      if (addSel.value && extras.length < QUALITY_CONFIG.maxExtras) extras = [...extras, addSel.value];
      render();
    });
    const nameInput = el('input', { className: 'mp-input', attrs: { type: 'text', maxlength: String(QUALITY_CONFIG.nameMax), placeholder: tr('mis. Nasgor Sosis Mantap'), value: name, 'aria-label': tr('Nama resep') } }) as HTMLInputElement;
    nameInput.addEventListener('input', () => {
      name = nameInput.value;
      saveBtn.toggleAttribute('disabled', !(c && c.tier !== 'tidak' && recipeNameOk(normalizeRecipeName(name)) && !full));
    });

    const noteText: Record<string, string> = {
      tabrakan: tr('Ada rasa yang bertabrakan.'),
      lauk_di_minuman: tr('Lauk tidak cocok untuk minuman.'),
      minuman_di_makanan: tr('Bahan minuman tidak cocok untuk makanan.'),
      banyak_bahan: tr('Makin banyak bahan, makin sulit serasi.'),
    };
    const saveBtn = el('button', {
      className: 'btn btn-primary',
      text: preview ? tr('Uji coba & simpan · {cost}', { cost: formatRupiah(eventUnitCost(preview.ingredients, ctx.conn.eventSource(), ctx.worldNow() ?? 0)) }) : tr('Uji coba & simpan'),
      attrs: { type: 'button', ...(canSave ? {} : { disabled: 'disabled' }) },
      onClick: () => {
        error.textContent = tr('Memproses…');
        void ctx.conn.act({ a: 'createRecipe', base: base.id, extras, name: normalizeRecipeName(name) }).then((r) => {
          error.textContent = r.ok ? '' : stallActionError(r);
          if (r.ok) {
            ctx.ui.toast(tr('Resep "{name}" tersimpan. 1 porsi uji coba siap dijual.', { name: normalizeRecipeName(name) }), 'success', 2400);
            extras = [];
            name = '';
            render();
          }
        });
      },
    });

    const tabs = el('div', {
      className: 'mp-tabs mp-tabs-2',
      attrs: { role: 'tablist' },
      children: (
        [
          ['make', tr('Buat resep')],
          ['market', tr('Resep pemain lain ({n})', { n: msg.own?.recipeMarket.length ?? 0 })],
        ] as const
      ).map(([id, label]) =>
        el('button', {
          className: `mp-chip${labTab === id ? ' is-on' : ''}`,
          text: label,
          attrs: { type: 'button', role: 'tab', 'aria-selected': String(labTab === id) },
          onClick: () => {
            labTab = id;
            error.textContent = '';
            render();
          },
        }),
      ),
    });
    if (labTab === 'market') {
      body.replaceChildren(tabs, ...recipeMarketSection(ctx, msg, error), error);
      if (body.parentElement) body.parentElement.scrollTop = keep;
      return;
    }
    body.replaceChildren(
      tabs,
      el('label', { className: 'mp-field', children: [el('span', { className: 'mp-field-label', text: tr('Resep dasar') }), baseSel] }),
      el('div', {
        className: 'mp-field',
        children: [
          el('span', { className: 'mp-field-label', text: tr('Bahan tambahan ({n}/{max})', { n: extras.length, max: QUALITY_CONFIG.maxExtras }) }),
          ...(extras.length
            ? [
                el('div', {
                  className: 'mp-chips',
                  children: extras.map((id) =>
                    el('button', {
                      className: 'mp-chip is-on',
                      text: `${goodName(id)} ✕`,
                      attrs: { type: 'button', 'aria-label': tr('Hapus {name}', { name: goodName(id) }) },
                      onClick: () => {
                        extras = extras.filter((e) => e !== id);
                        render();
                      },
                    }),
                  ),
                }),
              ]
            : []),
          ...(extras.length < QUALITY_CONFIG.maxExtras ? [addSel] : []),
        ],
      }),
      el('div', {
        className: `mp-lab-result${c ? ` is-${c.tier}` : ''}`,
        attrs: { 'aria-live': 'polite' },
        children: c
          ? [
              el('strong', { text: tierText(c.tier) }),
              el('span', {
                className: 'mp-muted',
                text:
                  c.tier === 'tidak'
                    ? tr('Ganti bahan tambahan.')
                    : tr('Bonus mutu {b} · harga dasar {p}', { b: `${TIER_BONUS[c.tier] > 0 ? '+' : ''}${TIER_BONUS[c.tier]}`, p: formatRupiah(preview!.salePrice) }),
              }),
              ...c.notes.filter((n) => noteText[n]).map((n) => el('span', { className: 'mp-muted', text: noteText[n] })),
            ]
          : [el('span', { className: 'mp-muted', text: tr('Pilih 1–3 bahan tambahan untuk melihat kecocokan.') })],
      }),
      el('label', { className: 'mp-field', children: [el('span', { className: 'mp-field-label', text: tr('Nama resep') }), nameInput] }),
      saveBtn,
      full ? el('p', { className: 'mp-note', text: tr('Resep sendiri maksimal {n}. Hapus salah satu dulu.', { n: QUALITY_CONFIG.maxOwnRecipes }) }) : el('p', { className: 'mp-note', text: tr('Uji coba memasak 1 porsi dengan bahan sungguhan (Gudang dulu, sisanya pasar NPC). Porsinya langsung bisa dijual.') }),
      ...myRecipeSections(ctx, msg, error),
      error,
    );
    if (body.parentElement) body.parentElement.scrollTop = keep;
  };
  ctx.refreshers.add(render);
  render();
  ctx.ui.openModal({ title: tr('Resep sendiri'), body, className: 'mp-modal', actions: [{ label: tr('Tutup') }], onClose: () => ctx.refreshers.delete(render) });
}

function shareText(o: OwnRecipeView): string {
  return o.share === 'public' ? tr('Dibagikan gratis') : o.share === 'licensed' ? tr('Berlisensi {fee}/porsi', { fee: formatRupiah(o.fee) }) : tr('Privat');
}

/** Resepku (dengan pengaturan berbagi) & resep pinjaman (lisensi) di peracik. */
function myRecipeSections(ctx: StallPanelCtx, msg: StallMsg, error: HTMLElement): HTMLElement[] {
  const mine = msg.stall.recipes.filter((o) => o.ownerUid === msg.stall.ownerUid);
  const borrowed = msg.stall.recipes.filter((o) => o.ownerUid !== msg.stall.ownerUid);
  const out: HTMLElement[] = [];
  if (mine.length) {
    out.push(
      el('h3', { className: 'mp-section-title', text: tr('Resepku') }),
      el('ul', {
        className: 'mp-player-list mp-list-1col',
        children: mine.map((o) => {
          const rec = viewAsRecipe(o);
          const maxFee = maxLicenseFee(rec.salePrice);
          const shareSel = picker({
            label: tr('Cara berbagi {name}', { name: o.name }),
            value: o.share,
            options: pairs([
              ['private', tr('Privat')],
              ['public', tr('Gratis untuk pemain lain')],
              ['licensed', tr('Berlisensi (bayar per porsi)')],
            ]),
          });
          const feeInput = el('input', {
            className: 'mp-qty',
            attrs: { type: 'number', min: '100', step: '100', max: String(maxFee), value: String(o.fee || Math.min(1000, maxFee)), inputmode: 'numeric', 'aria-label': tr('Bayaran per porsi') },
          }) as HTMLInputElement;
          const feeWrap = el('label', { className: 'mp-field', children: [el('span', { className: 'mp-field-label', text: tr('Bayaran/porsi (maks. {max})', { max: formatRupiah(maxFee) }) }), feeInput] });
          feeWrap.hidden = o.share !== 'licensed';
          shareSel.addEventListener('change', () => (feeWrap.hidden = shareSel.value !== 'licensed'));
          return el('li', {
            className: 'mp-player mp-recipe-item',
            children: [
              el('span', {
                className: 'mp-player-text',
                children: [
                  el('span', { className: 'mp-player-name', children: [el('span', { text: o.name }), el('span', { className: `mp-tier is-${o.tier}`, text: tierText(o.tier) })] }),
                  el('span', { className: 'mp-player-meta', text: `${recipeName(o.base ?? '')} + ${(o.extras ?? []).map(goodName).join(', ')} · ${shareText(o)}` }),
                ],
              }),
              el('div', {
                className: 'mp-share-row',
                children: [
                  shareSel,
                  feeWrap,
                  el('button', {
                    className: 'btn btn-secondary mp-small-btn',
                    text: tr('Simpan'),
                    attrs: { type: 'button' },
                    onClick: () => {
                      const share = shareSel.value as OwnRecipeView['share'];
                      const fee = share === 'licensed' ? Math.max(0, Math.round(Number(feeInput.value) / 100) * 100) : 0;
                      send(ctx, error, ctx.conn.act({ a: 'shareRecipe', recipe: o.id, share, fee }), share === 'private' ? tr('Resep kembali privat; lisensi dicabut.') : tr('Pengaturan berbagi disimpan.'));
                    },
                  }),
                  el('button', {
                    className: 'link-btn',
                    text: tr('Hapus'),
                    attrs: { type: 'button' },
                    onClick: () => {
                      if (!window.confirm(tr('Hapus resep "{name}"? Porsinya ikut dibuang.', { name: o.name }))) return;
                      send(ctx, error, ctx.conn.act({ a: 'deleteRecipe', recipe: o.id }), tr('Resep dihapus.'));
                    },
                  }),
                ],
              }),
            ],
          });
        }),
      }),
    );
  }
  if (borrowed.length) {
    out.push(
      el('h3', { className: 'mp-section-title', text: tr('Resep pinjaman') }),
      el('ul', {
        className: 'mp-player-list mp-list-1col',
        children: borrowed.map((o) =>
          el('li', {
            className: 'mp-player',
            children: [
              el('span', {
                className: 'mp-player-text',
                children: [
                  el('span', { className: 'mp-player-name', children: [el('span', { text: o.name }), el('span', { className: `mp-tier is-${o.tier}`, text: tierText(o.tier) })] }),
                  el('span', { className: 'mp-player-meta', text: `${tr('Resep {owner}', { owner: o.ownerName })} · ${shareText(o)}` }),
                ],
              }),
              el('button', { className: 'btn btn-secondary mp-small-btn', text: tr('Lepas'), attrs: { type: 'button' }, onClick: () => send(ctx, error, ctx.conn.act({ a: 'dropLicense', recipe: o.id }), tr('Resep dilepas dari menumu.')) }),
            ],
          }),
        ),
      }),
    );
  }
  return out;
}

/** Tab "Resep pemain lain": resep publik/berlisensi di room ini. */
function recipeMarketSection(ctx: StallPanelCtx, msg: StallMsg, error: HTMLElement): HTMLElement[] {
  const list = msg.own?.recipeMarket ?? [];
  if (!list.length) return [el('p', { className: 'mp-muted', text: tr('Belum ada pemain yang membagikan resepnya. Resepmu bisa dibagikan dari tab Buat resep.') })];
  return [
    el('ul', {
      className: 'mp-player-list mp-list-1col',
      children: list.map((o) =>
        el('li', {
          className: 'mp-player',
          children: [
            el('span', {
              className: 'mp-player-text',
              children: [
                el('span', { className: 'mp-player-name', children: [el('span', { text: o.name }), el('span', { className: `mp-tier is-${o.tier}`, text: tierText(o.tier) })] }),
                el('span', { className: 'mp-player-meta', text: `${o.ownerName} · ${tr('modal {cost}/porsi · harga dasar {price}', { cost: formatRupiah(o.unitCost), price: formatRupiah(o.salePrice) })} · ${shareText(o)}` }),
              ],
            }),
            o.licensed
              ? el('button', { className: 'btn btn-secondary mp-small-btn', text: tr('Lepas'), attrs: { type: 'button' }, onClick: () => send(ctx, error, ctx.conn.act({ a: 'dropLicense', recipe: o.id }), tr('Resep dilepas dari menumu.')) })
              : el('button', { className: 'btn btn-primary mp-small-btn', text: tr('Pakai'), attrs: { type: 'button' }, onClick: () => send(ctx, error, ctx.conn.act({ a: 'licenseRecipe', recipe: o.id }), tr('"{name}" masuk ke menumu.', { name: o.name })) }),
          ],
        }),
      ),
    }),
    el('p', { className: 'mp-note', text: tr('Resep berlisensi: bayaran per porsi otomatis masuk ke pemiliknya setiap kamu memasak. Jika pemilik menarik resepnya, menu & porsinya hilang dari angkringanmu.') }),
  ];
}

/**
 * Minigame racik (M6): susun urutan bahan. Server yang menilai urutan → bonus mutu ≤ +5
 * (panaskan → bumbu → bahan utama → pokok → cairan → saus & manis → dingin/segar).
 */
function openCookMinigame(ctx: StallPanelCtx, rec: MpRecipe, name: string, qty: number, costPerPortion: number): void {
  ctx.ui.closeAllModals();
  const ids = Object.keys(rec.ingredients);
  // Acak tetap per resep agar tidak langsung tampil berurutan.
  const shuffled = [...ids].sort((a, b) => hashString(`${rec.id}${a}`) - hashString(`${rec.id}${b}`));
  let order: string[] = [];
  const body = el('div', { className: 'mp-form mp-racik' });
  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });
  const render = (): void => {
    const done = order.length === ids.length;
    body.replaceChildren(
      el('p', { className: 'mp-muted', text: tr('Ketuk bahan sesuai urutan memasak: panaskan → bumbu → bahan utama → nasi/mi/roti → cairan → saus & manis → yang dingin/segar.') }),
      el('ol', { className: 'mp-racik-order', attrs: { 'aria-label': tr('Urutan') }, children: order.map((id) => el('li', { text: goodName(id) })) }),
      el('div', {
        className: 'mp-chips',
        children: shuffled
          .filter((id) => !order.includes(id))
          .map((id) => el('button', { className: 'mp-chip', text: goodName(id), attrs: { type: 'button' }, onClick: () => ((order = [...order, id]), render()) })),
      }),
      el('div', {
        className: 'mp-row-actions',
        children: [
          el('button', { className: 'btn btn-secondary', text: tr('Ulangi'), attrs: { type: 'button', ...(order.length ? {} : { disabled: 'disabled' }) }, onClick: () => ((order = []), render()) }),
          el('button', {
            className: 'btn btn-primary',
            text: tr('Masak {n} · {cost}', { n: qty, cost: formatRupiah(costPerPortion * qty) }),
            attrs: { type: 'button', ...(done ? {} : { disabled: 'disabled' }) },
            onClick: () => {
              error.textContent = tr('Memproses…');
              void ctx.conn.act({ a: 'cook', recipe: rec.id, qty, order }).then((res) => {
                error.textContent = res.ok ? '' : stallActionError(res);
                if (!res.ok) return;
                const bonus = orderBonus(rec.ingredients, order);
                ctx.ui.toast(
                  bonus >= QUALITY_CONFIG.orderBonusFull
                    ? tr('Urutan sempurna! {n} porsi {name} · mutu +{b}', { n: qty, name, b: bonus })
                    : bonus > 0
                      ? tr('Hampir tepat. {n} porsi {name} · mutu +{b}', { n: qty, name, b: bonus })
                      : tr('{n} porsi {name} siap. Urutannya belum tepat (tanpa bonus).', { n: qty, name }),
                  bonus > 0 ? 'success' : 'info',
                  2600,
                );
                ctx.ui.closeAllModals();
              });
            },
          }),
        ],
      }),
      error,
    );
  };
  render();
  ctx.ui.openModal({ title: tr('Racik {name}', { name }), body, className: 'mp-modal', actions: [{ label: tr('Tutup') }] });
}

/** Resep sendiri sebagai MpRecipe untuk tampilan. Resep orang lain: bahan tidak diketahui (rahasia), harga dari server. */
function viewAsRecipe(o: OwnRecipeView): MpRecipe {
  if (o.base !== null && o.extras !== null) {
    const full = ownAsRecipe({ id: o.id, name: o.name, base: o.base, extras: o.extras });
    if (full) return full;
  }
  return { id: o.id, name: o.name, category: o.category, salePrice: o.salePrice, ingredients: {}, unlock: { type: 'start' }, shelfLifeDays: 1 };
}
