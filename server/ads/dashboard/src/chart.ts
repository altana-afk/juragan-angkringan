/**
 * Grafik garis harian (satu sumbu, nilai hitungan). Warna seri sudah divalidasi skrip dataviz
 * (#2a64b0 & #c27c1e: lolos pemisahan buta warna & kontras di permukaan putih).
 * Interaksi: garis bantu + tooltip saat mouse/jari berada di atas grafik, juga dengan tombol panah keyboard.
 */
import { h, svg } from './dom';

export interface Series {
  name: string;
  color: string;
  values: number[];
}

const H = 220;
const PAD = { top: 12, right: 12, bottom: 28, left: 44 };

/** Batas atas = 4 × langkah bulat (1, 2, 5 × 10ⁿ) supaya angka sumbu selalu bulat. */
function niceMax(v: number): number {
  const raw = Math.max(1, v / 4);
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 5, 10]) if (m * p >= raw) return 4 * m * p;
  return 40 * p;
}

export function lineChart(opts: { labels: string[]; series: Series[]; format: (v: number) => string; summary: string }): HTMLElement {
  const wrap = h('figure', { class: 'chart' });
  const legend = h('div', { class: 'chart-legend' });
  for (const s of opts.series) {
    legend.append(h('span', { class: 'legend-item' }, h('span', { class: 'legend-swatch', attrs: { 'aria-hidden': 'true', 'data-color': s.color } }), s.name));
  }
  const plot = h('div', { class: 'chart-plot', attrs: { tabindex: 0, role: 'img', 'aria-label': opts.summary } });
  const tip = h('div', { class: 'chart-tip', attrs: { hidden: true } });
  plot.append(tip);
  wrap.append(legend, plot);

  // Warna swatch diatur lewat CSSOM (CSP melarang atribut style di HTML).
  for (const el of legend.querySelectorAll<HTMLElement>('.legend-swatch')) el.style.background = el.dataset.color ?? '';

  let width = 0;
  let index = -1;
  const n = opts.labels.length;
  const max = niceMax(Math.max(0, ...opts.series.flatMap((s) => s.values)));

  const x = (i: number): number => PAD.left + (n <= 1 ? (width - PAD.left - PAD.right) / 2 : (i * (width - PAD.left - PAD.right)) / (n - 1));
  const y = (v: number): number => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);

  function draw(): void {
    plot.querySelector('svg')?.remove();
    if (width <= 0) return;
    const root = svg('svg', { width, height: H, viewBox: `0 0 ${width} ${H}`, 'aria-hidden': 'true' });
    // Garis bantu horizontal: 4 tingkat, samar.
    for (let k = 0; k <= 4; k++) {
      const v = (max / 4) * k;
      const yy = y(v);
      root.append(svg('line', { x1: PAD.left, x2: width - PAD.right, y1: yy, y2: yy, class: k === 0 ? 'axis' : 'grid' }));
      const lbl = svg('text', { x: PAD.left - 8, y: yy + 4, 'text-anchor': 'end', class: 'tick' });
      lbl.textContent = opts.format(v);
      root.append(lbl);
    }
    // Label tanggal: maksimal ±6 supaya tidak bertumpuk.
    const step = Math.max(1, Math.ceil(n / 6));
    const ticks: number[] = [];
    for (let i = 0; i < n; i += step) ticks.push(i);
    // Hari terakhir selalu diberi label; label sebelumnya dibuang bila terlalu dekat.
    if (n > 1 && ticks[ticks.length - 1] !== n - 1) {
      if (n - 1 - (ticks[ticks.length - 1] ?? 0) < step / 2) ticks.pop();
      ticks.push(n - 1);
    }
    for (const i of ticks) {
      const anchor = n > 1 && i === 0 ? 'start' : n > 1 && i >= n - 1 ? 'end' : 'middle';
      const lbl = svg('text', { x: x(i), y: H - 8, 'text-anchor': anchor, class: 'tick' });
      lbl.textContent = opts.labels[i] ?? '';
      root.append(lbl);
    }
    opts.series.forEach((s, si) => {
      if (n > 1) {
        const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
        // Seri pertama digambar lebih tebal di bawah: bila dua seri berimpit (mis. fill rate 100%), keduanya tetap terlihat.
        const path = svg('path', { d, fill: 'none', 'stroke-width': si === 0 && opts.series.length > 1 ? 6 : 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
        path.style.stroke = s.color;
        root.append(path);
      }
      // Titik hanya bila datanya sedikit (≤ 14 hari) atau satu titik.
      if (n <= 14) {
        s.values.forEach((v, i) => {
          const c = svg('circle', { cx: x(i), cy: y(v), r: si === 0 && opts.series.length > 1 ? 5 : 3.5, class: 'dot' });
          c.style.fill = s.color;
          root.append(c);
        });
      }
    });
    if (index >= 0) {
      root.append(svg('line', { x1: x(index), x2: x(index), y1: PAD.top, y2: H - PAD.bottom, class: 'crosshair' }));
      for (const s of opts.series) {
        const c = svg('circle', { cx: x(index), cy: y(s.values[index] ?? 0), r: 5, class: 'dot-active' });
        c.style.fill = s.color;
        root.append(c);
      }
    }
    plot.prepend(root);
  }

  function show(i: number): void {
    index = Math.max(0, Math.min(n - 1, i));
    tip.replaceChildren(
      h('strong', { text: opts.labels[index] ?? '' }),
      ...opts.series.map((s) => {
        const sw = h('span', { class: 'legend-swatch', attrs: { 'aria-hidden': 'true' } });
        sw.style.background = s.color;
        return h('span', { class: 'tip-row' }, sw, h('span', { text: s.name }), h('b', { text: opts.format(s.values[index] ?? 0) }));
      }),
    );
    tip.hidden = false;
    const left = x(index);
    tip.style.left = `${Math.min(Math.max(left, 70), width - 70)}px`;
    draw();
  }

  function hide(): void {
    index = -1;
    tip.hidden = true;
    draw();
  }

  const nearest = (clientX: number): number => {
    const r = plot.getBoundingClientRect();
    const px = clientX - r.left;
    if (n <= 1) return 0;
    return Math.round(((px - PAD.left) / (width - PAD.left - PAD.right)) * (n - 1));
  };
  plot.addEventListener('pointermove', (e) => n && show(nearest(e.clientX)));
  plot.addEventListener('pointerdown', (e) => n && show(nearest(e.clientX)));
  plot.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') hide();
  });
  plot.addEventListener('keydown', (e) => {
    if (!n) return;
    if (e.key === 'ArrowRight') show(index < 0 ? 0 : index + 1);
    else if (e.key === 'ArrowLeft') show(index < 0 ? n - 1 : index - 1);
    else if (e.key === 'Escape') hide();
    else return;
    e.preventDefault();
  });
  plot.addEventListener('blur', hide);

  new ResizeObserver(() => {
    const w = Math.floor(plot.clientWidth);
    if (w !== width) {
      width = w;
      draw();
    }
  }).observe(plot);
  return wrap;
}
