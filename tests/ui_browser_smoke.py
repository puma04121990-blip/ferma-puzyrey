from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import asyncio
import os

from playwright.async_api import async_playwright

PROJECT = Path(__file__).resolve().parents[1]
ROOT = Path(os.environ.get("BABYL_BUILD_DIR", PROJECT))
ARTIFACTS = PROJECT / "artifacts"
VIEWPORTS = [(320, 568), (360, 640), (390, 844), (1280, 720), (1920, 1080)]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, _format, *_args):
        pass


async def play_first_level(page):
    await page.add_init_script(
        "localStorage.setItem('babyl-farms:campaign:v1', JSON.stringify({tutorial:true, orchard:false}))"
    )
    response = await page.goto(URL, wait_until="networkidle")
    await page.locator("#menu-play").click()
    await page.locator("#map-level").click()
    await page.locator("#field").wait_for(state="visible")
    return response


async def test_campaign(browser):
    context = await browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    await page.goto(URL, wait_until="networkidle")
    assert await page.locator("#menu-screen").is_visible()
    assert not await page.locator("#game-screen").is_visible()
    await page.screenshot(path=str(ARTIFACTS / "campaign-menu.png"))
    await page.locator("#menu-play").click()
    assert await page.locator("#map-screen").is_visible()
    assert await page.locator(".map-medal:disabled").count() == 7
    await page.screenshot(path=str(ARTIFACTS / "campaign-map.png"))
    await page.locator("#map-level").click()
    assert (await page.locator("#shots").inner_text()).strip() == "1"
    assert await page.locator("#tutorial-banner").is_visible()
    assert await page.locator(".boosters button").count() == 3
    await page.screenshot(path=str(ARTIFACTS / "campaign-tutorial.png"))

    async def shoot(x, y=0):
        field = await page.locator("#field").bounding_box()
        assert field
        await page.mouse.click(field["x"] + field["width"] * x / 8, field["y"] + max(1, field["height"] * y / 9.8))

    await shoot(.4)
    await page.wait_for_function("document.querySelector('#modal').dataset.phase === 'lost'")
    assert not await page.locator("#modal-next").is_visible()
    assert (desc := await page.locator("#modal-description").inner_text()) == "Выстрелы закончились.", repr(desc)
    assert await page.locator("#result-goal-text").inner_text() == "Осталось плодов: 3"
    assert not await page.locator("#result-harvest").is_visible()
    await page.screenshot(path=str(ARTIFACTS / "campaign-defeat.png"))
    await page.locator("#restart").click()
    assert await page.locator("#tutorial-banner").is_visible()
    assert (await page.locator("#shots").inner_text()).strip() == "1"
    await shoot(4)
    await page.wait_for_function("document.querySelector('#modal-title').textContent === 'Обучение пройдено!'")
    await page.locator("#modal-next").click()
    assert (await page.locator("#level-label").inner_text()).strip() == "Уровень 1"
    assert not await page.locator("#tutorial-banner").is_visible()
    for i, (x, swap) in enumerate(((.5, False), (3.5, True), (1.5, False), (5.5, False))):
        if swap:
            await page.locator("#swap").click()
        await shoot(x)
        await page.wait_for_function(
            "(remaining) => Number(document.querySelector('#shots').textContent) === remaining",
            arg=11 - i,
        )
        if i < 3:
            await page.wait_for_function("!document.querySelector('#swap').disabled")
    await page.wait_for_function("document.querySelector('#modal-title').textContent === 'Уровень пройден!'")
    assert (await page.locator("#score").inner_text()).strip() in (await page.locator("#modal-description").inner_text())
    await page.screenshot(path=str(ARTIFACTS / "campaign-win.png"))
    stars = page.locator("#result-stars img[src$='star-gold.svg']")
    assert await stars.count() == 3
    assert await page.locator("#result-stars").get_attribute("aria-label") == "3 из 3 звёзд"
    await stars.evaluate_all("async icons => { await Promise.all(icons.map(icon => icon.decode())); }")
    assert await page.locator("#modal-next").inner_text() == "Дальше: уровень 2"
    assert await page.locator("#result-goal-text").inner_text() == "Цель выполнена"
    assert await page.locator("#result-harvest").is_visible()
    assert (await page.locator("#modal-description").inner_text()).startswith("Уровень 1 ·")
    await page.locator("#modal-next").click()
    assert await page.locator("#level-label").inner_text() == "Уровень 2"
    assert await page.locator("#objective-action").inner_text() == "Убери все плоды"
    for i, (x, y, swap) in enumerate(((.25, 3, True), (.25, 3, False), (6.25, 5, True))):
        if swap:
            await page.locator("#swap").click()
        await shoot(x, y)
        if i < 2:
            await page.wait_for_function(
                "(n) => Number(document.querySelector('#shots').textContent) === n && !document.querySelector('#swap').disabled",
                arg=11 - i,
            )
    await page.locator("#modal-map").click()
    assert await page.locator("#map-status").inner_text() == "Уровень 3 открыт · ★ 6/24"
    await page.reload(wait_until="networkidle")
    await page.locator("#menu-play").click()
    assert await page.locator("#map-status").inner_text() == "Уровень 3 открыт · ★ 6/24"
    assert await page.locator("#map-level-4").is_disabled()
    await page.locator("#map-level-3").tap()
    assert await page.locator("#level-label").inner_text() == "Уровень 3"
    assert not errors, errors
    await context.close()
    print("PASS campaign: menu, map, tutorial loss/retry/win, level win, saved progress")


async def test_second_chapter(browser):
    context = await browser.new_context(viewport={"width": 360, "height": 640}, is_mobile=True, has_touch=True)
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    await page.goto(URL)
    await page.locator("#menu-play").tap()
    await page.locator("#map-next-page").tap()
    assert await page.locator(".map-medal:disabled").count() == 10
    assert "предыдущую главу" in await page.locator("#map-status").inner_text()
    await page.locator("#map-prev").tap()
    assert await page.locator(".map-medal").count() == 8
    # Prepare the boundary without re-playing the seven earlier levels in this scenario.
    await page.evaluate("""() => localStorage.setItem('babyl-farms:campaign:v1',
      JSON.stringify({tutorial:true, stars: Object.fromEntries(
        Array.from({length:8},(_,i) => ['orchard-'+(i+1),2]))}))""")
    await page.reload()
    await page.locator("#menu-play").tap()
    assert await page.locator("#map-chapter-label").inner_text() == "Глава 2 · уровней: 10"
    assert await page.locator("#map-level-9").is_enabled()
    assert await page.locator("#map-level-10").is_disabled()
    await page.wait_for_function("document.documentElement.dataset.berryArt === 'ready'")
    assert "chapter-berry.webp" in await page.locator(".map-sheet").evaluate("el => getComputedStyle(el).backgroundImage")
    await page.screenshot(path=str(ARTIFACTS / "second-chapter-map.png"))
    await page.locator("#map-level-9").tap()
    for level, route in [
        (9, [(.25, 4, False)]),
        (10, [(.25, .05, True), (.25, 2, False)]),
        (11, [(3.25, .05, False)]),
        (12, [(.4, 7.2, True), (.4, 1.8, False)]),
        (13, [(.35, 5, True), (.35, .15, False)]),
        (14, [(.35, 6.5, False), (.35, 2, True)]),
        (15, [(.35, .15, False), (.35, 4, True)]),
        (16, [(.35, 2, False)]),
        (17, [(.35, 2, True)]),
        (18, [(4.85, 7.5, True), (.35, .15, False)]),
    ]:
        assert await page.locator("#level-label").inner_text() == f"Уровень {level}"
        if level == 9:
            assert await page.locator("#level-chapter-name").inner_text() == "Ягодные ряды"
            assert "chapter-berry.webp" in await page.locator("#game-screen").evaluate("el => getComputedStyle(el).backgroundImage")
            await page.screenshot(path=str(ARTIFACTS / "berry-first-game.png"))
        if level in (11,16):
            expected = "crate" if level == 11 else "chick"
            assert await page.locator("#field-hint").get_attribute("data-mechanic") == expected
            if level == 16:
                assert await page.locator("#field-hint").get_attribute("data-support") == "0:2 0:3 1:2"
        assert await page.locator("#bomb").is_disabled()
        if level == 14:
            await page.locator("#rainbow").tap()
            assert await page.locator("#rainbow").get_attribute("aria-pressed") == "true"
            await page.locator("#rainbow").tap()
            assert await page.locator("#rainbow-count").inner_text() == "1"
            await page.locator("#rainbow").tap()
        if level in (16, 18):
            assert await page.locator("#objective-action").inner_text() == "Спаси цыплят"
            assert "Цыплята" in await page.locator(".objective").inner_text()
        if level == 16:
            await page.wait_for_function("""async () => {
                const chick = new Image(); chick.src = "./assets/characters/chick.webp";
                await chick.decode(); return chick.naturalWidth === 192;
            }""")
            await page.screenshot(path=str(ARTIFACTS / "chick-first-rescue.png"))
        if level == 11:
            assert "Ящик:" in await page.locator("#field-hint").inner_text()
            await page.screenshot(path=str(ARTIFACTS / "chapter-two-crate.png"))
        for index, (x, y, swap) in enumerate(route):
            if swap:
                await page.locator("#swap").tap()
            shots_before = int(await page.locator("#shots").inner_text())
            field = await page.locator("#field").bounding_box()
            assert field
            await page.touchscreen.tap(field["x"] + field["width"] * x / 8,
                field["y"] + max(1, field["height"] * y / 9.8))
            await page.wait_for_function(
                "(n) => Number(document.querySelector('#shots').textContent) === n",
                arg=shots_before - 1,
            )
            if level == 14 and index == 0:
                assert await page.locator("#rainbow-count").inner_text() == "0"
            if index < len(route) - 1:
                await page.wait_for_function("!document.querySelector('#swap').disabled")
        await page.wait_for_function("document.querySelector('#modal').dataset.phase === 'won'")
        if level == 16:
            assert await page.locator("#result-fruit").is_visible()
            assert (await page.locator("#result-fruit").get_attribute("src")).endswith("/chick.webp")
            assert "Цыплята 1/1" in await page.locator("#result-goal-text").inner_text()
        if level == 18:
            assert "Цыплята 2/2" in await page.locator("#result-goal-text").inner_text()
        if level < 18:
            await page.locator("#modal-next").tap()
    await page.reload()
    await page.locator("#menu-play").tap()
    assert await page.locator("#map-level-19").is_enabled()
    await page.locator("#map-prev").tap()
    assert await page.locator(".map-medal[data-state=complete]").count() == 10
    await page.locator("#map-prev").tap()
    assert await page.locator(".map-medal[data-state=complete]").count() == 8
    assert not errors, errors
    await context.close()
    print("PASS second chapter: locked entry, touch completion 9–18, rainbow, rescue and preserved stars")


