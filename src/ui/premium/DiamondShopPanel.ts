import {
  BOOSTER_PASS_DAYS,
  BOOSTER_PASS_EFFECTS,
  BOOSTER_PASS_KINDS,
  BOOSTER_PASS_PRICES,
  CASH_PACKS,
  DIAMOND_CASH_VALUE,
  DIAMOND_SHOP,
  INGREDIENT_PACK,
  INGREDIENT_PACK_PREMIUM,
  ITEM_IDS,
  PERMANENT_BOOSTER_EFFECTS,
  VOUCHERS,
  type BoosterPassKind,
  type EffectSet,
  type ItemId,
  type LuckyBoxId,
  type LuckyPrize,
} from '../../config/premiumConfig';
import { LUCKY_EXCLUSIVES, exclusiveDescription, exclusiveName, type ExclusiveDef } from '../../config/luckyExclusives';
import { luckyOdds, type LuckyResult } from '../../premium/lucky';
import { nextWibMidnight } from '../../premium/profile';
import { EXCLUSIVE_ART, revealLucky, tierLabel } from './LuckyReveal';
import type { GameContext } from '../../core/GameContext';
import { loanOutstanding } from '../../systems/BankSystem';
import { debtEraserCost, massStockPreview } from '../../premium/effects';
import { boosterPassName, itemName, type PremiumResult } from '../../premium/PremiumService';
import type { DiamondTx } from '../../premium/profile';
import { formatRupiah } from '../../utils/formatting';
import { el, setText } from '../dom';
import type { ModalHandle, UIManager } from '../UIManager';
import { premiumArt, type PremiumArt } from './art';
import { monthlyClaimable } from './MonthlyPassPanel';
import { tr } from '../../i18n/i18n';

type Tab = 'toko' | 'item' | 'koleksi' | 'riwayat';

/** Jumlah kotak untuk tombol buka banyak. */
const LUCKY_BATCH = 10;

const isLuckyItem = (id: ItemId): id is LuckyBoxId => id === 'lucky_box' || id === 'lucky_box_special' || id === 'lucky_box_premium';

function oddsLabel(p: LuckyPrize): string {
  if (p.kind === 'cash') return tr('kas');
  if (p.kind === 'diamonds') return tr('diamond');
  if (p.kind === 'item') return itemName(p.item);
  return p.rarity === 'langka' ? tr('hadiah khas langka') : tr('hadiah khas sangat langka');
}

/** Peluang isi kotak dalam persen (dijumlah per jenis hadiah, total 100%). */
export function luckyOddsText(box: LuckyBoxId): string {
  const sums = new Map<string, number>();
  for (const { prize, pct } of luckyOdds(box)) {
    const label = oddsLabel(prize);
    sums.set(label, (sums.get(label) ?? 0) + pct);
  }
  const fmt = (n: number): string => (n >= 10 ? String(Math.round(n)) : n.toFixed(1).replace(/\.0$/, ''));
  return [...sums].map(([label, pct]) => `${label} ${fmt(pct)}%`).join(' · ');
}

export const ITEM_ART: Record<ItemId, PremiumArt> = {
  booster_customer: 'bolt',
  booster_revenue: 'coin',
  booster_storage: 'crate',
  lucky_box: 'box',
  lucky_box_special: 'box_special',
  lucky_box_premium: 'box_premium',
  ingredient_pack: 'pack',
  ingredient_pack_premium: 'pack_premium',
  voucher_upgrade: 'ticket',
  voucher_branch: 'ticket',
};

export const BOOSTER_ART: Record<BoosterPassKind, PremiumArt> = { income: 'coin', customers: 'bolt', storage: 'crate' };

/** Daftar efek dalam kalimat pendek (dipakai kartu Booster Pass sementara & permanen). */
export function effectLines(e: EffectSet): string[] {
  const out: string[] = [];
  const pct = (n: number): number => Math.round(n * 100);
  if (e.revenue) out.push(tr('+{n}% pendapatan menu', { n: pct(e.revenue) }));
  if (e.customerGroup) out.push(tr('+{n}% rombongan pelanggan', { n: pct(e.customerGroup) }));
  if (e.storage) out.push(tr('+{n}% kapasitas gudang', { n: pct(e.storage) }));
  if (e.cookPortions) out.push(tr('+{n}% porsi/masak', { n: pct(e.cookPortions) }));
  if (e.weatherSatisfaction) out.push(tr('+{n} kepuasan saat hujan & panas', { n: e.weatherSatisfaction }));
  if (e.dailyReward) out.push(tr('+{n}% hadiah harian', { n: pct(e.dailyReward) }));
  if (e.mainStockPerMenu) out.push(tr('+{n} porsi setiap menu tiap hari game (angkringan utama)', { n: e.mainStockPerMenu }));
  return out;
}

