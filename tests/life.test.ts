import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildNavGrid, NAV_CELL, occludedFraction, stallPoints } from '../src/systems/life/NavGrid';
import { cookStyle, PRIORITY, VendorBrain } from '../src/systems/life/VendorBrain';
import { PetBrain, petWeights } from '../src/systems/life/PetBrain';
import { vendorStations } from '../src/systems/life/stations';
import { activeObjects, parseMapData } from '../src/world/MapData';
import { getMap, listMapIds } from '../src/world/maps';
import { TERRAINS } from '../src/world/terrain';
import { SeededRandom } from '../src/utils/random';
import type { Point } from '../src/iso/IsoMath';

const STALL_UPGRADES = ['kompor_tambahan', 'wajan_besar', 'peralatan_minuman', 'lemari_pendingin', 'kulkas', 'rak_penyimpanan', 'rak_dinding', 'kursi_tunggu', 'bangku_tambahan', 'tikar_kedua'];
const playable = listMapIds().map(getMap).filter((m) => m.customers);

function setup(mapId = 'main-street', owned: string[] = []) {
  const map = getMap(mapId);
  const nav = buildNavGrid(map, owned);
  const stations = vendorStations(nav, activeObjects(map.objects, owned));
  return { map, nav, stations };
}

function run(brain: VendorBrain, seconds: number, busy = false, clock = 20 * 60, step = 0.05): void {
  for (let t = 0; t < seconds; t += step) brain.update(step, { busy, clock });
}

describe('NavGrid: zona penjual & kucing', () => {
  it.each(playable.map((m) => [m.id, m] as const))('%s: zona ada, penjual mulai di zona staf', (_id, map) => {
    for (const owned of [[], STALL_UPGRADES]) {
      const nav = buildNavGrid(map, owned);
      expect(nav.zoneSize('staff')).toBeGreaterThan(20);
      expect(nav.zoneSize('pet')).toBeGreaterThan(nav.zoneSize('staff'));
      expect(nav.inZone(nav.cellAt(nav.nearest(nav.home, 'staff') as Point), 'staff')).toBe(true);
    }
  });

  it.each(playable.map((m) => [m.id, m] as const))('%s: zona staf menjauhi kursi, antrean & jalan', (_id, map) => {
    const nav = buildNavGrid(map, STALL_UPGRADES);
    const c = map.customers!;
    const spots = [...c.queue, c.lotEntry, ...c.seats];
    for (const cell of nav.zoneCells('staff')) {
      const p = nav.center(cell);
      for (const s of spots) expect(Math.hypot(p.x - s.x, p.y - s.y)).toBeGreaterThanOrEqual(0.3);
      const t = map.terrain[Math.floor(p.y)]?.[Math.floor(p.x)];
      expect(t && TERRAINS[t].road).toBe(false);
    }
  });

  it('objek upgrade menghalangi & mengecilkan zona', () => {
    const map = getMap('main-street');
    const bare = buildNavGrid(map, []);
    const full = buildNavGrid(map, STALL_UPGRADES);
    expect(full.zoneSize('staff')).toBeLessThan(bare.zoneSize('staff'));
    const stove = map.objects.find((o) => o.type === 'stove')!;
    expect(full.blocked[full.cellAt({ x: stove.x + 0.3, y: stove.y + 0.4 })]).toBe(1);
  });

  it('A*: jalur tetap di zona, tiap ruas lurus bebas halangan, berakhir di tujuan', () => {
    const rng = new SeededRandom('jalur');
    for (const map of playable) {
      const nav = buildNavGrid(map, STALL_UPGRADES);
      for (let i = 0; i < 25; i++) {
        const a = nav.randomPoint('pet', rng) as Point;
        const b = nav.randomPoint('pet', rng) as Point;
        const path = nav.findPath(a, b, 'pet');
        expect(path, `${map.id} ${JSON.stringify(a)}→${JSON.stringify(b)}`).not.toBeNull();
        let prev = nav.cellAt(a);
        for (const p of path!) {
          const cell = nav.cellAt(p);
          expect(nav.inZone(cell, 'pet')).toBe(true);
          expect(nav.clearLine(prev, cell, 'pet')).toBe(true);
          prev = cell;
        }
        expect(Math.hypot(path!.at(-1)!.x - b.x, path!.at(-1)!.y - b.y)).toBeLessThan(NAV_CELL);
      }
    }
  });

  it('titik di luar zona dibawa ke titik zona terdekat', () => {
    const { nav } = setup();
    const path = nav.findPath(nav.home, { x: 1, y: 1 }, 'staff');
    expect(path).not.toBeNull();
    expect(nav.inZone(nav.cellAt(path!.at(-1)!), 'staff')).toBe(true);
  });

  it('zona dari JSON peta (kotak) dipakai bila ada', () => {
    const raw = JSON.parse(readFileSync(join(__dirname, '..', 'src', 'data', 'maps', 'main-street.json'), 'utf8'));
    const { home } = stallPoints(getMap('main-street'));
    raw.zones = { staff: [{ x: Math.floor(home.x), y: Math.floor(home.y) - 1, w: 2, h: 1 }] };
    const nav = buildNavGrid(parseMapData(raw));
    for (const c of nav.zoneCells('staff')) {
      const p = nav.center(c);
      expect(p.x).toBeGreaterThanOrEqual(Math.floor(home.x));
      expect(p.x).toBeLessThan(Math.floor(home.x) + 2);
    }
    raw.zones = { staff: [{ x: 1, y: 1, w: 0, h: 2 }] };
    expect(() => parseMapData(raw)).toThrow(/positif/);
  });

  it('sel yang tertutup objek di depannya dibuang dari zona staf', () => {
    const { nav } = setup();
    const p = nav.home;
    const wall = { x0: -1e6, y0: -1e6, x1: 1e6, y1: 1e6, depth: p.x + p.y + 5 };
    expect(occludedFraction(p, [wall])).toBe(1);
    expect(occludedFraction(p, [{ ...wall, depth: p.x + p.y - 1 }])).toBe(0);
    const map = getMap('main-street');
    const hidden = buildNavGrid(map, [], {}, [{ ...wall, depth: 99 }]);
    // Bila hampir semua tertutup, zona tidak dikosongkan (tetap bisa bergerak).
    expect(hidden.zoneSize('staff')).toBe(buildNavGrid(map).zoneSize('staff'));
  });
});

