/**
 * Investasi & kelompok usaha (M7) — logika server. Lihat `src/multiplayer/shared/invest/investRules.ts`.
 *
 * Semua perpindahan uang lewat dompet + ledger (jumlah saldo = jumlah ledger tetap terjaga). Kas kelompok adalah
 * dompet dengan ID `grp_…`. Bagi hasil dihitung "malas" saat angkringan pemilik dihitung (settle), satu baris
 * `dividends` per (angkringan, hari game) → tidak pernah dibagi dua kali walau settle terpanggil berulang.
 */
import { dividendShares, groupNameOk, INVEST_CONFIG, isGroupId, normalizeGroupName, sharePrice, splitByContribution } from '../../../../src/multiplayer/shared/invest/investRules';
import type { ActMsg, InvestMsg } from '../../../../src/multiplayer/shared/protocol';
import { MS_PER_GAME_DAY, MS_PER_GAME_HOUR } from '../../../../src/multiplayer/shared/worldClock';
import type { RoomStorageLike } from '../db/types';
import type { ActOutcome, WorldStore } from './WorldStore';

export type InvestAct = Extract<ActMsg, { a: 'offerShares' | 'cancelShareOffer' | 'buyShares' | 'createGroup' | 'joinGroup' | 'leaveGroup' | 'groupDeposit' | 'groupDistribute' | 'groupKick' }>;

interface OfferRow {
  id: string;
  stall_uid: string;
  seller: string;
  bp_left: number;
  price_per_pct: number;
}
interface GroupRow {
  id: string;
  name: string;
  leader_uid: string;
}

export class InvestStore {
  /** Pemain/kelompok yang saldonya berubah di luar aksi pengirim (dividen, penjual saham) → RoomCore mengirim saldo. */
  private readonly touched = new Set<string>();

  constructor(
    private readonly storage: RoomStorageLike,
    private readonly world: WorldStore,
    private readonly nameOf: (uid: string) => string,
    private readonly hasStall: (uid: string) => boolean,
  ) {}

  private get sql() {
    return this.storage.sql;
  }

  drainTouched(): string[] {
    const out = [...this.touched].filter((u) => !isGroupId(u));
    // Anggota kelompok ikut diberi tahu bila kas kelompoknya berubah.
    for (const g of [...this.touched].filter(isGroupId)) for (const m of this.members(g)) out.push(m.uid);
    this.touched.clear();
    return [...new Set(out)];
  }

  private newId(prefix: string): string {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }

  private holderName(h: string): string {
    if (isGroupId(h)) return this.sql.exec<{ name: string }>('SELECT name FROM biz_groups WHERE id = ?', h).toArray()[0]?.name ?? h;
    return this.nameOf(h);
  }

  /** Bagian pemilik = 10000 − saham orang lain − penawaran yang dijual pemilik. */
  ownerBp(stall: string): number {
    const others = this.sql.exec<{ s: number | null }>('SELECT SUM(bp) AS s FROM stall_shares WHERE stall_uid = ?', stall).one().s ?? 0;
    const offered = this.sql.exec<{ s: number | null }>('SELECT SUM(bp_left) AS s FROM share_offers WHERE stall_uid = ? AND seller = ?', stall, stall).one().s ?? 0;
    return INVEST_CONFIG.totalBp - others - offered;
  }

  private holdingOf(stall: string, holder: string): number {
    return this.sql.exec<{ bp: number }>('SELECT bp FROM stall_shares WHERE stall_uid = ? AND holder = ?', stall, holder).toArray()[0]?.bp ?? 0;
  }

  private addHolding(stall: string, holder: string, bp: number): void {
    if (holder === stall) return; // pemilik membeli kembali → kembali ke bagian pemilik (implisit)
    this.sql.exec('INSERT INTO stall_shares (stall_uid, holder, bp) VALUES (?, ?, ?) ON CONFLICT(stall_uid, holder) DO UPDATE SET bp = bp + excluded.bp', stall, holder, bp);
  }

