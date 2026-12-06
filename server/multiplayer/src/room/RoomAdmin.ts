/**
 * Kontrol admin di dalam satu room (docs/multiplayer/ADMIN.md).
 *
 * Hanya dipanggil Worker setelah memverifikasi token login + uid di ADMIN_UIDS; Durable Object tidak
 * bisa dihubungi langsung dari internet. Setiap perubahan uang lewat ledger (alasan `admin…`) dan
 * dicatat di audit_log room, sehingga jumlah saldo tetap sama dengan jumlah ledger.
 */
import {
  ADMIN_BAN_24H_MS,
  ADMIN_MAX_MONEY_DELTA,
  adminNote,
  type AdminActionResult,
  type AdminPlayer,
  type AdminPlayerAction,
  type AdminPlayerDetail,
  type AdminRoomEvents,
  type AdminRoomPlayers,
} from '../../../../src/multiplayer/shared/admin';
import { ADMIN_EVENT_LIMITS, adminEventProblem, visibleEvents } from '../../../../src/multiplayer/shared/events/worldEvents';
import { MS_PER_GAME_DAY, MS_PER_GAME_HOUR } from '../../../../src/multiplayer/shared/worldClock';
import { PRODUCTION_CONFIG } from '../../../../src/multiplayer/shared/production/productionRules';
import { PLOT_BY_ID } from '../../../../src/multiplayer/shared/world/worldConfig';
import type { RoomStorageLike } from '../db/types';
import type { PlayerRow, RoomCore } from './RoomCore';

interface ContractRow {
  id: string;
  buyer_uid: string;
  seller_uid: string | null;
  status: string;
  escrow: number;
}

/** Akun bot dibuat dengan uid berawalan `bot_` (AdminApi.addBot); akun Firebase/dev tidak pernah begitu. */
export const isBotUid = (uid: string): boolean => uid.startsWith('bot_');

export class RoomAdmin {
  constructor(
    private readonly core: RoomCore,
    private readonly storage: RoomStorageLike,
    private readonly now: () => number = Date.now,
  ) {}

  private get sql() {
    return this.storage.sql;
  }

  private audit(adminUid: string, action: string, detail: unknown): void {
    this.sql.exec('INSERT INTO audit_log (at, uid, action, detail) VALUES (?, ?, ?, ?)', this.now(), adminUid, `admin_${action}`, JSON.stringify(detail));
  }

  // ------------------------------------------------------------------ baca

  private summary(row: PlayerRow, online: Set<string>): AdminPlayer {
    const count = (sql: string) => this.sql.exec<{ n: number }>(sql, row.uid).one().n;
    return {
      uid: row.uid,
      username: row.username,
      online: online.has(row.uid),
      balance: this.core.world.balance(row.uid),
      plots: count('SELECT COUNT(*) AS n FROM plots WHERE owner_uid = ?'),
      buildings: count('SELECT COUNT(*) AS n FROM buildings WHERE owner_uid = ?'),
      joinedAt: row.joined_at,
      lastSeenAt: row.last_seen_at,
      ban: this.core.banOf(row.uid),
      bot: isBotUid(row.uid),
    };
  }

  private onlineUids(): Set<string> {
    return new Set(this.core.players().filter((p) => p.online).map((p) => p.uid));
  }

  players(): AdminRoomPlayers {
    const info = this.core.roomInfo();
    const online = this.onlineUids();
    const rows = this.sql.exec<PlayerRow>('SELECT * FROM players ORDER BY joined_at LIMIT 64').toArray();
    return {
      room: { ...info, startingCapital: this.core.startingCapital(), archived: this.core.isArchived() },
      players: rows.map((r) => this.summary(r, online)),
    };
  }

