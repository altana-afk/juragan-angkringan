import { describe, expect, it } from 'vitest';
import { AdminService } from '../server/payments/src/admin';
import { ADMIN_PAGE } from '../server/payments/src/adminPage';
import { D1Repo } from '../server/payments/src/repo';
import type { OrderRow } from '../server/payments/src/types';
import { d1, DatabaseSync, migratedDb } from './helpers/paymentsDb';

/** Toko Dinamis (0.28.0): halaman admin — buat/ubah/aktifkan penawaran, validasi, log, pembeli, hapus. */

const FORM = {
  mode: 'create',
  id: 'paket_uji',
  name: { id: 'Paket Uji', en: 'Test Pack' },
  description: { id: 'Isi uji coba.', en: 'Test contents.' },
  priceKind: 'diamonds',
  price: '50',
  limitPerAccount: '1',
  startsAt: null,
  endsAt: null,
  badge: { id: 'Baru', en: 'New' },
  art: 'gift',
  sort: '3',
  contents: [
    { kind: 'diamonds', amount: 10 },
    { kind: 'theme', themeId: 'neon_street' },
  ],
};

function setup() {
  const db = migratedDb();
  const api = d1(db);
  let t = 1_800_000_000_000;
  const admin = new AdminService(api, { ip: '9.9.9.9' }, () => ++t);
  return { db, api, repo: new D1Repo(api), admin };
}

