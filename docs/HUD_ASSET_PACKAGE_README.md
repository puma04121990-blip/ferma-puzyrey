# Импорт недостающих HUD-элементов

ZIP содержит 6 самостоятельных PNG с прозрачным фоном. Распаковывать вручную не нужно.

Загрузить файл с точным именем `ferma-puzyrey-hud-assets.zip` в папку `docs/` ветки `main` через Add file → Upload files → Commit changes.

GitHub Actions `.github/workflows/import-hud-assets.yml` сверит ZIP с `HUD_ASSET_PACKAGE_MANIFEST.json`, проверит список файлов, безопасные пути, длину, PNG signature, размеры, RGBA color type и SHA-256. После успешной проверки файлы будут помещены в `assets/`, создан коммит, а ZIP удалён из `docs/`.

Визуальное утверждение остаётся предварительным до интеграции в игровой экран.
