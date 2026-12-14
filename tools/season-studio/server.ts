/**
 * Plugin dev server untuk STUDIO TEMA SEASON (`npm run editor`, buka /tools/season-studio/).
 * Hanya aktif di server pengembangan di komputermu; tidak ikut build game.
 *
 *   GET  /__season-studio/data   tema season, rencana hadiah, hadiah dasar, ukuran lembar sprite
 *   POST /__season-studio/theme  simpan tema (+ gambar ke public/season/<id>/) dan pasang ke season
 *   POST /__season-studio/plan   simpan judul & hadiah khusus satu season
 *
 * Sebelum menulis, file lama disalin ke tools/season-studio/backups/ (*.ts.bak, tidak ikut git).
 */
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { normalizePath, type Plugin, type ViteDevServer } from 'vite';
import { plansFile, themesFile } from './serialize.ts';

const API = '/__season-studio';
const THEME_ID = /^[a-z0-9_]{3,40}$/;
const SHEETS = ['characters', 'buildings', 'props'] as const;
const IMAGE_RE = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/;

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > 40_000_000) throw new HttpError(413, 'Gambar terlalu besar (total maks. 40 MB).');
    chunks.push(chunk as Buffer);
  }
  try {
    const v = JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
    if (typeof v !== 'object' || v === null) throw new Error();
    return v as Record<string, unknown>;
  } catch {
    throw new HttpError(400, 'Body bukan JSON yang valid');
  }
}