  player(uid: string): AdminPlayerDetail | null {
    const row = this.core.playerRow(uid);
    if (!row) return null;
    const plots = this.sql.exec<{ id: string }>('SELECT id FROM plots WHERE owner_uid = ? ORDER BY id', uid).toArray();
    const buildings = this.sql.exec<{ id: string; plot_id: string; type: string; level: number }>('SELECT id, plot_id, type, level FROM buildings WHERE owner_uid = ?', uid).toArray();
    const stall = this.sql.exec<{ location_id: string; popularity: number }>('SELECT location_id, popularity FROM stalls WHERE uid = ?', uid).toArray()[0];
    const n = (sql: string) => this.sql.exec<{ n: number | null }>(sql, uid).one().n ?? 0;
    return {
      ...this.summary(row, this.onlineUids()),
      plotList: plots.map((p) => {
        const def = PLOT_BY_ID.get(p.id);
        const b = buildings.find((x) => x.plot_id === p.id);
        return { id: p.id, zone: def?.zone ?? '?', size: def?.size ?? '?', building: b ? { id: b.id, type: b.type, level: b.level } : null };
      }),
      stall: stall
        ? { locationId: stall.location_id, popularity: Math.round(stall.popularity), menu: n('SELECT COUNT(*) AS n FROM stall_menu WHERE uid = ?'), stock: n('SELECT SUM(qty) AS n FROM stall_stock WHERE uid = ?') }
        : null,
      inventory: n('SELECT SUM(qty) AS n FROM inventory WHERE uid = ?'),
      ledger: this.sql
        .exec<{ at: number; delta: number; balance_after: number; reason: string; ref: string | null }>('SELECT at, delta, balance_after, reason, ref FROM ledger WHERE uid = ? ORDER BY id DESC LIMIT 30', uid)
        .toArray()
        .map((l) => ({ at: l.at, delta: l.delta, balanceAfter: l.balance_after, reason: l.reason, ref: l.ref })),
    };
  }

  // ------------------------------------------------------------------ aksi pemain

  /** Event dunia room (M9): jadwal otomatis aktif? + event admin + event yang sedang/akan berlangsung. */
  events(): AdminRoomEvents {
    const src = this.core.eventSource();
    const now = this.core.worldNow();
    const v = visibleEvents(src, now);
    return { auto: src.auto, gameNow: now, custom: [...src.custom], active: v.active, upcoming: v.upcoming };
  }

  /** Mulai / hentikan event admin, atau nyalakan/matikan jadwal otomatis. Semua tercatat di audit_log. */
  eventAction(adminUid: string, body: Record<string, unknown>): AdminActionResult {
    const now = this.now();
    const gameMs = this.core.worldNow();
    switch (body.op) {
      case 'start': {
        const problem = adminEventProblem({ kind: body.kind, days: body.days, delayHours: body.delayHours, item: body.item, location: body.location });
        if (problem) return { ok: false, code: 'bad_request' };
        const live = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM admin_events WHERE end_ms > ?', gameMs).one().n;
        if (live >= ADMIN_EVENT_LIMITS.maxActive) return { ok: false, code: 'bad_request' };
        const start = gameMs + (body.delayHours as number) * MS_PER_GAME_HOUR;
        const id = `adm_${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}`;
        this.storage.transactionSync(() => {
          this.sql.exec(
            'INSERT INTO admin_events (id, kind, item, location, start_ms, end_ms, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            id,
            body.kind as string,
            body.kind === 'festival' ? null : ((body.item as string | undefined) ?? null),
            body.kind === 'festival' ? (body.location as string) : null,
            start,
            start + (body.days as number) * MS_PER_GAME_DAY,
            adminUid,
            now,
          );
          // Event lama yang sudah lewat > 7 hari game dibuang agar tabel tetap kecil.
          this.sql.exec('DELETE FROM admin_events WHERE end_ms < ?', gameMs - 7 * MS_PER_GAME_DAY);
          this.audit(adminUid, 'event_start', { id, kind: body.kind, item: body.item ?? null, location: body.location ?? null, days: body.days, delayHours: body.delayHours });
        });
        break;
      }
      case 'stop': {
        if (typeof body.id !== 'string') return { ok: false, code: 'bad_request' };
        const row = this.sql.exec<{ start_ms: number }>('SELECT start_ms FROM admin_events WHERE id = ?', body.id).toArray()[0];
        if (!row) return { ok: false, code: 'bad_request' };
        this.storage.transactionSync(() => {
          // Belum mulai → hapus; sedang berjalan → berakhir sekarang (jam yang sudah lewat tetap memakai efeknya).
          if (row.start_ms > gameMs) this.sql.exec('DELETE FROM admin_events WHERE id = ?', body.id);
          else this.sql.exec('UPDATE admin_events SET end_ms = ? WHERE id = ?', gameMs, body.id);
          this.audit(adminUid, 'event_stop', { id: body.id });
        });
        break;
      }
      case 'auto': {
        if (typeof body.on !== 'boolean') return { ok: false, code: 'bad_request' };
        this.storage.transactionSync(() => {
          this.core.setMeta('auto_events', body.on ? '1' : '0');
          this.audit(adminUid, 'event_auto', { on: body.on });
        });
        break;
      }
      default:
        return { ok: false, code: 'bad_request' };
    }
    this.core.eventsChanged();
    return { ok: true };
  }

