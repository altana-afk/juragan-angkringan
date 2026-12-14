import { describe, expect, it } from 'vitest';
import { MONTHLY_SEASON } from '../src/config/monthlyPassConfig';
import { REAL_DAY_MS } from '../src/config/premiumConfig';
import { mailDeletable, systemMail } from '../src/premium/mail';
import { claimProblem, seasonInfo } from '../src/premium/monthly';
import { runOp } from '../src/premium/ops';
import { createProfile } from '../src/premium/profile';
import { GameRuleError } from '../src/systems/rules';
import { AccountService } from '../server/payments/src/account';
import { MailService } from '../server/payments/src/mail';
import { MemoryRepo } from '../server/payments/src/repo';
import { PaymentError } from '../server/payments/src/service';
import type { MailRow } from '../server/payments/src/types';

/** Kotak Surat (0.29.0): surat sistem season, surat admin, klaim sekali lewat op mail_claim, dan D2 (30 hari). */

const S1 = seasonInfo(1);
const DAY = REAL_DAY_MS;

function setup(start: number) {
  const repo = new MemoryRepo();
  let t = start;
  const clock = { set: (v: number) => (t = v), get: () => t };
  return { repo, clock, mail: new MailService(repo, () => t), account: new AccountService(repo, () => t) };
}

const adminMail = (id: string, p: Partial<MailRow> = {}): MailRow => ({
  id,
  audience: 'all',
  title: JSON.stringify({ id: 'Hadiah pembukaan', en: 'Opening gift' }),
  body: JSON.stringify({ id: 'Terima kasih sudah bermain.', en: 'Thanks for playing.' }),
  contents: JSON.stringify([{ kind: 'diamonds', amount: 50 }, { kind: 'cash', amount: 1000 }]),
  starts_at: S1.startsAt,
  expires_at: null,
  new_accounts: 1,
  created_at: S1.startsAt,
  revoked_at: null,
  ...p,
});

describe('surat sistem dari jadwal season', () => {
  it('season dimulai (7 hari pertama), berakhir 3 hari lagi, dan hadiah season lalu (30 hari)', () => {
    expect(systemMail(S1.startsAt + DAY, null).map((m) => m.id)).toEqual(['S-start-1']);
    expect(systemMail(S1.startsAt + 10 * DAY, null)).toEqual([]);
    expect(systemMail(S1.endsAt - 2 * DAY, null).map((m) => m.id)).toEqual(['S-end-1']);
    const prev = { season: 1, points: 1_000_000, ownsPaid: false, claimed: [] };
    const after = systemMail(S1.endsAt + DAY, prev);
    expect(after.map((m) => m.id)).toEqual(['S-rewards-1', 'S-start-2']);
    expect(after[0]!.seasonRewards.every((r) => r.track === 'free')).toBe(true);
    expect(after[0]!.expiresAt).toBe(S1.endsAt + 30 * DAY);
    expect(mailDeletable({ ...after[0]!, claimed: false })).toBe(false);
    // Lewat 30 hari → hangus.
    expect(systemMail(S1.claimUntil + 1, prev).map((m) => m.id)).not.toContain('S-rewards-1');
  });

  it('D2: masa klaim season lalu = 30 hari, hadiah tetap diklaim lewat mp_claim', () => {
    expect(MONTHLY_SEASON.claimGraceDays).toBe(30);
    const st = { season: 1, points: 1_000_000, ownsPaid: false, claimed: [] };
    expect(claimProblem(st, 1, 'free', S1.endsAt + 29 * DAY)).toBeNull();
    expect(claimProblem(st, 1, 'free', S1.claimUntil + 1)).toBe('season_closed');
  });
});

