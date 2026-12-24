import { describe, expect, it } from 'vitest';
import { ACCOUNT_RULES, CASH_PACKS, TUTORIAL_REWARD } from '../src/config/premiumConfig';
import { GameContext } from '../src/core/GameContext';
import { takeLoan } from '../src/systems/BankSystem';
import { MemoryStorage } from '../src/systems/SaveSystem';
import { TUTORIAL_DONE } from '../src/systems/TutorialSystem';
import { creditDiamonds } from '../src/premium/profile';
import type { PremiumOp } from '../src/premium/ops';
import { PaymentApiError, PaymentSync, type PaymentClient } from '../src/premium/payments/PaymentClient';
import { AccountService } from '../server/payments/src/account';
import { midtransSignature, type ChargeInput, type GatewayStatus } from '../server/payments/src/midtrans';
import { MemoryRepo } from '../server/payments/src/repo';
import { PaymentError, PaymentService } from '../server/payments/src/service';
import type { OrderStatus } from '../server/payments/src/types';

/**
 * DOMPET AKUN (0.26.1): diamond yang dibeli di perangkat A harus terlihat di perangkat B dengan akun sama.
 * Server (PaymentService + AccountService + MemoryRepo) berjalan di proses yang sama; setiap "perangkat"
 * adalah GameContext sendiri dengan penyimpanan sendiri, terhubung lewat klien palsu yang meniru HTTP.
 */

const KEY = 'SB-Mid-server-UJICOBA123';
/** 9 Des 2026 10:00 WIB. */
const T0 = Date.UTC(2026, 11, 9, 3, 0, 0);
const DAY = 86_400_000;

class FakeGateway {
  readonly mode = 'sandbox' as const;
  readonly truth = new Map<string, { status: OrderStatus; gross: number }>();
  async chargeQris(input: ChargeInput) {
    this.truth.set(input.orderId, { status: 'pending', gross: input.amount });
    return { transactionId: `tx-${input.orderId}`, qrString: `0002-${input.orderId}`, qrUrl: null, expiresAt: null, status: 'pending' as const };
  }
  async status(orderId: string): Promise<GatewayStatus | null> {
    const t = this.truth.get(orderId);
    return t ? { orderId, status: t.status, grossAmount: t.gross, transactionId: `tx-${orderId}` } : null;
  }
}

function server() {
  const clock = { t: T0 };
  const repo = new MemoryRepo();
  const gw = new FakeGateway();
  let n = 0;
  const pay = new PaymentService({ repo, gateway: gw, signatureKey: KEY, now: () => clock.t, randomId: () => `id${++n}aaaa` });
  const acc = new AccountService(repo, () => clock.t);
  /** Pemain membayar QR di aplikasi bank → Midtrans mengirim notifikasi. */
  const pay_ = async (orderId: string, gross: number) => {
    gw.truth.set(orderId, { status: 'paid', gross });
    const g = `${gross}.00`;
    await pay.handleNotification({ order_id: orderId, status_code: '200', gross_amount: g, transaction_status: 'settlement', signature_key: await midtransSignature(orderId, '200', g, KEY) });
  };
  return { clock, repo, gw, pay, acc, settle: pay_ };
}

type Server = ReturnType<typeof server>;

