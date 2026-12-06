# Ферма Пузырей — новый HTML5 Bubble Shooter

Перезапуск с нуля, 6 декабря 2026 года. Исходники и архитектура создаются независимо от предыдущей версии игры. Рабочая ветка — `main`.

## Текущее содержимое

- 8 оригинальных утверждённых концепт-артов: [docs/concepts](docs/concepts/).
- 38 отдельных игровых PNG в `assets/`, импортированных и проверенных через GitHub Actions.
- Первый **черновой играбельный экран** `index.html` с рендером плодов, пушкой, прицелом, обменом, паузой, счётчиками и базовой логикой Bubble Shooter.
- Чистое ядро `src/engine.mjs`, тесты `tests/engine.test.mjs`, workflow `game-tests.yml`.
- Браузерный smoke workflow: пять viewport, загрузка ресурсов, мышь, сенсорный drag/cancel и снимки экрана.

## Локальная проверка

Нужны Node.js 20+ (для тестов) и любой локальный HTTP-сервер для ES-модулей. Без установки npm-зависимостей:

```bash
npm test
npm run check
python3 -m http.server 8000
```

Открыть `http://localhost:8000/`. Управление: мышь — зажать/навести/отпустить; сенсорный экран — так же. Кнопка смены плода и пауза работают. Бустеры и экономика пока не подключены. Игровые параметры демонстрационные.

**GitHub Pages/Production/SDK/реклама не изменялись.** `index.html` на `main` сам по себе не означает публикацию в Production. Финальная визуальная приёмка по [оригиналу gameplay-b](docs/concepts/gameplay-b.png) ещё впереди.

Документация: [AGENTS.md](AGENTS.md), [статус](docs/STATUS.md), [план](docs/DEVELOPMENT_PLAN.md), [геометрия](docs/GAMEPLAY_TECH.md), [компоновка](docs/GAMEPLAY_LAYOUT_SPEC.md).

CI:
- [Game prototype CI — run 47653308039](https://github.com/puma04121990-blip/ferma-puzyrey/actions/runs/47653308039) — success.
- [UI browser smoke — run 47653307972](https://github.com/puma04121990-blip/ferma-puzyrey/actions/runs/47653307972) — success.