describe('MailService + op mail_claim', () => {
  it('surat hadiah: tampil, dibaca, diklaim sekali; diamond ke dompet, kas lewat outcome', async () => {
    const { repo, mail, account } = setup(S1.startsAt + 8 * DAY);
    await repo.insertMail(adminMail('M-buka1'), []);
    let list = await mail.list('u1');
    expect(list.mail.map((m) => m.id)).toEqual(['M-buka1']);
    expect(list.unread).toBe(1);
    list = await mail.read('u1', 'M-buka1');
    expect(list.unread).toBe(0);
    await expect(mail.remove('u1', 'M-buka1')).rejects.toMatchObject({ code: 'mail_has_reward' });
    const r = await account.run('u1', 'klaim-surat-1', { type: 'mail_claim', mailId: 'M-buka1' });
    expect(r.outcome.cash).toBe(1000);
    expect(r.outcome.mail?.title.id).toBe('Hadiah pembukaan');
    expect(r.account.wallet.diamonds).toBe(50);
    // Kirim ulang kunci yang sama → hasil lama; kunci baru → ditolak, diamond tidak dobel.
    expect((await account.run('u1', 'klaim-surat-1', { type: 'mail_claim', mailId: 'M-buka1' })).replay).toBe(true);
    await expect(account.run('u1', 'klaim-surat-2', { type: 'mail_claim', mailId: 'M-buka1' })).rejects.toMatchObject({ code: 'mail_claimed' });
    expect((await account.snapshot('u1')).wallet.diamonds).toBe(50);
    expect((await mail.list('u1')).mail[0]!.claimed).toBe(true);
    expect((await mail.remove('u1', 'M-buka1')).mail).toEqual([]);
  });

  it('surat untuk UID lain, ditarik, atau kedaluwarsa tidak bisa diklaim', async () => {
    const { repo, account, clock } = setup(S1.startsAt + 8 * DAY);
    await repo.insertMail(adminMail('M-khusus', { audience: 'uids' }), ['u2']);
    await repo.insertMail(adminMail('M-tarik'), []);
    await repo.insertMail(adminMail('M-sebentar', { expires_at: S1.startsAt + 9 * DAY }), []);
    await expect(account.run('u1', 'klaim-khusus', { type: 'mail_claim', mailId: 'M-khusus' })).rejects.toBeInstanceOf(PaymentError);
    await repo.revokeMail('M-tarik', clock.get());
    await expect(account.run('u1', 'klaim-tarik', { type: 'mail_claim', mailId: 'M-tarik' })).rejects.toMatchObject({ code: 'not_found' });
    clock.set(S1.startsAt + 10 * DAY);
    await expect(account.run('u1', 'klaim-habis', { type: 'mail_claim', mailId: 'M-sebentar' })).rejects.toMatchObject({ code: 'not_found' });
    expect((await account.run('u2', 'klaim-khusus', { type: 'mail_claim', mailId: 'M-khusus' })).account.wallet.diamonds).toBe(50);
  });

  it('pengumuman tanpa hadiah tidak bisa diklaim tetapi bisa dihapus', async () => {
    const { repo, mail, account } = setup(S1.startsAt + 8 * DAY);
    await repo.insertMail(adminMail('M-info', { contents: '[]' }), []);
    await expect(account.run('u1', 'klaim-info', { type: 'mail_claim', mailId: 'M-info' })).rejects.toMatchObject({ code: 'mail_empty' });
    expect((await mail.remove('u1', 'M-info')).mail).toEqual([]);
  });

  it('surat hadiah season lalu: daftar hadiah dari server; klaim lewat mp_claim mengosongkan surat', async () => {
    const { repo, mail, account } = setup(S1.endsAt + 2 * DAY);
    repo.progress.set('u1@1', 120);
    const list = await mail.list('u1');
    const rewards = list.mail.find((m) => m.id === 'S-rewards-1')!;
    expect(rewards.seasonRewards.length).toBeGreaterThan(0);
    for (const r of rewards.seasonRewards) await account.run('u1', `mp-${r.level}-${r.track}`, { type: 'mp_claim', season: 1, level: r.level, track: r.track });
    expect((await mail.list('u1')).mail.map((m) => m.id)).not.toContain('S-rewards-1');
  });

  it('tamu (dompet perangkat) tidak bisa mengklaim surat', () => {
    expect(() => runOp(createProfile(), { type: 'mail_claim', mailId: 'M-buka1' }, { now: 1, ownsPass: false })).toThrow(GameRuleError);
  });
});
