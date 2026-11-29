"""
Alat bantu menggambar pixel art untuk Juragan Angkringan.

Ini BUKAN generator aset di dalam game. Skrip di folder ini dipakai sekali untuk
menyusun lembar sprite (PNG) yang kemudian menjadi berkas induk di src/assets/art/.
Setelah diekspor, PNG itulah sumber kebenarannya: boleh dibuka dan disunting di
Aseprite / LibreSprite / Pixelorama. Ekspor ulang menolak menimpa PNG yang sudah
disunting tangan (lihat `export_sheet`).

Konvensi density 2x:
  * 1 ubin = 64x32 piksel seni (dunia game tetap 32x16, sprite ditampilkan skala 1/2).
  * 1 unit (16 unit = 1 ubin) = vektor (2, 1) untuk sumbu x dan (-2, 1) untuk sumbu y.
  * 1 piksel ketinggian dunia = 2 piksel seni ke atas.
"""
from __future__ import annotations

import hashlib
import json
import os
from typing import Callable, Iterable

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PALETTE_PATH = os.path.join(ROOT, 'src', 'assets', 'palette', 'cozy-night.json')
ART_DIR = os.path.join(ROOT, 'src', 'assets', 'art')

_pal = json.load(open(PALETTE_PATH, encoding='utf-8'))
PAL: dict[str, tuple[int, int, int]] = {
    c['name']: tuple(int(c['hex'][i:i + 2], 16) for i in (1, 3, 5)) for c in _pal['colors']
}
SHADOW_ALPHA: int = _pal['shadowAlpha']
SHADOW = '~shadow'  # penanda piksel bayangan (ink, alpha 80)


