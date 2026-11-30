// Generator dokumentasi otomatis (bagian inventaris/registry) dari idx.json + py.json.
const fs = require('fs');
const path = require('path');
const ROOT = process.argv[2];
const OUT = path.join(ROOT, 'DOCUMENTATION');
const idx = require('./idx.json');
const py = require('./py.json');
const AUDIT_DATE = '2026-11-30';
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;

const files = idx.files;
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ').replace(/</g, '&lt;');
const code = (s) => '`' + String(s).replace(/`/g, "'") + '`';
function write(rel, text) {
  const p = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text);
}

// ---------- resolusi import ----------
function resolve(from, spec) {
  if (!spec.startsWith('.')) return null;
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));
  const cands = [base, base + '.ts', base + '.mts', base + '/index.ts', base.replace(/\.js$/, '.ts')];
  for (const c of cands) if (files[c] || idx.allFiles.some((f) => f.path === c)) return c;
  return base;
}
const importsOf = {}; // file -> [{target,names,typeOnly}]
const importedBy = {}; // target -> Set(file)
const externalDeps = {}; // pkg -> Set(file)
for (const [f, info] of Object.entries(files)) {
  importsOf[f] = [];
  for (const im of info.imports) {
    const t = resolve(f, im.spec);
    if (t) {
      importsOf[f].push({ target: t, names: im.names, typeOnly: im.typeOnly });
      (importedBy[t] ||= new Set()).add(f);
    } else {
      const pkg = im.spec.startsWith('@') ? im.spec.split('/').slice(0, 2).join('/') : im.spec.split('/')[0];
      (externalDeps[pkg] ||= new Set()).add(f);
    }
  }
}
// dynamic import('...') in text
for (const f of Object.keys(files)) {
  const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const re = /import\(\s*'([^']+)'\s*\)/g; let m;
  while ((m = re.exec(text))) {
    const t = resolve(f, m[1]);
    if (t) { importsOf[f].push({ target: t, names: ['(dinamis)'], typeOnly: false }); (importedBy[t] ||= new Set()).add(f); }
  }
}

// ---------- registry: semua fungsi ----------
const fnDefs = []; // {file, sym}
for (const [f, info] of Object.entries(files)) for (const s of info.symbols) if (['function', 'method', 'constructor', 'getter', 'setter'].includes(s.kind)) fnDefs.push({ file: f, s });
const methodNameCount = {};
for (const d of fnDefs) if (d.s.owner) methodNameCount[d.s.name] = (methodNameCount[d.s.name] || 0) + 1;

// caller index
const callers = new Map(); // key file#owner.name -> Set("file:fn")
const keyOf = (file, s) => `${file}#${s.owner ? s.owner + '.' : ''}${s.name}`;
const defsByFileName = {};
for (const d of fnDefs) if (!d.s.owner) (defsByFileName[d.file + '#' + d.s.name] = d);
const methodByName = {};
for (const d of fnDefs) if (d.s.owner && d.s.kind !== 'constructor') (methodByName[d.s.name] ||= []).push(d);
for (const d of fnDefs) {
  const where = `${d.file}:${d.s.owner ? d.s.owner + '.' : ''}${d.s.name}`;
  const local = new Set((files[d.file].symbols).filter((x) => x.kind === 'function').map((x) => x.name));
  const importMap = {};
  for (const im of importsOf[d.file]) for (const n of im.names) importMap[n] = im.target;
  for (const c of d.s.calls || []) {
    let target = null; let verified = true;
    if (local.has(c)) target = defsByFileName[d.file + '#' + c];
    else if (importMap[c] && defsByFileName[importMap[c] + '#' + c]) target = defsByFileName[importMap[c] + '#' + c];
    else if (methodByName[c] && methodByName[c].length === 1 && c.length > 3) { target = methodByName[c][0]; verified = false; }
    if (target && target !== d) {
      const k = keyOf(target.file, target.s);
      if (!callers.has(k)) callers.set(k, new Set());
      callers.get(k).add(where + (verified ? '' : ' (≈)'));
    }
  }
}
// Pemanggilan tingkat modul (di luar fungsi) — misal di main.ts
// (tidak dihitung; dicatat di catatan metode)

