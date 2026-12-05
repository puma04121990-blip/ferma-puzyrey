# План реализации
Статус: CI каркаса успешно завершён; добавлены физика, сессия и три прототипных уровня, CI ядра успешен; три бустера и тесты проходимости добавлены, CI успешен (20/20). Без обещаний сроков, этапы по критериям.
0. Зафиксировать резервную ветку, рабочую ветку, мастер-промпт, ТЗ, GDD, арт-гайд, QA, статус. Отобрать референсы, сохранить бинарные файлы отдельно если доступно; каталог актуализировать.
1. Scaffolding: структура src/tests/public, пакетные команды/lockfile, CI без деплоя, тестовый выход build-v2, standalone. Критерий: установка, typecheck, тест, build, preview.
2. Ядро: чистая сетка/столкновения/прицел/матч/падение/FSM/лимит ходов; 1–3 уровня и автоматические тесты. Критерий: воспроизводимая победа/поражение, правильный snap/рикошет, без двойных действий.
3. Вертикальный срез: реальная графика P0, меню/игра/пауза/победа/поражение, 3 бустера, адаптация; минимальная карта и сохранение. Критерий: цикл на 320×568 и desktop, ручной проход, не временная графика в демонстрации. Параллельная подготовка ассетов допустима только по явной текущей задаче.
4. Мета: 3 постройки × 3 стадии, рост 1 культуры, выбор скина по группе, экономика, звёзды, повтор, транзакции. Критерий: игрок выигрывает → улучшает ферму → выращивает → применяет новый скин; повтор/перезапуск не дублируют ресурсы.
5. Контент: довести до 20–30 уровней для беты, затем целевые 50 / 5 зон, постепенно добавить препятствия/6 бустеров; ежедневный подарок/достижения/магазин без реальных платежей. Валидатор и ручные проверки достижимости. Не блокировать релиз лишними мета-функциями без решения владельца.
6. VK: адаптер, storage migration, реклама, документы, lifecycle, реальные устройства и чек-лист; исправить все четыре пункта отказа. Публикация preview отдельно от main. Проверить актуальные правила.
7. Полировка/релиз: оптимизация, реальные маркетинговые скриншоты, владелец подтверждает merge, Pages и VK проверены, повторная модерация.
Следующая задача: проверить вертикальный срез (главная, карта, 3 постройки, 1 культура и скин), затем расширить контент и мету; зафиксировать lockfile, вручную проверить управление/геометрию; не создавать всё монолитом и не менять production. После каждого этапа обновлять STATUS.

Итерация D13: первая зона расширена до 10 уровней, добавлены цели сбора и льда. Проверить CI и проходимость до добавления следующих зон.

Итерация D14: вторая зона, 20 уровней, ящики и спасение цыплят. Следующие этапы — CI, инвентарь/магазин, коллекция, остальные зоны. Художественный уровень концептов остаётся обязательным для релиза.

D15: магазин и постоянный инвентарь первых трёх бустеров, миграция v2 и тесты. Баланс цены и запасы проверить после расширения уровней.

D16: третья зона и универсальная коллекция (5 выращиваемых скинов). Старые сохранения v2 мигрируют. Проверка CI обязательна, баланс временный.

D17: шесть бустеров реализованы, новый инвентарь мигрирует без сброса. Проверить CI; затем оставшиеся территории и награды.

D18: 50 уровней / 5 зон, сорняки с двумя стадиями. Автоматическая проверка достижимости и ручная балансировка обязательны; отдельные фоны пока не созданы.

D19: ежедневный подарок и 9 достижений, миграция и однократное получение. Проверить CI, затем баланс, обучение/UX и финальное художественное оформление.

D20: первый проход баланса лимитов, аудит docs/BALANCE_AUDIT.md, 8 контекстных уроков и экран помощи. Следующий шаг — CI и ручной/структурный баланс; финальное художественное оформление не начиналось.

D21: структурный баланс пяти раскладок, каталог форматов ресурсов, ART_PRODUCTION.md. Следующий крупный этап — фактические PNG/WebP по утверждённым референсам, а не SVG-заглушки.

D22: первый пакет из пяти реальных растровых базовых пузырей импортирован; проверить CI и продолжить скины/пушка/фон.

D23: растровая коллекция 10/10 овощных скинов, 118 тестов ожидаются. Пушка, фоны и другие пакеты остаются следующими задачами.

D24: две растровые детали пушки подключены. Проверить композицию и CI; затем препятствия, бустеры и фоны.

D25: 6 растровых бустеров и 4 состояния препятствий. Следующий арт-пакет — отдельная ледяная оболочка и фон поля.

D26: пять растровых фонов поля с автоматическим переключением по зоне, прозрачная векторная оболочка льда; финальная приёмка, мобильный размер и эффекты впереди.

D27: адаптивное игровое поле, отдельная альбомная компоновка, измерение canvas и кнопок, первый визуальный проход главной с фактическим пейзажем и карточками. Финальный логотип и персонажи впереди.

D28: исправление масштабирования при изменении ориентации, строгий тест вхождения canvas, оформленная карта пяти зон с прогрессом. Проверка CI и дальнейшее художественное оформление обязательны.

D29: исправление проверки растущего контейнера и явный resize ScaleManager. Дальше — художественные ресурсы главной после зелёной CI.

D30: оригинальный логотип и группа персонажей главной; два WebP, UI остаётся интерактивным. Проверка CI, затем постройки и эффекты.

D31: 9 оригинальных растровых стадий построек, экран фермы с индикаторами, проверки бинарников и визуальной смены стадии. Далее оформление выращивания, эффекты и звук.