/** Klien palsu: memanggil layanan server lalu meniru JSON + kode error HTTP seperti PaymentClient asli. */
class InProcClient {
  offline = false;
  /** Server menjalankan permintaan, tetapi jawabannya hilang di jalan (sekali). */
  dropNextResponse = false;
  /** Dipanggil setelah operasi dompet dijalankan server, sebelum jawaban sampai (meniru perubahan di game). */
  afterRun: (() => void) | null = null;
  requests = 0;
  constructor(
    private readonly srv: Server,
    public uid: string,
  ) {}
  private async call<T>(fn: () => Promise<T>): Promise<T> {
    this.requests++;
    if (this.offline) throw new PaymentApiError('network', 0);
    let r: T;
    try {
      r = await fn();
    } catch (e) {
      if (e instanceof PaymentError) throw new PaymentApiError(e.code, e.httpStatus, e.detailMessage, e.details);
      throw e;
    }
    if (this.dropNextResponse) {
      this.dropNextResponse = false;
      throw new PaymentApiError('network', 0);
    }
    return JSON.parse(JSON.stringify(r)) as T;
  }
  time() {
    return Promise.resolve({ now: this.srv.clock.t });
  }
  account() {
    return this.call(() => this.srv.acc.snapshot(this.uid));
  }
  accountOp(op: PremiumOp, key: string) {
    return this.call(async () => {
      const r = await this.srv.acc.run(this.uid, key, op);
      this.afterRun?.();
      this.afterRun = null;
      return r;
    });
  }
  accountOpStatus(key: string) {
    return this.call(() => this.srv.acc.opStatus(this.uid, key));
  }
  accountRefund(key: string) {
    return this.call(async () => ({ account: await this.srv.acc.refund(this.uid, key) }));
  }
  importGuest(deviceId: string, diamonds: number, items: Record<string, number>) {
    return this.call(() => this.srv.acc.importGuest(this.uid, deviceId, diamonds, items));
  }
  createOrder(productId: string, key: string) {
    return this.call(() => this.srv.pay.createOrder(this.uid, productId, key));
  }
  order(orderId: string) {
    return this.call(() => this.srv.pay.getOrder(this.uid, orderId));
  }
  orders() {
    return this.call(async () => ({ orders: await this.srv.pay.listOrders(this.uid) }));
  }
}

interface Device {
  ctx: GameContext;
  client: InProcClient;
  sync: PaymentSync;
  notes: string[];
}

function device(srv: Server, uid = 'uid-altana', opts: { storage?: MemoryStorage } = {}): Device {
  const ctx = new GameContext({ storage: opts.storage ?? new MemoryStorage() });
  (ctx.premium.clock as unknown as { deviceNow: () => number }).deviceNow = () => srv.clock.t;
  ctx.startNewGame();
  ctx.store.update('uji', (d) => {
    d.tutorial = TUTORIAL_DONE;
  });
  const client = new InProcClient(srv, uid);
  const notes: string[] = [];
  const sync = new PaymentSync(ctx.premium, client as unknown as PaymentClient, (m) => notes.push(m));
  ctx.payments = sync;
  return { ctx, client, sync, notes };
}

function unguard(d: Device): void {
  (d.ctx.premium as unknown as { lastOp: null }).lastOp = null;
}

/** Beli produk lewat QRIS di perangkat ini sampai lunas. */
async function buy(srv: Server, d: Device, productId: string): Promise<void> {
  const order = await d.sync.startPurchase(productId);
  await srv.settle(order.orderId, order.amount);
  await d.sync.refreshOrder(order.orderId);
}

/** Tandai operasi tertunda sudah cukup lama (lewat masa tunggu pengecekan ulang). */
function agePending(d: Device): void {
  d.ctx.premium.profile.update('uji', (p) => {
    for (const op of p.account?.pending ?? []) op.at -= 60_000;
  });
}