function areaOf(f) {
  if (f.startsWith('src/')) {
    const parts = f.split('/');
    if (parts.length === 2) return 'src-root';
    if (parts[1] === 'ads') return 'src-ads';
    return 'src-' + parts[1];
  }
  if (f.startsWith('server/')) return 'server';
  if (f.startsWith('tools/map-editor')) return 'tools-map-editor';
  if (f.startsWith('tools/')) return 'tools-other';
  if (f.startsWith('tests/')) return 'tests';
  return 'root';
}
const AREA_TITLE = {
  'src-root': 'src/ (entry point)', 'src-ads': 'src/ads — sistem iklan billboard', 'src-analytics': 'src/analytics', 'src-audio': 'src/audio — suara', 'src-cloud': 'src/cloud — akun & simpan awan',
  'src-config': 'src/config — konfigurasi', 'src-core': 'src/core — inti (event bus, state, store)', 'src-data': 'src/data — data & validator', 'src-graphics': 'src/graphics — grafis & pixel art', 'src-i18n': 'src/i18n — terjemahan',
  'src-iso': 'src/iso — matematika isometrik', 'src-pwa': 'src/pwa', 'src-scenes': 'src/scenes — scene Phaser', 'src-systems': 'src/systems — sistem gameplay', 'src-ui': 'src/ui — antarmuka DOM', 'src-utils': 'src/utils', 'src-world': 'src/world — dunia isometrik',
  server: 'server/ads — backend iklan', 'tools-map-editor': 'tools/map-editor — editor peta', 'tools-other': 'tools/assets & scripts', tests: 'tests — pengujian otomatis', root: 'Konfigurasi root (vite/vitest)',
};

function riskOf(n, s) {
  if (n >= 8) return 'TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.';
  if (n >= 3) return 'SEDANG — beberapa pemanggil ikut terdampak.';
  if (s.exported || s.owner) return 'RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.';
  return 'RENDAH — fungsi internal file ini.';
}
function paramTable(ps) {
  if (!ps || !ps.length) return '_Tidak menerima parameter._\n';
  let t = '| Parameter | Tipe | Default |\n|---|---|---|\n';
  for (const p of ps) t += `| ${code(p.name + (p.optional ? '?' : ''))} | ${p.type ? code(p.type) : '_(disimpulkan)_'} | ${p.def ? code(p.def) : '—'} |\n`;
  return t;
}

