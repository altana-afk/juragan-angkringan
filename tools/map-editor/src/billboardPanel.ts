/**
 * Panel alat Billboard (I) dan kartu properti billboard terpilih: jenis, ukuran, arah, varian,
 * pratinjau, dan hasil pemeriksaan penempatan. Billboard hanya dekorasi (poster fiktif), bukan iklan.
 */
import {
  BILLBOARD_KINDS,
  billboardInfo,
  billboardTypeId,
  axisForFacing,
  sizesFor,
  type BillboardFacing,
  type BillboardKind,
  type BillboardSize,
} from '../../../src/world/billboard/billboardTypes';
import { billboardPlacementIssues } from '../../../src/world/billboard/placement';
import { parseMapData } from '../../../src/world/MapData';
import { objectType } from '../../../src/world/objectTypes';
import { currentBillboardType, currentBillboardVariant, deleteSelection, duplicateSelection, reshapeBillboard } from './actions';
import { billboardSurface, objectThumb, spriteFor } from './art';
import { field, fmt, h, select, textInput } from './dom';
import { toRaw, type EObject } from './model';
import type { EditorState } from './state';

export const KIND_LABELS: Record<BillboardKind, string> = {
  small: 'Billboard kecil',
  large: 'Billboard besar',
  digital: 'Billboard digital',
  wall: 'Poster dinding',
};
const KIND_HELP: Record<BillboardKind, string> = {
  small: 'Papan di dua kaki besi. Cocok di ujung gang atau pinggir taman.',
  large: 'Baliho di kaki baja dengan lampu sorot. Pasang di lapangan / tepi peta, jauh dari jalur pelanggan.',
  digital: 'Layar LED di satu tiang, berpendar di malam hari.',
  wall: '"Tembok" berdiri sendiri; "Tempel" dipasang rapat di depan dinding bangunan.',
};
const SIZE_LABELS: Record<BillboardSize, string> = { standar: 'Standar', lebar: 'Lebar (3:1)', panjang: 'Panjang (3:1)' };
const FACING_LABELS: Record<BillboardFacing, string> = { sw: '↙ Kiri-bawah', se: '↘ Kanan-bawah' };

type Out = (Node | null | undefined | false)[];
interface Hooks {
  status(msg: string, error?: boolean): void;
}

const seg = <T extends string>(label: string, items: readonly T[], value: T, labelOf: (v: T) => string, onPick: (v: T) => void): HTMLElement =>
  h(
    'div',
    { class: 'seg', role: 'group', 'aria-label': label },
    ...items.map((v) => h('button', { type: 'button', 'aria-pressed': String(v === value), onclick: () => onPick(v) }, labelOf(v))),
  );

/** Gambar billboard seperti di game (bingkai + poster), diperbesar 2× untuk pratinjau. */
export function billboardPreview(o: EObject, size = 2): HTMLCanvasElement {
  const sprite = spriteFor(o.type, o.variant);
  const c = h('canvas', { class: 'bb-preview', 'aria-label': `Pratinjau ${objectType(o.type).label}` });
  if (!sprite) return c;
  c.width = sprite.canvas.width * size;
  c.height = sprite.canvas.height * size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.imageSmoothingEnabled = false;
  ctx.scale(size, size);
  ctx.drawImage(sprite.canvas, 0, 0);
  const poster = billboardSurface(o);
  if (poster) ctx.drawImage(poster.canvas, sprite.anchorX + poster.dx, sprite.anchorY + poster.dy, poster.w, poster.h);
  return c;
}

// ======================================================================= alat Billboard

export function billboardToolPanel(state: EditorState): Out {
  const bb = state.bb;
  const type = currentBillboardType(state);
  const sizes = sizesFor(bb.kind);
  const variants = objectType(type).variants;
  const changed = (): void => state.emit('tool');
  const kinds = h(
    'div',
    { class: 'obj-grid', role: 'group', 'aria-label': 'Jenis billboard' },
    ...BILLBOARD_KINDS.map((k) => {
      const t = billboardTypeId(k, sizesFor(k)[0] as BillboardSize, axisForFacing(bb.facing));
      return h(
        'button',
        {
          type: 'button',
          class: 'obj-card',
          'aria-pressed': String(bb.kind === k),
          onclick: () => {
            bb.kind = k;
            if (!sizesFor(k).includes(bb.size)) bb.size = sizesFor(k)[0] as BillboardSize;
            changed();
          },
        },
        t ? objectThumb(t, objectType(t).variants[0] as string, 48) : null,
        KIND_LABELS[k],
      );
    }),
  );
  const ghost: EObject = { uid: -1, type, x: 0, y: 0, variant: currentBillboardVariant(state, type), explicitVariant: true, id: 'bb-pratinjau' };
  return [
    h('h2', {}, `Pasang: ${objectType(type).label}`),
    h('p', { class: 'help' }, KIND_HELP[bb.kind]),
    kinds,
    sizes.length > 1 ? field('Ukuran', select(sizes.map((s) => ({ value: s, label: SIZE_LABELS[s] })), bb.size, (v) => ((bb.size = v as BillboardSize), changed()))) : null,
    h('div', { class: 'field' }, h('span', { class: 'field-label' }, 'Arah muka papan'), seg('Arah', ['sw', 'se'] as const, bb.facing, (f) => FACING_LABELS[f], (f) => ((bb.facing = f), changed()))),
    variants.length > 1 ? field('Varian', select(variants.map((v) => ({ value: v, label: v })), ghost.variant, (v) => ((bb.variant = v), changed()))) : null,
    h('div', { class: 'bb-preview-wrap' }, billboardPreview(ghost)),
    h(
      'p',
      { class: 'help' },
      'Klik peta untuk memasang. Muka papan hanya terlihat ke arah kamera, jadi pilih arah yang menghadap kiri-bawah atau kanan-bawah. Jauhkan dari jalur pelanggan & gerobak; tab Cek memeriksa urutan gambar.',
    ),
  ];
}

