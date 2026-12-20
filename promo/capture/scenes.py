async def go_sell(p, c, night=4):
    await p.reload(); await p.wait_for_timeout(4000)
    await c.clk(p, "Lanjutkan", False); await p.wait_for_timeout(6000)
    await c.aria(p, "Mulai Berjualan"); await p.wait_for_timeout(1000)
    await c.debug_open(p, "💰 Pemain & waktu")
    for _ in range(night): await c.clk(p, "+30")
    await c.debug_close(p)

async def probe(p, c, out):
    await go_sell(p, c)
    await c.clk(p, "3×")
    for i in range(4):
        await p.wait_for_timeout(7000); await p.screenshot(path=f"{out}/s{i}.png")

def txt(s): return s.encode('ascii','replace').decode()

async def dump(p, out, name):
    await p.screenshot(path=f"{out}/{name}.png")
    print("=====", name); print(txt(await p.evaluate("document.querySelector('#ui-root, .ui-root, body').innerText"))[:1200])

async def explore(p, c, out):
    await go_sell(p, c, 6)
    await c.clk(p, "Mengerti")
    await p.wait_for_timeout(5000)
    await c.debug_open(p, "⚠️ Tantangan"); await c.clk(p, "🧍 ODGJ"); await c.debug_close(p)
    for i in range(4):
        await p.wait_for_timeout(3000); await dump(p, out, f"odgj{i}")

async def explore2(p, c, out):
    await go_sell(p, c, 0)
    await c.clk(p, "Mengerti")
    await c.debug_open(p, "⚠️ Tantangan"); await c.clk(p, "🧍 ODGJ"); await c.debug_close(p)
    await p.wait_for_function("document.body.innerText.includes('Ketuk balon')", timeout=30000)
    await p.wait_for_timeout(1500)
    await p.mouse.click(320, 500); await p.wait_for_timeout(1500)
    await dump(p, out, "m0")
    await c.clk(p, "Ikuti iramanya", False); await p.wait_for_timeout(1500)
    await dump(p, out, "m1")
    await p.wait_for_timeout(3000); await dump(p, out, "m2")

RHYTHM_BOT = """(()=>{const loop=()=>{const tap=document.querySelector('.rhythm-tap');if(!tap){window.__rb=0;return}
document.querySelectorAll('.rhythm-note:not(.is-hit):not(.is-miss):not([data-t])').forEach(n=>{const l=parseFloat(n.style.left);if(n.style.opacity==='1'&&l<=18.6){n.dataset.t=1;tap.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));tap.click()}});requestAnimationFrame(loop)};loop()})()"""
GATHER_BOT = """(()=>{const t=setInterval(()=>{if(!document.querySelector('.gather-field')){clearInterval(t);return}
document.querySelectorAll('.gather-person.is-up:not(.is-fake):not([data-s])').forEach(p=>{p.dataset.s=1;setTimeout(()=>{p.querySelector('.gather-hand').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));delete p.dataset.s},280)})},60)})()"""

async def wait_text(p, t, ms=40000):
    await p.wait_for_function(f"document.body.innerText.includes({t!r})", timeout=ms)

async def main_take(p, c, out):
    await go_sell(p, c, 4)
    await c.clk(p, "3×")
    await wait_text(p, "Ada yang mau bercerita"); await p.wait_for_timeout(500); await c.clk(p, "Mengerti")
    await p.wait_for_timeout(22000)   # biarkan warung ramai
    await c.clk(p, "1×")
    r = c.Rec(p, out, "take_main"); await r.start()
    await p.wait_for_timeout(9000)    # ramai
    await c.debug_open(p, "⚠️ Tantangan"); await c.clk(p, "🧍 ODGJ"); await c.debug_close(p)
    await wait_text(p, "Ketuk balon"); await p.wait_for_timeout(5000)
    await p.mouse.click(320, 500); await p.wait_for_timeout(2500)
    await c.clk(p, "Usir secara halus", False); await p.wait_for_timeout(300)
    await p.evaluate(RHYTHM_BOT)
    await wait_text(p, "Mengerti" if False else "Tutup", 60000) if False else await p.wait_for_timeout(1)
    await p.wait_for_function("!document.querySelector('.rhythm-tap')", timeout=60000)
    await p.wait_for_timeout(2500); await dump(p, out, "after_rhythm")
    await p.evaluate("document.querySelector('.challenge-result')?.parentElement.querySelector('button')?.click()")
    await p.wait_for_timeout(4000)
    await c.debug_open(p, "⚠️ Tantangan"); await c.clk(p, "Reset"); await c.clk(p, "🧥 Ormas"); await c.debug_close(p)
    await wait_text(p, "Ormas datang meminta"); await p.wait_for_timeout(4000)
    await p.mouse.click(262, 478); await p.wait_for_timeout(2500); await dump(p, out, "ormas_dlg")
    await p.wait_for_timeout(1500)
    await c.clk(p, "Usir", False); await p.wait_for_timeout(200)
    await p.evaluate(GATHER_BOT)
    await p.wait_for_function("!document.querySelector('.gather-field')", timeout=40000)
    await p.wait_for_timeout(3000); await dump(p, out, "ormas_end")
    await p.evaluate("document.querySelector('.challenge-result')?.parentElement.querySelector('button')?.click()")
    await p.wait_for_timeout(5000)
    await r.stop()

async def kardi(p, c, out):
    await p.reload(); await p.wait_for_timeout(4000)
    await c.clk(p, "Lanjutkan", False); await p.wait_for_timeout(6000)
    await c.debug_open(p, "📖 Cerita"); await c.clk(p, "Buka semua bab Buku Dapur"); await c.debug_close(p)
    await p.evaluate("document.querySelector('button[aria-label^=\"Kabar Kampung\"]').click()"); await p.wait_for_timeout(1200)
    await c.clk(p, "📖 Buku Dapur", False); await p.wait_for_timeout(1200)
    await dump(p, out, "buku0")
    r = c.Rec(p, out, "kardi_scroll"); await r.start()
    await p.wait_for_timeout(2500)
    await p.evaluate("""(()=>{const el=[...document.querySelectorAll('*')].find(e=>e.scrollHeight>e.clientHeight+50&&getComputedStyle(e).overflowY!='visible'&&e.textContent.includes('Bab 1'));const s=el.scrollTop,t0=performance.now();const f=()=>{const k=Math.min(1,(performance.now()-t0)/9000);el.scrollTop=s+k*1400;if(k<1)requestAnimationFrame(f)};f()})()""")
    await p.wait_for_timeout(10000)
    await r.stop()

async def title(p, c, out):
    await p.reload(); await p.wait_for_timeout(1500)
    r = c.Rec(p, out, "title"); await r.start()
    await p.wait_for_timeout(9000); await r.stop()