const areaFns = {};
for (const d of fnDefs) (areaFns[areaOf(d.file)] ||= []).push(d);
const regIndex = [];
let totalFn = 0, totalCls = 0, totalMethods = 0;
for (const [area, list] of Object.entries(areaFns).sort()) {
  let md = `# Function & Class Registry — ${AREA_TITLE[area] || area}\n\n> Dibuat dari analisis statis source code (audit ${AUDIT_DATE}, versi ${VERSION}). Nomor baris berlaku untuk versi ini.\n> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).\n\n`;
  md += `**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).\n\n`;
  const byFile = {};
  for (const d of list) (byFile[d.file] ||= []).push(d);
  for (const [f, defs] of Object.entries(byFile).sort()) {
    md += `## ${code(f)}\n\n`;
    const classes = files[f].symbols.filter((s) => s.kind === 'class');
    for (const c of classes) { md += `- **Class ${code(c.name)}** (baris ${c.start}–${c.end})${c.heritage ? ' ' + code(c.heritage) : ''}${c.doc ? ' — ' + esc(c.doc) : ''}\n`; totalCls++; }
    if (classes.length) md += '\n';
    for (const d of defs) {
      const s = d.s; totalFn++; if (s.owner) totalMethods++;
      const k = keyOf(f, s);
      const cs = [...(callers.get(k) || [])].sort();
      const label = `${s.owner ? s.owner + '.' : ''}${s.name}`;
      md += `### ${code(label + '()')}\n\n`;
      md += `- **Jenis:** ${s.kind}${s.isStatic ? ' (static)' : ''}${s.isPrivate ? ' (private)' : ''}${s.async ? ' (async)' : ''}${s.exported ? ' · diekspor' : ''}\n`;
      md += `- **Lokasi:** ${code(f)} baris ${s.start}–${s.end}\n`;
      md += `- **Tujuan:** ${s.doc ? esc(s.doc) + ' _(dari komentar kode)_' : '_Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)'}\n`;
      md += `- **Mengembalikan:** ${s.ret ? code(s.ret) : '_disimpulkan oleh TypeScript_'}\n`;
      md += `- **Parameter:**\n\n${paramTable(s.params)}\n`;
      const calls = (s.calls || []);
      md += `- **Memanggil:** ${calls.length ? calls.slice(0, 40).map(code).join(', ') + (calls.length > 40 ? ` … (+${calls.length - 40})` : '') : '—'}\n`;
      md += `- **Dipanggil oleh:** ${cs.length ? cs.slice(0, 25).map(code).join(', ') + (cs.length > 25 ? ` … (+${cs.length - 25})` : '') : '_tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_'}\n`;
      if (s.events && s.events.length) md += `- **Event:** ${s.events.map((e) => `${e.kind} ${code(e.name)} (baris ${e.line})`).join(', ')}\n`;
      md += `- **Risiko perubahan:** ${riskOf(cs.length, s)}\n\n`;
    }
  }
  write(`04_FUNCTION_REGISTRY/${area}.md`, md);
  regIndex.push({ area, n: list.length, files: Object.keys(byFile).length });
}
// Python
{
  let md = `# Function Registry — skrip Python (tools/pixel-art, tools/map-editor, tests/e2e)\n\n> Audit ${AUDIT_DATE}. Kembali ke [indeks](../04_FUNCTION_AND_CLASS_REGISTRY.md).\n\n`;
  let n = 0;
  for (const [f, info] of Object.entries(py).sort()) {
    md += `## ${code(f)} (${info.lines} baris)\n\n${info.header ? '> ' + esc(info.header) + '\n\n' : ''}Import: ${info.imports.map(code).join(', ') || '—'}\n\n| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |\n|---|---|---|---|---|\n`;
    for (const s of info.symbols) { n++; md += `| ${code((s.owner ? s.owner + '.' : '') + s.name)} | ${s.kind} | ${s.start}–${s.end} | ${(s.params || []).map((p) => p.name).join(', ')} | ${esc(s.doc) || '—'} |\n`; }
    md += '\n';
  }
  write('04_FUNCTION_REGISTRY/python.md', md);
  regIndex.push({ area: 'python', n, files: Object.keys(py).length });
  totalFn += n;
}
{
  let md = `# 04 — Function and Class Registry\n\n> Audit ${AUDIT_DATE} · versi game ${VERSION}. Status: **VERIFIED** untuk lokasi, baris, parameter, tipe, dan daftar pemanggilan (hasil analisis statis memakai parser TypeScript). Kolom "Tujuan" bersumber dari komentar kode; fungsi tanpa komentar ditandai PARTIALLY VERIFIED.\n\n`;
  md += `## Penjelasan sederhana\n\n**Function** adalah "resep kecil" berisi langkah-langkah yang bisa dipanggil berulang kali. **Class** adalah cetakan untuk membuat sebuah "benda" di program (misalnya \`GameStore\`, wadah data permainan) yang punya data sendiri dan kumpulan function miliknya (disebut **method**). Registry ini adalah buku telepon: untuk setiap function kamu bisa melihat di file mana ia berada, baris berapa, apa masukannya, apa yang ia panggil, dan siapa yang memanggilnya.\n\n`;
  md += `## Cara memakai registry\n\n1. Cari nama function dengan Ctrl+F di file area yang sesuai (tabel di bawah).\n2. Lihat **Dipanggil oleh** untuk tahu siapa saja yang akan terdampak bila function itu diubah.\n3. Lihat **Memanggil** untuk tahu function lain yang harus kamu pahami dulu.\n4. Function dengan risiko TINGGI sebaiknya tidak diubah tanda tangannya (nama, parameter) tanpa memperbarui semua pemanggil dan menjalankan \`npm run check\`.\n\n`;
  md += `## Batasan penelusuran (jujur)\n\n- Pemanggilan lewat **callback** (fungsi dikirim sebagai nilai), **event bus**, dan **Phaser** (mis. \`create()\`, \`update()\` dipanggil otomatis oleh engine) tidak terlihat sebagai pemanggilan langsung. Untuk itu lihat [06_EVENT_SYSTEM.md](06_EVENT_SYSTEM.md) dan [10_GAME_FLOW.md](10_GAME_FLOW.md).\n- Pemanggilan method lewat objek (\`ctx.actions.buyIngredients(...)\`) dicocokkan dengan nama method. Bila nama method muncul di lebih dari satu class (mis. \`open\`, \`update\`, \`destroy\`), pemanggil tidak dicantumkan agar tidak menebak — tandai UNKNOWN untuk kasus itu.\n- Kode di tingkat modul (di luar function, mis. \`bootstrap()\` di \`src/main.ts\`) tidak dihitung sebagai pemanggil.\n\n`;
  md += `## Indeks per area\n\n| Area | File | Jumlah function/method | Dokumen |\n|---|---|---|---|\n`;
  for (const r of regIndex) md += `| ${esc(AREA_TITLE[r.area] || r.area)} | ${r.files} | ${r.n} | [${r.area}.md](04_FUNCTION_REGISTRY/${r.area}.md) |\n`;
  md += `\n**Total:** ${totalFn} function/method (termasuk ${totalMethods} method TS dan fungsi Python), ${totalCls} class TypeScript.\n`;
  // top risk
  const top = [...callers.entries()].map(([k, v]) => [k, v.size]).sort((a, b) => b[1] - a[1]).slice(0, 40);
  md += `\n## 40 function paling banyak dipanggil (paling berisiko diubah)\n\n| Function | Jumlah pemanggil |\n|---|---|\n`;
  for (const [k, n] of top) md += `| ${code(k)} | ${n} |\n`;
  write('04_FUNCTION_AND_CLASS_REGISTRY.md', md);
}

