import qrcode from 'qrcode-generator';
import { IS_DEMO } from '../../cloud/demoBackend';
import { BOOSTER_PASS_KINDS, PASS_EFFECTS, PERMANENT_BOOSTER_EFFECTS, PRODUCTS, THEMES, permBoosterProduct, productById, type ProductDef, type ThemeDef } from '../../config/premiumConfig';
import { MONTHLY_SEASON } from '../../config/monthlyPassConfig';
import { seasonAt, seasonInfo, seasonTitle, seasonTracks } from '../../premium/monthly';
import { boosterPassName, mpRewardLabel } from '../../premium/PremiumService';
import { BOOSTER_ART, effectLines, remainingText } from './DiamondShopPanel';
import type { GameContext } from '../../core/GameContext';
import { openAccountPanel } from '../AccountPanel';
import { paymentErrorText, paymentsConfigured, type OrderView } from '../../premium/payments/PaymentClient';
import type { PaymentRecord } from '../../premium/profile';
import { formatRupiah } from '../../utils/formatting';
import { el, setText } from '../dom';
import type { ModalHandle, UIManager } from '../UIManager';
import { premiumArt } from './art';
import { grantedCard, revealRewards } from './RewardReveal';
import { tr } from '../../i18n/i18n';
import { contentArt, contentLabel, localText, offerIdOf, offerProductId, offerRemaining, type OfferView, type OffersResponse } from '../../premium/offers';

export type StoreTab = 'offers' | 'themes' | 'diamonds' | 'pass' | 'monthly';
type Tab = StoreTab;

/** Simulator pembayaran QRIS sandbox (hanya dipakai versi demo). */
const QRIS_SIMULATOR = 'https://simulator.sandbox.midtrans.com/v2/qris/index';

export function passBenefits(): string[] {
  return [
    tr('+{n}% rombongan pelanggan', { n: PASS_EFFECTS.customerGroupBonus * 100 }),
    tr('+{n}% pendapatan menu', { n: PASS_EFFECTS.revenueBonus * 100 }),
    tr('+{n}% hadiah harian', { n: PASS_EFFECTS.dailyRewardBonus * 100 }),
    tr('+{n} porsi tiap menu di angkringan utama setiap hari game', { n: PASS_EFFECTS.mainStockPerMenu }),
    tr('+{n} porsi tiap menu di setiap cabang setiap hari game', { n: PASS_EFFECTS.branchStockPerMenu }),
    tr('+{n} pesanan online per hari game', { n: PASS_EFFECTS.onlineOrdersBonus }),
  ];
}

/** Tanggal & jam WIB (Asia/Jakarta) untuk informasi season. */
export function wib(ms: number): string {
  return new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
}

type ThemeCategory = NonNullable<ThemeDef['category']>;

/** Ringkasan efek dunia sebuah tema (untuk kartu tema). */
function worldTags(t: ThemeDef): string | null {
  const w = t.world;
  if (!w) return null;
  const tags: string[] = [];
  if (w.backdrop || w.grade || w.overlay) tags.push(tr('suasana dunia'));
  if (w.particles && w.particles !== 'none') tags.push(tr('partikel'));
  if ((w.flicker ?? 0) >= 0.5) tags.push(tr('lampu berkedip'));
  if (w.customers?.style === 'ghost') tags.push(tr('pelanggan hantu'));
  if (w.sprites && Object.keys(w.sprites).length) tags.push(tr('sprite khusus'));
  return tags.length ? `✦ ${tags.join(' · ')}` : null;
}

function statusLabel(status: PaymentRecord['status']): string {
  switch (status) {
    case 'pending':
      return tr('Menunggu pembayaran');
    case 'paid':
      return tr('Lunas');
    case 'expired':
      return tr('Kedaluwarsa');
    case 'failed':
      return tr('Gagal');
  }
}

function themePreview(t: ThemeDef): HTMLElement {
  const [panel, edge, accent, text] = t.swatch;
  return el('div', {
    className: 'pm-theme-preview',
    attrs: { style: `--pv-panel:${panel};--pv-edge:${edge};--pv-accent:${accent};--pv-text:${text}`, 'aria-hidden': 'true' },
    children: [el('span', { className: 'pv-pill' }), el('span', { className: 'pv-pill pv-short' }), el('span', { className: 'pv-btn' }), el('span', { className: 'pv-lamp' })],
  });
}

/** Gambar QR dari qr_string QRIS (dibuat di perangkat; tidak memuat gambar dari pihak lain). */
function qrElement(text: string): HTMLElement {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const holder = el('div', { className: 'pm-qr', attrs: { role: 'img', 'aria-label': tr('Kode QRIS') } });
  holder.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  return holder;
}