describe('VendorBrain: prioritas & kosmetik', () => {
  it('memasak: berjalan ke titik kerja lalu memutar animasi sesuai kategori', () => {
    const { nav, stations } = setup('main-street', STALL_UPGRADES);
    const brain = new VendorBrain(nav, stations, new SeededRandom(1));
    brain.notifyCook([cookStyle('sate')], 10);
    const seen = new Set<string>();
    for (let t = 0; t < 12; t += 0.05) seen.add(brain.update(0.05, { busy: false, clock: 17 * 60 }).action);
    expect(seen.has('grill')).toBe(true);
    expect(cookStyle('gorengan')).toBe('fry');
    expect(cookStyle('makanan')).toBe('fry');
    expect(cookStyle('minuman')).toBe('pour');
  });

  it('melayani menyela memasak, lalu memasak dilanjutkan', () => {
    const { nav, stations } = setup('main-street', STALL_UPGRADES);
    const brain = new VendorBrain(nav, stations, new SeededRandom(2));
    brain.notifyCook(['fry'], 20);
    run(brain, 1.5);
    expect(brain.view.priority).toBe(PRIORITY.cook);
    brain.notifyOrder({ x: 9, y: 11.55 }, true);
    brain.update(0.05, { busy: true, clock: 20 * 60 });
    expect(brain.view.task).toBe('serve');
    const actions = new Set<string>();
    let resumed = false;
    for (let t = 0; t < 15; t += 0.05) {
      const v = brain.update(0.05, { busy: false, clock: 20 * 60 });
      actions.add(v.action);
      if (v.task.startsWith('cook') && actions.has('serve')) resumed = true;
    }
    expect(actions.has('pour')).toBe(true);
    expect(actions.has('serve')).toBe(true);
    expect(resumed).toBe(true);
  });

  it('mengobrol di atas segalanya; antrean layanan dibatasi', () => {
    const { nav, stations } = setup();
    const brain = new VendorBrain(nav, stations, new SeededRandom(3));
    for (let i = 0; i < 10; i++) brain.notifyOrder({ x: 9, y: 11.55 }, false);
    expect(brain.pendingServes).toBe(4);
    brain.notifyTalk({ x: 9.6, y: 11.55 }, 2);
    brain.update(0.05, { busy: true, clock: 20 * 60 });
    expect(brain.view.task).toBe('talk');
    expect(brain.view.priority).toBe(PRIORITY.talk);
  });

  it('saat ramai tidak jalan santai; selalu berada di zona staf', () => {
    for (const map of playable) {
      const nav = buildNavGrid(map, STALL_UPGRADES);
      const brain = new VendorBrain(nav, vendorStations(nav, activeObjects(map.objects, STALL_UPGRADES)), new SeededRandom(map.id));
      for (let t = 0; t < 60; t += 0.1) {
        const busy = t > 30;
        const v = brain.update(0.1, { busy, clock: 21 * 60 });
        if (busy && t > 33) expect(['wander', 'chore'].some((k) => v.task === k && v.action === 'walk')).toBe(false);
        expect(nav.inZone(nav.cellAt(v), 'staff'), `${map.id} t=${t.toFixed(1)}`).toBe(true);
      }
    }
  });

  it('sepi: lama-lama jalan santai / beres-beres (tidak diam terus)', () => {
    const { nav, stations } = setup();
    const brain = new VendorBrain(nav, stations, new SeededRandom(4));
    const tasks = new Set<string>();
    for (let t = 0; t < 120; t += 0.1) tasks.add(brain.update(0.1, { busy: false, clock: 19 * 60 }).task);
    expect([...tasks].filter((x) => x !== 'none').length).toBeGreaterThanOrEqual(2);
  });

  it('deterministik untuk seed yang sama', () => {
    const { nav, stations } = setup();
    const trace = (seed: number) => {
      const b = new VendorBrain(nav, stations, new SeededRandom(seed));
      const out: string[] = [];
      for (let t = 0; t < 40; t += 0.1) {
        const v = b.update(0.1, { busy: false, clock: 20 * 60 });
        out.push(`${v.x.toFixed(2)},${v.y.toFixed(2)},${v.action}`);
      }
      return out.join('|');
    };
    expect(trace(7)).toBe(trace(7));
  });
});

