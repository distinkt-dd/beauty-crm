# Beauty CRM

Веб-приложение для бьюти-салона: публичная онлайн-запись, окна мастеров и лимиты, журнал записей, клиентская база с заметками, аналитика и модульный кабинет.

**Стек:** Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS 4, shadcn/ui) + NestJS 12 (TypeScript, Prisma 7, PostgreSQL 16).

## Быстрый старт

```bash
# PostgreSQL
docker compose up -d

# Backend (порт 3001)
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run start:dev

# Frontend (порт 3000), в отдельном терминале
cd frontend
npm install
npm run dev
```

Демо-данные (локально, удаляет текущие данные):

```bash
cd backend && npm run prisma:seed
```

- Владелец: `owner@beauty-crm.ru` / `Owner12345!`
- Мастер: `nails@beauty-crm.ru` / `Master12345!`
- Мастер: `hair@beauty-crm.ru` / `Master12345!`
- Публичная запись: `http://localhost:3000/booking/aurora`

Пример окружения backend — `backend/.env.example`. Если PostgreSQL запущен на другом порте (в текущем локальном окружении встречается `5433`), поправьте `DATABASE_URL` в `backend/.env`.

## Документация

| Документ | Содержание |
|---|---|
| [`docs/setup.md`](docs/setup.md) | Структура, окружение, запуск, Prisma, проверки |
| [`docs/architecture.md`](docs/architecture.md) | Архитектура, модули backend, модель данных, потоки, черновики форм |
| [`docs/api.md`](docs/api.md) | REST API, права доступа, форматы запросов |
| [`docs/decisions.md`](docs/decisions.md) | Принятые решения и открытые вопросы |
| [`docs/runbook.md`](docs/runbook.md) | Команды разработчика, дымовые сценарии, troubleshooting |
| [`docs/deploy.md`](docs/deploy.md) | Сборка, production-окружение, откат |
| [`docs/integrations.md`](docs/integrations.md) | Каталог модулей и будущие интеграции |
| [`docs/user-guide.md`](docs/user-guide.md) | Руководство владельца, мастера и клиента |
| [`docs/mvp-todo.md`](docs/mvp-todo.md) | Что осталось до MVP и приоритеты |
| [Подписки и тестовая ЮKassa](docs/billing.md) | Промоквота, срок действия и подключение магазина |
| [`docs/plans/2026-12-16-beauty-salon-crm.md`](docs/plans/2026-12-16-beauty-salon-crm.md) | Исходный план и журнал прогресса |

## Проверки

```bash
cd backend && npm run lint && npm run build && npm test
cd frontend && npx tsc --noEmit && npm run lint && npm run build
```

## Текущие возможности

- Регистрация/вход (JWT access + rotating refresh в httpOnly cookies), онбординг владельца и мастера, приглашения по ссылке `/invite/<token>`.
- Услуги с фото (владелец), мастера, заявки на вступление, витрина работ.
- Окна записи с шагом салона, глобальными и индивидуальными лимитами окон в месяц, защитой от пересечений и прошедшего времени.
- Публичная страница `/booking/<slug>`: запись, просмотр/перенос/отмена по коду доступа, слайдер работ мастера.
- Журнал записей: права владельца/мастера, подтверждение, перенос, отмена, неявка (`NO_SHOW`), защита слота от двойной записи на уровне PostgreSQL.
- Клиенты: агрегация по телефону, карточка, история, заметки, повторная запись.
- Аналитика: выручка, конверсия, воронка, клиенты, нагрузка, разрезы по мастерам/услугам/времени.
- Сохранение черновиков форм в `localStorage` (переживает перезагрузку страницы).
- Модули: каталог и подключение модуля `booking`; остальные модули в статусе `IN_DEVELOPMENT`.
