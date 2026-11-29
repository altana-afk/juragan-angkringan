/**
 * Susun atlas tekstur dari lembar sprite induk.
 *
 *   src/assets/art/<grup>/<nama>.png + .json   (induk; boleh disunting di Aseprite)
 *        │  npm run assets:pack
 *        ▼
 *   src/assets/atlas/<grup>.png + .json         (dimuat game; jangan disunting tangan)
 *   docs/redesign/ASSET-GUIDE.md                (panduan aset, dibuat otomatis)
 *
 * Jalankan ulang setiap kali berkas induk berubah. `tests/assets.test.ts` gagal bila atlas basi.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { decodePng, encodePng, type RgbaImage } from './png.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const ART = join(ROOT, 'src', 'assets', 'art');
const OUT = join(ROOT, 'src', 'assets', 'atlas');
const MAX_WIDTH = 2048;
const PAD = 1;

interface Master {
  name: string;
  group: string;
  frameWidth: number;
  frameHeight: number;
  columns: number;
  density: number;
  frames: string[];
  usage?: string;
  palette?: string;
  anchor?: [number, number];
  anchors?: Record<string, [number, number]>;
  sprites?: Record<string, string>;
  spriteMeta?: Record<string, unknown>;
  animations?: Record<string, { frames: string[]; durations?: number[]; frameMs?: number; loop: boolean }>;
  terrain?: Record<string, string[]>;
  overlays?: Record<string, string>;
  sides?: Record<string, [string, string]>;
  soil?: string[];
}

interface Piece {
  name: string;
  img: RgbaImage;
  x: number;
  y: number;
  /** Geseran akibat pemotongan area kosong (untuk menyesuaikan jangkar). */
  offX: number;
  offY: number;
}

/** Potong area transparan di sekeliling frame. Frame kosong menyisakan 1×1. */
function trimImage(img: RgbaImage): { img: RgbaImage; x: number; y: number } {
  let x0 = img.width;
  let y0 = img.height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if ((img.data[(y * img.width + x) * 4 + 3] ?? 0) === 0) continue;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  }
  if (x1 < 0) return { img: crop(img, 0, 0, 1, 1), x: 0, y: 0 };
  return { img: crop(img, x0, y0, x1 - x0 + 1, y1 - y0 + 1), x: x0, y: y0 };
}

function crop(src: RgbaImage, x: number, y: number, w: number, h: number): RgbaImage {
  const data = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) data.set(src.data.subarray(((y + j) * src.width + x) * 4, ((y + j) * src.width + x + w) * 4), j * w * 4);
  return { width: w, height: h, data };
}

/** Shelf packing: urutkan dari yang tertinggi, isi baris demi baris. */
function pack(pieces: Piece[]): { width: number; height: number } {
  pieces.sort((a, b) => b.img.height - a.img.height || b.img.width - a.img.width || a.name.localeCompare(b.name));
  let x = 0;
  let y = 0;
  let rowH = 0;
  let width = 0;
  for (const p of pieces) {
    if (x + p.img.width + PAD > MAX_WIDTH) {
      x = 0;
      y += rowH + PAD;
      rowH = 0;
    }
    p.x = x;
    p.y = y;
    x += p.img.width + PAD;
    rowH = Math.max(rowH, p.img.height);
    width = Math.max(width, x);
  }
  return { width, height: y + rowH };
}

