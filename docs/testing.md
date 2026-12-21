# Тесты MVP

## Изолированная база

Интеграционные тесты используют PostgreSQL 16, настоящий API и реальные миграции. Не указывайте рабочую или демо-базу. URL принимается только для локального PostgreSQL с именем БД, оканчивающимся на `_test` или `_e2e`. Старые данные тестов не удаляются: каждый прогон создаёт новые сущности. Для чистого прогона используйте отдельный временный контейнер.

Пример для PowerShell, из корня проекта:

```powershell
docker run --rm --detach --name beauty-crm-e2e-isolated --publish 127.0.0.1:55436:5432 --env POSTGRES_USER=beauty_e2e --env POSTGRES_PASSWORD=beauty_e2e --env POSTGRES_DB=beauty_crm_e2e postgres:16-alpine
$env:E2E_DATABASE_URL = 'postgresql://beauty_e2e:beauty_e2e@127.0.0.1:55436/beauty_crm_e2e'
$env:DATABASE_URL = $env:E2E_DATABASE_URL

cd backend
npm ci
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npm test
npm run test:e2e
npm run build
cd ../frontend
npm ci
npx playwright install chromium
npm run test:e2e
```

Под Linux используйте `export E2E_DATABASE_URL=...` и `export DATABASE_URL="$E2E_DATABASE_URL"`. В Linux CI Chromium может требовать `npx playwright install --with-deps chromium`.

Backend E2E пропускается без `E2E_DATABASE_URL`; Playwright сообщит об ошибке конфигурации. Браузерный сценарий автоматически поднимает собранный API на порту 3911 и Next.js на порту 5173. Эти порты должны быть свободны, чужие процессы не переиспользуются. `E2E_CHROMIUM_CHANNEL=msedge` позволяет локально использовать установленный Edge.

После прогона можно остановить только тестовый контейнер: `docker stop beauty-crm-e2e-isolated`. Не запускайте демо-сид для тестов.