async def test_farm_economy(browser):
    context = await browser.new_context(viewport={"width": 320, "height": 480}, is_mobile=True, has_touch=True)
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    await play_first_level(page)

    first = [(.5, .05, False), (3.5, .05, True), (1.5, .05, False), (5.5, .05, False)]
    second = [(.25, 3, True), (.25, 3, False), (6.25, 5, True)]

    async def play(route):
        for index, (x, y, swap) in enumerate(route):
            if swap:
                await page.locator("#swap").tap()
            shots = int(await page.locator("#shots").inner_text())
            f = await page.locator("#field").bounding_box()
            assert f
            await page.touchscreen.tap(f["x"] + f["width"] * x / 8,
                f["y"] + max(1, f["height"] * y / 9.8))
            await page.wait_for_function(
                "(n) => Number(document.querySelector('#shots').textContent) === n", arg=shots-1)
            if index < len(route)-1:
                await page.wait_for_function("!document.querySelector('#swap').disabled")
        await page.wait_for_function("document.querySelector('#modal').dataset.phase === 'won'")

    await play(first)
    assert await page.locator("#result-coins-label").inner_text() == "+35 монет · всего 35"
    await page.locator("#result-coins").tap()
    assert await page.locator("#harvest-level").inner_text() == "Уровень 1"
    assert await page.locator("#harvest-reward").inner_text() == "+35 монет"
    assert "Первое яблоко" in await page.locator("#harvest-card").inner_text()
    await page.locator("#harvest-farm").tap()
    await page.locator("#farm-collection").tap()
    assert await page.locator("#collection-count").inner_text() == "1/8"
    assert await page.locator(".collection-card[data-unlocked=true]").count() == 1
    await page.locator("#collection-back").tap()
    assert await page.locator("#farm-coins").inner_text() == "35"
    assert await page.locator("#farm-upgrade-crates").is_disabled()
    await page.locator("#farm-play").tap()
    await page.locator("#map-level").tap()
    await play(first)
    assert "Рекорд не улучшен · всего 35" == await page.locator("#result-coins-label").inner_text()
    await page.locator("#modal-next").tap()
    await play(second)
    assert await page.locator("#result-coins-label").inner_text() == "+35 монет · всего 70"
    await page.locator("#modal-farm").tap()
    await page.locator("#farm-pin-crates").tap()
    await page.locator("#farm-option-green").tap()
    assert await page.locator("#farm-coins").inner_text() == "70"
    assert await page.locator("#farm-scene").get_attribute("data-preview") == "crates"
    assert await page.locator("#farm-scene").get_attribute("data-crates") == ""
    assert await page.locator("#farm-scene .garden-prop[data-preview] use").get_attribute("href") == "#prop-green"
    await page.locator("#farm-upgrade-crates").tap()
    assert await page.locator("#farm-coins").inner_text() == "30"
    assert await page.locator("#farm-scene").get_attribute("data-crates") == "green"
    assert await page.locator("#farm-upgrade-crates").is_disabled()
    await page.screenshot(path=str(ARTIFACTS / "farm-first-purchase.png"))
    await page.reload()
    await page.locator("#menu-farm").tap()
    assert await page.locator("#farm-coins").inner_text() == "30"
    assert await page.locator("#farm-scene").get_attribute("data-crates") == "green"
    await page.locator("#farm-collection").tap()
    assert await page.locator("#collection-count").inner_text() == "1/8"
    await page.locator("#collection-back").tap()
    await page.locator("#farm-pin-crates").tap()
    await page.locator("#farm-option-honey").tap()
    assert await page.locator("#farm-scene").get_attribute("data-crates") == "green"
    assert await page.locator("#farm-scene").get_attribute("data-preview") == "crates"
    await page.locator("#farm-upgrade-crates").tap()
    assert await page.locator("#farm-coins").inner_text() == "30"
    await page.locator("#farm-play").tap()
    assert await page.locator("#map-level-3").is_enabled()
    assert not errors, errors
    await context.close()
    print("PASS farm: earn, repeat, purchase, reload, free choice and continue levels")


async def test_greenhouse(browser):
    context = await browser.new_context(viewport={"width": 360, "height": 640}, is_mobile=True, has_touch=True)
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    await page.add_init_script("""localStorage.setItem('babyl-farms:campaign:v1',
      JSON.stringify({tutorial:true, stars: Object.fromEntries([
        ...Array.from({length:8},(_,i) => ['orchard-'+(i+1),2]),
        ...Array.from({length:10},(_,i) => ['berry-'+(i+9),2])
      ])}))""")
    await page.goto(URL)
    await page.locator("#menu-play").tap()
    assert await page.locator("#map-chapter-label").inner_text() == "Глава 3 · уровней: 10"
    assert await page.locator(".map-medal:disabled").count() == 9
    await page.wait_for_function("document.documentElement.dataset.greenhouseArt === 'ready'")
    assert "chapter-greenhouse.webp" in await page.locator(".map-sheet").evaluate("el => getComputedStyle(el).backgroundImage")
    await page.screenshot(path=str(ARTIFACTS / "greenhouse-map.png"))
    await page.locator("#map-level-19").tap()
    for level, route in [
        (19, [(.35,.15,False),(.35,6.5,False),(.35,2,True)]),
        (20, [(.35,2,False)]),
        (21, [(.35,7.5,True),(.35,.15,False),(.35,6.5,True)]),
        (22, [(.35,.15,False),(4.85,7.5,False)]),
        (23, [[3.25, 0.05, True], [0.25, 0.05, False], [6.25, 0.05, True], [1.25, 0.05, False], [2.25, 0.05, False]]),
        (24, [(.35,.15,False),(.35,4,False),(.35,2,True),(2.35,.15,True)]),
        (25, [(.85,7.5,True),(.35,.15,False)]),
        (26, [(1.35,7.5,True),(.35,.15,False)]),
        (27, [(.35,5,True),(.35,.15,False)]),
        (28, [(.85,7.5,False),(.35,2,False)]),
    ]:
        assert await page.locator("#level-label").inner_text() == f"Уровень {level}"
        if level == 19:
            assert await page.locator("#field-hint").get_attribute("data-mechanic") == "glass"
            assert "Теплица" in await page.locator("#field-hint").inner_text()
            assert await page.locator("#level-chapter-name").is_visible()
            assert "chapter-greenhouse.webp" in await page.locator("#game-screen").evaluate("el => getComputedStyle(el).backgroundImage")
            await page.screenshot(path=str(ARTIFACTS / "greenhouse-intro.png"))
        assert await page.locator("#bomb").is_disabled()
        if level == 24:
            assert await page.locator("#fireball").is_enabled()
        elif level == 28:
            await page.locator("#fireball").tap()
            assert await page.locator("#fireball").get_attribute("aria-pressed") == "true"
            await page.locator("#fireball").tap()
            assert await page.locator("#fire-count").inner_text() == "1"
            await page.locator("#fireball").tap()
        else:
            assert await page.locator("#fireball").is_disabled()
        for index, (x,y,swap) in enumerate(route):
            if swap:
                await page.locator("#swap").tap()
            shots = int(await page.locator("#shots").inner_text())
            f = await page.locator("#field").bounding_box()
            assert f
            await page.touchscreen.tap(f["x"] + f["width"] * x / 8,
                f["y"] + max(1, f["height"] * y / 9.8))
            await page.wait_for_function(
                "(n) => Number(document.querySelector('#shots').textContent) === n", arg=shots-1)
            if level == 28 and index == 0:
                assert await page.locator("#fire-count").inner_text() == "0"
            if index < len(route)-1:
                await page.wait_for_function("!document.querySelector('#swap').disabled")
                if level == 19:
                    title = await page.locator("#field-hint").inner_text()
                    assert ("треснуло" if index == 0 else "разбито") in title
                    if index == 0:
                        await page.screenshot(path=str(ARTIFACTS / "greenhouse-crack.png"))
        await page.wait_for_function("document.querySelector('#modal').dataset.phase === 'won'")
        if level < 28:
            await page.locator("#modal-next").tap()
    await page.reload()
    await page.locator("#menu-play").tap()
    assert await page.locator("#map-level-29").is_enabled()
    await page.locator("#map-prev").tap()
    assert await page.locator(".map-medal[data-state=complete]").count() == 10
    assert not errors, errors
    await context.close()
    print("PASS greenhouse: locked entry, touch completion 19–28, crack/expose cue, fire and reload")