/** Sisa waktu singkat, mis. "2h 5j" atau "45m". */
export function remainingText(ms: number): string {
  const min = Math.max(0, Math.ceil(ms / 60_000));
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  if (d > 0) return tr('{d}h {h}j', { d, h });
  if (h > 0) return tr('{h}j {m}m', { h, m });
  return tr('{m}m', { m });
}

export function itemDescription(id: ItemId): string {
  const kind = id === 'booster_customer' ? 'customers' : id === 'booster_revenue' ? 'income' : id === 'booster_storage' ? 'storage' : null;
  if (kind) return tr('Aktifkan {name} 1 hari (24 jam nyata): {effects}. Memakai lagi saat masih aktif menambah durasi.', { name: boosterPassName(kind), effects: effectLines(BOOSTER_PASS_EFFECTS[kind]).join(', ') });
  switch (id) {
    case 'lucky_box':
      return tr('Isi acak: uang kas, diamond, booster, paket bahan, atau hadiah khas yang hanya ada di Lucky Box.');
    case 'lucky_box_special':
      return tr('Isi acak lebih besar: uang kas, diamond, 2 booster, 2 paket bahan, atau hadiah khas (peluang 2× Lucky Box biasa).');
    case 'lucky_box_premium':
      return tr('Isi acak terbesar: uang kas besar, diamond, booster gudang, paket eksklusif, voucher, atau hadiah khas (peluang terbesar).');
    case 'ingredient_pack':
      return tr('{units} satuan bahan menu awal (beras, telur, tempe, tahu, teh, gula, ...). Butuh ruang gudang.', { units: Object.values(INGREDIENT_PACK).reduce((s, n) => s + n, 0) });
    case 'ingredient_pack_premium':
      return tr('{units} satuan bahan: 2× paket biasa ditambah ayam, ati ampela, usus, kopi, dan susu. Butuh ruang gudang.', { units: Object.values(INGREDIENT_PACK_PREMIUM).reduce((s, n) => s + n, 0) });
    case 'voucher_upgrade':
      return tr('Potongan {pct}% (maks. {max}) untuk satu pembelian upgrade. Setelah dipakai di sini, pilih "Pakai voucher" di menu Upgrade.', { pct: Math.round(VOUCHERS.upgrade.discount * 100), max: formatRupiah(VOUCHERS.upgrade.maxCash) });
    case 'voucher_branch':
      return tr('Potongan {pct}% (maks. {max}) biaya membuka satu cabang. Setelah dipakai di sini, pilih "Pakai voucher" saat membuka cabang.', { pct: Math.round(VOUCHERS.branch.discount * 100), max: formatRupiah(VOUCHERS.branch.maxCash) });
    default:
      return '';
  }
}

/** Label sumber transaksi diamond untuk riwayat. */
export function txSourceLabel(tx: DiamondTx): string {
  const s = tx.source;
  if (s === 'daily') return tr('Hadiah harian');
  if (s === 'tutorial') return tr('Hadiah tutorial');
  if (s === 'lucky') return tr('Isi Lucky Box');
  if (s === 'purchase') return tr('Pembelian diamond');
  if (s === 'dev') return tr('Uji pengembang');
  if (s === 'import') return tx.kind === 'credit' ? tr('Dipindah dari perangkat tamu') : tr('Dipindah ke akun');
  if (s === 'refund') return tr('Dikembalikan');
  if (s === 'shop:debt') return tr('Debt Eraser');
  if (s === 'shop:stock') return tr('Mass Food Stock');
  if (s === 'shop:lucky') return tr('Lucky Box');
  if (s === 'lucky:free') return tr('Lucky Box gratis');
  if (s.startsWith('shop:cash')) return tr('Tukar ke kas');
  if (s.startsWith('shop:boosterpass')) return tr('Booster Pass');
  if (s.startsWith('shop:booster')) return tr('Booster');
  if (s === 'monthly') return tr('Hadiah Monthly Pass');
  return s;
}

/** Konfirmasi sebelum transaksi diamond. */
export function confirmSpend(ui: UIManager, opts: { title: string; cost: number; effect: string; balance: number; onConfirm: () => void }): void {
  const after = opts.balance - opts.cost;
  ui.openModal({
    title: opts.title,
    className: 'pm-confirm',
    body: el('div', {
      className: 'pm-confirm-body',
      children: [
        el('p', { className: 'modal-body', text: opts.effect }),
        el('div', {
          className: 'pm-confirm-grid',
          children: [
            el('span', { text: tr('Harga') }),
            el('strong', { className: 'pm-gem-text', children: [premiumArt('gem', 14), document.createTextNode(String(opts.cost))] }),
            el('span', { text: tr('Saldo setelahnya') }),
            el('strong', { className: after < 0 ? 'is-bad' : '', text: String(Math.max(0, after)) }),
          ],
        }),
        after < 0 ? el('p', { className: 'panel-warning', text: tr('Diamond tidak cukup.') }) : null,
      ],
    }),
    actions: [{ label: tr('Batal') }, ...(after >= 0 ? [{ label: tr('Beli'), variant: 'primary' as const, onClick: opts.onConfirm }] : [])],
  });
}

