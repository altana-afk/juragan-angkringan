import asyncio, sys, os
from playwright.async_api import async_playwright
OUT=sys.argv[1]; URL='http://localhost:5199/?debug&lang=id'
os.makedirs(OUT,exist_ok=True)
async def run(b,tag,vp,mobile):
    ctx=await b.new_context(viewport=vp,is_mobile=mobile,has_touch=mobile,device_scale_factor=1)
    p=await ctx.new_page(); click=p.tap if mobile else p.click
    await p.goto(URL); await p.wait_for_selector('.main-menu.is-visible',timeout=90000)
    await p.wait_for_timeout(1500)
    if await p.is_visible('.sheet-changelog'):
        await p.screenshot(path=f'{OUT}/changelog_{tag}.png'); await click('.sheet-changelog .btn-primary'); await p.wait_for_timeout(400)
    await p.screenshot(path=f'{OUT}/main_menu_{tag}.png')
    await click('text=Mulai Bermain'); await p.wait_for_selector('.action-bar',timeout=60000); await p.wait_for_timeout(2500)
    await p.screenshot(path=f'{OUT}/hud_persiapan_{tag}.png')
    for panel,name in [('shop','belanja'),('kitchen','dapur'),('promo','promosi'),('upgrade','upgrade'),('bank','bank'),('location','lokasi'),('guide','panduan'),('stats','statistik')]:
        await p.evaluate("(p)=>window.__game.registry.get('gameContext').bus.emit('ui:open-panel',{panel:p})",panel)
        await p.wait_for_timeout(700)
        await p.screenshot(path=f'{OUT}/panel_{name}_{tag}.png')
        await p.keyboard.press('Escape'); await p.wait_for_timeout(400)
        await p.evaluate("()=>document.querySelectorAll('.modal-backdrop').forEach(e=>e.remove())")
    await p.evaluate("()=>window.__game.registry.get('gameContext').bus.emit('ui:open-pause-menu')"); await p.wait_for_timeout(600)
    await p.screenshot(path=f'{OUT}/menu_jeda_{tag}.png')
    await ctx.close()
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch()
        await run(b,'desktop',{'width':1280,'height':800},False)
        await run(b,'mobile',{'width':390,'height':844},True)
        await b.close()
asyncio.run(main())
