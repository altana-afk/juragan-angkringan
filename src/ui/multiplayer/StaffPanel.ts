/**
 * Menu Pegawai Multiplayer (M14): pegawaiku (status, gaji, jeda/lanjutkan, berhentikan), rekrut kandidat per
 * spesialisasi, dan riwayat. Semua angka dari pesan `staff` server; tombol hanya mengirim permintaan.
 */
import { tr } from '../../i18n/i18n';
import type { ActResult, RoomConnection } from '../../multiplayer/client/RoomConnection';
import { cookJobsPerHour, PRODUCTION_STAFF_LIMITS, STAFF_CONFIG, STAFF_SPECS, STALL_STAFF_LIMITS, tierDef, type StaffSpec, type StaffTier } from '../../multiplayer/shared/staff/staffRules';
import type { StaffMsg } from '../../multiplayer/shared/protocol';
import { MS_PER_GAME_DAY, MS_PER_GAME_HOUR } from '../../multiplayer/shared/worldClock';
import { formatRupiah } from '../../utils/formatting';
import { el } from '../dom';
import type { UIManager } from '../UIManager';
import { actionError, buildingName } from './PlotSheet';
import { goodName } from './ProductionPanels';
import { recipeName } from './StallPanels';

export interface StaffCtx {
  ui: UIManager;
  conn: RoomConnection;
  staff: () => StaffMsg | null;
  wallet: () => number;
  refreshers: Set<() => void>;
}

type Tab = 'mine' | 'hire' | 'log';

export function specName(s: StaffSpec): string {
  return { stall: tr('Asisten Angkringan'), promo: tr('Asisten Promosi'), production: tr('Asisten Produksi') }[s];
}
function specShort(s: StaffSpec): string {
  return { stall: tr('Angkringan'), promo: tr('Promosi'), production: tr('Produksi') }[s];
}
function specJob(s: StaffSpec): string {
  return {
    stall: tr('Memasak menu otomatis saat stok menipis, sesuai aturan yang kamu atur per menu. Bahan tetap dipakai dan dibayar.'),
    promo: tr('Mempromosikan angkringanmu terus-menerus. Pelanggan tambahan tidak melebihi kursi yang tersedia.'),
    production: tr('Mengurus gudang produksi: menjual barang yang hampir basi dan membeli bahan input, sesuai batas yang kamu atur.'),
  }[s];
}
export function tierText(t: StaffTier): string {
  return { pemula: tr('Pemula'), terampil: tr('Terampil'), ahli: tr('Ahli') }[t];
}
/** Kemampuan tingkat ini dalam satu kalimat. */
export function skillText(spec: StaffSpec, tier: StaffTier): string {
  const d = tierDef(spec, tier);
  if (spec === 'stall') return tr('Masak {min} menit game · {n} menu sekaligus · hingga {jobs} masakan per jam game', { min: d.cookMinutes ?? 0, n: d.parallelMenus ?? 1, jobs: cookJobsPerHour(tier) });
  if (spec === 'promo') return tr('+{pct}% peluang pelanggan datang', { pct: Math.round((d.arrivalBonus ?? 0) * 100) });
  return tr('Memeriksa gudang tiap {h} jam game', { h: d.checkHours ?? 1 });
}

function staffError(r: ActResult): string {
  switch (r.code) {
    case 'staff_exists':
      return tr('Kamu sudah punya pegawai untuk spesialisasi ini. Berhentikan dulu untuk mengganti.');
    case 'offer_changed':
      return tr('Kandidat sudah berganti. Lihat daftar kandidat yang baru.');
    case 'staff_gone':
      return tr('Pegawai ini sudah tidak bekerja untukmu.');
    case 'bad_slot':
    case 'bad_spec':
      return tr('Kandidat tidak ditemukan.');
    default:
      return actionError(r);
  }
}

function failText(reason: string, items: string): string {
  switch (reason) {
    case 'bahan':
      return tr('bahan di gudang kurang ({items})', { items: items.split(',').filter(Boolean).map(goodName).join(', ') });
    case 'anggaran':
      return tr('anggaran belanja hari ini habis');
    case 'saldo':
      return tr('saldo tidak cukup');
    case 'terkunci':
      return tr('resep belum terbuka');
    default:
      return tr('resep tidak ditemukan');
  }
}

function prodFailText(reason: string): string {
  switch (reason) {
    case 'not_allowed':
      return tr('bahan ini tidak diizinkan untuk dibeli');
    case 'price':
      return tr('harga pasar di atas batas');
    case 'qty_limit':
      return tr('batas jumlah beli hari ini tercapai');
    case 'storage':
      return tr('gudang tidak muat');
    case 'budget':
      return tr('anggaran hari ini habis');
    case 'funds':
      return tr('saldo tidak cukup');
    case 'reserved':
      return tr('stok dicadangkan untuk produksi/masak');
    case 'over_cap':
      return tr('melebihi batas, tapi tidak diizinkan dijual');
    default:
      return reason;
  }
}

