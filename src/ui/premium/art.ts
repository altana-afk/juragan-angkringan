/**
 * Ikon pixel art kecil untuk fitur premium, digambar sebagai SVG berpiksel (crispEdges) supaya tajam di
 * semua ukuran dan konsisten dengan gaya pixel art game. Warna: palet malam hangat game.
 */
export type PremiumArt = 'gem' | 'gift' | 'pass' | 'box' | 'box_special' | 'box_premium' | 'bolt' | 'coin' | 'pack' | 'pack_premium' | 'eraser' | 'pot' | 'palette' | 'qr' | 'crate' | 'ticket' | 'calendar' | 'badge' | 'lock' | 'cart' | 'tent' | 'bowl' | 'guest';

const NS = 'http://www.w3.org/2000/svg';

/** Peta piksel: tiap huruf = satu warna dari palet. Titik = transparan. */
const ART: Record<PremiumArt, { w: number; rows: string[]; pal: Record<string, string> }> = {
  gem: {
    w: 10,
    pal: { a: '#2a7fb8', b: '#56c3f0', c: '#a8ecff', d: '#ffffff', e: '#1b4f7a' },
    rows: ['..eeeeee..', '.ebbccbbe.', 'ebbcddcbbe', 'eaabbbbaae', '.eaabbaae.', '..eaaaae..', '...eaae...', '....ee....'],
  },
  gift: {
    w: 10,
    pal: { r: '#c8463a', d: '#8e2a22', y: '#f6c453', o: '#d4952a' },
    rows: ['..yy..yy..', '...yyyy...', 'rrrryyrrrr', 'rrrryyrrrr', 'dddoyyoddd', '.rrryyrrr.', '.rrryyrrr.', '.ddddoddd.'],
  },
  pass: {
    w: 12,
    pal: { g: '#f2b544', h: '#ffdf8a', b: '#8a5a1c', w: '#fff3df' },
    rows: ['bbbbbbbbbbbb', 'bghhhhhhhhgb', 'bgwwgggbgggb', 'bggggggbgggb', 'bgwwwwgbgggb', 'bghhhhhhhhgb', 'bbbbbbbbbbbb'],
  },
  box: {
    w: 10,
    pal: { p: '#7a4fc4', q: '#b088f0', y: '#f6c453', d: '#4a2d80' },
    rows: ['.pppyyppp.', 'pqqqyyqqqp', 'dddddddddd', '.pqqyyqqp.', '.pqqyyqqp.', '.pqqyyqqp.', '.dddddddd.'],
  },
  box_special: {
    w: 10,
    pal: { p: '#c89a2a', q: '#ffd978', y: '#ffffff', d: '#7a5a12' },
    rows: ['.pppyyppp.', 'pqqqyyqqqp', 'dddddddddd', '.pqqyyqqp.', '.pqqyyqqp.', '.pqqyyqqp.', '.dddddddd.'],
  },
  cart: {
    w: 10,
    pal: { w: '#c98a4a', d: '#5b3a24', y: '#f6c453', k: '#1a1618' },
    rows: ['.y......y.', '.d..yy..d.', '.d..yy..d.', 'wwwwwwwwww', 'wddwddwddw', 'wwwwwwwwww', '..k....k..', '.kkk..kkk.'],
  },
  tent: {
    w: 10,
    pal: { o: '#d9643a', c: '#f1dcb0', b: '#2f5f96', y: '#ffd24a', d: '#5b3a24' },
    rows: ['occoccocco', 'occoccocco', 'bbbbbbbbbb', 'b.b.b.b.b.', 'dy.y..y.yd', 'd........d', 'd........d'],
  },
  bowl: {
    w: 10,
    pal: { s: '#ffffff', b: '#c9893a', w: '#efe3c8', d: '#8a5a34', r: '#a8322a' },
    rows: ['..s..s....', '...s..s...', 'bbbrrbbbbb', 'wwwwwwwwww', '.wwwwwwww.', '..dddddd..'],
  },
  guest: {
    w: 8,
    pal: { h: '#2a2224', s: '#e0a878', c: '#c8463a', d: '#7a2a22' },
    rows: ['..hhhh..', '.hhhhhh.', '.hssssh.', '..ssss..', '.cccccc.', 'cccccccc', 'cc.cc.cc', '.dd..dd.'],
  },
  bolt: {
    w: 8,
    pal: { y: '#ffd24a', o: '#d4952a' },
    rows: ['....yy..', '...yy...', '..yyo...', '.yyyyyy.', '...oyy..', '...yy...', '..yo....', '.y......'],
  },
  coin: {
    w: 8,
    pal: { y: '#f6c453', o: '#c98a2a', w: '#fff3c0' },
    rows: ['..oooo..', '.oyyyyo.', 'oywyyyyo', 'oywyyyyo', 'oyyyyyyo', 'oyyyyyyo', '.oyyyyo.', '..oooo..'],
  },
  pack: {
    w: 10,
    pal: { b: '#a8743a', d: '#6e4a22', g: '#7bd389', r: '#ef6f6c', w: '#fff3df' },
    rows: ['..g.r.w...', '.ggrrww...', 'dddddddddd', 'dbbbbbbbbd', 'dbdbdbdbbd', 'dbbbbbbbbd', '.dddddddd.'],
  },
  eraser: {
    w: 10,
    pal: { p: '#ef8fa0', w: '#fff3df', d: '#9a4a58', g: '#7bd389' },
    rows: ['.....dddd.', '....dpppd.', '...dpppd..', '..dwwwd...', '.dwwwd....', 'dwwwd...g.', 'dddd...ggg', '.......g..'],
  },
  pot: {
    w: 10,
    pal: { s: '#c9b29a', d: '#6b5a4a', f: '#f2b544', r: '#ef6f6c' },
    rows: ['..s..s....', '...s..s...', 'dddddddddd', '.dssssssd.', '.dssssssd.', '..dddddd..', '..frfrff..', '...ffff...'],
  },
  palette: {
    w: 10,
    pal: { w: '#e8d4b4', d: '#8a6a4a', r: '#ef6f6c', b: '#5ec2f2', y: '#f6c453', g: '#7bd389' },
    rows: ['..dddddd..', '.dwrwwbwd.', 'dwwwwwwwwd', 'dwywwwwgwd', 'dwwwddwwwd', '.dwwd.dwd.', '..dd...d..'],
  },
  box_premium: {
    w: 10,
    pal: { p: '#1f8f7a', q: '#5fe0c4', y: '#ffd978', d: '#0f4f44' },
    rows: ['.pppyyppp.', 'pqqqyyqqqp', 'dddddddddd', '.pqqyyqqp.', '.pqqyyqqp.', '.pqqyyqqp.', '.dddddddd.'],
  },
  pack_premium: {
    w: 10,
    pal: { b: '#c89a2a', d: '#7a5a12', g: '#7bd389', r: '#ef6f6c', w: '#fff3df', y: '#ffd978' },
    rows: ['.yg.r.wy..', '.ggrrwwy..', 'dddddddddd', 'dbbbbbbbbd', 'dbybybybbd', 'dbbbbbbbbd', '.dddddddd.'],
  },
  crate: {
    w: 10,
    pal: { b: '#a8743a', d: '#6e4a22', l: '#d9a86a' },
    rows: ['dddddddddd', 'dlbbbbbbld', 'dbldbbdlbd', 'dbbdlldbbd', 'dbbdlldbbd', 'dbldbbdlbd', 'dlbbbbbbld', 'dddddddddd'],
  },
  ticket: {
    w: 10,
    pal: { t: '#ef8f5a', d: '#9a4a28', w: '#fff3df' },
    rows: ['dddddddddd', 'dttttwtttd', '.tttwttttd', '.ttwtttttd', 'dttttwtttd', 'dddddddddd'],
  },
  calendar: {
    w: 10,
    pal: { r: '#c8463a', w: '#fff3df', k: '#4a3a2a', y: '#f6c453' },
    rows: ['.k....k...', 'rrrrrrrrrr', 'rrrrrrrrrr', 'wwwwwwwwww', 'wkwkwkwkww', 'wwwwwwwwww', 'wkwkwywkww', 'wwwwwwwwww'],
  },
  badge: {
    w: 10,
    pal: { y: '#f6c453', o: '#c98a2a', r: '#c8463a', w: '#fff3df' },
    rows: ['...oooo...', '..oyyyyo..', '.oyywwyyo.', '.oywwwwyo.', '.oyywwyyo.', '..oyyyyo..', '..rr..rr..', '.rr....rr.'],
  },
  lock: {
    w: 8,
    pal: { g: '#a8b6c4', d: '#5a6878', y: '#f6c453' },
    rows: ['..dddd..', '.d....d.', '.d....d.', 'gggggggg', 'gggyyggg', 'gggyyggg', 'gggggggg', 'dddddddd'],
  },
  qr: {
    w: 8,
    pal: { k: '#1d1420', w: '#fff3df' },
    rows: ['kkkwkwkk', 'kwkwwkwk', 'kkkwkwkk', 'wwwkwwww', 'kwkwkkwk', 'kkkwwkwk', 'kwkkwkwk', 'kkkwkwkk'],
  },
};

export function premiumArt(name: PremiumArt, size = 22, label?: string): SVGSVGElement {
  const art = ART[name];
  const h = art.rows.length;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${art.w} ${h}`);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(Math.round((size * h) / art.w)));
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('class', `pm-art pm-art-${name}`);
  if (label) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
  } else svg.setAttribute('aria-hidden', 'true');
  art.rows.forEach((row, y) => {
    for (let x = 0; x < art.w; x++) {
      const color = art.pal[row[x] ?? '.'];
      if (!color) continue;
      const r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', String(x));
      r.setAttribute('y', String(y));
      r.setAttribute('width', '1');
      r.setAttribute('height', '1');
      r.setAttribute('fill', color);
      svg.append(r);
    }
  });
  return svg;
}