describe('dompet akun: diamond terbawa ke perangkat lain', () => {
  it('beli diamond di perangkat A → login di perangkat B dengan akun sama → diamond ada di B', async () => {
    const srv = server();
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    await buy(srv, a, 'diamond_medium');
    expect(a.ctx.premium.diamonds).toBe(350);

    const b = device(srv);
    await b.sync.attach(b.client.uid);
    expect(b.ctx.premium.mode).toBe('account');
    expect(b.ctx.premium.diamonds).toBe(350);
    expect(b.ctx.premium.wallet.wallet.ledger.at(-1)).toMatchObject({ source: 'purchase', kind: 'credit', amount: 350 });
  });

  it('diamond dipakai di A → saldo B ikut berkurang; uang kas hanya masuk ke save A', async () => {
    const srv = server();
    const a = device(srv);
    const b = device(srv);
    await a.sync.attach(a.client.uid);
    await b.sync.attach(b.client.uid);
    await buy(srv, a, 'diamond_medium');
    const pack = CASH_PACKS[1]!;
    const moneyA = a.ctx.store.get().player.money;
    const moneyB = b.ctx.store.get().player.money;
    const res = await a.ctx.premium.exchangeCash(pack.id);
    expect(res.ok).toBe(true);
    expect(a.ctx.premium.diamonds).toBe(350 - pack.diamonds);
    expect(a.ctx.store.get().player.money).toBe(moneyA + pack.cash);
    await b.sync.restore();
    expect(b.ctx.premium.diamonds).toBe(350 - pack.diamonds);
    expect(b.ctx.store.get().player.money).toBe(moneyB);
  });

  it('akun lain tidak melihat diamond akun ini', async () => {
    const srv = server();
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    await buy(srv, a, 'diamond_small');
    const other = device(srv, 'uid-lain');
    await other.sync.attach('uid-lain');
    expect(other.ctx.premium.diamonds).toBe(0);
  });

  it('diamond pembelian masuk dompet akun tepat sekali (notifikasi ganda, muat ulang berkali-kali)', async () => {
    const srv = server();
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    const order = await a.sync.startPurchase('diamond_small');
    await srv.settle(order.orderId, order.amount);
    await srv.settle(order.orderId, order.amount);
    for (let i = 0; i < 3; i++) await a.sync.restore();
    expect(a.ctx.premium.diamonds).toBe(130);
    expect((await srv.acc.snapshot(a.client.uid)).wallet.diamonds).toBe(130);
  });

  it('Pass dibeli di A aktif di save B; keluar akun di B → Pass tidak aktif', async () => {
    const srv = server();
    const a = device(srv);
    const b = device(srv);
    await a.sync.attach(a.client.uid);
    await buy(srv, a, 'angkringan_pass');
    expect(a.ctx.store.get().premium.passActive).toBe(true);
    await b.sync.attach(b.client.uid);
    expect(b.ctx.premium.ownsPass()).toBe(true);
    expect(b.ctx.store.get().premium.passActive).toBe(true);
    b.sync.detach();
    expect(b.ctx.premium.mode).toBe('guest');
    expect(b.ctx.premium.ownsPass()).toBe(false);
    expect(b.ctx.store.get().premium.passActive).toBe(false);
    expect(b.ctx.premium.data.account).toBeNull();
  });
});