  act(adminUid: string, targetUid: string, body: Partial<AdminPlayerAction>): AdminActionResult {
    if (!this.core.playerRow(targetUid)) return { ok: false, code: 'no_player' };
    let result: AdminActionResult;
    switch (body.action) {
      case 'reset':
        result = this.reset(adminUid, targetUid);
        break;
      case 'money':
        result = this.money(adminUid, targetUid, Number((body as { delta?: unknown }).delta), adminNote((body as { note?: unknown }).note));
        break;
      case 'plot': {
        const b = body as { op?: unknown; plotId?: unknown };
        if ((b.op !== 'grant' && b.op !== 'release') || typeof b.plotId !== 'string') return { ok: false, code: 'bad_request' };
        result = this.plot(adminUid, targetUid, b.op, b.plotId);
        break;
      }
      case 'building': {
        const b = body as { op?: unknown; buildingId?: unknown; level?: unknown };
        if ((b.op !== 'remove' && b.op !== 'level') || typeof b.buildingId !== 'string') return { ok: false, code: 'bad_request' };
        result = this.building(adminUid, targetUid, b.op, b.buildingId, Number(b.level));
        break;
      }
      case 'kick': {
        const b = body as { mode?: unknown; reason?: unknown };
        if (b.mode !== 'disconnect' && b.mode !== 'ban24h' && b.mode !== 'ban') return { ok: false, code: 'bad_request' };
        result = this.kick(adminUid, targetUid, b.mode, adminNote(b.reason));
        break;
      }
      case 'unban':
        this.storage.transactionSync(() => {
          this.sql.exec('DELETE FROM bans WHERE uid = ?', targetUid);
          this.audit(adminUid, 'unban', { target: targetUid });
        });
        result = { ok: true };
        break;
      default:
        return { ok: false, code: 'bad_request' };
    }
    if (result.ok) result.player = this.player(targetUid) ?? undefined;
    return result;
  }

