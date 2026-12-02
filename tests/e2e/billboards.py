"""
E2E billboard dekoratif: semua lokasi × desktop/ponsel × WebGL/Canvas.
Memeriksa: poster billboard tergambar di setiap peta, tidak ada error console, dan game tetap jalan.
Tangkapan layar disimpan ke folder keluaran.

Pakai:
    npm run build && npx vite preview --port 4173
    python tests/e2e/billboards.py [http://localhost:4173] [folder-keluaran]
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'qa-shots/billboards'
LOCS = ['main-street', 'kampus', 'pasar', 'stasiun', 'pasar-malam', 'dekat-stadion-bola', 'dekat-rsj', 'dekat-mabes']

# Pindah lokasi, lalu arahkan kamera ke billboard pertama. Mengembalikan jumlah poster yang digambar.
SHOW = """([map, mins]) => new Promise((res) => { const g = window.__game; const c = g.registry.get('gameContext');
  c.store.update('qa', (d) => { d.mapId = map; d.lastMoveDay = 0; d.tutorial = 99; d.calendar.clockMinutes = mins; d.weather = 'cerah'; });
  document.querySelectorAll('.modal').forEach((m) => m.remove());
  const s = g.scene.getScene('AngkringanScene');
  s.events.once('create', () => setTimeout(() => {
    const bb = s.world.billboards; if (!bb) return res({ count: 0 });
    const first = s.world.map.objects.find((o) => o.type.startsWith('billboard_') || o.type.startsWith('wall_ad'));
    if (first) s.cameras.main.centerOn((first.x - first.y) * 16, (first.x + first.y) * 8 - 30);
    setTimeout(() => res({ count: bb.count() }), 500);
  }, 900)); s.scene.restart(); })"""


async def run(browser, renderer, name, viewport, mobile):
    ctx = await browser.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile, device_scale_factor=1)
    page = await ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' or 'Billboard' in m.text else None)
    q = '&renderer=canvas' if renderer == 'canvas' else ''
    await page.goto(f'{BASE}/?debug&lang=id{q}')
    await page.wait_for_selector('.main-menu.is-visible', timeout=60000)
    if await page.is_visible('.sheet-changelog'):
        await page.click('.sheet-changelog .btn-primary')
    await page.click('text=Mulai Bermain')
    await page.wait_for_selector('.action-bar')
    await page.wait_for_timeout(800)
    for loc in LOCS:
        r = await page.evaluate(SHOW, [loc, 21 * 60 if loc == 'pasar-malam' else 17 * 60])
        await page.screenshot(path=os.path.join(OUT, f'{renderer}-{name}-{loc}.png'))
        if r['count'] < 1:
            errors.append(f'{loc}: tidak ada poster billboard')
    # Game tetap berjalan: tombol utama masih bisa dipakai.
    if not await page.is_visible('.action-bar'):
        errors.append('bar aksi hilang')
    await ctx.close()
    return errors


async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        bad = 0
        for renderer in ('webgl', 'canvas'):
            for name, vp, mob in (('desktop', {'width': 1280, 'height': 800}, False), ('ponsel', {'width': 390, 'height': 844}, True)):
                errs = await run(browser, renderer, name, vp, mob)
                print(f'{renderer:6} {name:7}', 'LULUS' if not errs else f'GAGAL {errs[:3]}')
                bad += len(errs)
        await browser.close()
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    asyncio.run(main())