describe.skipIf(!DatabaseSync)('Toko Dinamis: halaman admin (D1)', () => {
  it('daftar berisi StarterPack & MegaBonus nonaktif + pilihan formulir', async () => {
    const { admin } = setup();
    const d = (await admin.offers()) as { offers: { id: string; active: boolean; broken: boolean; sold: number }[]; catalog: { themes: { id: string }[]; arts: string[] } };
    expect(d.offers.map((o) => [o.id, o.active, o.broken, o.sold])).toEqual([
      ['starter_pack', false, false, 0],
      ['mega_bonus', false, false, 0],
    ]);
    expect(d.catalog.themes.map((t) => t.id)).toContain('neon_street');
    expect(d.catalog.themes.map((t) => t.id)).not.toContain('classic_night');
    expect(d.catalog.arts).toContain('gift');
  });

  it('buat → nonaktif & tercatat; ubah → versi naik; ID sama tidak bisa dibuat dua kali', async () => {
    const { admin, repo } = setup();
    expect(await admin.saveOffer(FORM)).toEqual({ id: 'paket_uji', version: 1, created: true });
    expect(await repo.getOffer('paket_uji')).toMatchObject({ active: 0, price_kind: 'diamonds', price: 50, limit_per_account: 1, sort: 3 });
    await expect(admin.saveOffer(FORM)).rejects.toMatchObject({ code: 'offer_exists' });
    expect(await admin.saveOffer({ ...FORM, mode: 'update', price: '75' })).toEqual({ id: 'paket_uji', version: 2, created: false });
    await expect(admin.saveOffer({ ...FORM, mode: 'update', id: 'tidak_ada' })).rejects.toMatchObject({ code: 'offer_missing' });
    const logs = (await admin.logs(10)) as { action: string; detail: string; ip: string }[];
    expect(logs.map((l) => l.action)).toEqual(['offer_save', 'offer_save']);
    expect(JSON.parse(logs[0]!.detail)).toMatchObject({ id: 'paket_uji', version: 2, price: 75 });
    expect(logs[0]!.ip).toBe('9.9.9.9');
  });

  it('validasi ditolak dengan pesan jelas (semua masalah sekaligus)', async () => {
    const { admin, repo } = setup();
    const bad = { ...FORM, id: 'Paket Uji!', price: '0', contents: [{ kind: 'diamonds', amount: -1 }, { kind: 'theme', themeId: 'tema_baru' }] };
    const err = (await admin.saveOffer(bad).catch((e: unknown) => e)) as { code: string; detailMessage: string; details: { problems: string[] } };
    expect(err).toMatchObject({ code: 'bad_offer' });
    expect(err.details.problems.length).toBeGreaterThanOrEqual(4);
    expect(err.detailMessage).toMatch(/ID harus/);
    expect(err.detailMessage).toMatch(/Isi ke-1/);
    expect(err.detailMessage).toMatch(/Tema baru harus di-deploy/);
    expect((await repo.listOffers()).map((o) => o.id)).not.toContain('Paket Uji!');
  });

  it('nyalakan/matikan tercatat; penawaran rusak tidak bisa dinyalakan', async () => {
    const { admin, repo, db } = setup();
    expect(await admin.setOfferActive('starter_pack', { active: true })).toEqual({ id: 'starter_pack', active: true });
    expect((await repo.getOffer('starter_pack'))?.active).toBe(1);
    await admin.setOfferActive('starter_pack', { active: false });
    expect(((await admin.logs(5)) as { action: string }[]).map((l) => l.action)).toEqual(['offer_off', 'offer_on']);
    await expect(admin.setOfferActive('starter_pack', { active: 'ya' })).rejects.toMatchObject({ code: 'bad_active' });
    await expect(admin.setOfferActive('tidak_ada', { active: true })).rejects.toMatchObject({ code: 'offer_missing' });
    db.prepare("UPDATE shop_offers SET contents = 'rusak' WHERE id = 'mega_bonus'").run();
    await expect(admin.setOfferActive('mega_bonus', { active: true })).rejects.toMatchObject({ code: 'offer_broken' });
  });

  it('pembeli, tanda lewat batas, dan hapus hanya yang belum pernah dipesan', async () => {
    const { admin, repo } = setup();
    const order = (id: string): OrderRow => ({ order_id: id, uid: 'u1', product_id: 'offer:starter_pack', amount: 15_000, status: 'pending', mode: 'sandbox', idem_key: `k-${id}`, qr_string: 'x', qr_url: null, gateway_tx_id: null, created_at: 1, expires_at: 2, paid_at: null, updated_at: 1, offer_snapshot: JSON.stringify({ id: 'starter_pack', version: 1, priceKind: 'idr', price: 15_000, contents: [], limit: 1 }) });
    for (const id of ['JA-adm-0001', 'JA-adm-0002']) {
      await repo.insertOrder(order(id));
      await repo.markPaidAndGrant(order(id), 5, { offer: true }, null);
    }
    await repo.logEvent({ orderId: 'JA-adm-0002', status: 'offer_over_limit', valid: true, at: 6, note: 'lewat batas' });
    const d = (await admin.offerBuyers('starter_pack')) as { buyers: { uid: string; overLimit: boolean }[]; overLimitEvents: unknown[] };
    expect(d.buyers).toHaveLength(2);
    expect(d.buyers.every((b) => b.overLimit)).toBe(true);
    expect(d.overLimitEvents).toHaveLength(1);
    const list = (await admin.offers()) as { offers: { id: string; sold: number; revenue: number; buyers: number }[] };
    expect(list.offers.find((o) => o.id === 'starter_pack')).toMatchObject({ sold: 2, revenue: 30_000, buyers: 1 });
    await expect(admin.deleteOffer('starter_pack')).rejects.toMatchObject({ code: 'offer_has_purchases' });
    expect(await admin.deleteOffer('mega_bonus')).toEqual({ deleted: true });
    await expect(admin.deleteOffer('mega_bonus')).rejects.toMatchObject({ code: 'offer_missing' });
    expect(((await admin.logs(1)) as { action: string }[])[0]!.action).toBe('offer_delete');
  });
});

describe('Toko Dinamis: halaman admin (HTML)', () => {
  it('ada tab Penawaran dan skrip halaman bisa dibaca (tanpa error sintaks)', () => {
    expect(ADMIN_PAGE).toContain('data-tab="offers"');
    expect(ADMIN_PAGE).toContain('id="tab-offers"');
    const script = /<script>([\s\S]*)<\/script>/.exec(ADMIN_PAGE)![1]!;
    expect(() => new Function(script)).not.toThrow();
  });
});