  /**
   * Reset progres: dompet kembali ke modal awal, plot & bangunan dilepas, gudang & angkringan pribadi kosong,
   * etalase pasar dihapus, kontrak dibatalkan (escrow pembeli lain dikembalikan). Satu transaksi.
   */
  private reset(adminUid: string, uid: string): AdminActionResult {
    const now = this.now();
    const gameMs = this.core.worldNow();
    this.storage.transactionSync(() => {
      // Kontrak: sebagai pembeli → escrow ikut hilang bersama reset dompet; sebagai pemasok → escrow kembali ke pembeli.
      const contracts = this.sql.exec<ContractRow>("SELECT id, buyer_uid, seller_uid, status, escrow FROM contracts WHERE status IN ('open', 'active') AND (buyer_uid = ? OR seller_uid = ?)", uid, uid).toArray();
      for (const c of contracts) {
        if (c.buyer_uid !== uid && c.escrow > 0) this.core.world.credit(c.buyer_uid, c.escrow, 'kontrak_refund', c.id, now, gameMs);
        this.sql.exec("UPDATE contracts SET status = 'cancelled', escrow = 0 WHERE id = ?", c.id);
      }
      this.sql.exec('DELETE FROM market_listings WHERE seller_uid = ?', uid);
      this.sql.exec('DELETE FROM shipments WHERE to_uid = ?', uid);
      this.sql.exec('DELETE FROM land_offers WHERE seller_uid = ?', uid);
      this.sql.exec('DELETE FROM employees WHERE uid = ?', uid);
      this.sql.exec('DELETE FROM buildings WHERE owner_uid = ?', uid);
      this.sql.exec('UPDATE plots SET owner_uid = NULL, purchased_at = NULL, price_paid = NULL WHERE owner_uid = ?', uid);
      // Resep sendiri pemain ini yang dipakai orang lain: cabut lisensinya (menu & porsi di angkringan pemakai ikut dibuang).
      for (const l of this.sql.exec<{ uid: string; recipe_id: string }>('SELECT uid, recipe_id FROM recipe_licenses WHERE owner_uid = ?', uid).toArray()) {
        this.sql.exec('DELETE FROM stall_menu WHERE uid = ? AND recipe_id = ?', l.uid, l.recipe_id);
        this.sql.exec('DELETE FROM stall_stock WHERE uid = ? AND recipe_id = ?', l.uid, l.recipe_id);
      }
      this.sql.exec('DELETE FROM recipe_licenses WHERE uid = ? OR owner_uid = ?', uid, uid);
      // Investasi (M7): saham pribadi & penawarannya hilang; saham orang lain di angkringannya ikut hapus (angkringan baru).
      this.sql.exec('DELETE FROM stall_shares WHERE holder = ? OR stall_uid = ?', uid, uid);
      this.sql.exec('DELETE FROM share_offers WHERE seller = ? OR stall_uid = ?', uid, uid);
      this.sql.exec('DELETE FROM dividends WHERE stall_uid = ?', uid);
      // Keluar dari kelompok tanpa pembagian kas (kas tetap milik anggota lain). Kelompok kosong dibubarkan.
      const grp = this.sql.exec<{ group_id: string; leader_uid: string }>('SELECT m.group_id, g.leader_uid FROM group_members m JOIN biz_groups g ON g.id = m.group_id WHERE m.uid = ?', uid).toArray()[0];
      if (grp) {
        this.sql.exec('DELETE FROM group_members WHERE uid = ?', uid);
        const next = this.sql.exec<{ uid: string }>('SELECT uid FROM group_members WHERE group_id = ? ORDER BY joined_at, uid LIMIT 1', grp.group_id).toArray()[0];
        if (!next) {
          this.sql.exec('DELETE FROM stall_shares WHERE holder = ?', grp.group_id);
          this.sql.exec('DELETE FROM share_offers WHERE seller = ?', grp.group_id);
          this.sql.exec('DELETE FROM biz_groups WHERE id = ?', grp.group_id);
        } else if (grp.leader_uid === uid) this.sql.exec('UPDATE biz_groups SET leader_uid = ? WHERE id = ?', next.uid, grp.group_id);
      }
      for (const t of ['inventory', 'owner_days', 'owner_upkeep', 'stall_menu', 'stall_stock', 'stall_days', 'stalls', 'own_recipes']) this.sql.exec(`DELETE FROM ${t} WHERE uid = ?`, uid);
      this.core.world.ensureWallet(uid, now, gameMs);
      const target = this.core.startingCapital();
      const delta = target - this.core.world.balance(uid);
      if (delta !== 0) {
        this.sql.exec('UPDATE wallets SET balance = ?, updated_at = ? WHERE uid = ?', target, now, uid);
        this.sql.exec('INSERT INTO ledger (uid, delta, balance_after, reason, ref, at, game_ms) VALUES (?, ?, ?, ?, ?, ?, ?)', uid, delta, target, 'admin_reset', adminUid, now, gameMs);
      }
      this.core.stalls.ensureStall(uid, now, gameMs);
      this.audit(adminUid, 'reset', { target: uid, contracts: contracts.length });
    });
    this.core.refreshAll([uid]);
    return { ok: true };
  }

