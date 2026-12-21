# Beauty CRM — структура проекта и запуск

Проект: веб-приложение (CRM) для бьюти-салона: онлайн-запись клиентов, окна мастеров, журнал записей, клиентская база, аналитика и модульный кабинет. Актуально на 2026-12-21.

## Документация

- `README.md` — краткий обзор и навигация.
- `docs/architecture.md` — архитектура, модули, модель данных, потоки, черновики форм.
- `docs/api.md` — REST API и правила доступа.
- `docs/decisions.md` — принятые решения (ADR-журнал).
- `docs/runbook.md` — локальный запуск, команды, дымовые сценарии, troubleshooting.
- `docs/deploy.md` — сборка, окружение, production-требования и откат.
- `docs/integrations.md` — модули и будущие интеграции.
- `docs/user-guide.md` — руководство владельца/мастера/клиента.
- `docs/mvp-todo.md` — что осталось до MVP.
- `docs/plans/2026-12-16-beauty-salon-crm.md` — исходный живой план и журнал прогресса.

## Структура

```text
beauty-crm/
├─ frontend/                 # Next.js 16 (App Router), React 19, Tailwind CSS 4, shadcn/ui
├─ backend/                  # NestJS 12, Prisma 7, PostgreSQL 16
│  ├─ prisma/                # schema.prisma, migrations/, seed.ts
│  ├─ src/modules/           # auth, token, profile, salons, modules, services, bookings, clients, analytics, uploads
│  └─ test/                  # e2e-каркас
├─ docs/                     # документация и планы
├─ docker-compose.yml        # PostgreSQL 16 для локальной разработки
└─ .gitignore
```

## Требования

- Node.js 20+ (проверено на Node.js 26).
- npm.
- Docker и Docker Compose (для PostgreSQL; можно использовать локальный PostgreSQL 16).

## Переменные окружения

### Backend (`backend/.env`, не коммитится; пример — `backend/.env.example`)

```dotenv
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/beauty_crm?schema=public"
PORT=3001
JWT_SECRET=change-me-to-a-random-string-at-least-16-chars
JWT_ACCESS_TTL_SECONDS=86400
JWT_REFRESH_TTL_SECONDS=7776000
```

- `JWT_SECRET` обязателен, минимум 16 символов (иначе приложение не стартует).
- `NODE_ENV=production` включает `secure` cookies (нужен HTTPS).
- В некоторых локальных окружениях контейнер PostgreSQL проброшен на порт `5433`; проверяйте фактический порт в `backend/.env` и `docker-compose.yml`/`docker ps`.

### Frontend

- `NEXT_PUBLIC_API_URL` — URL API для браузера (по умолчанию `http://localhost:3001`).
- `API_URL` — URL API для серверных запросов Next.js (SSR, `proxy.ts`); если не задан — используется `NEXT_PUBLIC_API_URL` или `http://localhost:3001`.

## Запуск

1. PostgreSQL:

   ```bash
   docker compose up -d
   docker compose ps
   ```

2. Backend:

   ```bash
   cd backend
   npm install
   npx prisma generate
   npx prisma migrate deploy
   npm run start:dev
   ```

   API: `http://localhost:3001`.

3. Frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Web: `http://localhost:3000`.

4. Демо-данные (локально; **удаляет все данные**):

   ```bash
   cd backend
   npm run prisma:seed
   ```

## Демо-доступы

- Владелец: `owner@beauty-crm.ru` / `Owner12345!`
- Мастер (маникюр): `nails@beauty-crm.ru` / `Master12345!`
- Мастер (волосы): `hair@beauty-crm.ru` / `Master12345!`
- Демо-клиент: телефон `+79991234567`
- Салон: `Aurora Beauty Studio`, slug `aurora`
- Публичная запись: `http://localhost:3000/booking/aurora`

## Prisma 7

- Схема: `backend/prisma/schema.prisma` (11 миграций в `backend/prisma/migrations/`).
- Конфигурация CLI: `backend/prisma7.config.ts` (читает `DATABASE_URL` из `backend/.env`).
- Генератор `prisma-client` пишет клиент в `backend/src/generated/prisma` (не коммитится).
- Подключение в NestJS: `backend/src/prisma/prisma.service.ts` через `@prisma/adapter-pg`.
- Сид: `backend/prisma/seed.ts` (запуск `npm run prisma:seed` через `jiti`).

Команды в `backend/`:

```bash
npx prisma validate
npx prisma generate
npx prisma migrate dev      # создать/применить миграцию при изменении схемы
npx prisma migrate deploy   # применить готовые миграции
npx prisma studio
npm run prisma:seed         # сброс + демо-данные (осторожно: удаляет данные)
```

## Проверки

```bash
cd backend
npm run lint
npm run build
npm test

cd ../frontend
npx tsc --noEmit
npm run lint
npm run build
```

На 2026-12-21: backend — 12 файлов / 126 тестов Vitest; frontend — tsc/eslint/next build без ошибок.
