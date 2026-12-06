import { mpBuildingKeys } from '../src/multiplayer/client/buildingArt';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decodePng, encodePng } from '../tools/assets/png';
import { validateAtlas, frameDurations, type AtlasDoc } from '../src/graphics/assets/atlas';
import { bakeGroundHd, GROUND_DENSITY } from '../src/graphics/art/groundHd';
import { ART_JOBS } from '../src/graphics/art/catalog';
import { CHALLENGE_LOOKS } from '../src/graphics/art/customers';
import { CUSTOMER_TYPES } from '../src/data/customers';
import { NAMED_CUSTOMERS } from '../src/data/story';
import { ALLIES } from '../src/data/challenges';
import { getMap, listMapIds } from '../src/world/maps';
import { listObjectTypeIds, objectTextureKey, objectType } from '../src/world/objectTypes';
import { SEATING_EXTRA_KEYS } from '../src/world/seating';
import { BILLBOARD_POSTER_KEYS } from '../src/world/billboard/posters';
import { TERRAINS } from '../src/world/terrain';
import paletteJson from '../src/assets/palette/cozy-night.json';

const ROOT = join(__dirname, '..');
const ATLAS_DIR = join(ROOT, 'src', 'assets', 'atlas');
const ART_DIR = join(ROOT, 'src', 'assets', 'art');

const groups = readdirSync(ATLAS_DIR).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
const atlas = (g: string): AtlasDoc => validateAtlas(JSON.parse(readFileSync(join(ATLAS_DIR, `${g}.json`), 'utf8')));
const image = (g: string) => decodePng(readFileSync(join(ATLAS_DIR, `${g}.png`)));

const PALETTE = new Set((paletteJson as { colors: { hex: string }[] }).colors.map((c) => c.hex.toLowerCase()));
const INK = (paletteJson as { colors: { name: string; hex: string }[] }).colors.find((c) => c.name === 'ink')?.hex.toLowerCase();
const hex = (r: number, g: number, b: number): string => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

describe('codec PNG', () => {
  it('encode → decode menghasilkan piksel yang sama', () => {
    const data = new Uint8Array(5 * 3 * 4).map((_, i) => (i * 37) % 256);
    const back = decodePng(encodePng({ width: 5, height: 3, data }));
    expect(back.width).toBe(5);
    expect(back.height).toBe(3);
    expect(Array.from(back.data)).toEqual(Array.from(data));
  });
});

describe('atlas pixel art', () => {
  it('semua grup atlas ada', () => {
    expect(groups.sort()).toEqual(['buildings', 'characters', 'fx', 'mpworld', 'props', 'terrain', 'vehicles']);
  });

  it.each(groups)('atlas %s valid dan ukurannya cocok dengan PNG', (g) => {
    const doc = atlas(g);
    const img = image(g);
    expect(img.width).toBe(doc.width);
    expect(img.height).toBe(doc.height);
    expect(doc.density).toBe(2);
    for (const a of Object.values(doc.animations)) expect(frameDurations(a).every((d) => d > 0)).toBe(true);
  });

  it.each(groups)('atlas %s hanya memakai warna palet master (tanpa anti-aliasing / blur)', (g) => {
    const img = image(g);
    const bad = new Set<string>();
    for (let i = 0; i < img.width * img.height; i++) {
      const [r, gg, b, a] = [img.data[i * 4], img.data[i * 4 + 1], img.data[i * 4 + 2], img.data[i * 4 + 3]] as number[];
      if (a === 0) continue;
      const c = hex(r as number, gg as number, b as number);
      if (a === 255 && PALETTE.has(c)) continue;
      if (a === (paletteJson as { shadowAlpha: number }).shadowAlpha && c === INK) continue;
      bad.add(`${c}/${a}`);
    }
    expect([...bad].slice(0, 10)).toEqual([]);
  });

  it.each(groups)('atlas %s tidak basi (sama dengan berkas induk di src/assets/art)', (g) => {
    const dir = join(ART_DIR, g);
    const hash = createHash('sha256');
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
      hash.update(file).update(readFileSync(join(dir, file), 'utf8').replace(/\r\n/g, '\n')).update(readFileSync(join(dir, file.replace(/\.json$/, '.png'))));
    }
    expect(atlas(g).sourceHash, 'Jalankan `npm run assets:pack` setelah mengubah berkas induk').toBe(hash.digest('hex').slice(0, 16));
  });

  const legacyKeys = new Set(ART_JOBS.flatMap((j) => j.build().map((e) => e.key)));
  const typeKeys = new Set([
    ...listObjectTypeIds().flatMap((id) => objectType(id).variants.map((v) => objectTextureKey(id, v))),
    ...SEATING_EXTRA_KEYS,
    // Bangunan produksi dunia Multiplayer (dipakai MpWorldScene).
    ...mpBuildingKeys(),
    // Poster dekoratif billboard (dipakai BillboardDecor, bukan objek peta).
    ...BILLBOARD_POSTER_KEYS,
  ]);
  const atlasKeys = new Set(groups.flatMap((g) => Object.keys(atlas(g).sprites)));

  it('setiap kunci sprite atlas dipakai game (aset lama yang diganti atau jenis objek terdaftar)', () => {
    for (const key of atlasKeys) expect(legacyKeys.has(key) || typeKeys.has(key), key).toBe(true);
  });

  it('setiap objek di setiap peta punya gambar (atlas atau cadangan lama)', () => {
    for (const id of listMapIds()) {
      for (const o of getMap(id).objects) {
        if (o.type === 'seller' || o.type.startsWith('c_')) continue;
        const key = objectTextureKey(o.type, o.variant);
        expect(atlasKeys.has(key) || legacyKeys.has(key), `${id}: ${key}`).toBe(true);
      }
    }
  });

  it('semua aset lama sudah diganti pixel art baru (kecuali tekstur bantu cahaya)', () => {
    // fx_light & fx_glow = peta gradasi cahaya (bukan gambar), fx_pixel = 1 titik putih untuk isian & kilau.
    const left = [...legacyKeys].filter((k) => !atlasKeys.has(k));
    expect(left.sort()).toEqual(['fx_glow', 'fx_light', 'fx_pixel']);
  });

  it('semua tipe pelanggan, tokoh cerita, kenalan, dan tamu tantangan punya animasi 4 arah', () => {
    const anims = atlas('characters').animations;
    const prefixes = [
      ...CUSTOMER_TYPES.flatMap((t) => t.palettes.map((_, i) => `customers/${t.id}_${i}/`)),
      ...[...NAMED_CUSTOMERS, ...ALLIES].map((c) => `named/named_${c.id}/`),
      ...Object.entries(CHALLENGE_LOOKS).flatMap(([id, list]) => list.map((_, i) => `challenge/${id}_${i}/`)),
      'player/',
    ];
    for (const p of prefixes) for (const pose of ['idle', 'walk', 'sit']) for (const d of ['se', 'ne']) expect(anims[`${p}${pose}_${d}`], `${p}${pose}_${d}`).toBeTruthy();
    for (const cat of ['belang', 'liar']) for (const a of ['sit', 'walk', 'run', 'sleep', 'groom']) expect(anims[`cats/${cat}/${a}`]).toBeTruthy();
  });

  it('jangkar karakter di kaki: baris paling bawah frame yang terisi = jangkar', () => {
    const doc = atlas('characters');
    const img = image('characters');
    const s = doc.sprites.cust_mahasiswa_0_0;
    expect(s).toBeTruthy();
    const [x, y, w, h] = doc.frames[s?.frame as string] as readonly number[];
    let bottom = -1;
    for (let j = 0; j < (h as number); j++) for (let i = 0; i < (w as number); i++) if ((img.data[(((y as number) + j) * img.width + (x as number) + i) * 4 + 3] ?? 0) > 0) bottom = j;
    expect(bottom).toBe(s?.anchor[1]);
  });
});

