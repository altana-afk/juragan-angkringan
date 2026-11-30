"""
E2E dashboard admin iklan (Milestone 5), di desktop (1280×800) dan HP (390×844, sentuh).

    npm run admin:build
    node --experimental-strip-types tests/e2e/admin_server.ts 8799      # terminal lain
    python tests/e2e/admin_dashboard.py [http://127.0.0.1:8799] [folder-screenshot]

Memeriksa: login salah/benar, 6 halaman tampil tanpa error console/CSP, spanduk DATA DEMO, semua tombol
benar-benar mengubah data di server (status billboard, ganti nama, uji koneksi, nyalakan/matikan provider,
prioritas slot, pengaturan, CSV), validasi form, bahasa Inggris, peran viewer tanpa tombol ubah,
sesi habis → kembali ke login, dan tidak ada scroll horizontal di HP.
"""
import asyncio, json, os, sys, urllib.request
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8799'
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
ADMIN = ('admin', 'sandi-admin-uji-123')
VIEWER = ('lihat', 'sandi-viewer-uji-123')
results = []


def check(name, ok, detail=''):
    results.append((name, bool(ok), detail))
    print(('PASS ' if ok else 'FAIL ') + name + (f' · {detail}' if detail else ''))


def api(method, path, body=None, token=None):
    req = urllib.request.Request(BASE + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Content-Type': 'application/json', **({'Authorization': f'Bearer {token}'} if token else {})})
    with urllib.request.urlopen(req) as r:
        return json.loads(r.read())


async def login(page, user, pw):
    await page.goto(BASE + '/admin/')
    await page.fill('#login-user', user)
    await page.fill('#login-pass', pw)
    await page.click('.login-card button[type=submit]')
    await page.wait_for_selector('.content .page-head h1')


async def go(page, path, mobile):
    if mobile:
        await page.click('.menu-btn')
        await page.wait_for_selector('dialog.drawer[open]')
        await page.click(f'dialog.drawer a[data-path="{path}"]')
        await page.wait_for_function("() => !document.querySelector('dialog.drawer').open")
    else:
        await page.click(f'.side a[data-path="{path}"]')
    await page.wait_for_function(f"() => location.hash === '#/{path}' && document.querySelector('.nav-link[aria-current=page]')?.dataset.path === '{path}'")
    await page.wait_for_selector('.content .page-head h1')
    await page.wait_for_function("() => !document.querySelector('.content [aria-busy=true]')")


async def no_overflow(page, label):
    w = await page.evaluate('() => [document.documentElement.scrollWidth, window.innerWidth]')
    check(f'{label}: tanpa scroll horizontal', w[0] <= w[1], f'{w[0]} <= {w[1]}')


async def shot(page, name):
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True)
        await page.screenshot(path=os.path.join(SHOTS, name + '.png'), full_page=True)


tok = None  # satu token API untuk memeriksa server (login dibatasi 5 per menit per IP)