function logText(e: StaffMsg['log'][number], menu: StaffMsg['menu']): string {
  const who = `${e.name} (${specShort(e.spec)})`;
  const dish = (id: string) => menu.items.find((m) => m.id === id && m.own)?.name ?? recipeName(id);
  switch (e.kind) {
    case 'cook': {
      const [id = '', jobs = '1'] = (e.detail ?? '').split(':');
      return tr('{who} memasak {n} porsi {dish} ({times}×)', { who, n: e.amount, dish: dish(id), times: Number(jobs) });
    }
    case 'cook_fail': {
      const [id = '', reason = '', items = ''] = (e.detail ?? '').split(':');
      return tr('{who} tidak bisa memasak {dish}: {reason}', { who, dish: dish(id), reason: failText(reason, items) });
    }
    case 'settings':
      return e.spec === 'production' ? tr('Pengaturan asisten produksi diubah · {n} aktivitas aktif', { n: e.amount }) : tr('Aturan masak otomatis diubah · {n} menu aktif', { n: e.amount });
    case 'sell_expiring': {
      const [item = '', n = '0'] = (e.detail ?? '').split(':');
      return tr('{who} menjual {n} {item} yang hampir basi · {total}', { who, n: Number(n), item: goodName(item), total: formatRupiah(e.amount) });
    }
    case 'sell_excess': {
      const [item = '', n = '0'] = (e.detail ?? '').split(':');
      return tr('{who} menjual kelebihan {n} {item} · {total}', { who, n: Number(n), item: goodName(item), total: formatRupiah(e.amount) });
    }
    case 'buy_input': {
      const [item = '', n = '0'] = (e.detail ?? '').split(':');
      return tr('{who} membeli {n} {item} · {total}', { who, n: Number(n), item: goodName(item), total: formatRupiah(e.amount) });
    }
    case 'prod_pause': {
      const [plot = '', item = ''] = (e.detail ?? '').split(':');
      return tr('{who} menjeda bangunan di {plot}: {item} melebihi batas gudang', { who, plot, item: goodName(item) });
    }
    case 'prod_resume':
      return tr('{who} menjalankan lagi bangunan di {plot}', { who, plot: e.detail ?? '' });
    case 'storage_warn':
      return tr('{who}: gudang sudah terisi {n}%', { who, n: e.amount });
    case 'prod_fail': {
      const [item = '', reason = ''] = (e.detail ?? '').split(':');
      return tr('{who} tidak bisa mengurus {item}: {reason}', { who, item: goodName(item), reason: prodFailText(reason) });
    }
    case 'hire':
      return tr('{who} direkrut · {cost}', { who, cost: formatRupiah(e.amount) });
    case 'fire':
      return tr('{who} diberhentikan', { who });
    case 'pause':
      return tr('{who} dijeda', { who });
    case 'resume':
      return tr('{who} bekerja lagi', { who });
    case 'wage':
      return tr('Gaji {who} · {n} hari · {total}', { who, n: Number(e.detail ?? 1), total: formatRupiah(e.amount) });
    case 'strike':
      return tr('{who} mogok: gaji tidak terbayar', { who });
    case 'back':
      return tr('{who} bekerja lagi setelah gaji dibayar', { who });
    case 'quit':
      return tr('{who} keluar karena gaji tertunggak', { who });
    default:
      return who;
  }
}

function dayText(gameMs: number): string {
  return tr('Hari {day}', { day: Math.floor(gameMs / (24 * MS_PER_GAME_HOUR)) + 1 });
}

