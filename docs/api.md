# API Beauty CRM

Актуально на 2026-12-21. Базовый URL локально: `http://localhost:3001`. Формат: JSON. Даты `YYYY-MM-DD`, время `HH:mm`, телефон нормализуется к `+7XXXXXXXXXX`.

## 1. Общие правила

- Аутентификация в кабинете: httpOnly cookies `access_token` и `refresh_token` (выдаются `POST /auth/login` / `POST /auth/refresh`); также поддерживается `Authorization: Bearer <access_token>`.
- Для POST/PATCH/DELETE с cookie обязательны `Origin` из allowlist (`http://localhost:3000/5173/8080`) и заголовок `X-CSRF-Protection: 1`. CORS работает с `credentials: include`.
- Ошибки возвращаются в едином JSON-виде (`statusCode`, `error`, `message`, иногда массив сообщений валидации). Валидация DTO включена глобально (`whitelist: true`, `transform: true`).
- Все защищённые эндпоинты ниже требуют JWT (`JwtAuthGuard`), если не указано иное.
- Роли: `OWNER` — владелец салона, `MASTER` — мастер. Пользователь без профиля/салона получает `403/404` на салонных эндпоинтах.

## 2. Аутентификация

| Метод | Путь | Описание |
|---|---|---|
| POST | `/auth/register` | Регистрация: `email`, `phone`, `password` (8–32). Возвращает публичного пользователя без токенов; клиент затем вызывает login. |
| POST | `/auth/login` | `email`, `password`. Устанавливает cookies, возвращает `{ user }`. |
| POST | `/auth/refresh` | Читает `refresh_token` из cookie, ротирует refresh-токен, ставит новые cookies, возвращает `{ user }`. |
| POST | `/auth/logout` | Отзывает refresh-токен и очищает cookies. `204`. |
| GET | `/auth/me` | Текущий пользователь `{ id, email, phone, createdAt }`. |

## 3. Профиль и онбординг

| Метод | Путь | Описание |
|---|---|---|
| GET | `/profile` | Текущий профиль: пользователь, `isProfileCompleted`, `salon` (если есть), `joinRequest`, `invitations`, `showcasePhotos`. |
| POST | `/profile/setup` | Первичная настройка: `name`, `role`. Для `OWNER` нужен `salonName` (создаётся салон и slug). Для `MASTER`: `joinMode: REQUEST` + `salonId` (создаётся pending-заявка) или `joinMode: INVITATION` (ожидание приглашения). |
| PATCH | `/profile` | Обновить `name`. |
| POST | `/profile/avatar` | `multipart/form-data`, поле `file` — аватар (изображение, до 7 МБ). |
| DELETE | `/profile/avatar` | Удалить аватар. |
| POST | `/profile/showcase` | `multipart/form-data`, поле `file` — фото витрины (до 13 фото). |
| DELETE | `/profile/showcase/:photoId` | Удалить фото витрины. |
| POST | `/profile/join-request` | Мастер без салона отправляет заявку: `{ salonId }`. |
| DELETE | `/profile/join-request` | Отменить pending-заявки мастера. |
| POST | `/profile/invitations/:invitationId/accept` | Принять in-app приглашение (старый механизм, если приглашение видно в профиле). |
| POST | `/profile/invitations/:invitationId/decline` | Отклонить in-app приглашение. |

### 3.1. Приглашения по ссылке

| Метод | Путь | Описание |
|---|---|---|
| GET | `/invitations/:token` | Публичная информация о приглашении: `{ salonName, email, status }`. `404`, если токен не найден. |
| POST | `/invitations/:token/accept` | Требует JWT. Email вошедшего должен совпадать с email приглашения; принимает `{ name? }`, создаёт membership мастера, отменяет pending join-заявки. |
| POST | `/invitations/:token/decline` | Требует JWT и совпадения email; переводит приглашение в `DECLINED`. |