/**
 * Tampilan pembayaran QRIS untuk satu pesanan: QR, nominal, hitung mundur, status langsung dari server.
 * Menutup jendela tidak membatalkan pesanan; statusnya dicek lagi saat Toko dibuka atau game dimulai.
 */
function openQrisModal(ctx: GameContext, ui: UIManager, order: OrderView, product: Pick<ProductDef, 'name'>, onDone: () => void): void {
  const sync = ctx.payments!;
  const status = el('p', { className: 'pm-qris-status', attrs: { role: 'status', 'aria-live': 'polite' } });
  const timer = el('span', { className: 'item-meta' });
  const qrBox = el('div', { className: 'pm-qris-qr' });
  let view = order;
  let stopped = false;
  let pollTimer = 0;

  const paint = (): void => {
    qrBox.replaceChildren(view.status === 'pending' && view.qrString ? qrElement(view.qrString) : el('div', { className: `pm-qris-result is-${view.status}`, children: [premiumArt(view.status === 'paid' ? 'gift' : 'qr', 64)] }));
    status.className = `pm-qris-status is-${view.status}`;
    setText(
      status,
      view.status === 'pending'
        ? tr('Menunggu pembayaran… Pindai dengan aplikasi bank atau e-wallet yang mendukung QRIS.')
        : view.status === 'paid'
          ? tr('Pembayaran berhasil! {name} sudah aktif.', { name: product.name })
          : view.status === 'expired'
            ? tr('QR kedaluwarsa. Tidak ada uang yang ditarik; buat pembelian baru jika ingin mencoba lagi.')
            : tr('Pembayaran gagal atau dibatalkan. Tidak ada produk yang diberikan.'),
    );
  };
  const tick = (): void => {
    const left = Math.max(0, view.expiresAt - Date.now());
    setText(timer, view.status === 'pending' ? tr('Berlaku {m}:{s}', { m: String(Math.floor(left / 60000)).padStart(2, '0'), s: String(Math.floor((left % 60000) / 1000)).padStart(2, '0') }) : '');
  };
  const poll = async (): Promise<void> => {
    if (stopped) return;
    try {
      view = await sync.refreshOrder(view.orderId);
      paint();
      if (view.status === 'paid') {
        ctx.notify(tr('🎉 {name} berhasil dibeli!', { name: product.name }), 'success', 5000);
        onDone();
      }
    } catch {
      /* jaringan putus sebentar: coba lagi */
    }
    if (!stopped && view.status === 'pending') pollTimer = window.setTimeout(() => void poll(), 4000);
  };

  // Demo Midtrans: simulator QRIS meminta URL gambar QR, bukan hasil pindai layar.
  const demoPay = (): HTMLElement => {
    const copy = el('button', { className: 'btn btn-secondary btn-sm', attrs: { type: 'button' }, text: '1. Salin URL QR' });
    copy.addEventListener('click', () => {
      const url = view.qrUrl;
      if (!url) return ctx.notify('URL QR belum tersedia. Tekan Cek status lalu coba lagi.', 'warning');
      navigator.clipboard.writeText(url).then(
        () => ctx.notify('URL QR disalin. Tempel di simulator Midtrans.', 'success'),
        () => window.prompt('Salin URL QR ini:', url),
      );
    });
    return el('div', {
      className: 'demo-pay',
      children: [copy, el('a', { className: 'btn btn-secondary btn-sm', attrs: { href: QRIS_SIMULATOR, target: '_blank', rel: 'noopener' }, text: '2. Buka simulator QRIS Midtrans' })],
    });
  };

  const clock = window.setInterval(tick, 1000);
  ui.openModal({
    title: tr('Bayar dengan QRIS'),
    className: 'pm-qris',
    closeButton: true,
    body: el('div', {
      className: 'pm-qris-body',
      children: [
        view.mode === 'sandbox' ? el('p', { className: 'pm-sandbox', text: tr('MODE UJI (SANDBOX): tidak ada uang sungguhan. Bayar lewat simulator QRIS Midtrans.') }) : null,
        el('div', { className: 'pm-qris-head', children: [el('strong', { text: product.name }), el('strong', { className: 'pm-qris-amount', text: formatRupiah(view.amount) })] }),
        qrBox,
        IS_DEMO && view.mode === 'sandbox' ? demoPay() : null,
        timer,
        status,
        el('span', { className: 'item-meta pm-order-id', text: tr('ID pesanan: {id}', { id: view.orderId }) }),
      ],
    }),
    actions: [
      { label: tr('Cek status'), onClick: () => (void poll(), false) },
      { label: tr('Tutup'), variant: 'primary' },
    ],
    onClose: () => {
      stopped = true;
      window.clearTimeout(pollTimer);
      window.clearInterval(clock);
    },
  });
  paint();
  tick();
  pollTimer = window.setTimeout(() => void poll(), 4000);
}

