# Архитектура Beauty CRM

Актуально на 2026-12-21. Документ описывает фактическую реализацию в репозитории, а не первоначальный план.

## 1. Общая схема

```text
Браузер клиента (публичная страница /booking/[slug])
        │
        ▼
Next.js 16 (App Router, React 19) ── REST/JSON ──► NestJS 12 API (порт 3001)
        │                                                │
        │ публичные страницы, кабинет, SSR, proxy.ts     ├─ auth / token
        │                                                ├─ profile / salons / modules
        │                                                ├─ services / uploads
        │                                                ├─ bookings / clients
        │                                                └─ analytics
        │                                                        │
        └────────────────────────── PostgreSQL 16 ◄──────────────┘
                                     Prisma 7 (@prisma/adapter-pg)
```

- **Frontend:** `frontend/` — Next.js 16.5.2 (App Router), React 19.3.1, TypeScript strict, Tailwind CSS 4.3, shadcn/ui на `@base-ui/react`, Zod 4, Recharts, `react-day-picker`, `qrcode.react`.
- **Backend:** `backend/` — NestJS 12, TypeScript, Prisma 7.10.1 + `@prisma/adapter-pg`, PostgreSQL 16, `class-validator`/`class-transformer`, `argon2`, `sharp`, JWT (`@nestjs/jwt`, `passport-jwt`), Vitest + oxlint.
- **Инфраструктура:** `docker-compose.yml` поднимает только PostgreSQL 16. API и web запускаются локально Node.js.

## 2. Backend: модули

Каталог `backend/src/`:

| Путь | Назначение |
|---|---|
| `app.module.ts` | Подключает все доменные модули, глобальный `CsrfGuard` и `AllExceptionsFilter`. |
| `common/config/cors.ts` | CORS: разрешённые origins `localhost:3000/5173/8080`, credentials, заголовок `X-CSRF-Protection`. |
| `common/config/env.ts` | Валидация `JWT_SECRET` (≥16 символов), TTL access/refresh, `NODE_ENV`. |
| `common/guards/csrf.guard.ts` | Для небезопасных методов с cookie/Origin требует разрешённый `Origin` и `X-CSRF-Protection: 1`. |
| `common/filters/all-exceptions.filter.ts` | Единый формат ошибок API. |
| `common/types/` | Общие TypeScript-типы ответов (`booking`, `public-booking`, `client`, `analytics`, `profile`, `salon`, `service`, `module`, `user`). |
| `common/utils/salon-slug.ts` | Генерация slug салона из названия + стабильного суффикса пользователя. |
| `prisma/` | `PrismaModule`/`PrismaService`, подключение через `@prisma/adapter-pg`. |
| `modules/auth` | Регистрация, вход, refresh-ротация, logout, `GET /auth/me`; JWT-стратегия читает access-cookie или Bearer. |
| `modules/token` | Генерация/проверка access и refresh JWT, SHA-256 хеш refresh-токена. |
| `modules/profile` | Профиль пользователя, онбординг (владелец/мастер), аватар, витрина фото, заявки на вступление, старые in-app приглашения, публичный просмотр/принятие приглашения по токену. |
| `modules/salons` | Текущий салон, название (владелец), заявки мастеров (approve/reject), приглашения по email с токеном, список/редактирование/удаление мастеров. |
| `modules/modules` | Каталог модулей, подключение/отключение модуля салона (только владелец), дерево `parentId`. |
| `modules/services` | CRUD услуг и фото услуг (только владелец), цены в рублях целым числом. |
| `modules/bookings` | Окна записи, лимиты окон, шаг записи, записи владельца/мастера, публичные эндпоинты записи и расписания, защита слота и прошедшего времени. |
| `modules/clients` | Агрегированная клиентская база по телефону, карточка клиента, история записей, заметки (`client_notes`). |
| `modules/analytics` | Расчёт статистики и конверсии по записям/окнам за период; фильтрация по мастеру и роли. |
| `modules/uploads` | Загрузка изображений через `memoryStorage` + `sharp`: проверка MIME/формата/размера, поворот, сжатие в WebP, сохранение в `backend/uploads/<folder>`, удаление файлов. |

### 2.1. Аутентификация и безопасность

