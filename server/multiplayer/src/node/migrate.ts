/**
 * Impor hasil ekspor Cloudflare (scripts/export-cloudflare.mjs) menjadi database SQLite server VPS.
 *
 * Skema dibuat persis dari dump (bukan dari migrasi kode), lalu baris dimasukkan, baru kemudian indeks
 * & trigger — trigger lobby (member_count) tidak boleh berjalan saat baris lama dimasukkan.
 * Semua file dibangun di folder sementara lalu dipindah ke tempatnya; data lama (bila --replace)
 * dipindah ke `pre-import-<waktu>/`, tidak dihapus.
 */
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { EXPORT_FORMAT, EXPORT_VERSION, quoteIdent, type DbDump, type ExportBundle } from '../db/dump';
import { openDb, type Db } from './sqlite';

const ROOM_ID = /^[a-z0-9]{10}$/;

function decodeValue(v: unknown): unknown {
  if (v && typeof v === 'object' && typeof (v as { $b64?: unknown }).$b64 === 'string') return Buffer.from((v as { $b64: string }).$b64, 'base64');
  return v;
}

/** Bangun ulang satu database dari dump. Mengembalikan jumlah baris yang dimasukkan. */
export function restoreDb(db: Db, dump: DbDump): number {
  db.pragma('foreign_keys = OFF');
  const tables = dump.schema.filter((e) => e.type === 'table');
  const later = [...dump.schema.filter((e) => e.type === 'index'), ...dump.schema.filter((e) => e.type === 'view'), ...dump.schema.filter((e) => e.type === 'trigger')];
  let rows = 0;
  db.transaction(() => {
    for (const t of tables) db.exec(t.sql);
    for (const [name, td] of Object.entries(dump.tables)) {
      if (!tables.some((t) => t.name === name)) throw new Error(`tabel ${name} tidak ada di skema dump`);
      if (!td.rows.length) continue;
      const cols = td.columns.map(quoteIdent).join(', ');
      const stmt = db.prepare(`INSERT INTO ${quoteIdent(name)} (${cols}) VALUES (${td.columns.map(() => '?').join(', ')})`);
      for (const r of td.rows) stmt.run(...r.map(decodeValue));
      rows += td.rows.length;
    }
    for (const e of later) db.exec(e.sql);
  })();
  return rows;
}

function check(db: Db, label: string, warnings: string[]): void {
  const integrity = db.pragma('integrity_check', { simple: true });
  if (integrity !== 'ok') throw new Error(`${label}: integrity_check gagal: ${String(integrity)}`);
  const fk = db.pragma('foreign_key_check') as unknown[];
  if (fk.length) warnings.push(`${label}: ${fk.length} pelanggaran foreign key (data lama, dibiarkan)`);
}

export interface ImportResult {
  lobbyRows: number;
  rooms: number;
  roomRows: number;
  alarms: number;
  skipped: { id: string; status: number }[];
  movedAside: string | null;
  warnings: string[];
}

export function validateBundle(b: unknown): asserts b is ExportBundle {
  const x = b as Partial<ExportBundle> | null;
  if (!x || x.format !== EXPORT_FORMAT) throw new Error('bukan file ekspor juragan-mp');
  if (x.version !== EXPORT_VERSION) throw new Error(`versi ekspor ${String(x.version)} tidak didukung (harus ${EXPORT_VERSION})`);
  if (!x.lobby || !Array.isArray(x.lobby.schema) || !x.lobby.tables) throw new Error('data lobby tidak ada');
  if (!x.rooms || typeof x.rooms !== 'object') throw new Error('data room tidak ada');
  for (const id of Object.keys(x.rooms)) if (!ROOM_ID.test(id)) throw new Error(`id room tidak valid: ${id}`);
}

function hasData(dataDir: string): boolean {
  if (existsSync(join(dataDir, 'lobby.sqlite'))) return true;
  const rooms = join(dataDir, 'rooms');
  return existsSync(rooms) && readdirSync(rooms).some((f) => f.endsWith('.sqlite'));
}