export function notifyResult<T>(ctx: GameContext, res: PremiumResult<T>): boolean {
  const pending = !res.ok && (res.code === 'unconfirmed' || res.code === 'unsettled');
  ctx.notify(res.message, res.ok ? 'success' : pending ? 'warning' : 'error', res.ok ? 4200 : 6000);
  return res.ok;
}

/** Di mana diamond disimpan (akun / perangkat) dan apakah sedang bisa dipakai. */
export function walletNote(ctx: GameContext): { text: string; tone: 'ok' | 'warn' | 'muted' } | null {
  const p = ctx.premium;
  if (p.mode === 'account') {
    if (!p.online) return { text: p.accountLoaded ? tr('Offline: saldo terakhir dari akunmu. Diamond bisa dipakai lagi setelah terhubung.') : tr('Memuat dompet akun…'), tone: 'warn' };
    return { text: tr('Tersimpan di akunmu: saldo sama di semua perangkat.'), tone: 'ok' };
  }
  if (ctx.payments && ctx.cloud?.available) return { text: tr('Mode tamu: diamond tersimpan di perangkat ini. Masuk ke akun agar tersimpan di semua perangkat.'), tone: 'muted' };
  return null;
}

/** Alasan dompet tidak bisa dipakai sekarang (null = bisa). */
export function walletBlock(ctx: GameContext): string | null {
  const p = ctx.premium;
  if (p.mode === 'account' && !p.online) return p.accountLoaded ? tr('Butuh koneksi ke server.') : tr('Memuat dompet akun…');
  return null;
}

/**
 * Diamond Shop: saldo, tukar diamond ke kas, Debt Eraser, Mass Food Stock, booster, Lucky Box,
 * item milik pemain, dan riwayat transaksi. Semua harga & efek dibaca dari premiumConfig.
 */