- Пароли хранятся как argon2-хеши. При входе используется dummy-hash для выравнивания времени ответа при несуществующем email.
- `POST /auth/login` устанавливает httpOnly cookies `access_token` и `refresh_token` (`sameSite: strict`, `secure` при `NODE_ENV=production`, путь `/`).
- Access JWT содержит `sub`, `email`, `type: 'access'`; refresh JWT — `type: 'refresh'` и `jti`. Refresh-токены хранятся в БД (`refresh_tokens`) как SHA-256 хеш, ротируются при `POST /auth/refresh`, старый помечается revoked.
- `frontend/src/proxy.ts` (middleware Next.js) защищает `/dashboard/*` и `/onboarding`, проверяет срок access-токена и при необходимости обновляет пару через `API_URL`/`NEXT_PUBLIC_API_URL`, перенаправляет на `/login?next=...`.
- `CsrfGuard` глобальный: для POST/PATCH/DELETE с cookie требуется `Origin` из allowlist и заголовок `X-CSRF-Protection: 1` (frontend API-клиент добавляет его автоматически).
- Роли: `OWNER` и `MASTER` в `salon_memberships`; у пользователя одна основная membership в текущей реализации (выборки идут по первой по `createdAt`). Все запросы к салону фильтруются по `salonId`; мастер дополнительно ограничен `masterId = membership.id` в записях, клиентах, окнах и аналитике.

### 2.2. Модель данных (Prisma)

Файл: `backend/prisma/schema.prisma`. Миграции: `backend/prisma/migrations/` (11 миграций, последняя `20261221150000_p1_improvements`).

| Модель | Ключевые поля | Назначение |
|---|---|---|
| `User` | `id`, `email` unique, `phone` unique, `password`, `name?`, `role?`, `avatarUrl?` | Пользователь системы (владелец/мастер). |
| `Salon` | `id`, `name`, `slug` unique, `min/maxBookingWindowsPerMonth`, `bookingStepMinutes` | Тенант-салон и глобальные настройки окон/шага. |
| `SalonMembership` | `salonId`, `userId`, `role`, override min/max окон | Членство пользователя в салоне; для мастера id membership используется как `masterId` в записях/окнах. |
| `Module` / `SalonModule` | каталог `id`, `title`, `status`, `features[]`; подключение салона с `parentId` | Модульность; `booking` — `AVAILABLE`, остальные (`notifications`, `ai-admin`, `reviews`, `payments`, `calendar`) — `IN_DEVELOPMENT`. |
| `SalonJoinRequest` | `salonId`, `userId`, `status` (`PENDING/APPROVED/REJECTED/CANCELLED`) | Заявка мастера на вступление в салон. |
| `SalonInvitation` | `salonId`, `email`, `token` unique, `status` (`PENDING/ACCEPTED/DECLINED`) | Приглашение мастера по ссылке `/invite/<token>`. |
| `Service` / `ServicePhoto` | `salonId`, `name`, `description?`, `price` (Int), фото `url` | Услуги салона; до 3 фото на услугу. |
| `ShowcasePhoto` | `userId`, `url` | Витрина работ мастера; до 13 фото. |
| `BookingWindow` | `salonId`, `masterId`, `date` (YYYY-MM-DD), `startTime`, `endTime` (HH:mm), unique `[masterId,date,startTime]` | Рабочие окна мастера, из которых строятся слоты. |
| `Booking` | `salonId`, клиент, `serviceId?` (SetNull), денормализованные `serviceName/servicePrice`, `masterId?` (SetNull), `masterName`, `date`, `startTime`, `wishes?`, `status` | Запись клиента. Частичный уникальный индекс `bookings_active_master_slot_key` запрещает две активные записи одного мастера на одну дату/время (статусы `CREATED/CONFIRMED/COMPLETED`; `CANCELLED/NO_SHOW` не блокируют). |
| `ClientNote` | `salonId`, `clientPhone`, `notes?`, unique `[salonId,clientPhone]` | Заметка о клиенте в карточке. |
| `RefreshToken` | `id`, `userId`, `tokenHash`, `expiresAt`, `revokedAt?` | Ротируемые refresh-сессии. |

Статусы записи (`BookingStatus`): `CREATED`, `CONFIRMED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`.

### 2.3. Окна записи и слоты

- Мастер (свои) или владелец (любого мастера) создаёт окно на дату/время. Проверки: валидная дата, `endTime > startTime`, кратность `startTime` и `endTime` шагу салона (`bookingStepMinutes`, 5–240), окно не в прошлом, нет пересечения с другим окном мастера, не превышен максимум окон в месяц.
- Лимиты: глобальные `min/maxBookingWindowsPerMonth` салона и индивидуальные override в `SalonMembership`. При удалении окна нельзя нарушить минимум месяца; при создании — максимум.
- Слоты не хранятся отдельно: публичная страница получает окна и активные записи, а frontend разворачивает интервалы окна с шагом салона; занятые слоты вычисляются по активным записям.
- «Просроченность» определяется по локальному времени сервера (`isDateTimeInPast`): нельзя создать окно/запись или перенести запись на дату/время в прошлом. UI также скрывает прошедшие слоты и блокирует прошедшие даты в календаре окон.
- При гонке двух запросов на слот БД возвращает `P2002`, сервис маппит в `409 Conflict` с сообщением «У мастера уже есть запись на это время!».