async def test_pond(browser):
    context = await browser.new_context(viewport={"width":360,"height":640}, is_mobile=True, has_touch=True)
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    await page.add_init_script("""localStorage.setItem('babyl-farms:campaign:v1',
      JSON.stringify({tutorial:true, stars: Object.fromEntries([
        ...Array.from({length:8},(_,i) => ['orchard-'+(i+1),2]),
        ...Array.from({length:10},(_,i) => ['berry-'+(i+9),2]),
        ...Array.from({length:10},(_,i) => ['greenhouse-'+(i+19),2])
      ])}))""")
    await page.goto(URL)
    await page.locator("#menu-play").tap()
    assert await page.locator("#map-chapter-label").inner_text() == "Глава 4 · уровней: 10"
    assert await page.locator(".map-medal:disabled").count() == 9
    await page.wait_for_function("document.documentElement.dataset.pondArt === 'ready'")
    assert "chapter-pond.webp" in await page.locator(".map-sheet").evaluate("el => getComputedStyle(el).backgroundImage")
    await page.screenshot(path=str(ARTIFACTS / "pond-map.png"))
    await page.locator("#map-level-29").tap()
    for level,route in [
        (29,[(.35,2,False)]), (30,[(.35,.15,False),(.35,4,False),(.35,6.5,True)]),
        (31,[(4.85,7.5,True),(.85,4,False)]), (32,[(.35,2,False),(.85,7.5,False)]),
        (33,[(.35,.15,False),(.35,5,False)]),
        (34,[(.35,6.5,True),(.85,7.5,True),(.35,.15,True),(.35,.15,False)]),
        (35,[(.85,7.5,True),(.35,2,False)]),
        (36,[(1.35,.15,False),(4.85,5,True),(.35,4,False)]),
        (37,[(.35,.15,False),(.35,5,False)]),
        (38,[(.35,.15,True),(.35,.15,False),(5.85,6.5,True),(4.85,7.5,True),(.35,4,True),(6.85,7.5,False)]),
    ]:
        assert await page.locator("#level-label").inner_text() == f"Уровень {level}"
        if level == 29:
            assert await page.locator("#level-chapter-name").inner_text() == "Пруд"
            assert await page.locator("#field-hint").get_attribute("data-support") == "0:2 0:3 1:2 2:2"
            assert "груши" in await page.locator("#field-hint").inner_text()
            assert "chapter-pond.webp" in await page.locator("#game-screen").evaluate("el => getComputedStyle(el).backgroundImage")
            await page.screenshot(path=str(ARTIFACTS / "pond-first-game.png"))
        for index,(x,y,swap) in enumerate(route):
            if swap:
                await page.locator("#swap").tap()
            shots = int(await page.locator("#shots").inner_text())
            f = await page.locator("#field").bounding_box()
            assert f
            await page.touchscreen.tap(f["x"] + f["width"] * x / 8,
                f["y"] + max(1, f["height"] * y / 9.8))
            await page.wait_for_function(
                "(n) => Number(document.querySelector('#shots').textContent) === n", arg=shots-1)
            if index < len(route)-1:
                await page.wait_for_function("!document.querySelector('#swap').disabled")
        await page.wait_for_function("document.querySelector('#modal').dataset.phase === 'won'")
        if level == 29:
            assert await page.locator("#field-hint").get_attribute("data-support") == ""
            assert "Цыплята 1/1" in await page.locator("#result-goal-text").inner_text()
        if level == 31:
            assert "Цыплята 2/2" in await page.locator("#result-goal-text").inner_text()
        if level == 38:
            assert "Цыплята 3/3" in await page.locator("#result-goal-text").inner_text()
        if level < 38:
            await page.locator("#modal-next").tap()
    await page.reload()
    await page.locator("#menu-play").tap()
    assert await page.locator("#map-level-39").is_enabled()
    await page.locator("#map-prev").tap()
    assert await page.locator(".map-medal[data-state=complete]").count() == 10
    assert not errors, errors
    await context.close()
    print("PASS pond: locked entry, touch completion 29–38 and final rescue")


async def test_mill(browser):
    context = await browser.new_context(viewport={"width":360,"height":640}, is_mobile=True, has_touch=True)
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    await page.add_init_script("""localStorage.setItem('babyl-farms:campaign:v1',
      JSON.stringify({tutorial:true, stars: Object.fromEntries([
        ...Array.from({length:8},(_,i) => ['orchard-'+(i+1),2]),
        ...Array.from({length:10},(_,i) => ['berry-'+(i+9),2]),
        ...Array.from({length:10},(_,i) => ['greenhouse-'+(i+19),2]),
        ...Array.from({length:10},(_,i) => ['pond-'+(i+29),2])
      ])}))""")
    await page.goto(URL)
    await page.locator("#menu-play").tap()
    assert await page.locator("#map-chapter-label").inner_text() == "Глава 5 · уровней: 10"
    assert await page.locator(".map-medal:disabled").count() == 9
    await page.wait_for_function("document.documentElement.dataset.millArt === 'ready'")
    assert "chapter-mill.webp" in await page.locator(".map-sheet").evaluate("el => getComputedStyle(el).backgroundImage")
    await page.screenshot(path=str(ARTIFACTS / "mill-map.png"))
    await page.locator("#map-level-39").tap()
    for level,route in [
        (39,[(.35,.15,False),(1.35,7.5,False)]),
        (40,[(.35,.15,False),(.35,.15,True)]),
        (41,[(.85,4,False),(1.85,6.5,False)]),
        (42,[(.35,5,True),(.35,.15,False)]),
        (43,[(.35,.15,False),(4.85,7.5,False)]),
        (44,[(.85,4,False),(4.85,7.5,False),(.35,.15,False),(.35,4,True)]),
        (45,[(.35,5,True),(.35,.15,False)]),
        (46,[(1.35,7.5,True),(.35,.15,False)]),
        (47,[(3.85,.15,True),(.35,.15,False)]),
        (48,[(4.85,5,True),(.85,7.5,True),(.35,7.5,False)]),
    ]:
        assert await page.locator("#level-label").inner_text() == f"Уровень {level}"
        if level == 39:
            assert "chapter-mill.webp" in await page.locator("#game-screen").evaluate("el => getComputedStyle(el).backgroundImage")
            await page.screenshot(path=str(ARTIFACTS / "mill-first-game.png"))
        if level == 40:
            assert "после выстрела" in await page.locator("#pressure-status").inner_text()
        elif level in (39,42):
            assert not await page.locator("#pressure-status").is_visible()
        for index,(x,y,swap) in enumerate(route):
            if swap:
                await page.locator("#swap").tap()
            shots = int(await page.locator("#shots").inner_text())
            f = await page.locator("#field").bounding_box()
            assert f
            await page.touchscreen.tap(f["x"] + f["width"] * x / 8,
                f["y"] + max(1, f["height"] * y / 9.8))
            await page.wait_for_function(
                "(n) => Number(document.querySelector('#shots').textContent) === n", arg=shots-1)
            if index < len(route)-1:
                await page.wait_for_function("!document.querySelector('#swap').disabled")
                if level==40:
                    assert "больше не опустится" in await page.locator("#pressure-status").inner_text()
        await page.wait_for_function("document.querySelector('#modal').dataset.phase === 'won'")
        if level==48:
            assert "Цыплята 3/3" in await page.locator("#result-goal-text").inner_text()
        if level<48:
            await page.locator("#modal-next").tap()
    await page.reload()
    await page.locator("#menu-play").tap()
    assert await page.locator("#map-level-49").is_enabled()
    await page.locator("#map-prev").tap()
    assert await page.locator(".map-medal[data-state=complete]").count() == 10
    assert not errors, errors
    await context.close()
    print("PASS Mill: touch 39–48, warning, actual field drop, and saved results")


