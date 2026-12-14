import { describe, expect, it } from 'vitest';
import { codeShapeOk, normalizeCode, randomCode, REDEEM_ALPHABET, validateRedeemInput } from '../src/premium/redeem';
import { seasonInfo } from '../src/premium/monthly';
import { AccountService } from '../server/payments/src/account';
import { AdminService } from '../server/payments/src/admin';
import { ADMIN_PAGE } from '../server/payments/src/adminPage';
import { MailService } from '../server/payments/src/mail';
import { RedeemService, REDEEM_INVALID, REDEEM_OK, REDEEM_USED } from '../server/payments/src/redeem';
import { D1Repo, MemoryRepo, type PaymentRepo } from '../server/payments/src/repo';
import { PaymentError } from '../server/payments/src/service';
import type { RedeemCodeRow } from '../server/payments/src/types';
import { d1, DatabaseSync, migratedDb } from './helpers/paymentsDb';

/** Kode redeem (0.29.0): normalisasi, tukar sekali per akun, batas pemakaian atomik, anti tebak, admin. */

const T0 = seasonInfo(1).startsAt + 20 * 86_400_000;

const code = (c: string, p: Partial<RedeemCodeRow> = {}): RedeemCodeRow => ({
  code: c,
  batch_id: null,
  kind: 'shared',
  contents: JSON.stringify([{ kind: 'diamonds', amount: 30 }]),
  title: JSON.stringify({ id: 'Hadiah kode', en: 'Code gift' }),
  max_uses: null,
  starts_at: null,
  expires_at: null,
  active: 1,
  created_at: T0,
  ...p,
});

describe('bentuk kode', () => {
  it('huruf besar, spasi & strip dibuang; kode unik tanpa huruf mirip', () => {
    expect(normalizeCode(' jur-agan 2026 ')).toBe('JURAGAN2026');
    expect(codeShapeOk('ABC')).toBe(false);
    expect(codeShapeOk('JURAGAN2026')).toBe(true);
    expect(codeShapeOk('KODE!')).toBe(false);
    expect(REDEEM_ALPHABET).not.toMatch(/[O0I1]/);
    const c = randomCode();
    expect(c).toHaveLength(12);
    expect([...c].every((ch) => REDEEM_ALPHABET.includes(ch))).toBe(true);
  });

  it('formulir admin: semua masalah sekaligus; kode unik selalu batas 1', () => {
    const bad = validateRedeemInput({ kind: 'shared', code: 'a', title: { id: '' }, contents: [], startsAt: 20, expiresAt: 10 });
    expect(bad.value).toBeNull();
    expect(bad.problems.length).toBeGreaterThanOrEqual(4);
    const ok = validateRedeemInput({ kind: 'single', count: 5, title: { id: 'Hadiah' }, contents: [{ kind: 'cash', amount: 1000 }] });
    expect(ok.value).toMatchObject({ kind: 'single', count: 5, maxUses: 1 });
  });
});

const kinds: [string, () => PaymentRepo][] = [['memori', () => new MemoryRepo()]];
if (DatabaseSync) kinds.push(['D1 (SQLite)', () => new D1Repo(d1(migratedDb()))]);