class Canvas:
    def __init__(self, w: int, h: int):
        self.w, self.h = w, h
        self.px: list[list[str | None]] = [[None] * w for _ in range(h)]

    # ---------- dasar ----------
    def put(self, x: int, y: int, c: str | None) -> None:
        if 0 <= x < self.w and 0 <= y < self.h:
            if c is not None and c != SHADOW and c not in PAL:
                raise KeyError(f'warna "{c}" tidak ada di palet')
            self.px[y][x] = c

    def get(self, x: int, y: int) -> str | None:
        return self.px[y][x] if 0 <= x < self.w and 0 <= y < self.h else None

    def rect(self, x: int, y: int, w: int, h: int, c: str) -> None:
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.put(xx, yy, c)

    def line(self, x0: int, y0: int, x1: int, y1: int, c: str) -> None:
        dx, dy = abs(x1 - x0), -abs(y1 - y0)
        sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
        err = dx + dy
        while True:
            self.put(x0, y0, c)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy
                x0 += sx
            if e2 <= dx:
                err += dx
                y0 += sy

    def grid(self, x: int, y: int, rows: list[str], legend: dict[str, str | None], width: int | None = None) -> None:
        """Tempel pola piksel tulis tangan. '.' = transparan, '_' = biarkan isi lama."""
        w = width or max(len(r) for r in rows)
        for j, row in enumerate(rows):
            if width is not None and len(row) != width:
                raise ValueError(f'baris {j} panjangnya {len(row)}, harus {width}: "{row}"')
            for i, ch in enumerate(row):
                if ch == '_':
                    continue
                if ch == '.':
                    continue
                if ch not in legend:
                    raise KeyError(f'karakter "{ch}" tidak ada di legenda (baris {j})')
                self.put(x + i, y + j, legend[ch])
        return None

    def paste(self, other: 'Canvas', x: int, y: int) -> None:
        for j in range(other.h):
            for i in range(other.w):
                c = other.px[j][i]
                if c is not None:
                    self.put(x + i, y + j, c)

    def mirrored(self) -> 'Canvas':
        out = Canvas(self.w, self.h)
        for j in range(self.h):
            out.px[j] = list(reversed(self.px[j]))
        return out

    def copy(self) -> 'Canvas':
        out = Canvas(self.w, self.h)
        out.px = [row[:] for row in self.px]
        return out

    def recolor(self, mapping: dict[str, str]) -> 'Canvas':
        out = self.copy()
        for j in range(self.h):
            for i in range(self.w):
                c = out.px[j][i]
                if c in mapping:
                    out.px[j][i] = mapping[c]
        return out

    def shifted(self, dx: int, dy: int) -> 'Canvas':
        out = Canvas(self.w, self.h)
        out.paste(self, dx, dy)
        return out

    def fill_where(self, test: Callable[[float, float], str | None], box: tuple[int, int, int, int]) -> None:
        """Isi piksel di dalam kotak bila test(cx, cy) mengembalikan warna (cx, cy = titik tengah piksel)."""
        x0, y0, x1, y1 = box
        for y in range(max(0, y0), min(self.h, y1 + 1)):
            for x in range(max(0, x0), min(self.w, x1 + 1)):
                c = test(x + 0.5, y + 0.5)
                if c is not None:
                    self.put(x, y, c)

    def poly(self, pts: list[tuple[float, float]], color) -> None:
        """Isi poligon 2D (titik tengah piksel di dalam). color boleh fungsi (x, y) -> warna."""
        fn = color if callable(color) else (lambda x, y: color)
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        n = len(pts)

        def inside(cx, cy):
            c = False
            j = n - 1
            for i in range(n):
                xi, yi = pts[i]
                xj, yj = pts[j]
                if (yi > cy) != (yj > cy) and cx < (xj - xi) * (cy - yi) / (yj - yi) + xi:
                    c = not c
                j = i
            return c
        for y in range(max(0, int(min(ys)) - 1), min(self.h, int(max(ys)) + 2)):
            for x in range(max(0, int(min(xs)) - 1), min(self.w, int(max(xs)) + 2)):
                if inside(x + 0.5, y + 0.5):
                    c = fn(x, y)
                    if c is not None:
                        self.put(x, y, c)

    def ellipse(self, cx: float, cy: float, rx: float, ry: float, color) -> None:
        fn = color if callable(color) else (lambda x, y: color)
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                dx = (x + 0.5 - cx) / rx
                dy = (y + 0.5 - cy) / ry
                if dx * dx + dy * dy <= 1:
                    c = fn(x, y)
                    if c is not None:
                        self.put(x, y, c)

    def outline_outside(self, c: str, only_below: bool = False) -> None:
        """Garis tepi 1 px di luar siluet (untuk karakter)."""
        add = []
        for y in range(self.h):
            for x in range(self.w):
                if self.px[y][x] is not None:
                    continue
                nb = [(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)]
                if any(self.get(a, b) not in (None, SHADOW) for a, b in nb):
                    add.append((x, y))
        for x, y in add:
            self.put(x, y, c)

    def bbox(self) -> tuple[int, int, int, int] | None:
        xs = [x for y in range(self.h) for x in range(self.w) if self.px[y][x] is not None]
        ys = [y for y in range(self.h) for x in range(self.w) if self.px[y][x] is not None]
        return (min(xs), min(ys), max(xs), max(ys)) if xs else None

    def to_image(self) -> Image.Image:
        img = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        data = []
        for row in self.px:
            for c in row:
                if c is None:
                    data.append((0, 0, 0, 0))
                elif c == SHADOW:
                    data.append((*PAL['ink'], SHADOW_ALPHA))
                else:
                    data.append((*PAL[c], 255))
        img.putdata(data)
        return img


# ---------- isometrik ----------

