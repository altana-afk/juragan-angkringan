/**
 * Server Node/VPS (server/multiplayer/src/node): adaptor better-sqlite3 pengganti D1 & storage Durable Object,
 * serta RoomManager (timer pengganti alarm, hapus permanen room).
 */
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { MigrationApi } from '../../server/multiplayer/src/api/MigrationApi';
import type { ExportBundle } from '../../server/multiplayer/src/db/dump';
import { LobbyStore } from '../../server/multiplayer/src/lobby/LobbyStore';
import { importBundle } from '../../server/multiplayer/src/node/migrate';
import { RoomManager } from '../../server/multiplayer/src/node/rooms';
import { LobbyDb, openDb, RoomDb, rewriteNumbered } from '../../server/multiplayer/src/node/sqlite';

const MIGRATIONS = join(__dirname, '../../server/multiplayer/migrations');
const dirs: string[] = [];
/** Koneksi yang harus ditutup sebelum folder dihapus (Windows mengunci file yang masih terbuka). */
const opened: { close(): unknown }[] = [];
function tempDir(): string {
  const d = mkdtempSync(join(tmpdir(), 'juragan-mp-'));
  dirs.push(d);
  return d;
}

afterEach(() => {
  for (const db of opened.splice(0)) db.close();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe('rewriteNumbered', () => {
  it('mengubah ?N menjadi ? posisional dengan urutan nilai (boleh berulang)', () => {
    expect(rewriteNumbered('VALUES (?1, ?2, ?3, NULL, ?3, ?3)')).toEqual({ sql: 'VALUES (?, ?, ?, NULL, ?, ?)', order: [0, 1, 2, 2, 2] });
    expect(rewriteNumbered('UPDATE t SET a = ?2 WHERE id = ?1')).toEqual({ sql: 'UPDATE t SET a = ? WHERE id = ?', order: [1, 0] });
  });
  it('tidak menyentuh ? biasa, literal string, atau komentar', () => {
    expect(rewriteNumbered('SELECT * FROM t WHERE a = ?')).toEqual({ sql: 'SELECT * FROM t WHERE a = ?', order: null });
    const r = rewriteNumbered("SELECT '?1' AS s, ?1 AS v -- ?2\n");
    expect(r.sql).toBe("SELECT '?1' AS s, ? AS v -- ?2\n");
    expect(r.order).toEqual([0]);
  });
});

describe('LobbyDb (pengganti D1)', () => {
  it('migrasi berjalan sekali saja dan tercatat di d1_migrations', () => {
    const db = new LobbyDb(openDb(':memory:', { foreignKeys: true }));
    const first = db.migrate(MIGRATIONS);
    expect(first[0]).toBe('0001_init.sql');
    expect(db.migrate(MIGRATIONS)).toEqual([]);
  });

  it('LobbyStore asli berjalan di atasnya (parameter ?N, batch, first)', async () => {
    const db = new LobbyDb(openDb(':memory:', { foreignKeys: true }));
    db.migrate(MIGRATIONS);
    const store = new LobbyStore(db);
    await store.upsertProfile('u_a', 'alice', 1);
    await store.upsertProfile('u_a', 'alice2', 2);
    expect((await store.getProfile('u_a'))?.username).toBe('alice2');
    const created = await store.createRoom({ ownerUid: 'u_a', name: 'Kampung', passwordHash: null, capacity: 2, timeScale: 96, now: 3, maxActiveRooms: 10 });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect((await store.getRoom(created.id))?.member_count).toBe(1);
    expect(await store.listRooms('u_a')).toHaveLength(1);
  });

  it('batch dibatalkan seluruhnya bila satu pernyataan gagal', async () => {
    const db = new LobbyDb(openDb(':memory:', { foreignKeys: true }));
    db.db.exec('CREATE TABLE t (id INTEGER PRIMARY KEY, v TEXT NOT NULL)');
    await expect(db.batch([db.prepare('INSERT INTO t (id, v) VALUES (?1, ?2)').bind(1, 'a'), db.prepare('INSERT INTO t (id, v) VALUES (?, ?)').bind(2, null)])).rejects.toThrow();
    expect((await db.prepare('SELECT COUNT(*) AS n FROM t').first<{ n: number }>())?.n).toBe(0);
  });
});

describe('RoomDb (pengganti ctx.storage)', () => {
  it('exec: banyak pernyataan tanpa parameter, baca/tulis, boolean → 0/1, transaksi bersarang', () => {
    const s = new RoomDb(openDb(':memory:', { foreignKeys: false }));
    s.sql.exec('CREATE TABLE a (k TEXT PRIMARY KEY, v INTEGER); CREATE TABLE b (x INTEGER);');
    expect(s.sql.exec('INSERT INTO a (k, v) VALUES (?, ?)', 'x', true).rowsWritten).toBe(1);
    expect(s.sql.exec<{ v: number }>('SELECT v FROM a WHERE k = ?', 'x').one().v).toBe(1);
    expect(() => s.sql.exec('SELECT v FROM a WHERE k = ?', 'nope').one()).toThrow();
    expect(() =>
      s.transactionSync(() => {
        s.sql.exec('INSERT INTO b (x) VALUES (1)');
        s.transactionSync(() => s.sql.exec('INSERT INTO b (x) VALUES (2)'));
        throw new Error('batal');
      }),
    ).toThrow('batal');
    expect(s.sql.exec('SELECT * FROM b').toArray()).toEqual([]);
  });
});

describe('RoomManager', () => {
  const info = { id: 'abcdefghjk', name: 'Kampung Uji', capacity: 5, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 };

  function manager(dataDir: string): RoomManager {
    const lobby = new LobbyDb(openDb(join(dataDir, 'lobby.sqlite'), { foreignKeys: true }));
    opened.push(lobby.db);
    lobby.migrate(MIGRATIONS);
    return new RoomManager({ dataDir, lobby, env: {} });
  }

  it('data room tetap ada setelah manager ditutup dan dibuka lagi', async () => {
    const dir = tempDir();
    const m1 = manager(dir);
    await m1.gateway().init(info.id, info);
    await m1.gateway().registerMember(info.id, { uid: 'u_b', username: 'budi' });
    await m1.stop();
    const m2 = manager(dir);
    m2.start();
    const players = await m2.gateway().admin(info.id, 'GET', 'players', 'u_admin');
    expect(players.status).toBe(200);
    expect(JSON.stringify(players.data)).toContain('budi');
    await m2.stop();
  });

  it('bot/add menjadwalkan alarm; alarm tersimpan dan dimuat ulang saat start', async () => {
    const dir = tempDir();
    const m1 = manager(dir);
    const gw = m1.gateway();
    await gw.init(info.id, info);
    const added = await gw.admin(info.id, 'POST', 'bot/add', 'u_admin', { uid: 'bot_0123456789abcdef', username: 'nadia_jaya', seed: 7 });
    expect(added.status).toBe(200);
    expect(m1.stats().alarms).toBe(1);
    await m1.stop();
    const m2 = manager(dir);
    expect(m2.start()).toEqual({ loaded: 1, withAlarm: 1 });
    await m2.stop();
  });

  it('timer alarm menjalankan bot lalu menjadwalkan alarm berikutnya', async () => {
    const dir = tempDir();
    const m = manager(dir);
    try {
      // Alur asli: room & slot bot tercatat di lobby (bot tanpa slot dikeluarkan oleh runner).
      const store = m.lobbyStore;
      await store.upsertProfile('u_a', 'alice', 1);
      const created = await store.createRoom({ ownerUid: 'u_a', name: 'Kampung Bot', passwordHash: null, capacity: 5, timeScale: 96, now: Date.now(), maxActiveRooms: 10 });
      if (!created.ok) throw new Error('room gagal dibuat');
      const botUid = 'bot_0123456789abcdef';
      await store.createBotProfile(botUid, 'nadia_jaya', Date.now());
      expect(await store.assignBot(created.id, botUid, Date.now())).toBe('joined');
      const gw = m.gateway();
      await gw.init(created.id, { ...info, id: created.id });
      await gw.admin(created.id, 'POST', 'bot/add', 'u_admin', { uid: botUid, username: 'nadia_jaya', seed: 7 });
      const before = Date.now();
      // Alarm bot/add = 1 detik; tunggu ia jalan (timer asli, bukan tiruan).
      await new Promise((r) => setTimeout(r, 1600));
      const db = openDb(join(dir, 'rooms', `${created.id}.sqlite`), { foreignKeys: false });
      const row = db.prepare('SELECT at FROM _host_alarm WHERE id = 1').get() as { at: number } | undefined;
      const bot = db.prepare('SELECT uid FROM players WHERE uid = ?').get(botUid);
      db.close();
      expect(bot).toBeDefined();
      expect(row).toBeDefined();
      expect(row!.at).toBeGreaterThan(before + 1000);
    } finally {
      await m.stop();
    }
  });

  it('purge menghapus file database room', async () => {
    const dir = tempDir();
    const m = manager(dir);
    const gw = m.gateway();
    await gw.init(info.id, info);
    const file = join(dir, 'rooms', `${info.id}.sqlite`);
    expect(existsSync(file)).toBe(true);
    expect((await gw.admin(info.id, 'POST', 'purge', 'u_admin')).status).toBe(200);
    expect(existsSync(file)).toBe(false);
    expect(m.stats().rooms).toBe(0);
    await m.stop();
  });

  it('rewind (PITR) tidak tersedia di VPS → 501', async () => {
    const m = manager(tempDir());
    await m.gateway().init(info.id, info);
    expect((await m.gateway().admin(info.id, 'POST', 'rewind', 'u_admin', { at: Date.now() - 1000 })).status).toBe(501);
    await m.stop();
  });

  it('id room yang bisa dipakai menembus folder ditolak', () => {
    const m = manager(tempDir());
    expect(() => m.room('../lobby')).toThrow('invalid_room_id');
  });
});

describe('pindah server: ekspor (MigrationApi + RoomHost) → impor', () => {
  const SECRET = 's'.repeat(40);
  const info = { id: '', name: 'Kampung Pindah', capacity: 5, ownerUid: 'u_a', ownerName: 'alice', timeScale: 96 };

  async function exportFrom(m: RoomManager, lobby: LobbyDb, secret = SECRET): Promise<ExportBundle> {
    const api = new MigrationApi({
      secret,
      db: lobby,
      roomExport: (id) => {
        const req = new Request('http://room/export');
        return m.room(id).host.handle(req, new URL(req.url));
      },
    });
    const get = async (path: string) => {
      const res = await api.handle(new Request(`http://x${path}`, { headers: { Authorization: `Bearer ${SECRET}` } }));
      expect(res?.status).toBe(200);
      return (await res!.json()) as any;
    };
    const info = await get('/api/migrate/lobby');
    const tables: ExportBundle['lobby']['tables'] = {};
    for (const t of info.tables as { name: string }[]) {
      const rows: unknown[][] = [];
      let columns: string[] = [];
      for (let offset = 0; ; ) {
        const page = await get(`/api/migrate/lobby/table?name=${t.name}&offset=${offset}&limit=2`);
        if (page.columns.length) columns = page.columns;
        rows.push(...page.rows);
        offset += page.rows.length;
        if (page.done) break;
      }
      tables[t.name] = { columns, rows };
    }
    const rooms: ExportBundle['rooms'] = {};
    for (const r of info.rooms as { id: string }[]) rooms[r.id] = await get(`/api/migrate/rooms/${r.id}`);
    return { format: 'juragan-mp-export', version: 1, exportedAt: 1, source: 'test', lobby: { schema: info.schema, tables }, rooms, skipped: [] };
  }

  it('tanpa secret → 404, secret salah → 401, bukan alamat migrasi → null', async () => {
    const lobby = new LobbyDb(openDb(':memory:', { foreignKeys: true }));
    const mk = (secret: string) => new MigrationApi({ secret, db: lobby, roomExport: async () => new Response(null, { status: 404 }) });
    expect((await mk('').handle(new Request('http://x/api/migrate/lobby')))?.status).toBe(404);
    expect((await mk(SECRET).handle(new Request('http://x/api/migrate/lobby', { headers: { Authorization: 'Bearer salah' } })))?.status).toBe(401);
    expect(await mk(SECRET).handle(new Request('http://x/api/rooms'))).toBeNull();
  });

  it('data lobby & room (termasuk alarm bot) pindah utuh; trigger tidak menghitung anggota dua kali', async () => {
    const src = tempDir();
    const lobby = new LobbyDb(openDb(join(src, 'lobby.sqlite'), { foreignKeys: true }));
    opened.push(lobby.db);
    lobby.migrate(MIGRATIONS);
    const m = new RoomManager({ dataDir: src, lobby, env: {} });
    const store = m.lobbyStore;
    await store.upsertProfile('u_a', 'alice', 1);
    await store.upsertProfile('u_b', 'budi', 1);
    const created = await store.createRoom({ ownerUid: 'u_a', name: 'Kampung Pindah', passwordHash: null, capacity: 5, timeScale: 96, now: 2, maxActiveRooms: 10 });
    if (!created.ok) throw new Error('room gagal dibuat');
    expect(await store.addMember(created.id, 'u_b', 3)).toBe('joined');
    const gw = m.gateway();
    await gw.init(created.id, { ...info, id: created.id });
    await gw.registerMember(created.id, { uid: 'u_b', username: 'budi' });
    await gw.admin(created.id, 'POST', 'bot/add', 'u_admin', { uid: 'bot_0123456789abcdef', username: 'nadia_jaya', seed: 7 });

    const bundle = await exportFrom(m, lobby);
    await m.stop();
    expect(bundle.rooms[created.id]!.alarm).toBeGreaterThan(0);

    const dst = tempDir();
    const r = importBundle(JSON.parse(JSON.stringify(bundle)), dst, { replace: false });
    expect(r.rooms).toBe(1);
    expect(r.alarms).toBe(1);
    expect(r.warnings).toEqual([]);

    const lobby2 = new LobbyDb(openDb(join(dst, 'lobby.sqlite'), { foreignKeys: true }));
    opened.push(lobby2.db);
    expect(lobby2.migrate(MIGRATIONS)).toEqual([]);
    const m2 = new RoomManager({ dataDir: dst, lobby: lobby2, env: {} });
    expect(m2.start()).toEqual({ loaded: 1, withAlarm: 1 });
    expect((await m2.lobbyStore.getRoom(created.id))?.member_count).toBe(2);
    const players = await m2.gateway().admin(created.id, 'GET', 'players', 'u_admin');
    expect(JSON.stringify(players.data)).toContain('budi');
    expect(JSON.stringify(players.data)).toContain('nadia_jaya');
    await m2.stop();

    // Impor kedua tanpa --replace ditolak; dengan --replace data lama dipindah, bukan dihapus.
    expect(() => importBundle(bundle, dst, { replace: false })).toThrow('--replace');
    lobby2.db.close();
    opened.splice(opened.indexOf(lobby2.db), 1);
    const again = importBundle(bundle, dst, { replace: true });
    expect(again.movedAside).not.toBeNull();
    expect(existsSync(join(again.movedAside!, 'lobby.sqlite'))).toBe(true);
  });

  it('file yang bukan ekspor ditolak', () => {
    expect(() => importBundle({ format: 'lain' }, tempDir(), { replace: false })).toThrow('bukan file ekspor');
  });
});