### 2.4. Записи и права

- Владелец: создаёт/редактирует любую запись, меняет любые поля и статус, переносит/отменяет, отмечает неявку, видит все записи.
- Мастер: видит только записи, где `masterId = membership.id`; может перевести `CREATED → CONFIRMED`, `CANCELLED`, `NO_SHOW`, перенести дату/время (в пределах своих окон, без прошедшего времени); не может менять контакты/услугу/мастера и ставить `COMPLETED` (это делает владелец через редактирование).
- Публичный клиент: создаёт запись по slug салона и сразу получает код для этой записи. Просмотр, перенос и отмена требуют секрет из кода в заголовке `Authorization: Bearer <secret>`; код действует 7 дней, в БД хранится только его хеш. Телефон не даёт доступ к записи. Публичный ответ не содержит контактов или пожеланий клиента. Создание, просмотр и изменения ограничены по IP, создание дополнительно ограничено по телефону; локальный лимитер рассчитан на один процесс API.
- Валидные форматы: `date = YYYY-MM-DD`, `startTime/endTime = HH:mm`, телефон нормализуется к `+7XXXXXXXXXX`.
- `GET /public/salons/:slug/schedule` отдаёт `stepMinutes`, все окна и активные слоты (без персональных данных клиентов).

### 2.5. Клиенты

Отдельной таблицы `clients` нет: клиентская база агрегируется из записей по нормализованному `clientPhone` в пределах салона. В списке показываются клиенты с активными записями (не `CANCELLED/NO_SHOW`), для мастера — только по его записям. Карточка содержит визиты, сумму, первого/последнего мастера, историю записей, заметку (`ClientNote`), а для владельца — кнопку повторной записи через форму создания записи с предзаполненными контактами.

### 2.6. Аналитика

`GET /salons/current/analytics?period=7d|30d|90d|365d|all&masterId=...`:

- Владелец видит весь салон или выбранного мастера; мастер принудительно ограничен своим `masterId` (попытка запросить чужого — `403`).
- Периоды: `7d`, `30d`, `90d`, `365d` (границы по локальной дате), `all` (от минимальной даты записей/окон до максимальной + сегодня).
- Сводка: всего записей, активные (`CREATED`/`CONFIRMED`), завершённые, отменённые, неявки, выручка и средний чек по `COMPLETED` с ценой > 0, `completionRate = completed / total`, `cancellationRate = (cancelled + no_show) / total`, `noShowRate = no_show / total`.
- Воронка: создано → подтверждено (`CONFIRMED` или `COMPLETED`) → завершено (`COMPLETED`), конверсии от предыдущего и от старта.
- Клиенты: уникальные, новые/вернувшиеся (первый визит в периоде), повторные (≥2 визита в периоде), средние визиты/выручка на клиента, топ-5 клиентов.
- Нагрузка: окна, минуты окон, доступные слоты (длина окна / шаг), занятые слоты (активные записи), `utilizationRate`; разбивка по мастерам и услугам, серии по дням/месяцам, распределение по часам и дням недели.
- Важно: выручка/чек считаются только по `COMPLETED`; отмены/неявки не считаются визитами; для расчёта нагрузки используются окна и записи в периоде.

### 2.7. Загрузки

- `POST /profile/avatar` (1 файл), `POST /profile/showcase` (до 13), `POST /salons/current/services/:serviceId/photos` (до 3).
- Допустимые MIME/форматы: JPEG, PNG, WebP, GIF, AVIF; максимум 7 МБ; `sharp` проверяет метаданные, поворачивает по EXIF и пережимает в WebP quality 90.
- Файлы лежат в `backend/uploads/{avatars|showcase|services}/<uuid>.webp` и раздаются NestJS статически по `/uploads/...`. Папка `backend/uploads/` не коммитится; `uploads/` в `.gitignore` заменён на `/uploads/` (корневой `uploads/`), чтобы модуль загрузок не игнорировался.

### 2.8. Модули

