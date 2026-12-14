import { describe, expect, it } from 'vitest';
import { D1Repo, MemoryRepo, type PaymentRepo } from '../server/payments/src/repo';
import type { AccountCommit, MailRow } from '../server/payments/src/types';
import { d1, DatabaseSync, migratedDb } from './helpers/paymentsDb';

/**
 * Kotak Surat (0.29.0): penyimpanan surat, status per akun, dan klaim sekali. Tes yang sama dijalankan pada
 * MemoryRepo dan D1Repo (SQLite sungguhan dengan migrasi 0007).
 */

const mail = (id: string, p: Partial<MailRow> = {}): MailRow => ({
  id,
  audience: 'all',
  title: JSON.stringify({ id: `Surat ${id}`, en: `Mail ${id}` }),
  body: JSON.stringify({ id: 'Isi', en: 'Body' }),
  contents: '[]',
  starts_at: 100,
  expires_at: null,
  new_accounts: 1,
  created_at: 100,
  revoked_at: null,
  ...p,
});

const commit = (uid: string, prevVersion: number | null, at: number, extra: Partial<AccountCommit> = {}): AccountCommit => ({ uid, prevVersion, state: '{}', at, creditedGrants: [], ...extra });

const kinds: [string, () => PaymentRepo][] = [['memori', () => new MemoryRepo()]];
if (DatabaseSync) kinds.push(['D1 (SQLite)', () => new D1Repo(d1(migratedDb()))]);

describe.each(kinds)('Kotak Surat: repo %s', (_name, make) => {
  it('surat untuk semua & untuk daftar UID; masa berlaku; ditarik; dihapus pemain', async () => {
    const repo = make();
    await repo.insertMail(mail('M-semua', { created_at: 101 }), []);
    await repo.insertMail(mail('M-u1', { audience: 'uids', created_at: 102 }), ['u1', 'u1']);
    await repo.insertMail(mail('M-nanti', { starts_at: 500, created_at: 103 }), []);
    await repo.insertMail(mail('M-habis', { expires_at: 150, created_at: 104 }), []);
    expect((await repo.mailFor('u1', 200, 50)).map((m) => m.id)).toEqual(['M-u1', 'M-semua']);
    expect((await repo.mailFor('u2', 200, 50)).map((m) => m.id)).toEqual(['M-semua']);
    expect((await repo.mailFor('u2', 600, 50)).map((m) => m.id)).toEqual(['M-nanti', 'M-semua']);
    expect(await repo.revokeMail('M-semua', 300)).toBe(true);
    expect(await repo.revokeMail('M-semua', 301)).toBe(false);
    expect((await repo.mailFor('u2', 400, 50)).map((m) => m.id)).toEqual([]);
    await repo.markMail('u1', 'M-u1', 'deleted', 410);
    expect((await repo.mailFor('u1', 420, 50)).map((m) => m.id)).toEqual([]);
    expect(await repo.mailTargets('M-u1', 10)).toEqual(['u1']);
  });

  it('new_accounts = 0: hanya akun yang sudah ada saat surat dikirim', async () => {
    const repo = make();
    expect(await repo.commitAccount(commit('lama', null, 50))).toBe(true);
    await repo.insertMail(mail('M-x', { new_accounts: 0, created_at: 100 }), []);
    expect(await repo.commitAccount(commit('baru', null, 200))).toBe(true);
    expect(await repo.accountCreatedAt('lama')).toBe(50);
    expect(await repo.accountCreatedAt('tidak-ada')).toBeUndefined();
    expect((await repo.mailFor('lama', 300, 10)).map((m) => m.id)).toEqual(['M-x']);
    expect((await repo.mailFor('baru', 300, 10)).map((m) => m.id)).toEqual([]);
    expect((await repo.mailFor('tidak-ada', 300, 10)).map((m) => m.id)).toEqual([]);
  });

  it('dibaca / dihapus menyimpan waktu pertama; berlaku juga untuk surat sistem', async () => {
    const repo = make();
    await repo.markMail('u1', 'S-end-1', 'read', 10);
    await repo.markMail('u1', 'S-end-1', 'read', 20);
    await repo.markMail('u1', 'S-end-1', 'deleted', 30);
    expect(await repo.mailStates('u1')).toEqual([{ mail_id: 'S-end-1', uid: 'u1', read_at: 10, claimed_at: null, deleted_at: 30 }]);
  });

  it('klaim surat sekali: klaim kedua membatalkan seluruh penulisan dompet', async () => {
    const repo = make();
    await repo.insertMail(mail('M-hadiah', { contents: JSON.stringify([{ kind: 'diamonds', amount: 5 }]) }), []);
    await repo.markMail('u1', 'M-hadiah', 'read', 105);
    expect(await repo.commitAccount(commit('u1', null, 110, { mailClaim: 'M-hadiah' }))).toBe(true);
    const st = await repo.mailStates('u1');
    expect(st.find((r) => r.mail_id === 'M-hadiah')).toMatchObject({ read_at: 105, claimed_at: 110 });
    expect(await repo.commitAccount(commit('u1', 1, 120, { mailClaim: 'M-hadiah' }))).toBe(false);
    expect((await repo.loadAccount('u1'))?.version).toBe(1);
    expect(await repo.mailStats(['M-hadiah'])).toEqual([{ mail_id: 'M-hadiah', targets: null, read: 1, claimed: 1 }]);
  });

  it('hapus akun: status, target, dan surat pribadi akun ikut terhapus; surat bersama tetap', async () => {
    const repo = make();
    await repo.insertMail(mail('M-pribadi', { audience: 'uids' }), ['u1']);
    await repo.insertMail(mail('M-bersama', { audience: 'uids' }), ['u1', 'u2']);
    await repo.markMail('u1', 'M-bersama', 'read', 200);
    await repo.deleteAccountData('u1', 300);
    expect(await repo.getMail('M-pribadi')).toBeNull();
    expect(await repo.getMail('M-bersama')).not.toBeNull();
    expect(await repo.mailTargets('M-bersama', 10)).toEqual(['u2']);
    expect(await repo.mailStates('u1')).toEqual([]);
  });
});