  private removeHolding(stall: string, holder: string, bp: number): void {
    const cur = this.holdingOf(stall, holder);
    if (cur - bp <= 0) this.sql.exec('DELETE FROM stall_shares WHERE stall_uid = ? AND holder = ?', stall, holder);
    else this.sql.exec('UPDATE stall_shares SET bp = bp - ? WHERE stall_uid = ? AND holder = ?', bp, stall, holder);
  }

  // ------------------------------------------------------------------ bagi hasil

  /**
   * Bagi hasil untuk setiap hari game yang sudah "tutup buku" (17.00 hari berikutnya). Dipanggil di dalam transaksi
   * settle angkringan. Laba = penjualan − biaya masak − sewa hari itu (dari ringkasan `stall_days`).
   */
  payDividends(stall: string, now: number, gameMs: number): void {
    const row = this.sql.exec<{ dividend_day: number }>('SELECT dividend_day FROM stalls WHERE uid = ?', stall).toArray()[0];
    if (!row) return;
    // Hari k ditutup pada (k × 1 hari) + 17 jam (hari game dihitung mulai 1).
    const lastClosed = Math.floor((gameMs - INVEST_CONFIG.dividendHour * MS_PER_GAME_HOUR) / MS_PER_GAME_DAY);
    if (lastClosed <= row.dividend_day) return;
    const holders = this.sql.exec<{ holder: string; bp: number }>('SELECT holder, bp FROM stall_shares WHERE stall_uid = ?', stall).toArray();
    if (!holders.length) {
      this.sql.exec('UPDATE stalls SET dividend_day = ? WHERE uid = ?', lastClosed, stall);
      return;
    }
    const until = Math.min(lastClosed, row.dividend_day + INVEST_CONFIG.maxCatchUpDays);
    for (let day = row.dividend_day + 1; day <= until; day++) {
      const d = this.sql.exec<{ revenue: number; rent: number; cook_cost: number }>('SELECT revenue, rent, cook_cost FROM stall_days WHERE uid = ? AND game_day = ?', stall, day).toArray()[0];
      const profit = d ? d.revenue - d.rent - d.cook_cost : 0;
      let paid = 0;
      const shares = dividendShares(profit, holders);
      const due = shares.reduce((a, s) => a + s.amount, 0);
      if (due > 0) {
        // Saldo pemilik tidak cukup → dibagi sebanding dengan yang ada (tidak pernah membuat saldo minus).
        const ratio = Math.min(1, this.world.balance(stall) / due);
        for (const s of shares) {
          const amount = Math.floor(s.amount * ratio);
          if (amount <= 0) continue;
          if (this.world.charge(stall, amount, 'bagi_hasil', `hari ${day}`, now, gameMs) === null) break;
          this.world.credit(s.holder, amount, 'dividen', `${stall}:${day}`, now, gameMs);
          this.sql.exec('UPDATE stall_shares SET received = received + ? WHERE stall_uid = ? AND holder = ?', amount, stall, s.holder);
          paid += amount;
          this.touched.add(s.holder);
        }
        if (paid > 0) this.touched.add(stall);
      }
      this.sql.exec('INSERT INTO dividends (stall_uid, game_day, profit, paid) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING', stall, day, profit, paid);
    }
    this.sql.exec('UPDATE stalls SET dividend_day = ? WHERE uid = ?', until, stall);
  }

  // ------------------------------------------------------------------ kelompok

  groupOf(uid: string): GroupRow | null {
    return this.sql.exec<GroupRow>('SELECT g.* FROM group_members m JOIN biz_groups g ON g.id = m.group_id WHERE m.uid = ?', uid).toArray()[0] ?? null;
  }

  private members(groupId: string): { uid: string; contributed: number; joined_at: number }[] {
    return this.sql.exec<{ uid: string; contributed: number; joined_at: number }>('SELECT uid, contributed, joined_at FROM group_members WHERE group_id = ? ORDER BY joined_at, uid', groupId).toArray();
  }

