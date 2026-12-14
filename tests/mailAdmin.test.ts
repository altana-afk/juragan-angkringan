import { describe, expect, it } from 'vitest';
import { parseUidList, validateMailInput } from '../src/premium/mail';
import { AccountService } from '../server/payments/src/account';
import { AdminService } from '../server/payments/src/admin';
import { ADMIN_PAGE } from '../server/payments/src/adminPage';
import { MailService } from '../server/payments/src/mail';
import { D1Repo } from '../server/payments/src/repo';
import { d1, DatabaseSync, migratedDb } from './helpers/paymentsDb';

/** Kotak Surat (0.29.0): halaman admin — kirim (semua / daftar UID), pratinjau, tarik, statistik, log. */

const T0 = Date.UTC(2026, 11, 20, 3, 0, 0);

function setup() {
  const db = migratedDb();
  const api = d1(db);
  let t = T0;
  const clock = () => ++t;
  const admin = new AdminService(api, { ip: '9.9.9.9' }, clock);
  const repo = new D1Repo(api);
  return { db, repo, admin, mail: new MailService(repo, () => t), account: new AccountService(repo, () => t) };
}

/** Surat admin saja (surat sistem season juga ada di daftar). */
const adminOnly = <T extends { system: unknown }>(list: T[]): T[] => list.filter((m) => !m.system);

const FORM = {
  audience: 'all',
  newAccounts: true,
  title: { id: 'Hadiah perayaan', en: 'Celebration gift' },
  body: { id: 'Terima kasih! <b>bukan HTML</b>', en: 'Thank you!' },
  contents: [{ kind: 'diamonds', amount: 25 }],
  startsAt: null,
  expiresAt: null,
};

describe('formulir surat (validateMailInput)', () => {
  it('daftar UID ditempel: dipisah baris/spasi/koma, unik, UID salah dilaporkan', () => {
    expect(parseUidList('abcdef1\nabcdef2, abcdef1 ;abcdef3')).toEqual({ uids: ['abcdef1', 'abcdef2', 'abcdef3'], bad: [] });
    expect(parseUidList('ok_uid_1 x!').bad).toEqual(['x!']);
  });

  it('semua masalah dilaporkan sekaligus', () => {
    const r = validateMailInput({ audience: 'uids', uids: 'x', title: { id: '' }, body: { id: '' }, contents: [{ kind: 'diamonds', amount: 0 }], startsAt: 20, expiresAt: 10 });
    expect(r.value).toBeNull();
    expect(r.problems.length).toBeGreaterThanOrEqual(5);
  });

  it('pengumuman tanpa hadiah valid', () => {
    expect(validateMailInput({ ...FORM, contents: [] }).value?.contents).toEqual([]);
  });
});

describe.skipIf(!DatabaseSync)('Kotak Surat: halaman admin (D1)', () => {
  it('pratinjau tidak menyimpan; kirim ke semua → pemain melihat & mengklaim; statistik & log', async () => {
    const { admin, mail, account, db } = setup();
    const p = await admin.sendMail({ ...FORM, preview: true });
    expect(p.preview).toBe(true);
    expect(((await admin.mail()) as { mail: unknown[] }).mail).toEqual([]);
    const sent = await admin.sendMail(FORM);
    expect(String(sent.id)).toMatch(/^M-[a-f0-9]{16}$/);
    const list = { mail: adminOnly((await mail.list('pemain1')).mail) };
    expect(list.mail.map((m) => m.title?.id)).toEqual(['Hadiah perayaan']);
    expect(list.mail[0]!.body?.id).toBe('Terima kasih! <b>bukan HTML</b>');
    await mail.read('pemain1', String(sent.id));
    await account.run('pemain1', 'klaim-admin-1', { type: 'mail_claim', mailId: String(sent.id) });
    const d = (await admin.mail()) as { mail: { id: string; read: number; claimed: number; targets: number | null }[] };
    expect(d.mail[0]).toMatchObject({ id: sent.id, read: 1, claimed: 1, targets: null });
    const log = db.prepare("SELECT action, detail FROM admin_log WHERE action = 'mail_send'").all();
    expect(log).toHaveLength(1);
  });

  it('kirim ke daftar UID: hanya penerima yang melihat; penerima tercantum; tarik → hilang', async () => {
    const { admin, mail } = setup();
    const sent = await admin.sendMail({ ...FORM, audience: 'uids', uids: 'pemain_a\npemain_b, pemain_a' });
    expect(sent.targets).toBe(2);
    expect((await admin.mailTargets(sent.id)).uids).toEqual(['pemain_a', 'pemain_b']);
    expect(adminOnly((await mail.list('pemain_a')).mail)).toHaveLength(1);
    expect(adminOnly((await mail.list('pemain_c')).mail)).toHaveLength(0);
    await admin.revokeMail(sent.id);
    await expect(admin.revokeMail(sent.id)).rejects.toMatchObject({ code: 'mail_revoked' });
    expect(adminOnly((await mail.list('pemain_a')).mail)).toHaveLength(0);
  });

  it('formulir salah ditolak dengan daftar masalah', async () => {
    const { admin } = setup();
    await expect(admin.sendMail({ ...FORM, audience: 'uids', uids: '' })).rejects.toMatchObject({ code: 'bad_mail' });
  });

  it('halaman admin punya tab Kotak Surat dan skripnya valid', () => {
    expect(ADMIN_PAGE).toContain('data-tab="mail"');
    expect(ADMIN_PAGE).toContain('id="tab-mail"');
    const script = /<script>([\s\S]*)<\/script>/.exec(ADMIN_PAGE)![1]!;
    expect(() => new Function(script)).not.toThrow();
  });
});
