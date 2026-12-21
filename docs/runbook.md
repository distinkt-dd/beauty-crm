# Runbook разработчика

Актуально на 2026-12-21. Рабочая директория проекта: `C:\scenaries\beauty-crm`, ветка `main`.

## 1. Локальный запуск

1. Проверить PostgreSQL:

   ```bash
   docker compose up -d
   docker compose ps
   ```

   По умолчанию compose пробрасывает `5432:5432`. Если контейнер уже запущен на другом порте (в текущем рабочем окружении встречается `5433`), проверьте `backend/.env` → `DATABASE_URL` и используйте фактический порт.

2. Backend:

   ```bash
   cd backend
   npm install
   npx prisma generate
   npx prisma migrate deploy   # применить существующие миграции
   npm run start:dev           # http://localhost:3001
   ```

   Для разового запуска собранного бэкенда: `npm run build`, затем `node dist/main.js` (или `npm run start:prod`).

3. Frontend:

   ```bash
   cd frontend
   npm install
   npm run dev                 # http://localhost:3000
   ```

4. Демо-данные (только для локальной разработки!):

   ```bash
   cd backend
   npm run prisma:seed
   ```

   **Важно:** `prisma:seed` вызывает полную очистку таблиц (`clearDemoData`) и пересоздаёт демо-салон. Все локальные данные будут удалены.

## 2. Демо-данные и доступы

После `npm run prisma:seed`:

| Роль | Данные |
|---|---|
| Владелец | `owner@beauty-crm.ru` / `Owner12345!` |
| Мастер (маникюр) | `nails@beauty-crm.ru` / `Master12345!` |
| Мастер (волосы) | `hair@beauty-crm.ru` / `Master12345!` |
| Демо-клиент | телефон `+79991234567` (Анна Смирнова), также есть Мария и Екатерина |
| Салон | `Aurora Beauty Studio`, slug `aurora` |
| Публичная запись | `http://localhost:3000/booking/aurora` |

Сид создаёт: 5 услуг, 2 мастеров, окна на 14 дней вперёд (кроме воскресений, 10:00–14:00 и 15:00–19:00), демо-записи во всех статусах (включая `NO_SHOW`), заметку о клиенте Анне, подключённый модуль `booking`.

## 3. Команды разработки

### Backend (`backend/`)

| Команда | Что делает |
|---|---|
| `npm run start:dev` | NestJS в watch-режиме, порт из `PORT` (`3001`). |
| `npm run build` | Сборка в `dist/`. |
| `npm run lint` | `oxlint --type-aware src/ test/`. |
| `npm test` | Vitest unit-тесты (`*.spec.ts`). На 2026-12-21: 12 файлов / 126 тестов. |
| `npm run test:e2e` | E2E-каркас (`test/app.e2e-spec.ts`, пока только проверка `/`). |
| `npm run prisma:generate` | Генерация Prisma Client в `src/generated/prisma`. |
| `npm run prisma:migrate` | `prisma migrate dev` (новая миграция по изменению схемы). |
| `npm run prisma:seed` | Полный сброс и заполнение демо-данными (`jiti prisma/seed.ts`). |
| `npm run prisma:studio` | Prisma Studio. |

### Frontend (`frontend/`)

| Команда | Что делает |
|---|---|
| `npm run dev` | Next.js dev-сервер (Turbopack), порт `3000`. |
| `npm run build` | Production-сборка Next.js 16. |
| `npm run start` | Запуск production-сборки. |
| `npm run lint` | ESLint. |
| `npx tsc --noEmit` | Проверка типов TypeScript. |

Примечание: Next.js 16 использует `frontend/src/proxy.ts` (аналог middleware). При правках роутинга/аутентификации сверяйтесь с локальной документацией `frontend/node_modules/next/dist/docs/`.

## 4. Проверки перед коммитом / релизом

```bash
cd backend && npm run lint && npm run build && npm test
cd ../frontend && npx tsc --noEmit && npm run lint && npm run build
```

Также полезно проверить API вручную (PowerShell/curl с `Origin: http://localhost:3000` и `X-CSRF-Protection: 1` для небезопасных методов).

## 5. Ручные сценарии дымовой проверки

