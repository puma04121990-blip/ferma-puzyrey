# Производство финального арта D21

Стиль и визуальные решения: docs/ART_DIRECTION.md, утверждённые R01–R11. Этот документ — техническая очередь, не новый художественный стандарт. Ветки main и legacy-v1 не затрагивать.

## Пакет A — игровое поле (первый приоритет)
- 5 базовых овощей в прозрачных пузырях (bubble_red/green/yellow/orange/purple) и 5 альтернативных skin_*; отдельные 256×256 или 512×512 исходники, единый круг/центр, читаемость при размере 38 px, прозрачные края, без букв/рамок. Различать силуэт и цвет.
- cannon_base и cannon_barrel отдельно, ствол с точкой вращения (0.5, 0.69), прозрачный фон. Проверить направление и перекрытие.
- farm_field и ещё 4 фона зон: чистые декорации без HUD, пузырей, текста; логическая область 320×460, исходник с запасом кадрирования, спокойная верхняя зона.
- 6 бустеров, ящик, цыплёнок, сорняк в двух состояниях, ледяная оболочка: одинаковый свет и визуальная иерархия; не менять collider.

## Пакет B — интерфейс и окружение
R01: логотип, фермер и животные, фон меню; R03/R04: дорожка карты и пять биомов; R05: три стадии трёх построек; R06/R07: стадии выращивания и коллекция; R08: победа/поражение. Отдельные кнопки, панели, монеты/семена/звёзды, состояния блокировки, эффекты. Надписи, цены и счётчики только кодом.

## Приёмка каждого ресурса
1. Сгенерировать исходник в утверждённом стиле, проверить визуально при реальном размере и на светлом/тёмном фоне. Нет лишних полей, белого прямоугольника, текста или чужих брендов.
2. Оптимизировать PNG/WebP, внести фактический файл в public/assets/, зафиксировать источник, размеры и назначение в manifest. Не считать ресурс готовым по имени или промпту.
3. Для существующих логических ID указать approved override в src/assets/catalog.ts. Phaser и DOM используют единый resolver. Временный SVG сохраняется как резерв; не менять физику. CSS-фоны меню/карты пока отдельные и требуют явной замены при работе над пакетом B.
4. Проверить загрузку, прозрачность, кадрирование, читаемость, скриншоты в Chromium и на реальных мобильных; CI должен проходить. Отдельный release gate: никакие видимые прототипные ассеты не принимаются как финальные.
5. Бинарные R01–R11 пока не подтверждены в GitHub; список в ART_DIRECTION является идентификатором, не локальной копией. Для каждого нового ресурса обязательна фактическая фиксация бинарника и проверка отображения.

Статус: подготовлен механизм переключения формата SVG → PNG/WebP. Финальных растровых ресурсов ещё нет, и этот коммит не утверждает их готовность.

## D22 — первый фактический импорт
Пять базовых bubble_*.webp (256×256 RGBA) подключены через ART_OVERRIDES. Исходник: ab373a6d-4b6b-4c5f-bb7f-2e5c8d635c0b. Прозрачные углы, визуальная читаемость на 38 px, индивидуальные SHA-256 и размер в manifest. Старые SVG сохраняются. Approved здесь — выбор для текущей сборки, не полная релизная приёмка. Пушка и остальные ассеты ещё не заменены. Перед релизом необходима оценка в реальном интерфейсе, на мобильном и в VK WebView.

D23: пять альтернативных скинов импортированы; все десять овощных ID переключены на WebP. Пушка не готова: концепт с собранным экраном не подходит для раздельных вращающихся деталей. Требуется отдельный атлас. CI и финальная визуальная приёмка впереди.

## D26 — фон и лёд
Фоны пяти зон подключены как WebP 480×690 (сгенерированный лист ef1d6e2b-c592-469f-b463-a8a22424475b). Каждый пейзаж кадрирован в пропорциях игрового поля; для поздних плотных раскладок добавлено лёгкое затемнение. Лёд реализован отдельным SVG-слоем с прозрачным центром, потому что растровая генерация включала помидор; окончательная визуальная приёмка остаётся. Карта и главное меню пока используют прежние ресурсы.


## D50 — farm landscape refinement (2026-12-05)

Reworked the portrait and wide decorative SVG farm scenes. The new pass adds layered lighting, distant fields, orchard canopy and fruit, a winding stream, a warm farm lane, fences, crop beds, flowers and depth shadows. The three interactive building cards remain separate live UI; no building count, state, upgrade price, economy or mechanics changed. This is a stronger vector art pass, not final raster UI2 artwork. Original approved PNG binaries remain outside the repository; the exact matched-viewport review is still pending.


D50 VERIFIED 2026-12-05: commit bb9cbf7bca58c271884efdf3a7fd4a434640b252 passed CI run 47515929431 (typecheck, 145/145 unit tests, build, Chromium browser smoke, responsive/touch checks and short VK iframe). Updated portrait/wide farm SVGs were inspected in the generated mobile and desktop screenshots. VK Hosting DEV version 1796471230 deployed successfully; Production untouched. The result is a more detailed vector scene, not final raster UI2 art. Original approved PNGs remain outside GitHub; transfer ZIP and all ten PNG hashes were verified.


## D51 — approved UI2 source import (2026-12-05)

All ten original UI2 concept PNGs are stored individually under docs/references/ui2/. Each file was extracted from the GitHub-hosted ZIP after confirming that the ZIP Git blob SHA matches the locally verified archive; image sizes and ZIP CRC-32 checks passed. Per-file SHA-256 and dimensions are listed in docs/references/ui2/README.md. The concepts remain visual references, not clickable screens or permission to add features. Matched-viewport screen review is next; no in-game assets changed in the import commit.
