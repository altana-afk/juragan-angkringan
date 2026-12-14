"""
Uji browser side story "Angkringan Terakhir: Gardi Widjaya" (0.25.0).

Memeriksa di desktop (1280x800) & ponsel (390x844):
- sebelum cerita Dapur Kardi selesai: minigame ODGJ normal, tanpa dialog cerita, ODGJ langsung pergi;
- sesudahnya: dialog babak muncul setelah panel hasil minigame ditutup, ODGJ menunggu lalu pergi;
- Esc di tengah dialog: babak tidak tercatat dan diputar lagi di kunjungan berikutnya;
- lima babak berurutan (petunjuk diberikan lewat kabar), catatan di Kabar Kampung;
- jam 22.00 tanpa ditangani: ODGJ pergi sendiri tanpa dialog cerita; tanpa error console.

Pakai:
    npx vite --port 5173      (atau: npm run build && npx vite preview --port 4173)
    python tests/e2e/gardi.py http://localhost:5173 [id|en]
"""
import asyncio, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173'
LANG = sys.argv[2] if len(sys.argv) > 2 else 'id'
URL = f'{BASE}/?debug&lang={LANG}'
CTX = "window.__game.registry.get('gameContext')"
SCENE = "window.__game.scene.getScene('AngkringanScene')"
CLUES = ['gardi_warung', 'gardi_foto', 'gardi_kebakaran', 'gardi_resep']


async def close_modals(page):
    # Hadiah Harian (0.26.0) bisa muncul sendiri sekali per sesi: tutup tanpa mengklaim.
    if await page.is_visible('.sheet-daily .modal-close'):
        await page.click('.sheet-daily .modal-close')
        await page.wait_for_timeout(300)
    for _ in range(5):
        if await page.is_visible('.modal .btn-primary:not([disabled])'):
            await page.click('.modal .btn-primary:not([disabled])')
            await page.wait_for_timeout(300)


async def odgj_ready(page):
    """Mulai berjualan, munculkan ODGJ (tombol debug), tunggu sampai dia berdiri di dekat gerobak."""
    await page.evaluate(f"() => {CTX}.store.update('uji-stok', d => {{ for (const id of ['teh_hangat','nasi_goreng']) d.inventory.products[id]=[{{qty:10, expiresDay:d.calendar.day+2, unitCost:1500}}]; }})")
    await page.evaluate(f"() => {CTX}.bus.emit('sales:start-request')")
    await page.wait_for_timeout(400)
    if await page.is_visible('.modal .btn-danger'):
        await page.click('.modal .btn-danger')
    await page.evaluate(f"() => {SCENE}.sales.debugChallenge('odgj')")
    await page.evaluate(f"() => {SCENE}.sales.setSpeed(3)")
    for _ in range(160):
        if await page.evaluate(f"() => {CTX}.store.get().challenges.today?.odgj?.status") == 'datang':
            break
        await page.wait_for_timeout(250)
    await page.evaluate(f"() => {SCENE}.sales.setSpeed(1)")
    await page.wait_for_timeout(1200)
    await close_modals(page)


async def skip_minigame(page):
    """Buka panel ODGJ, pilih Lewati (berikan teh & nasi), tutup panel hasil."""
    await page.evaluate(f"() => {SCENE}.sales.openChallengePanel('odgj')")
    try:
        await page.wait_for_selector('.challenge-panel', timeout=8000)
    except Exception:
        diag = await page.evaluate(f"""() => {{ const s = {SCENE}; const st = {CTX}.store.get(); return {{ day: st.calendar.day, clock: st.calendar.clockMinutes,
          phase: st.phase, odgj: st.challenges.today?.odgj, sim: !!s.sales.sim, modal: s.sales.ui.hasOpenModal(),
          dialog: !!document.querySelector('.dialogue-panel'), modals: [...document.querySelectorAll('.modal h2')].map(x => x.innerText) }}; }}""")
        raise RuntimeError(f'panel ODGJ tidak terbuka: {diag}')
    await page.click('.challenge-skip >> nth=0')
    await page.wait_for_selector('.challenge-result')
    waiting = await page.evaluate(f"() => {SCENE}.sales.challenges.guests.get('odgj')?.leaving")
    await page.click('.challenge-panel .btn-primary')
    await page.wait_for_timeout(500)
    return waiting


async def finish_dialog(page):
    for _ in range(40):
        if not await page.is_visible('.dialogue-panel'):
            return
        if await page.is_visible('.dialogue-choice'):
            await page.click('.dialogue-choice')
        else:
            await page.click('.dialogue-next')
        await page.wait_for_timeout(300)


async def end_day(page):
    await page.evaluate(f"() => {SCENE}.sales.end()")
    await page.wait_for_timeout(600)
    await close_modals(page)
    await page.evaluate(f"() => {CTX}.store.update('uji-besok', d => {{ d.calendar.day += 1; d.phase='persiapan'; d.challenges.today=null; }})")


