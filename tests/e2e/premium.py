"""
Uji end-to-end 0.26.0 (Chrome + Playwright): tutorial interaktif hari pertama dengan klik sungguhan,
HUD diamond, Hadiah Harian, Diamond Shop, Toko Premium, tema, dan Angkringan Pass.
Dijalankan di desktop (1280x800) & ponsel (390x844), bahasa Indonesia & Inggris (layar tertentu).

Pakai:
    npm run build && npx vite preview --port 4173
    python tests/e2e/premium.py [http://localhost:4173] [--shots folder]
"""
import asyncio, json, sys, os
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'http://localhost:4173'
SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else None
URL = BASE + '/?debug&lang=id'
FF = """(mins) => { const s = window.__game.scene.getScene('AngkringanScene'); const sim = s.sales.sim; if (!sim) return 'nosim';
  const ev = sim.advance(mins); s.sales.layer.handleEvents(ev); if (ev.some(e => e.type==='ended')) s.sales.end(); return sim.minutes; }"""
CTX = "window.__game.registry.get('gameContext')"
STEP = f"() => {{ const c={CTX}; return c.store.get().tutorial; }}"
STEP_ID = "() => { const el = document.querySelector('.tut-title'); return el ? el.textContent : null; }"


async def shot(page, name):
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True)
        await page.screenshot(path=f'{SHOTS}/{name}.png')


async def wait_step(page, title, timeout=8000):
    """Tunggu kartu panduan menampilkan judul langkah tertentu."""
    await page.wait_for_function(f"() => document.querySelector('.tut-layer.is-visible .tut-title')?.textContent === {json.dumps(title)}", timeout=timeout)


