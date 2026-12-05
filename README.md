# Ферма Пузырей 2.0 — рабочая ветка
Новая версия Bubble Shooter. Предрелизная рабочая ветка, не production.
Начни с [AGENTS.md](AGENTS.md), [мастер-промпта](MASTER_PROMPT.md), [статуса](docs/STATUS.md) и [ТЗ](docs/TECH_SPEC.md).
## Запуск (Node 22.12+)
Установка зависимостей: npm ci (lockfile закреплён).
```sh
npm run dev
npm run typecheck
npm test
npm run build
npm run preview
```
Выход сборки build-v2/ (не build/); main и legacy-v1 не менять. CI проверяет код и сохраняет preview/lockfile в артефактах. После успешных проверок push в remake-v2 автоматически публикует только VK Hosting dev, если настроен секрет VK_MINI_APPS_ACCESS_TOKEN; без секрета деплой пропускается. Production явно отключён в конфиге и не входит в этот workflow. GitHub Pages по-прежнему публикует только старую build/ из main. Подробности: [docs/VK_DEPLOYMENT.md](docs/VK_DEPLOYMENT.md). Не запускать workflow_dispatch старого Pages на этой ветке. Текущая v2: 50 уровней в пяти зонах, шесть типов целей, шесть бустеров, развитие трёх построек, пять культур и десять обликов пузырей, ежедневные награды и девять достижений, оригинальная растровая графика, звук, VK Bridge и облачные сохранения с защитой от конфликтов, добровольная реклама, встроенные правовые документы. Проверки CI с mock VK не заменяют реальный VK. Клавиатура: стрелки и пробел, если фокус не на кнопке.
Материалы кабинета и порядок получения preview: [docs/VK_CABINET.md](docs/VK_CABINET.md).
Ссылки на официальные версии: https://phaser.io/download/release/v3.90.0 ; https://vite.dev/releases ; https://v7.vite.dev/guide/migration ; https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-9.html .
## Прежняя версия (историческая справка)
Существующие адреса и инструкции ниже относятся к версии 1.1, а не к новому прототипу. Для v2 использовать только схему в docs/VK_DEPLOYMENT.md.

# Ферма Пузырей

HTML5-игра (аркада / головоломка «собери группу») для **VK Mini Apps / VK Games**.

- **App ID:** `54692985`
- **Платформы:** Web, m.vk, Android, iOS
- **Версия:** 1.1

## URL для dev.vk.ru (GitHub Pages)

После пуша в `main` сайт публикуется автоматически:

| | |
|---|---|
| **Игра** | https://puma04121990-blip.github.io/ferma-puzyrey/ |
| **index** | https://puma04121990-blip.github.io/ferma-puzyrey/index.html |
| **ПС** | https://puma04121990-blip.github.io/ferma-puzyrey/terms.html |
| **Политика** | https://puma04121990-blip.github.io/ferma-puzyrey/privacy.html |

### Куда вставить в [dev.vk.ru](https://dev.vk.ru)

**Настройки приложения → URL / Хостинг / Площадки** (названия могут отличаться):

| Платформа | URL |
|-----------|-----|
| Web (iframe) | `https://puma04121990-blip.github.io/ferma-puzyrey/` |
| Mobile (iOS / Android) | `https://puma04121990-blip.github.io/ferma-puzyrey/` |
| m.vk | `https://puma04121990-blip.github.io/ferma-puzyrey/` |

Запуск в клиенте: https://vk.ru/app54692985

> Важно: в кабинете должен быть указан **HTTPS-URL игры** (Pages), а не страница README репозитория.

## Структура

```
build/                 # то, что уходит на GitHub Pages
  index.html
  privacy.html
  terms.html
  *.png, vk-bridge.min.js
.github/workflows/     # автодеплой Pages
package.json           # vk-miniapps-deploy (опционально, если нужен VK Hosting)
vk-hosting-config.json
```

## Локальный запуск

1. Откройте папку `build` в VS Code.
2. Live Server → `build/index.html`  
   или: http://127.0.0.1:5500/

Вне клиента ВКонтакте игра работает в **локальном режиме** (без облака/рекламы VK).

## Обновление сайта

```bash
git add .
git commit -m "update"
git push origin main
```

Через 1–2 минуты после зелёного Actions обновится  
https://puma04121990-blip.github.io/ferma-puzyrey/

## VK Hosting для v1.1 (историческая справка; не использовать для v2)

```bash
npm install
npm run deploy
```

Нужен доступ администратора приложения в [dev.vk.ru](https://dev.vk.ru).

## Документы

- Пользовательское соглашение: `build/terms.html`
- Политика конфиденциальности: `build/privacy.html`

Магазин alpha: шесть бустеров за игровые монеты, расходуемые заряды сохраняются между уровнями. Реальных платежей нет.

Кампания расширена до 50 уровней / 5 зон. Пять выращиваемых косметических скинов, одна активная грядка; цены/пороги временные.

Трактор, луч и сбор урожая открываются за 6/12/18 звёзд. Цены пробные.

Сорняки: два отдельных соседних удаления, либо прямое удаление бустером/падение. Финальное оформление и баланс ещё впереди.

Ежедневный подарок и 9 достижений доступны через главную; без серий обязательного входа. Локальные даты и сохранения, временная экономика.

Обучение: контекстные подсказки при первом прохождении и экран «Как играть». Аудит лимитов: docs/BALANCE_AUDIT.md. Ручная балансировка впереди.