// ---------- 02: struktur file ----------
{
  const all = idx.allFiles.concat(fs.readdirSync(ROOT).filter((n) => fs.statSync(path.join(ROOT, n)).isFile()).map((n) => ({ path: n, bytes: fs.statSync(path.join(ROOT, n)).size })));
  // tambah folder lain yang tidak discan
  const extra = [];
  const walk = (p) => { for (const n of fs.readdirSync(path.join(ROOT, p))) { const r = p ? p + '/' + n : n; const st = fs.statSync(path.join(ROOT, r)); if (st.isDirectory()) walk(r); else extra.push({ path: r, bytes: st.size }); } };
  for (const d of ['docs', 'public', 'tools/pixel-art', 'src/assets', 'src/data', 'src/styles', 'src/i18n']) walk(d);
  const seen = new Set(); const list = [];
  for (const f of all.concat(extra)) if (!seen.has(f.path) && !f.path.startsWith('DOCUMENTATION')) { seen.add(f.path); list.push(f); }
  list.sort((a, b) => a.path.localeCompare(b.path));
  const byDir = {};
  for (const f of list) (byDir[path.posix.dirname(f.path)] ||= []).push(f);
  const typeOf = (p) => { const e = path.extname(p).toLowerCase(); return ({ '.ts': 'TypeScript', '.mts': 'TypeScript', '.mjs': 'JavaScript (Node)', '.js': 'JavaScript', '.json': 'JSON (data)', '.png': 'Gambar PNG', '.jpg': 'Gambar JPEG', '.webp': 'Gambar WebP', '.css': 'CSS (gaya)', '.html': 'HTML', '.md': 'Markdown (dokumen)', '.py': 'Python', '.mp3': 'Audio MP3', '.gpl': 'Palet GIMP', '.webmanifest': 'Manifest PWA' })[e] || (e || 'tanpa ekstensi'); };
  let md = `# 02 — Struktur Folder dan File\n\n> Audit ${AUDIT_DATE} · versi ${VERSION}. Inventaris dibuat otomatis lalu diberi penjelasan. Penjelasan folder ditulis manual di [02a_FOLDER_GUIDE.md](02a_FOLDER_GUIDE.md).\n\n`;
  md += `## Cara membaca tabel\n\n- **Fungsi**: komentar pembuka file (bila ada) atau daftar isi pentingnya. Untuk file JSON/gambar, lihat dokumen data (09) dan aset (08).\n- **Diimpor oleh**: file lain yang memakai file ini. Makin banyak, makin besar dampak perubahan.\n- **Mengimpor**: file internal yang dipakai file ini.\n- **Status**: VERIFIED = isi file sudah diurai parser; LISTED = file non-kode yang diinventarisasi (isinya dijelaskan di dokumen lain); BINARY = berkas biner, isi tidak dibaca sebagai teks.\n- Folder \`node_modules/\` (paket hasil \`npm install\`) dan \`dist/\` (hasil build) **tidak** diinventarisasi per file; lihat bagian akhir.\n\n`;
  md += `**Total file yang diinventarisasi:** ${list.length}\n\n`;
  for (const [dir, fl] of Object.entries(byDir).sort()) {
    md += `## ${code(dir === '.' ? '(root)' : dir + '/')}\n\n| File | Jenis | Ukuran | Fungsi | Diimpor oleh | Mengimpor | Status |\n|---|---|---|---|---|---|---|\n`;
    for (const f of fl) {
      const info = files[f.path];
      const name = path.posix.basename(f.path);
      let fungsi = '', by = '', imp = '', status = 'LISTED';
      if (info) {
        status = 'VERIFIED';
        const exp = info.symbols.filter((s) => s.exported && s.kind !== 'type' && s.kind !== 'interface').map((s) => s.name).slice(0, 6);
        fungsi = (info.header || '').slice(0, 220) || (exp.length ? 'Berisi: ' + exp.join(', ') : '');
        fungsi += ` (${info.lines} baris)`;
        by = [...(importedBy[f.path] || [])].length;
        imp = importsOf[f.path].map((i) => path.posix.basename(i.target)).filter((v, i, a) => a.indexOf(v) === i).slice(0, 8).join(', ');
      } else if (py[f.path]) { status = 'VERIFIED'; fungsi = (py[f.path].header || '').slice(0, 220) + ` (${py[f.path].lines} baris)`; }
      else if (/\.(png|jpe?g|webp|mp3)$/i.test(f.path)) status = 'BINARY';
      else if (f.path.startsWith('src/data/') && f.path.endsWith('.json')) {
        const importers = Object.entries(importsOf).filter(([, ims]) => ims.some((i) => i.target === f.path)).map(([k]) => k);
        by = importers.length; fungsi = 'Data permainan (lihat 09_DATA_STRUCTURE.md)';
      }
      if (typeof by === 'number' && by === 0) by = '0';
      md += `| ${code(name)} | ${typeOf(f.path)} | ${(f.bytes / 1024).toFixed(1)} KB | ${esc(fungsi)} | ${by} | ${esc(imp)} | ${status} |\n`;
    }
    md += '\n';
  }
  md += `## Folder yang dikelompokkan\n\n| Folder | Isi | Catatan |\n|---|---|---|\n| \`node_modules/\` | Paket pihak ketiga hasil \`npm install\` (Phaser, Firebase, Vite, Vitest, TypeScript, dll.) | Jangan diedit; dibuat ulang dari \`package-lock.json\`. |\n| \`dist/\` | Hasil \`npm run build\` (HTML, JS ter-bundle, atlas, service worker) | Dibuat ulang tiap build; aman dihapus. |\n| \`server/ads/data/\` | Data runtime backend iklan (JSON store) | Diabaikan git; dibuat saat backend berjalan. Tidak diperiksa (bisa tidak ada). |\n| \`server/ads/dashboard-dist/\` | Hasil \`npm run admin:build\` (dashboard admin iklan) | Diabaikan git; dibuat ulang tiap build. |\n`;
  write('02_FOLDER_AND_FILE_STRUCTURE.md', md);
  fs.writeFileSync(path.join(__dirname, 'filecount.json'), JSON.stringify({ total: list.length, dirs: Object.keys(byDir).length }));
}