describe.each(kinds)('tukar kode: repo %s', (_name, make) => {
  function setup() {
    const repo = make();
    let t = T0;
    let n = 0;
    const redeem = new RedeemService(repo, () => t, () => `R-uji${String(++n).padStart(4, '0')}`);
    return { repo, redeem, mail: new MailService(repo, () => t), account: new AccountService(repo, () => t), clock: { set: (v: number) => (t = v) } };
  }

  it('berhasil → surat pribadi di Kotak Surat, hadiah diklaim sekali; akun yang sama tidak bisa memakai lagi', async () => {
    const { repo, redeem, mail, account } = setup();
    await repo.insertRedeemCodes([code('JURAGAN2026')]);
    const r = await redeem.redeem('u1', 'juragan-2026', '1.1.1.1');
    expect(r).toMatchObject({ ok: true, message: REDEEM_OK });
    const list = await mail.list('u1');
    const m = list.mail.find((x) => x.id === r.mailId)!;
    expect(m.contents).toEqual([{ kind: 'diamonds', amount: 30 }]);
    expect(m.body?.id).toContain('JURAGAN2026');
    // Surat pribadi: akun lain tidak melihatnya.
    expect((await mail.list('u2')).mail.some((x) => x.id === r.mailId)).toBe(false);
    const res = await account.run('u1', 'klaim-kode', { type: 'mail_claim', mailId: r.mailId });
    expect(res.outcome.mail?.contents).toEqual([{ kind: 'diamonds', amount: 30 }]);
    expect((await account.snapshot('u1')).wallet.diamonds).toBe(30);
    await expect(redeem.redeem('u1', 'JURAGAN2026', '1.1.1.1')).rejects.toMatchObject({ code: 'redeem_used', detailMessage: REDEEM_USED });
  });

  it('pesan gagal seragam: tidak ada, nonaktif, belum mulai, kedaluwarsa, isi rusak', async () => {
    const { repo, redeem } = setup();
    await repo.insertRedeemCodes([
      code('MATI1234', { active: 0 }),
      code('NANTI1234', { starts_at: T0 + 1000 }),
      code('LEWAT1234', { expires_at: T0 }),
      code('RUSAK1234', { contents: 'bukan json' }),
    ]);
    for (const c of ['TIDAKADA99', 'MATI1234', 'NANTI1234', 'LEWAT1234', 'RUSAK1234']) {
      await expect(redeem.redeem(`u-${c}`, c, '2.2.2.2')).rejects.toMatchObject({ code: 'redeem_invalid', detailMessage: REDEEM_INVALID });
    }
  });

  it('batas max_uses: akun ke-(max+1) ditolak; kode unik hanya sekali', async () => {
    const { repo, redeem } = setup();
    await repo.insertRedeemCodes([code('TERBATAS22', { max_uses: 2 }), code('UNIK23456789', { kind: 'single', batch_id: 'B-000000000001', max_uses: 1 })]);
    await redeem.redeem('a1', 'TERBATAS22', null);
    await redeem.redeem('a2', 'TERBATAS22', null);
    await expect(redeem.redeem('a3', 'TERBATAS22', null)).rejects.toMatchObject({ code: 'redeem_invalid' });
    await redeem.redeem('a1', 'UNIK23456789', null);
    await expect(redeem.redeem('a2', 'UNIK23456789', null)).rejects.toMatchObject({ code: 'redeem_invalid' });
    expect(await repo.redeemUseCounts(['TERBATAS22', 'UNIK23456789'])).toEqual([
      { code: 'TERBATAS22', uses: 2 },
      { code: 'UNIK23456789', uses: 1 },
    ]);
  });

  it('balapan: banyak akun menukar bersamaan, pemakaian tidak melebihi max_uses', async () => {
    const { repo, redeem } = setup();
    await repo.insertRedeemCodes([code('REBUTAN555', { max_uses: 3 })]);
    const results = await Promise.allSettled(Array.from({ length: 10 }, (_, i) => redeem.redeem(`r${i}`, 'REBUTAN555', `10.0.0.${i}`)));
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(3);
    expect((await repo.redeemUseCounts(['REBUTAN555']))[0]!.uses).toBe(3);
  });

  it('anti tebak: 5 percobaan gagal per akun / 10 menit, 20 percobaan per IP', async () => {
    const { repo, redeem, clock } = setup();
    await repo.insertRedeemCodes([code('BENAR12345')]);
    for (let i = 0; i < 5; i++) await expect(redeem.redeem('tebak', `SALAH${i}0000`, `3.3.3.${i}`)).rejects.toMatchObject({ code: 'redeem_invalid' });
    // Percobaan ke-6 (walau kodenya benar) ditolak sampai jendela berikutnya.
    await expect(redeem.redeem('tebak', 'BENAR12345', '3.3.3.9')).rejects.toMatchObject({ code: 'rate_limited' });
    clock.set(T0 + 10 * 60_000);
    await expect(redeem.redeem('tebak', 'BENAR12345', '3.3.3.9')).resolves.toMatchObject({ ok: true });
    for (let i = 0; i < 20; i++) await redeem.redeem(`ip${i}`, `X${i}XXXXXX`, '4.4.4.4').catch(() => undefined);
    await expect(redeem.redeem('lain', 'BENAR12345', '4.4.4.4')).rejects.toBeInstanceOf(PaymentError);
  });

  it('hapus akun: pemakaian dianonimkan tetapi tetap dihitung untuk batas', async () => {
    const { repo, redeem } = setup();
    await repo.insertRedeemCodes([code('SATUSAJA77', { max_uses: 1 })]);
    await redeem.redeem('pergi', 'SATUSAJA77', null);
    await repo.deleteAccountData('pergi', T0 + 1);
    const uses = await repo.redeemUses('SATUSAJA77', 10);
    expect(uses).toHaveLength(1);
    expect(uses[0]!.uid.startsWith('deleted:')).toBe(true);
    await expect(redeem.redeem('baru', 'SATUSAJA77', null)).rejects.toMatchObject({ code: 'redeem_invalid' });
  });
});