D32: эффекты перехода поля, карточка результата с фактической наградой, визуальные стадии грядки на существующих ресурсах. Проверить CI и затем звук/доработку арта.

D33: оригинальный синтезируемый звук, музыка, отдельные настройки громкости и исправление перекрытия кнопки урожая. Ручная оценка звука и VK WebView обязательны.

D34: VK Bridge, идентификация и безопасная первая версия облачной синхронизации. Реальные тесты VK, конфликтный UI, миграция v1, рекламные форматы и правовые документы остаются release gates.

D35: добровольные reward-показы и встроенные правовые документы; проверка mock, реальный VK, юридическая приёмка, финальная полировка и подготовка материалов.

D36: предрелизный аудит хранилищ и наград, расширение E2E; дальше проверка CI, комплексная проверка экономики/UX и материалы кабинета.

D37: аудит экономики и сложности, устранение регрессий миграции, сокращение DOM/Phaser операций; проверить CI, затем предрелизные материалы и реальные устройства.

D38: автоматическая генерация комплекта VK и контрольной сборки; подтвердить артефакты и визуально принять, проверить действующие поля кабинета, реальные устройства и получить согласие на релиз.

D42 UI2 — приоритет над прежним планом визуальной приёмки. Не публиковать до соответствия docs/UI2_APPROVED.md; сохранить всё игровое ядро. Первый проход общей оболочки, далее реальные арт-ассеты, карта, ферма, игровой экран, коллекция, урожай, магазин и результат.

D43: карта кампании и ферма — первый визуальный проход завершён на существующих игровых данных/ассетах; проверить mobile/tablet/desktop по CI screenshot. Не объявлять окончательными до сравнения с оригиналами UI2.

D43.1: все основные сценарии игры прошли до viewport touch-target проверки; требование 44px сохранено и соблюдается в игровом нижнем меню.

D44: дальнейшая визуальная проработка урожая, коллекции, магазина, достижений и экрана победы. Игровые механики не расширялись; проверка touch targets остаётся обязательной.

D45 VERIFIED: first complete visual pass for home, navigation, campaign map, farm, gameplay, harvest/collection/shop/rewards and victory is deployed to VK DEV, CI/browser E2E green. Remaining: compare each screen pixel-by-pixel against the original approved generation images once source files are imported; deepen the art assets and effects; verify in the actual VK app/browser at the user's display scale. Production remains untouched.

D46: добавлены отдельные фоновые сцены урожая, коллекции, магазина и наград; подтвердить по browser screenshots и CI. Следом — визуальная полировка и проверка actual VK DEV, затем сверка с исходными концептами после импорта.

D46 VERIFIED: all principal screens now have their own scene artwork; full browser E2E and VK DEV deployment succeeded. Next: refine art and compare against imported approved source concepts; verify the live stage build in actual VK client and user desktop/browser scaling.

D47: микроанимации и поддержка prefers-reduced-motion добавлены; подтвердить новым Chromium E2E.

D47 VERIFIED: micro-motion and reduced-motion behavior passed Chromium E2E and deployed to VK DEV. Remaining high-priority item is exact visual comparison against the original approved source images once they are imported; then actual VK client review.

D48.1: correct E2E navigation helper semantics: preserve any already-open non-game screen; only exit when game is active. Re-run full browser flow and all viewport/touch checks before deploying to VK DEV.

D48.2: E2E navigation helper now accepts all settled non-game screens and only waits for canvas while game is active. Validate full farm loop and deployment.

D48.2 VERIFIED: full CI and browser E2E green; current tested branch deployed to VK DEV version 1796469295. Next high-value work is source-accurate art review: import the original approved UI2 concept images, compare each screen at matched viewport, then replace provisional vector scene layers with final layered art. No production release until user review and explicit approval.


D49: подтверждён текущий CI/DEV статус и восстановлены 10 оригинальных UI2 PNG из Library; перечень и SHA-256 зафиксированы в docs/references/ui2/README.md. Бинарники пока не находятся в GitHub. Следующая художественная итерация начинается только после импорта исходников: matched-viewport review, затем отдельные фоновые/передние слои для главной, карты, фермы, игрового экрана, урожая, коллекции, магазина и победы. Цифры/функции из концептов не переносить в игру; вся интерактивность остаётся реальной.


D50: first focused visual refinement based on the recovered UI2 references and CI screenshots. Improve only the decorative farm landscape layers; keep building cards, stages, upgrade actions and all gameplay systems unchanged. D50 VERIFIED: CI run 47515929431 passed and the tested commit was deployed to VK DEV version 1796471230. Production untouched. Remaining review items: import original UI2 binaries into GitHub, matched-aspect screenshots, selected-skin preview, featured crop progression and a more immersive victory presentation. Do not add event or monetization features depicted only in concept art.


D50 VERIFIED: portrait and wide farm SVG scenery updated; CI and Chromium E2E green, 145/145 unit tests, responsive/touch and short-iframe checks passed; VK DEV version 1796471230. Remaining: original UI2 PNG binary import to GitHub, matched-aspect review, then separate art iterations for selected-skin preview, crop progression and victory composition. Do not copy fictional event, bundle or currency-purchase features from concept images.


D51: all ten approved UI2 source PNGs imported individually into docs/references/ui2/ from the GitHub-hosted archive. Archive identity, image sizes and CRC-32 were verified; SHA-256 values match the previously verified local package and the inventory. Next: capture current screens at matching aspect ratios, compare against the original concepts, document qualitative differences separately from any pixel-diff, then implement only layered art changes that preserve live UI and gameplay systems. Production remains untouched.