## 4. Салон, мастера, модули

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/salons/current` | любой член салона | Текущий салон и роль. |
| PATCH | `/salons/current` | OWNER | Изменить название салона: `{ name }`. |
| GET | `/salons/current/join-requests` | OWNER | Заявки мастеров на вступление. |
| POST | `/salons/current/join-requests/:requestId/approve` | OWNER | Одобрить заявку (создаёт membership мастера). `204`. |
| POST | `/salons/current/join-requests/:requestId/reject` | OWNER | Отклонить заявку. `204`. |
| GET | `/salons/current/invitations` | OWNER | Приглашения салона (включая `token` для ссылки). |
| POST | `/salons/current/invitations` | OWNER | Создать приглашение по `email` (генерируется уникальный `token`). |
| DELETE | `/salons/current/invitations/:invitationId` | OWNER | Отменить/удалить приглашение. `204`. |
| GET | `/salons/current/masters` | OWNER | Мастера салона. |
| PATCH | `/salons/current/masters/:masterId` | OWNER | Изменить `name`/`phone` мастера. |
| DELETE | `/salons/current/masters/:masterId` | OWNER | Удалить мастера из салона. `204`. |
| GET | `/modules` | публично | Каталог модулей (`booking` — AVAILABLE, остальные — IN_DEVELOPMENT). |
| GET | `/modules/salons/current` | любой член салона | Модули текущего салона. |
| GET | `/modules/salons/:salonId` | член салона | Модули салона. |
| POST | `/modules/salons/:salonId` | OWNER | Подключить модуль: `{ moduleId, parentModuleId? }`. Только `AVAILABLE`. |
| DELETE | `/modules/salons/:salonId/:moduleId` | OWNER | Отключить модуль. `204`. |

## 5. Услуги

Все эндпоинты только для `OWNER` своего салона.

| Метод | Путь | Описание |
|---|---|---|
| GET | `/salons/current/services` | Список услуг с фото. |
| POST | `/salons/current/services` | Создать: `{ name, description?, price }` (цена — целое число). |
| GET | `/salons/current/services/:serviceId` | Одна услуга. |
| PATCH | `/salons/current/services/:serviceId` | Обновить `name/description/price` (хотя бы одно поле). |
| DELETE | `/salons/current/services/:serviceId` | Удалить услугу и её фото. `204`. |
| POST | `/salons/current/services/:serviceId/photos` | `multipart/form-data`, поле `file`; до 3 фото. |
| DELETE | `/salons/current/services/:serviceId/photos/:photoId` | Удалить фото услуги. |

## 6. Записи, окна, лимиты

### 6.1. Кабинет (`/salons/current`)

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/salons/current/bookings` | OWNER/MASTER | Список записей: владелец — все, мастер — только свои. |
| POST | `/salons/current/bookings` | OWNER | Создать запись: `clientName`, `clientPhone`, `clientEmail?`, `serviceId`, `masterId`, `date`, `startTime`, `wishes?`, `status?`. Проверки: формат, не в прошлом, шаг, окно мастера, занятость слота. |
| PATCH | `/salons/current/bookings/:bookingId` | OWNER/MASTER | Изменить запись. Владелец — любые поля/статус. Мастер — только свою запись, только `date/startTime` (перенос в пределах своих окон, не в прошлом) и статусы `CONFIRMED`/`CANCELLED`/`NO_SHOW`. |
| GET | `/salons/current/booking-windows` | OWNER/MASTER | Окна записи; query `month=YYYY-MM`, `masterId` (мастеру чужие запрещены). |
| POST | `/salons/current/booking-windows` | OWNER/MASTER | Создать окно: `masterId?` (обязателен владельцу, мастеру — свой), `date`, `startTime`, `endTime`. Проверки: не в прошлом, шаг, максимум окон в месяц, пересечение окон. |
| DELETE | `/salons/current/booking-windows/:windowId` | OWNER/MASTER | Удалить своё (мастер) или любое (владелец) окно; нельзя нарушить минимум окон в месяц. `204`. |
| GET | `/salons/current/booking-window-limits` | OWNER/MASTER | Глобальные лимиты, шаг, список мастеров с эффективными/override лимитами. |
| PATCH | `/salons/current/booking-window-limits` | OWNER | Обновить глобальные `minWindowsPerMonth`, `maxWindowsPerMonth`, `bookingStepMinutes?` (5–240) с проверкой конфликтов override. |
| PATCH | `/salons/current/booking-window-limits/masters/:masterId` | OWNER | Обновить override мастера: `minWindowsPerMonth?`, `maxWindowsPerMonth?` (null сбрасывает override). |

