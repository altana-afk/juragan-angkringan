// Ekstraktor statis: membaca source TS proyek dan menghasilkan index JSON.
// Tidak mengubah file proyek apa pun.
const ts = require('typescript');
const fs = require('fs');
const path = require('path');

const ROOT = process.argv[2];
const OUT = process.argv[3];
const SCAN = ['src', 'server', 'tools/map-editor', 'tools/assets', 'scripts', 'tests', 'pwa', 'vite.config.ts', 'vite.editor.config.ts', 'vitest.config.ts'];

function walk(p, acc) {
  const abs = path.join(ROOT, p);
  if (!fs.existsSync(abs)) return;
  const st = fs.statSync(abs);
  if (st.isFile()) { acc.push(p); return; }
  for (const n of fs.readdirSync(abs)) {
    if (n === 'node_modules' || (n === 'data' || n === 'dashboard-dist') && p === 'server/ads') continue;
    walk(path.join(p, n), acc);
  }
}
const files = [];
for (const s of SCAN) walk(s, files);
const codeFiles = files.filter((f) => /\.(ts|mts|mjs|js)$/.test(f) && !f.endsWith('.d.ts'));

const EVENT_RE_OBJ = /(bus|events|ctx\.bus|this\.bus|scene\.events|this\.events|game\.events)$/;