export function openDiamondShop(ctx: GameContext, ui: UIManager, tab: Tab = 'toko'): ModalHandle {
  let current: Tab = tab;
  let busy = false;
  const balance = el('strong', { className: 'pm-balance-value' });
  const note = el('p', { className: 'pm-wallet-note' });
  const body = el('div', { className: 'pm-body' });
  const tabs = el('div', { className: 'tab-row pm-tabs', attrs: { role: 'tablist', 'aria-label': tr('Bagian Diamond Shop') } });
  const dailyBtn = el('button', {
    className: 'btn btn-secondary btn-sm pm-daily-btn',
    attrs: { type: 'button' },
    children: [premiumArt('gift', 16), el('span', { text: tr('Hadiah harian') })],
    onClick: () => ctx.bus.emit('ui:open-panel', { panel: 'daily' }),
  });
  const monthlyBtn = el('button', {
    className: 'btn btn-secondary btn-sm pm-daily-btn',
    attrs: { type: 'button' },
    children: [premiumArt('calendar', 16), el('span', { text: tr('Monthly Pass') })],
    onClick: () => ctx.bus.emit('ui:open-panel', { panel: 'monthly' }),
  });
  const buyBtn = el('button', {
    className: 'btn btn-secondary btn-sm',
    attrs: { type: 'button' },
    children: [premiumArt('gem', 16), el('span', { text: tr('Beli diamond') })],
    onClick: () => {
      handle.close();
      ctx.bus.emit('ui:open-panel', { panel: 'store', tab: 'diamonds' });
    },
  });
  const head = el('div', {
    className: 'pm-balance',
    children: [
      el('div', { className: 'pm-balance-main', children: [premiumArt('gem', 30), el('div', { className: 'hud-stack', children: [el('span', { className: 'hud-sub', text: tr('Saldo diamond') }), balance] })] }),
      el('div', { className: 'pm-balance-actions', children: [dailyBtn, monthlyBtn, buyBtn] }),
    ],
  });

  /** Jalankan transaksi: tombol dikunci sampai server menjawab (dompet akun) supaya tidak terkirim dua kali. */
  const execute = (run: () => Promise<PremiumResult<unknown>>): void => {
    if (busy) return;
    busy = true;
    render();
    run()
      .then((res) => notifyResult(ctx, res))
      .catch(() => ctx.notify(tr('Transaksi gagal diproses. Coba lagi.'), 'error', 5000))
      .finally(() => {
        busy = false;
        render();
      });
  };

  /** Buka Lucky Box: hasilnya ditampilkan dengan animasi buka kotak, bukan toast. */
  const executeLucky = (box: LuckyBoxId, run: () => Promise<PremiumResult<LuckyResult>>): void => {
    if (busy) return;
    busy = true;
    render();
    run()
      .then((res) => {
        if (res.ok) revealLucky(ctx, ui, box, res.value);
        else notifyResult(ctx, res);
      })
      .catch(() => ctx.notify(tr('Transaksi gagal diproses. Coba lagi.'), 'error', 5000))
      .finally(() => {
        busy = false;
        render();
      });
  };

  /** Tombol kedua di kartu, mis. "×10" untuk membuka banyak Lucky Box sekaligus. */
  type CardBatch = { label: string; price: number | null; disabled: string | null; aria: string; onClick: () => void };

  /** Buka banyak Lucky Box: semua hasil tampil sekaligus di satu layar buka kotak. */
  const executeLuckyBatch = (box: LuckyBoxId, from: 'buy' | 'item', count: number): void => {
    if (busy) return;
    busy = true;
    render();
    ctx.premium
      .openLuckyBatch(box, from, count)
      .then((r) => {
        if (r.prizes.length) revealLucky(ctx, ui, box, r.prizes, r.error ? tr('Berhenti setelah {n} kotak: {error}', { n: r.prizes.length, error: r.error }) : undefined);
        else if (r.error) ctx.notify(r.error, 'error', 6000);
      })
      .catch(() => ctx.notify(tr('Transaksi gagal diproses. Coba lagi.'), 'error', 5000))
      .finally(() => {
        busy = false;
        render();
      });
  };

  const card = (opts: { art: PremiumArt; title: string; text: string; meta?: string; price: number | null; label?: string; disabled?: string | null; batch?: CardBatch | null; onClick: () => void }): HTMLElement => {
    const btn = el('button', {
      className: 'btn btn-primary btn-sm pm-price-btn',
      attrs: { type: 'button' },
      children: opts.price !== null ? [premiumArt('gem', 14), el('span', { text: String(opts.price) })] : [el('span', { text: opts.label ?? tr('Pakai') })],
      onClick: opts.onClick,
    });
    const disabled = opts.disabled ?? null;
    btn.disabled = disabled !== null || busy;
    if (disabled) btn.title = disabled;
    return el('div', {
      className: `pm-card${disabled ? ' is-disabled' : ''}`,
      children: [
        el('div', { className: 'pm-card-art', children: [premiumArt(opts.art, 30)] }),
        el('div', {
          className: 'pm-card-info',
          children: [
            el('strong', { className: 'item-name', text: opts.title }),
            el('span', { className: 'item-meta', text: opts.text }),
            opts.meta ? el('span', { className: 'item-meta pm-meta', text: opts.meta }) : null,
            // Dompet offline sudah dijelaskan sekali di atas: kartu cukup diredupkan, tidak diulang per kartu.
            disabled && disabled !== walletBlock(ctx) ? el('span', { className: 'item-meta is-bad', text: disabled }) : null,
          ],
        }),
        opts.batch ? el('div', { className: 'pm-card-btns', children: [btn, batchButton(opts.batch)] }) : btn,
      ],
    });
  };

  const batchButton = (b: CardBatch): HTMLElement => {
    const btn = el('button', {
      className: 'btn btn-secondary btn-sm pm-price-btn pm-batch-btn',
      attrs: { type: 'button', 'aria-label': b.aria },
      children: [el('span', { text: b.label }), ...(b.price !== null ? [premiumArt('gem', 12), el('span', { text: String(b.price) })] : [])],
      onClick: b.onClick,
    }) as HTMLButtonElement;
    btn.disabled = b.disabled !== null || busy;
    if (b.disabled) btn.title = b.disabled;
    return btn;
  };

  const buy = (title: string, cost: number, effect: string, run: () => Promise<PremiumResult<unknown>>): void =>
    confirmSpend(ui, {
      title,
      cost,
      effect,
      balance: ctx.premium.diamonds,
      onConfirm: () => execute(run),
    });

  const renderShop = (): HTMLElement[] => {
    const s = ctx.store.get();
    const gems = ctx.premium.diamonds;
    const short = (cost: number): string | null => (gems < cost ? tr('Diamond kurang {n}', { n: cost - gems }) : null);
    const noGame = s.bankrupt ? tr('Usaha sudah bangkrut.') : walletBlock(ctx);
    const cash = CASH_PACKS.map((p) => {
      const bonus = Math.round((p.cash / (p.diamonds * DIAMOND_CASH_VALUE) - 1) * 100);
      return card({
        art: 'coin',
        title: tr('{cash} uang kas', { cash: formatRupiah(p.cash) }),
        text: tr('Tukar {d} diamond menjadi uang kas.', { d: p.diamonds }),
        meta: bonus > 0 ? tr('Bonus {bonus}% dibanding paket kecil', { bonus }) : undefined,
        price: p.diamonds,
        disabled: noGame ?? short(p.diamonds),
        onClick: () => buy(tr('Tukar ke kas'), p.diamonds, tr('{cash} masuk ke kas. Dicatat sebagai uang tambahan, bukan laba penjualan.', { cash: formatRupiah(p.cash) }), () => ctx.premium.exchangeCash(p.id)),
      });
    });

    const debt = loanOutstanding(s.bank.loan);
    const debtCost = debtEraserCost(s);
    const eraser = card({
      art: 'eraser',
      title: tr('Debt Eraser'),
      text: tr('Lunasi seluruh utang bank beserta bunganya. Deposito tidak ikut terpakai.'),
      meta: debt ? tr('Utang sekarang {debt}', { debt: formatRupiah(debt) }) : undefined,
      price: debtCost || null,
      label: tr('Tidak ada utang'),
      disabled: noGame ?? (!debt ? tr('Tidak ada pinjaman aktif.') : s.phase !== 'persiapan' ? tr('Bank hanya melayani saat persiapan.') : short(debtCost)),
      onClick: () => buy(tr('Debt Eraser'), debtCost, tr('Utang {debt} dihapus. Harga mengikuti besar utang (1 diamond per {rate}).', { debt: formatRupiah(debt), rate: formatRupiah(DIAMOND_SHOP.debtEraserCashPerDiamond) }), () => ctx.premium.eraseDebt()),
    });

    const preview = massStockPreview(s);
    const portions = Object.values(preview).reduce((n, v) => n + v, 0);
    const menus = Object.keys(preview).length;
    const stock = card({
      art: 'pot',
      title: tr('Mass Food Stock'),
      text: tr('+{n} porsi untuk setiap menu terbuka, termasuk racikan Food Lab yang ada di menu. Langsung siap dijual.', { n: DIAMOND_SHOP.massStockPortions }),
      meta: portions ? tr('Kamu akan menerima {portions} porsi untuk {menus} menu (sesuai batas stok tiap menu).', { portions, menus }) : undefined,
      price: DIAMOND_SHOP.massStockDiamonds,
      disabled: noGame ?? (s.phase === 'evaluasi' ? tr('Angkringan sudah tutup hari ini.') : !portions ? tr('Semua menu sudah penuh.') : short(DIAMOND_SHOP.massStockDiamonds)),
      onClick: () => buy(tr('Mass Food Stock'), DIAMOND_SHOP.massStockDiamonds, tr('{portions} porsi gratis ({menus} menu) masuk papan Siap Dijual.', { portions, menus }), () => ctx.premium.massStock()),
    });

    const now = ctx.premium.clock.now();
    const boosterCard = (kind: BoosterPassKind): HTMLElement => {
      const until = ctx.premium.boosterUntil(kind);
      const name = boosterPassName(kind);
      const status = until
        ? tr('Aktif · sisa {left} · sampai {at}', { left: remainingText(until - now), at: new Date(until).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) })
        : tr('Tidak aktif');
      const buttons = BOOSTER_PASS_DAYS.map((days) => {
        const price = BOOSTER_PASS_PRICES[days];
        const blocked = noGame ?? short(price);
        const btn = el('button', {
          className: 'btn btn-primary btn-sm pm-price-btn pm-dur-btn',
          attrs: { type: 'button', 'aria-label': tr('{name} {days} hari, {price} diamond', { name, days, price }) },
          children: [el('span', { className: 'pm-dur', text: tr('{days} hari', { days }) }), premiumArt('gem', 12), el('span', { text: String(price) })],
          onClick: () =>
            buy(
              tr('{name} · {days} hari', { name, days }),
              price,
              until
                ? tr('Masih aktif sampai {at}. Membeli lagi menambah {days} hari setelah itu. Efeknya tidak menjadi dua kali lipat.', { at: new Date(until).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }), days })
                : tr('Aktif {days}×24 jam dunia nyata mulai sekarang (jam server): {effects}.', { days, effects: effectLines(BOOSTER_PASS_EFFECTS[kind]).join(', ') }),
              () => ctx.premium.buyBoosterPass(kind, days),
            ),
        });
        btn.disabled = blocked !== null || busy;
        if (blocked) btn.title = blocked;
        return btn;
      });
      return el('div', {
        className: `pm-card pm-booster-card${until ? ' is-active' : ''}`,
        children: [
          el('div', { className: 'pm-card-art', children: [premiumArt(BOOSTER_ART[kind], 30)] }),
          el('div', {
            className: 'pm-card-info',
            children: [
              el('strong', { className: 'item-name', text: name }),
              el('span', { className: 'item-meta', text: effectLines(BOOSTER_PASS_EFFECTS[kind]).join(' · ') }),
              el('span', { className: `item-meta pm-meta${until ? ' is-good' : ''}`, text: status }),
            ],
          }),
          el('div', { className: 'pm-dur-row', children: buttons }),
        ],
      });
    };

    const odds = tr('Peluang: {odds}', { odds: luckyOddsText('lucky_box') });
    const freeReady = ctx.premium.luckyFreeReady();
    const free = card({
      art: 'gift',
      title: tr('Lucky Box gratis'),
      text: tr('Satu Lucky Box biasa gratis setiap hari. Isi dan peluangnya sama dengan yang dibeli.'),
      meta: freeReady ? tr('Siap dibuka hari ini') : tr('Gratis lagi dalam {left} (00.00 WIB)', { left: remainingText(nextWibMidnight(now) - now) }),
      price: null,
      label: freeReady ? tr('Buka gratis') : tr('Sudah dibuka'),
      disabled: noGame ?? (freeReady ? null : tr('Lucky Box gratis hari ini sudah dibuka.')),
      onClick: () => executeLucky('lucky_box', () => ctx.premium.openLuckyFree()),
    });
    const lucky = card({
      art: 'box',
      title: tr('Lucky Box'),
      text: itemDescription('lucky_box'),
      meta: odds,
      price: DIAMOND_SHOP.luckyBoxDiamonds,
      disabled: noGame ?? short(DIAMOND_SHOP.luckyBoxDiamonds),
      batch: {
        label: tr('×{n}', { n: LUCKY_BATCH }),
        price: DIAMOND_SHOP.luckyBoxDiamonds * LUCKY_BATCH,
        aria: tr('Beli dan buka {n} Lucky Box', { n: LUCKY_BATCH }),
        disabled: noGame ?? short(DIAMOND_SHOP.luckyBoxDiamonds * LUCKY_BATCH),
        onClick: () =>
          confirmSpend(ui, {
            title: tr('Lucky Box ×{n}', { n: LUCKY_BATCH }),
            cost: DIAMOND_SHOP.luckyBoxDiamonds * LUCKY_BATCH,
            effect: tr('{n} kotak dibuka berturut-turut dan semua isinya tampil sekaligus. Tiap kotak diundi sendiri.', { n: LUCKY_BATCH }),
            balance: ctx.premium.diamonds,
            onConfirm: () => executeLuckyBatch('lucky_box', 'buy', LUCKY_BATCH),
          }),
      },
      onClick: () => confirmSpend(ui, { title: tr('Lucky Box'), cost: DIAMOND_SHOP.luckyBoxDiamonds, effect: tr('Kotak langsung dibuka. Isinya diundi sekali dan tidak berubah walau game dimuat ulang.'), balance: ctx.premium.diamonds, onConfirm: () => executeLucky('lucky_box', () => ctx.premium.buyLuckyBox()) }),
    });
    const owned = ctx.premium.collection.length;
    const collectionLink = el('button', {
      className: 'btn btn-secondary btn-sm',
      text: tr('Lihat koleksi ({n}/{total})', { n: owned, total: LUCKY_EXCLUSIVES.length }),
      attrs: { type: 'button' },
      onClick: () => {
        current = 'koleksi';
        render();
      },
    });

    return [
      activeStrip(),
      el('h3', { className: 'section-title', text: tr('Booster Pass') }),
      el('p', { className: 'panel-note muted', text: tr('Berlaku 1, 3, atau 7 hari sungguhan dan tetap berjalan walau game ditutup. Booster yang berbeda bisa aktif bersamaan, dan efeknya dijumlahkan.') }),
      el('div', { className: 'pm-grid pm-grid-boosters', children: BOOSTER_PASS_KINDS.map(boosterCard) }),
      el('h3', { className: 'section-title', text: tr('Tukar ke kas') }),
      el('div', { className: 'pm-grid', children: cash }),
      el('h3', { className: 'section-title', text: tr('Bantuan usaha') }),
      el('div', { className: 'pm-grid', children: [eraser, stock] }),
      el('h3', { className: 'section-title', text: tr('Lucky Box') }),
      el('div', { className: 'pm-lucky-head', children: [el('p', { className: 'panel-note muted', text: tr('Hadiah khas (gerobak, tenda, resep, dan warga tamu) hanya ada di Lucky Box. Kotak selalu memberi hadiah khas yang belum kamu miliki.') }), collectionLink] }),
      el('div', { className: 'pm-grid', children: [free, lucky] }),
    ];
  };

  /** Koleksi hadiah khas: yang dimiliki bisa dipakai (kosmetik); yang belum tetap terlihat sebagai target. */
  const renderCollection = (): HTMLElement[] => {
    const owned = ctx.premium.collection;
    const item = (def: ExclusiveDef): HTMLElement => {
      const has = owned.includes(def.id);
      const cosmetic = def.kind === 'cart' || def.kind === 'canopy' ? def.kind : null;
      const equipped = cosmetic ? ctx.premium.equippedCosmetic(cosmetic)?.id === def.id : false;
      let action: HTMLElement | null = null;
      if (has && cosmetic) {
        action = el('button', {
          className: `btn btn-sm ${equipped ? 'btn-secondary' : 'btn-primary'}`,
          text: equipped ? tr('Lepas') : tr('Pakai'),
          attrs: { type: 'button', 'aria-pressed': String(equipped), 'aria-label': equipped ? tr('Lepas {name}', { name: exclusiveName(def) }) : tr('Pakai {name}', { name: exclusiveName(def) }) },
          onClick: () => {
            const res = ctx.premium.setCosmetic(cosmetic, equipped ? null : def.id);
            ctx.notify(res.message, res.ok ? 'success' : 'error', 3000);
            if (res.ok) ctx.bus.emit('world:rebuild', { inPlace: true });
            render();
          },
        });
      }
      const state = !has ? tr('Belum dimiliki') : equipped ? tr('Sedang dipakai') : def.kind === 'recipe' ? tr('Ada di daftar menu') : def.kind === 'guest' ? tr('Bisa mampir ke angkringan') : tr('Dimiliki');
      return el('div', {
        className: `pm-card pm-collect-card rarity-${def.rarity}${has ? ' is-owned' : ' is-locked'}${equipped ? ' is-active' : ''}`,
        children: [
          el('div', { className: 'pm-card-art', children: [premiumArt(has ? EXCLUSIVE_ART[def.kind] : 'lock', 30)] }),
          el('div', {
            className: 'pm-card-info',
            children: [
              el('strong', { className: 'item-name', text: exclusiveName(def) }),
              el('span', { className: 'pm-rarity', text: tierLabel(def.rarity) }),
              el('span', { className: 'item-meta', text: exclusiveDescription(def) }),
              el('span', { className: `item-meta${has ? ' is-good' : ''}`, text: state }),
            ],
          }),
          action,
        ],
      });
    };
    return [
      el('p', { className: 'panel-note muted', text: tr('Terkumpul {n} dari {total}. Setiap hadiah khas hanya bisa didapat sekali; kalau semuanya sudah terkumpul, kotak memberi diamond sebagai gantinya.', { n: owned.length, total: LUCKY_EXCLUSIVES.length }) }),
      el('div', { className: 'pm-grid', children: LUCKY_EXCLUSIVES.map(item) }),
    ];
  };

  /** Booster aktif (sementara & permanen) dengan sisa waktu — selalu tampil paling atas di tab Toko. */
  const activeStrip = (): HTMLElement => {
    const now = ctx.premium.clock.now();
    const chips: HTMLElement[] = [];
    for (const k of BOOSTER_PASS_KINDS) {
      const until = ctx.premium.boosterUntil(k);
      if (until) chips.push(el('span', { className: 'pm-active-chip', attrs: { title: effectLines(BOOSTER_PASS_EFFECTS[k]).join(', ') }, children: [premiumArt(BOOSTER_ART[k], 14), el('span', { text: tr('{name} · {left}', { name: boosterPassName(k), left: remainingText(until - now) }) })] }));
    }
    for (const k of ctx.premium.perms()) chips.push(el('span', { className: 'pm-active-chip is-perm', attrs: { title: effectLines(PERMANENT_BOOSTER_EFFECTS[k]).join(', ') }, children: [premiumArt(BOOSTER_ART[k], 14), el('span', { text: tr('{name} · permanen', { name: boosterPassName(k) }) })] }));
    if (ctx.premium.ownsPass()) chips.push(el('span', { className: 'pm-active-chip is-perm', children: [premiumArt('pass', 14), el('span', { text: tr('Angkringan Pass') })] }));
    return el('div', {
      className: 'pm-active',
      attrs: { 'aria-label': tr('Booster aktif') },
      children: [el('span', { className: 'hud-sub', text: tr('Booster aktif') }), chips.length ? el('div', { className: 'pm-active-list', children: chips }) : el('span', { className: 'item-meta muted', text: tr('Belum ada booster aktif.') })],
    });
  };

  const itemBatch = (id: LuckyBoxId, n: number): CardBatch => ({
    label: tr('Buka ×{n}', { n }),
    price: null,
    aria: tr('Buka {n} {name} sekaligus', { n, name: itemName(id) }),
    disabled: ctx.store.get().bankrupt ? tr('Usaha sudah bangkrut.') : walletBlock(ctx),
    onClick: () => executeLuckyBatch(id, 'item', n),
  });

  const renderItems = (): HTMLElement[] => {
    const items = ctx.premium.items;
    const owned = ITEM_IDS.filter((id) => items[id] > 0);
    if (!owned.length) return [el('p', { className: 'panel-note muted', text: tr('Belum ada item. Item didapat dari Hadiah Harian, Lucky Box, dan Monthly Pass.') })];
    return [
      el('div', {
        className: 'pm-grid',
        children: owned.map((id) =>
          card({
            art: ITEM_ART[id],
            title: tr('{name} ×{n}', { name: itemName(id), n: items[id] }),
            text: itemDescription(id),
            price: null,
            label: id.startsWith('lucky') || id.startsWith('ingredient') ? tr('Buka') : tr('Pakai'),
            disabled: ctx.store.get().bankrupt ? tr('Usaha sudah bangkrut.') : walletBlock(ctx),
            meta: isLuckyItem(id) ? tr('Peluang: {odds}', { odds: luckyOddsText(id) }) : undefined,
            batch: isLuckyItem(id) && items[id] > 1 ? itemBatch(id, Math.min(LUCKY_BATCH, items[id])) : null,
            onClick: () => (isLuckyItem(id) ? executeLucky(id, () => ctx.premium.openLuckyItem(id)) : execute(() => ctx.premium.useItem(id))),
          }),
        ),
      }),
    ];
  };

  const renderHistory = (): HTMLElement[] => {
    const ledger = [...ctx.premium.wallet.wallet.ledger].reverse().slice(0, 40);
    if (!ledger.length) return [el('p', { className: 'panel-note muted', text: tr('Belum ada transaksi diamond.') })];
    return [
      el('div', {
        className: 'pm-ledger',
        children: ledger.map((tx) =>
          el('div', {
            className: 'pm-ledger-row',
            children: [
              el('strong', { className: tx.kind === 'credit' ? 'is-good' : 'is-bad', text: `${tx.kind === 'credit' ? '+' : '−'}${tx.amount}` }),
              el('span', { className: 'pm-ledger-src', text: txSourceLabel(tx) }),
              el('span', { className: 'item-meta', text: new Date(tx.at).toLocaleString() }),
              el('span', { className: 'item-meta', text: tr('{before} → {after}', { before: tx.before, after: tx.after }) }),
            ],
          }),
        ),
      }),
    ];
  };

  const render = (): void => {
    setText(balance, String(ctx.premium.diamonds));
    const wn = walletNote(ctx);
    setText(note, wn?.text ?? '');
    note.className = `pm-wallet-note is-${wn?.tone ?? 'muted'}`;
    note.hidden = !wn;
    dailyBtn.classList.toggle('has-dot', ctx.premium.dailyStatus().canClaim && ctx.autosaveRunning);
    monthlyBtn.classList.toggle('has-dot', monthlyClaimable(ctx) > 0);
    const items = ITEM_IDS.reduce((n, id) => n + ctx.premium.items[id], 0);
    const defs: [Tab, string][] = [
      ['toko', tr('Toko')],
      ['item', items ? tr('Item ({n})', { n: items }) : tr('Item')],
      ['koleksi', tr('Koleksi')],
      ['riwayat', tr('Riwayat')],
    ];
    tabs.replaceChildren(
      ...defs.map(([id, label]) =>
        el('button', {
          className: `tab-btn${current === id ? ' is-active' : ''}`,
          text: label,
          attrs: { type: 'button', role: 'tab', 'aria-selected': String(current === id) },
          onClick: () => {
            current = id;
            render();
          },
        }),
      ),
    );
    const scroller = body.closest('.modal-content');
    const top = scroller?.scrollTop ?? 0;
    body.replaceChildren(...(current === 'toko' ? renderShop() : current === 'item' ? renderItems() : current === 'koleksi' ? renderCollection() : renderHistory()));
    if (scroller) scroller.scrollTop = top;
  };

  const tick = window.setInterval(() => (current === 'toko' && !busy ? render() : undefined), 30_000);
  const offs = [ctx.bus.on('profile:changed', () => render()), ctx.bus.on('state:changed', ({ reason }) => reason.startsWith('premium') || reason === 'hari-baru' ? render() : undefined), () => window.clearInterval(tick)];
  const handle = ui.openModal({
    title: tr('Diamond Shop'),
    className: 'sheet sheet-diamond',
    closeButton: true,
    body: el('div', { children: [head, note, tabs, body] }),
    actions: [],
    onClose: () => offs.forEach((off) => off()),
  });
  render();
  void ctx.payments?.reconnect();
  return handle;
}