export function openStaff(ctx: StaffCtx): void {
  let tab: Tab = 'mine';
  let hireSpec: StaffSpec = 'stall';
  const body = el('div', { className: 'mp-form' });
  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });

  const send = (p: Promise<ActResult>, okText: string) => {
    error.textContent = tr('Memproses…');
    void p.then((r) => {
      error.textContent = r.ok ? '' : staffError(r);
      if (r.ok) ctx.ui.toast(okText, 'success', 2000);
    });
  };

  const tabs = (): HTMLElement =>
    el('div', {
      className: 'mp-tabs is-three',
      attrs: { role: 'tablist' },
      children: (
        [
          ['mine', tr('Pegawaiku')],
          ['hire', tr('Rekrut')],
          ['log', tr('Riwayat')],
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

  const statusText = (e: StaffMsg['employees'][number]) =>
    e.status === 'active'
      ? tr('Bekerja')
      : e.status === 'paused'
        ? tr('Dijeda · tidak digaji')
        : tr('Mogok · gaji tertunggak {n} hari (keluar setelah {max})', { n: e.unpaidDays, max: STAFF_CONFIG.quitAfterUnpaidDays });

  // ---------------------------------------------------------------- Pegawaiku
  const mineTab = (m: StaffMsg): HTMLElement[] => {
    const total = m.employees.filter((e) => e.status !== 'paused').reduce((a, e) => a + e.wage, 0);
    const stat = (label: string, value: string) => el('div', { className: 'mp-stat', children: [el('span', { text: label }), el('strong', { text: value })] });
    return [
      el('div', { className: 'mp-stat-row', children: [stat(tr('Pegawai'), `${m.employees.length}/${STAFF_SPECS.length}`), stat(tr('Gaji per hari game'), formatRupiah(total))] }),
      el('div', {
        className: 'mp-staff-cards is-mine',
        children: STAFF_SPECS.map((spec) => {
          const e = m.employees.find((x) => x.spec === spec);
          if (!e)
            return el('div', {
              className: 'mp-staff-card',
              children: [
                el('div', { className: 'mp-staff-head', children: [el('strong', { text: specName(spec) })] }),
                el('p', { className: 'mp-note', text: specJob(spec) }),
                el('div', {
                  className: 'mp-row-actions',
                  children: [
                    el('button', {
                      className: 'btn btn-secondary',
                      text: tr('Lihat kandidat'),
                      attrs: { type: 'button' },
                      onClick: () => {
                        hireSpec = spec;
                        tab = 'hire';
                        render();
                      },
                    }),
                  ],
                }),
              ],
            });
          return el('div', {
            className: 'mp-staff-card',
            children: [
              el('div', { className: 'mp-staff-head', children: [el('strong', { text: e.name }), el('span', { className: `mp-tier is-${e.tier}`, text: tierText(e.tier) })] }),
              el('span', { className: 'mp-staff-role', text: specName(spec) }),
              el('span', { className: `mp-staff-status is-${e.status}`, text: statusText(e) }),
              el('p', { className: 'mp-note', text: `${skillText(spec, e.tier)} · ${tr('{wage}/hari game', { wage: formatRupiah(e.wage) })}` }),
              ...(spec === 'promo' ? promoDetails(m, e, () => send(ctx.conn.act({ a: 'pauseStaff', employee: e.id, paused: e.status !== 'paused' }), e.status === 'paused' ? tr('Promosi berjalan lagi.') : tr('Promosi dihentikan sementara.'))) : []),
              ...(spec === 'stall' && e.settings
                ? [stallSummary(m, e), el('button', { className: 'btn btn-primary mp-staff-main', text: tr('Atur masak otomatis'), attrs: { type: 'button' }, onClick: () => openStallRules(ctx, e.id) })]
                : []),
              ...(spec === 'production' && e.prodSettings
                ? [prodSummary(e, m), el('button', { className: 'btn btn-primary mp-staff-main', text: tr('Atur asisten produksi'), attrs: { type: 'button' }, onClick: () => openProdSettings(ctx, e.id) })]
                : []),
              el('div', {
                className: 'mp-row-actions',
                children: [
                  ...(spec === 'promo' ? [] : [el('button', {
                    className: 'btn btn-secondary',
                    text: e.status === 'paused' ? tr('Lanjutkan') : tr('Jeda'),
                    attrs: { type: 'button' },
                    onClick: () => send(ctx.conn.act({ a: 'pauseStaff', employee: e.id, paused: e.status !== 'paused' }), e.status === 'paused' ? tr('{name} bekerja lagi.', { name: e.name }) : tr('{name} dijeda.', { name: e.name })),
                  })]),
                  el('button', { className: 'btn btn-secondary', text: tr('Berhentikan…'), attrs: { type: 'button' }, onClick: () => confirmFire(e) }),
                ],
              }),
            ],
          });
        }),
      }),
      el('p', { className: 'mp-note', text: tr('Gaji dipotong setiap hari game, juga saat kamu offline. Pegawai yang dijeda tidak bekerja dan tidak digaji. Gaji tertunggak membuat pegawai mogok; {n} hari berturut-turut, ia keluar.', { n: STAFF_CONFIG.quitAfterUnpaidDays }) }),
    ];
  };

  const confirmFire = (e: StaffMsg['employees'][number]) => {
    const err = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });
    let busy = false;
    const d = ctx.ui.openModal({
      title: tr('Berhentikan {name}?', { name: e.name }),
      body: el('div', { className: 'mp-form', children: [el('p', { className: 'mp-muted', text: tr('{name} berhenti bekerja sebagai {role}. Biaya rekrut tidak kembali; gaji berhenti mulai sekarang.', { name: e.name, role: specName(e.spec) }) }), err] }),
      className: 'mp-modal mp-modal-confirm',
      actions: [
        { label: tr('Batal') },
        {
          label: tr('Berhentikan'),
          variant: 'primary',
          onClick: () => {
            if (busy) return false;
            busy = true;
            err.textContent = tr('Memproses…');
            void ctx.conn.act({ a: 'fireStaff', employee: e.id }).then((r) => {
              busy = false;
              if (r.ok) {
                d.close();
                ctx.ui.toast(tr('{name} diberhentikan.', { name: e.name }), 'success', 2000);
              } else err.textContent = staffError(r);
            });
            return false;
          },
        },
      ],
    });
  };

  // ---------------------------------------------------------------- Rekrut
  const hireTab = (m: StaffMsg): HTMLElement[] => {
    const now = ctx.conn.worldNow() ?? 0;
    const realMin = Math.max(1, Math.ceil((m.nextDayGameMs - now) / 96 / 60_000));
    const have = m.employees.find((e) => e.spec === hireSpec);
    const chips = el('div', {
      className: 'mp-kind-chips',
      attrs: { role: 'tablist', 'aria-label': tr('Spesialisasi') },
      children: STAFF_SPECS.map((s) =>
        el('button', {
          className: `mp-chip${hireSpec === s ? ' is-on' : ''}`,
          text: specShort(s),
          attrs: { type: 'button', role: 'tab', 'aria-selected': String(hireSpec === s) },
          onClick: () => {
            hireSpec = s;
            error.textContent = '';
            render();
          },
        }),
      ),
    });
    const cards = m.candidates[hireSpec].map((c) => {
      const cant = !!have || ctx.wallet() < c.hireCost;
      return el('div', {
        className: 'mp-staff-card',
        children: [
          el('div', { className: 'mp-staff-head', children: [el('strong', { text: c.name }), el('span', { className: `mp-tier is-${c.tier}`, text: tierText(c.tier) })] }),
          el('p', { className: 'mp-note', text: skillText(hireSpec, c.tier) }),
          el('div', { className: 'mp-plot-row', children: [el('span', { text: tr('Gaji') }), el('strong', { text: tr('{wage}/hari game', { wage: formatRupiah(c.wage) }) })] }),
          el('div', { className: 'mp-plot-row', children: [el('span', { text: tr('Biaya rekrut') }), el('strong', { text: formatRupiah(c.hireCost) })] }),
          ...(have
            ? []
            : [
                el('button', {
                  className: `btn ${cant ? 'btn-secondary' : 'btn-primary'}`,
                  text: tr('Rekrut'),
                  attrs: { type: 'button', ...(cant ? { 'aria-disabled': 'true' } : {}) },
                  onClick: () => {
                    if (cant) {
                      error.textContent = tr('Saldo tidak cukup.');
                      return;
                    }
                    confirmHire(c);
                  },
                }),
              ]),
        ],
      });
    });
    return [
      chips,
      el('p', { className: 'mp-muted', text: specJob(hireSpec) }),
      ...(have ? [el('p', { className: 'mp-note', text: tr('Kamu sudah punya {role} ({name}). Berhentikan dulu bila ingin mengganti.', { role: specName(hireSpec), name: have.name }) })] : []),
      el('div', { className: 'mp-staff-cards is-candidates', children: cards }),
      el('p', { className: 'mp-note', text: tr('Kandidat baru datang setiap hari game (±{min} menit lagi).', { min: realMin }) }),
    ];
  };

  const confirmHire = (c: StaffMsg['candidates'][StaffSpec][number]) => {
    const err = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });
    const row = (k: string, v: string) => el('div', { className: 'mp-plot-row', children: [el('span', { text: k }), el('strong', { text: v })] });
    let busy = false;
    const d = ctx.ui.openModal({
      title: tr('Rekrut {name}?', { name: c.name }),
      body: el('div', {
        className: 'mp-form',
        children: [
          row(tr('Peran'), specName(c.spec)),
          row(tr('Tingkat'), tierText(c.tier)),
          row(tr('Kemampuan'), skillText(c.spec, c.tier)),
          row(tr('Biaya rekrut'), formatRupiah(c.hireCost)),
          row(tr('Gaji'), tr('{wage}/hari game', { wage: formatRupiah(c.wage) })),
          row(tr('Saldo setelah rekrut'), formatRupiah(ctx.wallet() - c.hireCost)),
          el('p', { className: 'mp-note', text: tr('Biaya rekrut menutup hari ini. Gaji dipotong mulai hari game berikutnya, juga saat kamu offline.') }),
          err,
        ],
      }),
      className: 'mp-modal mp-modal-confirm',
      actions: [
        { label: tr('Batal') },
        {
          label: tr('Rekrut'),
          variant: 'primary',
          onClick: () => {
            if (busy) return false;
            busy = true;
            err.textContent = tr('Memproses…');
            void ctx.conn.act({ a: 'hireStaff', spec: c.spec, slot: c.slot, day: c.day }).then((r) => {
              busy = false;
              if (r.ok) {
                d.close();
                tab = 'mine';
                render();
                ctx.ui.toast(tr('{name} sekarang bekerja untukmu.', { name: c.name }), 'success', 2000);
              } else err.textContent = staffError(r);
            });
            return false;
          },
        },
      ],
    });
  };

  // ---------------------------------------------------------------- Riwayat
  const logTab = (m: StaffMsg): HTMLElement[] =>
    m.log.length
      ? [
          el('ul', {
            className: 'mp-player-list mp-list-1col mp-staff-log',
            children: m.log.map((e) =>
              el('li', { className: 'mp-player', children: [el('span', { className: 'mp-player-text', children: [el('span', { className: 'mp-player-name', text: logText(e, m.menu) }), el('span', { className: 'mp-player-meta', text: dayText(e.gameMs) })] })] }),
            ),
          }),
        ]
      : [el('p', { className: 'mp-muted', text: tr('Belum ada riwayat pegawai.') })];

  function render(): void {
    const m = ctx.staff();
    const keep = body.parentElement?.scrollTop ?? 0;
    if (!m) {
      body.replaceChildren(el('p', { className: 'mp-muted', text: tr('Memuat pegawai…') }));
      return;
    }
    const content = tab === 'mine' ? mineTab(m) : tab === 'hire' ? hireTab(m) : logTab(m);
    body.replaceChildren(tabs(), ...content, error);
    if (body.parentElement) body.parentElement.scrollTop = keep;
  }

  ctx.refreshers.add(render);
  ctx.conn.viewStaff(true);
  render();
  ctx.ui.openModal({
    title: tr('Pegawai'),
    body,
    className: 'mp-modal mp-modal-wide mp-modal-staff',
    actions: [{ label: tr('Tutup') }],
    onClose: () => {
      ctx.refreshers.delete(render);
      ctx.conn.viewStaff(false);
    },
  });
}