class Iso:
    """Proyeksi ke kanvas: titik (u, v, z) dalam unit (z = piksel dunia) relatif ke titik asal (ox, oy)."""

    def __init__(self, cv: Canvas, ox: int, oy: int):
        self.cv, self.ox, self.oy = cv, ox, oy

    def p(self, u: float, v: float, z: float = 0) -> tuple[float, float]:
        return (self.ox + 2 * u - 2 * v, self.oy + u + v - 2 * z)

    def _box(self, pts: Iterable[tuple[float, float]]) -> tuple[int, int, int, int]:
        pts = list(pts)
        return (int(min(p[0] for p in pts)) - 1, int(min(p[1] for p in pts)) - 1, int(max(p[0] for p in pts)) + 1, int(max(p[1] for p in pts)) + 1)

    def top(self, u0, v0, u1, v1, z, color: str | Callable[[float, float], str | None]):
        """Bidang datar pada ketinggian z. color boleh fungsi (u, v) -> warna."""
        fn = color if callable(color) else (lambda u, v: color)

        def t(cx, cy):
            X, Y = cx - self.ox, cy - self.oy + 2 * z
            u = (X / 2 + Y) / 2
            v = (Y - X / 2) / 2
            if u0 <= u < u1 and v0 <= v < v1:
                return fn(u, v)
            return None
        corners = [self.p(u0, v0, z), self.p(u1, v0, z), self.p(u1, v1, z), self.p(u0, v1, z)]
        self.cv.fill_where(t, self._box(corners))

    def side_x(self, u, v0, v1, z0, z1, color: str | Callable[[float, float], str | None]):
        """Sisi tegak menghadap x+ (kanan-bawah layar) pada u tetap. color(v, z)."""
        fn = color if callable(color) else (lambda v, z: color)

        def t(cx, cy):
            X, Y = cx - self.ox, cy - self.oy
            v = u - X / 2
            z = (u + v - Y) / 2
            if v0 <= v < v1 and z0 <= z < z1:
                return fn(v, z)
            return None
        corners = [self.p(u, v0, z0), self.p(u, v1, z0), self.p(u, v1, z1), self.p(u, v0, z1)]
        self.cv.fill_where(t, self._box(corners))

    def side_y(self, v, u0, u1, z0, z1, color: str | Callable[[float, float], str | None]):
        """Sisi tegak menghadap y+ (kiri-bawah layar) pada v tetap. color(u, z)."""
        fn = color if callable(color) else (lambda u, z: color)

        def t(cx, cy):
            X, Y = cx - self.ox, cy - self.oy
            u = X / 2 + v
            z = (u + v - Y) / 2
            if u0 <= u < u1 and z0 <= z < z1:
                return fn(u, z)
            return None
        corners = [self.p(u0, v, z0), self.p(u1, v, z0), self.p(u1, v, z1), self.p(u0, v, z1)]
        self.cv.fill_where(t, self._box(corners))

    def box(self, u0, v0, u1, v1, z0, z1, top: str, right: str, left: str):
        """Kotak isometrik: top = bidang atas, right = sisi x+, left = sisi y+."""
        self.side_x(u1, v0, v1, z0, z1, right)
        self.side_y(v1, u0, u1, z0, z1, left)
        self.top(u0, v0, u1, v1, z1, top)

    def quad(self, pts3, color):
        """Poligon datar sembarang di ruang 3D (atap miring, terpal, segitiga gable)."""
        self.cv.poly([self.p(*q) for q in pts3], color)

    def disc_y(self, uc, zc, v, r, color):
        """Lingkaran tegak di bidang v tetap (roda, jam dinding). color(u, z) atau warna."""
        fn = color if callable(color) else (lambda u, z: color)
        self.side_y(v, uc - r, uc + r, zc - r, zc + r, lambda u, z: fn(u, z) if (u - uc) ** 2 + (z - zc) ** 2 <= r * r else None)

    def disc_x(self, vc, zc, u, r, color):
        fn = color if callable(color) else (lambda v, z: color)
        self.side_x(u, vc - r, vc + r, zc - r, zc + r, lambda v, z: fn(v, z) if (v - vc) ** 2 + (z - zc) ** 2 <= r * r else None)

    def disc_top(self, uc, vc, z, r, color):
        fn = color if callable(color) else (lambda u, v: color)
        self.top(uc - r, vc - r, uc + r, vc + r, z, lambda u, v: fn(u, v) if (u - uc) ** 2 + (v - vc) ** 2 <= r * r else None)

    def put(self, u, v, z, c):
        x, y = self.p(u, v, z)
        self.cv.put(int(x), int(y), c)

    def line(self, a, b, c):
        x0, y0 = self.p(*a)
        x1, y1 = self.p(*b)
        self.cv.line(int(x0), int(y0), int(x1), int(y1), c)

    def shadow(self, u0, v0, u1, v1):
        self.top(u0, v0, u1, v1, 0, lambda u, v: SHADOW)