export function importBundle(bundle: unknown, dataDir: string, opts: { replace: boolean; migrationsDir?: string; now?: number }): ImportResult {
  validateBundle(bundle);
  if (hasData(dataDir) && !opts.replace) throw new Error(`${dataDir} sudah berisi data; pakai --replace untuk menggantinya (data lama dipindah, tidak dihapus)`);
  const stamp = new Date(opts.now ?? Date.now()).toISOString().replace(/[-:]/g, '').replace(/\..+/, '').replace('T', '-');
  const stage = join(dataDir, `.import-${stamp}`);
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(join(stage, 'rooms'), { recursive: true });
  const warnings: string[] = [];
  const result: ImportResult = { lobbyRows: 0, rooms: 0, roomRows: 0, alarms: 0, skipped: bundle.skipped ?? [], movedAside: null, warnings };

  try {
    // --- Lobby ---
    const lobby = openDb(join(stage, 'lobby.sqlite'), { foreignKeys: false });
    try {
      result.lobbyRows = restoreDb(lobby, bundle.lobby);
      // Di server baru belum ada yang online.
      if (bundle.lobby.tables.rooms) lobby.exec('UPDATE rooms SET online_count = 0');
      if (!bundle.lobby.tables.d1_migrations) {
        // Ekspor tanpa catatan migrasi: anggap skema sudah versi terbaru (sama dengan kode rilis ini).
        lobby.exec("CREATE TABLE IF NOT EXISTS d1_migrations(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)");
        if (opts.migrationsDir) {
          const ins = lobby.prepare('INSERT OR IGNORE INTO d1_migrations (name) VALUES (?)');
          for (const f of readdirSync(opts.migrationsDir).filter((x) => /^\d+_.+\.sql$/.test(x)).sort()) ins.run(f);
        }
        warnings.push('ekspor tidak memuat d1_migrations; semua migrasi rilis ini dianggap sudah diterapkan');
      }
      check(lobby, 'lobby', warnings);
    } finally {
      lobby.close();
    }

    // --- Room ---
    for (const [id, dump] of Object.entries(bundle.rooms)) {
      const db = openDb(join(stage, 'rooms', `${id}.sqlite`), { foreignKeys: false });
      try {
        result.roomRows += restoreDb(db, dump);
        db.exec('CREATE TABLE IF NOT EXISTS _host_alarm (id INTEGER PRIMARY KEY CHECK (id = 1), at INTEGER NOT NULL)');
        if (typeof dump.alarm === 'number' && Number.isFinite(dump.alarm)) {
          db.prepare('INSERT INTO _host_alarm (id, at) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET at = excluded.at').run(dump.alarm);
          result.alarms++;
        }
        check(db, `room ${id}`, warnings);
      } finally {
        db.close();
      }
      result.rooms++;
    }

    // --- Pindahkan ke tempatnya ---
    if (hasData(dataDir)) {
      const aside = join(dataDir, `pre-import-${stamp}`);
      mkdirSync(aside, { recursive: true });
      for (const suffix of ['', '-wal', '-shm']) {
        const f = join(dataDir, `lobby.sqlite${suffix}`);
        if (existsSync(f)) renameSync(f, join(aside, `lobby.sqlite${suffix}`));
      }
      if (existsSync(join(dataDir, 'rooms'))) renameSync(join(dataDir, 'rooms'), join(aside, 'rooms'));
      result.movedAside = aside;
    }
    const roomsDir = join(dataDir, 'rooms');
    if (existsSync(roomsDir)) rmdirSync(roomsDir); // kosong (dibuat setup.sh)
    renameSync(join(stage, 'lobby.sqlite'), join(dataDir, 'lobby.sqlite'));
    renameSync(join(stage, 'rooms'), roomsDir);
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
  return result;
}