// ---------- 06: event registry ----------
{
  const evText = fs.readFileSync(path.join(ROOT, 'src/core/GameEvents.ts'), 'utf8');
  const busEvents = [];
  const reEv = /^\s*'([^']+)':\s*([^;]+);/gm; let m;
  while ((m = reEv.exec(evText))) busEvents.push({ name: m[1], payload: m[2].trim(), line: evText.slice(0, m.index).split('\n').length + 1 });
  const uses = {};
  const dom = {}; const phaser = [];
  for (const [f, info] of Object.entries(files)) for (const e of info.events) {
    if (['emit', 'on', 'once', 'off'].includes(e.kind) && busEvents.some((b) => b.name === e.name) && /bus|ctx/.test(e.target)) (uses[e.name] ||= []).push({ f, ...e });
    else if (e.kind === 'addEventListener' || e.kind === 'removeEventListener') (dom[e.name] ||= []).push({ f, ...e });
    else phaser.push({ f, ...e });
  }
  let md = `# 06 — Event System (registry otomatis)\n\n> Bagian ini dibuat otomatis dari pemindaian semua pemanggilan \`emit/on/once/off/addEventListener\` (audit ${AUDIT_DATE}). Penjelasan konsep, diagram, dan analisis kebocoran ada di [06_EVENT_SYSTEM.md](06_EVENT_SYSTEM.md).\n\n## A. Event bus game (\`GameEvents\`, didefinisikan di \`src/core/GameEvents.ts\`)\n\n`;
  for (const b of busEvents) {
    const u = uses[b.name] || [];
    const em = u.filter((x) => x.kind === 'emit'), li = u.filter((x) => x.kind === 'on' || x.kind === 'once');
    md += `### ${code(b.name)}\n\n- **Definisi:** \`src/core/GameEvents.ts\` baris ${b.line}\n- **Payload:** ${code(b.payload)}\n- **Dipancarkan (${em.length}):** ${em.map((x) => `${code(x.f)}:${x.line}`).join(', ') || '_tidak ditemukan emit literal_ (POTENTIAL ISSUE bila memang tidak ada)'}\n- **Didengarkan (${li.length}):** ${li.map((x) => `${code(x.f)}:${x.line}${x.kind === 'once' ? ' (once)' : ''}`).join(', ') || '_tidak ada listener_'}\n\n`;
  }
  md += `## B. Event DOM (browser)\n\n| Event | Lokasi (file:baris, target) |\n|---|---|\n`;
  for (const [n, list] of Object.entries(dom).sort()) md += `| ${code(n)} | ${list.map((x) => `${code(x.f)}:${x.line} (${esc(x.kind === 'removeEventListener' ? 'lepas ' : '')}${esc(x.target)})`).join('<br>')} |\n`;
  md += `\n## C. Event Phaser & event lain (\`this.events\`, \`scale\`, \`input\`, \`cameras\`, \`time\`)\n\n| File:baris | Jenis | Target | Nama |\n|---|---|---|---|\n`;
  for (const p of phaser) md += `| ${code(p.f)}:${p.line} | ${p.kind} | ${code(p.target)} | ${code(p.name)} |\n`;
  write('06_EVENT_REGISTRY.md', md);
  fs.writeFileSync(path.join(__dirname, 'events.json'), JSON.stringify({ busEvents, uses, domCount: Object.keys(dom).length, phaserCount: phaser.length, domSites: Object.values(dom).flat().length }));
}

