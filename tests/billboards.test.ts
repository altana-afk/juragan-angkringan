/**
 * Milestone 1 — Billboard Advertising: objek billboard, konfigurasi iklan, integrasi peta & editor.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BILLBOARD_PLACEHOLDER_KEYS, PLACEHOLDER_DESIGNS, placeholderFor, placeholderKey, VACANT_DESIGN } from '../src/ads/AdFallback';
import { meetsVisibility, visibleRatio } from '../src/ads/AdVisibility';
import { AD_SLOTS, defaultAdConfig, parseAdSlots, parseBillboardAd, serializeAd } from '../src/ads/billboard/BillboardConfig';
import { BillboardManager, collectBillboards } from '../src/ads/billboard/BillboardManager';
import {
  BILLBOARD_KINDS,
  BILLBOARD_TYPE_IDS,
  billboardInfo,
  billboardTypeId,
  isBillboardType,
  sizesFor,
  surfaceSizes,
} from '../src/ads/billboard/billboardTypes';
import { billboardPlacementIssues, depthOrderOk } from '../src/ads/billboard/placement';
import { halveNearest, isAdSurface, shearedHeight, shearOffset, shearRgba } from '../src/ads/billboard/shear';
import { validateAtlas } from '../src/graphics/assets/atlas';
import { createInitialState } from '../src/core/GameState';
import { MemoryStorage, SAVE_KEY, SAVE_VERSION, SaveSystem } from '../src/systems/SaveSystem';
import { parseMapData, type MapData, type MapObjectData } from '../src/world/MapData';
import { getMap, listMapIds } from '../src/world/maps';
import { objectTextureKey, objectType } from '../src/world/objectTypes';
import { duplicateSelection, placeBillboard, reshapeBillboard } from '../tools/map-editor/src/actions';
import { fromRaw, toRaw } from '../tools/map-editor/src/model';
import { EditorState } from '../tools/map-editor/src/state';
import { collectBillboardIds, validateMap } from '../tools/map-editor/src/validate';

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

  it('setiap sprite billboard di atlas punya area iklan yang ukurannya sama dengan jenisnya', () => {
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

describe('konfigurasi iklan billboard', () => {
  it('katalog Ad Slot valid & punya slot untuk setiap rasio', () => {
    expect(AD_SLOTS.map((s) => s.aspect).sort()).toEqual(['16:9', '2:1', '3:1']);
    expect(() => parseAdSlots({ slots: [{ id: 'a', name: 'A', aspect: '4:3' }] })).toThrow(/aspect/);
    expect(() => parseAdSlots({ slots: [{ id: 'a', name: 'A', aspect: '2:1' }, { id: 'a', name: 'B', aspect: '2:1' }] })).toThrow(/ganda/);
  });

  it('nilai bawaan saat blok ad tidak ada', () => {
    expect(parseBillboardAd(undefined, '2:1', 'x')).toEqual(defaultAdConfig('2:1'));
    expect(defaultAdConfig('16:9').slot).toBe('layar-16x9');
  });

  it('menolak slot tak dikenal, rasio tidak cocok, dan nilai di luar batas', () => {
    expect(() => parseBillboardAd({ slot: 'tidak-ada' }, '2:1', 'bb')).toThrow(/tidak ada/);
    expect(() => parseBillboardAd({ slot: 'papan-3x1' }, '2:1', 'bb')).toThrow(/berasio 3:1/);
    expect(() => parseBillboardAd({ enabled: 'ya' }, '2:1', 'bb')).toThrow(/enabled/);
    expect(() => parseBillboardAd({ quality: 'ultra' }, '2:1', 'bb')).toThrow(/quality/);
    expect(() => parseBillboardAd({ visibility: { minRatio: 0 } }, '2:1', 'bb')).toThrow(/minRatio/);
    expect(() => parseBillboardAd({ visibility: { minRatio: 1.5 } }, '2:1', 'bb')).toThrow(/minRatio/);
    expect(() => parseBillboardAd({ url: 'https://contoh.invalid/iklan.js' }, '2:1', 'bb')).toThrow(/tidak dikenal/);
  });

  it('serialize → parse menghasilkan konfigurasi yang sama', () => {
    const c = parseBillboardAd({ slot: 'papan-3x1', enabled: false, quality: 'low', visibility: { minRatio: 0.7 } }, '3:1', 'bb');
    expect(parseBillboardAd(serializeAd(c), '3:1', 'bb')).toEqual(c);
  });

  it('parseMapData: billboard wajib ber-id "bb-", objek biasa tidak boleh punya ad', () => {
    const base = rawMap('main-street');
    const objs = base.objects as Record<string, unknown>[];
    const withObj = (o: Record<string, unknown>): Record<string, unknown> => ({ ...base, objects: [...objs.filter((x) => !String(x.id ?? '').startsWith('bb-')), o] });
    expect(() => parseMapData(withObj({ type: 'billboard_small_x', x: 1, y: 22 }))).toThrow(/bb-/);
    expect(() => parseMapData(withObj({ type: 'tree', x: 1, y: 22, ad: {} }))).toThrow(/bukan billboard/);
    expect(() => parseMapData(withObj({ type: 'billboard_small_x', x: 1, y: 22, id: 'bb-uji-1', ad: { slot: 'layar-16x9' } }))).toThrow(/rasio|berasio/);
    const ok = parseMapData(withObj({ type: 'billboard_small_x', x: 1, y: 22, id: 'bb-uji-1' }));
    expect(ok.objects.find((o) => o.id === 'bb-uji-1')?.ad).toEqual(defaultAdConfig('2:1'));
  });
});

describe('geser area iklan (shear)', () => {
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

describe('placeholder & fallback', () => {
  it('semua placeholder ada di atlas dengan ukuran area iklan yang benar', () => {
    expect(BILLBOARD_PLACEHOLDER_KEYS).toHaveLength(surfaceSizes().length * (PLACEHOLDER_DESIGNS.length + 1));
    for (const key of BILLBOARD_PLACEHOLDER_KEYS) {
      const s = props.sprites[key];
      expect(s, key).toBeTruthy();
      const [, , w, h] = props.frames[s!.frame]!;
      expect(key).toBe(placeholderKey(w, h, key.split('_').slice(2).join('_')));
    }
  });

  it('billboard nonaktif = DISEWAKAN; aktif = desain tetap per id', () => {
    const s = { w: 48, h: 24 };
    expect(placeholderFor('bb-a-1', s, false)).toBe(placeholderKey(48, 24, VACANT_DESIGN));
    expect(placeholderFor('bb-a-1', s, true)).toBe(placeholderFor('bb-a-1', s, true));
    expect(placeholderFor('bb-a-1', s, true)).not.toContain(VACANT_DESIGN);
  });
});

describe('keterlihatan', () => {
  it('porsi kotak di dalam layar', () => {
    const view = { x: 0, y: 0, width: 100, height: 100 };
    expect(visibleRatio({ x: 10, y: 10, width: 20, height: 20 }, view)).toBe(1);
    expect(visibleRatio({ x: 90, y: 0, width: 20, height: 10 }, view)).toBe(0.5);
    expect(visibleRatio({ x: 200, y: 0, width: 20, height: 10 }, view)).toBe(0);
    expect(meetsVisibility(0.5, 0.5)).toBe(true);
    expect(meetsVisibility(0.49, 0.5)).toBe(false);
    expect(meetsVisibility(0, 0.1)).toBe(false);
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
    const bad: MapObjectData = { id: 'bb-uji-1', type: 'billboard_large_x', x: 2, y: 16.3, variant: 'default', ad: defaultAdConfig('2:1') };
    const issues = billboardPlacementIssues({ ...m, objects: [...m.objects, bad] }).filter((i) => i.billboardId === 'bb-uji-1');
    expect(issues.some((i) => i.level === 'error')).toBe(true);
    // Karakter jauh di belakang ujung billboard panjang: urutan titik tengah salah → terdeteksi.
    const wide: MapObjectData = { id: 'bb-uji-2', type: 'billboard_wide_x', x: 2, y: 10, variant: 'default', ad: defaultAdConfig('3:1') };
    expect(depthOrderOk(wide, { x: 6.7, y: 9.6 })).toBe(false);
    expect(depthOrderOk(wide, { x: 3, y: 9.6 })).toBe(true);
    expect(depthOrderOk(wide, { x: 6, y: 11 })).toBe(true);
    // Di depan ujung kiri: titik tengah billboard lebih "dekat" → karakter tertutup padahal di depan.
    expect(depthOrderOk(wide, { x: 3, y: 11 })).toBe(false);
    expect(depthOrderOk(wide, { x: 20, y: 20 })).toBeNull();
  });

  it('BillboardManager membaca billboard aktif & kualitas', () => {
    const m = getMap('kampus');
    const mgr = new BillboardManager(m);
    expect(mgr.list().length).toBe(billboardsOf(m).length);
    const r = mgr.list()[0]!;
    expect(r.mapId).toBe('kampus');
    expect(r.z).toBe(0);
    expect(r.availability).toBe('placeholder');
    expect(mgr.effectiveQuality(r.id, false)).toBe('full');
    expect(mgr.effectiveQuality(r.id, true)).toBe('low');
    mgr.setVisibleRatio(r.id, 0.6);
    expect(mgr.isVisible(r.id)).toBe(true);
    mgr.setVisibleRatio(r.id, 0.2);
    expect(mgr.isVisible(r.id)).toBe(false);
    expect(mgr.get('bb-tidak-ada')).toBeNull();
  });

  it('billboard yang hanya muncul setelah upgrade ikut aturan upgrade', () => {
    const m = getMap('main-street');
    const extra: MapObjectData = { id: 'bb-uji-3', type: 'billboard_small_x', x: 1, y: 23, variant: 'default', requires: 'papan_nama', ad: { ...defaultAdConfig('2:1'), enabled: false } };
    const withUp = { ...m, objects: [...m.objects, extra] };
    expect(collectBillboards(withUp).some((r) => r.id === 'bb-uji-3')).toBe(false);
    const rec = collectBillboards(withUp, ['papan_nama']).find((r) => r.id === 'bb-uji-3');
    expect(rec?.availability).toBe('disabled');
    expect(rec?.placeholder).toContain(VACANT_DESIGN);
  });
});

describe('save pemain tidak berubah', () => {
  it('versi save tetap & tidak ada data iklan di save', () => {
    expect(SAVE_VERSION).toBe(14);
    const storage = new MemoryStorage();
    new SaveSystem(storage).save(createInitialState());
    const text = storage.getItem(SAVE_KEY) ?? '';
    expect(text).not.toMatch(/billboard|adSlot|"ad"|bb-/i);
  });
});

describe('editor peta: billboard', () => {
  it('baca & tulis menjaga konfigurasi iklan', () => {
    const raw = rawMap('kampus');
    const again = toRaw(fromRaw(raw));
    const bbs = (o: Record<string, unknown>): unknown[] => (o.objects as Record<string, unknown>[]).filter((x) => String(x.id ?? '').startsWith('bb-'));
    expect(bbs(again)).toEqual(bbs(raw));
  });

  it('memasang, menggandakan, dan mengubah bentuk billboard', () => {
    const state = new EditorState(fromRaw(rawMap('main-street')), 'main-street');
    state.bb = { kind: 'digital', size: 'standar', facing: 'se', variant: 'tembok', slot: '', enabled: false, quality: 'low' };
    const o = placeBillboard(state, { x: 2, y: 22 });
    expect(o?.type).toBe('billboard_digital_y');
    expect(o?.id).toMatch(/^bb-main-street-\d+$/);
    expect(o?.ad).toEqual({ slot: 'layar-16x9', enabled: false, quality: 'low', visibility: { minRatio: 0.5 } });
    expect(new Set(state.map.objects.map((x) => x.id).filter(Boolean)).size).toBe(state.map.objects.filter((x) => x.id).length);

    expect(duplicateSelection(state)).toBe(1);
    const copy = state.map.objects.at(-1)!;
    expect(copy.id).not.toBe(o!.id);
    expect(copy.ad).toEqual(o!.ad);
    copy.ad!.enabled = true;
    expect(o!.ad!.enabled).toBe(false); // salinan konfigurasi sendiri

    const msg = reshapeBillboard(state, o!, { kind: 'large', size: 'lebar' });
    expect(o!.type).toBe('billboard_wide_y');
    expect(o!.ad!.slot).toBe('papan-3x1');
    expect(msg).toMatch(/Ad Slot diganti/);
    expect(() => parseMapData(toRaw(state.map))).not.toThrow();
  });

  it('validasi menolak id billboard yang sudah dipakai peta lain', () => {
    const map = fromRaw(rawMap('kampus'));
    const others = collectBillboardIds(['main-street'].map((id) => ({ id, raw: rawMap(id) })));
    const dup = map.objects.find((o) => o.id?.startsWith('bb-'))!;
    dup.id = 'bb-main-street-1';
    const issues = validateMap(map, { upgrades: new Map(), layoutUpgrades: new Set(), otherBillboardIds: others });
    expect(issues.some((i) => i.level === 'error' && i.message.includes('bb-main-street-1'))).toBe(true);
  });
});