// ======================================================================= billboard terpilih

/** Masalah penempatan untuk satu billboard (kosong jika peta belum valid; tab Cek melaporkan error peta). */
function issuesFor(state: EditorState, id: string | undefined): string[] {
  if (!id) return [];
  try {
    return billboardPlacementIssues(parseMapData(toRaw(state.map)))
      .filter((i) => i.billboardId === id)
      .map((i) => `${i.level === 'error' ? 'Error' : 'Peringatan'}: ${i.message}`);
  } catch (e) {
    return [`Peta belum valid: ${(e as Error).message}`];
  }
}

export function billboardDetails(state: EditorState, o: EObject, hooks: Hooks, common: { coords: HTMLElement }): Out {
  const info = billboardInfo(o.type);
  const sizes = sizesFor(info.kind);
  const def = objectType(o.type);
  const edit = (fn: () => void): void => {
    state.checkpoint();
    fn();
    state.touched();
  };
  const reshape = (change: Parameters<typeof reshapeBillboard>[2]): void => {
    const msg = reshapeBillboard(state, o, change);
    if (msg) hooks.status(msg);
  };
  const issues = issuesFor(state, o.id);
  return [
    h('h2', {}, def.label),
    h('p', { class: 'help' }, `${o.id ?? '(tanpa id)'} · alas ${fmt(def.footprint.w / 16)}×${fmt(def.footprint.d / 16)} ubin`),
    h('div', { class: 'bb-preview-wrap' }, billboardPreview(o)),
    issues.length ? h('ul', { class: 'bb-issues' }, ...issues.map((m) => h('li', {}, m))) : h('p', { class: 'help bb-ok' }, 'Penempatan aman: tidak menghalangi jalur & urutan gambar benar.'),
    common.coords,
    field('Jenis', select(BILLBOARD_KINDS.map((k) => ({ value: k, label: KIND_LABELS[k] })), info.kind, (v) => reshape({ kind: v as BillboardKind }))),
    sizes.length > 1 ? field('Ukuran', select(sizes.map((s) => ({ value: s, label: SIZE_LABELS[s] })), info.size, (v) => reshape({ size: v as BillboardSize }))) : null,
    h('div', { class: 'field' }, h('span', { class: 'field-label' }, 'Arah muka papan'), seg('Arah', ['sw', 'se'] as const, info.facing, (f) => FACING_LABELS[f], (f) => reshape({ facing: f }))),
    def.variants.length > 1
      ? field('Varian', select(def.variants.map((v) => ({ value: v, label: v })), o.variant, (v) => edit(() => ((o.variant = v), (o.explicitVariant = true)))))
      : null,
    field(
      'Id',
      textInput(o.id ?? '', (v) => {
        const id = v.trim();
        if (!/^bb-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return hooks.status('Id billboard harus berawalan "bb-" (huruf kecil, angka, tanda hubung).', true);
        if (state.map.objects.some((x) => x !== o && x.id === id)) return hooks.status(`Id "${id}" sudah dipakai objek lain.`, true);
        edit(() => (o.id = id));
      }, { spellcheck: 'false' }),
      'Menentukan poster yang tampil. Harus unik di peta ini.',
    ),
    h(
      'div',
      { class: 'btn-row' },
      h('button', { type: 'button', class: 'btn', onclick: () => hooks.status(`${duplicateSelection(state)} billboard digandakan.`) }, 'Gandakan'),
      h('button', { type: 'button', class: 'btn btn-danger', onclick: () => hooks.status(`${deleteSelection(state)} item dihapus.`) }, 'Hapus'),
    ),
  ];
}
