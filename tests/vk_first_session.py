import asyncio
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.async_api import async_playwright, expect

root = Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

class Host(Quiet):
    def do_GET(self):
        html = (f'<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">'
                f'<style>*{{box-sizing:border-box}}body{{margin:0}}header,footer{{height:48px;display:grid;place-items:center;'
                f'background:#e8eef3}}iframe{{display:block;border:0;width:100%;height:calc(100dvh - 96px)}}</style></head>'
                f'<body><header>Тестовая рамка ВК</header><iframe title="Игра" '
                f'src="http://127.0.0.1:{game.server_address[1]}/?vk_app_id=54692985&vk_platform=mobile_web">'
                f'</iframe><footer>Нижняя панель хоста</footer></body></html>').encode()
        self.send_response(200)
        self.send_header("Content-Type","text/html; charset=utf-8")
        self.send_header("Content-Length",str(len(html)))
        self.end_headers()
        self.wfile.write(html)

async def flow(browser, width, height):
    context = await browser.new_context(viewport={"width":width,"height":height},is_mobile=True,
        has_touch=True,reduced_motion="reduce")
    page = await context.new_page()
    errors = []
    page.on("pageerror",lambda e: errors.append(str(e)))
    frame = page.frame_locator("iframe")
    await page.goto(f"http://localhost:{host.server_address[1]}/")
    await frame.locator("#menu-play").tap()
    await frame.locator("#map-level").tap()

    async def shoot(x):
        field=await frame.locator("#field").bounding_box()
        assert field
        await page.touchscreen.tap(field["x"]+field["width"]*x/8,field["y"]+1)

    await shoot(4)
    await frame.locator("#modal-next").tap()
    for i,(x,swap) in enumerate(((.5,False),(3.5,True),(1.5,False),(5.5,False))):
        if swap: await frame.locator("#swap").tap()
        remaining=12-i
        await shoot(x)
        await expect(frame.locator("#shots")).to_have_text(str(remaining-1))
        if i<3:
            await expect(frame.locator("#swap")).to_be_enabled()
    await frame.locator("#modal-farm").tap()
    farm_button = frame.locator("#farm-play")
    await expect(farm_button).to_be_in_viewport(ratio=1)
    artifacts = root / "artifacts"
    artifacts.mkdir(exist_ok=True)
    await page.screenshot(path=str(artifacts / f"vk-first-farm-{width}x{height}.png"))
    if height < 600:
        body = frame.locator("#farm-screen .farm-body")
        await expect(body).to_be_visible()
        if await body.evaluate("el => el.scrollHeight > el.clientHeight"):
            await body.evaluate("el => el.scrollTop = el.scrollHeight")
            assert await body.evaluate("el => el.scrollTop > 0")
        # A compact redesign may fit outright; accessibility matters, not forced overflow.
        await expect(farm_button).to_be_in_viewport(ratio=1)
        await frame.locator("#farm-backup").tap()
        await expect(frame.locator("#backup-title")).to_be_visible()
        await frame.locator("#backup-back").tap()
        await expect(farm_button).to_be_in_viewport(ratio=1)
    await farm_button.tap()
    await expect(frame.locator("#map-status")).to_have_text("Уровень 2 открыт · ★ 3/24")
    await page.reload()
    await frame.locator("#menu-play").tap()
    await expect(frame.locator("#map-status")).to_have_text("Уровень 2 открыт · ★ 3/24")
    assert await page.evaluate("window.scrollY") == 0
    assert not errors, errors
    print(f"PASS {width}×{height}: map → win → farm → map, reload retains win",flush=True)
    await context.close()

async def run():
    global game,host
    game=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(root)))
    host=ThreadingHTTPServer(("127.0.0.1",0),Host)
    for server in [game,host]: Thread(target=server.serve_forever,daemon=True).start()
    try:
        async with async_playwright() as pw:
            import os
            path=os.environ.get("CHROMIUM_PATH")
            browser=await pw.chromium.launch(**({"executable_path":path} if path else {}))
            for w,h in [(320,568),(390,844),(640,456)]:
                await flow(browser,w,h)
            await browser.close()
    finally:
        for server in [game,host]:
            server.shutdown()
            server.server_close()

if __name__=="__main__":
    asyncio.run(run())