async def test_festival(browser):
    context = await browser.new_context(viewport={"width":360,"height":640}, is_mobile=True, has_touch=True)
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    await page.add_init_script("""localStorage.setItem('babyl-farms:campaign:v1',
      JSON.stringify({tutorial:true, stars: Object.fromEntries([
        ...Array.from({length:8},(_,i) => ['orchard-'+(i+1),2]),
        ...Array.from({length:10},(_,i) => ['berry-'+(i+9),2]),
        ...Array.from({length:10},(_,i) => ['greenhouse-'+(i+19),2]),
        ...Array.from({length:10},(_,i) => ['pond-'+(i+29),2]),
        ...Array.from({length:10},(_,i) => ['mill-'+(i+39),2])
      ])}))""")
    await page.goto(URL)
    assert not await page.locator("#menu-finale").is_visible()
    await page.locator("#menu-play").tap()
    assert await page.locator("#map-chapter-label").inner_text() == "Глава 6 · уровней: 12"
    assert await page.locator(".map-medal:disabled").count() == 11
    await page.wait_for_function("document.documentElement.dataset.festivalArt === 'ready'")
    assert "chapter-festival.webp" in await page.locator(".map-sheet").evaluate("el => getComputedStyle(el).backgroundImage")
    await page.screenshot(path=str(ARTIFACTS / "festival-map.png"))
    await page.locator("#map-level-49").tap()
    for level,route in [
        (49,[(.35,5,True),(.35,.15,False)]), (50,[(4.85,7.5,True),(.35,.15,False)]),
        (51,[(.35,6.5,True),(.35,.15,False)]), (52,[(.35,.15,False),(1.85,6.5,False)]),
        (53,[(.35,5,True),(.35,.15,False)]), (54,[(.35,.15,False),(.35,6.5,True)]),
        (55,[[0.35, 5, True], [0.35, 0.15, False], [0.35, 6.5, False], [0.85, 7.5, True]]),
        (56,[(5.35,2,True),(1.35,6.5,True),(.35,7.5,False)]),
        (57,[(.35,.15,True),(.35,.15,False),(.35,4,False),(.35,6.5,False),(.35,7.5,True),(.35,6.5,True)]),
        (58,[(.35,.15,False),(.35,4,False)]),
        (59,[(1.35,.15,False),(.85,5,True),(.35,4,False),(.35,2,True),(2.35,.15,True)]),
        (60,[(.35,.15,False),(1.85,6.5,False)]),
    ]:
        assert await page.locator("#level-label").inner_text() == f"Уровень {level}"
        if level == 49:
            assert "chapter-festival.webp" in await page.locator("#game-screen").evaluate("el => getComputedStyle(el).backgroundImage")
            await page.screenshot(path=str(ARTIFACTS / "festival-first-game.png"))
        if level == 49:
            assert await page.locator("#objective-action").inner_text() == "Собери оба вида плодов"
            assert await page.locator(".objective").inner_text() == "Яблоки 0/3 · Виноград 0/4"
        for index,(x,y,swap) in enumerate(route):
            if await page.locator("#modal").get_attribute("data-phase") == "won":
                break;
            if swap:
                await page.locator("#swap").tap()
            shots = int(await page.locator("#shots").inner_text())
            f = await page.locator("#field").bounding_box()
            assert f
            await page.touchscreen.tap(f["x"] + f["width"] * x / 8,
                f["y"] + max(1, f["height"] * y / 9.8))
            await page.wait_for_function(
                "(n) => Number(document.querySelector('#shots').textContent) === n", arg=shots-1)
            if index < len(route)-1:
                await page.wait_for_function("!document.querySelector('#swap').disabled || document.querySelector('#modal').dataset.phase === 'won'")
                if level==49:
                    assert await page.locator(".objective").inner_text() == "Яблоки 0/3 · Виноград 4/4"
        await page.wait_for_function("document.querySelector('#modal').dataset.phase === 'won'")
        if level < 60:
            await page.locator("#modal-next").tap()
    assert "Яблоки 4/4 · Виноград 4/4" in await page.locator("#result-goal-text").inner_text()
    assert await page.locator("#modal-next").inner_text() == "Праздник урожая"
    await page.locator("#modal-next").tap()
    assert await page.locator("#finale-levels").inner_text() == "Пройдено 60 из 60 уровней"
    assert await page.locator("#finale-cards").inner_text() == "Карточки: 8/8"
    assert "chapter-festival.webp" in await page.locator("#finale-screen").evaluate("el => getComputedStyle(el).backgroundImage")
    await page.screenshot(path=str(ARTIFACTS / "festival-finale.png"))
    await page.reload()
    await page.locator("#menu-finale").tap()
    assert await page.locator("#finale-levels").inner_text() == "Пройдено 60 из 60 уровней"
    await page.locator("#finale-map").tap()
    assert "Кампания пройдена" in await page.locator("#map-status").inner_text()
    assert await page.locator(".map-medal[data-state=complete]").count() == 12
    assert not errors, errors
    await context.close()
    print("PASS festival: touch 49–60, separate counters, ending and replay access")


async def test_sound(browser):
    context = await browser.new_context(viewport={"width":320,"height":480}, is_mobile=True, has_touch=True)
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    await page.add_init_script("""(() => {
      window.oscillatorCount=0;
      const orig=AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator=function() {
        window.oscillatorCount++;
        return orig.call(this);
      };
      localStorage.setItem('babyl-farms:campaign:v1',JSON.stringify({tutorial:true,stars:{}}));
    })()""")
    await page.goto(URL)
    assert await page.evaluate("window.oscillatorCount") == 0
    button = await page.locator("#menu-sound").bounding_box()
    logo = await page.locator(".menu-logo").bounding_box()
    assert button and logo and button["height"] >= 44 and button["y"] + button["height"] <= logo["y"] + .1
    await page.locator("#menu-sound").tap()
    assert await page.locator("#menu-sound").get_attribute("aria-pressed") == "false"
    await page.locator("#menu-play").tap()
    await page.locator("#map-level").tap()

    async def shoot(value):
        field=await page.locator("#field").bounding_box()
        assert field
        await page.touchscreen.tap(field["x"]+field["width"]*value/8, field["y"]+1)
        await page.wait_for_function("document.querySelector('#modal').dataset.phase==='flying'")
        await page.wait_for_function("document.querySelector('#modal').dataset.phase==='ready'")

    await shoot(.5)
    assert await page.evaluate("window.oscillatorCount") == 0
    await page.locator("#pause").tap()
    await page.locator("#pause-sound").tap()
    assert await page.locator("#pause-sound").get_attribute("aria-pressed") == "true"
    await page.locator("#resume").tap()
    await shoot(3.5)
    assert await page.evaluate("window.oscillatorCount") > 0
    await page.locator("#pause").tap()
    await page.locator("#pause-sound").tap()
    await page.reload()
    assert await page.locator("#menu-sound").get_attribute("aria-pressed") == "false"
    assert not errors,errors
    await context.close()
    print("PASS sound: no cues muted, gesture starts sound, pause control, preference survives reload")


