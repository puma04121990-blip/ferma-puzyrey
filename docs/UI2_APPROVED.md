# UI2 — утверждённые концепты 05.12.2026
Владелец утвердил новый визуальный пакет в чате. Новые случайные референсы не использовать. Идентификаторы оригиналов (генерации, а не утверждение наличия бинарников в GitHub):
- Главная 1938a880-253e-4a2f-ae77-86f100b259fc — фермер, корова, собака, курица, непрерывная сцена, крупная зелёная CTA и шесть иллюстрированных плиток.
- Карта 5b50044e-51a9-4423-b349-2e27067355a6; landscape 8bb01b7b-72d7-4f42-9707-d7d67aa6518b — одна карта с извилистой дорогой и живыми узлами.
- Игра 9ccad12f-d2b2-4c69-b381-526aa2f09e11 — компактный HUD, овощи, пушка, бустеры, персонажи вне поля.
- Ферма 03e3e773-397b-4a9c-ab43-4cdafdb9aeb3 — интерактивный ландшафт, постройки в нём.
- Коллекция c4dc1e02-b3c9-4e8d-9de2-5685c8a018c8; урожай 3263fff5-d91a-40ba-a001-59a624f9e699 — предпросмотр, состояние, прогресс.
- Магазин 25a6bf7f-2379-4a09-af4a-93ef078085fe; победа b63325e1-8d70-4258-bc71-b4e05e44ac0e; праздник a87c723d-9100-4c73-addd-62c49799445c.
Цифры, уровни 128+, наборы, события, команда, покупки валют, фрагменты, новые здания, редкие категории — художественные примеры, не существующие функции и не автоматически разрешённые изменения экономики. UI показывает только реальные функции: 50 уровней, 3 постройки, 5 культур, 10 скинов, 6 бустеров, 9 достижений. Новые функции отдельно после стабильной оболочки.
## Производственный стандарт
Раздельные художественные слои без вшитых чисел, текста и имитации кнопок. Действующие элементы с состояниями, фокусом, доступным именем. Уникальные художественные иконки и рамки, цельная сцена. Не заменять редизайн простыми градиентами CSS; векторные UI2 иконки D42 — только первый рабочий проход, а не финальный растровый арт. Растеризованные фоновые сцены и детали высокого разрешения предстоит подготовить по утверждённым оригиналам. Не использовать изображение целого экрана как интерфейс.
## Адаптивность
Использовать фактический размер окна/iframe, не физический размер монитора. Тестировать mobile 320–430 CSS px, tablet, landscape, короткие desktop 1280×540 и 1366×620; при активной игре вся пушка, поле, кнопки и HUD доступны без прокрутки; длинные документы могут прокручиваться. Не растягивать логическую геометрию 320×460. Реальный VK и два дисплея пользователя (100/150% Windows) — обязательная приёмка.
## Этапы
D42: первый кодовый проход главной, навигации, кошелька, общих элементов и короткого игрового окна, отдельная premium.css и 10 оригинальных SVG иконок. Не считать финальной визуальной приёмкой. E2E обязан дождаться инициализации Phaser/FarmHub после reload до проверки видимости навигации.
Далее: подготовка отдельных растровых UI-ассетов и фоновых сцен; интерактивная карта 5 зон/50 узлов; ферма 3 постройки; игровой HUD/эффекты и результаты; урожай/коллекция/магазин/достижения; реальная визуальная приёмка на ПК и телефонах. Скриншоты сравнивать именно с этими оригиналами, отмечать различия. Продолжать в remake-v2, DEV автоматически только после CI, main/legacy/Production не менять.

### D44 map acceptance
The campaign is one connected vertical route at every viewport. Five distinct landscape zones contain 10 live level nodes each. The map is a single-column stack with a winding road; the desktop two-column card layout from the previous UI is obsolete.

### Asset availability — updated 2026-12-05

Ten original approved UI2 concept PNGs have been recovered from the ChatGPT Library, visually identified and committed as individual binary files under [docs/references/ui2/](references/ui2/). Their semantic filenames, original Library filenames, dimensions, sizes and SHA-256 values are listed in [the UI2 source inventory](references/ui2/README.md).

The exported PNGs contain no embedded generation-ID metadata, so an exact file-to-generation-ID mapping is not asserted. The approval generation IDs above remain authoritative. The existing ferma_art_git_transfer.txt bundle still contains only five bubble textures and is not the source of these ten concepts.

Current UI2 implementation uses approved logo/character/building WebP assets plus custom SVG scene illustrations. Those SVG scenes are a working art pass, not final 2.5D artwork. The original PNGs are now committed to this directory. Do not claim pixel-exact comparison until actual screens are captured and compared at matched viewports. Do not use a whole-screen concept image as the clickable interface; preserve live UI and extract separate scene layers.

### D46 scene artwork
The live implementation now includes separate original vector scenes for farm landscape (portrait and wide), campaign road, harvest garden, collection album, market stall, rewards meadow and victory confetti. These are decorative backgrounds only; all cards, progress, currency, actions and game state remain live HTML/game UI.

### D47 motion
Subtle CTA shimmer, current-node pulse, selected-booster pulse, card hover response and victory entrance animation are decorative only. `prefers-reduced-motion: reduce` disables looping/entrance effects. No gameplay timing or mechanics are changed.
