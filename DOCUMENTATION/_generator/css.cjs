const fs=require('fs'),path=require('path');const ROOT=process.argv[2];
const css=fs.readFileSync(path.join(ROOT,'src/styles/main.css'),'utf8');
const PROPS=['position','display','top','right','bottom','left','inset','width','height','max-width','max-height','min-width','margin','padding','transform','z-index','flex-direction','justify-content','align-items','grid-template-columns','gap'];
// simple parser
const rules=[];let i=0,line=1;const stack=[];let buf='';let bufLine=1;
for(;i<css.length;i++){const ch=css[i];if(ch==='\n')line++;
 if(css.startsWith('/*',i)){const e=css.indexOf('*/',i+2);for(let k=i;k<e;k++)if(css[k]==='\n')line++;i=e+1;continue;}
 if(ch==='{'){const sel=buf.trim();stack.push({sel,line:bufLine,body:''});buf='';continue;}
 if(ch==='}'){const r=stack.pop();if(!r)continue;if(r.sel.startsWith('@')){}else{const media=stack.filter(s=>s.sel.startsWith('@')).map(s=>s.sel).join(' ');rules.push({sel:r.sel,line:r.line,media,body:buf});}
  buf='';continue;}
 if(!buf.trim())bufLine=line; buf+=ch;
 if(ch===';'&&stack.length&&!stack[stack.length-1].sel.startsWith('@')){stack[stack.length-1].body+=buf;}
}
// fix: body accumulate: recompute body from text between braces simply
const out=[];
for(const r of rules){const decl={};for(const d of (r.body||'').split(';')){const m=d.split(':');if(m.length<2)continue;const k=m[0].trim();if(PROPS.includes(k))decl[k]=m.slice(1).join(':').trim();}
 if(Object.keys(decl).length)out.push({...r,decl});}
// usage: which ts file uses class
const src={};const walk=p=>{for(const n of fs.readdirSync(p)){const q=path.join(p,n);if(fs.statSync(q).isDirectory())walk(q);else if(n.endsWith('.ts'))src[path.relative(ROOT,q)]=fs.readFileSync(q,'utf8');}};walk(path.join(ROOT,'src'));
function users(sel){const m=sel.match(/[.#]([a-zA-Z][\w-]*)/);if(!m)return[];const c=m[1];if(['app','game-root','ui-root'].includes(c))return['index.html'];return Object.keys(src).filter(f=>new RegExp('[\'"` ]'+c.replace(/-/g,'\\-')+'[\'"` ]').test(src[f])).slice(0,4);}
let md=`# 07b — Lampiran: Peta posisi CSS (otomatis)\n\n> Setiap aturan di \`src/styles/main.css\` yang mengatur posisi/ukuran/tata letak (audit 2026-11-30). Kolom "Media" menunjukkan aturan khusus layar tertentu (mis. \`@media (max-width: 640px)\` = ponsel). Kolom "Dibuat oleh" = file TypeScript yang memakai nama class itu. Penjelasan di [07_UI/README.md](README.md).\n\n| Baris | Selector | Media | Deklarasi tata letak | Dibuat oleh |\n|---|---|---|---|---|\n`;
for(const r of out){md+=`| ${r.line} | \`${r.sel.replace(/\s+/g,' ').replace(/\|/g,'\\|').slice(0,90)}\` | ${r.media?'`'+r.media.replace(/\|/g,'\\|')+'`':'—'} | ${Object.entries(r.decl).map(([k,v])=>`${k}: ${v}`).join('; ').replace(/\|/g,'\\|')} | ${users(r.sel).map(u=>'`'+u+'`').join(', ')||'—'} |\n`;}
fs.mkdirSync(path.join(ROOT,'DOCUMENTATION/07_UI'),{recursive:true});
fs.writeFileSync(path.join(ROOT,'DOCUMENTATION/07_UI/07b_CSS_POSITION_MAP.md'),md);
const medias=[...new Set(out.map(r=>r.media).filter(Boolean))];console.log(out.length,rules.length,medias);
