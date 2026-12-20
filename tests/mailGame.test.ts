import { describe, expect, it } from 'vitest';
import { REAL_DAY_MS } from '../src/config/premiumConfig';
import { GameContext } from '../src/core/GameContext';
import { MAIL_CACHE_KEY } from '../src/cloud/accountData';
import { MailBox } from '../src/premium/MailBox';
import { seasonInfo } from '../src/premium/monthly';
import type { PremiumOp } from '../src/premium/ops';
import { apiErrorText, PaymentApiError, PaymentSync, type PaymentClient } from '../src/premium/payments/PaymentClient';
import { MemoryStorage } from '../src/systems/SaveSystem';
import { TUTORIAL_DONE } from '../src/systems/TutorialSystem';
import { AccountService } from '../server/payments/src/account';
import { MailService } from '../server/payments/src/mail';
import { MonthlyService } from '../server/payments/src/monthly';
import { MemoryRepo } from '../server/payments/src/repo';
import { RedeemService } from '../server/payments/src/redeem';
import { PaymentError } from '../server/payments/src/service';
import type { MailRow } from '../server/payments/src/types';

/** Kotak Surat dari sisi GAME (0.29.0): daftar, dibaca, klaim tepat sekali, salinan di perangkat, tamu. */

const S1 = seasonInfo(1);
const T0 = S1.startsAt + REAL_DAY_MS;

function server() {
  const clock = { t: T0 };
  const repo = new MemoryRepo();
  return { clock, repo, acc: new AccountService(repo, () => clock.t), mail: new MailService(repo, () => clock.t), monthly: new MonthlyService(repo, () => clock.t), redeem: new RedeemService(repo, () => clock.t) };
}
type Server = ReturnType<typeof server>;

class InProcClient {
  constructor(
    private readonly srv: Server,
    public uid: string,
  ) {}
  private async call<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return JSON.parse(JSON.stringify(await fn())) as T;
    } catch (e) {
      if (e instanceof PaymentError) throw new PaymentApiError(e.code, e.httpStatus, e.detailMessage, e.details);
      throw e;
    }
  }
  time() {
    return Promise.resolve({ now: this.srv.clock.t });
  }
  account() {
    return this.call(() => this.srv.acc.snapshot(this.uid));
  }
  accountOp(op: PremiumOp, key: string) {
    return this.call(() => this.srv.acc.run(this.uid, key, op));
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
  orders() {
    return Promise.resolve({ orders: [] });
  }
  monthly() {
    return this.call(() => this.srv.monthly.view(this.uid));
  }
  mail() {
    return this.call(() => this.srv.mail.list(this.uid));
  }
  readMail(id: string) {
    return this.call(() => this.srv.mail.read(this.uid, id));
  }
  deleteMail(id: string) {
    return this.call(() => this.srv.mail.remove(this.uid, id));
  }
  redeem(code: string) {
    return this.call(() => this.srv.redeem.redeem(this.uid, code, '127.0.0.1'));
  }
}

function device(srv: Server, uid = 'uid-altana', storage = new MemoryStorage()) {
  const ctx = new GameContext({ storage });
  (ctx.premium.clock as unknown as { deviceNow: () => number }).deviceNow = () => srv.clock.t;
  const notes: string[] = [];
  ctx.bus.on('notify', (e) => void notes.push(e.message));
  ctx.startNewGame();
  ctx.store.update('uji', (d) => {
    d.tutorial = TUTORIAL_DONE;
  });
  const client = new InProcClient(srv, uid);
  const sync = new PaymentSync(ctx.premium, client as unknown as PaymentClient);
  const box = new MailBox(ctx.premium, client, apiErrorText, storage);
  ctx.payments = sync;
  ctx.mail = box;
  return { ctx, client, sync, box, storage, notes };
}

const gift = (id: string, p: Partial<MailRow> = {}): MailRow => ({
  id,
  audience: 'all',
  title: JSON.stringify({ id: 'Hadiah pembukaan', en: 'Opening gift' }),
  body: JSON.stringify({ id: '<b>Terima kasih</b>', en: 'Thanks' }),
  contents: JSON.stringify([{ kind: 'diamonds', amount: 50 }, { kind: 'cash', amount: 1000 }]),
  starts_at: S1.startsAt,
  expires_at: null,
  new_accounts: 1,
  created_at: S1.startsAt,
  revoked_at: null,
  ...p,
});

const money = (d: ReturnType<typeof device>): number => d.ctx.store.get().ledger.premiumCash ?? 0;

