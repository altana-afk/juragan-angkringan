"""Rekam gameplay asli untuk video promo (Playwright, Chrome sistem). Pakai: python cap.py <scene> <outdir>"""
import sys, asyncio, time, os, base64, subprocess
from playwright.async_api import async_playwright

URL = "http://localhost:5191/?debug"
HIDE = ".debug-panel,.debug-tools{display:none!important}"

async def clk(p, text, exact=True):
    ok = await p.evaluate("""([t,e])=>{const b=[...document.querySelectorAll('button')].find(b=>e?b.textContent.trim()===t:b.textContent.includes(t));if(b){b.click();return true}return false}""", [text, exact])
    await p.wait_for_timeout(250)
    print('clk', text.encode('ascii','replace').decode(), ok)
    return ok

async def aria(p, label):
    return await p.evaluate("l=>{const b=document.querySelector(`button[aria-label=\"${l}\"]`);if(b){b.click();return true}return false}", label)

async def debug_open(p, tab):
    await p.evaluate("document.getElementById('capcss')?.remove()")
    for _ in range(10):
        await clk(p, "🧪 Debug"); await p.wait_for_timeout(600)
        if await clk(p, tab): return
        await p.keyboard.press("Escape"); await p.wait_for_timeout(800)
    await p.screenshot(path="fail.png"); print((await p.evaluate("document.body.innerText")).encode("ascii","replace").decode()[:1500]); raise RuntimeError("debug panel tidak terbuka")

async def debug_close(p):
    await aria(p, "Tutup"); await p.wait_for_timeout(300)
    await p.add_style_tag(content=HIDE)
    await p.evaluate("document.querySelectorAll('style').forEach(s=>{if(s.textContent.includes('.debug-panel,'))s.id='capcss'})")

async def setup(p, night_steps=5):
    await p.goto(URL); await p.wait_for_timeout(4000)
    await clk(p, "Mulai Bermain"); await p.wait_for_timeout(6000)
    await clk(p, "Lewati tutorial"); await p.wait_for_timeout(500)
    await clk(p, "Lewati"); await p.wait_for_timeout(500)
    await debug_open(p, "🍢 Stok")
    await clk(p, "Buka semua menu"); await clk(p, "Isi semua menu terbuka: 50")
    await clk(p, "🏪 Usaha"); await clk(p, "Miliki semua")
    await clk(p, "💰 Pemain & waktu"); await clk(p, "100"); await clk(p, "+10jt")
    for _ in range(night_steps): await clk(p, "+30")
    await debug_close(p)

class Rec:
    """Rekam lewat CDP screencast (JPEG q92), lalu rakit jadi MP4 30fps dengan ffmpeg sistem."""
    def __init__(self, p, out, name):
        self.p, self.out, self.name, self.frames = p, out, name, []
    async def start(self):
        self.cdp = await self.p.context.new_cdp_session(self.p)
        d = f"{self.out}/{self.name}_frames"; os.makedirs(d, exist_ok=True); self.dir = d
        async def on(ev):
            i = len(self.frames); f = f"{d}/{i:05d}.jpg"
            open(f, "wb").write(base64.b64decode(ev["data"]))
            self.frames.append((f, ev["metadata"]["timestamp"]))
            try: await self.cdp.send("Page.screencastFrameAck", {"sessionId": ev["sessionId"]})
            except Exception: pass
        self.cdp.on("Page.screencastFrame", lambda ev: asyncio.ensure_future(on(ev)))
        await self.cdp.send("Page.startScreencast", {"format":"jpeg","quality":92,"maxWidth":1080,"maxHeight":1920,"everyNthFrame":1})
    async def stop(self):
        await self.cdp.send("Page.stopScreencast"); await asyncio.sleep(0.5)
        fr = sorted(self.frames, key=lambda x: x[1])
        lst = f"{self.dir}/list.txt"
        with open(lst, "w") as L:
            for (f, t), nxt in zip(fr, fr[1:] + [(None, fr[-1][1] + 1/30)]):
                L.write(f"file '{os.path.basename(f)}'\nduration {max(nxt[1]-t, 1/60):.4f}\n")
        subprocess.run(["ffmpeg","-y","-loglevel","error","-f","concat","-safe","0","-i",lst,"-vf","fps=30,scale=1080:1920:flags=neighbor,format=yuv420p","-c:v","libx264","-crf","16",f"{self.out}/{self.name}.mp4"], check=True)
        print(self.name, len(fr), "frames", fr[-1][1]-fr[0][1], "s")

async def main(scene, out):
    async with async_playwright() as pw:
        b = await pw.chromium.launch(channel="msedge", headless=False, args=["--window-position=-2400,0","--disable-background-timer-throttling","--disable-renderer-backgrounding"])
        ctx = await b.new_context(viewport={"width":540,"height":960}, device_scale_factor=2)
        p = await ctx.new_page()
        await setup(p)
        mod = __import__("scenes")
        await getattr(mod, scene)(p, sys.modules[__name__], out)
        await ctx.close(); await b.close()

if __name__ == "__main__":
    asyncio.run(main(sys.argv[1], sys.argv[2]))
