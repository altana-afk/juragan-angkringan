import { tr } from '../../i18n/i18n';
import { el } from '../dom';

/**
 * Pilihan bergaya game sebagai pengganti `<select>` bawaan browser (di desktop daftar bawaan tampil sebagai kotak abu-abu
 * sistem operasi yang tidak serasi dengan panel). Dipakai seperti `<select>`: baca/isi `.value`, dengarkan event `change`.
 *
 * - Desktop: daftar melayang di bawah (atau di atas bila ruang kurang) tombol, selebar tombol.
 * - Ponsel / layar sempit: lembar dari bawah layar.
 * - Lebih dari 8 pilihan → ada kotak cari.
 * - Keyboard: ↑/↓/Enter/Spasi membuka; ↑/↓, Home/End, PageUp/PageDown, Enter memilih; Escape/Tab menutup.
 */

export interface PickOption {
  value: string;
  text: string;
  /** Keterangan kecil rata kanan (mis. harga). */
  hint?: string;
}

export type PickerEl = HTMLButtonElement & { value: string };

const SEARCH_FROM = 9;
let seq = 0;

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function picker(opts: { label: string; options: PickOption[]; value: string; className?: string; title?: string }): PickerEl {
  const id = `mp-pick-${++seq}`;
  let value = opts.value;
  const options = opts.options;
  const textEl = el('span', { className: 'mp-pick-text' });
  const hintEl = el('span', { className: 'mp-pick-hint' });
  const trigger = el('button', {
    className: `mp-pick${opts.className ? ` ${opts.className}` : ''}`,
    attrs: { type: 'button', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': opts.label, 'aria-controls': `${id}-list` },
    children: [textEl, hintEl, el('span', { className: 'mp-pick-caret', attrs: { 'aria-hidden': 'true' } })],
  }) as PickerEl;

  const paint = () => {
    const o = options.find((x) => x.value === value) ?? options[0];
    textEl.textContent = o?.text ?? '';
    hintEl.textContent = o?.hint ?? '';
    hintEl.hidden = !o?.hint;
    trigger.classList.toggle('is-placeholder', !o?.value);
  };
  Object.defineProperty(trigger, 'value', {
    get: () => value,
    set: (v: string) => {
      value = v;
      paint();
    },
  });
  paint();

  let pop: HTMLElement | null = null;
  let cleanup: (() => void) | null = null;

  const close = (refocus: boolean) => {
    if (!pop) return;
    cleanup?.();
    cleanup = null;
    pop.remove();
    pop = null;
    trigger.setAttribute('aria-expanded', 'false');
    if (refocus) trigger.focus();
  };

  const choose = (v: string) => {
    const changed = v !== value;
    value = v;
    paint();
    close(true);
    if (changed) trigger.dispatchEvent(new Event('change', { bubbles: true }));
  };

  const open = () => {
    if (pop) return;
    const searchable = options.length >= SEARCH_FROM;
    const list = el('ul', { className: 'mp-pick-list', attrs: { id: `${id}-list`, role: 'listbox', tabindex: '-1', 'aria-label': opts.label } });
    const search = searchable
      ? (el('input', {
          className: 'mp-input mp-pick-search',
          attrs: { type: 'search', placeholder: tr('Cari…'), 'aria-label': tr('Cari {label}', { label: opts.label }), 'aria-controls': `${id}-list`, autocomplete: 'off' },
        }) as HTMLInputElement)
      : null;
    const empty = el('p', { className: 'mp-pick-empty', text: tr('Tidak ada yang cocok.') });
    let shown: PickOption[] = options;
    let active = Math.max(0, options.findIndex((o) => o.value === value));

    const render = () => {
      list.replaceChildren(
        ...shown.map((o, i) =>
          el('li', {
            className: `mp-pick-opt${i === active ? ' is-active' : ''}${o.value === value ? ' is-selected' : ''}${o.value ? '' : ' is-placeholder'}`,
            attrs: { id: `${id}-o${i}`, role: 'option', 'aria-selected': String(o.value === value) },
            children: [el('span', { className: 'mp-pick-text', text: o.text }), ...(o.hint ? [el('span', { className: 'mp-pick-hint', text: o.hint })] : [])],
          }),
        ),
      );
      empty.hidden = shown.length > 0;
      for (const f of [search, list]) {
        if (!f) continue;
        if (shown.length) f.setAttribute('aria-activedescendant', `${id}-o${active}`);
        else f.removeAttribute('aria-activedescendant');
      }
      list.children[active]?.scrollIntoView({ block: 'nearest' });
    };
    const move = (to: number) => {
      if (!shown.length) return;
      list.children[active]?.classList.remove('is-active');
      active = Math.max(0, Math.min(shown.length - 1, to));
      list.children[active]?.classList.add('is-active');
      for (const f of [search, list]) f?.setAttribute('aria-activedescendant', `${id}-o${active}`);
      list.children[active]?.scrollIntoView({ block: 'nearest' });
    };

    list.addEventListener('pointermove', (e) => {
      const li = (e.target as HTMLElement).closest('li');
      const i = li ? [...list.children].indexOf(li) : -1;
      if (i >= 0 && i !== active) move(i);
    });
    list.addEventListener('click', (e) => {
      const li = (e.target as HTMLElement).closest('li');
      const i = li ? [...list.children].indexOf(li) : -1;
      if (i >= 0) choose(shown[i]!.value);
    });
    search?.addEventListener('input', () => {
      const q = norm(search.value.trim());
      shown = q ? options.filter((o) => norm(`${o.text} ${o.hint ?? ''}`).includes(q)) : options;
      active = Math.max(0, shown.findIndex((o) => o.value === value));
      render();
    });

    let typed = '';
    let typedAt = 0;
    const onKey = (e: KeyboardEvent) => {
      const page = 8;
      switch (e.key) {
        case 'ArrowDown':
          move(active + 1);
          break;
        case 'ArrowUp':
          move(active - 1);
          break;
        case 'PageDown':
          move(active + page);
          break;
        case 'PageUp':
          move(active - page);
          break;
        case 'Home':
          if (document.activeElement === search) return;
          move(0);
          break;
        case 'End':
          if (document.activeElement === search) return;
          move(shown.length - 1);
          break;
        case 'Enter':
          if (shown[active]) choose(shown[active]!.value);
          break;
        case ' ':
          if (document.activeElement === search) return;
          if (shown[active]) choose(shown[active]!.value);
          break;
        case 'Escape':
          close(true);
          break;
        case 'Tab':
          close(false);
          return;
        default:
          // Tanpa kotak cari: ketik huruf awal untuk melompat.
          if (document.activeElement !== search && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const now = performance.now();
            typed = now - typedAt > 700 ? e.key : typed + e.key;
            typedAt = now;
            const i = shown.findIndex((o) => norm(o.text).startsWith(norm(typed)));
            if (i >= 0) move(i);
            break;
          }
          return;
      }
      e.preventDefault();
      // Jangan sampai Escape ikut menutup jendela di belakangnya.
      e.stopPropagation();
    };

    const sheet = window.matchMedia('(max-width: 560px)').matches;
    pop = el('div', {
      className: `mp-pick-pop${sheet ? ' is-sheet' : ''}`,
      children: [...(sheet ? [el('p', { className: 'mp-pick-title', text: opts.title ?? opts.label })] : []), ...(search ? [search] : []), list, empty],
    });
    pop.addEventListener('keydown', onKey);
    const host = trigger.closest<HTMLElement>('.ui-layer') ?? document.body;
    host.append(pop);
    render();

    const place = () => {
      if (!pop || sheet) return;
      const r = trigger.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.min(Math.max(r.width, 240), vw - 16);
      const left = Math.min(Math.max(8, r.left), vw - width - 8);
      const below = vh - r.bottom - 12;
      const above = r.top - 12;
      const up = below < 220 && above > below;
      const maxH = Math.min(340, Math.max(140, up ? above : below));
      Object.assign(pop.style, { left: `${left}px`, width: `${width}px`, maxHeight: `${maxH}px`, top: up ? '' : `${r.bottom + 6}px`, bottom: up ? `${vh - r.top + 6}px` : '' });
      pop.classList.toggle('is-up', up);
    };
    place();

    // Klik di luar hanya menutup daftar (seperti <select> bawaan): tidak menutup jendela di belakangnya dan tidak menekan
    // tombol yang kebetulan tertunjuk.
    const onOutside = (e: PointerEvent) => {
      const t = e.target as Node;
      if (pop?.contains(t) || trigger.contains(t)) return;
      e.stopPropagation();
      e.preventDefault();
      const swallow = (c: Event) => {
        c.stopPropagation();
        c.preventDefault();
      };
      document.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => document.removeEventListener('click', swallow, true), 400);
      close(false);
    };
    const onScroll = (e: Event) => {
      if (pop && e.target instanceof Node && pop.contains(e.target)) return;
      if (sheet) return;
      close(false);
    };
    const onResize = () => close(false);
    document.addEventListener('pointerdown', onOutside, true);
    document.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    // Tombol dihapus dari halaman (panel digambar ulang) → daftar ikut ditutup.
    const watch = new MutationObserver(() => {
      if (!trigger.isConnected) close(false);
    });
    watch.observe(document.body, { childList: true, subtree: true });
    cleanup = () => {
      document.removeEventListener('pointerdown', onOutside, true);
      document.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
      watch.disconnect();
    };

    trigger.setAttribute('aria-expanded', 'true');
    // Di ponsel kotak cari tidak langsung difokuskan (keyboard layar akan menutupi daftar); ketuk untuk mencari.
    (sheet ? list : (search ?? list)).focus({ preventScroll: true });
  };

  trigger.addEventListener('click', () => (pop ? close(true) : open()));
  trigger.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      open();
    }
  });
  return trigger;
}

/** Pilihan dari pasangan [nilai, teks]. */
export const pairs = (list: readonly (readonly [string, string])[]): PickOption[] => list.map(([value, text]) => ({ value, text }));