### 6.2. Публичные эндпоинты (`/public/salons/:slug`)

Код действует 7 дней и открывает только свою запись в этом салоне. Не передавайте код в URL, логи или аналитику; не храните его в браузере автоматически. В ответах просмотра и изменения нет телефона, имени, почты или пожеланий клиента. Неверный или просроченный доступ возвращает единый `404`; телефоны и существование записей не раскрываются. Для ранее созданных записей и восстановления после потери кода нужно обратиться в салон. Создание, просмотр и изменения ограничены по IP; на создание также действует лимит по нормализованному телефону. Превышение даёт `429` с `Retry-After`. Лимиты приложения рассчитаны на один процесс API, а при масштабировании нужен общий лимитер.

| Метод | Путь | Описание |
|---|---|---|
| GET | `/public/salons/:slug` | Публичные данные салона: услуги с фото, мастера с витриной, `bookingStepMinutes`. |
| GET | `/public/salons/:slug/schedule?masterId=` | Окна и активные слоты записей (`windows`, `bookings`, `stepMinutes`). |
| GET | `/public/salons/:slug/bookings/:bookingId` | Просмотр одной записи с `Authorization: Bearer <secret>`. Поиск по телефону отключён. |
| POST | `/public/salons/:slug/bookings` | Создать запись: `clientName`, `clientPhone`, `clientEmail?`, `serviceId`, `masterId`, `date`, `startTime`, `wishes?`. Проверки: окно, слот, не в прошлом, гонка слота → `409`. Возвращает данные записи и однократно выдаёт `accessCode` (`bookingId.secret`) и `accessExpiresAt`. |
| PATCH | `/public/salons/:slug/bookings/:bookingId` | Клиент с `Authorization: Bearer <secret>` может отменить активную запись (`status: CANCELLED`) или перенести (`date`, `startTime`, `masterId?`) на свободное время не в прошлом. |

## 7. Клиенты

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/salons/current/clients` | OWNER/MASTER | Агрегированный список клиентов по активным записям; мастер видит только своих клиентов. |
| GET | `/salons/current/clients/:phone` | OWNER/MASTER | Карточка клиента: сводка, история всех его записей (для мастера — только его записи), заметка. |
| PATCH | `/salons/current/clients/:phone` | OWNER/MASTER | Сохранить заметку `{ notes: string \| null }` (до 2000 символов), привязанную к салону и телефону. |

## 8. Аналитика

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/salons/current/analytics?period=30d&masterId=` | OWNER/MASTER | Статистика и конверсия. Периоды: `7d`, `30d`, `90d`, `365d`, `all`. Мастер всегда ограничен своими данными; владелец может фильтровать по `masterId`. |

Ответ включает `period`, `summary`, `funnel`, `statuses`, `series`, `clients`, `topClients`, `load`, `byMaster`, `byService`, `byWeekday`, `byHour`, `masters`, `salon`, `role`, `selectedMasterId/Name`.

## 9. Статика и загрузки

- Загруженные изображения доступны по `GET /uploads/<folder>/<uuid>.webp` (раздача NestJS static).
- Ограничения: JPEG/PNG/WebP/GIF/AVIF, до 7 МБ, преобразование в WebP; лимиты количества: аватар — 1, витрина — 13, фото услуги — 3.

См. также: [лимиты запросов API (HTTP 429)](rate-limits.md).

Оплата модуля: владелец видит статус на GET /salons/current/billing,
начинает или возобновляет оплату через POST /salons/current/billing/checkout
и сверяет платёж через POST /salons/current/billing/payments/:paymentId/refresh.
ЮKassa вызывает POST /billing/yookassa/webhook. При активном биллинге
создание новой записи без подписки возвращает 403 в кабинете и публично.
См. [подписки и тестовую ЮKassa](billing.md).