1. **Публичная запись:** открыть `http://localhost:3000/booking/aurora`, выбрать услугу/мастера/дату/время, заполнить имя и телефон, отправить. Проверить, что запись появилась в `/dashboard/bookings` (владелец), а клиенту показан код доступа. Скопировать код, обновить страницу, ввести его в «Управление записью» и проверить просмотр и перенос/отмену. API должен возвращать `404` без кода и не раскрывать имя, телефон, email или пожелания клиента при просмотре записи.
2. **Прошедшее время:** убедиться, что прошедшие слоты/даты недоступны в UI, а `POST /public/salons/aurora/bookings` и `POST /salons/current/booking-windows` на прошедшие дату/время возвращают `400`.
3. **Гонка слота:** два одновременных `POST /public/salons/aurora/bookings` на один слот мастера → один `201`, второй `409` («У мастера уже есть запись на это время!»).
4. **Права мастера:** войти `nails@beauty-crm.ru`; в журнале видны только записи мастера; доступны «Подтвердить», «Перенести», «Отменить», «Неявка»; редактирование контактов/услуги/статуса `COMPLETED` через API запрещено (`403`).
5. **Окна и лимиты:** владелец/мастер добавляет окно (кратность шагу, не в прошлом), проверяет пересечение (`409`), максимум/минимум окон в месяц, индивидуальные override мастера.
6. **Приглашение мастера:** владелец в `/dashboard/masters` создаёт приглашение по email, копирует ссылку `/invite/<token>`, мастер открывает ссылку, входит/регистрируется под этим email и принимает приглашение — появляется в салоне.
7. **Клиенты:** в `/dashboard/clients` открыть карточку клиента, сохранить заметку, проверить историю и кнопку «Новая запись» (владелец).
8. **Аналитика:** открыть `/dashboard/analytics`, сменить период/мастера; мастер видит только свои показатели.
9. **Черновики форм:** заполнить публичную форму/форму записи/форму окна/перенос, перезагрузить страницу — черновики сохраняют введённые значения. Для публичного переноса сначала повторно ввести код доступа и открыть форму: сам код не сохраняется автоматически. После явной отмены/сохранения черновик очищается.

## 6. Частые проблемы

| Симптом | Причина / решение |
|---|---|
| `PrismaClientInitializationError` / нет подключения к БД | Проверить, что контейнер PostgreSQL запущен, и порт/пароль в `backend/.env` (`DATABASE_URL`) совпадает с проброшенным портом. |
| Ошибка `JWT_SECRET is required...` | В `backend/.env` нет `JWT_SECRET` или он короче 16 символов. |
| `403` на POST/PATCH/DELETE из браузера или скрипта | Нет `Origin` из allowlist (`localhost:3000/5173/8080`) или заголовка `X-CSRF-Protection: 1`. |
| `401` / редирект на `/login` после истечения access | Проверить refresh-cookie и `API_URL`/`NEXT_PUBLIC_API_URL` в Next.js; `proxy.ts` должен достучаться до `/auth/refresh`. |
| Картинки `/uploads/...` не открываются | Файл не создан/удалён; проверить `backend/uploads/` и что API запущен из `backend/` (статическая раздача идёт из `process.cwd()/uploads`). |
| Демо-данные пропали | Был запущен `prisma:seed` или очищена БД; пересоздать сид или миграции. |
| Форма не восстанавливается после перезагрузки | Проверить `localStorage` в DevTools (ключи `beauty-crm:*`); возможно, форма была явно закрыта/сохранена (черновик очищен) или открыта в другом браузере/приватном режиме. |
| Next.js ругается на `proxy.ts` / маршруты | Смотреть `frontend/AGENTS.md` и локальную документацию Next.js 16 в `frontend/node_modules/next/dist/docs/`. |
| Порт 3000/3001/5433 занят | Найти процесс (`Get-NetTCPConnection -LocalPort <port> -State Listen`) и остановить/сменить порт; для API — `PORT` в `.env`. |
| `prisma migrate dev` не запускается | Проверить `backend/prisma7.config.ts` и `DATABASE_URL`; для применения готовых миграций использовать `npx prisma migrate deploy`. |

## 7. Где смотреть состояние проекта

- План и журнал: `docs/plans/2026-12-16-beauty-salon-crm.md`.
- Архитектура: `docs/architecture.md`.
- API: `docs/api.md`.
- Решения: `docs/decisions.md`.
- MVP-бэклог: `docs/mvp-todo.md`.
- Развёртывание: `docs/deploy.md`.
