"""
E2E iklan dinamis (Milestone 2) dengan sumber demo lokal (?adsdemo, DEMO DATA).

Memeriksa:
  1. Iklan lokal berhasil dimuat & tampil di billboard (desktop & ponsel, WebGL & Canvas)
  2. Iklan berganti otomatis (rotasi)
  3. Materi dari cache dipakai saat sumber iklan tidak bisa dihubungi (muat ulang tanpa jaringan iklan)
  4. Tanpa cache & tanpa jaringan iklan: placeholder, game tetap jalan, permintaan tidak berulang terus
  5. Tanpa ?adsdemo / VITE_ADS_CONFIG_URL: tidak ada permintaan iklan sama sekali

Pakai:
    npm run build && npx vite preview --port 4173
    python tests/e2e/ads.py [http://localhost:4173] [folder-keluaran]
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'qa-shots/ads'

GOTO = """([map, mins]) => new Promise((res) => { const g = window.__game; const c = g.registry.get('gameContext');
  c.store.update('qa', (d) => { d.mapId = map; d.lastMoveDay = 0; d.tutorial = 99; d.calendar.clockMinutes = mins; d.weather = 'cerah'; });
  document.querySelectorAll('.modal').forEach((m) => m.remove());
  const s = g.scene.getScene('AngkringanScene');
  s.events.once('create', () => setTimeout(() => {
    const bb = s.world.billboards; const first = bb.manager.list().find((r) => r.ad.enabled) || bb.manager.list()[0];
    s.cameras.main.centerOn((first.x + first.footprint.w / 2 - first.y - first.footprint.d / 2) * 16, (first.x + first.y) * 8 - 30);
    res(true); }, 900)); s.scene.restart(); })"""
STATES = "() => window.__game.scene.getScene('AngkringanScene').world.billboards.states()"
INFO = "() => { const m = window.__ads(); return m ? m.info() : null; }"
DIAG = "() => { const m = window.__ads(); return m ? m.analytics.summary() : null; }"


async def open_game(ctx, query):
    page = await ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    # "Failed to load resource" = permintaan iklan yang sengaja diblokir test (simulasi offline), bukan bug.
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    await page.goto(f'{BASE}/?debug&lang=id{query}')
    await page.wait_for_selector('.main-menu.is-visible', timeout=60000)
    if await page.is_visible('.sheet-changelog'):
        await page.click('.sheet-changelog .btn-primary')
    await page.click('text=Mulai Bermain')
    await page.wait_for_selector('.action-bar')
    await page.wait_for_timeout(500)
    return page, errors


async def wait_creative(page, timeout_s=20):
    for _ in range(timeout_s * 4):
        st = await page.evaluate(STATES)
        shown = [s for s in st if s['creativeId'] and s['visible']]
        if shown:
            return shown
        await page.wait_for_timeout(250)
    return []


async def main():
    os.makedirs(OUT, exist_ok=True)
    fails = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])

        # 1–3: tampil, rotasi, cache — tiap kombinasi perangkat & renderer
        for renderer in ('webgl', 'canvas'):
            for name, vp, mob in (('desktop', {'width': 1280, 'height': 800}, False), ('ponsel', {'width': 390, 'height': 844}, True)):
                tag = f'{renderer}-{name}'
                ctx = await browser.new_context(viewport=vp, is_mobile=mob, has_touch=mob)
                q = '&adsdemo' + ('&renderer=canvas' if renderer == 'canvas' else '')
                page, errors = await open_game(ctx, q)
                await page.evaluate(GOTO, ['kampus', 17 * 60])
                shown = await wait_creative(page)
                await page.screenshot(path=os.path.join(OUT, f'{tag}-tayang.png'))
                if not shown:
                    fails.append(f'{tag}: iklan demo tidak tampil ({await page.evaluate(INFO)})')
                elif renderer == 'webgl' and name == 'desktop':
                    # Rotasi: tunggu sampai materi billboard yang sama berganti (interval demo 20 dtk)
                    first = {s['id']: s['creativeId'] for s in shown}
                    changed = False
                    for _ in range(40):
                        await page.wait_for_timeout(1000)
                        now = {s['id']: s['creativeId'] for s in await page.evaluate(STATES)}
                        if any(now.get(k) and now[k] != v for k, v in first.items()):
                            changed = True
                            break
                    if not changed:
                        fails.append(f'{tag}: iklan tidak berganti dalam 40 detik')
                    await page.screenshot(path=os.path.join(OUT, f'{tag}-rotasi.png'))
                    diag = await page.evaluate(DIAG)
                    if not diag or diag['render'] < 1:
                        fails.append(f'{tag}: catatan render diagnostik kosong')
                    # 3: muat ulang dengan sumber iklan diblokir → materi dari cache
                    await page.route('**/ads-demo/**', lambda r: r.abort())
                    await page.reload()
                    await page.wait_for_selector('.main-menu.is-visible', timeout=60000)
                    if await page.is_visible('.sheet-changelog'):
                        await page.click('.sheet-changelog .btn-primary')
                    await page.click('.main-menu .btn-primary')  # "Lanjutkan" (sudah ada simpanan)
                    await page.wait_for_selector('.action-bar')
                    await page.evaluate(GOTO, ['kampus', 17 * 60])
                    shown = await wait_creative(page)
                    info = await page.evaluate(INFO)
                    await page.screenshot(path=os.path.join(OUT, f'{tag}-cache-offline.png'))
                    if not shown or info['status'] != 'offline':
                        fails.append(f'{tag}: materi cache tidak dipakai saat offline ({info})')
                    diag = await page.evaluate("() => window.__ads().analytics.list().slice(-1)[0]")
                    if not diag or not diag['offline']:
                        fails.append(f'{tag}: penayangan offline tidak ditandai offline ({diag})')
                fails.extend(f'{tag}: {e}' for e in errors)
                await ctx.close()

        # 4: tanpa cache & tanpa jaringan iklan
        ctx = await browser.new_context(viewport={'width': 1280, 'height': 800})
        calls = []
        await ctx.route('**/ads-demo/**', lambda r: (calls.append(r.request.url), asyncio.ensure_future(r.abort()))[1])
        page, errors = await open_game(ctx, '&adsdemo')
        await page.evaluate(GOTO, ['main-street', 17 * 60])
        await page.wait_for_timeout(30000)
        st = await page.evaluate(STATES)
        await page.screenshot(path=os.path.join(OUT, 'tanpa-jaringan-placeholder.png'))
        if any(s['creativeId'] for s in st):
            fails.append('tanpa jaringan: billboard menampilkan iklan padahal cache kosong')
        if len(calls) > 4:
            fails.append(f'tanpa jaringan: {len(calls)} permintaan dalam 30 detik (coba ulang terlalu sering)')
        if not await page.is_visible('.action-bar'):
            fails.append('tanpa jaringan: game berhenti')
        fails.extend(f'tanpa-jaringan: {e}' for e in errors)
        await ctx.close()

        # 5: sistem iklan mati (tanpa sumber) → nol permintaan iklan
        ctx = await browser.new_context(viewport={'width': 1280, 'height': 800})
        reqs = []
        ctx.on('request', lambda r: reqs.append(r.url) if 'ads' in r.url.split('/')[-2:][0] or 'ads-demo' in r.url else None)
        page, errors = await open_game(ctx, '')
        await page.evaluate(GOTO, ['kampus', 17 * 60])
        await page.wait_for_timeout(3000)
        if reqs:
            fails.append(f'iklan mati: ada permintaan iklan {reqs[:3]}')
        if await page.evaluate(INFO) is not None:
            fails.append('iklan mati: AdManager tetap dibuat')
        fails.extend(f'iklan-mati: {e}' for e in errors)
        await ctx.close()
        await browser.close()

    print('LULUS' if not fails else 'GAGAL\n  ' + '\n  '.join(fails))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    asyncio.run(main())