/** Ringkasan aturan Asisten Angkringan di kartunya. */
function stallSummary(m: StaffMsg, e: StaffMsg['employees'][number]): HTMLElement {
  const s = e.settings!;
  const active = Object.entries(s.rules).filter(([id, r]) => r.on && m.menu.items.some((x) => x.id === id)).length;
  const text = active
    ? tr('{n} menu dimasak otomatis · {mode}', { n: active, mode: s.allowBuy ? tr('boleh beli bahan (sisa anggaran {left})', { left: formatRupiah(Math.max(0, s.dailyBudget - s.spentToday)) }) : tr('bahan dari gudang saja') })
    : tr('Belum ada menu yang dimasak otomatis.');
  return el('p', { className: `mp-staff-rules${active ? '' : ' is-empty'}`, text });
}

/**
 * Pengaturan Asisten Angkringan (M15): per menu aktif/mati, "jika stok ≤" & "masak sebanyak"; sumber bahan
 * (gudang saja / boleh beli dengan anggaran harian). Semua angka dibatasi lagi oleh server.
 */
function openStallRules(ctx: StaffCtx, employeeId: string): void {
  const m = ctx.staff();
  const e = m?.employees.find((x) => x.id === employeeId);
  if (!m || !e?.settings) return;
  const rules = new Map(Object.entries(e.settings.rules).map(([id, r]) => [id, { ...r }]));
  let allowBuy = e.settings.allowBuy;
  let budget = e.settings.dailyBudget;
  let filter = '';
  const max = m.menu.maxCook;
  const list = el('div', { className: 'mp-rule-list' });
  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });
  const name = (it: StaffMsg['menu']['items'][number]) => (it.own ? it.name : recipeName(it.id));

  const num = (label: string, value: number, min: number, maxV: number, on: (n: number) => void) => {
    const input = el('input', { className: 'mp-qty', attrs: { type: 'number', inputmode: 'numeric', min: String(min), max: String(maxV), value: String(value), 'aria-label': label } }) as HTMLInputElement;
    input.addEventListener('input', () => on(Math.max(min, Math.min(maxV, Math.floor(Number(input.value) || 0)))));
    return el('label', { className: 'mp-field', children: [el('span', { className: 'mp-field-label', text: label }), input] });
  };

  const renderList = () => {
    const items = m.menu.items.filter((it) => !filter || name(it).toLowerCase().includes(filter));
    list.replaceChildren(
      ...(items.length
        ? items.map((it) => {
            const r = rules.get(it.id) ?? { on: false, trigger: STALL_STAFF_LIMITS.defaultTrigger, qty: Math.min(STALL_STAFF_LIMITS.defaultQty, max) };
            const sw = el('button', {
              className: `mp-switch${r.on ? ' is-on' : ''}`,
              attrs: { type: 'button', role: 'switch', 'aria-checked': String(r.on), 'aria-label': tr('Masak otomatis {name}', { name: name(it) }) },
              children: [el('span', { className: 'mp-switch-knob' })],
              onClick: () => {
                rules.set(it.id, { ...r, on: !r.on });
                renderList();
              },
            });
            return el('div', {
              className: `mp-rule${r.on ? ' is-on' : ''}`,
              children: [
                el('div', { className: 'mp-rule-head', children: [el('span', { className: 'mp-rule-name', children: [el('strong', { text: name(it) }), el('span', { className: 'mp-rule-stock', text: tr('Stok {n} porsi', { n: it.stock }) })] }), sw] }),
                ...(r.on
                  ? [
                      el('div', {
                        className: 'mp-field-row',
                        children: [
                          num(tr('Jika stok ≤'), r.trigger, 0, STALL_STAFF_LIMITS.maxTrigger, (n) => rules.set(it.id, { ...rules.get(it.id)!, trigger: n })),
                          num(tr('Masak (maks. {n})', { n: max }), Math.min(r.qty, max), 1, max, (n) => rules.set(it.id, { ...rules.get(it.id)!, qty: n })),
                        ],
                      }),
                    ]
                  : []),
              ],
            });
          })
        : [el('p', { className: 'mp-muted', text: m.menu.items.length ? tr('Tidak ada menu yang cocok.') : tr('Menu angkringanmu masih kosong. Masak sekali dari Menu & masak agar menu muncul di sini.') })]),
    );
  };

  const source = el('div', {});
  const renderSource = () => {
    const chips = el('div', {
      className: 'mp-chips mp-seg',
      attrs: { role: 'radiogroup', 'aria-label': tr('Sumber bahan') },
      children: (
        [
          [false, tr('Gudang saja')],
          [true, tr('Boleh beli kekurangan')],
        ] as [boolean, string][]
      ).map(([v, t]) =>
        el('button', {
          className: `mp-chip${allowBuy === v ? ' is-on' : ''}`,
          text: t,
          attrs: { type: 'button', role: 'radio', 'aria-checked': String(allowBuy === v) },
          onClick: () => {
            allowBuy = v;
            renderSource();
          },
        }),
      ),
    });
    source.replaceChildren(
      chips,
      el('p', {
        className: 'mp-note',
        text: allowBuy
          ? tr('Bahan diambil dari gudang dulu; kekurangannya dibeli dari pasar NPC sampai batas anggaran per hari game.')
          : tr('Hanya memakai bahan di gudang. Bila kurang, menu itu tidak dimasak dan alasannya dicatat di Riwayat.'),
      }),
      ...(allowBuy
        ? [
            el('div', {
              className: 'mp-field-row',
              children: [
                num(tr('Anggaran per hari game'), budget, 0, STALL_STAFF_LIMITS.maxBudget, (n) => (budget = n)),
                el('div', { className: 'mp-field', children: [el('span', { className: 'mp-field-label', text: tr('Terpakai hari ini') }), el('strong', { className: 'mp-field-value', text: formatRupiah(e.settings!.spentToday) })] }),
              ],
            }),
          ]
        : []),
    );
  };

  const search = el('input', { className: 'mp-input mp-search', attrs: { type: 'search', placeholder: tr('Cari menu'), 'aria-label': tr('Cari menu') } }) as HTMLInputElement;
  search.addEventListener('input', () => {
    filter = search.value.trim().toLowerCase();
    renderList();
  });
  renderList();
  renderSource();
  let busy = false;
  const d = ctx.ui.openModal({
    title: tr('Masak otomatis · {name}', { name: e.name }),
    body: el('div', {
      className: 'mp-form',
      children: [
        el('p', { className: 'mp-muted', text: tr('{name} memasak menu yang aktif saat stoknya turun sampai batas. Hasilnya siap dijual jam berikutnya, juga saat kamu offline.', { name: e.name }) }),
        ...(m.menu.items.length > 8 ? [search] : []),
        list,
        el('h3', { className: 'mp-section-title', text: tr('Bahan') }),
        source,
        error,
      ],
    }),
    className: 'mp-modal mp-modal-wide',
    actions: [
      { label: tr('Batal') },
      {
        label: tr('Simpan aturan'),
        variant: 'primary',
        onClick: () => {
          if (busy) return false;
          busy = true;
          error.textContent = tr('Memproses…');
          const settings = { rules: Object.fromEntries([...rules].filter(([id]) => m.menu.items.some((x) => x.id === id))), allowBuy, dailyBudget: budget };
          void ctx.conn.act({ a: 'setStaffSettings', employee: e.id, settings }).then((r) => {
            busy = false;
            if (r.ok) {
              d.close();
              ctx.ui.toast(tr('Aturan masak otomatis disimpan.'), 'success', 2000);
            } else error.textContent = staffError(r);
          });
          return false;
        },
      },
    ],
  });
}