async def run(p, label, viewport, mobile):
    b = await p.chromium.launch()
    ctx = await b.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile, accept_downloads=True, locale='id-ID')
    page = await ctx.new_page()
    errors = []
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))

    # --- login
    await page.goto(BASE + '/admin/')
    await page.wait_for_selector('.login-card')
    await shot(page, f'login_{label}')
    await page.click('.login-card button[type=submit]')
    check(f'{label}: login kosong ditolak', 'Isi nama pengguna' in await page.inner_text('.form-error'))
    await page.fill('#login-user', 'admin')
    await page.fill('#login-pass', 'salah-sekali')
    await page.click('.login-card button[type=submit]')
    await page.wait_for_function("() => document.querySelector('.form-error').textContent.length > 0 && !document.querySelector('.login-card button').disabled")
    check(f'{label}: sandi salah ditolak', 'salah' in await page.inner_text('.form-error'))
    await page.fill('#login-pass', ADMIN[1])
    await page.click('.login-card button[type=submit]')
    await page.wait_for_selector('.content .page-head h1')
    await page.wait_for_function("() => !document.querySelector('.content [aria-busy=true]')")
    check(f'{label}: masuk sebagai admin → Ringkasan', await page.inner_text('.content h1') == 'Ringkasan')
    await page.wait_for_selector('.demo-banner:not([hidden])')
    check(f'{label}: spanduk DATA DEMO tampil', 'DATA DEMO' in await page.inner_text('.demo-banner'))

    # --- ringkasan
    stats = await page.inner_text('.stats')
    check(f'{label}: ringkasan berisi angka billboard & permintaan', '19 / 19' in stats and 'Permintaan iklan' in stats)
    check(f'{label}: estimasi pendapatan kosong untuk demo', 'Provider demo tidak menghasilkan pendapatan' in stats)
    await page.wait_for_selector('.chart-plot svg path')
    box = await page.locator('.chart-plot').bounding_box()
    if mobile:
        await page.locator('.chart-plot').tap(position={'x': box['width'] * 0.7, 'y': 100})
    else:
        await page.mouse.move(box['x'] + box['width'] * 0.7, box['y'] + 100)
    tip = await page.locator('.chart-tip').is_visible()
    check(f'{label}: tooltip grafik muncul', tip and 'Permintaan' in await page.inner_text('.chart-tip'))
    await page.click('.page-head .seg-btn:has-text("7 hari")')
    await page.wait_for_function("() => !document.querySelector('.content [aria-busy=true]') && document.querySelector('.page-head p').textContent.includes('7 hari')")
    check(f'{label}: rentang 7 hari dipakai', True)
    await no_overflow(page, f'{label} ringkasan')
    await shot(page, f'ringkasan_{label}')

    # --- billboard
    await go(page, 'billboard', mobile)
    total = await page.locator('.rows > li.row').count()
    await page.fill('input[type=search]', 'bb-main-street')
    n = await page.locator('.rows > li.row').count()
    check(f'{label}: cari billboard menyaring daftar', 0 < n < total, f'{n} dari {total}')
    first = page.locator('.rows > li.row').first
    bid = await first.get_attribute('data-id')
    await first.locator('select').select_option('off')
    await page.wait_for_selector('.toast')
    row = [x for x in api('GET', '/api/admin/billboards', token=tok)['billboards'] if x['id'] == bid][0]
    check(f'{label}: "Paksa nonaktif" tersimpan di server', row['override'] is False and row['active'] is False, bid)
    first = page.locator(f'.rows > li.row[data-id="{bid}"]')
    await first.locator('select').select_option('map')
    await page.wait_for_timeout(400)
    row = [x for x in api('GET', '/api/admin/billboards', token=tok)['billboards'] if x['id'] == bid][0]
    check(f'{label}: kembali "Ikut peta" tersimpan', row['override'] is None)
    await first.locator('button:has-text("Ganti nama")').click()
    await first.locator('form.inline-form input').fill(f'Papan uji {label}')
    await first.locator('form.inline-form button[type=submit]').click()
    await page.wait_for_timeout(400)
    row = [x for x in api('GET', '/api/admin/billboards', token=tok)['billboards'] if x['id'] == bid][0]
    check(f'{label}: ganti nama tersimpan', row['name'] == f'Papan uji {label}')
    await page.click('button:has-text("Hapus saringan")')
    check(f'{label}: hapus saringan menampilkan semua', await page.locator('.rows > li.row').count() == total)
    await page.select_option('.filters select >> nth=1', 'digital')
    k = await page.locator('.rows > li.row').count()
    check(f'{label}: saring jenis "Layar digital"', k >= 1 and k < total, f'{k}')
    await page.click('button:has-text("Hapus saringan")')
    await no_overflow(page, f'{label} billboard')
    await shot(page, f'billboard_{label}')

    # --- jaringan iklan
    await go(page, 'jaringan', mobile)
    await page.click('button:has-text("Uji koneksi")')
    await page.wait_for_selector('.toast:has-text("Koneksi")')
    check(f'{label}: uji koneksi provider demo', 'berhasil' in (await page.locator('.toast').last.inner_text()).lower())
    await page.wait_for_function("() => document.querySelector('.facts') && !document.querySelector('.facts').textContent.includes('Belum pernah diuji')")
    check(f'{label}: hasil uji tercatat di kartu', True)
    ecpm_disabled = await page.locator('input[type=number]').first.is_disabled()
    check(f'{label}: eCPM terkunci untuk provider demo', ecpm_disabled)
    check(f'{label}: tidak ada kolom kredensial untuk demo', await page.locator('input[type=password]').count() == 0)
    await page.locator('.toggle').first.click()
    await page.wait_for_timeout(600)
    prov = api('GET', '/api/admin/providers', token=tok)['providers'][0]
    check(f'{label}: matikan provider tersimpan', prov['enabled'] is False)
    await page.wait_for_selector('.toggle input:not(:checked)')
    await page.locator('.toggle').first.click()
    await page.wait_for_timeout(600)
    check(f'{label}: nyalakan lagi tersimpan', api('GET', '/api/admin/providers', token=tok)['providers'][0]['enabled'] is True)
    await page.fill('input[maxlength="200"]', 'Uji catatan')
    await page.click('button:has-text("Simpan konfigurasi")')
    await page.wait_for_timeout(500)
    check(f'{label}: catatan provider tersimpan', api('GET', '/api/admin/providers', token=tok)['providers'][0]['config'].get('note') == 'Uji catatan')
    await no_overflow(page, f'{label} jaringan')
    await shot(page, f'jaringan_{label}')

    # --- penempatan
    await go(page, 'penempatan', mobile)
    await page.wait_for_selector('.creative img')
    await page.wait_for_function("() => [...document.querySelectorAll('.creative img')].every((i) => i.complete && i.naturalWidth > 0)", timeout=10000)
    imgs = await page.locator('.creative img').count()
    check(f'{label}: pratinjau materi dimuat', imgs > 0, f'{imgs} gambar')
    slot = page.locator('section.slot').first
    sid = (await slot.locator('.mono').inner_text()).strip()
    await slot.locator('input[type=number]').fill('250')
    await slot.locator('button:has-text("Simpan slot")').click()
    check(f'{label}: prioritas di luar 0–100 ditolak di form', 'bilangan bulat' in await slot.locator('.row-msg').inner_text())
    await slot.locator('input[type=number]').fill('60')
    await slot.locator('button:has-text("Simpan slot")').click()
    await page.wait_for_timeout(500)
    s = [x for x in api('GET', '/api/admin/slots', token=tok)['slots'] if x['id'] == sid][0]
    check(f'{label}: prioritas slot tersimpan', s['priority'] == 60)
    await page.click('section.slot >> nth=0 >> summary')
    check(f'{label}: daftar billboard per slot terbuka', await page.locator('section.slot >> nth=0 >> .plain-list li').count() > 0)
    await no_overflow(page, f'{label} penempatan')
    await shot(page, f'penempatan_{label}')

    # --- analitik
    await go(page, 'analitik', mobile)
    await page.wait_for_selector('table')
    rows_date = await page.locator('tbody tr').count()
    check(f'{label}: tabel per tanggal berisi data', rows_date >= 7, f'{rows_date} baris')
    await page.click('.seg-btn:has-text("Per billboard")')
    await page.wait_for_selector('table')
    check(f'{label}: tabel per billboard', await page.locator('tbody tr').count() >= 1)
    async with page.expect_download() as dl:
        await page.click('button:has-text("Unduh CSV")')
    d = await dl.value
    path = await d.path()
    text = open(path, encoding='utf-8-sig').read()
    check(f'{label}: CSV terunduh & berisi data', d.suggested_filename.endswith('.csv') and text.count('\n') >= 1 and 'Permintaan' in text, d.suggested_filename)
    await page.fill('input[type=date] >> nth=0', '2030-01-10')
    await page.fill('input[type=date] >> nth=1', '2030-01-01')
    await page.click('button:has-text("Tampilkan")')
    check(f'{label}: rentang tanggal terbalik ditolak', 'harus sebelum' in await page.inner_text('.filters .row-msg'))
    await page.click('.filters .seg-btn:has-text("90 hari")')
    await page.wait_for_selector('table')
    check(f'{label}: tiga kelompok sumber angka tampil', await page.locator('.source-group').count() == 3)
    await no_overflow(page, f'{label} analitik')
    await shot(page, f'analitik_{label}')

    # --- pengaturan
    await go(page, 'pengaturan', mobile)
    rot = page.locator('.settings input[type=number] >> nth=0')
    await rot.fill('5')
    await page.click('button:has-text("Simpan pengaturan")')
    check(f'{label}: nilai di bawah batas ditolak', 'di luar batas' in await page.inner_text('.sticky-actions .row-msg'))
    await rot.fill('45')
    await page.click('button:has-text("Simpan pengaturan")')
    await page.wait_for_selector('.toast:has-text("Pengaturan disimpan")')
    check(f'{label}: pengaturan tersimpan di server', api('GET', '/api/admin/settings', token=tok)['settings']['game']['rotationSeconds'] == 45)
    await page.wait_for_selector('.settings')
    await rot.fill('30')
    await page.click('button:has-text("Simpan pengaturan")')
    await page.wait_for_selector('.toast:has-text("Pengaturan disimpan") >> nth=0')
    await page.wait_for_timeout(400)
    await no_overflow(page, f'{label} pengaturan')
    await shot(page, f'pengaturan_{label}')

    # --- bahasa Inggris
    if mobile:
        await page.click('.menu-btn')
        await page.select_option('dialog.drawer select.lang', 'en')
    else:
        await page.select_option('.side select.lang', 'en')
    await page.wait_for_selector('.content h1:text-is("Settings")')
    check(f'{label}: bahasa Inggris', 'DEMO DATA' in await page.inner_text('.demo-banner'))
    await go(page, 'ringkasan', mobile)
    check(f'{label}: halaman lain ikut Inggris', await page.inner_text('.content h1') == 'Overview')
    if mobile:
        await page.click('.menu-btn')
        await page.select_option('dialog.drawer select.lang', 'id')
    else:
        await page.select_option('.side select.lang', 'id')
    await page.wait_for_selector('.content h1:text-is("Ringkasan")')

    # --- Esc menutup laci menu (HP)
    if mobile:
        await page.click('.menu-btn')
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(200)
        check(f'{label}: Esc menutup laci menu', not await page.locator('dialog.drawer').evaluate('d => d.open'))

    # --- sesi habis
    await page.evaluate("() => sessionStorage.setItem('ja_admin_session', JSON.stringify({token:'rusak',role:'admin',user:'admin',expiresAt:Date.now()+60000}))")
    await page.evaluate("() => { location.hash = '#/analitik'; }")
    await page.wait_for_selector('.login-card', timeout=8000)
    check(f'{label}: token tidak sah → kembali ke login dengan pesan', 'Sesi berakhir' in await page.inner_text('.form-error'))

    # --- viewer
    await page.fill('#login-user', VIEWER[0])
    await page.fill('#login-pass', VIEWER[1])
    await page.click('.login-card button[type=submit]')
    await page.wait_for_selector('.content .page-head h1')
    await go(page, 'billboard', mobile)
    check(f'{label}: viewer tanpa kontrol ubah billboard', await page.locator('.rows select, .rows button').count() == 0)
    await go(page, 'jaringan', mobile)
    check(f'{label}: viewer tanpa tombol provider', await page.locator('.content button').count() == 0)
    await go(page, 'pengaturan', mobile)
    check(f'{label}: viewer melihat pengaturan terkunci', await page.locator('button:has-text("Simpan pengaturan")').count() == 0 and await page.locator('.settings input[type=number] >> nth=0').is_disabled())
    if mobile:
        await page.click('.menu-btn')
        await page.click('dialog.drawer button:has-text("Keluar")')
    else:
        await page.click('.side button:has-text("Keluar")')
    await page.wait_for_selector('.login-card')
    check(f'{label}: keluar kembali ke login', await page.evaluate("() => sessionStorage.getItem('ja_admin_session') === null"))

    bad = [e for e in errors if 'Failed to load resource' not in e]
    check(f'{label}: tanpa error console / pelanggaran CSP', not bad, '; '.join(bad[:3]))
    await b.close()


async def main():
    global tok
    tok = api('POST', '/api/admin/login', {'username': ADMIN[0], 'password': ADMIN[1]})['token']
    async with async_playwright() as p:
        await run(p, 'desktop', {'width': 1280, 'height': 800}, False)
        await asyncio.sleep(40)  # jatah login (5/menit) terisi lagi
        await run(p, 'mobile', {'width': 390, 'height': 844}, True)
    fails = [r for r in results if not r[1]]
    print(f'\n{len(results) - len(fails)}/{len(results)} lulus')
    sys.exit(1 if fails else 0)


asyncio.run(main())
