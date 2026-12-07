/**
 * Ekspor data untuk pindah server (Cloudflare → VPS). Hanya aktif bila secret `MIGRATION_SECRET`
 * (≥ 32 karakter) dipasang; tanpa itu semua alamat /api/migrate/* = 404. Hapus secret setelah pindah.
 *
 *   GET /api/migrate/lobby                              skema lobby, jumlah baris per tabel, daftar room
 *   GET /api/migrate/lobby/table?name=&offset=&limit=   baris satu tabel lobby (per halaman)
 *   GET /api/migrate/rooms/<id>                         seluruh database satu room (+ alarm bot)
 *
 * Header: `Authorization: Bearer <MIGRATION_SECRET>`. Hanya membaca, tidak mengubah apa pun.
 * Lobby dibaca per halaman agar setiap permintaan Worker tetap kecil (batas CPU paket Free);
 * data room dibaca di Durable Object-nya sendiri dan diteruskan apa adanya.
 * Dipakai oleh server/multiplayer/scripts/export-cloudflare.mjs.
 */
import { SCHEMA_SQL, quoteIdent, toTableDump, type SchemaEntry } from '../db/dump';
import type { D1Like } from '../db/types';
import { json } from '../http';

export interface MigrationDeps {
  secret: string;
  db: D1Like;
  /** Ambil `GET /export` dari room (respons diteruskan tanpa diurai). */
  roomExport: (roomId: string) => Promise<Response>;
}

const MAX_PAGE = 2000;

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export class MigrationApi {
  constructor(private readonly deps: MigrationDeps) {}

  /** null = bukan alamat migrasi. */
  async handle(req: Request): Promise<Response | null> {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '');
    if (path !== '/api/migrate' && !path.startsWith('/api/migrate/')) return null;
    if (this.deps.secret.length < 32) return json({ error: 'not_found', message: 'Alamat API tidak dikenal.' }, 404);
    const token = /^Bearer (.+)$/.exec(req.headers.get('Authorization') ?? '')?.[1] ?? '';
    if (!safeEqual(token, this.deps.secret)) return json({ error: 'unauthorized', message: 'Secret migrasi salah.' }, 401);
    if (req.method !== 'GET') return json({ error: 'bad_request', message: 'Hanya GET.' }, 405);
    try {
      if (path === '/api/migrate/lobby') return await this.lobby();
      if (path === '/api/migrate/lobby/table') return await this.table(url);
      const room = /^\/api\/migrate\/rooms\/([a-z0-9]{10})$/.exec(path);
      if (room) return await this.deps.roomExport(room[1]!);
      return json({ error: 'not_found', message: 'Alamat API tidak dikenal.' }, 404);
    } catch (e) {
      console.error('migrate_error', e);
      return json({ error: 'server_error', message: String(e instanceof Error ? e.message : e).slice(0, 300) }, 500);
    }
  }

  private async schema(): Promise<SchemaEntry[]> {
    return (await this.deps.db.prepare(SCHEMA_SQL).all<SchemaEntry>()).results;
  }

  private async lobby(): Promise<Response> {
    const schema = await this.schema();
    const tables: { name: string; count: number }[] = [];
    for (const e of schema) {
      if (e.type !== 'table') continue;
      const row = await this.deps.db.prepare(`SELECT COUNT(*) AS n FROM ${quoteIdent(e.name)}`).first<{ n: number }>();
      tables.push({ name: e.name, count: row?.n ?? 0 });
    }
    const rooms = (await this.deps.db.prepare('SELECT id, status FROM rooms ORDER BY created_at').all<{ id: string; status: string }>()).results;
    return json({ schema, tables, rooms });
  }

  private async table(url: URL): Promise<Response> {
    const name = url.searchParams.get('name') ?? '';
    const offset = Math.max(0, Math.floor(Number(url.searchParams.get('offset') ?? 0)) || 0);
    const limit = Math.min(MAX_PAGE, Math.max(1, Math.floor(Number(url.searchParams.get('limit') ?? 1000)) || 1000));
    const known = (await this.schema()).some((e) => e.type === 'table' && e.name === name);
    if (!known) return json({ error: 'not_found', message: 'Tabel tidak dikenal.' }, 404);
    const rows = (await this.deps.db.prepare(`SELECT * FROM ${quoteIdent(name)} ORDER BY rowid LIMIT ?1 OFFSET ?2`).bind(limit, offset).all<Record<string, unknown>>()).results;
    return json({ ...toTableDump(rows), done: rows.length < limit });
  }
}
