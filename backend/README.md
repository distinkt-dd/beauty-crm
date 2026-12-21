# Backend Beauty CRM

NestJS 12 + Prisma 7 + PostgreSQL 16. REST API для кабинета салона/мастера, публичной записи, клиентов и аналитики.

## Запуск

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run start:dev      # http://localhost:3001
```

Переменные окружения — см. `.env.example` (`DATABASE_URL`, `PORT`, `JWT_SECRET`, TTL токенов). `JWT_SECRET` обязателен (≥16 символов). Демо-данные: `npm run prisma:seed` (удаляет все данные).

## Скрипты

| Команда | Назначение |
|---|---|
| `npm run start:dev` | Запуск в watch-режиме. |
| `npm run build` | Сборка NestJS в `dist/`. |
| `npm run start:prod` | Запуск `dist/main`. |
| `npm run lint` | `oxlint --type-aware src/ test/`. |
| `npm test` | Vitest unit-тесты. |
| `npm run test:e2e` | E2E-каркас `test/app.e2e-spec.ts`. |
| `npm run prisma:generate` | Генерация Prisma Client в `src/generated/prisma`. |
| `npm run prisma:migrate` | `prisma migrate dev`. |
| `npm run prisma:seed` | Сброс + демо-данные (`prisma/seed.ts`). |
| `npm run prisma:studio` | Prisma Studio. |

## Структура

- `prisma/schema.prisma`, `prisma/migrations/`, `prisma/seed.ts` — модель данных и миграции.
- `src/modules/auth`, `token` — регистрация, вход, refresh-ротация, JWT cookies.
- `src/modules/profile`, `salons`, `modules` — профиль, онбординг, салон, мастера, приглашения, модули.
- `src/modules/services`, `uploads` — услуги и загрузка изображений (WebP через sharp).
- `src/modules/bookings` — окна/лимиты, записи владельца/мастера, публичные эндпоинты, защита слота и прошедшего времени.
- `src/modules/clients` — агрегированная клиентская база, карточки, заметки.
- `src/modules/analytics` — расчёт статистики и конверсии.
- `src/common/` — CORS, env, CSRF guard, фильтр ошибок, общие типы.

Подробности: [`../docs/architecture.md`](../docs/architecture.md), [`../docs/api.md`](../docs/api.md), [`../docs/setup.md`](../docs/setup.md), [`../docs/runbook.md`](../docs/runbook.md).
