import json, os, sys, re, glob
from PIL import Image
root=sys.argv[1]; out=os.path.join(root,'DOCUMENTATION','08_ASSETS'); os.makedirs(out,exist_ok=True)
# source text for usage lookup
src={}
for dp,_,fs in os.walk(os.path.join(root,'src')):
    if 'assets' in dp.split(os.sep): continue
    for f in fs:
        if f.endswith(('.ts','.json')): src[os.path.relpath(os.path.join(dp,f),root)]=open(os.path.join(dp,f),encoding='utf8').read()
def users(key):
    return sorted(p for p,t in src.items() if ("'"+key+"'") in t or ('"'+key+'"') in t or ('`'+key+'`') in t)
def kb(p): return f"{os.path.getsize(p)/1024:.1f} KB"
md=["# 08 — Katalog Aset (otomatis)\n","> Audit 2026-11-30. Dimensi & ukuran dibaca langsung dari file (PIL). Aset asli **tidak** diubah. Penjelasan pipeline ada di [ASSET_PIPELINE.md](ASSET_PIPELINE.md). Katalog visual: [catalog.html](catalog.html).\n"]
html=['<!doctype html><meta charset="utf-8"><title>Katalog Aset Juragan Angkringan</title><style>body{font-family:system-ui;background:#1c1830;color:#eee;margin:24px}h2{border-bottom:1px solid #555}.g{display:flex;flex-wrap:wrap;gap:12px}.c{background:#2a2445;padding:8px;border-radius:6px;max-width:360px}.c img{image-rendering:pixelated;max-width:340px;max-height:240px;display:block;background:repeating-conic-gradient(#3a3355 0 25%,#2a2445 0 50%) 0 0/16px 16px}small{color:#bbb}</style><h1>Katalog Aset — gambar induk (src/assets/art)</h1><p>Halaman ini memuat gambar langsung dari folder proyek; buka dari folder DOCUMENTATION/08_ASSETS.</p>']
total=0
md.append("## A. Gambar induk (src/assets/art/&lt;grup&gt;/&lt;nama&gt;.png + .json)\n\nSetiap PNG induk adalah *sprite sheet* (lembar berisi banyak frame dalam grid). File .json pasangannya menyebut nama frame, jangkar, kunci sprite game, animasi, dan metadata (lampu, asap, area iklan).\n")
for g in sorted(os.listdir(os.path.join(root,'src/assets/art'))):
    gd=os.path.join(root,'src/assets/art',g)
    md.append(f"\n### Grup `{g}`\n\n| Aset | Dimensi PNG | Ukuran | Frame (ukuran × jumlah) | Kunci sprite game | Animasi | Kegunaan (field `usage`) | Dirujuk di kode |\n|---|---|---|---|---|---|---|---|")
    html.append(f'<h2>{g}</h2><div class="g">')
    for f in sorted(os.listdir(gd)):
        if not f.endswith('.png'): continue
        total+=1
        p=os.path.join(gd,f); j=p[:-4]+'.json'
        w,h=Image.open(p).size
        meta=json.load(open(j,encoding='utf8')) if os.path.exists(j) else {}
        sprites=meta.get('sprites',{}) or {}
        anims=meta.get('animations',{}) or {}
        keys=list(sprites.keys())
        used=set()
        for k in keys[:400]:
            for u in users(k): used.add(u)
        # dynamic prefixes
        dyn=''
        if not used and keys:
            pref=re.sub(r'[_0-9]+$','',keys[0]).rsplit('_',1)[0]
            dyn=f"kunci dibentuk dinamis (awalan `{pref}`?) — UNKNOWN per kunci"
        md.append(f"| `{g}/{f}` | {w}×{h} | {kb(p)} | {meta.get('frameWidth','?')}×{meta.get('frameHeight','?')} × {len(meta.get('frames',[]))} | {len(keys)} ({', '.join('`'+k+'`' for k in keys[:4])}{'…' if len(keys)>4 else ''}) | {len(anims)} | {str(meta.get('usage','—')).replace('|','/')[:160]} | {', '.join('`'+u+'`' for u in sorted(used)[:5]) or dyn or '—'} |")
        html.append(f'<div class="c"><img src="../../src/assets/art/{g}/{f}" alt="{f}"><b>{g}/{f}</b><br><small>{w}×{h}px · {len(meta.get("frames",[]))} frame · {len(keys)} sprite · {len(anims)} animasi</small></div>')
    html.append('</div>')