async def test_mobile_lifecycle(browser):
    context = await browser.new_context(viewport={"width":360,"height":640}, is_mobile=True,has_touch=True)
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    await page.add_init_script("""(() => {
      window.mobileInit=0;
      window.AndroidBridge = {VKWebAppInit(){window.mobileInit++}};
      localStorage.setItem('babyl-farms:campaign:v1',JSON.stringify({tutorial:true,stars:{}}));
    })()""")
    await page.goto(URL+"?vk_app_id=54692985&vk_platform=mobile_android")
    await page.wait_for_function("window.mobileInit===1")
    await page.locator("#menu-play").tap()
    await page.locator("#map-level").tap()
    assert await page.locator("#shots").inner_text() == "12"
    session = await context.new_cdp_session(page)

    def point(field,x,y):
        return {"x":field["x"]+field["width"]*x/8, "y":field["y"]+field["height"]*y/9.8}

    f = await page.locator("#field").bounding_box()
    await session.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[point(f,4,3)]})
    await page.wait_for_function("document.querySelector('#modal').dataset.phase==='aiming'")
    await page.set_viewport_size({"width":640,"height":360})
    await page.wait_for_function("document.querySelector('#modal').dataset.phase==='ready'")
    await session.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
    assert await page.locator("#shots").inner_text() == "12"

    for selector in ("#pause","#swap",".boosters button"):
        for control in await page.locator(selector).all():
            rect=await control.bounding_box()
            assert rect and min(rect["width"],rect["height"])>=44,(selector,rect)
            assert rect["y"]>=0 and rect["y"]+rect["height"]<=360,(selector,rect)
    field_rect=await page.locator("#field").bounding_box()
    left=await page.locator(".shots-plaque").bounding_box()
    right=await page.locator(".queue").bounding_box()
    assert left["x"]+left["width"] < field_rect["x"] and right["x"]>field_rect["x"]+field_rect["width"]
    await page.screenshot(path=str(ARTIFACTS / "mobile-landscape.png"))
    f = await page.locator("#field").bounding_box()
    p=point(f,.5,.1)
    await page.touchscreen.tap(p["x"],p["y"])
    await page.wait_for_function("document.querySelector('#modal').dataset.phase==='flying'")
    await page.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))")
    await page.wait_for_function("document.querySelector('#modal').dataset.phase==='paused'")
    await page.wait_for_timeout(650)
    assert await page.locator("#shots").inner_text()=="11"
    await page.set_viewport_size({"width":360,"height":640})
    await page.evaluate("window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
    assert await page.locator("#resume").is_visible()
    await page.locator("#resume").tap()
    await page.wait_for_function("document.querySelector('#modal').dataset.phase==='ready'")
    assert await page.locator("#shots").inner_text()=="11"
    assert not errors,errors
    await context.close()
    print("PASS mobile lifecycle: Android bridge, rotate cancels held aim, pagehide and resume preserve shot")


async def test_cosmetics(browser):
    context = await browser.new_context(viewport={"width":360,"height":640}, is_mobile=True,has_touch=True)
    page=await context.new_page()
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    await page.add_init_script("""localStorage.setItem('babyl-farms:campaign:v1',
      JSON.stringify({tutorial:true,stars:Object.fromEntries([
        ...Array.from({length:8},(_,i)=>['orchard-'+(i+1),1]),
        ...Array.from({length:6},(_,i)=>['berry-'+(i+9),1])
      ])}))""")
    await page.goto(URL)
    await page.locator("#menu-farm").tap()
    await page.locator("#farm-shop").tap()
    assert await page.locator("#shop-buy-sign").is_disabled()
    await page.locator("#shop-back").tap()
    for item in ("crates","garden","ornament"):
        await page.locator("#farm-pin-"+item).tap()
        await page.locator("#farm-upgrade-"+item).tap()
    assert await page.locator("#farm-coins").inner_text()=="155"
    await page.locator("#farm-shop").tap()
    assert await page.locator("#shop-wallet").inner_text()=="155"
    await page.locator("#shop-preview-flowers").tap()
    assert await page.locator("#shop-scene").get_attribute("data-preview") == "flowers"
    assert await page.locator("#shop-scene .garden-prop[data-preview] use").get_attribute("href") == "#prop-flowers"
    assert await page.locator("#shop-wallet").inner_text()=="155"
    await page.screenshot(path=str(ARTIFACTS / "garden-shop-preview.png"))
    await page.locator("#shop-preview-sign").tap()
    await page.locator("#shop-buy-sign").tap()
    assert await page.locator("#shop-wallet").inner_text()=="65"
    assert await page.locator("#shop-scene").get_attribute("data-preview") == ""
    await page.locator("#shop-farm").tap()
    assert await page.locator("#farm-scene").get_attribute("data-extra-sign")=="true"
    await page.locator("#farm-shop").tap()
    await page.locator("#shop-buy-sign").tap()
    assert await page.locator("#shop-wallet").inner_text()=="65"
    await page.reload()
    await page.locator("#menu-farm").tap()
    assert await page.locator("#farm-scene").get_attribute("data-extra-sign")=="false"
    await page.locator("#farm-shop").tap()
    assert await page.locator("#shop-buy-sign").inner_text()=="Поставить"
    await page.locator("#shop-buy-sign").tap()
    assert await page.locator("#shop-wallet").inner_text()=="65"
    await page.locator("#shop-play").tap()
    assert await page.locator("#map-level-15").is_enabled()
    assert not errors,errors
    await context.close()
    print("PASS cosmetics: base budget, buy once, show/hide, reload and continue campaign")


async def inspect_map(browser, width, height):
    context = await browser.new_context(viewport={"width": width, "height": height},
        is_mobile=width <= 430, has_touch=width <= 430, reduced_motion="reduce")
    page = await context.new_page()
    broken = []
    page.on("response", lambda r: broken.append(r.url) if r.status >= 400 else None)
    await page.goto(URL)
    await page.locator("#menu-play").click()
    await page.wait_for_load_state("networkidle")
    assert not broken, broken
    sheet = await page.locator(".map-sheet").bounding_box()
    assert sheet and abs(sheet["width"] / sheet["height"] - 2 / 3) < .003
    bounds = []
    for idx, el in enumerate(await page.locator(".map-medal").all()):
        rect = await el.bounding_box()
        assert rect and min(rect["width"], rect["height"]) >= 44, (idx, rect)
        assert rect["x"] >= sheet["x"] and rect["y"] >= sheet["y"]
        assert rect["x"] + rect["width"] <= sheet["x"] + sheet["width"]
        assert rect["y"] + rect["height"] <= sheet["y"] + sheet["height"]
        assert not any(min(rect["x"]+rect["width"], b["x"]+b["width"]) > max(rect["x"], b["x"]) and
            min(rect["y"]+rect["height"], b["y"]+b["height"]) > max(rect["y"], b["y"]) for b in bounds)
        bounds.append(rect)
    if height >= 480:
        for el in [page.locator("#map-back"), page.locator("#map-tutorial")]:
            rect = await el.bounding_box()
            assert rect and 0 <= rect["y"] and rect["y"] + rect["height"] <= height
    await page.screenshot(path=str(ARTIFACTS / f"map-{width}x{height}.png"))
    await page.locator("#map-next-page").click()
    meds = await page.locator(".map-medal").all()
    assert len(meds) == 10
    assert await page.locator("#map-prev").is_visible()
    boxes = []
    for el in meds:
        box = await el.bounding_box()
        assert box and min(box["width"], box["height"]) >= 44
        assert not any(min(box["x"]+box["width"], b["x"]+b["width"]) > max(box["x"], b["x"]) and
            min(box["y"]+box["height"], b["y"]+b["height"]) > max(box["y"], b["y"]) for b in boxes)
        boxes.append(box)
    await page.locator("#map-tutorial").click()
    assert await page.locator("#tutorial-banner").is_visible()
    await context.close()
    print(f"PASS map {width}x{height}: full scene, 8 targets, tutorial reachable")


async def inspect_viewport(browser, width, height):
    mobile = width <= 430
    context = await browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=1,
        is_mobile=mobile,
        has_touch=mobile,
    )
    page = await context.new_page()
    page_errors = []
    failed_requests = []
    page.on("pageerror", lambda error: page_errors.append(str(error)))
    page.on("requestfailed", lambda request: failed_requests.append(request.url))

    response = await play_first_level(page)
    assert response and response.ok, f"Page load failed at {width}x{height}"
    await page.wait_for_function("Array.from(document.images).every(img => img.complete)")
    await page.wait_for_timeout(400)

    metrics = await page.evaluate("""() => {
      const rect = selector => {
        const r = document.querySelector(selector).getBoundingClientRect();
        return {left:r.left, top:r.top, right:r.right, bottom:r.bottom, width:r.width, height:r.height};
      };
      return {
        width: innerWidth,
        height: innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
        shell: rect('.game-shell'),
        top: rect('.top-hud'),
        arenaWrap: rect('.arena-wrap'),
        arena: rect('.arena'),
        field: rect('#field'),
        logo: rect('.brand-logo'),
        shots: rect('.shots-plaque'),
        queue: rect('.queue'),
        arenaBorder: parseFloat(getComputedStyle(document.querySelector('.arena')).borderTopWidth),
        arenaBackgroundImage: getComputedStyle(document.querySelector('.arena')).backgroundImage,
        bottom: rect('.bottom-hud'),
        images: [...document.images].map(img => ({
          src: img.getAttribute('src'),
          loaded: img.complete && img.naturalWidth > 0
        })),
        controls: ['#pause', '#swap'].map(selector => {
          const r = document.querySelector(selector).getBoundingClientRect();
          return {selector, width:r.width, height:r.height};
        })
      };
    }""")

    assert metrics["scrollWidth"] <= width + 1, f"Horizontal overflow at {width}x{height}: {metrics}"
    assert metrics["scrollHeight"] <= height + 1, f"Vertical overflow at {width}x{height}: {metrics}"
    assert metrics["arena"]["width"] > 0 and metrics["arena"]["height"] > 0
    field = metrics["field"]
    assert abs(field["width"] / field["height"] - 8 / 9.8) < .006, f"Stretched playfield: {field}"
    wrapper = metrics["arenaWrap"]
    assert metrics["arena"]["top"] >= wrapper["top"] - 1
    assert metrics["arena"]["bottom"] <= wrapper["bottom"] + 1
    assert 0 <= wrapper["height"] - metrics["arena"]["height"] <= 8, f"Empty space around playfield: {metrics}"
    assert metrics["logo"]["width"] >= 75 and metrics["logo"]["height"] >= 48, metrics["logo"]
    center = field["left"] + field["width"] / 2
    assert metrics["shots"]["right"] < center - field["width"] * .125, metrics
    assert metrics["queue"]["left"] > center + field["width"] * .125, metrics
    for control in ("shots", "queue"):
        assert metrics[control]["top"] >= field["top"] + field["height"] * .81, metrics
    assert metrics["arenaBorder"] >= 8, f"Wood-frame border missing: {metrics['arenaBorder']}"
    assert metrics["arenaBackgroundImage"] == "none", f"Field background is covered: {metrics['arenaBackgroundImage']}"
    assert metrics["arena"]["top"] >= metrics["top"]["bottom"] - 1, f"Arena overlaps HUD: {metrics}"
    assert metrics["arena"]["bottom"] <= metrics["bottom"]["top"] + 1
    assert metrics["bottom"]["bottom"] <= height + 1
    assert all(image["loaded"] for image in metrics["images"]), f"Broken DOM image at {width}x{height}: {metrics['images']}"
    assert all(control["width"] >= 44 and control["height"] >= 44 for control in metrics["controls"]), metrics["controls"]
    assert await page.locator("#home").is_enabled(), "Back-to-map button is unavailable"
    assert await page.locator(".hud-counter").count() == 2
    assert await page.locator(".hud-counter.lives").get_attribute("title") == "Попытки не ограничены"
    assert await page.locator(".hud-counter.lives b").inner_text() == "∞"
    assert await page.locator(".objective-panel").is_visible()
    assert await page.locator(".stars img").count() == 3
    assert await page.locator(".boosters button:disabled").count() == 3
    assert await page.locator(".boosters button").count() == 3

    ARTIFACTS.mkdir(exist_ok=True)
    await page.screenshot(path=str(ARTIFACTS / f"ui-{width}x{height}.png"), full_page=True)
    assert not page_errors, f"JavaScript errors at {width}x{height}: {page_errors}"
    assert not failed_requests, f"Failed requests at {width}x{height}: {failed_requests}"
    print(f"PASS viewport {width}x{height}: arena {metrics['arena']['width']:.0f}x{metrics['arena']['height']:.0f}; no overflow; assets loaded")
    await context.close()