/** Lebar & tinggi PNG dari header (tanpa pustaka gambar). */
export function pngSize(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47 || buf.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

const stamp = (): string => new Date().toISOString().replace(/[:.]/g, '-');

export function seasonStudioApi(): Plugin {
  let root = process.cwd();
  /** File yang baru ditulis studio: tidak memicu muat ulang semua halaman (studio memuat ulang game-nya sendiri). */
  const ownWrites = new Map<string, number>();
  const write = async (file: string, content: string | Buffer): Promise<void> => {
    ownWrites.set(normalizePath(file), Date.now());
    await writeFile(file, content);
  };
  return {
    name: 'season-studio-api',
    apply: 'serve',
    configResolved(config) {
      root = config.root;
    },
    hotUpdate: {
      order: 'post',
      handler({ file, modules }) {
        const at = ownWrites.get(normalizePath(file));
        if (at === undefined || Date.now() - at > 5000) return;
        for (const mod of modules) this.environment.moduleGraph.invalidateModule(mod);
        return [];
      },
    },
    configureServer(server: ViteDevServer) {
      const themesPath = join(root, 'src/config/seasonThemes.ts');
      const plansPath = join(root, 'src/config/monthlySeasons.ts');
      const backupDir = join(root, 'tools/season-studio/backups');
      const atlasDir = join(root, 'src/assets/atlas');

      const backup = async (file: string, name: string): Promise<void> => {
        if (!existsSync(file)) return;
        await mkdir(backupDir, { recursive: true });
        await copyFile(file, join(backupDir, `${name}-${stamp()}.ts.bak`));
      };
      const fresh = async <T>(path: string): Promise<T> => {
        const mod = server.moduleGraph.getModuleById(path);
        if (mod) server.moduleGraph.invalidateModule(mod);
        return (await server.ssrLoadModule(path)) as T;
      };
      const loadThemes = async (): Promise<Record<string, unknown>[]> =>
        [...((await fresh<{ SEASON_THEMES: readonly Record<string, unknown>[] }>('/src/config/seasonThemes.ts')).SEASON_THEMES)].map((t) => JSON.parse(JSON.stringify(t)) as Record<string, unknown>);
      const loadPlans = async (): Promise<Record<string, unknown>> =>
        JSON.parse(JSON.stringify((await fresh<{ SEASON_PLANS: Record<string, unknown> }>('/src/config/monthlySeasons.ts')).SEASON_PLANS)) as Record<string, unknown>;
      const sheetSizes = async (): Promise<Record<string, { width: number; height: number }>> => {
        const out: Record<string, { width: number; height: number }> = {};
        for (const s of SHEETS) {
          const size = pngSize(await readFile(join(atlasDir, `${s}.png`)));
          if (size) out[s] = size;
        }
        return out;
      };

      /** Simpan data URL gambar ke public/season/<id>/<nama>.<ext>; path lama dibiarkan. */
      const saveImage = async (id: string, name: string, value: unknown, need?: { width: number; height: number }): Promise<string | undefined> => {
        if (typeof value !== 'string' || !value) return undefined;
        const m = IMAGE_RE.exec(value);
        if (!m) {
          if (!/^season\/[a-z0-9_]+\/[a-z0-9_-]+\.(png|jpg|webp)$/.test(value)) throw new HttpError(400, `Gambar ${name}: path tidak valid (${value.slice(0, 60)})`);
          if (!existsSync(join(root, 'public', value))) throw new HttpError(400, `Gambar ${name}: file public/${value} tidak ada`);
          return value;
        }
        const ext = m[1] === 'jpeg' ? 'jpg' : m[1]!;
        const buf = Buffer.from(m[2]!, 'base64');
        if (need) {
          const size = ext === 'png' ? pngSize(buf) : null;
          if (!size) throw new HttpError(400, `Lembar ${name} harus PNG.`);
          if (size.width !== need.width || size.height !== need.height) throw new HttpError(400, `Lembar ${name} harus ${need.width}×${need.height} px (sama dengan lembar asli), sekarang ${size.width}×${size.height}.`);
        }
        const dir = join(root, 'public/season', id);
        await mkdir(dir, { recursive: true });
        await writeFile(join(dir, `${name}.${ext}`), buf);
        return `season/${id}/${name}.${ext}`;
      };

      server.middlewares.use(API, async (req, res) => {
        try {
          const url = req.url ?? '/';
          if (req.method === 'GET' && url.startsWith('/data')) {
            const base = await fresh<{ FREE_TRACK: unknown; PAID_TRACK: unknown; MONTHLY_SEASON: unknown }>('/src/config/monthlyPassConfig.ts');
            const premium = await readFile(join(root, 'src/config/premiumConfig.ts'), 'utf8');
            const itemBlock = /export const ITEM_IDS[^=]*=\s*\[([\s\S]*?)\]/.exec(premium)?.[1] ?? '';
            return send(res, 200, {
              themes: await loadThemes(),
              plans: await loadPlans(),
              base: { free: base.FREE_TRACK, paid: base.PAID_TRACK },
              season: base.MONTHLY_SEASON,
              items: [...itemBlock.matchAll(/'([a-z_]+)'/g)].map((x) => x[1]),
              sheets: await sheetSizes(),
            });
          }
          if (req.method === 'POST' && url.startsWith('/theme')) {
            const b = await readBody(req);
            const t = b.theme as Record<string, unknown> | undefined;
            const id = String(t?.id ?? '');
            if (!t || !THEME_ID.test(id)) throw new HttpError(400, 'ID tema hanya huruf kecil, angka, garis bawah (3–40 karakter).');
            const sizes = await sheetSizes();
            const out: Record<string, unknown> = { ...t };
            const panel = await saveImage(id, 'panel', t.panelImage);
            if (panel) out.panelImage = panel;
            else delete out.panelImage;
            const world = { ...((t.world as Record<string, unknown> | undefined) ?? {}) };
            const backdrop = await saveImage(id, 'backdrop', world.backdrop);
            if (backdrop) world.backdrop = backdrop;
            else delete world.backdrop;
            const sprites: Record<string, string> = {};
            for (const s of SHEETS) {
              const saved = await saveImage(id, s, (world.sprites as Record<string, unknown> | undefined)?.[s], sizes[s]);
              if (saved) sprites[s] = saved;
            }
            if (Object.keys(sprites).length) world.sprites = sprites;
            else delete world.sprites;
            if (Object.keys(world).length) out.world = world;
            else delete out.world;

            const themes = await loadThemes();
            const at = themes.findIndex((x) => x.id === id);
            if (at >= 0) themes[at] = out;
            else themes.push(out);
            await backup(themesPath, 'seasonThemes');
            await write(themesPath, themesFile(await readFile(themesPath, 'utf8'), themes));

            const assign = b.assign as { season?: unknown; track?: unknown; level?: unknown } | undefined;
            if (assign) {
              const season = Number(assign.season);
              const level = Number(assign.level);
              const track = assign.track === 'free' ? 'free' : 'paid';
              if (!Number.isInteger(season) || season < 1 || !Number.isInteger(level) || level < 1 || level > 60) throw new HttpError(400, 'Season/level tidak valid.');
              if (track === 'paid' && level === 50) throw new HttpError(400, 'Level 50 Paid adalah Lencana Juragan Bulanan. Pilih level lain.');
              const plans = await loadPlans();
              const plan = (plans[String(season)] as Record<string, Record<string, unknown>> | undefined) ?? { title: { id: `Season ${season}`, en: `Season ${season}` } };
              plan[track] = { ...(plan[track] ?? {}), [level]: { kind: 'theme', themeId: id } };
              plans[String(season)] = plan;
              await backup(plansPath, 'monthlySeasons');
              await write(plansPath, plansFile(await readFile(plansPath, 'utf8'), plans));
            }
            return send(res, 200, { ok: true, theme: out });
          }
          if (req.method === 'POST' && url.startsWith('/plan')) {
            const b = await readBody(req);
            const season = Number(b.season);
            if (!Number.isInteger(season) || season < 1) throw new HttpError(400, 'Nomor season tidak valid.');
            const plans = await loadPlans();
            if (b.plan === null) delete plans[String(season)];
            else if (typeof b.plan === 'object') plans[String(season)] = b.plan;
            else throw new HttpError(400, 'Rencana tidak valid.');
            await backup(plansPath, 'monthlySeasons');
            await write(plansPath, plansFile(await readFile(plansPath, 'utf8'), plans));
            return send(res, 200, { ok: true });
          }
          send(res, 404, { error: 'Tidak ditemukan' });
        } catch (e) {
          send(res, e instanceof HttpError ? e.status : 500, { error: e instanceof Error ? e.message : String(e) });
        }
      });
    },
  };
}