async def flow(browser, name, viewport, mobile):
    ctx = await browser.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile, device_scale_factor=2 if mobile else 1)
    page = await ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    click = page.tap if mobile else page.click
    checks = {}

    await page.goto(URL)
    await page.wait_for_selector('.main-menu.is-visible', timeout=60000)
    if await page.is_visible('.sheet-changelog'):
        await click('.sheet-changelog .btn-primary'); await page.wait_for_timeout(300)
    checks['menu_toko_premium'] = await page.is_visible('text=Toko Premium')
    await click('text=Mulai Bermain'); await page.wait_for_selector('.action-bar'); await page.wait_for_timeout(1200)

    # ---------------- Tahap 1: menu
    await wait_step(page, 'Buka dapur')
    checks['sorotan_tombol_masak'] = await page.evaluate("() => document.querySelector('[data-tut=\"action-kitchen\"]').classList.contains('tut-target')")
    checks['tombol_lain_dibatasi'] = await page.evaluate("() => getComputedStyle(document.querySelector('[data-tut=\"action-shop\"]')).pointerEvents === 'none'")
    checks['cincin_sorotan'] = await page.is_visible('.tut-ring.is-on')
    await shot(page, f'{name}-01-buka-dapur')
    await click('[data-tut="action-kitchen"]'); await page.wait_for_selector('.sheet-kitchen')
    await wait_step(page, 'Pilih menu & porsi')
    await click('button[aria-label="Tambah Es teh ke daftar persiapan"]'); await page.wait_for_timeout(300)
    await wait_step(page, 'Bahan & modal')
    checks['daftar_bahan_kurang'] = await page.locator('.tut-need.is-short').count() > 0
    await shot(page, f'{name}-02-bahan-modal')
    # Tombol kembali: baca langkah sebelumnya lalu kembali.
    await click('.tut-back'); await page.wait_for_timeout(200)
    checks['tombol_kembali'] = (await page.inner_text('.tut-title')) == 'Pilih menu & porsi'
    await click('.tut-next'); await page.wait_for_timeout(200)
    await click('.tut-next'); await page.wait_for_timeout(300)
    # ---------------- Tahap 2: belanja
    await wait_step(page, 'Pergi belanja')
    await click('.sheet-kitchen .modal-close'); await page.wait_for_timeout(400)
    await click('[data-tut="action-shop"]'); await page.wait_for_selector('.sheet-shop')
    await wait_step(page, 'Beli bahan yang kurang')
    for ing in ['Teh', 'Gula', 'Air matang', 'Es batu']:
        await click(f'button[aria-label="Tambah {ing}"]')
    await click('.sheet-shop .panel-buttons .btn-primary'); await page.wait_for_timeout(500)
    await wait_step(page, 'Masak')
    await click('.sheet-shop .modal-close'); await page.wait_for_timeout(300)
    await click('[data-tut="action-kitchen"]'); await page.wait_for_selector('.sheet-kitchen')
    await click('.sheet-kitchen .panel-buttons .btn-primary'); await page.wait_for_timeout(500)
    await wait_step(page, 'Buka angkringan')
    await click('.sheet-kitchen .modal-close'); await page.wait_for_timeout(300)
    await click('[data-tut="action-start"]'); await page.wait_for_timeout(700)
    # ---------------- Tahap 3: berjualan
    await wait_step(page, 'Pelanggan datang')
    await shot(page, f'{name}-03-pelanggan')
    for title in ['Interaksi pelanggan', 'Pendapatan', 'Sampai tutup']:
        await click('.tut-next'); await wait_step(page, title)
    for _ in range(300):
        if await page.evaluate(FF, 5) == 'nosim':
            break
    await page.wait_for_selector('.sheet-report', timeout=15000)
    # ---------------- Tahap 4: laporan
    await wait_step(page, 'Pendapatan'); await page.wait_for_timeout(600)
    checks['laporan_disorot'] = await page.evaluate("() => document.querySelector('[data-tut=\"rep-revenue\"]').classList.contains('tut-target')")
    await shot(page, f'{name}-04-laporan')
    for title in ['Modal & pengeluaran', 'Keuntungan bersih', 'Pelanggan & stok', 'Faktor penjualan', 'Hari berikutnya']:
        await click('.tut-next'); await wait_step(page, title)
    await click('text=Lanjutkan ke Hari 2'); await page.wait_for_timeout(900)
    # ---------------- Tahap 5–8 (hari 2)
    await wait_step(page, 'Menu Usaha')
    await click('[data-tut="action-usaha"]'); await page.wait_for_timeout(300)
    await wait_step(page, 'Upgrade')
    await click('.business-item[data-panel="upgrade"]'); await page.wait_for_selector('.sheet-upgrade')
    await wait_step(page, 'Jenis upgrade'); await click('.tut-next')
    await wait_step(page, 'Promosi')
    await click('.sheet-upgrade .modal-close'); await page.wait_for_timeout(300)
    await click('[data-tut="action-usaha"]'); await click('.business-item[data-panel="promo"]'); await page.wait_for_selector('.sheet-promo')
    await wait_step(page, 'Cara kerja promosi'); await click('.tut-next')
    await wait_step(page, 'Bank')
    await click('.sheet-promo .modal-close'); await page.wait_for_timeout(300)
    await click('.hud-money'); await page.wait_for_selector('.sheet-bank')
    await wait_step(page, 'Deposito')
    checks['bank_disorot'] = await page.evaluate("() => document.querySelector('[data-tut=\"bank-deposit\"]').classList.contains('tut-target')")
    await click('.tut-next'); await wait_step(page, 'Pinjaman'); await click('.tut-next')
    await wait_step(page, 'Pesanan online')
    await click('.sheet-bank .modal-close'); await page.wait_for_timeout(300)
    await click('[data-tut="action-usaha"]'); await click('.business-item[data-panel="delivery"]'); await page.wait_for_selector('.sheet-online')
    await wait_step(page, 'Cara kerja pesanan online'); await click('.tut-next')
    await wait_step(page, 'Cabang')
    await click('.sheet-online .modal-close'); await page.wait_for_timeout(300)
    await click('[data-tut="action-usaha"]'); await click('.business-item[data-panel="branches"]'); await page.wait_for_selector('.sheet-branch')
    await wait_step(page, 'Membuka cabang'); await click('.tut-next')
    await wait_step(page, 'Siklus angkringan')
    await page.evaluate("() => window.__game.registry.get('uiManager').closeAllModals()")
    await page.wait_for_timeout(300)
    money_before = await page.evaluate(f"() => {CTX}.store.get().player.money")
    await click('.tut-next'); await page.wait_for_selector('.tut-done')
    await shot(page, f'{name}-05-selesai')
    checks['hadiah_tutorial'] = 'diamond' in await page.inner_text('.tut-done')
    checks['tutorial_selesai'] = await page.evaluate(STEP) == 99
    checks['kas_hadiah'] = (await page.evaluate(f"() => {CTX}.store.get().player.money")) == money_before + 100000
    checks['diamond_hadiah'] = await page.evaluate(f"() => {CTX}.premium.diamonds") == 30
    await click('.tut-done .btn-primary'); await page.wait_for_timeout(300)
    checks['panduan_hilang'] = not await page.is_visible('.tut-card')

    # ---------------- HUD diamond & hadiah harian
    checks['hud_diamond'] = (await page.inner_text('.hud-gem')).strip().startswith('30')
    checks['titik_hadiah'] = await page.evaluate("() => document.querySelector('.hud-gem').classList.contains('has-dot')")
    await click('.hud-gem'); await page.wait_for_selector('.sheet-diamond')
    await shot(page, f'{name}-06-diamond-shop')
    await click('.pm-daily-btn'); await page.wait_for_selector('.sheet-daily')
    checks['tujuh_kartu'] = await page.locator('.pm-day').count() == 7
    checks['hari_ini_disorot'] = await page.locator('.pm-day.is-today').count() == 1
    await shot(page, f'{name}-07-hadiah-harian')
    await click('.pm-claim'); await page.wait_for_timeout(400)
    checks['klaim_berhasil'] = 'Sudah diklaim' in await page.inner_text('.pm-claim')
    checks['klaim_kedua_ditolak'] = await page.is_disabled('.pm-claim')
    await click('.sheet-daily .modal-close'); await page.wait_for_timeout(300)
    # ---------------- Diamond Shop: tukar ke kas (konfirmasi)
    money = await page.evaluate(f"() => {CTX}.store.get().player.money")
    await click('.sheet-diamond .pm-card:has-text("50.000") .pm-price-btn'); await page.wait_for_selector('.pm-confirm')
    await click('.pm-confirm .btn-primary'); await page.wait_for_timeout(400)
    checks['tukar_kas'] = (await page.evaluate(f"() => {CTX}.store.get().player.money")) == money + 50000
    checks['saldo_turun'] = await page.evaluate(f"() => {CTX}.premium.diamonds") == 20
    await click('.sheet-diamond .tab-btn:has-text("Riwayat")'); await page.wait_for_timeout(200)
    checks['riwayat'] = await page.locator('.pm-ledger-row').count() >= 2
    await click('.sheet-diamond .modal-close'); await page.wait_for_timeout(300)

    # ---------------- Toko Premium (tanpa server pembayaran: tombol beli nonaktif + alasan)
    await click('.hud-menu'); await page.wait_for_selector('.pause-modal')
    await click('text=💎 Diamond & Toko'); await page.wait_for_selector('.sheet-diamond')
    await click('.sheet-diamond >> text=Beli diamond'); await page.wait_for_selector('.sheet-store')
    checks['toko_alasan'] = 'belum aktif' in await page.inner_text('.pm-store-banner')
    checks['tombol_beli_nonaktif'] = await page.is_disabled('.sheet-store .pm-rp-btn >> nth=0')
    await shot(page, f'{name}-08-toko-diamond')
    await click('.sheet-store .tab-btn:has-text("Angkringan Pass")'); await page.wait_for_timeout(200)
    checks['pass_enam_keuntungan'] = await page.locator('.pm-pass-list li').count() == 6
    await shot(page, f'{name}-09-pass')
    # Tema dimiliki (disimulasikan seperti hasil server) → bisa dipakai, warna UI berubah.
    await page.evaluate(f"() => {{ const c={CTX}; c.premium.applyVerifiedProduct({{ id:'theme_neon_street', kind:'theme', themeId:'neon_street', name:'Neon Street', description:'', price:19000 }}, {{ orderId:'JA-uji', source:'dev' }}); }}")
    await click('.sheet-store .tab-btn:has-text("Tema")'); await page.wait_for_timeout(200)
    await click('.sheet-store .pm-theme:has-text("Neon Street") .btn'); await page.wait_for_timeout(300)
    checks['tema_aktif'] = await page.evaluate("() => document.documentElement.dataset.theme === 'neon_street' && getComputedStyle(document.documentElement).getPropertyValue('--c-accent').trim() === '#3ee8e0'")
    await shot(page, f'{name}-10-tema-neon')
    await page.evaluate("() => window.__game.registry.get('uiManager').closeAllModals()")

    # ---------------- Angkringan Pass (disimulasikan seperti hasil server)
    before = await page.evaluate(f"() => {{ const s={CTX}.store.get(); return Object.values(s.inventory.products).reduce((n,b)=>n+b.reduce((m,x)=>m+x.qty,0),0); }}")
    await page.evaluate(f"() => {CTX}.premium.applyVerifiedProduct({{ id:'angkringan_pass', kind:'pass', name:'Angkringan Pass', description:'', price:99000 }}, {{ orderId:'JA-uji2', source:'dev' }})")
    await page.wait_for_timeout(400)
    after = await page.evaluate(f"() => {{ const s={CTX}.store.get(); return Object.values(s.inventory.products).reduce((n,b)=>n+b.reduce((m,x)=>m+x.qty,0),0); }}")
    checks['pass_stok_bonus'] = after > before
    checks['pass_aktif_di_save'] = await page.evaluate(f"() => {CTX}.store.get().premium.passActive")
    await page.reload(); await page.wait_for_selector('.main-menu.is-visible', timeout=60000)
    if await page.is_visible('.sheet-changelog'):
        await click('.sheet-changelog .btn-primary')
    await click('text=Lanjutkan'); await page.wait_for_selector('.action-bar'); await page.wait_for_timeout(1500)
    reload = await page.evaluate(f"() => {{ const s={CTX}.store.get(); return [s.premium.passActive, Object.values(s.inventory.products).reduce((n,b)=>n+b.reduce((m,x)=>m+x.qty,0),0)]; }}")
    checks['pass_tetap_setelah_reload'] = reload[0] is True
    checks['bonus_tidak_dobel_saat_reload'] = reload[1] == after
    checks['tema_tetap_setelah_reload'] = await page.evaluate("() => document.documentElement.dataset.theme === 'neon_street'")
    await shot(page, f'{name}-11-setelah-reload')

    errs = [e for e in errors if 'favicon' not in e and 'Failed to load resource' not in e]
    await ctx.close()
    return checks, errs


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        ok = True
        for name, vp, mobile in [('desktop', {'width': 1280, 'height': 800}, False), ('ponsel', {'width': 390, 'height': 844}, True)]:
            checks, errs = await flow(browser, name, vp, mobile)
            bad = [k for k, v in checks.items() if not v]
            print(f'{name}: {len(checks) - len(bad)}/{len(checks)} lulus', ('GAGAL: ' + ', '.join(bad)) if bad else '')
            if errs:
                print('  error console:', errs[:5])
            ok = ok and not bad and not errs
        await browser.close()
        sys.exit(0 if ok else 1)

asyncio.run(main())
