"""
QA visual per lokasi (M7): semua peta × desktop/ponsel × WebGL/Canvas × siang/malam.
Menyimpan tangkapan layar ke folder keluaran dan gagal bila ada error console.

Pakai:
    npm run build && npx vite preview --port 4173
    python tests/e2e/locations.py [http://localhost:4173] [folder-keluaran]
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'qa-shots'
LOCS = ['main-street', 'kampus', 'pasar', 'stasiun', 'pasar-malam', 'dekat-stadion-bola', 'dekat-rsj', 'dekat-mabes']
SET = """([map, mins]) => new Promise((res) => { const g = window.__game; const c = g.registry.get('gameContext');
  c.store.update('qa', (d) => { d.mapId = map; d.lastMoveDay = 0; d.tutorial = 99; d.calendar.clockMinutes = mins; d.weather = 'cerah'; });
  document.querySelectorAll('.modal').forEach((m) => m.remove());
  const s = g.scene.getScene('AngkringanScene'); s.events.once('create', () => setTimeout(res, 900)); s.scene.restart(); })"""


async def run(browser, renderer, name, viewport, mobile, prefs=None):
    ctx = await browser.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile, device_scale_factor=1)
    if prefs:
        await ctx.add_init_script(''.join(f"localStorage.setItem('{k}','{v}');" for k, v in prefs.items()))
    page = await ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    q = '&renderer=canvas' if renderer == 'canvas' else ''
    await page.goto(f'{BASE}/?debug&lang=id{q}')
    await page.wait_for_selector('.main-menu.is-visible', timeout=60000)
    if await page.is_visible('.sheet-changelog'):
        await page.click('.sheet-changelog .btn-primary')
    await page.click('text=Mulai Bermain'); await page.wait_for_selector('.action-bar'); await page.wait_for_timeout(800)
    locs = LOCS if not prefs else LOCS[:3]
    for loc in locs:
        for label, mins in (('siang', 16 * 60), ('malam', 21 * 60)):
            await page.evaluate(SET, [loc, mins])
            await page.screenshot(path=os.path.join(OUT, f'{renderer}-{name}{"-hemat" if prefs else ""}-{loc}-{label}.png'))
    if prefs:
        # Mode hemat + kurangi gerak harus benar-benar aktif.
        state = await page.evaluate("() => [document.documentElement.classList.contains('reduce-motion'), window.__game.loop.targetFps]")
        if not state[0]: errors.append('kelas reduce-motion tidak aktif')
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
        errs = await run(browser, 'webgl', 'ponsel', {'width': 390, 'height': 844}, True,
                         {'juragan-angkringan:graphics': 'hemat', 'juragan-angkringan:motion': 'kurangi'})
        print('hemat + kurangi gerak', 'LULUS' if not errs else f'GAGAL {errs[:3]}')
        bad += len(errs)
        await browser.close()
    sys.exit(1 if bad else 0)

asyncio.run(main())