/**
 * Kartu Asisten Promosi (M16): sakelar promosi (= jeda/lanjutkan; dijeda tidak digaji), perkiraan pengaruh,
 * dan kontribusi nyata hari ini & 7 hari game dibanding gaji promosi.
 */
function promoDetails(m: StaffMsg, e: StaffMsg['employees'][number], toggle: () => void): HTMLElement[] {
  const on = e.status !== 'paused';
  const bonus = Math.round((tierDef('promo', e.tier).arrivalBonus ?? 0) * 100);
  const p = m.promo;
  const tile = (label: string, value: string, sub: string) =>
    el('div', { className: 'mp-promo-stat', children: [el('span', { text: label }), el('strong', { text: value }), el('small', { text: sub })] });
  const net = p.week.revenue - p.weekWages;
  return [
    el('div', {
      className: 'mp-rule-head',
      children: [
        el('span', { className: 'mp-rule-name', children: [el('strong', { text: tr('Promosi berjalan') }), el('span', { className: 'mp-rule-stock', text: on ? tr('Digaji & mendatangkan pelanggan') : tr('Berhenti · tidak digaji') })] }),
        el('button', {
          className: `mp-switch${on ? ' is-on' : ''}`,
          attrs: { type: 'button', role: 'switch', 'aria-checked': String(on), 'aria-label': tr('Promosi berjalan') },
          children: [el('span', { className: 'mp-switch-knob' })],
          onClick: toggle,
        }),
      ],
    }),
    el('p', { className: 'mp-note', text: tr('Perkiraan: +{pct}% peluang pelanggan datang, hanya mengisi kursi yang kosong ({seats} kursi per jam, popularitas {pop}).', { pct: bonus, seats: p.seatsPerHour, pop: p.popularity }) }),
    el('div', {
      className: 'mp-promo-stats',
      children: [
        tile(tr('Hari ini'), formatRupiah(p.today.revenue), tr('+{n} pelanggan', { n: p.today.customers })),
        tile(tr('7 hari game'), formatRupiah(p.week.revenue), tr('+{n} pelanggan', { n: p.week.customers })),
        tile(tr('Biaya 7 hari'), formatRupiah(p.weekWages), tr('rekrut & gaji')),
      ],
    }),
    el('p', { className: `mp-staff-rules${net >= 0 ? '' : ' is-empty'}`, text: net >= 0 ? tr('Omzet tambahan melebihi biaya promosi ({net}).', { net: formatRupiah(net) }) : tr('Omzet tambahan belum menutup biaya promosi. Tambah kursi agar promosi bisa mengisi lebih banyak pelanggan.') }),
  ];
}