describe('dompet akun: keamanan transaksi', () => {
  it('kunci idempotensi sama dikirim ulang → diamond dipotong sekali, hasil lama dikembalikan', async () => {
    const srv = server();
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    await buy(srv, a, 'diamond_small');
    const op = { type: 'cash_pack', packId: CASH_PACKS[0]!.id };
    const first = await srv.acc.run(a.client.uid, 'kunci-ulang-01', op);
    const again = await srv.acc.run(a.client.uid, 'kunci-ulang-01', op);
    expect(first.replay).toBe(false);
    expect(again.replay).toBe(true);
    expect(again.outcome).toEqual(first.outcome);
    expect(again.account.wallet.diamonds).toBe(130 - CASH_PACKS[0]!.diamonds);
    await expect(srv.acc.run(a.client.uid, 'kunci-ulang-01', { type: 'mass_stock' })).rejects.toMatchObject({ code: 'idempotency_key_reused' });
  });

  it('dua perangkat menulis bersamaan: tidak ada perubahan yang hilang', async () => {
    const srv = server();
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    await buy(srv, a, 'diamond_small');
    // Tepat sebelum penulisan, perangkat lain memotong 20 diamond lebih dulu.
    srv.repo.beforeCommit = () => {
      const row = srv.repo.accounts.get(a.client.uid)!;
      const st = JSON.parse(row.state) as { wallet: { diamonds: number } };
      st.wallet.diamonds -= 20;
      srv.repo.accounts.set(a.client.uid, { ...row, state: JSON.stringify(st), version: row.version + 1 });
    };
    const res = await srv.acc.run(a.client.uid, 'kunci-bentrok-1', { type: 'cash_pack', packId: CASH_PACKS[0]!.id });
    expect(srv.repo.conflicts).toBe(1);
    expect(res.account.wallet.diamonds).toBe(130 - 20 - CASH_PACKS[0]!.diamonds);
  });

  it('saldo kurang ditolak di perangkat tanpa mengirim permintaan; di server juga ditolak', async () => {
    const srv = server();
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    const before = a.client.requests;
    const res = await a.ctx.premium.exchangeCash(CASH_PACKS[0]!.id);
    expect(res.ok).toBe(false);
    expect(res.ok ? '' : res.code).toBe('diamond-short');
    expect(a.client.requests).toBe(before);
    await expect(srv.acc.run(a.client.uid, 'kunci-kurang-01', { type: 'cash_pack', packId: CASH_PACKS[0]!.id })).rejects.toMatchObject({ code: 'diamond-short' });
  });

  it('operasi tidak dikenal / angka tidak wajar ditolak server', async () => {
    const srv = server();
    await expect(srv.acc.run('u1', 'kunci-aneh-001', { type: 'beri_diamond', amount: 9999 })).rejects.toMatchObject({ code: 'bad_op' });
    await expect(srv.acc.run('u1', 'kunci-aneh-002', { type: 'debt_eraser', cost: 1 })).rejects.toMatchObject({ code: 'bad_op' });
    await expect(srv.acc.run('u1', 'x', { type: 'mass_stock' })).rejects.toMatchObject({ code: 'bad_idempotency_key' });
  });

  it('jawaban server hilang: diamond terpotong sekali, efek diterapkan sekali saat dicek ulang', async () => {
    const srv = server();
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    await buy(srv, a, 'diamond_small');
    const pack = CASH_PACKS[0]!;
    const money = a.ctx.store.get().player.money;
    const notices: string[] = [];
    a.ctx.bus.on('notify', ({ message }) => void notices.push(message));
    a.client.dropNextResponse = true;
    const res = await a.ctx.premium.exchangeCash(pack.id);
    expect(res.ok).toBe(false);
    expect(res.ok ? '' : res.code).toBe('unconfirmed');
    expect(a.ctx.store.get().player.money).toBe(money);
    expect(a.ctx.premium.pendingOps).toHaveLength(1);
    agePending(a);
    await a.ctx.premium.resumePending();
    await a.ctx.premium.resumePending();
    expect(a.ctx.store.get().player.money).toBe(money + pack.cash);
    expect(a.ctx.premium.pendingOps).toHaveLength(0);
    expect(a.ctx.premium.diamonds).toBe(130 - pack.diamonds);
    expect(notices.some((n) => n.includes('Transaksi tertunda selesai'))).toBe(true);
  });

  it('game ditutup setelah server menjawab: efek diterapkan sekali (kunci dicatat di save)', async () => {
    const srv = server();
    const storage = new MemoryStorage();
    const a = device(srv, 'uid-altana', { storage });
    await a.sync.attach(a.client.uid);
    await buy(srv, a, 'diamond_small');
    const pack = CASH_PACKS[0]!;
    const money = a.ctx.store.get().player.money;
    expect((await a.ctx.premium.exchangeCash(pack.id)).ok).toBe(true);
    // Profil tersimpan dengan operasi yang (seolah) belum selesai — mis. tab tertutup tepat setelah efek diterapkan.
    const key = a.ctx.store.get().premium.appliedOps.at(-1)!;
    a.ctx.premium.profile.update('uji', (p) => {
      p.account!.pending.push({ key, op: { type: 'cash_pack', packId: pack.id }, at: 0, outcome: { type: 'cash_pack', spent: pack.diamonds, cash: pack.cash, refundable: true, at: 0 } });
    });
    await a.ctx.premium.resumePending();
    expect(a.ctx.store.get().player.money).toBe(money + pack.cash);
    expect(a.ctx.premium.pendingOps).toHaveLength(0);
  });

  it('efek gagal diterapkan (utang berubah) → diamond dikembalikan lewat server', async () => {
    const srv = server();
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    await buy(srv, a, 'diamond_medium');
    a.ctx.store.update('uji', (d) => {
      d.player.money = 500_000;
      takeLoan(d, 200_000, 14);
    });
    // Tepat setelah server memotong diamond, utang di game berubah (mis. dicicil di tab lain).
    a.client.afterRun = () => a.ctx.store.update('uji', (d) => void (d.bank.loan!.interest += 50_000));
    const res = await a.ctx.premium.eraseDebt();
    expect(res.ok).toBe(false);
    expect(res.message).toMatch(/Diamond dikembalikan/);
    expect(a.ctx.premium.diamonds).toBe(350);
    expect(a.ctx.store.get().bank.loan).not.toBeNull();
    expect(a.ctx.premium.wallet.wallet.ledger.at(-1)).toMatchObject({ source: 'refund', kind: 'credit' });
    // Pengembalian hanya sekali.
    const key = srv.repo.accountOps.at(-1)!.idem_key;
    await srv.acc.refund(a.client.uid, key);
    expect((await srv.acc.snapshot(a.client.uid)).wallet.diamonds).toBe(350);
  });

  it('Lucky Box diundi server: hasilnya sama di semua perangkat & tidak bisa diulang dengan muat ulang', async () => {
    const srv = server();
    const a = device(srv);
    const b = device(srv);
    await a.sync.attach(a.client.uid);
    await b.sync.attach(b.client.uid);
    await buy(srv, a, 'diamond_medium');
    const res = await a.ctx.premium.buyLuckyBox();
    expect(res.ok).toBe(true);
    await b.sync.restore();
    expect(b.ctx.premium.diamonds).toBe(a.ctx.premium.diamonds);
    expect(b.ctx.premium.wallet.flags.luckySeed).toBe(2);
  });
});

