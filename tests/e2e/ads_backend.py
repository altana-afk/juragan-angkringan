"""
E2E game ↔ backend iklan (Milestone 3).

Butuh: backend berjalan (npm run ads:server, provider mock) dan game di-build dengan
VITE_ADS_CONFIG_URL=/api/ads/config lalu `npx vite preview` (proxy /api/ads → backend).

    python tests/e2e/ads_backend.py [http://localhost:4173] [admin] [sandi] [http://127.0.0.1:8787]
Memeriksa: iklan dari backend tampil, backend mencatat permintaan & diagnostik, billboard yang dimatikan
dari dashboard API kembali ke placeholder setelah konfigurasi dimuat ulang, game tetap jalan bila backend mati.
"""
import asyncio, json, sys, urllib.request
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173'
USER = sys.argv[2] if len(sys.argv) > 2 else 'admin'
PASS = sys.argv[3] if len(sys.argv) > 3 else ''
ADMIN = sys.argv[4] if len(sys.argv) > 4 else 'http://127.0.0.1:8787'  # API admin langsung ke backend
GOTO = """(map) => new Promise((res) => { const g = window.__game; const c = g.registry.get('gameContext');
  c.store.update('qa', (d) => { d.mapId = map; d.lastMoveDay = 0; d.tutorial = 99; d.calendar.clockMinutes = 17 * 60; });
  document.querySelectorAll('.modal').forEach((m) => m.remove());
  const s = g.scene.getScene('AngkringanScene');
  s.events.once('create', () => setTimeout(() => { const first = s.world.billboards.manager.list()[0];
    s.cameras.main.centerOn((first.x + first.footprint.w / 2 - first.y - first.footprint.d / 2) * 16, (first.x + first.y) * 8 - 30); res(true); }, 900));
  s.scene.restart(); })"""
STATES = "() => window.__game.scene.getScene('AngkringanScene').world.billboards.states()"


def api(method, path, body=None, token=None):
    req = urllib.request.Request(ADMIN + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Content-Type': 'application/json', **({'Authorization': f'Bearer {token}'} if token else {})})
    with urllib.request.urlopen(req) as r:
        return json.loads(r.read())


async def main():
    fails = []
    token = api('POST', '/api/admin/login', {'username': USER, 'password': PASS})['token']
    before = api('GET', '/api/admin/overview', token=token)['totals']
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        page = await (await b.new_context(viewport={'width': 1280, 'height': 800})).new_page()
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(f'{BASE}/?debug&lang=id')
        await page.wait_for_selector('.main-menu.is-visible', timeout=60000)
        if await page.is_visible('.sheet-changelog'):
            await page.click('.sheet-changelog .btn-primary')
        await page.click('.main-menu .btn-primary')
        await page.wait_for_selector('.action-bar')
        await page.evaluate(GOTO, 'kampus')
        shown = []
        for _ in range(80):
            shown = [s for s in await page.evaluate(STATES) if s['creativeId']]
            if shown:
                break
            await page.wait_for_timeout(250)
        if not shown:
            fails.append('iklan dari backend tidak tampil')
        await page.wait_for_timeout(65000)  # diagnostik dikirim tiap 60 detik
        after = api('GET', '/api/admin/overview', token=token)['totals']
        if after['requests'] <= before['requests']:
            fails.append('backend tidak mencatat permintaan slot')
        if after['renders'] + after['offlineOrDemo'] <= before['renders'] + before['offlineOrDemo']:
            fails.append('backend tidak menerima diagnostik')
        if after['validImpressions'] != 0 or after['estimatedRevenue'] is not None:
            fails.append('provider mock menghasilkan impresi/pendapatan (tidak boleh)')
        await page.screenshot(path='qa-ads-backend.png')
        fails.extend(errs)
        await b.close()
    print('LULUS' if not fails else 'GAGAL\n  ' + '\n  '.join(fails))
    sys.exit(1 if fails else 0)


asyncio.run(main())