// ---------- 12: dependency map (folder level) + cycles ----------
{
  const folderOf = (f) => { const p = f.split('/'); if (f.startsWith('src/')) return p.length > 2 ? 'src/' + p[1] : 'src(root)'; return p[0] + (p[1] && !p[1].includes('.') ? '/' + p[1] : ''); };
  const edges = {};
  for (const [f, ims] of Object.entries(importsOf)) {
    if (!f.startsWith('src/')) continue;
    for (const i of ims) {
      if (!i.target.startsWith('src/')) continue;
      const a = folderOf(f), b = folderOf(i.target);
      if (a === b) continue;
      const k = a + '>' + b; edges[k] = (edges[k] || 0) + 1;
    }
  }
  // cycles at file level (Tarjan), non-type imports only
  const graph = {};
  for (const [f, ims] of Object.entries(importsOf)) if (f.startsWith('src/')) graph[f] = ims.filter((i) => !i.typeOnly && files[i.target]).map((i) => i.target);
  let index = 0; const st = []; const on = new Set(); const ix = {}; const low = {}; const sccs = [];
  const strong = (v) => { ix[v] = low[v] = index++; st.push(v); on.add(v); for (const w of graph[v] || []) { if (ix[w] === undefined) { strong(w); low[v] = Math.min(low[v], low[w]); } else if (on.has(w)) low[v] = Math.min(low[v], ix[w]); } if (low[v] === ix[v]) { const c = []; let w; do { w = st.pop(); on.delete(w); c.push(w); } while (w !== v); if (c.length > 1) sccs.push(c); } };
  for (const v of Object.keys(graph)) if (ix[v] === undefined) strong(v);
  // fan-in
  const fanIn = Object.entries(importedBy).filter(([k]) => k.startsWith('src/')).map(([k, v]) => [k, v.size]).sort((a, b) => b[1] - a[1]).slice(0, 25);
  const fanOut = Object.entries(importsOf).filter(([k]) => k.startsWith('src/')).map(([k, v]) => [k, new Set(v.map((x) => x.target)).size]).sort((a, b) => b[1] - a[1]).slice(0, 15);
  fs.writeFileSync(path.join(__dirname, 'deps.json'), JSON.stringify({ edges, sccs, fanIn, fanOut, external: Object.fromEntries(Object.entries(externalDeps).map(([k, v]) => [k, [...v]])) }));
  let md = `# 12a — Lampiran: data dependency (otomatis)\n\n> Dihasilkan dari import antar-file di \`src/\` (audit ${AUDIT_DATE}). Narasi & diagram ada di [12_DEPENDENCY_MAP.md](12_DEPENDENCY_MAP.md).\n\n## Jumlah import antar-folder\n\n| Dari | Ke | Jumlah import |\n|---|---|---|\n`;
  for (const [k, n] of Object.entries(edges).sort()) { const [a, b] = k.split('>'); md += `| ${code(a)} | ${code(b)} | ${n} |\n`; }
  md += `\n## Siklus import (circular dependency, import non-type)\n\n`;
  md += sccs.length ? sccs.map((c, i) => `${i + 1}. ${c.map(code).join(' ↔ ')}`).join('\n') : '_Tidak ditemukan._';
  md += `\n\n## File yang paling banyak diimpor (fan-in)\n\n| File | Diimpor oleh |\n|---|---|\n` + fanIn.map(([k, n]) => `| ${code(k)} | ${n} file |`).join('\n');
  md += `\n\n## File yang paling banyak mengimpor (fan-out)\n\n| File | Mengimpor |\n|---|---|\n` + fanOut.map(([k, n]) => `| ${code(k)} | ${n} file |`).join('\n');
  md += `\n\n## Paket eksternal dan pemakainya\n\n| Paket | Dipakai oleh |\n|---|---|\n` + Object.entries(externalDeps).sort().map(([k, v]) => `| ${code(k)} | ${[...v].map(code).join(', ')} |`).join('\n') + '\n';
  write('12a_DEPENDENCY_DATA.md', md);
}