describe('dompet akun: hadiah harian & tutorial per akun', () => {
  it('hadiah harian diklaim di A → B tidak bisa mengklaim hari yang sama, walau jam B dimajukan', async () => {
    const srv = server();
    const a = device(srv);
    const b = device(srv);
    await a.sync.attach(a.client.uid);
    await b.sync.attach(b.client.uid);
    const res = await a.ctx.premium.claimDaily();
    expect(res.ok).toBe(true);
    await b.sync.restore();
    expect(b.ctx.premium.dailyStatus().block).toBe('claimed');
    // Jam perangkat B dimajukan sehari: server tetap memakai jamnya sendiri.
    (b.ctx.premium.clock as unknown as { deviceNow: () => number }).deviceNow = () => srv.clock.t + DAY;
    unguard(b);
    const cheat = await b.ctx.premium.claimDaily();
    expect(cheat.ok).toBe(false);
    expect(cheat.ok ? '' : cheat.code).toBe('daily-claimed');
    // Besok (jam server): bisa diklaim di perangkat mana pun, streak berlanjut.
    srv.clock.t += DAY;
    (b.ctx.premium.clock as unknown as { deviceNow: () => number }).deviceNow = () => srv.clock.t;
    unguard(b);
    const next = await b.ctx.premium.claimDaily();
    expect(next.ok).toBe(true);
    expect(next.ok && next.value.cycleDay).toBe(2);
  });

  it('hadiah tutorial sekali per akun di semua perangkat', async () => {
    const srv = server();
    const a = device(srv);
    const b = device(srv);
    await a.sync.attach(a.client.uid);
    await b.sync.attach(b.client.uid);
    const first = await a.ctx.premium.grantTutorialReward();
    expect(first.ok && first.value).toBe(true);
    expect(a.ctx.premium.diamonds).toBe(TUTORIAL_REWARD.diamonds);
    await b.sync.restore();
    const second = await b.ctx.premium.grantTutorialReward();
    expect(second.ok && second.value).toBe(false);
    expect(b.ctx.premium.diamonds).toBe(TUTORIAL_REWARD.diamonds);
  });

  it('tutorial selesai saat offline → hadiah masuk setelah terhubung', async () => {
    const srv = server();
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    a.client.offline = true;
    a.sync.detach();
    a.ctx.premium.setAccount(a.client.uid, null); // login, tetapi server tidak terjangkau
    const res = await a.ctx.premium.grantTutorialReward();
    expect(res.ok).toBe(false);
    a.ctx.store.update('uji', (d) => void (d.premium.tutorialRewardDue = true));
    a.client.offline = false;
    unguard(a);
    await a.sync.attach(a.client.uid);
    for (let i = 0; i < 20 && a.ctx.premium.diamonds === 0; i++) await new Promise((r) => setTimeout(r, 0));
    expect(a.ctx.premium.diamonds).toBe(TUTORIAL_REWARD.diamonds);
    expect(a.ctx.store.get().premium.tutorialRewardDue).toBeUndefined();
  });
});

