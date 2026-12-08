"""One real page and one empty storage: tutorial through the festival without boosters."""
import asyncio
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
ROUTES = json.loads((ROOT / "tests" / "full-campaign-routes.json").read_text())

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

async def run():
    server = ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        async with async_playwright() as pw:
            exec_path = os.environ.get("CHROMIUM_PATH")
            browser = await pw.chromium.launch(**({"executable_path":exec_path} if exec_path else {}))
            page = await browser.new_page(viewport={"width":390,"height":844},is_mobile=True,
                                          has_touch=True,reduced_motion="reduce")
            errors = []
            page.on("pageerror",lambda e: errors.append(str(e)))
            await page.goto(f"http://127.0.0.1:{server.server_address[1]}/")
            await page.locator("#menu-play").tap()
            await page.locator("#map-level").tap()

            async def shoot(x,y):
                shots=int(await page.locator("#shots").inner_text())
                field=await page.locator("#field").bounding_box()
                assert field
                await page.touchscreen.tap(field["x"]+field["width"]*x/8,
                    field["y"]+max(1,field["height"]*y/9.8))
                await page.wait_for_function("(n)=>Number(document.querySelector('#shots').textContent)===n",
                                             arg=shots-1,timeout=8000)

            def saved(n):
                return page.wait_for_function("""(n)=>Object.keys(JSON.parse(
                  localStorage.getItem('babyl-farms:profile:v2') ?? '{}').progress?.stars ?? {}).length === n""",
                  arg=n,timeout=8000)

            await shoot(4,.05)
            await page.locator("#modal-next").wait_for(state="visible",timeout=8000)
            await saved(0)
            await page.locator("#modal-next").tap()

            for number in range(1,61):
                assert await page.locator("#level-label").inner_text() == f"Уровень {number}"
                route=ROUTES[str(number)]
                try:
                    for move,(x,y,swap) in enumerate(route):
                        if swap:
                            await page.locator("#swap").tap(timeout=8000)
                        await shoot(x,y)
                        await page.wait_for_function(
                            "['ready','won','lost'].includes(document.querySelector('#modal').dataset.phase)",
                            timeout=8000)
                        phase = await page.locator("#modal").get_attribute("data-phase")
                        if phase == "won":
                            break
                        if phase == "lost":
                            raise AssertionError(f"Lost after step {move+1}")
                    await page.locator("#modal-next").wait_for(state="visible",timeout=8000)
                    await saved(number)
                except Exception as e:
                    raise RuntimeError(f"Clean campaign failed on level {number}") from e
                if number in (8,18,28,38,48):
                    await page.reload()
                    await saved(number)
                    await page.locator("#menu-play").tap()
                    await page.locator("#map-screen").wait_for(state="visible",timeout=8000)
                    await page.locator(f"#map-level-{number+1}").tap(timeout=8000)
                    print(f"PASS reload at level {number}; next is unlocked",flush=True)
                else:
                    await page.locator("#modal-next").tap()
            assert await page.locator("#finale-levels").inner_text()=="Пройдено 60 из 60 уровней"
            profile=await page.evaluate("JSON.parse(localStorage.getItem('babyl-farms:profile:v2'))")
            assert not profile["upgrades"]
            assert profile["balance"]==1200+5*sum(profile["progress"]["stars"].values())
            assert not errors,errors
            print(f"PASS 60/60 on one empty profile; no booster or purchase; balance {profile['balance']}",flush=True)
            await browser.close()
    finally:
        server.shutdown()
        server.server_close()

if __name__=="__main__":
    asyncio.run(run())
