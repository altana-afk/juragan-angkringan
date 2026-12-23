/**
 * Billboard dekoratif: objek billboard, poster, integrasi peta & editor. Tanpa sistem iklan.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BILLBOARD_POSTER_KEYS, POSTER_DESIGNS, posterFor, posterKey } from '../src/world/billboard/posters';
import {
  BILLBOARD_KINDS,
  BILLBOARD_TYPE_IDS,
  billboardInfo,
  billboardTypeId,
  isBillboardType,
  sizesFor,
  surfaceSizes,
} from '../src/world/billboard/billboardTypes';
import { billboardPlacementIssues, depthOrderOk } from '../src/world/billboard/placement';
import { halveNearest, isAdSurface, shearedHeight, shearOffset, shearRgba } from '../src/world/billboard/shear';
import { validateAtlas } from '../src/graphics/assets/atlas';
import { createInitialState } from '../src/core/GameState';
import { MemoryStorage, SAVE_KEY, SAVE_VERSION, SaveSystem } from '../src/systems/SaveSystem';
import { activeObjects, parseMapData, type MapData, type MapObjectData } from '../src/world/MapData';
import { getMap, listMapIds } from '../src/world/maps';
import { objectTextureKey, objectType } from '../src/world/objectTypes';
import { duplicateSelection, placeBillboard, reshapeBillboard } from '../tools/map-editor/src/actions';
import { fromRaw, toRaw } from '../tools/map-editor/src/model';
import { EditorState } from '../tools/map-editor/src/state';

const ROOT = join(__dirname, '..');
const props = validateAtlas(JSON.parse(readFileSync(join(ROOT, 'src/assets/atlas/props.json'), 'utf8')));
const rawMap = (id: string): Record<string, unknown> => JSON.parse(readFileSync(join(ROOT, `src/data/maps/${id}.json`), 'utf8'));
const billboardsOf = (m: MapData): MapObjectData[] => m.objects.filter((o) => isBillboardType(o.type));

describe('jenis billboard', () => {
  it('empat jenis, masing-masing dua arah, terdaftar sebagai objek peta', () => {
    expect(BILLBOARD_KINDS).toEqual(['small', 'large', 'digital', 'wall']);
    expect(BILLBOARD_TYPE_IDS).toHaveLength(12);
    for (const t of BILLBOARD_TYPE_IDS) {
      const def = objectType(t);
      expect(def.blocking).toBe(true);
      expect(def.depthMode).toBe('center');
    }
  });

  it('arah x dan y saling bertukar alas & arah hadap', () => {
    for (const kind of BILLBOARD_KINDS) {
      for (const size of sizesFor(kind)) {
        const x = objectType(billboardTypeId(kind, size, 'x')!);
        const y = objectType(billboardTypeId(kind, size, 'y')!);
        expect([y.footprint.w, y.footprint.d]).toEqual([x.footprint.d, x.footprint.w]);
        expect(billboardInfo(x.id).facing).toBe('sw');
        expect(billboardInfo(y.id).facing).toBe('se');
      }
    }
    expect(billboardTypeId('small', 'lebar', 'x')).toBeNull();
    expect(sizesFor('large')).toEqual(['standar', 'lebar']);
    expect(sizesFor('wall')).toEqual(['standar', 'panjang']);
  });

  it('setiap sprite billboard di atlas punya area poster yang ukurannya sama dengan jenisnya', () => {
    for (const t of BILLBOARD_TYPE_IDS) {
      const info = billboardInfo(t);
      for (const v of objectType(t).variants) {
        const s = props.sprites[objectTextureKey(t, v)];
        expect(s, `${t} ${v}`).toBeTruthy();
        const surface = s?.meta?.adSurface;
        expect(isAdSurface(surface)).toBe(true);
        expect([surface?.w, surface?.h]).toEqual([info.surface.w, info.surface.h]);
        expect(surface?.skew).toBe(info.axis === 'x' ? 'down' : 'up');
      }
    }
  });
});

describe('billboard di JSON peta', () => {
  it('billboard dibaca sebagai objek biasa tanpa blok "ad"', () => {
    const base = rawMap('main-street');
    const objs = base.objects as Record<string, unknown>[];
    const ok = parseMapData({ ...base, objects: [...objs, { type: 'billboard_small_x', x: 1, y: 22, id: 'bb-uji-1' }] });
    const o = ok.objects.find((x) => x.id === 'bb-uji-1') as unknown as Record<string, unknown>;
    expect(o.type).toBe('billboard_small_x');
    expect('ad' in o).toBe(false);
    for (const id of listMapIds()) expect(JSON.stringify(rawMap(id)), id).not.toContain('"ad"');
  });
});

describe('geser poster (shear)', () => {
  it('pergeseran kolom 1 piksel per 2 kolom, arah turun / naik', () => {
    expect([0, 1, 2, 3, 4, 5].map((j) => shearOffset(j, 6, 'down'))).toEqual([0, 0, 1, 1, 2, 2]);
    expect([0, 1, 2, 3, 4, 5].map((j) => shearOffset(j, 6, 'up'))).toEqual([2, 2, 1, 1, 0, 0]);
    expect(shearedHeight(48, 24)).toBe(24 + 23);
  });

  it('memindah piksel tanpa interpolasi (warna tetap sama persis)', () => {
    const w = 4;
    const h = 2;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) data.set([i * 10, 255 - i, 7, 255], i * 4);
    const out = shearRgba({ width: w, height: h, data }, 'down');
    expect([out.width, out.height]).toEqual([4, 3]);
    const px = (x: number, y: number): number[] => Array.from(out.data.slice((y * out.width + x) * 4, (y * out.width + x) * 4 + 4));
    expect(px(0, 0)).toEqual([0, 255, 7, 255]);
    expect(px(3, 1)).toEqual([30, 252, 7, 255]); // kolom 3 turun 1
    expect(px(3, 0)).toEqual([0, 0, 0, 0]);
    const colors = new Set<string>();
    for (let i = 0; i < out.data.length; i += 4) if (out.data[i + 3]) colors.add(Array.from(out.data.slice(i, i + 4)).join());
    expect(colors.size).toBe(w * h);
  });

  it('kualitas rendah: setengah ukuran, warna asli', () => {
    const data = new Uint8ClampedArray(4 * 4 * 4).fill(200);
    const half = halveNearest({ width: 4, height: 4, data });
    expect([half.width, half.height]).toEqual([2, 2]);
    expect(Array.from(half.data)).toEqual(new Array(16).fill(200));
  });
});

describe('poster', () => {
  it('semua poster ada di atlas dengan ukuran area poster yang benar', () => {
    expect(BILLBOARD_POSTER_KEYS).toHaveLength(surfaceSizes().length * POSTER_DESIGNS.length);
    for (const key of BILLBOARD_POSTER_KEYS) {
      const s = props.sprites[key];
      expect(s, key).toBeTruthy();
      const [, , w, h] = props.frames[s!.frame]!;
      expect(key).toBe(posterKey(w, h, key.split('_').slice(2).join('_')));
    }
  });

  it('desain poster tetap per id', () => {
    const s = { w: 48, h: 24 };
    expect(posterFor('bb-a-1', s)).toBe(posterFor('bb-a-1', s));
    const designs = new Set(Array.from({ length: 40 }, (_, i) => posterFor(`bb-a-${i}`, s)));
    expect(designs.size).toBeGreaterThan(1);
  });
});

describe('billboard di peta', () => {
  const maps = listMapIds().map(getMap);

  it('setiap lokasi punya billboard, jumlahnya tidak dipaksa sama', () => {
    const counts = maps.map((m) => billboardsOf(m).length);
    for (const [i, n] of counts.entries()) expect(n, maps[i]!.id).toBeGreaterThan(0);
    expect(new Set(counts).size).toBeGreaterThan(1);
  });

  it('id billboard unik di semua peta & memakai pola bb-', () => {
    const ids = maps.flatMap((m) => billboardsOf(m).map((o) => o.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^bb-[a-z0-9-]+$/);
  });

  it('tidak menghalangi jalur pelanggan, urutan gambar benar, jauh dari jalan & gerobak', () => {
    for (const m of maps) expect(billboardPlacementIssues(m), m.id).toEqual([]);
  });

  it('pemeriksa urutan gambar menangkap penempatan yang salah', () => {
    const m = getMap('main-street');
    // Billboard besar tepat di depan jalur "gang" (y 16,5): menghalangi jalur.
    const bad: MapObjectData = { id: 'bb-uji-1', type: 'billboard_large_x', x: 2, y: 16.3, variant: 'default' };
    const issues = billboardPlacementIssues({ ...m, objects: [...m.objects, bad] }).filter((i) => i.billboardId === 'bb-uji-1');
    expect(issues.some((i) => i.level === 'error')).toBe(true);
    // Karakter jauh di belakang ujung billboard panjang: urutan titik tengah salah â†’ terdeteksi.
    const wide: MapObjectData = { id: 'bb-uji-2', type: 'billboard_wide_x', x: 2, y: 10, variant: 'default' };
    expect(depthOrderOk(wide, { x: 6.7, y: 9.6 })).toBe(false);
    expect(depthOrderOk(wide, { x: 3, y: 9.6 })).toBe(true);
    expect(depthOrderOk(wide, { x: 6, y: 11 })).toBe(true);
    // Di depan ujung kiri: titik tengah billboard lebih "dekat" â†’ karakter tertutup padahal di depan.
    expect(depthOrderOk(wide, { x: 3, y: 11 })).toBe(false);
    expect(depthOrderOk(wide, { x: 20, y: 20 })).toBeNull();
  });

  it('billboard yang hanya muncul setelah upgrade ikut aturan upgrade', () => {
    const m = getMap('main-street');
    const extra: MapObjectData = { id: 'bb-uji-3', type: 'billboard_small_x', x: 1, y: 23, variant: 'default', requires: 'papan_nama' };
    const objs = [...m.objects, extra];
    expect(activeObjects(objs, []).some((o) => o.id === 'bb-uji-3')).toBe(false);
    expect(activeObjects(objs, ['papan_nama']).some((o) => o.id === 'bb-uji-3')).toBe(true);
  });
});

describe('save pemain tidak berubah', () => {
  it('versi save tetap & tidak ada data billboard di save', () => {
    // v16 = bagian premium (0.26.0), v18 = resep Food Lab; bukan billboard.
    expect(SAVE_VERSION).toBe(18);
    const storage = new MemoryStorage();
    new SaveSystem(storage).save(createInitialState());
    const text = storage.getItem(SAVE_KEY) ?? '';
    expect(text).not.toMatch(/billboard|adSlot|"ad"|bb-/i);
  });
});

describe('editor peta: billboard', () => {
  it('baca & tulis menjaga billboard apa adanya', () => {
    const raw = rawMap('kampus');
    const again = toRaw(fromRaw(raw));
    const bbs = (o: Record<string, unknown>): unknown[] => (o.objects as Record<string, unknown>[]).filter((x) => String(x.id ?? '').startsWith('bb-'));
    expect(bbs(again)).toEqual(bbs(raw));
  });

  it('memasang, menggandakan, dan mengubah bentuk billboard', () => {
    const state = new EditorState(fromRaw(rawMap('main-street')), 'main-street');
    state.bb = { kind: 'digital', size: 'standar', facing: 'se', variant: 'tembok' };
    const o = placeBillboard(state, { x: 2, y: 22 });
    expect(o?.type).toBe('billboard_digital_y');
    expect(o?.id).toMatch(/^bb-main-street-\d+$/);
    expect(o && 'ad' in o).toBe(false);
    expect(new Set(state.map.objects.map((x) => x.id).filter(Boolean)).size).toBe(state.map.objects.filter((x) => x.id).length);

    expect(duplicateSelection(state)).toBe(1);
    const copy = state.map.objects.at(-1)!;
    expect(copy.id).not.toBe(o!.id);

    reshapeBillboard(state, o!, { kind: 'large', size: 'lebar' });
    expect(o!.type).toBe('billboard_wide_y');
    expect(() => parseMapData(toRaw(state.map))).not.toThrow();
  });

});