- Каталог сидируется миграцией `20261217103425_add_module_catalog`: `booking` (`AVAILABLE`) и 5 модулей в разработке (`notifications`, `ai-admin`, `reviews`, `payments`, `calendar`).
- Владелец может подключать/отключать только `AVAILABLE`-модули (сейчас только `booking`), в том числе с родительским модулем; отключение переподвешивает дочерние модули к родителю удаляемого.
- От подключения `booking` зависит видимость раздела «Записи» в навигации; при отключении журнал и окна скрываются, но данные остаются в БД.
- Доменные события (outbox/webhooks) пока не реализованы — это задел на MVP-доработки.

## 3. Frontend: структура

- `frontend/src/app/` — маршруты App Router:
  - `/` — лендинг;
  - `/(auth)/login`, `/(auth)/register` — вход/регистрация;
  - `/onboarding` — настройка профиля владельца/мастера, ожидание приглашения/заявки;
  - `/invite/[token]` — принятие/отклонение приглашения по ссылке;
  - `/booking/[slug]` — публичная онлайн-запись;
  - `/dashboard` — обзор, ссылка и QR публичной записи;
  - `/dashboard/bookings` — журнал записей + окна записи (вкладки);
  - `/dashboard/clients` — клиентская база и карточки;
  - `/dashboard/services` — услуги (владелец);
  - `/dashboard/masters` — мастера, приглашения, заявки (владелец);
  - `/dashboard/analytics` — статистика;
  - `/dashboard/modules` — модули (владелец);
  - `/dashboard/profile` — профиль, аватар, витрина, название салона;
  - `/showcase` — демонстрационная страница компонентов/UI.
- `frontend/src/proxy.ts` — middleware обновления/проверки сессии (Next.js 16).
- `frontend/src/lib/api/` — типизированный fetch-клиент: `credentials: include`, JSON, `X-CSRF-Protection`, Zod-валидация запросов/ответов, авто-refresh при 401, ошибки `ApiError`/`ApiValidationError`.
- Доменные `lib/`: `auth`, `profile`, `salons`, `services`, `bookings`, `public-booking`, `clients`, `analytics`, `modules`, `storage`.
- UI: `components/ui/` (shadcn/ui на Base UI), доменные компоненты в `components/<domain>/`, лендинг в `components/landing/`.

### 3.1. Сохранение состояний форм

В `frontend/src/lib/storage/local-storage-store.ts` реализованы:
- `createLocalStorageStore` — стор с подпиской, записью/очисткой;
- `buildStorageKey(...parts)` — префикс `beauty-crm:`;
- `parsePersistedRecord` — безопасное восстановление плоских черновиков;
- `usePersistentState(key, initialValue, { parse })` на `useSyncExternalStore` (без hydration mismatch) с `set`/`clear`.

Черновики сохраняются в `localStorage` и переживают перезагрузку/уход со страницы; ключи привязаны к салону или `userId:salonId`. При явной отмене/успешном сохранении черновик очищается.

Что сохраняется сейчас:
- публичная форма записи (имя, телефон, email, услуга, мастер, дата, время, месяц, пожелания);
- открытое окно переноса записи публичного клиента и его поля;
- форма создания/редактирования записи владельца и открытая цель диалога (создание/ID записи);
- форма переноса записи мастера и открытая цель;
- форма окна записи (выбранный мастер, месяц, дата, время начала/конца) и лимиты (глобальные поля, открытый диалог лимитов мастера);
- активная вкладка журнала/окон;
- быстрая запись из карточки клиента (черновик по телефону клиента).

## 4. Время и часовые пояса

- Даты и время хранятся строками `YYYY-MM-DD`/`HH:mm`; расчёт «прошло/не прошло» и аналитики использует локальное время процесса Node.js и браузера.
- Отдельной настройки часового пояса салона в модели нет; при деплое в другом TZ это нужно учесть (см. `docs/mvp-todo.md`).

## 5. Тестирование и проверки

- Backend: `npm run lint` (oxlint `--type-aware`), `npm run build` (nest build), `npm test` (Vitest, `*.spec.ts`, 12 файлов / 126 тестов на 2026-12-21). E2E-каркас `test/app.e2e-spec.ts` содержит только стандартную проверку `/` и не покрывает бизнес-сценарии.
- Frontend: `npx tsc --noEmit`, `npm run lint` (ESLint), `npm run build` (Next.js 16). Автотестов frontend/e2e нет.
- Ручные проверки API: описаны в `docs/runbook.md`.

## 6. Что пока не реализовано

Подробный список пробелов до MVP и приоритеты — в `docs/mvp-todo.md`. Ключевое: история статусов/аудит, длительность услуг и занятость интервала, привязка мастер-услуга, часовой пояс/исключения расписания, уведомления (решение), healthcheck/CI/Docker-образы, интеграционные/e2e тесты.