async def test_free_aim_preview(browser):
    context = await browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    page = await context.new_page()
    await page.add_init_script("""(() => {
      const proto = CanvasRenderingContext2D.prototype;
      window.aimRing = false;
      const clear = proto.clearRect, stroke = proto.stroke;
      proto.clearRect = function(...args) {
        if (this.canvas.id === 'field') window.aimRing = false;
        return clear.apply(this,args);
      };
      proto.stroke = function(...args) {
        if (this.canvas.id === 'field' && this.strokeStyle === '#b1ffed') window.aimRing = true;
        return stroke.apply(this,args);
      };
    })()""")
    await play_first_level(page)
    assert await page.locator(".boosters button").count() == 3
    assert not await page.evaluate("window.aimRing")
    field = await page.locator("#field").bounding_box()
    coords = {"x":field["x"]+field["width"]*.30,"y":field["y"]+field["height"]*.30}
    cdp = await context.new_cdp_session(page)
    await cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[coords]})
    await page.wait_for_function("window.aimRing")
    await page.screenshot(path=str(ARTIFACTS / "free-aim-mobile.png"))
    await cdp.send("Input.dispatchTouchEvent",{"type":"touchCancel","touchPoints":[]})
    await page.wait_for_function("!window.aimRing")
    assert await page.locator("#shots").inner_text() == "12"
    await page.touchscreen.tap(coords["x"],coords["y"])
    await page.wait_for_function("document.querySelector('#shots').textContent === '11' && !document.querySelector('#swap').disabled")
    # Second aim still works after a shot, with no toggle or purchased charge.
    await cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[coords]})
    await page.wait_for_function("window.aimRing")
    await cdp.send("Input.dispatchTouchEvent",{"type":"touchCancel","touchPoints":[]})
    await page.wait_for_function("!window.aimRing")
    assert await page.locator("#shots").inner_text() == "11"
    await context.close()
    print("PASS free landing preview: first aim, cancelled touch, and second aim after a shot")


async def test_harvest_and_bomb(browser):
    context = await browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page = await context.new_page()
    await page.add_init_script("""localStorage.setItem('babyl-farms:campaign:v1',
      JSON.stringify({tutorial:true, stars: {'orchard-1':2, 'orchard-2':2, 'orchard-3':2, 'orchard-4':2}}))""")
    await page.goto(URL, wait_until="networkidle")
    await page.locator("#menu-play").tap()
    await page.locator("#map-level-5").tap()
    assert await page.locator(".objective").inner_text() == "Яблоки 0/5"
    bomb = page.locator("#bomb")
    await bomb.tap()
    assert await bomb.get_attribute("aria-pressed") == "true"
    await bomb.tap()
    assert await bomb.get_attribute("aria-pressed") == "false"
    await page.locator("#swap").tap()
    await bomb.tap()
    field = await page.locator("#field").bounding_box()
    coords = {"x": field["x"] + field["width"] * .25 / 8, "y": field["y"] + field["height"] * 6.5 / 9.8}
    cdp = await context.new_cdp_session(page)
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [coords]})
    await page.screenshot(path=str(ARTIFACTS / "bomb-preview.png"))
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchCancel", "touchPoints": []})
    assert await page.locator("#bomb-count").inner_text() == "1"
    assert await page.locator("#shots").inner_text() == "15"
    # Disarm the previewed bomb, then use a route that spends it once.
    await bomb.tap()
    await page.locator("#swap").tap()
    route = ((1.25,.05,1),(2.75,.05,2),(2.75,.05,0),(5.75,.05,0),(5.25,.05,0),(.25,.05,0),(2.25,.05,0))
    for i, (x,y,mode) in enumerate(route):
        if mode == 2:
            await bomb.tap()
        elif mode == 1:
            await page.locator("#swap").tap()
        await page.touchscreen.tap(field["x"] + field["width"] * x / 8,
                                   field["y"] + max(1, field["height"] * y / 9.8))
        if i < len(route)-1:
            await page.wait_for_function(
                "(n) => Number(document.querySelector('#shots').textContent) === n && !document.querySelector('#swap').disabled",
                arg=14 - i,
            )
    await page.wait_for_function("document.querySelector('#modal-title').textContent === 'Уровень пройден!'")
    assert await page.locator(".objective").inner_text() == "Яблоки 5/5"
    assert await page.locator("#result-goal-text").inner_text() == "Цель выполнена · Яблоки 5/5"
    assert await page.locator("#bomb-count").inner_text() == "0"
    await context.close()
    print("PASS harvest and bomb on touch: aim, cancel, queue, threshold and win")


async def test_mouse_input(browser):
    context = await browser.new_context(viewport={"width": 1280, "height": 720})
    page = await context.new_page()
    await play_first_level(page)
    await page.wait_for_timeout(350)

    await page.locator("#pause").click()
    await page.wait_for_function(
        "!document.querySelector('#modal').classList.contains('hidden')",
        timeout=2000,
    )
    assert await page.locator("#modal").is_visible(), "Pause modal did not open"
    await page.locator("#resume").click()
    await page.wait_for_function(
        "document.querySelector('#modal').classList.contains('hidden')",
        timeout=2000,
    )

    field = await page.locator("#field").bounding_box()
    assert field
    x = field["x"] + field["width"] / 2
    y = field["y"] + field["height"] * 0.48
    await page.mouse.move(x, y + 35)
    await page.mouse.down()
    await page.mouse.move(x + 24, y - 45, steps=5)
    await page.mouse.up()
    await page.wait_for_function(
        "document.querySelector('#shots').textContent.trim() === '11'",
        timeout=4000,
    )
    await page.wait_for_function("!document.querySelector('#swap').disabled", timeout=4000)
    before = (await page.locator("#shots").inner_text()).strip()
    await page.locator("#swap").click()
    after = (await page.locator("#shots").inner_text()).strip()
    assert before == after == "11", f"Swap consumed a shot: {before} -> {after}"
    print("PASS pause/resume, mouse shot, one-shot accounting and free swap")
    await context.close()


async def capture_cannon_aim(browser):
    context = await browser.new_context(viewport={"width": 390, "height": 844})
    page = await context.new_page()
    await play_first_level(page)
    await page.wait_for_timeout(350)
    field = await page.locator("#field").bounding_box()
    assert field
    ARTIFACTS.mkdir(exist_ok=True)

    for label, fraction in [("left", 0.24), ("right", 0.76)]:
        await page.mouse.move(
            field["x"] + field["width"] * fraction,
            field["y"] + field["height"] * 0.48,
            steps=5,
        )
        await page.wait_for_timeout(150)
        assert not await page.locator("#swap").is_disabled(), f"Aiming disabled swap on {label}"
        shots = (await page.locator("#shots").inner_text()).strip()
        assert shots == "12", f"Aiming consumed a shot on {label}: {shots}"
        await page.screenshot(path=str(ARTIFACTS / f"cannon-aim-{label}.png"), full_page=True)

    print("PASS cannon aim preview renders on both sides without spending a shot")
    await context.close()


async def test_touch_input(browser):
    context = await browser.new_context(
        viewport={"width": 390, "height": 844},
        device_scale_factor=1,
        is_mobile=True,
        has_touch=True,
    )
    page = await context.new_page()
    await play_first_level(page)
    await page.wait_for_timeout(350)
    field = await page.locator("#field").bounding_box()
    assert field
    start_x = field["x"] + field["width"] / 2
    start_y = field["y"] + field["height"] * 0.72
    target_x = start_x + 22
    target_y = field["y"] + field["height"] * 0.45
    cdp = await context.new_cdp_session(page)

    await cdp.send("Input.dispatchTouchEvent", {
        "type": "touchStart",
        "touchPoints": [{"x": start_x, "y": start_y, "id": 1}],
    })
    await cdp.send("Input.dispatchTouchEvent", {
        "type": "touchMove",
        "touchPoints": [{"x": target_x, "y": target_y, "id": 1}],
    })
    await cdp.send("Input.dispatchTouchEvent", {
        "type": "touchCancel",
        "touchPoints": [],
    })
    await page.wait_for_timeout(150)
    shots_after_cancel = (await page.locator("#shots").inner_text()).strip()
    assert shots_after_cancel == "12", f"Touch cancel fired a shot: {shots_after_cancel}"

    await cdp.send("Input.dispatchTouchEvent", {
        "type": "touchStart",
        "touchPoints": [{"x": start_x, "y": start_y, "id": 2}],
    })
    await cdp.send("Input.dispatchTouchEvent", {
        "type": "touchMove",
        "touchPoints": [{"x": target_x, "y": target_y, "id": 2}],
    })
    await cdp.send("Input.dispatchTouchEvent", {
        "type": "touchEnd",
        "touchPoints": [],
    })
    await page.wait_for_function(
        "document.querySelector('#shots').textContent.trim() === '11'",
        timeout=4000,
    )
    print("PASS touch drag fires once; touch cancel fires zero shots")
    await context.close()