function jsdoc(node, sf) {
  const ranges = ts.getLeadingCommentRanges(sf.text, node.pos) || [];
  const docs = ranges.map((r) => sf.text.slice(r.pos, r.end)).filter((t) => t.startsWith('/**') || t.startsWith('//'));
  if (!docs.length) return '';
  const last = docs[docs.length - 1];
  return last.replace(/^\/\*\*|\*\/$/g, '').split('\n').map((l) => l.replace(/^\s*(\*|\/\/)\s?/, '').trim()).filter(Boolean).join(' ').slice(0, 400);
}
function line(sf, pos) { return sf.getLineAndCharacterOfPosition(pos).line + 1; }
function params(fn, sf) {
  return (fn.parameters || []).map((p) => ({
    name: p.name.getText(sf),
    type: p.type ? p.type.getText(sf).replace(/\s+/g, ' ').slice(0, 120) : '',
    def: p.initializer ? p.initializer.getText(sf).replace(/\s+/g, ' ').slice(0, 60) : '',
    optional: !!p.questionToken,
  }));
}
function calls(body, sf) {
  const out = new Set();
  const events = [];
  if (!body) return { calls: [], events };
  const visit = (n) => {
    if (ts.isCallExpression(n)) {
      const e = n.expression;
      let name = '';
      if (ts.isIdentifier(e)) name = e.text;
      else if (ts.isPropertyAccessExpression(e)) name = e.name.text;
      if (name) out.add(name);
      if (ts.isPropertyAccessExpression(e) && ['emit', 'on', 'once', 'off', 'addEventListener', 'removeEventListener'].includes(e.name.text)) {
        const a0 = n.arguments[0];
        if (a0 && (ts.isStringLiteral(a0) || ts.isNoSubstitutionTemplateLiteral(a0))) {
          events.push({ kind: e.name.text, target: e.expression.getText(sf).slice(0, 60), name: a0.text, line: line(sf, n.getStart(sf)) });
        } else if (a0 && ts.isPropertyAccessExpression(a0)) {
          events.push({ kind: e.name.text, target: e.expression.getText(sf).slice(0, 60), name: a0.getText(sf), line: line(sf, n.getStart(sf)) });
        }
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(body);
  return { calls: [...out].sort(), events };
}

const index = { files: {} };
for (const rel of codeFiles) {
  const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, rel.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const info = { lines: text.split('\n').length, header: '', imports: [], exports: [], symbols: [], events: [], storeReasons: [] };
  // header comment
  const first = sf.statements[0];
  if (first) info.header = jsdoc(first, sf);
  const fileEvents = calls(sf, sf).events;
  info.events = fileEvents;
  // store.update('reason'
  const re = /\.update\(\s*'([^']+)'/g; let m;
  while ((m = re.exec(text))) info.storeReasons.push({ reason: m[1], line: text.slice(0, m.index).split('\n').length });

  const addFn = (kind, name, node, fn, owner) => {
    const c = calls(fn.body, sf);
    info.symbols.push({
      kind, name, owner: owner || '', start: line(sf, node.getStart(sf)), end: line(sf, node.end),
      doc: jsdoc(node, sf), params: params(fn, sf),
      ret: fn.type ? fn.type.getText(sf).replace(/\s+/g, ' ').slice(0, 140) : '',
      exported: !!(node.modifiers || []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword),
      isStatic: !!(node.modifiers || []).some((m) => m.kind === ts.SyntaxKind.StaticKeyword),
      isPrivate: !!(node.modifiers || []).some((m) => m.kind === ts.SyntaxKind.PrivateKeyword) || (name || '').startsWith('#'),
      async: !!(node.modifiers || fn.modifiers || []).some((m) => m.kind === ts.SyntaxKind.AsyncKeyword),
      calls: c.calls, events: c.events,
    });
  };
  for (const st of sf.statements) {
    const exported = !!(st.modifiers || []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (ts.isImportDeclaration(st)) {
      const spec = st.moduleSpecifier.text;
      const names = [];
      const cl = st.importClause;
      if (cl) {
        if (cl.name) names.push(cl.name.text);
        if (cl.namedBindings) {
          if (ts.isNamespaceImport(cl.namedBindings)) names.push('* as ' + cl.namedBindings.name.text);
          else for (const e of cl.namedBindings.elements) names.push(e.name.text);
        }
      }
      info.imports.push({ spec, names, typeOnly: !!(cl && cl.isTypeOnly) });
    } else if (ts.isFunctionDeclaration(st) && st.name) {
      addFn('function', st.name.text, st, st);
    } else if (ts.isClassDeclaration(st) && st.name) {
      const heritage = (st.heritageClauses || []).map((h) => h.getText(sf)).join(' ');
      info.symbols.push({ kind: 'class', name: st.name.text, start: line(sf, st.getStart(sf)), end: line(sf, st.end), doc: jsdoc(st, sf), heritage, exported, members: [] });
      for (const mem of st.members) {
        const mname = mem.name ? mem.name.getText(sf) : 'constructor';
        if (ts.isMethodDeclaration(mem) || ts.isConstructorDeclaration(mem) || ts.isGetAccessor(mem) || ts.isSetAccessor(mem)) {
          const k = ts.isConstructorDeclaration(mem) ? 'constructor' : ts.isGetAccessor(mem) ? 'getter' : ts.isSetAccessor(mem) ? 'setter' : 'method';
          addFn(k, mname, mem, mem, st.name.text);
        } else if (ts.isPropertyDeclaration(mem) && mem.initializer && (ts.isArrowFunction(mem.initializer) || ts.isFunctionExpression(mem.initializer))) {
          addFn('method', mname, mem, mem.initializer, st.name.text);
        }
      }
    } else if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) {
        const nm = d.name.getText(sf);
        if (d.initializer && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer))) {
          addFn('function', nm, st, d.initializer);
          info.symbols[info.symbols.length - 1].exported = exported;
        } else {
          let k = 'const';
          if (d.initializer && ts.isObjectLiteralExpression(d.initializer)) {
            k = 'object';
            // object methods
            for (const p of d.initializer.properties) {
              if ((ts.isMethodDeclaration(p)) || (ts.isPropertyAssignment(p) && p.initializer && (ts.isArrowFunction(p.initializer) || ts.isFunctionExpression(p.initializer)))) {
                addFn('method', p.name.getText(sf), p, ts.isMethodDeclaration(p) ? p : p.initializer, nm);
              }
            }
          }
          info.symbols.push({ kind: k, name: nm, start: line(sf, st.getStart(sf)), end: line(sf, st.end), doc: jsdoc(st, sf), exported, type: d.type ? d.type.getText(sf).slice(0, 100) : '' });
        }
      }
    } else if (ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isEnumDeclaration(st)) {
      const k = ts.isInterfaceDeclaration(st) ? 'interface' : ts.isEnumDeclaration(st) ? 'enum' : 'type';
      const fields = [];
      if (ts.isInterfaceDeclaration(st)) for (const mem of st.members) {
        if (mem.name) fields.push({ name: mem.name.getText(sf), type: mem.type ? mem.type.getText(sf).replace(/\s+/g, ' ').slice(0, 120) : '', optional: !!mem.questionToken, doc: jsdoc(mem, sf), line: line(sf, mem.getStart(sf)) });
      }
      info.symbols.push({ kind: k, name: st.name.text, start: line(sf, st.getStart(sf)), end: line(sf, st.end), doc: jsdoc(st, sf), exported, fields });
    }
  }
  index.files[rel] = info;
}
// semua file (non-code juga)
index.allFiles = files.map((f) => ({ path: f, bytes: fs.statSync(path.join(ROOT, f)).size }));
fs.writeFileSync(OUT, JSON.stringify(index));
console.log('files', codeFiles.length, 'symbols', Object.values(index.files).reduce((a, f) => a + f.symbols.length, 0));
