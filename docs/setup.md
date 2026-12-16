# Beauty CRM — структура проекта и запуск

Проект: веб-приложение для бьюти-салона. Первый модуль — онлайн-запись клиентов и статистика конверсии. Подробный план разработки — в `docs/plans/2026-12-16-beauty-salon-crm.md`.

## Структура

- `frontend/` — Next.js (App Router, TypeScript), Tailwind CSS, shadcn/ui.
- `backend/` — NestJS (TypeScript), Prisma 7, PostgreSQL.
- `docs/` — документация и планы.
- `docker-compose.yml` — PostgreSQL 16 для локальной разработки.

## Требования

- Node.js 20+ (проверено на Node.js 26).
- Docker и Docker Compose.

## Переменные окружения

Файл `backend/.env` (не коммитится):

```dotenv
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/beauty_crm?schema=public"
PORT=3001
JWT_SECRET=change-me-to-a-random-string-at-least-16-chars
JWT_ACCESS_TTL_SECONDS=900
JWT_REFRESH_TTL_SECONDS=2592000
```

## Запуск

1. Поднять PostgreSQL:

   ```bash
   docker compose up -d
   ```

2. Установить зависимости и сгенерировать Prisma Client:

   ```bash
   cd backend
   npm install
   npx prisma generate
   ```

3. Запустить backend (порт 3001):

   ```bash
   cd backend
   npm run start:dev
   ```

4. Запустить frontend (порт 3000):

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Prisma 7

- Схема: `backend/prisma/schema.prisma`.
- Конфигурация CLI: `backend/prisma7.config.ts` (читает `DATABASE_URL` из `backend/.env`).
- Генератор `prisma-client` пишет клиент в `backend/src/generated/prisma`.
- Подключение в NestJS: `backend/src/prisma/prisma.service.ts` через драйвер-адаптер `@prisma/adapter-pg`.

Основные команды в `backend/`:

```bash
npx prisma validate
npx prisma generate
npx prisma migrate dev
npx prisma studio
```

## Проверки

```bash
cd frontend && npm run lint && npm run build
cd backend && npm run lint && npm run build && npm test
```