describe('Kotak Surat di game', () => {
  it('dimuat dari server, dibaca, hadiah diklaim tepat sekali', async () => {
    const srv = server();
    await srv.repo.insertMail(gift('M-buka1'), []);
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    await a.box.load();
    expect(a.box.list.map((m) => m.id).sort()).toEqual(['M-buka1', 'S-start-1']);
    expect(a.box.unread).toBe(2);

    a.box.markRead('M-buka1');
    expect(a.box.unread).toBe(1);
    await new Promise((r) => setTimeout(r, 0));
    expect((await srv.mail.list(a.client.uid)).unread).toBe(1);

    const before = money(a);
    const r = await a.box.claim(a.box.list.find((m) => m.id === 'M-buka1')!);
    expect(r).toMatchObject({ claimed: 1, error: null });
    expect(r.rewards.length).toBeGreaterThan(0);
    expect(a.ctx.premium.diamonds).toBe(50);
    expect(money(a)).toBe(before + 1000);
    expect(a.box.list.find((m) => m.id === 'M-buka1')?.claimed).toBe(true);

    // Klaim lagi (mis. tombol ditekan dua kali / perangkat lain): server menolak, tidak ada yang bertambah.
    (a.ctx.premium as unknown as { lastOp: null }).lastOp = null;
    const again = await a.ctx.premium.claimMail({ id: 'M-buka1', title: { id: 'x', en: 'x' }, contents: [{ kind: 'diamonds', amount: 50 }] });
    expect(again.ok).toBe(false);
    expect(a.ctx.premium.diamonds).toBe(50);
    expect(money(a)).toBe(before + 1000);

    // Sudah diklaim → boleh dihapus.
    expect((await a.box.remove('M-buka1')).ok).toBe(true);
    expect(a.box.list.map((m) => m.id)).toEqual(['S-start-1']);
  });

  it('klaim semua berhenti di surat yang gagal & salinan perangkat dipakai saat game dibuka lagi', async () => {
    const srv = server();
    await srv.repo.insertMail(gift('M-satu'), []);
    await srv.repo.insertMail(gift('M-dua22', { contents: JSON.stringify([{ kind: 'diamonds', amount: 7 }]) }), []);
    const a = device(srv);
    await a.sync.attach(a.client.uid);
    await a.box.load();
    const all = await a.box.claimAll();
    expect(all).toMatchObject({ claimed: 2, error: null });
    // Hadiah yang diterima dikembalikan untuk layar buka hadiah (bukan notifikasi).
    expect(all.rewards).toContainEqual({ kind: 'diamonds', amount: 7 });
    expect(a.ctx.premium.diamonds).toBe(57);

    const reopened = new MailBox(a.ctx.premium, a.client, apiErrorText, a.storage);
    expect(reopened.list.map((m) => m.id).sort()).toEqual(a.box.list.map((m) => m.id).sort());
    expect(a.storage.getItem(MAIL_CACHE_KEY)).toContain('uid-altana');
  });

  it('tamu: tidak ada surat & klaim ditolak (butuh akun)', async () => {
    const srv = server();
    await srv.repo.insertMail(gift('M-buka1'), []);
    const g = device(srv);
    await g.box.load();
    expect(g.box.list).toEqual([]);
    expect(g.box.unread).toBe(0);
    const r = await g.ctx.premium.claimMail({ id: 'M-buka1', title: { id: 'x', en: 'x' }, contents: [{ kind: 'diamonds', amount: 50 }] });
    expect(r).toMatchObject({ ok: false, code: 'login' });
    expect(g.ctx.premium.diamonds).toBe(0);
  });

  it('tukar kode: hadiah masuk Kotak Surat lalu diklaim; kode salah & dipakai ulang diberi pesan jelas', async () => {
    const srv = server();
    await srv.repo.insertRedeemCodes([{ code: 'JURAGAN2026', batch_id: null, kind: 'shared', contents: JSON.stringify([{ kind: 'diamonds', amount: 40 }]), title: JSON.stringify({ id: 'Hadiah komunitas', en: 'Community gift' }), max_uses: null, starts_at: null, expires_at: null, active: 1, created_at: T0 }]);
    const a = device(srv);
    expect(await a.box.redeem('JURAGAN2026')).toMatchObject({ ok: false, code: 'login' });
    await a.sync.attach(a.client.uid);
    const ok = await a.box.redeem(' juragan-2026 ');
    expect(ok).toMatchObject({ ok: true, message: 'Kode berhasil! Hadiah dikirim ke Kotak Surat.' });
    const m = a.box.list.find((x) => x.id === (ok.ok ? ok.value : ''))!;
    expect(m.contents).toEqual([{ kind: 'diamonds', amount: 40 }]);
    expect(a.box.unread).toBeGreaterThan(0);
    await a.box.claim(m);
    expect(a.ctx.premium.diamonds).toBe(40);
    expect((await a.box.redeem('JURAGAN2026')).message).toBe('Kode ini sudah kamu pakai.');
    expect((await a.box.redeem('SALAH99999')).message).toBe('Kode tidak valid atau sudah tidak berlaku.');
    expect((await a.box.redeem('a!')).message).toBe('Kode tidak valid atau sudah tidak berlaku.');
  });
});