/** Pesanan QRIS dari catatan pembayaran perangkat (untuk membuka lagi QR yang belum dibayar). */
function recordOrder(rec: PaymentRecord): OrderView {
  return { orderId: rec.orderId, productId: rec.productId, amount: rec.amount, status: rec.status, mode: rec.mode, qrString: rec.qrString ?? null, qrUrl: null, createdAt: rec.createdAt, expiresAt: rec.expiresAt, paidAt: null };
}

/**
 * Toko Premium (QRIS): Penawaran (Toko Dinamis, 0.28.0), Tema, Diamond, Angkringan Pass, Monthly Pass. Harga
 * Rupiah, status kepemilikan, konfirmasi, riwayat transaksi, dan pemulihan pembelian. Tanpa server pembayaran,
 * tombol beli dinonaktifkan dengan alasan. Tanpa `tab`, toko dibuka di Penawaran bila ada penawaran aktif.
 */
export function openPremiumStore(ctx: GameContext, ui: UIManager, tab?: Tab): ModalHandle {
  let current: Tab = tab ?? 'themes';
  /** Pemain sudah memilih tab sendiri: jangan dipindah otomatis ke Penawaran setelah daftar termuat. */
  let picked = tab !== undefined;
  let busy = false;
  // Penawaran dari server (cache singkat di PaymentSync). null = belum/gagal dimuat → tab disembunyikan.
  let offers: OffersResponse | null = ctx.payments?.cachedOffers ?? null;
  const hasOffers = (): boolean => (offers?.offers.length ?? 0) > 0;
  if (!picked && hasOffers()) current = 'offers';
  const body = el('div', { className: 'pm-body' });
  const tabs = el('div', { className: 'tab-row pm-tabs', attrs: { role: 'tablist', 'aria-label': tr('Kategori Toko Premium') } });
  const banner = el('div', { className: 'pm-store-banner' });
  const history = el('div', { className: 'pm-history' });

  const loggedIn = (): boolean => Boolean(ctx.cloud?.user);
  const blockReason = (): string | null => {
    if (!paymentsConfigured() || !ctx.payments) return tr('Pembayaran QRIS belum aktif di versi game ini.');
    if (ctx.payments.purchasesOpen === false) return tr('Pembayaran QRIS segera hadir. Sementara ini diamond bisa didapat dari Hadiah Harian, Lucky Box, dan Monthly Pass.');
    if (!ctx.cloud?.available) return tr('Pembelian butuh akun, tetapi fitur akun belum aktif di versi ini.');
    if (!loggedIn()) return tr('Masuk ke akun dulu: pembelian disimpan di akunmu dan bisa dipulihkan di perangkat lain.');
    return null;
  };

  /** Season yang dibeli & tanggal berakhirnya (ditampilkan sebelum membayar). */
  const monthlyNote = (): string => {
    const now = ctx.premium.clock.now();
    const id = seasonAt(now);
    if (id < 1) return tr('Season pertama belum dimulai.');
    const info = seasonInfo(id);
    return tr('Hanya berlaku untuk Season {id}, sampai {end} WIB (sisa {left}). Tidak diperpanjang otomatis. Hadiah Paid di level yang sudah kamu capai langsung terbuka.', {
      id,
      end: wib(info.endsAt),
      left: remainingText(info.endsAt - now),
    });
  };

  const buy = (product: ProductDef): void => {
    const reason = blockReason();
    if (reason) {
      ctx.notify(reason, 'warning', 5000);
      return;
    }
    ui.openModal({
      title: tr('Konfirmasi pembelian'),
      className: 'pm-confirm',
      body: el('div', {
        className: 'pm-confirm-body',
        children: [
          el('p', { className: 'modal-body', text: tr('{name} · {price}', { name: product.name, price: formatRupiah(product.price) }) }),
          el('p', { className: 'modal-body muted', text: product.description }),
          product.kind === 'monthly_pass' ? el('p', { className: 'panel-note is-warn', text: monthlyNote() }) : null,
          el('p', { className: 'panel-note', text: tr('Kamu akan mendapat kode QRIS. Produk baru aktif setelah pembayaranmu diterima, bukan saat tombol ditekan.') }),
        ],
      }),
      actions: [
        { label: tr('Batal') },
        {
          label: tr('Bayar dengan QRIS'),
          variant: 'primary',
          onClick: () => {
            if (busy) return;
            busy = true;
            render();
            ctx.payments!
              .startPurchase(product.id)
              .then((order) =>
                openQrisModal(ctx, ui, order, product, () => {
                  if (product.kind === 'monthly_pass') void ctx.premium.refreshMonthly().then(render);
                  render();
                }),
              )
              .catch((e: unknown) => ctx.notify(paymentErrorText(e), 'error', 6000))
              .finally(() => {
                busy = false;
                render();
              });
          },
        },
      ],
    });
  };

  const priceButton = (product: ProductDef, owned: boolean): HTMLElement => {
    const pending = ctx.premium.data.payments.records.some((r) => r.productId === product.id && r.status === 'pending' && r.expiresAt > Date.now());
    const btn = el('button', {
      className: 'btn btn-primary btn-sm pm-rp-btn',
      attrs: { type: 'button' },
      text: owned ? tr('Dimiliki') : pending ? tr('Menunggu bayar') : formatRupiah(product.price),
      onClick: () => buy(product),
    });
    btn.disabled = owned || busy || blockReason() !== null;
    if (pending && !owned) {
      btn.disabled = false;
      btn.onclick = () => {
        const rec = ctx.premium.data.payments.records.find((r) => r.productId === product.id && r.status === 'pending');
        if (rec) openQrisModal(ctx, ui, recordOrder(rec), product, render);
      };
    }
    return btn;
  };

  let offersUser = ctx.cloud?.user?.uid ?? null;
  const reloadOffers = (force: boolean): void => {
    if (!ctx.payments) return;
    void ctx.payments.loadOffers(force).then((res) => {
      offers = res;
      if (!picked && hasOffers()) current = 'offers';
      render();
    });
  };

  /** Catatan untuk penawaran yang berisi uang kas: masuk ke permainan yang sedang dimainkan. */
  const cashNote = (o: OfferView): HTMLElement | null =>
    o.contents.some((c) => c.kind === 'cash') ? el('p', { className: 'panel-note is-warn', text: tr('Uang kas masuk ke permainan yang sedang dimainkan di perangkat ini. Diamond, item, booster, dan tema masuk ke akunmu.') }) : null;

  const offerContents = (o: OfferView): HTMLElement =>
    el('ul', {
      className: 'pm-offer-list',
      children: o.contents.map((c) => el('li', { children: [premiumArt(contentArt(c), 18), el('span', { text: contentLabel(c) })] })),
    });

  const buyOffer = (o: OfferView): void => {
    const name = localText(o.name);
    if (o.priceKind === 'idr') {
      const reason = blockReason();
      if (reason) {
        ctx.notify(reason, 'warning', 5000);
        return;
      }
    } else if (!loggedIn()) {
      ctx.notify(tr('Penawaran butuh akun. Masuk ke akun dulu.'), 'warning', 5000);
      return;
    }
    const idr = o.priceKind === 'idr';
    ui.openModal({
      title: tr('Konfirmasi pembelian'),
      className: 'pm-confirm',
      body: el('div', {
        className: 'pm-confirm-body',
        children: [
          el('p', { className: 'modal-body', text: tr('{name} · {price}', { name, price: idr ? formatRupiah(o.price) : tr('{n} diamond', { n: o.price }) }) }),
          offerContents(o),
          cashNote(o),
          el('p', { className: 'panel-note', text: idr ? tr('Kamu akan mendapat kode QRIS. Produk baru aktif setelah pembayaranmu diterima, bukan saat tombol ditekan.') : tr('Diamond dipotong dari akunmu setelah server menyetujui pembelian.') }),
        ],
      }),
      actions: [
        { label: tr('Batal') },
        {
          label: idr ? tr('Bayar dengan QRIS') : tr('Beli'),
          variant: 'primary',
          onClick: () => {
            if (busy) return;
            busy = true;
            render();
            const done = (): void => {
              busy = false;
              reloadOffers(true);
            };
            if (idr) {
              ctx.payments!
                .startPurchase(offerProductId(o.id))
                .then((order) => openQrisModal(ctx, ui, order, { name }, () => reloadOffers(true)))
                .catch((e: unknown) => ctx.notify(paymentErrorText(e), 'error', 6000))
                .finally(done);
              return;
            }
            void ctx.premium
              .buyOffer(o)
              .then((res) => {
                const contents = res.ok ? res.value.offer?.contents ?? [] : [];
                if (res.ok && contents.length) revealRewards(ctx, ui, { title: name, art: 'gift', cards: contents.map(grantedCard) });
                else ctx.notify(res.message, res.ok ? 'success' : 'error', 6000);
              })
              .finally(done);
          },
        },
      ],
    });
  };

  const offerButton = (o: OfferView, left: number | null): HTMLElement | null => {
    if (left === 0) return null;
    if (!loggedIn()) {
      if (!ctx.cloud?.available) return null;
      return el('button', { className: 'btn btn-primary btn-sm', attrs: { type: 'button' }, text: tr('Masuk akun'), onClick: () => openAccountPanel(ui, ctx.cloud!) });
    }
    if (o.priceKind === 'diamonds') {
      const btn = el('button', {
        className: 'btn btn-primary btn-sm pm-price-btn',
        attrs: { type: 'button', 'aria-label': tr('Beli {name} seharga {n} diamond', { name: localText(o.name), n: o.price }) },
        children: [premiumArt('gem', 16), el('span', { text: String(o.price) })],
        onClick: () => buyOffer(o),
      });
      btn.disabled = busy;
      return btn;
    }
    const rec = ctx.premium.data.payments.records.find((r) => r.productId === offerProductId(o.id) && r.status === 'pending' && r.expiresAt > Date.now());
    if (rec) {
      return el('button', { className: 'btn btn-primary btn-sm pm-rp-btn', attrs: { type: 'button' }, text: tr('Menunggu bayar'), onClick: () => openQrisModal(ctx, ui, recordOrder(rec), { name: localText(o.name) }, () => reloadOffers(true)) });
    }
    const closed = blockReason() !== null;
    const btn = el('button', { className: 'btn btn-primary btn-sm pm-rp-btn', attrs: { type: 'button' }, text: closed ? tr('Segera hadir') : formatRupiah(o.price), onClick: () => buyOffer(o) });
    btn.disabled = closed || busy;
    return btn;
  };

  const offerCard = (o: OfferView): HTMLElement => {
    const left = o.bought === null ? null : offerRemaining(o, o.bought);
    const status: string[] = [];
    if (left === 0) status.push(o.limitPerAccount === 1 ? tr('✓ Sudah dibeli') : tr('✓ Batas pembelian tercapai'));
    else if (left !== null && (o.limitPerAccount ?? 0) > 1) status.push(tr('Sisa {n}×', { n: left }));
    // Tombol tidak menampilkan harga (tamu / QRIS belum dibuka): harga ditulis di baris status.
    if (left !== 0 && (!loggedIn() || (o.priceKind === 'idr' && blockReason() !== null))) status.unshift(o.priceKind === 'idr' ? formatRupiah(o.price) : tr('{n} diamond', { n: o.price }));
    if (o.endsAt !== null) status.push(tr('Berakhir dalam {time}', { time: remainingText(Math.max(0, o.endsAt - ctx.premium.clock.now())) }));
    return el('article', {
      className: `pm-card pm-offer${left === 0 ? ' is-done' : ''}`,
      children: [
        el('div', {
          className: 'pm-offer-head',
          children: [
            el('div', { className: 'pm-card-art', children: [premiumArt(o.art ?? 'gift', 40)] }),
            el('div', {
              className: 'pm-card-info',
              children: [
                el('div', { className: 'pm-offer-title', children: [el('strong', { className: 'item-name', text: localText(o.name) }), o.badge ? el('span', { className: 'pm-offer-badge', text: localText(o.badge) }) : null] }),
                el('span', { className: 'item-meta', text: localText(o.description) }),
              ],
            }),
          ],
        }),
        offerContents(o),
        el('div', {
          className: 'pm-offer-foot',
          children: [el('span', { className: `item-meta pm-offer-status${left === 0 ? ' is-good' : ''}`, text: status.join(' · ') }), offerButton(o, left)],
        }),
      ],
    });
  };

  const renderOffers = (): HTMLElement[] => [
    el('p', { className: 'panel-note', text: tr('Paket terbatas yang berganti dari waktu ke waktu. Harga & isi selalu mengikuti server.') }),
    el('div', { className: 'pm-grid pm-offer-grid', children: (offers?.offers ?? []).map(offerCard) }),
  ];

  /** Nama produk/penawaran untuk riwayat transaksi. */
  const recordName = (productId: string): string => {
    const product = productById(productId);
    if (product) return product.name;
    const id = offerIdOf(productId);
    const offer = id ? ctx.payments?.cachedOffers?.offers.find((o) => o.id === id) : undefined;
    return offer ? localText(offer.name) : id ? tr('Penawaran') : productId;
  };

  const renderThemes = (): HTMLElement[] => {
    const active = ctx.premium.data.entitlements.activeTheme;
    const card = (t: ThemeDef): HTMLElement => {
          const product = PRODUCTS.find((p) => p.themeId === t.id);
          const owned = ctx.premium.ownsTheme(t.id);
          const using = active === t.id;
          const useBtn = el('button', {
            className: `btn btn-sm ${using ? 'btn-secondary' : 'btn-primary'}`,
            attrs: { type: 'button' },
            text: using ? tr('Dipakai') : tr('Pakai'),
            onClick: () => {
              const res = ctx.premium.setTheme(t.id);
              ctx.notify(res.message, res.ok ? 'success' : 'error');
              render();
            },
          });
          useBtn.disabled = using;
          return el('div', {
            className: `pm-card pm-theme${using ? ' is-active' : ''}`,
            children: [
              themePreview(t),
              el('div', {
                className: 'pm-card-info',
                children: [
                  el('strong', { className: 'item-name', text: t.name }),
                  el('span', { className: 'item-meta', text: t.description ?? product?.description ?? tr('Tampilan malam klasik Juragan Angkringan. Gratis.') }),
                  worldTags(t) ? el('span', { className: 'item-meta pm-theme-tags', text: worldTags(t)! }) : null,
                  el('span', { className: 'item-meta pm-meta', text: t.free ? tr('Gratis') : owned ? tr('Dimiliki') : product?.rewardOnly ? tr('Hadiah eksklusif Monthly Pass') : formatRupiah(product?.price ?? 0) }),
                ],
              }),
              owned ? useBtn : product && !product.rewardOnly ? priceButton(product, false) : null,
            ],
          });
    };
    const groups: [ThemeCategory, string, string][] = [
      ['tampilan', tr('Tema tampilan'), tr('Mengubah warna & tekstur semua panel, tombol, dan warna cahaya lampu.')],
      ['lingkungan', tr('Lingkungan'), tr('Mengubah suasana dunia tempat berjualan: warna, langit/latar, cuaca & partikel, plus tampilan panel.')],
      ['event', tr('Event'), tr('Suasana khusus (mis. horor, festival): bisa mengubah dunia, lampu, dan wujud pelanggan.')],
    ];
    return [
      el('p', { className: 'panel-note', text: tr('Pakai satu tema sekaligus. Tema yang dibeli atau didapat milikmu selamanya.') }),
      ...groups.flatMap(([cat, title, note]) => {
        const list = THEMES.filter((t) => (t.category ?? 'tampilan') === cat);
        if (!list.length) return [];
        return [
          el('h3', { className: 'section-title', text: title }),
          el('p', { className: 'panel-note muted', text: note }),
          el('div', { className: 'pm-grid pm-grid-themes', children: list.map(card) }),
        ];
      }),
    ];
  };

  const renderDiamonds = (): HTMLElement[] => [
    el('p', { className: 'panel-note', text: tr('Diamond dipakai di Diamond Shop. Saldo sekarang: {n}.', { n: ctx.premium.diamonds }) }),
    el('div', {
      className: 'pm-grid',
      children: PRODUCTS.filter((p) => p.kind === 'diamonds').map((p) =>
        el('div', {
          className: 'pm-card',
          children: [
            el('div', { className: 'pm-card-art pm-gem-stack', children: [premiumArt('gem', 30)] }),
            el('div', {
              className: 'pm-card-info',
              children: [
                el('strong', { className: 'item-name', text: p.name }),
                el('span', { className: 'item-meta', text: p.bonusDiamonds ? tr('{d} diamond + bonus {b}', { d: p.diamonds ?? 0, b: p.bonusDiamonds }) : tr('{d} diamond', { d: p.diamonds ?? 0 }) }),
                el('span', { className: 'item-meta pm-meta', text: p.description }),
              ],
            }),
            priceButton(p, false),
          ],
        }),
      ),
    }),
  ];

  const renderPass = (): HTMLElement[] => {
    const p = productById('angkringan_pass')!;
    const owned = ctx.premium.ownsPass();
    return [
      el('div', {
        className: `pm-pass${owned ? ' is-owned' : ''}`,
        children: [
          el('div', { className: 'pm-pass-head', children: [premiumArt('pass', 56), el('div', { children: [el('h3', { className: 'pm-pass-title', text: p.name }), el('p', { className: 'item-meta', text: p.description })] })] }),
          el('ul', { className: 'pm-pass-list', children: passBenefits().map((b) => el('li', { text: b })) }),
          el('p', { className: 'panel-note', text: tr('Berlaku selamanya untuk semua save di akun ini. Bonus stok diberikan sekali setiap hari game baru, sesuai batas stok tiap menu.') }),
          el('div', { className: 'pm-pass-foot', children: [owned ? el('strong', { className: 'is-good', text: tr('✓ Sudah dimiliki') }) : priceButton(p, false)] }),
        ],
      }),
      el('h3', { className: 'section-title', text: tr('Booster Pass Permanen') }),
      el('p', { className: 'panel-note muted', text: tr('Tambahan untuk Angkringan Pass, bukan pengganti. Berlaku selamanya, tersimpan di akun, dan ikut saat ganti perangkat. Efeknya dijumlahkan dengan Pass dan Booster Pass biasa.') }),
      el('div', {
        className: 'pm-grid',
        children: BOOSTER_PASS_KINDS.map((kind) => {
          const prod = permBoosterProduct(kind);
          const has = ctx.premium.ownsPerm(kind);
          return el('div', {
            className: `pm-card${has ? ' is-active' : ''}`,
            children: [
              el('div', { className: 'pm-card-art', children: [premiumArt(BOOSTER_ART[kind], 30)] }),
              el('div', {
                className: 'pm-card-info',
                children: [
                  el('strong', { className: 'item-name', text: tr('{name} — Permanent', { name: boosterPassName(kind) }) }),
                  el('span', { className: 'item-meta', text: effectLines(PERMANENT_BOOSTER_EFFECTS[kind]).join(' · ') }),
                  has ? el('span', { className: 'item-meta pm-meta is-good', text: tr('✓ Aktif permanen') }) : null,
                ],
              }),
              priceButton(prod, has),
            ],
          });
        }),
      }),
    ];
  };

  const renderMonthly = (): HTMLElement[] => {
    const p = productById('monthly_pass')!;
    const now = ctx.premium.clock.now();
    const id = seasonAt(now);
    const owned = ctx.premium.monthly?.current?.season === id && ctx.premium.monthly.current.ownsPaid === true;
    const PAID_TRACK = seasonTracks(Math.max(1, id)).paid;
    const diamonds = PAID_TRACK.reduce((n, r) => n + (r.kind === 'diamonds' ? r.amount : 0), 0);
    const cash = PAID_TRACK.reduce((n, r) => n + (r.kind === 'cash' ? r.amount : 0), 0);
    const highlights = [
      tr('{n} hadiah Paid Track (1 per level, level 1–{max})', { n: PAID_TRACK.length, max: MONTHLY_SEASON.maxLevel }),
      tr('Total {d} diamond dan {cash} uang kas', { d: diamonds, cash: formatRupiah(cash) }),
      ...PAID_TRACK.filter((r) => r.kind === 'theme' || r.kind === 'badge').map((r) => mpRewardLabel(r)),
      tr('Booster Pass, Paket Bahan Eksklusif, Voucher Upgrade & Ekspansi Cabang, Lucky Box Premium'),
    ];
    return [
      el('div', {
        className: `pm-pass${owned ? ' is-owned' : ''}`,
        children: [
          el('div', { className: 'pm-pass-head', children: [premiumArt('calendar', 56), el('div', { children: [el('h3', { className: 'pm-pass-title', text: id >= 1 ? tr('{name} · Season {id}', { name: p.name, id }) + (seasonTitle(id) ? ` · ${seasonTitle(id)}` : '') : p.name }), el('p', { className: 'item-meta', text: p.description })] })] }),
          el('ul', { className: 'pm-pass-list', children: highlights.map((b) => el('li', { text: b })) }),
          el('p', { className: 'panel-note', text: id >= 1 ? monthlyNote() : tr('Season 1 mulai {start} WIB.', { start: wib(seasonInfo(1).startsAt) }) }),
          el('div', {
            className: 'pm-pass-foot',
            children: [
              owned ? el('strong', { className: 'is-good', text: tr('✓ Paid Track Season {id} terbuka', { id }) }) : id >= 1 ? priceButton(p, false) : null,
              el('button', { className: 'btn btn-secondary btn-sm', text: tr('Lihat Monthly Pass'), attrs: { type: 'button' }, onClick: () => { handle.close(); ctx.bus.emit('ui:open-panel', { panel: 'monthly' }); } }),
            ],
          }),
        ],
      }),
    ];
  };

  const renderHistory = (): void => {
    const recs = [...ctx.premium.data.payments.records].reverse().slice(0, 10);
    history.replaceChildren(
      el('h3', { className: 'section-title', text: tr('Riwayat transaksi') }),
      ...(recs.length
        ? recs.map((r) =>
            el('div', {
              className: 'pm-ledger-row',
              children: [
                el('strong', { text: recordName(r.productId) }),
                el('span', { className: `pm-pay-status is-${r.status}`, text: statusLabel(r.status) }),
                el('span', { className: 'item-meta', text: formatRupiah(r.amount) }),
                el('span', { className: 'item-meta', text: new Date(r.createdAt).toLocaleString() }),
              ],
            }),
          )
        : [el('p', { className: 'panel-note muted', text: tr('Belum ada transaksi.') })]),
    );
  };

  const restoreBtn = el('button', {
    className: 'btn btn-secondary btn-sm',
    attrs: { type: 'button' },
    text: tr('Pulihkan pembelian'),
    onClick: () => {
      if (!ctx.payments || !loggedIn()) {
        ctx.notify(blockReason() ?? '', 'warning');
        return;
      }
      restoreBtn.disabled = true;
      ctx.payments
        .resumePending()
        .then(() => ctx.payments!.restore())
        .then((n) => ctx.notify(n ? tr('{n} diamond baru masuk ke akunmu.', { n }) : tr('Dompet akun sudah terbaru: diamond, Pass, booster permanen, Monthly Pass, dan tema sudah terpasang.'), 'success'))
        .catch((e: unknown) => ctx.notify(paymentErrorText(e), 'error', 6000))
        .finally(() => {
          restoreBtn.disabled = false;
          render();
        });
    },
  });

  const render = (): void => {
    const reason = blockReason();
    const parts: HTMLElement[] = reason
      ? [el('p', { className: 'pm-store-note', text: reason })]
      : [el('p', { className: 'pm-store-note is-ok', text: tr('Bayar dengan QRIS dari aplikasi bank atau e-wallet. Produk masuk ke akunmu setelah pembayaran diterima, dan muncul di semua perangkat yang memakai akun ini.') })];
    if (reason && ctx.cloud?.available && !loggedIn()) parts.push(el('button', { className: 'btn btn-primary btn-sm', text: tr('Masuk akun'), attrs: { type: 'button' }, onClick: () => openAccountPanel(ui, ctx.cloud!) }));
    banner.replaceChildren(...parts);
    if (current === 'offers' && !hasOffers()) current = 'themes';
    const defs: [Tab, string][] = [
      ...(hasOffers() ? ([['offers', tr('Penawaran')]] as [Tab, string][]) : []),
      ['themes', tr('Tema')],
      ['diamonds', tr('Diamond')],
      ['pass', tr('Angkringan Pass')],
      ['monthly', tr('Monthly Pass')],
    ];
    tabs.replaceChildren(
      ...defs.map(([id, label]) =>
        el('button', {
          className: `tab-btn${current === id ? ' is-active' : ''}`,
          text: label,
          attrs: { type: 'button', role: 'tab', 'aria-selected': String(current === id) },
          onClick: () => {
            current = id;
            picked = true;
            render();
          },
        }),
      ),
    );
    body.replaceChildren(...(current === 'offers' ? renderOffers() : current === 'themes' ? renderThemes() : current === 'diamonds' ? renderDiamonds() : current === 'pass' ? renderPass() : renderMonthly()));
    renderHistory();
  };

  const offs = [
    ctx.bus.on('profile:changed', () => render()),
    ctx.cloud?.onChange(() => {
      // Masuk/keluar akun: jumlah pembelian penawaran ikut akun, jadi daftar dimuat ulang.
      const uid = ctx.cloud?.user?.uid ?? null;
      if (uid !== offersUser) {
        offersUser = uid;
        reloadOffers(true);
      }
      render();
    }) ?? (() => undefined),
  ];
  const handle = ui.openModal({
    title: tr('Toko Premium'),
    className: 'sheet sheet-store',
    closeButton: true,
    body: el('div', { children: [banner, tabs, body, history] }),
    footer: el('div', { className: 'panel-footer pm-store-foot', children: [restoreBtn] }),
    actions: [],
    onClose: () => offs.forEach((off) => off()),
  });
  render();
  // Status buka/tutup pembelian dari server (bisa berubah tanpa update game).
  if (ctx.payments) void ctx.payments.syncTime().then(render, () => undefined);
  reloadOffers(false);
  if (ctx.payments && loggedIn()) void ctx.payments.reconnect().then(() => ctx.payments!.resumePending()).then(render, () => undefined);
  return handle;
}