/** Ringkasan aktivitas Asisten Produksi di kartunya. */
function prodSummary(e: StaffMsg['employees'][number], m: StaffMsg): HTMLElement {
  const s = e.prodSettings!;
  const on = [s.warehouse.on && tr('gudang'), s.sellExpiring.on && tr('jual hampir basi'), s.buyInputs.on && tr('beli bahan')].filter(Boolean) as string[];
  const text = on.length ? tr('Aktif: {list}', { list: on.join(', ') }) : tr('Belum ada aktivitas yang dinyalakan.');
  // Kendala terbaru hari ini langsung terlihat di kartu (tidak perlu membuka Riwayat).
  // Kendala dianggap selesai bila sesudahnya (riwayat terbaru di depan) asisten berhasil mengurus barang yang sama.
  const idx = m.log.findIndex((l) => l.spec === 'production' && l.kind === 'prod_fail' && Math.floor(l.gameMs / MS_PER_GAME_DAY) === m.day);
  const [item = '', reason = ''] = (m.log[idx]?.detail ?? '').split(':');
  const solved = idx >= 0 && m.log.slice(0, idx).some((l) => l.spec === 'production' && ['buy_input', 'sell_excess', 'sell_expiring'].includes(l.kind) && (l.detail ?? '').startsWith(`${item}:`));
  const fail = idx >= 0 && !solved;
  return el('div', {
    children: [
      el('p', { className: `mp-staff-rules${on.length ? '' : ' is-empty'}`, text }),
      ...(fail ? [el('p', { className: 'mp-staff-warn', attrs: { role: 'status' }, text: tr('Kendala {item}: {reason}', { item: goodName(item), reason: prodFailText(reason) }) })] : []),
    ],
  });
}