md.append("\n## B. Atlas hasil pack (src/assets/atlas) — yang benar-benar dimuat game\n\n| Atlas | Dimensi | Ukuran | Frame | Sprite | Animasi | Density |\n|---|---|---|---|---|---|---|")
for f in sorted(glob.glob(os.path.join(root,'src/assets/atlas/*.json'))):
    d=json.load(open(f,encoding='utf8')); p=f[:-5]+'.png'; w,h=Image.open(p).size
    md.append(f"| `{os.path.basename(p)}` + `.json` | {w}×{h} | {kb(p)} | {len(d.get('frames',{}))} | {len(d.get('sprites',{}))} | {len(d.get('animations',{}))} | {d.get('density')} |")
md.append("\n## C. Aset lain\n\n| Aset | Format | Dimensi | Ukuran | Kegunaan | Dipakai oleh |\n|---|---|---|---|---|---|")
others=[('src/assets/audio/jangkrik.mp3','MP3','—','Suara jangkrik (ambience malam)','`src/audio/AudioSystem.ts` baris 2 (import `?url`), diputar saat sesi berjualan'),
('src/assets/palette/cozy-night.json','JSON','—','Palet warna resmi pixel art','`tools/pixel-art/*.py`, `tools/assets/pack.ts` (dicatat di atlas sebagai `palette`)'),
('src/assets/palette/cozy-night.gpl','GPL (GIMP/Aseprite)','—','Palet yang sama untuk aplikasi gambar','Dipakai manual di editor gambar — PARTIALLY VERIFIED'),]
for d in ['public/icons','public/ads-demo']:
    for f in sorted(os.listdir(os.path.join(root,d))):
        p=os.path.join(root,d,f)
        try: w,h=Image.open(p).size; dim=f"{w}×{h}"
        except Exception: dim='—'
        use='Ikon aplikasi PWA (manifest.webmanifest / index.html)' if 'icons' in d else 'Materi iklan DEMO fiktif untuk `?adsdemo` (dimuat AdManager lewat config.json)'
        others.append((f"{d}/{f}",os.path.splitext(f)[1][1:].upper(),dim,use,'`public/manifest.webmanifest`, `index.html`' if 'icons' in d else '`src/ads/adRuntime.ts` → `public/ads-demo/config.json`'))
for a in others:
    p=os.path.join(root,a[0]); sz=kb(p) if os.path.exists(p) else 'NOT FOUND'
    md.append(f"| `{a[0]}` | {a[1]} | {a[2]} | {sz} | {a[3]} | {a[4]} |")
md.append("\n## D. Aset prosedural (digambar oleh kode, bukan file gambar)\n\nSebagian grafis **tidak** punya file gambar: digambar oleh kode TypeScript saat `LoadingScene` berjalan (`src/graphics/art/*.ts`, `src/graphics/PixelCanvas.ts`, `src/graphics/IsoPainter.ts`) lalu didaftarkan sebagai tekstur lewat `src/graphics/TextureFactory.ts`. Ikon bahan & makanan di UI digambar oleh `src/graphics/art/itemIcons.ts` (bentuk ikon ditentukan field `icon` di `src/data/ingredients.json` / `recipes.json`). Musik & efek suara juga prosedural (Web Audio, `src/audio/AudioSystem.ts`, `src/audio/music.ts`) — tidak ada file musik. Atlas PNG memakai **kunci sprite yang sama** sehingga menggantikan versi prosedural bila ada (lihat ASSET_PIPELINE.md).\n")
open(os.path.join(out,'ASSET_CATALOG.md'),'w',encoding='utf8').write('\n'.join(md)+'\n')
open(os.path.join(out,'catalog.html'),'w',encoding='utf8').write(''.join(html))
print(total)