  /** Bayar bagian kas anggota yang keluar (sesuai porsi setoran) lalu hapus keanggotaannya. */
  private removeMember(g: GroupRow, uid: string, now: number, gameMs: number): void {
    const ms = this.members(g.id);
    const me = ms.find((m) => m.uid === uid);
    if (!me) return;
    const share = splitByContribution(this.world.balance(g.id), ms).find((x) => x.uid === uid)?.amount ?? 0;
    if (share > 0 && this.world.charge(g.id, share, 'kas_keluar', uid, now, gameMs) !== null) this.world.credit(uid, share, 'kas_keluar', g.id, now, gameMs);
    this.sql.exec('DELETE FROM group_members WHERE uid = ?', uid);
    const rest = ms.filter((m) => m.uid !== uid);
    if (!rest.length) {
      // Anggota terakhir: kelompok bubar (sisa pembulatan kas ikut ke anggota terakhir).
      const left = this.world.balance(g.id);
      if (left > 0 && this.world.charge(g.id, left, 'kas_keluar', uid, now, gameMs) !== null) this.world.credit(uid, left, 'kas_keluar', g.id, now, gameMs);
      this.sql.exec('DELETE FROM biz_groups WHERE id = ?', g.id);
    } else if (g.leader_uid === uid) {
      this.sql.exec('UPDATE biz_groups SET leader_uid = ? WHERE id = ?', rest[0]!.uid, g.id);
    }
    this.touched.add(g.id);
  }

  // ------------------------------------------------------------------ tampilan

  view(uid: string): Omit<InvestMsg, 'land'> {
    const g = this.groupOf(uid);
    const offers = this.sql.exec<OfferRow>('SELECT * FROM share_offers WHERE bp_left > 0 ORDER BY stall_uid, price_per_pct, created_at LIMIT 60').toArray();
    const holdingsOf = (holder: string) =>
      this.sql
        .exec<{ stall_uid: string; bp: number; received: number }>('SELECT stall_uid, bp, received FROM stall_shares WHERE holder = ? ORDER BY stall_uid', holder)
        .toArray()
        .map((h) => ({ stallUid: h.stall_uid, ownerName: this.nameOf(h.stall_uid), bp: h.bp, received: h.received }));
    return {
      t: 'invest',
      offers: offers.map((o) => ({
        id: o.id,
        stallUid: o.stall_uid,
        stallOwnerName: this.nameOf(o.stall_uid),
        seller: o.seller,
        sellerName: this.holderName(o.seller),
        bp: o.bp_left,
        pricePerPct: o.price_per_pct,
        mine: o.seller === uid,
        mineGroup: !!g && o.seller === g.id,
      })),
      holdings: holdingsOf(uid),
      myStall: {
        ownerBp: this.ownerBp(uid),
        holders: this.sql
          .exec<{ holder: string; bp: number }>('SELECT holder, bp FROM stall_shares WHERE stall_uid = ? ORDER BY bp DESC', uid)
          .toArray()
          .map((h) => ({ holder: h.holder, name: this.holderName(h.holder), bp: h.bp })),
        dividends: this.sql.exec<{ game_day: number; profit: number; paid: number }>('SELECT game_day, profit, paid FROM dividends WHERE stall_uid = ? ORDER BY game_day DESC LIMIT 7', uid).toArray().map((d) => ({ day: d.game_day, profit: d.profit, paid: d.paid })),
      },
      groups: this.sql
        .exec<GroupRow & { n: number }>('SELECT g.*, (SELECT COUNT(*) FROM group_members m WHERE m.group_id = g.id) AS n FROM biz_groups g ORDER BY g.created_at LIMIT 40')
        .toArray()
        .map((x) => ({ id: x.id, name: x.name, members: x.n, leaderName: this.nameOf(x.leader_uid) })),
      group: g
        ? {
            id: g.id,
            name: g.name,
            leaderUid: g.leader_uid,
            kas: this.world.balance(g.id),
            members: this.members(g.id).map((m) => ({ uid: m.uid, name: this.nameOf(m.uid), contributed: m.contributed })),
            holdings: holdingsOf(g.id),
          }
        : null,
    };
  }

  // ------------------------------------------------------------------ aksi

  act(uid: string, msg: InvestAct, now: number, gameMs: number, settleStall: (stall: string) => void): ActOutcome {
    return this.world.runAction(uid, msg, now, gameMs, () => this.handle(uid, msg, now, gameMs, settleStall));
  }