describe('PetBrain: Si Belang', () => {
  it('lewat jam 23 lebih sering tidur; awal malam lebih sering berjalan', () => {
    expect(petWeights(23 * 60 + 30).sleep).toBeGreaterThan(petWeights(18 * 60).sleep);
    expect(petWeights(18 * 60).wander).toBeGreaterThan(petWeights(23 * 60 + 30).wander);
  });

  it('kucing liar: lari ke titik itu lalu mendesis', () => {
    const { nav } = setup();
    const pet = new PetBrain(nav, new SeededRandom(5), { x: nav.cart.x - 1.4, y: nav.cart.y + 0.4 });
    const target = { x: nav.cart.x + 1, y: nav.cart.y + 1.5 };
    pet.alert(target);
    const seen: string[] = [];
    for (let t = 0; t < 4; t += 0.05) seen.push(pet.update(0.05, { clock: 20 * 60, vendor: nav.home, emptySeats: [] }).action);
    expect(seen).toContain('run');
    expect(seen).toContain('hiss');
    expect(seen.indexOf('run')).toBeLessThan(seen.indexOf('hiss'));
  });

  it('selalu di zona kucing & tidak duduk tepat di kursi kosong', () => {
    for (const map of playable) {
      const nav = buildNavGrid(map, STALL_UPGRADES);
      const pet = new PetBrain(nav, new SeededRandom(`kucing-${map.id}`));
      const seats = map.customers!.seats.filter((s) => !s.requires);
      for (let t = 0; t < 240; t += 0.1) {
        const v = pet.update(0.1, { clock: 20 * 60 + t, vendor: nav.home, emptySeats: seats });
        expect(nav.inZone(nav.cellAt(v), 'pet')).toBe(true);
        if (v.activity === 'seat' && v.action !== 'walk') for (const s of seats) expect(Math.hypot(v.x - s.x, v.y - s.y)).toBeGreaterThan(0.3);
      }
    }
  });
});

describe('Aset animasi M4', () => {
  const atlas = JSON.parse(readFileSync(join(__dirname, '..', 'src', 'assets', 'atlas', 'characters.json'), 'utf8')) as { animations: Record<string, { frames: string[] }> };
  it('penjual punya semua pose kerja di 2 arah gambar', () => {
    for (const a of ['serve', 'pour', 'fry', 'grill', 'wipe', 'stretch', 'talk']) {
      for (const d of ['se', 'ne']) expect(atlas.animations[`player/${a}_${d}`]?.frames.length, `${a}_${d}`).toBeGreaterThan(1);
    }
  });
  it('kucing punya animasi mendesis & meregang', () => {
    for (const cat of ['belang', 'liar']) for (const a of ['hiss', 'stretch', 'sit', 'walk', 'run', 'sleep', 'groom']) expect(atlas.animations[`cats/${cat}/${a}`], `${cat}/${a}`).toBeDefined();
  });
});

describe('Editor peta: zona', () => {
  it('kotak zona ikut tersimpan & dibaca ulang tanpa berubah', async () => {
    const { fromRaw, toRaw } = await import('../tools/map-editor/src/model');
    const raw = JSON.parse(readFileSync(join(__dirname, '..', 'src', 'data', 'maps', 'main-street.json'), 'utf8'));
    expect(toRaw(fromRaw(raw)).zones).toBeUndefined();
    raw.zones = { staff: [{ x: 10, y: 8.5, w: 2, h: 1.25 }], pet: [{ x: 5, y: 9, w: 6, h: 6 }] };
    const back = toRaw(fromRaw(raw));
    expect(back.zones).toEqual(raw.zones);
    expect(() => parseMapData(back)).not.toThrow();
  });
});
