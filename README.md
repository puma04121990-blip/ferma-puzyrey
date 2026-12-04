# Ферма Пузырей 2.0 — рабочая ветка
Новая версия Bubble Shooter. Это технический прототип, не production.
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
Выход сборки build-v2/ (не build/); main и legacy-v1 не менять. CI проверяет код и сохраняет preview/lockfile в артефактах, не публикует сайт. Не запускать workflow_dispatch старого Pages на этой ветке. Тестовый экран: двадцать уровней в двух зонах, цели очистки, сбора овощей, разрушения льда/ящиков и спасения цыплят, стрельба мышью/пальцем, рикошет, прицел, обмен, пауза, победа/поражение, лопата, тыква-бомба и радуга (по одному тестовому заряду на попытку). Первая оригинальная векторная графика (SVG), локальное сохранение кампании и наград. Не финальное оформление. Главная, карта, три здания по три стадии, выращивание кукурузы и выбор скина доступны в alpha. Клавиатура: стрелки и пробел, если фокус не на кнопке.
Ссылки на официальные версии: https://phaser.io/download/release/v3.90.0 ; https://vite.dev/releases ; https://v7.vite.dev/guide/migration ; https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-9.html .
## Прежняя версия (историческая справка)
Существующие адреса и инструкции ниже относятся к версии 1.1, а не к новому прототипу.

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

## VK Hosting (альтернатива, не обязателен)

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