  private handle(uid: string, msg: InvestAct, now: number, gameMs: number, settleStall: (stall: string) => void): ActOutcome {
    const g = this.groupOf(uid);
    const actor = (forGroup: boolean): string | ActOutcome => {
      if (!forGroup) return uid;
      if (!g) return { ok: false, code: 'no_group' };
      if (g.leader_uid !== uid) return { ok: false, code: 'not_leader' };
      return g.id;
    };
    switch (msg.a) {
      case 'offerShares': {
        const seller = actor(msg.forGroup);
        if (typeof seller !== 'string') return seller;
        if (msg.bp % INVEST_CONFIG.stepBp !== 0) return { ok: false, code: 'bad_bp' };
        if (msg.price < INVEST_CONFIG.minPricePerPct || msg.price > INVEST_CONFIG.maxPricePerPct) return { ok: false, code: 'bad_price' };
        if (!this.hasStall(msg.stall)) return { ok: false, code: 'bad_target' };
        const n = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM share_offers WHERE seller = ? AND bp_left > 0', seller).one().n;
        if (n >= INVEST_CONFIG.maxOffersPerSeller) return { ok: false, code: 'offer_limit' };
        if (seller === msg.stall) {
          // Pemilik menjual sebagian angkringannya: wajib tetap memegang ≥ 51%.
          if (this.ownerBp(msg.stall) - msg.bp < INVEST_CONFIG.ownerMinBp) return { ok: false, code: 'owner_min' };
        } else {
          if (this.holdingOf(msg.stall, seller) < msg.bp) return { ok: false, code: 'not_holder' };
          this.removeHolding(msg.stall, seller, msg.bp); // saham "dititipkan" di penawaran
        }
        this.sql.exec('INSERT INTO share_offers (id, stall_uid, seller, bp_left, price_per_pct, created_at) VALUES (?, ?, ?, ?, ?, ?)', this.newId('so'), msg.stall, seller, msg.bp, msg.price, now);
        return { ok: true };
      }
      case 'cancelShareOffer': {
        const o = this.sql.exec<OfferRow>('SELECT * FROM share_offers WHERE id = ?', msg.offer).toArray()[0];
        if (!o || o.bp_left <= 0) return { ok: false, code: 'offer_gone' };
        if (o.seller !== uid && !(g && o.seller === g.id && g.leader_uid === uid)) return { ok: false, code: 'not_owner' };
        if (o.seller !== o.stall_uid) this.addHolding(o.stall_uid, o.seller, o.bp_left);
        this.sql.exec('DELETE FROM share_offers WHERE id = ?', o.id);
        return { ok: true };
      }
      case 'buyShares': {
        const buyer = actor(msg.forGroup);
        if (typeof buyer !== 'string') return buyer;
        const o = this.sql.exec<OfferRow>('SELECT * FROM share_offers WHERE id = ?', msg.offer).toArray()[0];
        if (!o || o.bp_left <= 0) return { ok: false, code: 'offer_gone' };
        if (o.seller === buyer) return { ok: false, code: 'own_offer' };
        if (msg.bp % INVEST_CONFIG.stepBp !== 0 || msg.bp > o.bp_left) return { ok: false, code: 'bad_bp' };
        // Hitung bagi hasil yang sudah jatuh tempo dulu agar dividen lama dibayar ke pemegang lama.
        settleStall(o.stall_uid);
        const cost = sharePrice(msg.bp, o.price_per_pct);
        const balance = this.world.charge(buyer, cost, 'beli_saham', o.id, now, gameMs);
        if (balance === null) return { ok: false, code: 'insufficient_funds' };
        this.world.credit(o.seller, cost, 'jual_saham', o.id, now, gameMs);
        this.touched.add(o.seller);
        if (o.bp_left === msg.bp) this.sql.exec('DELETE FROM share_offers WHERE id = ?', o.id);
        else this.sql.exec('UPDATE share_offers SET bp_left = bp_left - ? WHERE id = ?', msg.bp, o.id);
        this.addHolding(o.stall_uid, buyer, msg.bp);
        if (isGroupId(buyer)) this.touched.add(buyer);
        return isGroupId(buyer) ? { ok: true } : { ok: true, wallet: balance };
      }
      case 'createGroup': {
        if (g) return { ok: false, code: 'in_group' };
        const name = normalizeGroupName(msg.name);
        if (!groupNameOk(name)) return { ok: false, code: 'bad_group_name' };
        if (this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM biz_groups WHERE name = ? COLLATE NOCASE', name).one().n) return { ok: false, code: 'name_taken' };
        const id = this.newId('grp');
        this.sql.exec('INSERT INTO biz_groups (id, name, leader_uid, created_at) VALUES (?, ?, ?, ?)', id, name, uid, now);
        this.sql.exec('INSERT INTO group_members (uid, group_id, contributed, joined_at) VALUES (?, ?, 0, ?)', uid, id, now);
        // Kas kelompok = dompet tersendiri dengan saldo 0 (tanpa modal awal).
        this.sql.exec('INSERT INTO wallets (uid, balance, updated_at) VALUES (?, 0, ?) ON CONFLICT(uid) DO NOTHING', id, now);
        return { ok: true };
      }
      case 'joinGroup': {
        if (g) return { ok: false, code: 'in_group' };
        const target = this.sql.exec<GroupRow>('SELECT * FROM biz_groups WHERE id = ?', msg.group).toArray()[0];
        if (!target) return { ok: false, code: 'no_group' };
        if (this.members(target.id).length >= INVEST_CONFIG.groupMaxMembers) return { ok: false, code: 'group_full' };
        this.sql.exec('INSERT INTO group_members (uid, group_id, contributed, joined_at) VALUES (?, ?, 0, ?)', uid, target.id, now);
        this.touched.add(target.id);
        return { ok: true };
      }
      case 'leaveGroup': {
        if (!g) return { ok: false, code: 'no_group' };
        // Anggota terakhir tidak boleh membubarkan kelompok yang masih punya saham/penawaran (jual dulu).
        if (this.members(g.id).length === 1 && this.groupHasShares(g.id)) return { ok: false, code: 'group_has_shares' };
        this.removeMember(g, uid, now, gameMs);
        return { ok: true, wallet: this.world.balance(uid) };
      }
      case 'groupKick': {
        if (!g) return { ok: false, code: 'no_group' };
        if (g.leader_uid !== uid) return { ok: false, code: 'not_leader' };
        if (msg.member === uid || !this.members(g.id).some((m) => m.uid === msg.member)) return { ok: false, code: 'bad_target' };
        this.removeMember(g, msg.member, now, gameMs);
        this.touched.add(msg.member);
        return { ok: true };
      }
      case 'groupDeposit': {
        if (!g) return { ok: false, code: 'no_group' };
        if (msg.amount < 1 || msg.amount > INVEST_CONFIG.maxDeposit) return { ok: false, code: 'bad_amount' };
        const balance = this.world.charge(uid, msg.amount, 'setor_kas', g.id, now, gameMs);
        if (balance === null) return { ok: false, code: 'insufficient_funds' };
        this.world.credit(g.id, msg.amount, 'setor_kas', uid, now, gameMs);
        this.sql.exec('UPDATE group_members SET contributed = contributed + ? WHERE uid = ?', msg.amount, uid);
        this.touched.add(g.id);
        return { ok: true, wallet: balance };
      }
      case 'groupDistribute': {
        if (!g) return { ok: false, code: 'no_group' };
        if (g.leader_uid !== uid) return { ok: false, code: 'not_leader' };
        const parts = splitByContribution(this.world.balance(g.id), this.members(g.id));
        if (!parts.length) return { ok: false, code: 'empty_kas' };
        for (const p of parts) {
          if (this.world.charge(g.id, p.amount, 'bagi_kas', p.uid, now, gameMs) === null) break;
          this.world.credit(p.uid, p.amount, 'bagi_kas', g.id, now, gameMs);
          this.touched.add(p.uid);
        }
        this.touched.add(g.id);
        return { ok: true, wallet: this.world.balance(uid) };
      }
    }
  }

  private groupHasShares(groupId: string): boolean {
    const held = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM stall_shares WHERE holder = ?', groupId).one().n;
    const offered = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM share_offers WHERE seller = ? AND bp_left > 0', groupId).one().n;
    return held + offered > 0;
  }
}
