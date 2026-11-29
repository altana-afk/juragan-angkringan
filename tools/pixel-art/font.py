"""Huruf papan nama 5 baris (lebar 3, kecuali M/N/W/V lebih lebar agar tidak tertukar dengan H)."""
GLYPHS = {
    'A': ['.x.', 'x.x', 'xxx', 'x.x', 'x.x'], 'B': ['xx.', 'x.x', 'xx.', 'x.x', 'xx.'], 'C': ['.xx', 'x..', 'x..', 'x..', '.xx'],
    'D': ['xx.', 'x.x', 'x.x', 'x.x', 'xx.'], 'E': ['xxx', 'x..', 'xx.', 'x..', 'xxx'], 'F': ['xxx', 'x..', 'xx.', 'x..', 'x..'],
    'G': ['.xx', 'x..', 'x.x', 'x.x', '.xx'], 'H': ['x.x', 'x.x', 'xxx', 'x.x', 'x.x'], 'I': ['xxx', '.x.', '.x.', '.x.', 'xxx'],
    'J': ['..x', '..x', '..x', 'x.x', '.x.'], 'K': ['x.x', 'x.x', 'xx.', 'x.x', 'x.x'], 'L': ['x..', 'x..', 'x..', 'x..', 'xxx'],
    'M': ['x...x', 'xx.xx', 'x.x.x', 'x...x', 'x...x'], 'N': ['x..x', 'xx.x', 'x.xx', 'x..x', 'x..x'], 'O': ['.x.', 'x.x', 'x.x', 'x.x', '.x.'],
    'P': ['xx.', 'x.x', 'xx.', 'x..', 'x..'], 'Q': ['.x.', 'x.x', 'x.x', 'xx.', '.xx'], 'R': ['xx.', 'x.x', 'xx.', 'x.x', 'x.x'],
    'S': ['.xx', 'x..', '.x.', '..x', 'xx.'], 'T': ['xxx', '.x.', '.x.', '.x.', '.x.'], 'U': ['x.x', 'x.x', 'x.x', 'x.x', 'xxx'],
    'V': ['x...x', 'x...x', '.x.x.', '.x.x.', '..x..'], 'W': ['x...x', 'x...x', 'x.x.x', 'x.x.x', '.x.x.'], 'X': ['x.x', 'x.x', '.x.', 'x.x', 'x.x'],
    'Y': ['x.x', 'x.x', '.x.', '.x.', '.x.'], 'Z': ['xxx', '..x', '.x.', 'x..', 'xxx'],
    '0': ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'], '1': ['.x.', 'xx.', '.x.', '.x.', 'xxx'], '2': ['xx.', '..x', '.x.', 'x..', 'xxx'],
    '3': ['xx.', '..x', '.x.', '..x', 'xx.'], '4': ['x.x', 'x.x', 'xxx', '..x', '..x'], '5': ['xxx', 'x..', 'xx.', '..x', 'xx.'],
    '6': ['.xx', 'x..', 'xxx', 'x.x', 'xxx'], '7': ['xxx', '..x', '.x.', '.x.', '.x.'], '8': ['xxx', 'x.x', 'xxx', 'x.x', 'xxx'],
    '9': ['xxx', 'x.x', 'xxx', '..x', 'xx.'], ' ': ['..', '..', '..', '..', '..'], '-': ['...', '...', 'xxx', '...', '...'],
    '.': ['.', '.', '.', '.', 'x'],
}


def spans(text: str) -> list:
    """Kolom-kolom teks: (huruf, kolom glyph) atau None untuk jarak antarhuruf."""
    out = []
    for ch in text:
        g = GLYPHS[ch]
        out += [(ch, cx) for cx in range(len(g[0]))]
        out.append(None)
    if out:
        out.pop()
    return out


def pixel(text_spans, col: int, row: int) -> bool:
    if not (0 <= col < len(text_spans)) or not (0 <= row < 5) or text_spans[col] is None:
        return False
    ch, cx = text_spans[col]
    return GLYPHS[ch][row][cx] == 'x'


def text_on_y(iso, v, u_center, z_top, text, color):
    sp = spans(text)
    u0 = u_center - len(sp) / 2
    iso.side_y(v + 0.02, u0, u0 + len(sp), z_top - 5, z_top, lambda u, z: color if pixel(sp, int(u - u0), int(z_top - z)) else None)


def text_on_x(iso, u, v_center, z_top, text, color):
    """Teks di sisi x+ dibaca dari kiri ke kanan layar (v menurun)."""
    sp = spans(text)
    v1 = v_center + len(sp) / 2
    iso.side_x(u + 0.02, v1 - len(sp), v1, z_top - 5, z_top, lambda v, z: color if pixel(sp, int(v1 - v), int(z_top - z)) else None)


def text_flat(cv, x, y, text, color, scale=1):
    """Teks lurus menghadap kamera (papan billboard)."""
    sp = spans(text)
    for col in range(len(sp)):
        for row in range(5):
            if pixel(sp, col, row):
                for a in range(scale):
                    for b in range(scale):
                        cv.put(x + col * scale + a, y + row * scale + b, color)
    return len(sp) * scale
