"""
Uji E2E Multiplayer M1 di browser (Chrome + Playwright): dua "perangkat" dalam satu room.

  - Ponsel 360x780 (alice) dan desktop 1280x800 (budi), login dev (?mpdev=nama).
  - Menu utama → Multiplayer → buat room ber-password → gabung dengan password → saling melihat online
    → keluar → terlihat offline → Lanjutkan (masuk lagi) → tampilan bahasa Inggris.
  - Gagal jika ada error console.

Pakai (tiga terminal):
    cd server/multiplayer && npm run dev                                  # server lokal :8788
    VITE_MP_API_URL=http://localhost:8788 VITE_MP_DEV_AUTH=1 npx vite --port 5173
    python tests/e2e/multiplayer.py [http://localhost:5173] [folder_screenshot]
"""
import asyncio, os, sys, time
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5173'
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
RUN = hex(int(time.time()))[-5:]
ROOM = f'Kampung E2E {RUN}'
checks = 0


def ok(cond, label):
    global checks
    if not cond:
        print(f'  ✗ {label}')
        sys.exit(1)
    checks += 1
    print(f'  ✓ {label}')


async def shot(page, name):
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True)
        await page.screenshot(path=os.path.join(SHOTS, f'{name}.png'))


async def open_device(browser, name, viewport, mobile, lang='id'):
    ctx = await browser.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile, device_scale_factor=2 if mobile else 1)
    page = await ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    await page.goto(f'{BASE}/?mpdev={name}&lang={lang}')
    await page.wait_for_selector('.btn-multiplayer', timeout=30000)
    # Tutup panel "Apa yang baru" jika muncul.
    for _ in range(3):
        if await page.locator('.modal').count() == 0:
            break
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(300)
    return ctx, page, errors


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        print(f'E2E Multiplayer (browser) → {BASE}')

        actx, alice, aerr = await open_device(browser, f'alice{RUN}', {'width': 360, 'height': 780}, True)
        ok(await alice.locator('.btn-multiplayer').is_visible(), 'tombol Multiplayer tampil di menu utama (ponsel)')
        await shot(alice, '01-menu-ponsel')
        await alice.tap('.btn-multiplayer')
        await alice.wait_for_selector('.mp-section-head', timeout=15000)
        ok(await alice.locator('.mp-user').inner_text() == f'👤 alice{RUN}', 'lobby menampilkan username akun')
        await shot(alice, '02-lobby-ponsel')

        await alice.tap('text=+ Buat room')
        await alice.fill('.mp-modal input[type=text]', ROOM)
        await alice.fill('.mp-modal input[type=password]', 'rahasia1')
        await alice.tap('.mp-chip:has-text("10")')
        await shot(alice, '03-buat-room-ponsel')
        await alice.tap('.mp-modal .btn-primary')
        await alice.wait_for_selector('.mp-player.is-online', timeout=15000)
        ok(await alice.locator('.mp-title').inner_text() == ROOM, 'room baru dibuat & langsung dimasuki')
        clock1 = await alice.locator('.mp-clock').inner_text()
        ok(clock1.startswith('Hari 1 ·'), f'jam dunia tampil ({clock1})')

        bctx, budi, berr = await open_device(browser, f'budi{RUN}', {'width': 1280, 'height': 800}, False)
        await budi.click('.btn-multiplayer')
        card = budi.locator('.mp-room', has_text=ROOM)
        await card.wait_for(timeout=15000)
        ok('🔒' in await card.inner_text() and '1/10' in await card.inner_text(), 'budi melihat room di daftar (🔒, 1/10)')
        await shot(budi, '04-lobby-desktop')
        await card.locator('button').click()
        await budi.fill('.mp-modal input[type=password]', 'salah123')
        await budi.click('.mp-modal .btn-primary')
        await budi.wait_for_selector('.mp-form-error:has-text("salah")', timeout=10000)
        ok(True, 'password salah ditolak dengan pesan jelas')
        await budi.fill('.mp-modal input[type=password]', 'rahasia1')
        await budi.click('.mp-modal .btn-primary')
        await budi.wait_for_selector('.mp-player.is-online >> nth=1', timeout=15000)
        ok(await budi.locator('.mp-player.is-online').count() == 2, 'budi melihat 2 pemain online')

        await alice.wait_for_selector('.mp-player.is-online >> nth=1', timeout=10000)
        ok(await alice.locator('.mp-player.is-online').count() == 2, 'alice melihat budi online (realtime, perangkat lain)')
        ok('2/10' in await alice.locator('.mp-online').inner_text(), 'jumlah online di room = 2/10')
        await shot(alice, '05-room-ponsel')
        await shot(budi, '06-room-desktop')

        # Budi keluar → alice melihat offline.
        await budi.click('.mp-header .mp-icon-btn')
        await budi.wait_for_selector('.mp-section-head', timeout=10000)
        await alice.wait_for_function("document.querySelectorAll('.mp-player.is-online').length === 1", timeout=10000)
        ok('Offline' in await alice.locator('.mp-player:not(.is-online)').inner_text(), 'alice melihat budi offline setelah keluar')

        # Budi masuk lagi lewat "Lanjutkan" tanpa password.
        await budi.wait_for_selector('.mp-continue', timeout=10000)
        ok(ROOM in await budi.locator('.mp-continue').inner_text(), 'tombol Lanjutkan mengingat room terakhir')
        await budi.click('.mp-continue')
        await budi.wait_for_selector('.mp-player.is-online >> nth=1', timeout=15000)
        ok(True, 'budi masuk lagi tanpa password, data tetap')

        # Keluar dari Multiplayer kembali ke menu utama (Single-player tidak berubah).
        await budi.click('.mp-header .mp-icon-btn')
        await budi.wait_for_selector('.mp-section-head')
        await budi.click('.mp-header .mp-icon-btn')
        await budi.wait_for_selector('.main-menu.is-visible', timeout=10000)
        ok(await budi.locator('.mp-screen').count() == 0, 'kembali ke menu utama; layar Multiplayer ditutup bersih')

        # Tampilan bahasa Inggris.
        ectx, eng, eerr = await open_device(browser, f'eko{RUN}', {'width': 390, 'height': 844}, True, 'en')
        await eng.tap('.btn-multiplayer')
        await eng.wait_for_selector('.mp-section-head', timeout=15000)
        txt = await eng.locator('.mp-panel').inner_text()
        ok('Room list' in txt and 'Create room' in txt and 'Daftar' not in txt, 'teks lobby dalam bahasa Inggris')
        await shot(eng, '07-lobby-en')

        # 403 dari percobaan password salah di atas memang disengaja (browser mencatatnya sebagai error jaringan).
        errors = [e for e in aerr + berr + eerr if 'favicon' not in e and 'status of 403' not in e]
        ok(not errors, f'tanpa error console {errors[:3]}')
        await browser.close()
        print(f'\nSemua {checks} pemeriksaan lulus.')


asyncio.run(main())
