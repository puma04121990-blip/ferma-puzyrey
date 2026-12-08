"""Portable acceptance on Chromium, Firefox and WebKit; not physical VK."""
import asyncio
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.async_api import async_playwright, expect

ROOT = Path(os.environ.get("BABYL_BUILD_DIR", Path(__file__).resolve().parents[1]))


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


async def flow(browser, address):
    page = await browser.new_page(viewport={"width": 390, "height": 640}, reduced_motion="reduce")
    errors, requests_to_elsewhere = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: requests_to_elsewhere.append(r.url) if not r.url.startswith(address) else None)
    await page.goto(address)
    await page.locator("#menu-play").click()
    await expect(page.locator("#map-tutorial")).to_have_text("Пропустить обучение")
    await page.locator("#map-tutorial").click()
    await expect(page.locator("#level-label")).to_have_text("Уровень 1")
    await expect(page.locator("#game-coins")).to_have_text("0")
    proof = await page.evaluate("JSON.parse(localStorage.getItem('babyl-farms:profile:v2'))")
    assert proof["progress"]["tutorial"] and not proof["progress"]["stars"] and proof["balance"] == 0
    await expect(page.locator("#field")).to_be_focused()

    for _ in range(5):
        await page.keyboard.press("ArrowLeft")
    await expect(page.locator("#modal")).to_have_attribute("data-phase", "aiming")
    await expect(page.locator("#shots")).to_have_text("12")
    await page.keyboard.press("Escape")
    await expect(page.locator("#resume")).to_be_focused()
    await page.keyboard.press("Escape")
    await expect(page.locator("#field")).to_be_focused()
    await expect(page.locator("#shots")).to_have_text("12")
    await page.keyboard.press("Enter")
    await expect(page.locator("#shots")).to_have_text("11")
    await expect(page.locator("#score")).to_have_text("6")

    await page.locator("#home").click()
    await expect(page.locator("#map-tutorial")).to_have_text("Обучение")
    await page.locator("#map-tutorial").click()
    await expect(page.locator("#tutorial-banner")).to_be_visible()
    await page.keyboard.press("Enter")
    await expect(page.locator("#modal-next")).to_be_visible()
    await page.locator("#modal-next").click()

    async def shoot(x, swap):
        if swap:
            await page.locator("#swap").click()
        field = await page.locator("#field").bounding_box()
        assert field
        await page.mouse.click(field["x"] + field["width"] * x/8, field["y"] + 1)

    for i, (x, swap) in enumerate(((.5,False),(3.5,True),(1.5,False),(5.5,False))):
        await shoot(x, swap)
        await expect(page.locator("#shots")).to_have_text(str(11-i))
        if i < 3:
            await expect(page.locator("#swap")).to_be_enabled()
    await expect(page.locator("#modal-next")).to_be_visible()
    await page.reload()
    await page.locator("#menu-play").click()
    await expect(page.locator("#map-status")).to_have_text("Уровень 2 открыт · ★ 3/24")
    assert not errors, errors
    assert not requests_to_elsewhere, requests_to_elsewhere
    await page.close()


async def run():
    engine = os.environ.get("BABYL_BROWSER", "chromium")
    server = ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        async with async_playwright() as pw:
            exec_path = os.environ.get("BABYL_EXEC_PATH")
            browser = await getattr(pw,engine).launch(**({"executable_path":exec_path} if exec_path else {}))
            await flow(browser, f"http://127.0.0.1:{server.server_address[1]}/")
            await browser.close()
        print(f"PASS {engine}: skip/replay lesson, keyboard aim, pause, win and reload")
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    asyncio.run(run())