async def test_vk_launch(browser):
    context = await browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    standalone = await context.new_page()
    requested = []
    standalone.on("request", lambda request: requested.append(request.url))
    await standalone.goto(URL, wait_until="networkidle")
    assert await standalone.locator("#menu-play").is_visible()
    assert not any("vk-bridge.min.js" in url for url in requested), requested
    await standalone.close()

    web = await context.new_page()
    await web.route("**/vk-shell.html", lambda route: route.fulfill(content_type="text/html", body="""
      <script>
        window.initCount = 0;
        addEventListener('message', (event) => {
          if (event.source === document.querySelector('iframe').contentWindow &&
              event.data?.type === 'vk-connect' && event.data?.handler === 'VKWebAppInit') {
            window.initCount++;
            document.querySelector('#platform-spinner').hidden = true;
          }
        });
      </script>
      <p id="platform-spinner">Loading</p>
      <iframe src="/?vk_app_id=54692985&amp;vk_platform=mobile_web"></iframe>
    """))
    await web.goto(URL + "vk-shell.html")
    await web.locator("#platform-spinner").wait_for(state="hidden")
    assert await web.evaluate("window.initCount") == 1
    assert await web.frame_locator("iframe").locator("#menu-play").is_visible()
    await web.close()

    native = await context.new_page()
    await native.add_init_script("""
      window.nativeInitCount = 0;
      window.AndroidBridge = { VKWebAppInit() { window.nativeInitCount++; } };
    """)
    await native.goto(URL + "?vk_app_id=54692985&vk_platform=mobile_android")
    await native.wait_for_function("window.nativeInitCount === 1")
    assert await native.locator("#menu-play").is_visible()
    await context.close()
    print("PASS VK startup: mobile web iframe and Android bridge; standalone does not load SDK")


async def test_progress_save_warning(browser):
    context = await browser.new_context(viewport={"width": 360, "height": 640}, is_mobile=True, has_touch=True)
    page = await context.new_page()
    await page.add_init_script("""
      window.failProfileWrites = true;
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (window.failProfileWrites && key === 'babyl-farms:profile:v2') {
          throw new DOMException('Simulated full storage', 'QuotaExceededError');
        }
        return write.call(this, key, value);
      };
    """)
    await page.goto(URL)
    await page.locator("#menu-play").tap()
    await page.locator("#map-level").tap()
    warning = page.locator("#result-save-warning")
    assert not await warning.is_visible()

    async def shoot(x):
        field = await page.locator("#field").bounding_box()
        assert field
        await page.touchscreen.tap(field["x"] + field["width"] * x / 8, field["y"] + 1)

    await shoot(4)
    await warning.wait_for(state="visible")
    assert "Не удалось сохранить прогресс" in await warning.inner_text()
    assert await page.evaluate("localStorage.getItem('babyl-farms:profile:v2')") is None
    await page.evaluate("window.failProfileWrites = false")
    await page.locator("#modal-next").tap()
    assert not await warning.is_visible()
    for i, (x, swap) in enumerate(((.5, False), (3.5, True), (1.5, False), (5.5, False))):
        if swap:
            await page.locator("#swap").tap()
        await shoot(x)
        await page.wait_for_function(
            "(remaining) => Number(document.querySelector('#shots').textContent) === remaining",
            arg=11 - i,
        )
        if i < 3:
            await page.wait_for_function("!document.querySelector('#swap').disabled")
    await page.locator("#modal-next").wait_for(state="visible")
    assert not await warning.is_visible()
    saved = await page.evaluate("JSON.parse(localStorage.getItem('babyl-farms:profile:v2')).progress")
    assert saved["tutorial"] and saved["stars"]["orchard-1"] == 3
    await page.reload()
    await page.locator("#menu-play").tap()
    assert (await page.locator("#map-status").inner_text()).startswith("Уровень 2 открыт")
    await context.close()
    print("PASS progress warning on blocked write; play continues and next successful win saves both", flush=True)


async def test_profile_transfer(browser):
    context = await browser.new_context(viewport={"width": 360, "height": 640}, is_mobile=True, has_touch=True)
    page = await context.new_page()
    destination = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    Thread(target=destination.serve_forever, daemon=True).start()
    try:
        await page.goto(URL)
        await page.evaluate("""async () => {
          const { PROFILE_KEY, readFarmProfile, grantWin } = await import('./src/farm-profile.mjs');
          const { TUTORIAL, CAMPAIGN } = await import('./src/levels.mjs');
          let profile = readFarmProfile(null);
          for (const {id} of [TUTORIAL, ...CAMPAIGN.slice(0,3)]) {
            profile = grantWin(profile, id, 2).profile;
          }
          localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
        }""")
        await page.reload()
        await page.locator("#menu-farm").tap()
        await page.locator("#farm-backup").tap()
        code = await page.locator("#backup-code").input_value()
        assert code and not await page.locator("#backup-import").is_visible()
        await page.evaluate("""Object.defineProperty(navigator, 'clipboard', {
          configurable: true, value: { writeText: async () => { throw Error('Simulated clipboard refusal'); } }
        })""")
        await page.locator("#backup-copy").tap()
        await page.wait_for_function(
            "document.querySelector('#backup-status').textContent.startsWith('Код выделен')"
        )
        assert await page.locator("#backup-code").evaluate(
            "(field) => field.selectionStart === 0 && field.selectionEnd === field.value.length"
        )
        await page.goto(f"http://127.0.0.1:{destination.server_address[1]}/")
        await page.locator("#menu-farm").tap()
        await page.locator("#farm-backup").tap()
        assert await page.locator("#backup-code").input_value() == ""
        await page.locator("#backup-code").fill("invalid")
        await page.locator("#backup-import").tap()
        assert "Не получилось" in await page.locator("#backup-status").inner_text()
        await page.locator("#backup-code").fill(code)
        await page.locator("#backup-import").tap()
        assert await page.locator("#backup-status").inner_text() == "Прогресс восстановлен."
        assert not await page.locator("#backup-import").is_visible()
        await page.reload()
        await page.locator("#menu-play").tap()
        assert (await page.locator("#map-status").inner_text()).startswith("Уровень 4 открыт")
        saved = await page.evaluate("JSON.parse(localStorage.getItem('babyl-farms:profile:v2'))")
        assert saved["balance"] == 90
        print("PASS profile transfer between two origins using the UI", flush=True)
    finally:
        destination.shutdown()
        destination.server_close()
        await context.close()


async def test_level_objectives(browser):
    for width, height in [(320,472), (640,360)]:
        context = await browser.new_context(viewport={"width":width,"height":height},
            is_mobile=True,has_touch=True,reduced_motion="reduce")
        page = await context.new_page()
        # Seed progression; interaction stays on the real map and field.
        await page.add_init_script("""localStorage.setItem('babyl-farms:campaign:v1',
          JSON.stringify({tutorial:true,stars:{'orchard-1':3,'orchard-2':3}}))""")
        await page.goto(URL)
        await page.locator("#menu-play").tap()
        await page.locator("#map-level").tap()
        panel = page.locator("#level-objective")
        assert (await panel.locator(".objective-label").text_content()).strip() == "Задание"
        assert await page.locator("#objective-action").inner_text() == "Убери все плоды"
        await page.locator("#home").tap()
        await page.locator("#map-level-3").tap()
        assert await page.locator("#objective-action").inner_text() == "Собери 6 гроздей винограда"
        assert await page.locator("#objective-progress").inner_text() == "Виноград 0/6"
        assert await panel.evaluate("""el => {
          const field = document.getElementById('field').getBoundingClientRect();
          const bar = el.getBoundingClientRect();
          const action = document.getElementById('objective-action');
          const rect = action.getBoundingClientRect();
          const score = document.getElementById('score');
          return rect.left >= bar.left && rect.right <= bar.right &&
            bar.bottom <= field.top && !el.contains(score) &&
            parseFloat(getComputedStyle(action).fontSize) >= 14 &&
            field.bottom <= innerHeight;
        }""")
        await panel.tap()
        assert await panel.get_attribute("aria-expanded") == "true"
        assert "Упавшие тоже считаются" in await page.locator("#objective-help").inner_text()
        assert await page.locator("#objective-help").is_visible()
        await page.keyboard.press("Escape")
        assert await panel.get_attribute("aria-expanded") == "false"
        assert not await page.locator("#objective-help").is_visible()
        await panel.tap()
        field = await page.locator("#field").bounding_box()
        shots = int(await page.locator("#shots").inner_text())
        await page.touchscreen.tap(field["x"]+field["width"]*.4,field["y"]+2)
        await page.wait_for_function("(n)=>Number(document.querySelector('#shots').textContent) === n",arg=shots-1)
        assert await panel.get_attribute("aria-expanded") == "false"
        assert await panel.is_visible()
        await context.close()
    print("PASS goal panel: clear and collect copy visible before the first shot on short portrait and landscape")


async def test_backdrops_decode_before_paint(browser):
    context = await browser.new_context(viewport={"width":360,"height":640},is_mobile=True,has_touch=True)
    page = await context.new_page()
    gate = asyncio.Event()
    requested = set()
    chapters = ("orchard", "berry", "greenhouse", "pond", "mill", "festival")

    async def delay(route):
        requested.add(route.request.url.split("/")[-1])
        await gate.wait()
        await route.continue_()

    async def background(surface):
        return await surface.evaluate("el => getComputedStyle(el).backgroundImage")

    async def assert_preview(surface):
        art = await background(surface)
        assert "data:image/webp;base64," in art
        assert "/assets/backgrounds/" not in art and "../assets/backgrounds/" not in art
        return art

    try:
        # Keep every detailed scene in flight until after all the first paints.
        await page.route("**/assets/backgrounds/*", delay)
        await page.goto(URL,wait_until="domcontentloaded")
        shell = page.locator("#menu-screen")
        orchard_preview = await assert_preview(shell)
        await page.locator("#menu-play").tap()
        surface = page.locator(".map-sheet")
        map_previews = [await assert_preview(surface)]
        await page.locator("#map-level").tap()
        assert await page.locator("#field").is_visible()
        assert orchard_preview == await assert_preview(page.locator("#game-screen"))
        await page.locator("#home").tap()
        for chapter in chapters[1:]:
            await page.locator("#map-next-page").tap()
            assert await surface.get_attribute("data-chapter") == chapter
            map_previews.append(await assert_preview(surface))
        assert len(set(map_previews)) == len(chapters)
        assert not await page.locator("html").get_attribute("data-orchard-art")
        assert not await page.locator("html").get_attribute("data-map-art")
        gate.set()
        keys = ("orchard", "map", *chapters[1:])
        await page.wait_for_function(
            "kinds => kinds.every(key => document.documentElement.getAttribute('data-'+key+'-art') === 'ready')",
            arg=keys,
        )
        assert any(p.startswith("gameplay-orchard.") for p in requested)
        assert all("chapter-"+chapter+".webp" in requested for chapter in chapters)
        for chapter in reversed(chapters):
            assert f"chapter-{chapter}.webp" in await background(surface)
            if chapter != chapters[0]:
                await page.locator("#map-prev").tap()
        print("PASS menu, gameplay and all 6 chapter maps: whole inline preview under delay, then decoded detail")
    finally:
        gate.set()
        await context.close()


