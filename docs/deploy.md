# Развёртывание и эксплуатация

Актуально на 2026-12-21. Статус: **приложение готово к локальному запуску, но production-развёртывание требует доработок** (см. раздел «Что нужно для production» и `docs/mvp-todo.md`).

## 1. Что есть сейчас

- `docker-compose.yml` поднимает только PostgreSQL 16 (`beauty-crm-postgres`, volume `beauty-crm-postgres-data`, порт `5432:5432`).
- `backend/` собирается в `dist/` (`npm run build`), запускается `node dist/main.js` или `npm run start:prod`; слушает `PORT` (по умолчанию `3001`).
- `frontend/` собирается `npm run build`, запускается `npm run start`; по умолчанию порт `3000`.
- Загруженные файлы пишутся в `backend/uploads/` (локальная ФС) и раздаются NestJS по `/uploads/...`.
- Dockerfile для API/web, CI, healthcheck и reverse-proxy в репозитории пока отсутствуют.

## 2. Переменные окружения

### Backend (`backend/.env`, пример — `backend/.env.example`)

| Переменная | Назначение | Значение по умолчанию / примечание |
|---|---|---|
| `DATABASE_URL` | Строка подключения PostgreSQL для Prisma и API | `postgresql://postgres:postgres@localhost:5432/beauty_crm?schema=public` в примере; в текущем локальном окружении может использоваться порт `5433` — смотрите фактический `backend/.env` и проброс порта контейнера. |
| `PORT` | Порт API | `3001`. |
| `JWT_SECRET` | Секрет подписи JWT | Обязателен, минимум 16 символов; в production — случайная длинная строка из секрет-хранилища. |
| `JWT_ACCESS_TTL_SECONDS` | Время жизни access-токена | `86400` в `.env.example`, fallback кода — `86400`; для production рекомендуется меньше (например, 900). |
| `JWT_REFRESH_TTL_SECONDS` | Время жизни refresh-токена | `7776000` (90 дней) в `.env.example`; fallback кода — `7776000`. |
| `NODE_ENV` | Режим | `production` включает `secure` cookies и влияет на поведение окружения. |

### Frontend

| Переменная | Назначение | Примечание |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Базовый URL API для браузера | Локально `http://localhost:3001` (fallback в `frontend/src/lib/api/client.ts`). Должен быть доступен из браузера пользователя. |
| `API_URL` | URL API для серверных запросов Next.js (SSR, `proxy.ts`, страницы) | Если не задан, используется `NEXT_PUBLIC_API_URL` или `http://localhost:3001`. В Docker/проде обычно внутренний адрес API. |

Telegram/email/SMS/платёжные ключи не используются — интеграций пока нет.

## 3. Production-сборка и запуск (ручной вариант)

```bash
# 1. База данных
docker compose up -d

# 2. Backend
cd backend
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
NODE_ENV=production npm run start:prod

# 3. Frontend
cd ../frontend
npm ci
npm run build
npm run start
```

Примечания:
- `prisma migrate deploy` применяет миграции без генерации новых; `prisma:seed` в production не запускать (сид **удаляет все данные** и создаёт демо-салон).
- Для запуска backend из `dist/` убедитесь, что `DATABASE_URL`/`JWT_SECRET` доступны процессу (файл `.env` в `backend/` или переменные окружения).
- Next.js standalone/Docker-образ не настроен; при контейнеризации нужен Dockerfile для `frontend` и `backend`.

## 4. Что нужно для production

1. **CORS и CSRF origins.** Сейчас `backend/src/common/config/cors.ts` содержит только `http://localhost:3000`, `http://localhost:5173`, `http://localhost:8080`. Нужна конфигурация реального домена(ов) через env; иначе браузерные запросы и refresh в `proxy.ts` будут отклонены `CsrfGuard`.
2. **HTTPS и cookies.** При `NODE_ENV=production` cookies получают `secure: true`; без HTTPS вход работать не будет. Обычно TLS терминируется на reverse proxy (Nginx/Traefik/Caddy) с пробросом на Next.js и NestJS.
3. **Хранилище загрузок.** `backend/uploads/` должен лежать на постоянном volume или в объектном хранилище (S3/MinIO); иначе файлы пропадут при пересоздании контейнера. Нужна и раздача `/uploads/` (NestJS static или CDN/reverse proxy).
4. **Секреты.** `JWT_SECRET` только из секрет-хранилища; не коммитить `.env`. Для production уменьшить TTL access-токена и настроить ротацию refresh.
5. **Health/readiness.** Сейчас `GET /` возвращает `Hello World!`; нужен `/health` (процесс) и `/ready` (проверка БД/миграций) для оркестратора/балансировщика.
6. **Ограничения трафика.** Нет rate limiting на `/auth/login`, `/auth/register`, публичный поиск записей по телефону и создание записей; нужно добавить на уровне API/reverse proxy.
7. **Логи и мониторинг.** Нет структурированных логов с `requestId`/`salonId`, метрик и алертов; ошибки логируются стандартным Nest logger.
8. **Резервные копии и миграции.** Настроить регулярный `pg_dump`/PITR, проверять восстановление; миграции применять через `prisma migrate deploy` в контролируемом релизном шаге.
9. **Процессы.** Запуск через systemd/PM2/контейнерный оркестратор с автоперезапуском; отдельные окружения/staging.
10. **Домены и публичные ссылки.** Публичная запись строится от origin frontend (`/booking/<slug>`), QR и ссылка в дашборде используют `window.location.origin`; при смене домена ссылки и QR нужно обновить/проверить.

## 5. Откат

- Код: вернуть предыдущий релиз/образ и перезапустить процессы.
- БД: перед релизом — резервная копия; откат миграций Prisma вручную по SQL (Prisma не хранит автоматический down), при критической ошибке — восстановление из бэкапа.
- Загрузки: синхронизировать/бэкапить volume `backend/uploads/` (или бакет) вместе с БД.

## 6. Чек-лист перед пилотом

- [ ] Production CORS/CSRF origins и HTTPS настроены, cookies работают.
- [ ] `prisma migrate deploy` применён к чистой/пилотной БД.
- [ ] `JWT_SECRET` и TTL заданы через секреты.
- [ ] Постоянное хранилище загрузок и бэкапы БД/файлов.
- [ ] Health/readiness и базовый мониторинг/логи.
- [ ] Rate limiting на auth и публичных эндпоинтах.
- [ ] Демо-сид не запускается на production-БД.
- [ ] Пройдены ручные сценарии из `docs/runbook.md` и проверки сборки/тестов.