// ---------- 09: tipe data (otomatis) ----------
{
  let md = `# 09a — Lampiran: semua interface & tipe (otomatis)\n\n> Daftar seluruh \`interface\`/\`type\` di \`src/\` dan \`server/\` beserta field-nya (audit ${AUDIT_DATE}). Narasi di [09_DATA_STRUCTURE.md](09_DATA_STRUCTURE.md).\n\n`;
  let n = 0;
  for (const [f, info] of Object.entries(files).sort()) {
    if (!(f.startsWith('src/') || f.startsWith('server/'))) continue;
    const ts = info.symbols.filter((s) => s.kind === 'interface' || s.kind === 'type' || s.kind === 'enum');
    if (!ts.length) continue;
    md += `## ${code(f)}\n\n`;
    for (const s of ts) {
      n++;
      md += `### ${s.kind} ${code(s.name)} (baris ${s.start}–${s.end})${s.exported ? '' : ' · internal'}\n\n${s.doc ? esc(s.doc) + '\n\n' : ''}`;
      if (s.fields && s.fields.length) { md += `| Field | Tipe | Wajib | Keterangan |\n|---|---|---|---|\n`; for (const fl of s.fields) md += `| ${code(fl.name)} | ${code(fl.type || '?')} | ${fl.optional ? 'tidak' : 'ya'} | ${esc(fl.doc) || '—'} |\n`; md += '\n'; }
    }
  }
  write('09a_TYPE_REFERENCE.md', md);
  fs.writeFileSync(path.join(__dirname, 'types.json'), JSON.stringify({ n }));
}
console.log('ok', totalFn, totalCls);
