# Uji panel Admin Multiplayer (ponsel & desktop) terhadap server lokal AUTH_MODE=dev + ADMIN_UIDS=dev_admin.
#   npm run mp:dev  (server)   ·   VITE_MP_DEV_AUTH=1 npm run mp:admin  (panel)
#   python3 tests/e2e/mp_admin.py http://localhost:5182/ http://localhost:8788 qa-shots
import asyncio, json, sys, urllib.request
from playwright.async_api import async_playwright
API = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8788'
PAGE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5182/'
SHOTS = sys.argv[3] if len(sys.argv) > 3 else '/tmp'
def post(path, body, tok=None):
    req=urllib.request.Request(API+path, data=json.dumps(body).encode(), method='POST', headers={'Content-Type':'application/json', **({'Authorization':'Bearer '+tok} if tok else {})})
    return json.loads(urllib.request.urlopen(req).read() or b'{}')
passed=0
def ok(c, m):
    global passed
    if not c: print('  ✗', m); sys.exit(1)
    passed+=1; print('  ✓', m)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errors=[]
        for label, vp in (('ponsel',{'width':390,'height':844}),('desktop',{'width':1280,'height':800})):
            pg=await b.new_page(viewport=vp)
            pg.on('console', lambda m: m.type=='error' and errors.append(m.text))
            await pg.goto(PAGE)
            # bukan admin ditolak
            await pg.fill('[aria-label="Nama dev"]','budi')
            await pg.click('text=Masuk dev')
            await pg.wait_for_selector('text=Akun ini bukan admin')
            ok(True, f'[{label}] akun bukan admin ditolak (server 404)')
            await pg.fill('[aria-label="Nama dev"]','admin')
            await pg.click('text=Masuk dev')
            await pg.wait_for_selector('text=+ Buat room')
            ok(True, f'[{label}] admin masuk panel')
            name=f'Kampung Uji {label.title()}'
            await pg.click('text=+ Buat room')
            await pg.fill('[aria-label="Nama room"]', name)
            await pg.fill('[aria-label="Modal awal (Rp)"]','2000000')
            await pg.click('.sheet .btn-primary')
            await pg.wait_for_selector(f'h2:has-text("{name}")')
            ok('Rp2.000.000' in await pg.inner_text('.card'), f'[{label}] room dibuat dengan modal awal Rp2.000.000')
            room=(await pg.evaluate("document.querySelector('.kv dd').textContent"))
            # pemain bergabung lewat API lobby biasa
            tok=post('/api/dev/token',{'name':f'budi{label[:2]}'})['token']
            post(f'/api/rooms/{room}/join',{},tok)
            await pg.click('text=Muat ulang')
            await pg.wait_for_selector(f'.row:has-text("budi{label[:2]}")')
            ok(True, f'[{label}] pemain baru tampil di daftar room')
            if label=='ponsel': await pg.screenshot(path=f'{SHOTS}/1-room-ponsel.png')
            else: await pg.screenshot(path=f'{SHOTS}/1-room-desktop.png')
            await pg.click(f'.row:has-text("budi{label[:2]}")')
            await pg.wait_for_selector('.sheet [aria-label="Perubahan saldo (Rp)"]')
            await pg.fill('[aria-label="Perubahan saldo (Rp)"]','150000')
            await pg.fill('[aria-label="Catatan perubahan saldo"]','hadiah event')
            await pg.click('.sheet button:has-text("Terapkan")')
            await pg.wait_for_selector('.sheet dd:has-text("Rp2.150.000")')
            ok(True, f'[{label}] saldo pemain +Rp150.000 lewat ledger')
            await pg.select_option('.sheet select[aria-label="Plot yang diberikan"]','G01')
            await pg.click('.sheet button:has-text("Beri plot gratis")')
            await pg.wait_for_selector('.sheet .title:has-text("G01")')
            ok(True, f'[{label}] plot G01 diberikan gratis')
            await pg.screenshot(path=f'{SHOTS}/2-pemain-{label}.png')
            await pg.click('.sheet button:has-text("Larang 24 jam")')
            await pg.click('.scrim:last-child .btn-danger:has-text("Larang")')
            await pg.wait_for_selector('.sheet .danger-note:has-text("Dilarang")')
            ok(True, f'[{label}] pemain dilarang 24 jam')
            # tiket WS ditolak untuk pemain yang dilarang
            j=post(f'/api/rooms/{room}/join',{},tok)
            ws=j['wsUrl'].replace('ws://','http://')
            try:
                urllib.request.urlopen(urllib.request.Request(ws, headers={'Upgrade':'websocket','Connection':'Upgrade','Sec-WebSocket-Key':'dGhlIHNhbXBsZSBub25jZQ==','Sec-WebSocket-Version':'13'})); code=200
            except urllib.error.HTTPError as e: code=e.code
            ok(code==403, f'[{label}] koneksi pemain yang dilarang ditolak server (HTTP {code})')
            await pg.click('.sheet button:has-text("Cabut larangan")')
            await pg.wait_for_function("!document.querySelector('.sheet .danger-note')")
            ok(True, f'[{label}] larangan dicabut')
            await pg.keyboard.press('Escape')
            # Event dunia (M9): picu kelangkaan gabah, terlihat aktif, lalu hentikan; matikan & nyalakan jadwal otomatis.
            await pg.click('text=Event dunia…')
            await pg.wait_for_selector('.sheet select[aria-label="Jenis event"]')
            await pg.select_option('.sheet select[aria-label="Jenis event"]', 'kelangkaan')
            await pg.select_option('.sheet select[aria-label="Barang"]', 'gabah')
            await pg.click('.sheet button:has-text("Mulai event")')
            await pg.wait_for_selector('.sheet li:has-text("Kelangkaan · Gabah") button:has-text("Hentikan")', timeout=8000)
            ok(True, f'[{label}] admin memicu event kelangkaan gabah (aktif di room)')
            await pg.screenshot(path=f'{SHOTS}/3-event-{label}.png')
            await pg.click('.sheet li:has-text("Kelangkaan · Gabah") button:has-text("Hentikan")')
            await pg.wait_for_function("document.querySelector('.sheet') && ![...document.querySelectorAll('.sheet li')].some(l => l.textContent.includes('Gabah') && l.textContent.includes('Admin'))", timeout=8000)
            ok(True, f'[{label}] event admin dihentikan')
            await pg.click('.sheet .field.check input')
            await pg.wait_for_selector('text=Jadwal event otomatis dimatikan.', timeout=8000)
            await pg.wait_for_selector('.sheet .field.check input:not(:checked)', timeout=8000)
            await pg.wait_for_timeout(300)
            await pg.click('.sheet .field.check input')
            await pg.wait_for_selector('text=Jadwal event otomatis dinyalakan.', timeout=8000)
            await pg.wait_for_selector('.sheet .field.check input:checked', timeout=8000)
            ok(await pg.locator('.sheet').count() == 1, f'[{label}] hanya satu lembar event terbuka')
            ok(True, f'[{label}] jadwal event otomatis bisa dimatikan & dinyalakan')
            await pg.keyboard.press('Escape')
            await pg.click('text=Hapus room…')
            await pg.wait_for_selector('.sheet input[aria-label="Ketik untuk konfirmasi"]')
            ok(await pg.is_disabled('.sheet .btn-danger'), f'[{label}] tombol hapus terkunci sebelum nama diketik')
            await pg.fill('.sheet input[aria-label="Ketik untuk konfirmasi"]', name)
            await pg.click('.sheet .btn-danger')
            await pg.wait_for_selector('#toast:has-text("Room diarsipkan")')
            ok(True, f'[{label}] room diarsipkan')
            lobby=json.loads(urllib.request.urlopen(urllib.request.Request(API+'/api/rooms', headers={'Authorization':'Bearer '+tok})).read())
            ok(all(r['id']!=room for r in lobby['rooms']), f'[{label}] room arsip hilang dari lobby pemain')
            if label=='ponsel':
                await pg.goto(PAGE)  # kembali ke daftar
                await pg.fill('[aria-label="Nama dev"]','admin'); await pg.click('text=Masuk dev')
                await pg.wait_for_selector('text=+ Buat room')
            await pg.click('.seg button:has-text("Arsip")')
            await pg.click(f'.row:has-text("{name}")')
            await pg.click('text=Pulihkan room')
            await pg.wait_for_selector('#toast:has-text("dipulihkan")')
            ok(True, f'[{label}] room dipulihkan')
            if label=='desktop': await pg.wait_for_selector(f'.row:has-text("{name}")')
            await pg.screenshot(path=f'{SHOTS}/3-log-{label}.png', full_page=True)
            await pg.close()
        errors=[e for e in errors if 'status of 404' not in e]  # 404 = jawaban server untuk bukan-admin (disengaja)
        ok(not errors, f'tanpa error console {errors[:3]}')
        await b.close()
    print(f'\nSemua {passed} pemeriksaan lulus.')
asyncio.run(main())
