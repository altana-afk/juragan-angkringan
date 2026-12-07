/**
 * Operasi database global (D1): profil, daftar room, pembuatan room, keanggotaan, penguncian.
 * Semua query memakai indeks (lihat migrations/0001_init.sql) dan LIMIT — tidak ada pembacaan seluruh tabel.
 */
import { MP_CONFIG } from '../../../../src/multiplayer/shared/config';
import { ROOM_ID_ALPHABET, type RoomListItem } from '../../../../src/multiplayer/shared/lobby';
import { ADMIN_ARCHIVE_MS, type AdminLogEntry, type AdminRoom } from '../../../../src/multiplayer/shared/admin';
import type { D1Like } from '../db/types';

export interface ProfileRow {
  uid: string;
  username: string;
  username_checked_at: number;
  last_room_id: string | null;
}

export interface RoomRow {
  id: string;
  name: string;
  owner_uid: string;
  password_hash: string | null;
  capacity: number;
  member_count: number;
  online_count: number;
  status: 'active' | 'archived';
  time_scale: number;
  created_at: number;
  last_active_at: number;
  archived_at: number | null;
}

export type AddMemberResult = 'joined' | 'already' | 'full' | 'missing';

/** Kunci akun setelah 5 password salah dalam 15 menit, selama sisa jendela itu. */
export const LOCKOUT = { maxFailures: 5, windowMs: 15 * 60_000 } as const;

export function newRoomId(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  const bytes = random(10);
  let id = '';
  for (const b of bytes) id += ROOM_ID_ALPHABET[b % ROOM_ID_ALPHABET.length];
  return id;
}

function isConstraintError(e: unknown): boolean {
  const msg = String((e as Error)?.message ?? e);
  return /constraint|CHECK|UNIQUE|PRIMARY KEY/i.test(msg);
}

export class LobbyStore {
  constructor(private readonly db: D1Like) {}

  // ----- Profil -----

  async getProfile(uid: string): Promise<ProfileRow | null> {
    return this.db.prepare('SELECT uid, username, username_checked_at, last_room_id FROM mp_profiles WHERE uid = ?').bind(uid).first<ProfileRow>();
  }

