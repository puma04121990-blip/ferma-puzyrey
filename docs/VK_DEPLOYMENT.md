# VK Hosting — автоматический DEV-деплой v2

## Архитектура
Исходники и документация остаются в GitHub. remake-v2 — рабочая ветка; GitHub Actions запускает typecheck, unit, build и Chromium. Только после успеха deploy-vk-dev скачивает remake-v2-preview из того же workflow run и отправляет его на VK Hosting через официальный @vkontakte/vk-miniapps-deploy@1.0.4.

main и legacy-v1 не изменять. Существующий GitHub Pages workflow публикует только старый build/ из main; v2 в build-v2/ туда не отправляется.

## Жёсткая изоляция DEV
vk-hosting-config.json:
- app_id: 54692985
- static_path: build-v2
- update_dev: true
- update_prod: false
- endpoints: mobile, mvk, web -> index.html
- noprompt: true (неинтерактивный CI)

Workflow задаёт MINI_APPS_ENVIRONMENT=dev, MINI_APPS_ACCESS_TOKEN из GitHub Secret и CI_URLS=true. Официальная реализация CLI отображает dev как отдельный environment bit и передаёт update_dev / update_prod в запрос хостинга. Workflow дополнительно проверяет, что update_prod строго false и update_dev строго true до запуска тестов.

CI запускается на push в remake-v2 и pull_request для тестирования. Деплой job выполняется только для push на refs/heads/remake-v2, после needs: checks. PR никогда не получает VK secret. При отсутствии секрета job выдаёт warning и пропускает deploy. После добавления секрета владелец может открыть последний успешный run в Actions и выбрать Re-run all jobs: повторно запустятся проверки и dev-деплой с уже доступным secret. Любой следующий push в remake-v2 также запускает деплой автоматически.

## Однократная настройка секрета владельцем
1. В VK Developer Portal открыть приложение 54692985 -> «Разработка» -> «Ключи доступа». Нужен service token самого приложения (официальный README CLI разрешает user token или service token deployable application). Не брать секреты из чужого/другого приложения.
2. Не отправлять токен в чат, issue, commit, config или скриншот.
3. В GitHub открыть puma04121990-blip/ferma-puzyrey -> Settings -> Secrets and variables -> Actions -> New repository secret.
4. Name: VK_MINI_APPS_ACCESS_TOKEN; Secret: service token приложения 54692985. Save.
5. Если секрет уже существует, обновить его, не создавать второй с похожим именем.
6. В Actions открыть последний workflow Remake v2 checks и нажать Re-run jobs только если он завершился; иначе выполнить Run workflow с branch remake-v2. При следующем push деплой также выполнится автоматически.
GitHub connector в текущем рабочем подключении не поддерживает чтение/запись secrets API, поэтому этот единственный шаг должен сделать владелец через GitHub UI. Никогда не вставлять токен в ChatGPT.

## Проверка после настройки
- CI зелёный, unit/typecheck/build/browser successful.
- Deploy job либо явно skipped due to missing secret, либо успешно закончен.
- В логах успешного деплоя искать URLs changed for dev / Deploy success; CI_URLS=true печатает ключи и адреса. Не публиковать URL до получения лога.
- Проверить DEV URL на HTTPS и открыть вручную; затем отдельно включить только соответствующий переключатель режима разработки для Web, Mobile или m.vk в кабинете. Не менять production URL.
- Проверить платформы в реальном VK, документы, Bridge, cloud saves, rewarded ads, ориентации, звук, ошибки консоли.
- Ошибки авторизации/деплоя: не вставлять токен в лог или чат. Обновить секрет через GitHub UI при необходимости.

## Production
Этот workflow не содержит production job. Не добавлять production, не выставлять update_prod=true, не запускать CLI вне данного workflow без отдельного разрешения владельца. Публичный релиз и изменение production URL — отдельное решение после реального QA и одобрения владельца.

## Официальные источники
- https://github.com/VKCOM/vk-miniapps-deploy — CLI, конфиг, MINI_APPS_ACCESS_TOKEN, MINI_APPS_ENVIRONMENT, update_dev / update_prod.
- https://github.com/VKCOM/vk-miniapps-deploy/blob/master/index.js — реализация разделения environment и update flags.

## D40.2 — проверенный ZIP вместо повторной упаковки
После добавления владельцем секрета повтор job 145616170463 (run 47500938133, attempt 2) дошёл до CLI, но VK API вернул 15: Access denied: invalid file. Причина пока не установлена; это не подтверждает неправильный токен. Для исключения различий упаковки используем официальный config bundleFile (см. https://github.com/VKCOM/vk-miniapps-deploy/blob/2d5715e5aeacc73f9f93aa87257c16b1b7749328/index.js): скачать remake-v2-release-candidate из того же run, проверить SHA-256 и ZIP CRC, извлечь build-v2 для проверки endpoints, отправить оригинальный проверенный ZIP без повторной упаковки. DEV-only, токен не менять, production не затрагивать. Если ошибка повторится, уточнить ограничения VK/доступ к хостингу; не включать debug с токеном в публичном CI.