describe.skipIf(!DatabaseSync)('kode redeem: halaman admin (D1)', () => {
  function setup() {
    const db = migratedDb();
    const api = d1(db);
    let t = T0;
    const admin = new AdminService(api, { ip: '9.9.9.9' }, () => ++t);
    const repo = new D1Repo(api);
    return { db, repo, admin, redeem: new RedeemService(repo, () => t) };
  }
  const FORM = { title: { id: 'Hadiah komunitas', en: 'Community gift' }, contents: [{ kind: 'diamonds', amount: 10 }] };

  it('kode bersama: pratinjau tidak menyimpan, buat, duplikat ditolak, nonaktifkan, pemakai, log', async () => {
    const { admin, redeem, db } = setup();
    await admin.createRedeem({ ...FORM, kind: 'shared', code: 'komunitas-1', preview: true });
    expect(((await admin.redeem()) as { codes: unknown[] }).codes).toEqual([]);
    const made = await admin.createRedeem({ ...FORM, kind: 'shared', code: 'komunitas-1', maxUses: 100 });
    expect(made.codes).toEqual(['KOMUNITAS1']);
    await expect(admin.createRedeem({ ...FORM, kind: 'shared', code: 'KOMUNITAS1' })).rejects.toMatchObject({ code: 'redeem_exists' });
    await redeem.redeem('pemain1', 'KOMUNITAS1', null);
    const list = (await admin.redeem()) as { codes: { key: string; uses: number; maxUses: number; active: boolean }[] };
    expect(list.codes[0]).toMatchObject({ key: 'KOMUNITAS1', uses: 1, maxUses: 100, active: true });
    expect((await admin.redeemUses('KOMUNITAS1')).uses.map((u) => u.uid)).toEqual(['pemain1']);
    await admin.setRedeemActive('KOMUNITAS1', { active: false });
    await expect(redeem.redeem('pemain2', 'KOMUNITAS1', null)).rejects.toMatchObject({ code: 'redeem_invalid' });
    const logs = db.prepare("SELECT action FROM admin_log WHERE action LIKE 'redeem%' ORDER BY id").all() as { action: string }[];
    expect(logs.map((l) => l.action)).toEqual(['redeem_create', 'redeem_off']);
  });

  it('N kode unik: semua dikembalikan untuk CSV, satu batch, masing-masing sekali pakai', async () => {
    const { admin, redeem } = setup();
    const made = (await admin.createRedeem({ ...FORM, kind: 'single', count: 25 })) as { key: string; codes: string[] };
    expect(made.codes).toHaveLength(25);
    expect(new Set(made.codes).size).toBe(25);
    expect(made.codes.every((c) => /^[A-HJ-NP-Z2-9]{12}$/.test(c))).toBe(true);
    await redeem.redeem('p1', made.codes[0], null);
    await expect(redeem.redeem('p2', made.codes[0], null)).rejects.toMatchObject({ code: 'redeem_invalid' });
    const list = (await admin.redeem()) as { codes: { key: string; kind: string; count: number; uses: number }[] };
    expect(list.codes).toEqual([expect.objectContaining({ key: made.key, kind: 'single', count: 25, uses: 1 })]);
    await admin.setRedeemActive(made.key, { active: false });
    await expect(redeem.redeem('p3', made.codes[1], null)).rejects.toMatchObject({ code: 'redeem_invalid' });
  });

  it('halaman admin punya tab Kode Redeem dan skripnya valid', () => {
    expect(ADMIN_PAGE).toContain('data-tab="redeem"');
    const script = ADMIN_PAGE.slice(ADMIN_PAGE.indexOf('<script>') + 8, ADMIN_PAGE.lastIndexOf('</script>'));
    expect(() => new Function(script)).not.toThrow();
  });

  it('every admin tab is shown by showTab (otherwise its content stays hidden)', () => {
    const tabs = [...ADMIN_PAGE.matchAll(/data-tab="([a-z]+)"/g)].map((m) => m[1]);
    const list = /\[([^\]]+)\]\.forEach\(\(t\) => \$\('#tab-' \+ t\)/.exec(ADMIN_PAGE)?.[1] ?? '';
    for (const t of tabs) expect(list).toContain("'" + t + "'");
  });
});
