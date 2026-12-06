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
    await page.goto(f'{BASE}/?mpdev={name}&lang={lang}&debug=1')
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
        await alice.wait_for_timeout(400)  # tunggu animasi modal selesai sebelum mengisi
        await alice.fill('.mp-modal input[type=text]', ROOM)
        await alice.fill('.mp-modal input[type=password]', 'rahasia1')
        await alice.tap('.mp-chip:has-text("10")')
        await shot(alice, '03-buat-room-ponsel')
        await alice.tap('.mp-modal .btn-primary')
        await alice.wait_for_selector('.mp-hud-top', timeout=15000)
        await alice.wait_for_function("/Rp[0-9.]+/.test(document.querySelector('.mp-wallet')?.textContent ?? '')", timeout=15000)
        ok(ROOM in await alice.locator('.mp-hud-title').inner_text(), 'room dibuat & peta produksi langsung tampil')
        clock1 = await alice.locator('.mp-clock').inner_text()
        ok(clock1.startswith('Hari 1 ·'), f'jam dunia tampil ({clock1})')
        ok('5.000.000' in await alice.locator('.mp-wallet').inner_text(), 'saldo Multiplayer (modal awal Rp5.000.000) tampil')
        await alice.wait_for_timeout(600)
        await shot(alice, '05-dunia-ponsel')

        bctx, budi, berr = await open_device(browser, f'budi{RUN}', {'width': 1280, 'height': 800}, False)
        await budi.click('.btn-multiplayer')
        card = budi.locator('.mp-room', has_text=ROOM)
        await card.wait_for(timeout=15000)
        ctext = await card.inner_text()
        ok('🔒' in ctext and '1/10' in ctext, f'budi melihat room di daftar (🔒, 1/10) [{ctext!r}]')
        await card.locator('button').click()
        await budi.fill('.mp-modal input[type=password]', 'salah123')
        await budi.click('.mp-modal .btn-primary')
        await budi.wait_for_selector('.mp-form-error:has-text("salah")', timeout=10000)
        ok(True, 'password salah ditolak dengan pesan jelas')
        await budi.fill('.mp-modal input[type=password]', 'rahasia1')
        await budi.click('.mp-modal .btn-primary')
        await budi.wait_for_selector('.mp-hud-top', timeout=15000)
        await budi.wait_for_function("document.querySelector('.mp-online')?.textContent.includes('2/10')", timeout=15000)
        ok(True, 'budi masuk peta produksi; 2/10 online')

        async def tap_plot(page, plot, mobile):
            await page.evaluate(f"() => window.__game.scene.getScene('MpWorldScene').focusPlot('{plot}')")
            await page.wait_for_timeout(200)
            vp = page.viewport_size
            if mobile:
                await page.touchscreen.tap(vp['width'] / 2, vp['height'] / 2)
            else:
                await page.mouse.click(vp['width'] / 2, vp['height'] / 2)
            await page.wait_for_selector('.mp-modal', timeout=5000)

        # Alice (ponsel) membeli plot dengan mengetuk peta.
        await tap_plot(alice, 'G05', True)
        sheet = await alice.locator('.mp-modal').inner_text()
        ok('Plot G05' in sheet and 'Belum dimiliki' in sheet and '150.000' in sheet, 'ketuk plot → info plot kosong & harga')
        await shot(alice, '06-info-plot-ponsel')
        await alice.tap('.mp-modal .btn-primary:has-text("Beli plot")')
        await alice.wait_for_function("document.querySelector('.mp-wallet')?.textContent.includes('4.850.000')", timeout=10000)
        ok(True, 'plot dibeli; saldo alice menjadi Rp4.850.000 (dari server)')

        # Budi (desktop) melihat pemilik baru & tidak bisa membeli/membangun.
        await tap_plot(budi, 'G05', False)
        bsheet = await budi.locator('.mp-modal').inner_text()
        ok(f'alice{RUN}' in bsheet and 'Beli plot' not in bsheet and 'Bangun' not in bsheet, 'budi melihat plot G05 milik alice, tanpa tombol beli/bangun')
        ok('4.850.000' not in bsheet, 'saldo alice tidak terlihat oleh budi')
        await budi.keyboard.press('Escape')

        # Alice membangun gudang; budi melihat bangunannya.
        await tap_plot(alice, 'G05', True)
        await alice.tap('.mp-build-option:has-text("Gudang")')
        await alice.wait_for_function("document.querySelector('.mp-wallet')?.textContent.includes('4.650.000')", timeout=10000)
        ok(True, 'alice membangun gudang (Rp200.000)')
        await budi.wait_for_timeout(500)
        await tap_plot(budi, 'G05', False)
        ok('Gudang' in await budi.locator('.mp-modal').inner_text(), 'budi melihat gudang alice di plot yang sama')
        await budi.keyboard.press('Escape')
        await alice.wait_for_timeout(400)
        await shot(alice, '07-dunia-ponsel-bangunan')
        await shot(budi, '08-dunia-desktop')

        # Angkringan pribadi (alice, ponsel) & kunjungan (budi, desktop).
        await alice.tap('.mp-hud-bottom button:has-text("Angkringanku")')
        await alice.wait_for_function("document.querySelector('.mp-hud-stats')?.textContent.includes('terjual')", timeout=15000)
        await alice.wait_for_function("window.__game.scene.isActive('MpStallScene')", timeout=10000)
        ok(True, 'alice membuka angkringannya (scene angkringan Single-player dipakai ulang)')
        # NPC pelanggan, penjual & kucing hidup di area angkringan (kosmetik dari simulasi Single-player).
        await alice.wait_for_function("(() => { const s = window.__game.scene.getScene('MpStallScene'); return s && s.life && s.life.sim && s.life.sim.groups.length > 0; })()", timeout=30000)
        life = await alice.evaluate("(() => { const s = window.__game.scene.getScene('MpStallScene'); return { groups: s.life.sim.groups.length, vendor: !!s.life.life.vendorSprite, cat: !!s.life.life.petSprite }; })()")
        ok(life['groups'] > 0 and life['vendor'] and life['cat'], f'pelanggan NPC datang, penjual & kucing tampil di angkringan ({life})')
        # HUD ponsel: tidak ada teks yang terpotong (tanpa elipsis / meluber).
        cut = await alice.evaluate("[...document.querySelectorAll('.mp-hud-top strong, .mp-hud-top .mp-hud-sub, .mp-hud-top .mp-hud-stat, .mp-hud-top .mp-wallet')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth).map(e => e.textContent)")
        ok(cut == [], f'HUD angkringan di ponsel tidak terpotong {cut}')
        await alice.wait_for_timeout(2500)
        await shot(alice, '10b-angkringan-npc-ponsel')
        ok(await alice.locator('.mp-stock-board .board-toggle:has-text("Siap Dijual")').count() == 1, 'papan Siap Dijual tampil di angkringan pemilik')
        await alice.tap('.mp-hud-bottom button:has-text("Menu & masak")')
        await alice.wait_for_selector('.mp-menu-row')
        await shot(alice, '09-menu-masak-ponsel')
        wal_before = await alice.locator('.mp-wallet').inner_text()
        await alice.locator('.mp-menu-row .mp-cook').first.tap()
        await alice.wait_for_function("[...document.querySelectorAll('.mp-menu-row')].some(r => r.textContent.includes('5 porsi siap'))", timeout=10000)
        ok(await alice.locator('.mp-wallet').inner_text() != wal_before, 'masak 5 porsi: stok tampil & saldo terpotong oleh server')
        ok('Mutu 50' in await alice.locator('.mp-menu-row').first.inner_text(), 'porsi dari bahan pasar NPC bermutu standar (Mutu 50)')

        # Resep sendiri (M6): racik, lihat kecocokan, uji coba & simpan.
        await alice.tap('.mp-modal button:has-text("Resep sendiri")')
        await alice.wait_for_selector('.mp-lab select[aria-label="Tambah bahan"]')
        await alice.select_option('.mp-lab select[aria-label="Resep dasar"]', 'nasi_goreng')
        await alice.select_option('.mp-lab select[aria-label="Tambah bahan"]', 'sosis')
        await alice.wait_for_selector('.mp-lab-result.is-sangat_cocok')
        ok(True, 'kecocokan tampil langsung: nasi goreng + sosis = Sangat cocok')
        await alice.fill('.mp-lab input[aria-label="Nama resep"]', 'Nasgor Sosis')
        await shot(alice, '10a-resep-sendiri-ponsel')
        await alice.tap('.mp-lab .btn-primary:has-text("Uji coba")')
        try:
            await alice.wait_for_selector('.mp-lab .mp-player-name:has-text("Nasgor Sosis")', timeout=10000)
        except Exception:
            print('    pesan:', await alice.locator('.mp-lab .mp-form-error').inner_text())
            raise
        ok(True, 'resep sendiri tersimpan setelah uji coba (server)')
        await alice.keyboard.press('Escape')
        await alice.wait_for_timeout(300)
        await alice.tap('.mp-hud-bottom button:has-text("Menu & masak")')
        await alice.wait_for_selector('.mp-menu-row:has-text("Nasgor Sosis")')
        row = await alice.locator('.mp-menu-row', has_text='Nasgor Sosis').inner_text()
        ok('1 porsi siap' in row and 'Mutu 65' in row, 'porsi uji coba siap dijual dengan bonus mutu (65)')

        # Minigame racik: susun urutan tempe goreng (minyak dulu → tempe) → bonus mutu +5 dari server.
        await alice.wait_for_selector('.mp-menu-row:has-text("Tempe goreng") button:has-text("Racik")')
        await alice.locator('.mp-menu-row', has_text='Tempe goreng').locator('button:has-text("Racik")').tap()
        await alice.wait_for_selector('.mp-racik')
        await alice.tap('.mp-racik .mp-chip:has-text("Minyak")')
        await alice.tap('.mp-racik .mp-chip:has-text("Tempe")')
        await shot(alice, '10b-racik-ponsel')
        await alice.tap('.mp-racik .btn-primary:has-text("Masak")')
        await alice.wait_for_selector('.toast:has-text("Urutan sempurna"), .notification:has-text("Urutan sempurna"), :text("Urutan sempurna")', timeout=10000)
        ok(True, 'racik dengan urutan benar → bonus mutu dari server')

        # Lisensi: alice membagikan "Nasgor Sosis" berlisensi Rp1.000/porsi.
        await alice.tap('.mp-hud-bottom button:has-text("Menu & masak")')
        await alice.tap('.mp-modal button:has-text("Resep sendiri")')
        await alice.wait_for_selector('.mp-lab .mp-share-row')
        await alice.select_option('.mp-lab .mp-share-row select', 'licensed')
        await alice.fill('.mp-lab .mp-share-row input', '1000')
        await alice.tap('.mp-lab .mp-share-row button:has-text("Simpan")')
        await alice.wait_for_selector('.mp-lab .mp-player-meta:has-text("Berlisensi")', timeout=10000)
        ok(True, 'alice membagikan resepnya berlisensi Rp1.000/porsi')
        await shot(alice, '10c-bagikan-resep-ponsel')
        await alice.keyboard.press('Escape')
        await alice.wait_for_timeout(500)
        await shot(alice, '10-angkringan-ponsel')

        await budi.click('.mp-hud-bottom button:has-text("Pemain")')
        await budi.locator('.mp-modal .mp-player', has_text=f'alice{RUN}').locator('button:has-text("Kunjungi")').click()
        await budi.wait_for_function(f"document.querySelector('.mp-hud-title')?.textContent.includes('alice{RUN}')", timeout=15000)
        ok(await budi.locator('.mp-visit-tag').count() == 1, 'budi berkunjung ke angkringan alice (label Berkunjung)')
        ok(await budi.locator('.mp-hud-bottom button:has-text("Upgrade")').count() == 0 and await budi.locator('.mp-wallet').count() == 0, 'pengunjung tidak punya tombol kelola & tidak melihat saldo alice')
        await budi.click('.mp-hud-bottom button:has-text("Lihat menu")')
        await budi.wait_for_selector('.mp-modal .mp-player:has-text("Nasgor Sosis")')
        ok('Mutu 65' in await budi.locator('.mp-modal .mp-player', has_text='Nasgor Sosis').inner_text(), 'pengunjung melihat resep sendiri alice & mutunya')
        await shot(budi, '11a-menu-pengunjung-desktop')
        await budi.keyboard.press('Escape')
        await budi.click('.mp-hud-bottom button:has-text("Lihat menu")')
        await budi.wait_for_selector('.mp-modal .mp-player')
        vtext = await budi.locator('.mp-modal').inner_text()
        ok('Tersedia' in vtext and 'Masak' not in vtext and 'porsi siap' not in vtext, 'pengunjung melihat menu & ketersediaan, tanpa stok/tombol masak')
        await budi.keyboard.press('Escape')
        # Budi memakai resep alice lewat lisensi dari angkringannya sendiri.
        await budi.click('.mp-hud-top .mp-icon-btn')
        await budi.wait_for_selector('.mp-hud-bottom button:has-text("Angkringanku")', timeout=10000)
        await budi.click('.mp-hud-bottom button:has-text("Angkringanku")')
        await budi.click('.mp-hud-bottom button:has-text("Menu & masak")')
        await budi.click('.mp-modal button:has-text("Resep sendiri")')
        await budi.click('.mp-lab .mp-tabs button:has-text("Resep pemain lain")')
        await budi.wait_for_selector('.mp-lab .mp-player:has-text("Nasgor Sosis")')
        await shot(budi, '11b-resep-pemain-lain-desktop')
        await budi.click('.mp-lab .mp-player:has-text("Nasgor Sosis") button:has-text("Pakai")')
        await budi.wait_for_selector('.mp-lab .mp-player:has-text("Nasgor Sosis") button:has-text("Lepas")', timeout=10000)
        await budi.keyboard.press('Escape')
        await budi.click('.mp-hud-bottom button:has-text("Menu & masak")')
        await budi.wait_for_selector('.mp-menu-row:has-text("Nasgor Sosis")')
        a_wal = await alice.locator('.mp-wallet').inner_text()
        await budi.locator('.mp-menu-row', has_text='Nasgor Sosis').locator('.mp-cook').click()
        await budi.wait_for_function("[...document.querySelectorAll('.mp-menu-row')].some(r => r.textContent.includes('Nasgor Sosis') && r.textContent.includes('5 porsi siap'))", timeout=10000)
        ok(True, 'budi memasak resep alice (lisensi) — porsi langsung bertambah')
        await alice.wait_for_function(f"document.querySelector('.mp-wallet')?.textContent !== {a_wal!r}", timeout=10000)
        ok(True, 'bayaran lisensi langsung masuk ke saldo alice')
        await budi.keyboard.press('Escape')
        await budi.keyboard.press('Escape')
        await budi.wait_for_timeout(500)
        await shot(budi, '11-kunjungan-desktop')
        await budi.click('.mp-hud-top .mp-icon-btn')
        await budi.wait_for_selector('.mp-hud-bottom button:has-text("Plot saya")', timeout=10000)
        ok(await budi.evaluate("window.__game.scene.isActive('MpWorldScene') && !window.__game.scene.isActive('MpStallScene')"), 'kembali ke dunia produksi; koneksi room tetap')
        await alice.tap('.mp-hud-top .mp-icon-btn')
        await alice.wait_for_selector('.mp-hud-bottom button:has-text("Plot saya")', timeout=10000)

        # Gudang pribadi (M4): buka di ponsel, beli bahan dari pasar NPC, isi diperbarui server.
        await alice.tap('.mp-hud-bottom button:has-text("Gudang")')
        await alice.wait_for_selector('.mp-modal .mp-buy-row')
        ok('Gudang kosong' in await alice.locator('.mp-modal').inner_text(), 'panel Gudang terbuka (masih kosong)')
        await alice.select_option('.mp-modal .mp-select', 'kedelai')
        await alice.fill('.mp-modal .mp-qty', '20')
        wal_before = await alice.locator('.mp-wallet').inner_text()
        await alice.tap('.mp-modal .mp-buy-row .btn-primary')
        await alice.wait_for_function("[...document.querySelectorAll('.mp-modal .mp-player-name')].some(n => n.textContent.includes('Kedelai · 20'))", timeout=10000)
        ok(await alice.locator('.mp-wallet').inner_text() != wal_before, 'beli 20 kedelai: masuk gudang & saldo terpotong oleh server')
        cap = await alice.locator('.mp-modal').inner_text()
        ok('20 / 200' in cap or '20 / 800' in cap, f'kapasitas gudang terisi tampil')
        await shot(alice, '12-gudang-ponsel')
        await alice.keyboard.press('Escape')
        await budi.click('.mp-hud-bottom button:has-text("Gudang")')
        await budi.wait_for_selector('.mp-modal .mp-buy-row')
        ok('Kedelai' not in (await budi.locator('.mp-modal .mp-player-list').inner_text() if await budi.locator('.mp-modal .mp-player-list').count() else ''), 'gudang budi terpisah dari gudang alice')
        await shot(budi, '13-gudang-desktop')
        await budi.keyboard.press('Escape')

        # Pasar (M5): alice (ponsel) memasang kedelai; budi (desktop) melihat & membeli; kiriman tercatat.
        await alice.tap('.mp-hud-bottom button:has-text("Pasar")')
        await alice.wait_for_selector('.mp-modal .mp-tabs')
        await alice.tap('.mp-modal .mp-tabs button:has-text("Jual")')
        await alice.wait_for_selector('.mp-modal .mp-sell-summary')
        await alice.fill('.mp-modal .mp-field-row .mp-qty >> nth=0', '10')
        await alice.tap('.mp-modal .btn-primary:has-text("Pasang di etalase")')
        await alice.tap('.mp-modal .mp-tabs button:has-text("Etalase")')
        await alice.wait_for_selector('.mp-modal .mp-listing:has-text("Kedelai")', timeout=10000)
        ok(True, 'alice memasang 10 kedelai di etalase pasar')
        await shot(alice, '14-pasar-ponsel')
        await budi.click('.mp-hud-bottom button:has-text("Pasar")')
        await budi.wait_for_selector('.mp-modal .mp-listing:has-text("Kedelai")', timeout=10000)
        ok(f'alice{RUN}' in await budi.locator('.mp-modal .mp-listing').first.inner_text(), 'budi melihat etalase alice')
        bw = await budi.locator('.mp-wallet').inner_text()
        await budi.click('.mp-modal .mp-listing .btn-primary')
        await budi.wait_for_selector('.mp-modal .mp-tabs button:has-text("Kiriman (1)")', timeout=10000)
        ok(await budi.locator('.mp-wallet').inner_text() != bw, 'budi membeli; saldo terpotong & kiriman tercatat')
        await shot(budi, '15-pasar-desktop')
        await budi.click('.mp-modal .mp-tabs button:has-text("Kontrak")')
        await budi.wait_for_selector('.mp-modal .mp-offer-summary')
        await shot(budi, '16-kontrak-desktop')
        await budi.keyboard.press('Escape')
        await alice.keyboard.press('Escape')

        # Event dunia (M9): chip tampil bila ada event aktif/akan datang; ketuk → panel daftar event.
        if await alice.locator('.mp-event-chip:not([hidden])').count():
            await alice.tap('.mp-event-chip')
            await alice.wait_for_selector('.mp-modal:has-text("Event dunia")', timeout=5000)
            ok(True, 'chip event → panel Event dunia terbuka')
            await shot(alice, '22-event-ponsel')
            await alice.keyboard.press('Escape')
        else:
            ok(await alice.locator('.mp-event-chip').count() == 1, 'chip event tersembunyi karena dunia sedang tenang')

        # Peringkat (M8) di ponsel.
        await alice.tap('.mp-hud-bottom button:has-text("Pemain")')
        await alice.tap('.mp-modal .mp-tabs button:has-text("Peringkat")')
        await alice.wait_for_selector('.mp-modal .mp-rank-list li', timeout=10000)
        over = await alice.evaluate("[...document.querySelectorAll('.mp-rank-list li')].some(e => e.scrollWidth > e.clientWidth + 1)")
        ok(not over, 'peringkat di ponsel rapi (tidak meluber)')
        await shot(alice, '21-peringkat-ponsel')
        await alice.keyboard.press('Escape')

        # Investasi (M7): HUD 6 tombol rapi di ponsel; alice menawarkan 5% angkringannya; budi (desktop) membeli 1%.
        hud = await alice.evaluate("(() => { const r = [...document.querySelectorAll('.mp-hud-bottom .btn')].map(b => b.getBoundingClientRect()); return { n: r.length, rows: new Set(r.map(x => Math.round(x.top))).size, over: r.some(x => x.right > innerWidth + 1) }; })()")
        ok(hud['n'] == 6 and hud['rows'] == 2 and not hud['over'], f'HUD ponsel: 6 tombol dalam 2 baris tanpa meluber ({hud})')
        await alice.tap('.mp-hud-bottom button:has-text("Investasi")')
        await alice.wait_for_selector('.mp-modal .mp-tabs')
        await alice.tap('.mp-modal .mp-tabs button:has-text("Usahaku")')
        await alice.wait_for_selector('.mp-modal .mp-share-bar')
        await alice.tap('.mp-modal .btn-primary:has-text("Tawarkan saham")')
        await alice.wait_for_selector('.mp-modal .mp-listing:has-text("Batalkan")', timeout=10000)
        ok(True, 'alice menawarkan saham angkringannya')
        await shot(alice, '17-investasi-ponsel')
        await budi.click('.mp-hud-bottom button:has-text("Investasi")')
        await budi.wait_for_selector(f'.mp-modal .mp-listing:has-text("alice{RUN}")', timeout=10000)
        bw = await budi.locator('.mp-wallet').inner_text()
        await budi.click('.mp-modal .mp-listing .btn-primary')
        await budi.wait_for_function(f"document.querySelector('.mp-wallet')?.textContent !== {bw!r}", timeout=10000)
        await budi.click('.mp-modal .mp-tabs button:has-text("Portofolio")')
        await budi.wait_for_selector(f'.mp-modal .mp-listing:has-text("alice{RUN}")', timeout=10000)
        ok('1%' in await budi.locator('.mp-modal .mp-listing').first.inner_text(), 'budi membeli 1% saham alice; muncul di portofolio')
        await shot(budi, '18-investasi-desktop')
        await budi.click('.mp-modal .mp-tabs button:has-text("Kelompok")')
        await budi.fill('.mp-modal .mp-input', f'Kongsi {RUN}')
        await budi.click('.mp-modal .btn-primary:has-text("Buat kelompok")')
        await budi.wait_for_selector('.mp-modal .mp-stat:has-text("Kas")', timeout=10000)
        ok(True, 'budi membuat kelompok usaha')
        await shot(budi, '19-kelompok-desktop')
        await budi.keyboard.press('Escape')
        await alice.keyboard.press('Escape')

        # Daftar pemain & keluar-masuk.
        await budi.click('.mp-hud-bottom button:has-text("Pemain")')
        ok(await budi.locator('.mp-modal .mp-player.is-online').count() == 2, 'daftar pemain: 2 online')
        await budi.click('.mp-modal .mp-tabs button:has-text("Peringkat")')
        await budi.wait_for_selector('.mp-modal .mp-rank-list li', timeout=10000)
        ok(await budi.locator('.mp-modal .mp-rank-list li').count() == 2 and '🏅' in await budi.locator('.mp-modal .mp-rank-list').inner_text(), 'papan peringkat: 2 angkringan dengan reputasi')
        await shot(budi, '20-peringkat-desktop')
        await budi.keyboard.press('Escape')
        await budi.click('.mp-hud-top .mp-icon-btn')
        await budi.wait_for_selector('.mp-section-head', timeout=10000)
        await alice.wait_for_function("document.querySelector('.mp-online')?.textContent.includes('1/10')", timeout=10000)
        ok(True, 'alice melihat budi keluar (1/10 online)')
        await budi.wait_for_selector('.mp-continue', timeout=10000)
        await budi.click('.mp-continue')
        await budi.wait_for_selector('.mp-hud-top', timeout=15000)
        await tap_plot(budi, 'G05', False)
        ok('Gudang' in await budi.locator('.mp-modal').inner_text(), 'setelah masuk lagi, bangunan alice tetap terlihat')
        await budi.keyboard.press('Escape')

        # Pindah area berulang: keluar-masuk room 3x tanpa error, lalu kembali ke menu utama.
        for _ in range(3):
            await budi.click('.mp-hud-top .mp-icon-btn')
            await budi.wait_for_selector('.mp-continue', timeout=10000)
            await budi.click('.mp-continue')
            await budi.wait_for_selector('.mp-hud-top', timeout=15000)
        ok(True, 'keluar-masuk room 3× berturut-turut')
        await budi.click('.mp-hud-top .mp-icon-btn')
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