  async upsertProfile(uid: string, username: string, now: number): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO mp_profiles (uid, username, username_checked_at, last_room_id, created_at, updated_at)
         VALUES (?1, ?2, ?3, NULL, ?3, ?3)
         ON CONFLICT(uid) DO UPDATE SET username = excluded.username, username_checked_at = excluded.username_checked_at, updated_at = excluded.updated_at`,
      )
      .bind(uid, username, now)
      .run();
  }

  async setLastRoom(uid: string, roomId: string, now: number): Promise<void> {
    await this.db.prepare('UPDATE mp_profiles SET last_room_id = ?2, updated_at = ?3 WHERE uid = ?1').bind(uid, roomId, now).run();
  }

  // ----- Room -----

  async getRoom(id: string): Promise<RoomRow | null> {
    return this.db.prepare('SELECT * FROM rooms WHERE id = ?').bind(id).first<RoomRow>();
  }

  async myRoomIds(uid: string): Promise<string[]> {
    const res = await this.db.prepare('SELECT room_id FROM room_members WHERE uid = ? ORDER BY joined_at DESC LIMIT 50').bind(uid).all<{ room_id: string }>();
    return res.results.map((r) => r.room_id);
  }

  async listRooms(uid: string, limit = 30): Promise<RoomListItem[]> {
    const lim = Math.min(Math.max(limit, 1), 50);
    const res = await this.db
      .prepare(
        `SELECT r.id, r.name, r.password_hash IS NOT NULL AS has_password, r.capacity, r.member_count, r.online_count,
                r.created_at, r.last_active_at, p.username AS owner_name,
                EXISTS (SELECT 1 FROM room_members m WHERE m.room_id = r.id AND m.uid = ?1) AS is_member
         FROM rooms r JOIN mp_profiles p ON p.uid = r.owner_uid
         WHERE r.status = 'active'
         ORDER BY r.last_active_at DESC
         LIMIT ?2`,
      )
      .bind(uid, lim)
      .all<{
        id: string;
        name: string;
        has_password: number;
        capacity: number;
        member_count: number;
        online_count: number;
        created_at: number;
        last_active_at: number;
        owner_name: string;
        is_member: number;
      }>();
    const rows = res.results.map((r) => ({
      id: r.id,
      name: r.name,
      hasPassword: Boolean(r.has_password),
      capacity: r.capacity,
      memberCount: r.member_count,
      onlineCount: r.online_count,
      ownerName: r.owner_name,
      createdAt: r.created_at,
      lastActiveAt: r.last_active_at,
      isMember: Boolean(r.is_member),
    }));
    // Room milik sendiri yang tidak masuk 30 teratas tetap ditampilkan.
    const mine = await this.myRoomIds(uid);
    const missing = mine.filter((id) => !rows.some((r) => r.id === id)).slice(0, 10);
    for (const id of missing) {
      const r = await this.getRoom(id);
      if (!r || r.status !== 'active') continue;
      const owner = await this.getProfile(r.owner_uid);
      rows.push({
        id: r.id,
        name: r.name,
        hasPassword: r.password_hash !== null,
        capacity: r.capacity,
        memberCount: r.member_count,
        onlineCount: r.online_count,
        ownerName: owner?.username ?? '?',
        createdAt: r.created_at,
        lastActiveAt: r.last_active_at,
        isMember: true,
      });
    }
    return rows;
  }

  async countOwnedActive(uid: string): Promise<number> {
    const row = await this.db.prepare("SELECT COUNT(*) AS n FROM rooms WHERE owner_uid = ? AND status = 'active'").bind(uid).first<{ n: number }>();
    return row?.n ?? 0;
  }

  async countActiveRooms(): Promise<number> {
    const row = await this.db.prepare("SELECT COUNT(*) AS n FROM rooms WHERE status = 'active'").first<{ n: number }>();
    return row?.n ?? 0;
  }

  /**
   * Buat room + jadikan pembuat sebagai anggota pertama, dalam SATU transaksi (batch).
   * Pemeriksaan batas dilakukan sebelum batch; batas kapasitas dijaga CHECK di database.
   */
  async createRoom(input: {
    ownerUid: string;
    name: string;
    passwordHash: string | null;
    capacity: number;
    timeScale: number;
    now: number;
    maxActiveRooms: number;
    /** Room buatan admin: tidak terkena batas room per akun & batas room server. */
    bypassLimits?: boolean;
  }): Promise<{ ok: true; id: string } | { ok: false; reason: 'too_many_rooms' | 'server_room_limit' }> {
    if (!input.bypassLimits) {
      if ((await this.countOwnedActive(input.ownerUid)) >= MP_CONFIG.room.maxOwnedPerUser) return { ok: false, reason: 'too_many_rooms' };
      if ((await this.countActiveRooms()) >= input.maxActiveRooms) return { ok: false, reason: 'server_room_limit' };
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      const id = newRoomId();
      try {
        await this.db.batch([
          this.db
            .prepare(
              `INSERT INTO rooms (id, name, owner_uid, password_hash, capacity, member_count, online_count, status, time_scale, created_at, last_active_at)
               VALUES (?1, ?2, ?3, ?4, ?5, 0, 0, 'active', ?6, ?7, ?7)`,
            )
            .bind(id, input.name, input.ownerUid, input.passwordHash, input.capacity, input.timeScale, input.now),
          this.db.prepare("INSERT INTO room_members (room_id, uid, role, joined_at) VALUES (?1, ?2, 'owner', ?3)").bind(id, input.ownerUid, input.now),
          this.db.prepare("INSERT INTO audit_log (at, uid, room_id, action, detail) VALUES (?1, ?2, ?3, 'room_create', ?4)").bind(input.now, input.ownerUid, id, JSON.stringify({ capacity: input.capacity, password: input.passwordHash !== null })),
        ]);
        return { ok: true, id };
      } catch (e) {
        // Tabrakan ID (sangat jarang) → coba ID lain. Error lain diteruskan.
        if (!isConstraintError(e) || attempt === 2) throw e;
      }
    }
    throw new Error('unreachable');
  }

  /** Hapus room yang baru dibuat jika room (Durable Object) gagal diinisialisasi. */
  async deleteRoomRow(id: string): Promise<void> {
    await this.db.batch([
      this.db.prepare('DELETE FROM room_bots WHERE room_id = ?').bind(id),
      this.db.prepare('DELETE FROM room_members WHERE room_id = ?').bind(id),
      this.db.prepare('DELETE FROM rooms WHERE id = ?').bind(id),
    ]);
  }

  async isMember(roomId: string, uid: string): Promise<boolean> {
    const row = await this.db.prepare('SELECT 1 AS ok FROM room_members WHERE room_id = ? AND uid = ?').bind(roomId, uid).first<{ ok: number }>();
    return Boolean(row);
  }

  /** Tambah anggota. Kapasitas dijaga database (trigger + CHECK), jadi aman dari balapan. */
  async addMember(roomId: string, uid: string, now: number): Promise<AddMemberResult> {
    const room = await this.getRoom(roomId);
    if (!room || room.status !== 'active') return 'missing';
    if (await this.isMember(roomId, uid)) return 'already';
    if (room.member_count >= room.capacity) return 'full';
    try {
      await this.db.batch([
        this.db.prepare("INSERT INTO room_members (room_id, uid, role, joined_at) VALUES (?1, ?2, 'member', ?3)").bind(roomId, uid, now),
        this.db.prepare("INSERT INTO audit_log (at, uid, room_id, action) VALUES (?1, ?2, ?3, 'room_join')").bind(now, uid, roomId),
      ]);
      return 'joined';
    } catch (e) {
      if (!isConstraintError(e)) throw e;
      return (await this.isMember(roomId, uid)) ? 'already' : 'full';
    }
  }

  // ----- Penguncian password -----

  async lockedOut(roomId: string, uid: string, now: number): Promise<boolean> {
    const row = await this.db.prepare('SELECT count, window_start FROM join_failures WHERE room_id = ? AND uid = ?').bind(roomId, uid).first<{ count: number; window_start: number }>();
    return Boolean(row && now - row.window_start < LOCKOUT.windowMs && row.count >= LOCKOUT.maxFailures);
  }

  async recordFailure(roomId: string, uid: string, now: number): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO join_failures (room_id, uid, count, window_start) VALUES (?1, ?2, 1, ?3)
         ON CONFLICT(room_id, uid) DO UPDATE SET
           count = CASE WHEN ?3 - window_start >= ?4 THEN 1 ELSE count + 1 END,
           window_start = CASE WHEN ?3 - window_start >= ?4 THEN ?3 ELSE window_start END`,
      )
      .bind(roomId, uid, now, LOCKOUT.windowMs)
      .run();
  }

  async clearFailures(roomId: string, uid: string): Promise<void> {
    await this.db.prepare('DELETE FROM join_failures WHERE room_id = ? AND uid = ?').bind(roomId, uid).run();
  }

  // ----- Status online (diperbarui oleh room saat pemain masuk/keluar) -----

  async setOnline(roomId: string, onlineCount: number, now: number): Promise<void> {
    await this.db.prepare('UPDATE rooms SET online_count = ?2, last_active_at = ?3 WHERE id = ?1').bind(roomId, Math.max(0, Math.min(25, onlineCount)), now).run();
  }

  async audit(now: number, uid: string | null, roomId: string | null, action: string, detail?: unknown): Promise<void> {
    await this.db.prepare('INSERT INTO audit_log (at, uid, room_id, action, detail) VALUES (?, ?, ?, ?, ?)').bind(now, uid, roomId, action, detail === undefined ? null : JSON.stringify(detail)).run();
  }

  // ----- Admin (docs/multiplayer/ADMIN.md) -----

  async adminListRooms(status: 'active' | 'archived', limit = 100): Promise<AdminRoom[]> {
    const res = await this.db
      .prepare(
        `SELECT r.*, p.username AS owner_name FROM rooms r LEFT JOIN mp_profiles p ON p.uid = r.owner_uid
         WHERE r.status = ?1 ORDER BY ${status === 'active' ? 'r.last_active_at' : 'r.archived_at'} DESC LIMIT ?2`,
      )
      .bind(status, Math.min(Math.max(limit, 1), 200))
      .all<RoomRow & { owner_name: string | null }>();
    return res.results.map((r) => ({
      id: r.id,
      name: r.name,
      ownerUid: r.owner_uid,
      ownerName: r.owner_name ?? '?',
      hasPassword: r.password_hash !== null,
      capacity: r.capacity,
      memberCount: r.member_count,
      onlineCount: r.online_count,
      status: r.status,
      createdAt: r.created_at,
      lastActiveAt: r.last_active_at,
      archivedAt: r.archived_at,
      purgeAt: r.archived_at === null ? null : r.archived_at + ADMIN_ARCHIVE_MS,
    }));
  }

  async archiveRoom(id: string, now: number): Promise<boolean> {
    const res = await this.db.prepare("UPDATE rooms SET status = 'archived', archived_at = ?2, online_count = 0 WHERE id = ?1 AND status = 'active'").bind(id, now).run();
    return res.meta.changes > 0;
  }

  async restoreRoom(id: string): Promise<boolean> {
    const res = await this.db.prepare("UPDATE rooms SET status = 'active', archived_at = NULL WHERE id = ?1 AND status = 'archived'").bind(id).run();
    return res.meta.changes > 0;
  }

  /** Room arsip yang sudah lewat masa simpan (paling lama dulu). */
  async expiredArchivedRooms(now: number, limit = 20): Promise<string[]> {
    const res = await this.db
      .prepare("SELECT id FROM rooms WHERE status = 'archived' AND archived_at IS NOT NULL AND archived_at <= ?1 ORDER BY archived_at LIMIT ?2")
      .bind(now - ADMIN_ARCHIVE_MS, limit)
      .all<{ id: string }>();
    return res.results.map((r) => r.id);
  }

  /** Hapus permanen baris room (anggota, penguncian, room). Log audit & admin tetap disimpan. */
  async purgeRoomRow(id: string): Promise<void> {
    await this.db.batch([
      // room_bots mereferensikan rooms(id): harus dihapus lebih dulu agar foreign key tidak menggagalkan penghapusan.
      this.db.prepare('DELETE FROM room_bots WHERE room_id = ?').bind(id),
      this.db.prepare('DELETE FROM room_members WHERE room_id = ?').bind(id),
      this.db.prepare('DELETE FROM join_failures WHERE room_id = ?').bind(id),
      this.db.prepare('UPDATE mp_profiles SET last_room_id = NULL WHERE last_room_id = ?').bind(id),
      this.db.prepare("DELETE FROM rooms WHERE id = ? AND status = 'archived'").bind(id),
    ]);
  }

  /** Keluarkan anggota (larangan permanen) agar slot kapasitas kembali kosong. Pemilik room tidak dikeluarkan. */
  async removeMember(roomId: string, uid: string): Promise<boolean> {
    const [res] = await this.db.batch([
      this.db.prepare("DELETE FROM room_members WHERE room_id = ? AND uid = ? AND role <> 'owner'").bind(roomId, uid),
      // Bila yang dilarang adalah bot, slot bot ikut dilepas (runner room menghapus bot itu di alarm berikutnya).
      this.db.prepare('DELETE FROM room_bots WHERE room_id = ? AND uid = ?').bind(roomId, uid),
    ]);
    return (res?.meta.changes ?? 0) > 0;
  }

  // ----- Bot pemain (docs/multiplayer/BOT.md) -----

  /** Buat profil akun bot (tanpa login). Idempotent. */
  async createBotProfile(uid: string, username: string, now: number): Promise<void> {
    await this.db
      .prepare('INSERT INTO mp_profiles (uid, username, username_checked_at, last_room_id, created_at, updated_at) VALUES (?1, ?2, ?3, NULL, ?3, ?3) ON CONFLICT(uid) DO NOTHING')
      .bind(uid, username, now)
      .run();
  }

  /** Hapus profil bot yang gagal ditugaskan, agar username-nya tidak terkunci. Hanya uid bot tanpa keanggotaan room. */
  async deleteBotProfile(uid: string): Promise<void> {
    if (!uid.startsWith('bot_')) return;
    await this.db
      .prepare('DELETE FROM mp_profiles WHERE uid = ?1 AND NOT EXISTS (SELECT 1 FROM room_members WHERE uid = ?1) AND NOT EXISTS (SELECT 1 FROM room_bots WHERE uid = ?1) AND NOT EXISTS (SELECT 1 FROM bot_library WHERE uid = ?1)')
      .bind(uid)
      .run();
  }

  // ---- Bot single player (sp_bots) ----

  async spBots(): Promise<SpBotRow[]> {
    const rows = await this.db.prepare('SELECT * FROM sp_bots ORDER BY created_at').all<SpBotRow>();
    return rows.results ?? [];
  }

  async spBot(id: string): Promise<SpBotRow | null> {
    return (await this.db.prepare('SELECT * FROM sp_bots WHERE id = ?').bind(id).first<SpBotRow>()) ?? null;
  }

  async spUsernameTaken(username: string): Promise<boolean> {
    return Boolean(await this.db.prepare('SELECT 1 AS ok FROM sp_bots WHERE lower(username) = lower(?)').bind(username).first());
  }

  async insertSpBot(b: { id: string; firebaseUid: string; username: string; personaJson: string }, now: number): Promise<void> {
    await this.db
      .prepare("INSERT INTO sp_bots (id, firebase_uid, username, persona_json, status, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, 'active', ?5, ?5)")
      .bind(b.id, b.firebaseUid, b.username, b.personaJson, now)
      .run();
  }

  async updateSpBot(id: string, fields: { status?: string; personaJson?: string; username?: string }, now: number): Promise<boolean> {
    const sets: string[] = [];
    const vals: unknown[] = [];
    if (fields.status !== undefined) (sets.push('status = ?'), vals.push(fields.status));
    if (fields.personaJson !== undefined) (sets.push('persona_json = ?'), vals.push(fields.personaJson));
    if (fields.username !== undefined) (sets.push('username = ?'), vals.push(fields.username));
    sets.push('updated_at = ?');
    vals.push(now, id);
    const res = await this.db.prepare(`UPDATE sp_bots SET ${sets.join(', ')} WHERE id = ?`).bind(...vals).run();
    return (res.meta?.changes ?? 0) > 0;
  }

  async deleteSpBotRow(id: string): Promise<void> {
    await this.db.prepare('DELETE FROM sp_bots WHERE id = ?').bind(id).run();
  }

  /** Laporan runner: satu batch, satu UPDATE per bot + detak runner. */
  async saveSpReports(reports: { id: string; json: string }[], runnerInfo: string, now: number): Promise<void> {
    const stmts = reports.map((r) => this.db.prepare('UPDATE sp_bots SET report_json = ?1, report_at = ?2 WHERE id = ?3').bind(r.json, now, r.id));
    stmts.push(this.db.prepare('INSERT INTO sp_runner (id, last_seen, info_json) VALUES (1, ?1, ?2) ON CONFLICT(id) DO UPDATE SET last_seen = excluded.last_seen, info_json = excluded.info_json').bind(now, runnerInfo));
    await this.db.batch(stmts);
  }

  async spRunner(): Promise<{ last_seen: number; info_json: string | null } | null> {
    return (await this.db.prepare('SELECT last_seen, info_json FROM sp_runner WHERE id = 1').first<{ last_seen: number; info_json: string | null }>()) ?? null;
  }

  // ---- Storage bot (bot_library) ----

  async libraryBots(): Promise<LibraryBotRow[]> {
    const rows = await this.db
      .prepare(
        "SELECT l.uid, l.username, l.persona_json, l.starting_capital, l.created_at, l.updated_at, (SELECT group_concat(rb.room_id, ',') FROM room_bots rb WHERE rb.uid = l.uid) AS rooms FROM bot_library l ORDER BY l.created_at",
      )
      .all<LibraryBotRow & { rooms: string | null }>();
    return (rows.results ?? []).map((r) => ({ ...r, rooms: r.rooms ? String(r.rooms).split(',') : [] }));
  }

  async libraryBot(uid: string): Promise<LibraryBotRow | null> {
    return (await this.libraryBots()).find((b) => b.uid === uid) ?? null;
  }

  /** Simpan bot ke storage (profil harus sudah ada). Mengembalikan false bila sudah tersimpan. */
  async saveLibraryBot(b: { uid: string; username: string; personaJson: string; startingCapital: number | null }, now: number): Promise<boolean> {
    const res = await this.db
      .prepare('INSERT INTO bot_library (uid, username, persona_json, starting_capital, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?5) ON CONFLICT(uid) DO NOTHING')
      .bind(b.uid, b.username, b.personaJson, b.startingCapital, now)
      .run();
    return (res.meta?.changes ?? 0) > 0;
  }

  async updateLibraryBot(uid: string, personaJson: string, startingCapital: number | null, now: number): Promise<boolean> {
    const res = await this.db.prepare('UPDATE bot_library SET persona_json = ?2, starting_capital = ?3, updated_at = ?4 WHERE uid = ?1').bind(uid, personaJson, startingCapital, now).run();
    return (res.meta?.changes ?? 0) > 0;
  }

  /** Hapus dari storage; profil ikut dihapus bila bot tidak sedang dipakai di room mana pun. */
  async deleteLibraryBot(uid: string): Promise<boolean> {
    const res = await this.db.prepare('DELETE FROM bot_library WHERE uid = ?').bind(uid).run();
    await this.deleteBotProfile(uid);
    return (res.meta?.changes ?? 0) > 0;
  }

  /** Tugaskan bot ke room. Kapasitas sama dengan pemain biasa: room penuh → 'full'. */
  async assignBot(roomId: string, uid: string, now: number): Promise<AddMemberResult> {
    const room = await this.getRoom(roomId);
    if (!room || room.status !== 'active') return 'missing';
    if (await this.isMember(roomId, uid)) return 'already';
    if (room.member_count >= room.capacity) return 'full';
    try {
      await this.db.batch([
        this.db.prepare("INSERT INTO room_members (room_id, uid, role, joined_at) VALUES (?1, ?2, 'member', ?3)").bind(roomId, uid, now),
        this.db.prepare('INSERT INTO room_bots (room_id, uid, assigned_at) VALUES (?1, ?2, ?3)').bind(roomId, uid, now),
      ]);
      return 'joined';
    } catch (e) {
      if (!isConstraintError(e)) throw e;
      return (await this.isMember(roomId, uid)) ? 'already' : 'full';
    }
  }

  /** UID bot yang masih punya slot di room ini. */
  async assignedBotUids(roomId: string): Promise<Set<string>> {
    const res = await this.db.prepare('SELECT uid FROM room_bots WHERE room_id = ?').bind(roomId).all<{ uid: string }>();
    return new Set(res.results.map((r) => r.uid));
  }

  /** Slot bot di room beserta username-nya (untuk panel admin). */
  async assignedBots(roomId: string): Promise<{ uid: string; username: string }[]> {
    const res = await this.db
      .prepare('SELECT b.uid, COALESCE(p.username, b.uid) AS username FROM room_bots b LEFT JOIN mp_profiles p ON p.uid = b.uid WHERE b.room_id = ? ORDER BY b.assigned_at')
      .bind(roomId)
      .all<{ uid: string; username: string }>();
    return res.results;
  }

  /** Keluarkan bot tertentu dari room (oleh admin). Mengembalikan false jika uid itu bukan bot di room ini. */
  async unassignBot(roomId: string, uid: string, now: number): Promise<boolean> {
    const row = await this.db.prepare('SELECT 1 AS ok FROM room_bots WHERE room_id = ? AND uid = ?').bind(roomId, uid).first<{ ok: number }>();
    if (!row) return false;
    await this.db.batch([
      this.db.prepare('DELETE FROM room_members WHERE room_id = ? AND uid = ?').bind(roomId, uid),
      this.db.prepare('DELETE FROM room_bots WHERE room_id = ? AND uid = ?').bind(roomId, uid),
      this.db.prepare("INSERT INTO audit_log (at, uid, room_id, action) VALUES (?1, ?2, ?3, 'bot_unassign')").bind(now, uid, roomId),
    ]);
    return true;
  }

  /** Apakah username sudah dipakai akun lain (profil yang sudah dikenal server). */
  async usernameTaken(username: string): Promise<boolean> {
    const row = await this.db.prepare('SELECT 1 AS ok FROM mp_profiles WHERE lower(username) = lower(?)').bind(username).first<{ ok: number }>();
    return Boolean(row);
  }

  /**
   * Lepas satu slot bot (yang paling lama ditugaskan) agar pemain asli bisa masuk room yang penuh.
   * Mengembalikan uid bot yang dilepas, atau null jika tidak ada bot di room ini.
   */
  async releaseOneBot(roomId: string, now: number): Promise<string | null> {
    const row = await this.db.prepare('SELECT uid FROM room_bots WHERE room_id = ? ORDER BY assigned_at LIMIT 1').bind(roomId).first<{ uid: string }>();
    if (!row) return null;
    await this.db.batch([
      this.db.prepare('DELETE FROM room_members WHERE room_id = ? AND uid = ?').bind(roomId, row.uid),
      this.db.prepare('DELETE FROM room_bots WHERE room_id = ? AND uid = ?').bind(roomId, row.uid),
      this.db.prepare("INSERT INTO audit_log (at, uid, room_id, action) VALUES (?1, ?2, ?3, 'bot_release')").bind(now, row.uid, roomId),
    ]);
    return row.uid;
  }

  async adminLog(entry: { at: number; adminUid: string; roomId: string | null; targetUid: string | null; action: string; detail?: unknown }): Promise<void> {
    await this.db
      .prepare('INSERT INTO admin_log (at, admin_uid, room_id, target_uid, action, detail) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(entry.at, entry.adminUid, entry.roomId, entry.targetUid, entry.action, entry.detail === undefined ? null : JSON.stringify(entry.detail))
      .run();
  }

  async listAdminLog(roomId: string | null, limit = 100): Promise<AdminLogEntry[]> {
    const lim = Math.min(Math.max(limit, 1), 200);
    const stmt = roomId
      ? this.db.prepare('SELECT * FROM admin_log WHERE room_id = ? ORDER BY at DESC, id DESC LIMIT ?').bind(roomId, lim)
      : this.db.prepare('SELECT * FROM admin_log ORDER BY at DESC, id DESC LIMIT ?').bind(lim);
    const res = await stmt.all<{ id: number; at: number; admin_uid: string; room_id: string | null; target_uid: string | null; action: string; detail: string | null }>();
    return res.results.map((r) => ({ id: r.id, at: r.at, adminUid: r.admin_uid, roomId: r.room_id, targetUid: r.target_uid, action: r.action, detail: r.detail }));
  }
}

export interface LibraryBotRow {
  uid: string;
  username: string;
  persona_json: string;
  starting_capital: number | null;
  created_at: number;
  updated_at: number;
  /** Room tempat bot ini sedang dipakai. */
  rooms: string[];
}

export interface SpBotRow {
  id: string;
  firebase_uid: string;
  username: string;
  persona_json: string;
  status: 'active' | 'paused' | 'deleting';
  created_at: number;
  updated_at: number;
  report_json: string | null;
  report_at: number | null;
}