async def test_backdrop_prefetch(browser):
    context = await browser.new_context(viewport={"width":360,"height":640},is_mobile=True,has_touch=True)
    page = await context.new_page()
    try:
        await page.goto(URL)
        root = page.locator("html")
        await page.wait_for_function("document.documentElement.dataset.mapArt === 'ready'")
        assert await root.get_attribute("data-berry-art") is None
        await page.locator("#menu-play").tap()
        await page.wait_for_function("document.documentElement.dataset.berryArt === 'ready'")
        assert await root.get_attribute("data-greenhouse-art") is None
        await page.locator("#map-next-page").tap()
        assert "chapter-berry.webp" in await page.locator(".map-sheet").evaluate(
            "el => getComputedStyle(el).backgroundImage"
        )
        await page.wait_for_function("document.documentElement.dataset.greenhouseArt === 'ready'")
        print("PASS adjacent chapter is decoded before navigation; distant art doesn't compete with cold start")
    finally:
        await context.close()


async def test_greenhouse_compact_hud(browser):
    for width,height in [(320,480),(640,360)]:
        context = await browser.new_context(viewport={"width":width,"height":height},is_mobile=True,has_touch=True)
        page = await context.new_page()
        await page.add_init_script("""localStorage.setItem('babyl-farms:campaign:v1',JSON.stringify({tutorial:true,
          stars:Object.fromEntries([...Array.from({length:8},(_,i)=>['orchard-'+(i+1),2]),
          ...Array.from({length:10},(_,i)=>['berry-'+(i+9),2])])}))""")
        await page.goto(URL)
        await page.locator("#menu-play").tap()
        await page.locator("#map-level-19").tap()
        for selector in ("#field","#next-fruit",".queue","#field-hint","#game-top"):
            await page.locator(selector).wait_for(state="visible")
        field,fruit,queue,hint,hud = [
            await page.locator(selector).bounding_box()
            for selector in ("#field","#next-fruit",".queue","#field-hint","#game-top")
        ]
        assert all((field,fruit,queue,hint,hud))
        assert queue["x"] <= fruit["x"] and fruit["x"]+fruit["width"] <= queue["x"]+queue["width"]
        assert hud["y"]+hud["height"] <= hint["y"]
        if width < height:
            assert fruit["x"]+fruit["width"] <= field["x"]+field["width"]
        assert (await page.locator("#swap").bounding_box())["width"] >= 44
        await context.close()


async def test_music_lifecycle(browser):
    context = await browser.new_context(viewport={"width":360,"height":640},is_mobile=True,has_touch=True)
    page = await context.new_page()
    await page.add_init_script("""(() => {
      window.musicStarts=0; window.musicStops=0;
      const start=AudioBufferSourceNode.prototype.start, stop=AudioBufferSourceNode.prototype.stop;
      AudioBufferSourceNode.prototype.start=function(...args) {
        if(this.loop) window.musicStarts++;
        return start.apply(this,args);
      };
      AudioBufferSourceNode.prototype.stop=function(...args) {
        if(this.loop) window.musicStops++;
        return stop.apply(this,args);
      };
    })()""")
    await page.goto(URL)
    assert await page.evaluate("musicStarts") == 0
    await page.locator("#menu-sound").tap()
    await page.locator("#menu-music").tap()
    await page.wait_for_function("musicStarts === 1")
    assert await page.locator("#menu-sound").get_attribute("aria-pressed") == "false"
    await page.locator("#menu-play").tap()
    await page.locator("#map-tutorial").tap()
    await page.wait_for_function("musicStarts > musicStops")
    await page.locator("#pause").tap()
    await page.wait_for_function("musicStarts === musicStops")
    assert await page.locator("#pause-music").get_attribute("aria-pressed") == "true"
    await page.locator("#resume").tap()
    await page.wait_for_function("musicStarts > musicStops")
    await page.evaluate("window.dispatchEvent(new Event('blur'))")
    await page.wait_for_function("musicStarts === musicStops")
    await page.reload()
    assert await page.locator("#menu-music").get_attribute("aria-pressed") == "true"
    assert await page.locator("#menu-sound").get_attribute("aria-pressed") == "false"
    assert await page.evaluate("musicStarts") == 0
    await context.close()
    print("PASS music opt-in, separate effects, pause, blur and reload")


async def test_cold_menu_waits_for_controls(browser):
    context = await browser.new_context(viewport={"width":360,"height":640},is_mobile=True,has_touch=True)
    page = await context.new_page()
    gate = asyncio.Event()
    entered = asyncio.Event()

    async def delayed_module(route):
        entered.set()
        await gate.wait()
        await route.continue_()

    try:
        await page.route("**/src/navigation.mjs",delayed_module)
        await page.goto(URL,wait_until="commit")
        await asyncio.wait_for(entered.wait(),timeout=8)
        await page.locator("#menu-play").wait_for(state="visible")
        assert await page.locator("#menu-play").is_disabled()
        assert await page.locator("#menu-farm").is_disabled()
        gate.set()
        await page.locator("#menu-play").tap()
        assert await page.locator("#map-screen").is_visible()
        assert await page.locator("#menu-screen").get_attribute("aria-busy") is None
        print("PASS first tap after delayed menu module")
    finally:
        gate.set()
        await context.close()


async def test_canvas_does_not_repaint_while_idle(browser):
    context = await browser.new_context(viewport={"width":390,"height":640},reduced_motion="reduce")
    page = await context.new_page()
    await page.add_init_script("""(() => {
      window.fieldPaints=0;
      const clear=CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect=function(...args) {
        if(this.canvas.id==='field') window.fieldPaints++;
        return clear.apply(this,args);
      };
    })()""")
    await play_first_level(page)
    await page.wait_for_load_state("networkidle")
    initial = await page.evaluate("fieldPaints")
    assert initial > 0
    await page.wait_for_timeout(160)
    assert await page.evaluate("fieldPaints") == initial
    field = await page.locator("#field").bounding_box()
    assert field
    await page.mouse.move(field["x"]+field["width"]*.08,field["y"]+1)
    await page.wait_for_function("(n)=>fieldPaints>n",arg=initial)
    after_aim = await page.evaluate("fieldPaints")
    await page.wait_for_timeout(160)
    assert await page.evaluate("fieldPaints") == after_aim
    await page.mouse.click(field["x"]+field["width"]*.08,field["y"]+1)
    await page.wait_for_function("document.querySelector('#shots').textContent==='11'")
    await page.wait_for_function("(n)=>fieldPaints>n+3",arg=after_aim)
    await page.locator("#home").click()
    departed = await page.evaluate("fieldPaints")
    await page.wait_for_timeout(160)
    assert await page.evaluate("fieldPaints") == departed
    await context.close()
    print("PASS idle and off-screen canvas sleep, aim and flight still paint")


async def main():
    ARTIFACTS.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0),
        partial(QuietHandler, directory=str(ROOT)),
    )
    global URL
    URL = f"http://127.0.0.1:{server.server_address[1]}/"
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(executable_path=os.environ.get("BABYL_EXEC_PATH"))
            for width, height in VIEWPORTS:
                await inspect_viewport(browser, width, height)
            await test_mouse_input(browser)
            await test_free_aim_preview(browser)
            await test_harvest_and_bomb(browser)
            await capture_cannon_aim(browser)
            await test_touch_input(browser)
            for width, height in [(320, 480), (360, 640), (390, 844), (1280, 720)]:
                await inspect_map(browser, width, height)
            await test_campaign(browser)
            await test_second_chapter(browser)
            await test_farm_economy(browser)
            await test_greenhouse(browser)
            await test_greenhouse_compact_hud(browser)
            await test_pond(browser)
            await test_mill(browser)
            await test_festival(browser)
            await test_sound(browser)
            await test_music_lifecycle(browser)
            await test_mobile_lifecycle(browser)
            await test_cosmetics(browser)
            await test_canvas_does_not_repaint_while_idle(browser)
            await test_cold_menu_waits_for_controls(browser)
            await test_level_objectives(browser)
            await test_backdrops_decode_before_paint(browser)
            await test_backdrop_prefetch(browser)
            await test_progress_save_warning(browser)
            await test_profile_transfer(browser)
            await test_vk_launch(browser)
            await browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    asyncio.run(main())