/**
 * Pengaturan Asisten Produksi (M17): tiga aktivitas dengan sakelar masing-masing — manajemen gudang, jual barang
 * hampir basi, beli bahan input. Semua angka dibatasi lagi oleh server.
 */
function openProdSettings(ctx: StaffCtx, employeeId: string): void {
  const m = ctx.staff();
  const e = m?.employees.find((x) => x.id === employeeId);
  if (!m || !e?.prodSettings) return;
  const L = PRODUCTION_STAFF_LIMITS;
  const s = structuredClone(e.prodSettings);
  const ctxData = m.production ?? { capacity: 0, used: 0, buildings: [], items: [] };
  const qtyOf = (id: string) => ctxData.items.find((i) => i.id === id)?.qty ?? 0;
  const outputs = [...new Set([...ctxData.items.map((i) => i.id), ...ctxData.buildings.flatMap((b) => b.outputs), ...Object.keys(s.warehouse.caps)])];
  const inputs = [...new Set([...ctxData.buildings.flatMap((b) => Object.keys(b.inputs)), ...Object.keys(s.buyInputs.items)])];
  const error = el('p', { className: 'mp-form-error', attrs: { role: 'alert' } });

  const num = (label: string, value: number, min: number, maxV: number, on: (n: number) => void, placeholder?: string) => {
    const input = el('input', { className: 'mp-qty', attrs: { type: 'number', inputmode: 'numeric', min: String(min), max: String(maxV), value: value ? String(value) : placeholder ? '' : '0', placeholder: placeholder ?? '', 'aria-label': label } }) as HTMLInputElement;
    input.addEventListener('input', () => on(Math.max(min, Math.min(maxV, Math.floor(Number(input.value) || 0)))));
    return el('label', { className: 'mp-field', children: [el('span', { className: 'mp-field-label', text: label }), input] });
  };
  const sw = (on: boolean, label: string, toggle: () => void) =>
    el('button', {
      className: `mp-switch${on ? ' is-on' : ''}`,
      attrs: { type: 'button', role: 'switch', 'aria-checked': String(on), 'aria-label': label },
      children: [el('span', { className: 'mp-switch-knob' })],
      onClick: toggle,
    });
  const section = (title: string, desc: string, on: boolean, toggle: () => void, body: () => HTMLElement[]) =>
    el('section', {
      className: `mp-rule mp-prod-section${on ? ' is-on' : ''}`,
      children: [
        el('div', { className: 'mp-rule-head', children: [el('span', { className: 'mp-rule-name', children: [el('strong', { text: title }), el('span', { className: 'mp-rule-stock', text: desc })] }), sw(on, title, toggle)] }),
        ...(on ? body() : []),
      ],
    });

  const box = el('div', { className: 'mp-prod-list' });
  const render = () => {
    const w = s.warehouse;
    const b = s.buyInputs;
    box.replaceChildren(
      section(tr('Manajemen gudang'), tr('Gudang {used}/{cap}', { used: ctxData.used, cap: ctxData.capacity }), w.on, () => ((w.on = !w.on), render()), () => [
        el('p', { className: 'mp-note', text: tr('Isi batas atas per barang (kosong = tanpa batas). Kelebihan hanya dijual bila diizinkan; stok untuk produksi & masak tidak ikut dijual.') }),
        ...(outputs.length
          ? outputs.map((id) => {
              const c = w.caps[id] ?? { cap: 0, sellExcess: false };
              return el('div', {
                className: 'mp-prod-item',
                children: [
                  el('span', { className: 'mp-rule-name', children: [el('strong', { text: goodName(id) }), el('span', { className: 'mp-rule-stock', text: tr('Stok {n}', { n: qtyOf(id) }) })] }),
                  num(tr('Batas'), c.cap, 0, L.maxQty, (n) => (w.caps[id] = { ...(w.caps[id] ?? c), cap: n }), '∞'),
                  el('label', { className: 'mp-prod-toggle', children: [el('span', { className: 'mp-field-label', text: tr('Jual kelebihan') }), sw(c.sellExcess, tr('Jual kelebihan {item}', { item: goodName(id) }), () => ((w.caps[id] = { ...c, sellExcess: !c.sellExcess }), render()))] }),
                ],
              });
            })
          : [el('p', { className: 'mp-muted', text: tr('Gudang & bangunan produksimu masih kosong.') })]),
        el('div', { className: 'mp-prod-item is-plain', children: [el('span', { className: 'mp-rule-name', children: [el('strong', { text: tr('Jeda bangunan yang hasilnya melebihi batas') }), el('span', { className: 'mp-rule-stock', text: tr('Jalan lagi sendiri saat stok turun') })] }), sw(w.pauseOverCap, tr('Jeda bangunan yang hasilnya melebihi batas'), () => ((w.pauseOverCap = !w.pauseOverCap), render()))] }),
        el('div', { className: 'mp-field-row', children: [num(tr('Peringatan saat gudang terisi (%)'), w.warnPct, 50, 100, (n) => (w.warnPct = n))] }),
      ]),
      section(tr('Jual barang hampir basi'), tr('Dijual ke pasar NPC'), s.sellExpiring.on, () => ((s.sellExpiring.on = !s.sellExpiring.on), render()), () => [
        el('div', { className: 'mp-field-row', children: [num(tr('Jika sisa umur ≤ (jam game)'), s.sellExpiring.hours, 1, 24 * 30, (n) => (s.sellExpiring.hours = n))] }),
        el('p', { className: 'mp-note', text: tr('Stok untuk siklus produksi berikutnya, kontrak pemasok, dan masak otomatis tidak dijual. Barang yang sudah basi tetap dibuang.') }),
      ]),
      section(tr('Beli bahan input'), tr('Terpakai hari ini {spent}', { spent: formatRupiah(e.prodSettings!.spentToday) }), b.on, () => ((b.on = !b.on), render()), () => [
        el('div', {
          className: 'mp-chips',
          attrs: { role: 'group', 'aria-label': tr('Bangunan yang dikelola') },
          children: [
            el('button', { className: `mp-chip${b.buildings.length ? '' : ' is-on'}`, text: tr('Semua bangunan'), attrs: { type: 'button', 'aria-pressed': String(!b.buildings.length) }, onClick: () => ((b.buildings = []), render()) }),
            ...ctxData.buildings
              .filter((x) => Object.keys(x.inputs).length)
              .map((x) => {
                const on = b.buildings.includes(x.id);
                return el('button', {
                  className: `mp-chip${on ? ' is-on' : ''}`,
                  text: `${buildingName(x.type)} · ${x.plot}`,
                  attrs: { type: 'button', 'aria-pressed': String(on) },
                  onClick: () => ((b.buildings = on ? b.buildings.filter((y) => y !== x.id) : [...b.buildings, x.id].slice(0, L.maxBuildings)), render()),
                });
              }),
          ],
        }),
        ...(inputs.length
          ? inputs.map((id) => {
              const r = b.items[id] ?? { on: true, min: 0, target: 0 }; // bawaan diizinkan (sama dengan server)
              const need = Math.max(0, ...ctxData.buildings.map((x) => x.inputs[id] ?? 0));
              return el('div', {
                className: 'mp-prod-item',
                children: [
                  el('span', { className: 'mp-rule-name', children: [el('strong', { text: goodName(id) }), el('span', { className: 'mp-rule-stock', text: tr('Stok {n} · per siklus {need}', { n: qtyOf(id), need }) })] }),
                  num(tr('Beli sampai'), r.target || need, 0, L.maxQty, (n) => (b.items[id] = { ...(b.items[id] ?? r), target: n })),
                  el('label', { className: 'mp-prod-toggle', children: [el('span', { className: 'mp-field-label', text: tr('Boleh beli') }), sw(r.on, tr('Boleh beli {item}', { item: goodName(id) }), () => ((b.items[id] = { ...r, target: r.target || need, on: !r.on }), render()))] }),
                ],
              });
            })
          : [el('p', { className: 'mp-muted', text: tr('Belum ada bangunan yang memakai bahan input.') })]),
        el('div', {
          className: 'mp-field-row mp-field-row-3',
          children: [
            num(tr('Anggaran per hari game'), b.dailyBudget, 0, L.maxBudget, (n) => (b.dailyBudget = n)),
            num(tr('Maks. jumlah per hari'), b.maxQtyPerDay, 0, L.maxQty, (n) => (b.maxQtyPerDay = n)),
            num(tr('Batas harga (% normal)'), b.maxPricePct, 50, 500, (n) => (b.maxPricePct = n)),
          ],
        }),
      ]),
    );
  };
  render();
  let busy = false;
  const d = ctx.ui.openModal({
    title: tr('Asisten produksi · {name}', { name: e.name }),
    body: el('div', {
      className: 'mp-form',
      children: [el('p', { className: 'mp-muted', text: tr('{name} memeriksa gudang & bangunan tiap {h} jam game, juga saat kamu offline. Nyalakan hanya aktivitas yang kamu butuhkan.', { name: e.name, h: e.checkHours ?? 4 }) }), box, error],
    }),
    className: 'mp-modal mp-modal-wide',
    actions: [
      { label: tr('Batal') },
      {
        label: tr('Simpan'),
        variant: 'primary',
        onClick: () => {
          if (busy) return false;
          busy = true;
          error.textContent = tr('Memproses…');
          const caps = Object.fromEntries(Object.entries(s.warehouse.caps).filter(([, c]) => c.cap > 0));
          const items = s.buyInputs.items; // larangan (on: false) harus ikut tersimpan
          const settings = { warehouse: { ...s.warehouse, caps }, sellExpiring: s.sellExpiring, buyInputs: { ...s.buyInputs, items } };
          void ctx.conn.act({ a: 'setStaffSettings', employee: e.id, settings }).then((r) => {
            busy = false;
            if (r.ok) {
              d.close();
              ctx.ui.toast(tr('Pengaturan asisten produksi disimpan.'), 'success', 2000);
            } else error.textContent = staffError(r);
          });
          return false;
        },
      },
    ],
  });
}