async def flow(browser, name, viewport, mobile):
    ctx = await browser.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile)
    page = await ctx.new_page()
    errors, checks = [], {}
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    await page.goto(URL)
    await page.wait_for_selector('.main-menu.is-visible', timeout=60000)
    if await page.is_visible('.sheet-changelog'):
        await page.click('.sheet-changelog .btn-primary')
        await page.wait_for_timeout(300)
    await page.click('.main-menu .btn-primary')
    await page.wait_for_selector('.action-bar', timeout=30000)
    await page.wait_for_timeout(800)
    await page.evaluate(f"() => {{ const c = {CTX}; c.actions.updateTutorial(true); c.store.update('uji', d => {{ d.calendar.day = 60; }}); }}")

    # 1) Terkunci
    await odgj_ready(page)
    checks['terkunci_odgj_langsung_pergi'] = await skip_minigame(page) is True
    checks['terkunci_tanpa_dialog'] = not await page.is_visible('.dialogue-panel')
    checks['terkunci_progres_nol'] = await page.evaluate(f"() => {CTX}.store.get().gardi.unlockedDay") == 0
    await end_day(page)

    # 2) Terbuka (status Dapur Kardi yang sudah ada), Esc → diulang
    await page.evaluate(f"() => {CTX}.store.update('uji', d => {{ d.story.choice='gotong'; d.story.choiceDay=d.calendar.day-3; d.story.ending='gotong_royong'; d.story.endingSeen=true; }})")
    await odgj_ready(page)
    checks['terbuka_odgj_menunggu_dialog'] = await skip_minigame(page) is False
    checks['dialog_muncul_setelah_minigame'] = await page.is_visible('.dialogue-panel')
    checks['jam_berhenti_saat_dialog'] = await page.evaluate(f"() => {SCENE}.sales.ui.isTimeHeld()")
    await page.keyboard.press('Escape')
    await page.wait_for_timeout(400)
    checks['esc_babak_tidak_tercatat'] = await page.evaluate(f"() => {CTX}.store.get().gardi.act") == 0
    checks['esc_odgj_tetap_pergi'] = await page.evaluate(f"() => {SCENE}.sales.challenges.guests.get('odgj')?.leaving ?? true")
    await end_day(page)

    # 3) Lima babak
    for act in range(1, 6):
        if act > 1:
            await page.evaluate(f"() => {{ const c = {CTX}; c.store.update('uji-kabar', d => {{ d.story.news['{CLUES[act-2]}'] = {{status:'belum_dibaca', receivedDay: d.calendar.day}}; }}); c.actions.readNews('{CLUES[act-2]}'); }}")
        await odgj_ready(page)
        await skip_minigame(page)
        shown = await page.is_visible('.dialogue-panel')
        await finish_dialog(page)
        checks[f'babak_{act}'] = shown and await page.evaluate(f"() => {CTX}.store.get().gardi.act") == act
        await end_day(page)
    checks['cerita_selesai'] = await page.evaluate(f"() => {CTX}.store.get().gardi.done")

    # 4) Setelah selesai: tetap datang & minigame tetap ada, tanpa dialog
    await odgj_ready(page)
    await skip_minigame(page)
    checks['selesai_tanpa_dialog_lagi'] = not await page.is_visible('.dialogue-panel')
    await end_day(page)

    # 5) Jam 22.00 tanpa ditangani
    await odgj_ready(page)
    await page.evaluate(f"""() => {{ const s = {SCENE}; for (let i = 0; i < 400; i++) {{ const ev = s.sales.sim.advance(1); s.sales.layer.handleEvents(ev); s.sales.tickChallenges();
      if (s.sales.ctx.store.get().calendar.clockMinutes >= 22 * 60 + 2) break; }} }}""")
    await page.wait_for_timeout(400)
    checks['jam_22_pergi_sendiri'] = await page.evaluate(f"() => {CTX}.store.get().challenges.today.log.some(e => e.kind === 'odgj' && e.result === 'pergi')")
    checks['jam_22_tanpa_dialog'] = not await page.is_visible('.dialogue-panel')
    await end_day(page)

    # 6) Catatan
    await page.evaluate(f"() => {CTX}.bus.emit('ui:open-panel', {{ panel: 'story', tab: 'gardi' }})")
    await page.wait_for_selector('.sheet-story')
    checks['catatan_lima_babak'] = await page.eval_on_selector_all('.sheet-story .story-gardi', 'els => els.length') >= 6 + len(CLUES) - 1
    checks['tanpa_error_console'] = not errors
    await ctx.close()
    bad = [k for k, v in checks.items() if not v]
    print(f"{name}: {len(checks) - len(bad)}/{len(checks)} lulus" + (f" — GAGAL: {bad} {errors[:3]}" if bad else ''))
    return not bad


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        ok = await flow(browser, f'desktop-{LANG}', {'width': 1280, 'height': 800}, False)
        ok = await flow(browser, f'ponsel-{LANG}', {'width': 390, 'height': 844}, True) and ok
        await browser.close()
    sys.exit(0 if ok else 1)

asyncio.run(main())