  private money(adminUid: string, uid: string, delta: number, note: string | null): AdminActionResult {
    if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > ADMIN_MAX_MONEY_DELTA) return { ok: false, code: 'bad_amount' };
    const now = this.now();
    const gameMs = this.core.worldNow();
    const ok = this.storage.transactionSync(() => {
      this.core.world.ensureWallet(uid, now, gameMs);
      if (delta > 0) this.core.world.credit(uid, delta, 'admin', note, now, gameMs);
      else if (this.core.world.charge(uid, -delta, 'admin', note ?? '', now, gameMs) === null) return false;
      this.audit(adminUid, 'money', { target: uid, delta, note });
      return true;
    });
    if (!ok) return { ok: false, code: 'insufficient_funds' };
    this.core.refreshAll([uid]);
    return { ok: true };
  }

  private plot(adminUid: string, uid: string, op: 'grant' | 'release', plotId: string): AdminActionResult {
    if (!PLOT_BY_ID.has(plotId)) return { ok: false, code: 'bad_plot' };
    const now = this.now();
    const res = this.storage.transactionSync((): AdminActionResult => {
      const row = this.sql.exec<{ owner_uid: string | null }>('SELECT owner_uid FROM plots WHERE id = ?', plotId).toArray()[0];
      if (!row) return { ok: false, code: 'bad_plot' };
      if (op === 'grant') {
        if (row.owner_uid) return { ok: false, code: 'plot_taken' };
        // Hadiah admin: gratis & boleh melewati batas plot per pemain.
        this.sql.exec('UPDATE plots SET owner_uid = ?, purchased_at = ?, price_paid = 0 WHERE id = ?', uid, now, plotId);
      } else {
        if (row.owner_uid !== uid) return { ok: false, code: 'not_owner' };
        this.sql.exec('DELETE FROM land_offers WHERE plot_id = ?', plotId);
        this.sql.exec('DELETE FROM buildings WHERE plot_id = ?', plotId);
        this.sql.exec('UPDATE plots SET owner_uid = NULL, purchased_at = NULL, price_paid = NULL WHERE id = ?', plotId);
      }
      this.audit(adminUid, `plot_${op}`, { target: uid, plotId });
      return { ok: true };
    });
    if (res.ok) this.core.refreshAll([uid]);
    return res;
  }

  private building(adminUid: string, uid: string, op: 'remove' | 'level', buildingId: string, level: number): AdminActionResult {
    if (op === 'level' && (!Number.isInteger(level) || level < 1 || level > PRODUCTION_CONFIG.maxLevel)) return { ok: false, code: 'bad_level' };
    const res = this.storage.transactionSync((): AdminActionResult => {
      const row = this.sql.exec<{ owner_uid: string; level: number }>('SELECT owner_uid, level FROM buildings WHERE id = ?', buildingId).toArray()[0];
      if (!row) return { ok: false, code: 'bad_building' };
      if (row.owner_uid !== uid) return { ok: false, code: 'not_owner' };
      // Penawaran lahan yang memuat bangunan ini tidak lagi sesuai isinya → dibatalkan (M13).
      this.sql.exec('DELETE FROM land_offers WHERE building_id = ?', buildingId);
      if (op === 'remove') this.sql.exec('DELETE FROM buildings WHERE id = ?', buildingId);
      else this.sql.exec('UPDATE buildings SET level = ? WHERE id = ?', level, buildingId);
      this.audit(adminUid, `building_${op}`, { target: uid, buildingId, from: row.level, ...(op === 'level' ? { to: level } : {}) });
      return { ok: true };
    });
    if (res.ok) this.core.refreshAll([uid]);
    return res;
  }

  private kick(adminUid: string, uid: string, mode: 'disconnect' | 'ban24h' | 'ban', reason: string | null): AdminActionResult {
    const now = this.now();
    if (mode !== 'disconnect') {
      const until = mode === 'ban24h' ? now + ADMIN_BAN_24H_MS : null;
      this.storage.transactionSync(() => {
        this.sql.exec(
          'INSERT INTO bans (uid, until_ms, reason, by_uid, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET until_ms = excluded.until_ms, reason = excluded.reason, by_uid = excluded.by_uid, at = excluded.at',
          uid,
          until,
          reason,
          adminUid,
          now,
        );
        this.audit(adminUid, `kick_${mode}`, { target: uid, reason });
      });
    } else this.audit(adminUid, 'kick_disconnect', { target: uid, reason });
    const message =
      mode === 'disconnect' ? 'Kamu dikeluarkan dari room oleh admin.' : mode === 'ban24h' ? 'Kamu dilarang masuk room ini selama 24 jam oleh admin.' : 'Kamu dilarang masuk room ini oleh admin.';
    this.core.disconnect(uid, mode === 'disconnect' ? 'kicked' : 'banned', reason ? `${message} Alasan: ${reason}` : message);
    return { ok: true };
  }

  // ------------------------------------------------------------------ room

  /** Arsipkan: semua pemain diputus, room menolak koneksi baru. Data tetap ada sampai dihapus permanen. */
  archive(adminUid: string): { disconnected: number } {
    this.storage.transactionSync(() => {
      this.core.setMeta('archived', '1');
      this.audit(adminUid, 'archive', {});
    });
    return { disconnected: this.core.disconnect(null, 'room_closed', 'Room ini ditutup oleh admin.') };
  }

  restore(adminUid: string): void {
    this.storage.transactionSync(() => {
      this.sql.exec("DELETE FROM meta WHERE key = 'archived'");
      this.audit(adminUid, 'restore', {});
    });
  }
}
