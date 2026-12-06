/**
 * Papan "Siap Dijual" di angkringan Multiplayer (pemilik): menu yang dijual + porsi tersisa, dipisah Makanan/Minuman,
 * plus ringkasan gudang. Tampilan & gaya sama dengan papan stok Single-player (`.stock-board`). Data dari pesan server.
 */
import { CATALOG } from '../../data/catalog';
import { tr } from '../../i18n/i18n';
import type { InventoryMsg, StallMsg } from '../../multiplayer/shared/protocol';
import { el } from '../dom';
import { itemIcon } from '../itemIcon';
import { recipeName } from './StallPanels';
import { stockDeltas } from '../../multiplayer/client/stallRefresh';

/** Porsi yang terakhir ditampilkan (per pemilik) → menandai menu yang baru terjual / baru dimasak. */
let lastShown: { owner: string; qty: Map<string, number> } | null = null;

const COLLAPSE_KEY = 'juragan-angkringan:mp-stockboard-collapsed';

function readCollapsed(): boolean {
  try {
    const v = localStorage.getItem(COLLAPSE_KEY);
    if (v !== null) return v === '1';
  } catch {
    /* abaikan */
  }
  return false;
}

/** Ikon & kategori menu: resep bawaan dari katalog; resep sendiri memakai ikon resep dasarnya. */
function recipeLook(id: string, msg: StallMsg): { icon: (typeof CATALOG.recipes)[number]['icon']; drink: boolean } {
  const own = msg.stall.recipes.find((r) => r.id === id);
  const baseId = own?.base ?? id;
  const def = CATALOG.recipes.find((r) => r.id === baseId) ?? CATALOG.recipes.find((r) => r.category === own?.category) ?? CATALOG.recipes[0]!;
  return { icon: def.icon, drink: (own?.category ?? def.category) === 'minuman' };
}

export function mpStockBoard(msg: StallMsg, inv: InventoryMsg | null, onStorage: () => void): HTMLElement {
  let collapsed = readCollapsed();
  const stock = msg.own?.stock ?? [];
  const items = msg.stall.menu.map((m) => {
    const look = recipeLook(m.recipe, msg);
    return { id: m.recipe, name: recipeName(m.recipe, msg), qty: stock.filter((s) => s.recipe === m.recipe).reduce((a, s) => a + s.qty, 0), ...look };
  });
  const ready = items.reduce((a, i) => a + i.qty, 0);
  const now = new Map(items.map((i) => [i.id, i.qty]));
  const deltas = stockDeltas(lastShown?.owner === msg.stall.ownerUid ? lastShown.qty : null, now);
  lastShown = { owner: msg.stall.ownerUid, qty: now };
  const out = items.filter((i) => i.qty === 0).length;
  const row = (i: (typeof items)[number]) =>
    el('div', {
      className: `board-row${i.qty === 0 ? ' is-out' : i.qty <= 3 ? ' is-low' : ''}${(deltas.get(i.id) ?? 0) < 0 ? ' is-sold' : (deltas.get(i.id) ?? 0) > 0 ? ' is-cooked' : ''}`,
      attrs: { title: tr('{name}: {qty} porsi tersisa', { name: i.name, qty: i.qty }) },
      children: [
        itemIcon(i.icon, 'board-icon'),
        el('span', { className: 'board-name', text: i.name }),
        el('span', { className: 'board-qty', text: tr('× {qty}', { qty: i.qty }) }),
        // Tanda singkat perubahan sejak tampilan sebelumnya: −n terjual, +n dimasak (pudar sendiri).
        deltas.has(i.id) ? el('span', { className: `board-delta ${deltas.get(i.id)! < 0 ? 'is-down' : 'is-up'}`, text: deltas.get(i.id)! < 0 ? `−${-deltas.get(i.id)!}` : `+${deltas.get(i.id)!}`, attrs: { 'aria-hidden': 'true' } }) : null,
        i.qty === 0 ? el('span', { className: 'board-tag', text: tr('Habis') }) : null,
      ],
    });
  const section = (title: string, list: typeof items) => (list.length ? el('div', { className: 'board-section', children: [el('div', { className: 'board-heading', text: title }), ...list.map(row)] }) : null);
  const body = el('div', {
    className: 'board-body',
    children: items.length
      ? [section(tr('Makanan'), items.filter((i) => !i.drink)), section(tr('Minuman'), items.filter((i) => i.drink))].filter((x) => x !== null) as HTMLElement[]
      : [el('p', { className: 'board-empty', text: tr('Belum ada menu. Buka Menu & masak untuk memasak.') })],
  });
  const root = el('aside', { className: 'stock-board panel mp-stock-board', attrs: { 'aria-label': tr('Menu siap dijual') } });
  const toggle = el('button', {
    className: 'board-toggle',
    attrs: { type: 'button', 'aria-expanded': String(!collapsed) },
    children: [
      el('strong', { text: tr('Siap Dijual') }),
      el('span', { className: 'board-summary', text: items.length ? tr('{ready} porsi{1}', { ready, 1: out ? tr(' · {soldOut} habis', { soldOut: out }) : '' }) : tr('kosong') }),
      el('span', { className: 'board-caret', attrs: { 'aria-hidden': 'true' } }),
    ],
    onClick: () => {
      collapsed = !collapsed;
      root.classList.toggle('is-collapsed', collapsed);
      toggle.setAttribute('aria-expanded', String(!collapsed));
      try {
        localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
      } catch {
        /* abaikan */
      }
    },
  });
  const storage = el('button', {
    className: 'board-storage',
    attrs: { type: 'button', title: tr('Lihat & atur isi gudang bahan') },
    children: [el('span', { text: tr('Gudang') }), el('span', { text: inv ? tr('{state}/{state2}', { state: inv.used, state2: inv.capacity }) : '–' })],
    onClick: onStorage,
  });
  root.append(toggle, body, storage);
  root.classList.toggle('is-collapsed', collapsed);
  return root;
}
