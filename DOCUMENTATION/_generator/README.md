# Generator dokumentasi otomatis

Skrip ini membuat ulang bagian **otomatis** dokumentasi dari source code. Skrip hanya **membaca** proyek dan menulis ke `DOCUMENTATION/`; tidak ada file kode yang diubah.

| Skrip | Menghasilkan |
|---|---|
| `extract.cjs` | `idx.json` — indeks semua file TS/JS: simbol, baris, parameter, import, event (memakai parser TypeScript) |
| `pyextract.py` | `py.json` — fungsi Python di `tools/` dan `tests/e2e/` |
| `gen.cjs` | `02_FOLDER_AND_FILE_STRUCTURE.md`, `04_FUNCTION_AND_CLASS_REGISTRY.md` + `04_FUNCTION_REGISTRY/*.md`, `06_EVENT_REGISTRY.md`, `09a_TYPE_REFERENCE.md`, `12a_DEPENDENCY_DATA.md` |
| `css.cjs` | `07_UI/07b_CSS_POSITION_MAP.md` |
| `assets.py` | `08_ASSETS/ASSET_CATALOG.md`, `08_ASSETS/catalog.html` (butuh Pillow) |
| `shots.py` | `07_UI/screenshots/*.png` (butuh Playwright + game berjalan di `http://localhost:5199`) |

Dokumen **manual** (00, 01, 02a, 03, 05_FEATURES, 06_EVENT_SYSTEM, 07_UI/README, 08 ASSET_PIPELINE, 09, 10–17, MAINTENANCE) **tidak** disentuh skrip ini dan harus diperbarui dengan tangan.

## Cara menjalankan (dari folder akar proyek)

```bash
cd DOCUMENTATION/_generator
npm install                      # sekali: memasang parser TypeScript 5 khusus generator
node extract.cjs ../.. idx.json
python pyextract.py ../.. py.json
node gen.cjs ../..
node css.cjs ../..
python assets.py ../..           # opsional, butuh: pip install pillow
```

Untuk screenshot: `npx vite --port 5199` di terminal lain, lalu `python shots.py ../07_UI/screenshots` (butuh `pip install playwright` dan `playwright install chromium`).

Catatan: generator memakai TypeScript 5 (bukan TypeScript 7 milik proyek) karena membutuhkan API parser JavaScript. File `idx.json`, `py.json`, `deps.json`, `events.json`, `filecount.json`, `types.json` adalah hasil antara dan boleh dihapus.