function main(): void {
  mkdirSync(OUT, { recursive: true });
  const guide: string[] = [];
  const groups = readdirSync(ART, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  for (const group of groups) {
    const dir = join(ART, group);
    const masters = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
    const hash = createHash('sha256');
    const pieces: Piece[] = [];
    const sprites: Record<string, unknown> = {};
    const animations: Record<string, unknown> = {};
    let terrain: Record<string, unknown> | undefined;
    for (const file of masters) {
      const jsonText = readFileSync(join(dir, file));
      const pngBytes = readFileSync(join(dir, file.replace(/\.json$/, '.png')));
      // Akhir baris dinormalkan: git di Windows bisa mengubah LF → CRLF tanpa mengubah isi.
      hash.update(file).update(jsonText.toString('utf8').replace(/\r\n/g, '\n')).update(pngBytes);
      const m = JSON.parse(jsonText.toString('utf8')) as Master;
      const img = decodePng(pngBytes);
      const local = (f: string): string => `${m.name}/${f}`;
      // Frame animasi tetap utuh (ukuran sama → tidak bergetar); frame diam & ubin tanah dipotong.
      const animated = new Set(Object.values(m.animations ?? {}).flatMap((a) => a.frames));
      const keepWhole = (f: string): boolean => animated.has(f) || !!m.terrain;
      const offsets = new Map<string, [number, number]>();
      m.frames.forEach((f, i) => {
        const cx = (i % m.columns) * m.frameWidth;
        const cy = Math.floor(i / m.columns) * m.frameHeight;
        const full = crop(img, cx, cy, m.frameWidth, m.frameHeight);
        const t = keepWhole(f) ? { img: full, x: 0, y: 0 } : trimImage(full);
        offsets.set(f, [t.x, t.y]);
        pieces.push({ name: local(f), img: t.img, x: 0, y: 0, offX: t.x, offY: t.y });
      });
      for (const [key, frame] of Object.entries(m.sprites ?? {})) {
        const anchor = m.anchors?.[frame] ?? m.anchor;
        if (!anchor) throw new Error(`${group}/${file}: sprite ${key} tanpa jangkar`);
        const [ox, oy] = offsets.get(frame) ?? [0, 0];
        sprites[key] = { frame: local(frame), anchor: [anchor[0] - ox, anchor[1] - oy], ...(m.spriteMeta?.[key] ? { meta: m.spriteMeta[key] } : {}) };
      }
      for (const [name, a] of Object.entries(m.animations ?? {})) animations[local(name)] = { ...a, frames: a.frames.map(local) };
      if (m.terrain) {
        terrain = {
          tiles: Object.fromEntries(Object.entries(m.terrain).map(([k, v]) => [k, v.map(local)])),
          overlays: Object.fromEntries(Object.entries(m.overlays ?? {}).map(([k, v]) => [k, local(v)])),
          sides: m.sides,
          soil: m.soil,
        };
      }
      guide.push(
        `| ${m.name} | ${group} | ${m.frameWidth}×${m.frameHeight} | ${m.frames.length} | ${m.anchors ? 'per sprite' : (m.anchor ?? []).join(', ')} | ${Object.keys(m.animations ?? {}).length} | ${Object.keys(m.sprites ?? {}).length} | ${m.palette ?? '-'} | ${m.usage ?? ''} | \`${relative(ROOT, join(dir, file.replace(/\.json$/, '.png'))).replaceAll('\\', '/')}\` |`,
      );
    }
    const size = pack(pieces);
    const data = new Uint8Array(size.width * size.height * 4);
    const frames: Record<string, [number, number, number, number]> = {};
    for (const p of pieces) {
      for (let j = 0; j < p.img.height; j++) data.set(p.img.data.subarray(j * p.img.width * 4, (j + 1) * p.img.width * 4), ((p.y + j) * size.width + p.x) * 4);
      frames[p.name] = [p.x, p.y, p.img.width, p.img.height];
    }
    const sortedFrames = Object.fromEntries(Object.entries(frames).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(join(OUT, `${group}.png`), encodePng({ width: size.width, height: size.height, data }));
    const doc = {
      version: 1,
      group,
      image: `${group}.png`,
      width: size.width,
      height: size.height,
      density: 2,
      palette: 'cozy-night',
      sourceHash: hash.digest('hex').slice(0, 16),
      frames: sortedFrames,
      sprites,
      animations,
      ...(terrain ? { terrain } : {}),
    };
    writeFileSync(join(OUT, `${group}.json`), `${JSON.stringify(doc)}\n`);
    console.log(`atlas ${group}: ${size.width}×${size.height}, ${pieces.length} frame, ${Object.keys(sprites).length} sprite, ${Object.keys(animations).length} animasi`);
  }
  writeGuide(guide);
}

function writeGuide(rows: string[]): void {
  const text = [
    '# Panduan Aset Pixel Art',
    '',
    'Dibuat otomatis oleh `npm run assets:pack`. Jangan disunting tangan; ubah metadata di `src/assets/art/<grup>/<nama>.json`.',
    '',
    '- **Density:** 2 (1 ubin = 64×32 piksel seni; tampil 32×16 di dunia game, skala ½).',
    '- **Palet:** `src/assets/palette/cozy-night.gpl` (buka di Aseprite: Palette → Load). Warna di luar palet ditolak test.',
    '- **Jangkar (pivot):** piksel seni dari kiri-atas frame; untuk karakter = titik kaki, untuk objek = sudut alas (ubin x, y).',
    '- **Alur:** sunting PNG induk di Aseprite → simpan → `npm run assets:pack` → `npm test`.',
    '- **Arah karakter:** se (depan) & ne (belakang) digambar; sw & nw = cermin.',
    '',
    '| Aset | Grup | Kanvas frame | Frame | Jangkar | Animasi | Kunci sprite | Palet | Penggunaan | Berkas |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
  mkdirSync(join(ROOT, 'docs', 'redesign'), { recursive: true });
  writeFileSync(join(ROOT, 'docs', 'redesign', 'ASSET-GUIDE.md'), text);
}

main();
