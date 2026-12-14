import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { CASH_PACKS } from '../src/config/premiumConfig';
import { AccountService } from '../server/payments/src/account';
import { D1Repo, type D1Like, type D1Stmt } from '../server/payments/src/repo';
import type { OrderRow } from '../server/payments/src/types';

/**
 * Menjalankan SQL D1Repo (yang dipakai Cloudflare D1) di SQLite sungguhan (node:sqlite, Node 22+),
 * termasuk migrasi 0001 + 0002. Dilewati jika Node tidak punya node:sqlite.
 */

type Sqlite = {
  exec(sql: string): void;
  prepare(sql: string): { all(...v: unknown[]): Record<string, unknown>[]; run(...v: unknown[]): { changes: number | bigint } };
};

let DatabaseSync: (new (path: string) => Sqlite) | null = null;
try {
  DatabaseSync = (createRequire(import.meta.url)('node:sqlite') as { DatabaseSync: new (path: string) => Sqlite }).DatabaseSync;
} catch {
  DatabaseSync = null;
}

/** Adaptor kecil berperilaku seperti D1: batch = satu transaksi, error membatalkan semuanya. */
function d1(db: Sqlite): D1Like & { beforeBatch: (() => void) | null } {
  const stmt = (sql: string, values: unknown[] = []): D1Stmt & { exec(): { changes: number } } => ({
    bind: (...v: unknown[]) => stmt(sql, v),
    async first<T>() {
      return (db.prepare(sql).all(...values)[0] as T | undefined) ?? null;
    },
    async all<T>() {
      return { results: db.prepare(sql).all(...values) as T[] };
    },
    async run() {
      return { meta: { changes: Number(db.prepare(sql).run(...values).changes) } };
    },
    exec() {
      return { changes: Number(db.prepare(sql).run(...values).changes) };
    },
  });
  const api = {
    beforeBatch: null as (() => void) | null,
    prepare: (sql: string) => stmt(sql),
    async batch(stmts: D1Stmt[]) {
      const hook = api.beforeBatch;
      api.beforeBatch = null;
      hook?.();
      db.exec('BEGIN');
      try {
        const out = stmts.map((s) => ({ meta: (s as ReturnType<typeof stmt>).exec() }));
        db.exec('COMMIT');
        return out;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return api;
}

function setup() {
  const db = new DatabaseSync!(':memory:');
  db.exec(readFileSync('server/payments/migrations/0001_payments.sql', 'utf8'));
  db.exec(readFileSync('server/payments/migrations/0002_account_wallet.sql', 'utf8'));
  db.exec(readFileSync('server/payments/migrations/0003_account_safety.sql', 'utf8'));
  db.exec(readFileSync('server/payments/migrations/0004_monthly_pass.sql', 'utf8'));
  const api = d1(db);
  const repo = new D1Repo(api);
  let t = 1_800_000_000_000;
  const acc = new AccountService(repo, () => ++t);
  return { db, api, repo, acc };
}

/** Pesanan diamond yang sudah dibayar (seperti setelah webhook Midtrans). */
async function paidDiamonds(repo: D1Repo, uid: string, orderId: string, diamonds: number): Promise<void> {
  const row: OrderRow = { order_id: orderId, uid, product_id: 'diamond_small', amount: 29_000, status: 'pending', mode: 'sandbox', idem_key: `k-${orderId}`, qr_string: 'x', qr_url: null, gateway_tx_id: null, created_at: 1, expires_at: 2, paid_at: null, updated_at: 1 };
  await repo.insertOrder(row);
  expect(await repo.markPaidAndGrant(row, 5, { diamonds, grantId: `G-${orderId}` }, 'tx')).toBe(true);
}

describe.skipIf(!DatabaseSync)('server pembayaran di SQLite (D1)', () => {
  it('migrasi berjalan; diamond pembelian masuk dompet akun sekali', async () => {
    const { repo, acc } = setup();
    await paidDiamonds(repo, 'u1', 'JA-aaaaaa-1', 130);
    expect((await acc.snapshot('u1')).wallet.diamonds).toBe(130);
    expect((await acc.snapshot('u1')).wallet.diamonds).toBe(130);
    expect(await repo.uncreditedGrants('u1')).toHaveLength(0);
    await paidDiamonds(repo, 'u1', 'JA-aaaaaa-2', 60);
    expect((await acc.snapshot('u1')).wallet.diamonds).toBe(190);
  });

  it('operasi idempoten & tercatat; refund sekali', async () => {
    const { repo, acc } = setup();
    await paidDiamonds(repo, 'u1', 'JA-bbbbbb-1', 130);
    const op = { type: 'cash_pack', packId: CASH_PACKS[0]!.id };
    const a = await acc.run('u1', 'kunci-d1-0001', op);
    const b = await acc.run('u1', 'kunci-d1-0001', op);
    expect(b.replay).toBe(true);
    expect(b.account.wallet.diamonds).toBe(130 - CASH_PACKS[0]!.diamonds);
    expect(a.outcome).toEqual(b.outcome);
    expect((await repo.getAccountOp('u1', 'kunci-d1-0001'))?.refunded_at).toBeNull();
    expect((await acc.refund('u1', 'kunci-d1-0001')).wallet.diamonds).toBe(130);
    expect((await acc.refund('u1', 'kunci-d1-0001')).wallet.diamonds).toBe(130);
    expect((await repo.getAccountOp('u1', 'kunci-d1-0001'))?.refunded_at).not.toBeNull();
  });

  it('penulisan bersamaan: versi berubah → tidak ada yang tertulis, lalu diulang dengan benar', async () => {
    const { db, api, repo, acc } = setup();
    await paidDiamonds(repo, 'u1', 'JA-cccccc-1', 130);
    await acc.snapshot('u1');
    // Perangkat lain menulis tepat sebelum batch ini: versi naik, saldo berkurang 20.
    api.beforeBatch = () => {
      const row = db.prepare('SELECT state, version FROM premium_accounts WHERE uid = ?').all('u1')[0] as { state: string; version: number };
      const st = JSON.parse(row.state) as { wallet: { diamonds: number } };
      st.wallet.diamonds -= 20;
      db.prepare("UPDATE premium_accounts SET state = ?, version = version + 1, stamp = 'lain' WHERE uid = ?").run(JSON.stringify(st), 'u1');
    };
    const res = await acc.run('u1', 'kunci-d1-0002', { type: 'cash_pack', packId: CASH_PACKS[0]!.id });
    expect(res.account.wallet.diamonds).toBe(130 - 20 - CASH_PACKS[0]!.diamonds);
    expect(db.prepare('SELECT COUNT(*) AS n FROM account_ops WHERE uid = ?').all('u1')[0]!.n).toBe(1);
  });

  it('dompet baru dibuat bersamaan oleh dua perangkat: hibah tetap masuk sekali', async () => {
    const { db, api, repo, acc } = setup();
    await paidDiamonds(repo, 'u1', 'JA-dddddd-1', 130);
    api.beforeBatch = () => {
      db.prepare("INSERT INTO premium_accounts (uid, state, version, stamp, updated_at) VALUES ('u1', ?, 1, 'lain', 1)").run(JSON.stringify({}));
    };
    expect((await acc.snapshot('u1')).wallet.diamonds).toBe(130);
    expect(db.prepare('SELECT COUNT(*) AS n FROM diamond_grants WHERE account_credited_at IS NOT NULL').all()[0]!.n).toBe(1);
  });

  it('pemindahan tamu: satu perangkat sekali, ke satu akun', async () => {
    const { acc } = setup();
    expect((await acc.importGuest('u1', 'perangkat-x1', 50, { booster_customer: 9 })).items).toEqual({ booster_customer: 5 });
    expect((await acc.importGuest('u1', 'perangkat-x1', 50, {})).diamonds).toBe(0);
    await expect(acc.importGuest('u2', 'perangkat-x1', 50, {})).rejects.toMatchObject({ code: 'device_imported' });
    expect((await acc.snapshot('u1')).wallet.diamonds).toBe(50);
  });

  it('pesanan pending produk sekali-beli ditemukan untuk dipakai ulang', async () => {
    const { repo } = setup();
    const row: OrderRow = { order_id: 'JA-eeeeee-1', uid: 'u1', product_id: 'angkringan_pass', amount: 1, status: 'pending', mode: 'sandbox', idem_key: 'k-e1', qr_string: 'x', qr_url: null, gateway_tx_id: null, created_at: 10, expires_at: 100, paid_at: null, updated_at: 10 };
    await repo.insertOrder(row);
    expect((await repo.findOpenOrder('u1', 'angkringan_pass', 50))?.order_id).toBe('JA-eeeeee-1');
    expect(await repo.findOpenOrder('u1', 'angkringan_pass', 150)).toBeNull();
  });

  it('0.27.0: rate limit menghitung per kunci & per jendela', async () => {
    const { repo } = setup();
    expect(await repo.hitRateLimit('uid:u1', 100)).toBe(1);
    expect(await repo.hitRateLimit('uid:u1', 100)).toBe(2);
    expect(await repo.hitRateLimit('uid:u2', 100)).toBe(1);
    expect(await repo.hitRateLimit('uid:u1', 101)).toBe(1);
  });

  it('0.27.0: hapus akun menghapus dompet & kepemilikan, catatan pembayaran tetap', async () => {
    const { db, repo, acc } = setup();
    await paidDiamonds(repo, 'u1', 'JA-dddddd-1', 130);
    await acc.run('u1', 'kunci-d1-hapus1', { type: 'cash_pack', packId: CASH_PACKS[0]!.id });
    const pass: OrderRow = { order_id: 'JA-dddddd-2', uid: 'u1', product_id: 'angkringan_pass', amount: 249_000, status: 'pending', mode: 'sandbox', idem_key: 'k-pass', qr_string: 'x', qr_url: null, gateway_tx_id: null, created_at: 1, expires_at: 2, paid_at: null, updated_at: 1 };
    await repo.insertOrder(pass);
    await repo.markPaidAndGrant(pass, 6, { entitlement: true }, 'tx2');
    expect(await repo.ownsProduct('u1', 'angkringan_pass')).toBe(true);
    await repo.deleteAccountData('u1', 99);
    expect(await repo.loadAccount('u1')).toBeNull();
    expect(await repo.getAccountOp('u1', 'kunci-d1-hapus1')).toBeNull();
    expect(await repo.ownsProduct('u1', 'angkringan_pass')).toBe(false);
    // Catatan keuangan tetap ada.
    expect(await repo.listOrders('u1', 10)).toHaveLength(2);
    expect(await repo.grants('u1')).toHaveLength(1);
    expect(db.prepare('SELECT deleted_at FROM account_deletions WHERE uid = ?').all('u1')[0]).toEqual({ deleted_at: 99 });
    // Akun yang sama login lagi = dompet kosong; diamond yang sudah masuk tidak muncul lagi.
    expect((await acc.snapshot('u1')).wallet.diamonds).toBe(0);
  });
});