# ---------- ekspor ----------

def _hash_png(path: str) -> str:
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()[:16]


def export_sheet(group: str, name: str, frames: list[tuple[str, Canvas]], meta: dict, columns: int | None = None, force: bool = False) -> str:
    """
    Simpan lembar sprite induk src/assets/art/<group>/<name>.png + <name>.json.
    Menolak menimpa PNG yang isinya berbeda dari ekspor terakhir (berarti sudah disunting tangan),
    kecuali force=True.
    """
    assert frames, 'lembar kosong'
    fw, fh = frames[0][1].w, frames[0][1].h
    for n, f in frames:
        assert (f.w, f.h) == (fw, fh), f'ukuran frame {n} berbeda'
    names = [n for n, _ in frames]
    assert len(set(names)) == len(names), 'nama frame ganda'
    cols = columns or min(len(frames), 8)
    rows = (len(frames) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * fw, rows * fh), (0, 0, 0, 0))
    for i, (_, f) in enumerate(frames):
        sheet.paste(f.to_image(), ((i % cols) * fw, (i // cols) * fh))
    d = os.path.join(ART_DIR, group)
    os.makedirs(d, exist_ok=True)
    png = os.path.join(d, f'{name}.png')
    js = os.path.join(d, f'{name}.json')
    if os.path.exists(png) and os.path.exists(js) and not force:
        prev = json.load(open(js, encoding='utf-8'))
        if prev.get('handEdited') or (prev.get('exportHash') and prev['exportHash'] != _hash_png(png)):
            # PNG sudah disunting tangan (mis. di Aseprite): jangan ditimpa, lanjutkan lembar lain.
            print(f'LEWATI {group}/{name}: sudah disunting tangan. Ubah PNG-nya langsung, atau pakai --force untuk menimpa.')
            return png
    sheet.save(png, optimize=True)
    doc = {
        'name': name,
        'group': group,
        'frameWidth': fw,
        'frameHeight': fh,
        'columns': cols,
        'density': 2,
        'frames': names,
        **meta,
        'exportHash': _hash_png(png),
    }
    with open(js, 'w', encoding='utf-8') as f:
        json.dump(doc, f, indent=1, ensure_ascii=False)
        f.write('\n')
    return png


def preview(frames: list[Canvas], path: str, scale: int = 6, bg=(70, 64, 78), cols: int = 8, night: bool = False) -> None:
    """Lembar pratinjau diperbesar (untuk pemeriksaan visual, tidak dipakai game)."""
    fw, fh = frames[0].w, frames[0].h
    cols = min(cols, len(frames))
    rows = (len(frames) + cols - 1) // cols
    out = Image.new('RGBA', (cols * (fw + 2) * scale, rows * (fh + 2) * scale), (*bg, 255))
    for i, f in enumerate(frames):
        im = f.to_image()
        if night:
            px = im.load()
            for y in range(im.height):
                for x in range(im.width):
                    r, g, b, a = px[x, y]
                    px[x, y] = (int(r * 0.62), int(g * 0.6), int(b * 0.78), a)
        im = im.resize((fw * scale, fh * scale), Image.NEAREST)
        out.alpha_composite(im, ((i % cols) * (fw + 2) * scale + scale, (i // cols) * (fh + 2) * scale + scale))
    out.save(path)