describe('dompet akun: tamu, offline, pindah akun', () => {
  it('diamond tamu dipindah ke akun sekali saat pertama login (dibatasi), lalu dompet tamu kosong', async () => {
    const srv = server();
    const a = device(srv);
    a.ctx.premium.profile.update('uji', (p) => {
      creditDiamonds(p, 40, 'daily', T0);
      p.items.booster_customer = 2;
    });
    await a.sync.attach(a.client.uid);
    expect(a.ctx.premium.diamonds).toBe(40);
    expect(a.ctx.premium.items.booster_customer).toBe(2);
    expect(a.ctx.premium.data.wallet.diamonds).toBe(0);
    expect(a.ctx.premium.data.flags.importedTo).toBe(a.client.uid);
    // Keluar lalu login akun lain di perangkat yang sama: tidak ada yang bisa dipindah lagi.
    a.sync.detach();
    a.client.uid = 'uid-lain';
    await a.sync.attach('uid-lain');
    expect(a.ctx.premium.diamonds).toBe(0);
  });

  it('pemindahan tamu dibatasi server', async () => {
    const srv = server();
    const a = device(srv);
    a.ctx.premium.profile.update('uji', (p) => void creditDiamonds(p, 5_000, 'daily', T0));
    await a.sync.attach(a.client.uid);
    expect(a.ctx.premium.diamonds).toBe(ACCOUNT_RULES.guestImportMaxDiamonds);
    // Perangkat yang sama tidak bisa dipindah ke akun lain di server.
    await expect(srv.acc.importGuest('uid-lain', 'perangkat-01', 10, {})).resolves.toBeTruthy();
    await expect(srv.acc.importGuest('uid-ketiga', 'perangkat-01', 10, {})).rejects.toMatchObject({ code: 'device_imported' });
  });

  it('offline: saldo akun terakhir tetap tampil, tetapi diamond tidak bisa dipakai', async () => {
    const srv = server();
    const storage = new MemoryStorage();
    const a = device(srv, 'uid-altana', { storage });
    await a.sync.attach(a.client.uid);
    await buy(srv, a, 'diamond_small');
    // Buka game lagi tanpa internet: salinan dompet akun dari sesi sebelumnya.
    const again = device(srv, 'uid-altana', { storage });
    again.client.offline = true;
    again.ctx.premium.setAccount('uid-altana', null);
    await again.sync.attach('uid-altana');
    expect(again.ctx.premium.mode).toBe('account');
    expect(again.ctx.premium.online).toBe(false);
    expect(again.ctx.premium.diamonds).toBe(130);
    const res = await again.ctx.premium.exchangeCash(CASH_PACKS[0]!.id);
    expect(res.ok).toBe(false);
    expect(res.ok ? '' : res.code).toBe('offline');
    expect(again.ctx.premium.dailyStatus().block).toBe('offline');
    // Koneksi kembali.
    again.client.offline = false;
    await again.sync.reconnect();
    expect(again.ctx.premium.online).toBe(true);
    unguard(again);
    expect((await again.ctx.premium.exchangeCash(CASH_PACKS[0]!.id)).ok).toBe(true);
  });

  it('dompet tamu tetap bekerja tanpa server pembayaran (tanpa login)', async () => {
    const ctx = new GameContext({ storage: new MemoryStorage() });
    ctx.startNewGame();
    ctx.premium.profile.update('uji', (p) => void creditDiamonds(p, 20, 'daily', T0));
    expect(ctx.premium.mode).toBe('guest');
    expect((await ctx.premium.exchangeCash(CASH_PACKS[0]!.id)).ok).toBe(true);
    expect(ctx.premium.diamonds).toBe(10);
  });
});