describe('validasi atlas menolak data rusak', () => {
  const base = (): Record<string, unknown> => ({
    version: 1, group: 't', image: 't.png', width: 10, height: 10, density: 2, palette: 'cozy-night', sourceHash: 'x',
    frames: { a: [0, 0, 4, 4] }, sprites: { k: { frame: 'a', anchor: [2, 4] } }, animations: { an: { frames: ['a'], frameMs: 100, loop: true } },
  });
  it('frame keluar dari gambar', () => {
    expect(() => validateAtlas({ ...base(), frames: { a: [8, 8, 4, 4] } })).toThrow(/keluar/);
  });
  it('sprite menunjuk frame yang hilang', () => {
    expect(() => validateAtlas({ ...base(), sprites: { k: { frame: 'b', anchor: [0, 0] } } })).toThrow(/tidak ada/);
  });
  it('animasi memakai frame yang hilang', () => {
    expect(() => validateAtlas({ ...base(), animations: { an: { frames: ['zz'], frameMs: 100, loop: true } } })).toThrow(/tidak ada/);
  });
  it('jangkar bukan angka', () => {
    expect(() => validateAtlas({ ...base(), sprites: { k: { frame: 'a', anchor: [Number.NaN, 9] } } })).toThrow(/jangkar/);
  });
  it('jangkar di luar frame yang sudah dipotong tetap sah', () => {
    expect(() => validateAtlas({ ...base(), sprites: { k: { frame: 'a', anchor: [2, 9] } } })).not.toThrow();
  });
  it('density selain 2', () => {
    expect(() => validateAtlas({ ...base(), density: 1 })).toThrow(/density/);
  });
});

describe('lantai peta pixel art (density 2)', () => {
  const doc = atlas('terrain');
  const img = image('terrain');
  const sheet = { width: img.width, data: img.data, frames: doc.frames, terrain: doc.terrain! };

  it('setiap jenis terrain punya ubin', () => {
    for (const id of Object.keys(TERRAINS)) expect(doc.terrain?.tiles[id]?.length, id).toBeGreaterThan(0);
  });

  it.each(listMapIds())('peta %s dipanggang tanpa lubang di tengah ubin', (id) => {
    const map = getMap(id);
    const ground = bakeGroundHd(map, sheet);
    expect(ground.canvas.width).toBe((map.width + map.height) * 16 * GROUND_DENSITY);
    for (let ty = 0; ty < map.height; ty++) {
      for (let tx = 0; tx < map.width; tx++) {
        const e = TERRAINS[map.terrain[ty]?.[tx] ?? 'grass'].elevation * GROUND_DENSITY;
        const cx = ground.originX + (tx - ty) * 32;
        const cy = ground.originY + (tx + ty) * 16 + 16 - e;
        expect(ground.canvas.getAlpha(cx, cy), `${id} ubin ${tx},${ty}`).toBe(255);
      }
    }
  });
});
