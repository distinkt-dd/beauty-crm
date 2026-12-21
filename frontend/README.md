# Frontend Beauty CRM

Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4 + shadcn/ui (Base UI).

## Запуск

```bash
npm install
npm run dev            # http://localhost:3000
```

Переменные (опционально): `NEXT_PUBLIC_API_URL` (по умолчанию `http://localhost:3001`), `API_URL` для серверных запросов Next.js.

## Скрипты

| Команда | Назначение |
|---|---|
| `npm run dev` | Dev-сервер Next.js (Turbopack). |
| `npm run build` | Production-сборка. |
| `npm run start` | Запуск production-сборки. |
| `npm run lint` | ESLint. |
| `npx tsc --noEmit` | Проверка типов. |

## Маршруты

- `/` — лендинг.
- `/login`, `/register` — вход/регистрация; `/onboarding` — настройка профиля; `/invite/[token]` — принятие приглашения.
- `/booking/[slug]` — публичная онлайн-запись и «Мои записи».
- `/dashboard` — обзор + ссылка/QR публичной записи.
- `/dashboard/bookings` — журнал записей и окна записи.
- `/dashboard/clients` — клиентская база и карточки.
- `/dashboard/services`, `/dashboard/masters`, `/dashboard/modules` — разделы владельца.
- `/dashboard/analytics`, `/dashboard/profile`, `/showcase`.

## Особенности

- `src/proxy.ts` — обновление/проверка сессии (Next.js 16 proxy/middleware).
- `src/lib/api/` — fetch-клиент с `credentials: include`, CSRF-заголовком, Zod-валидацией и авто-refresh при 401.
- `src/lib/storage/local-storage-store.ts` — `usePersistentState` для черновиков форм в `localStorage` (публичная запись, переносы, форма записи владельца, окна/лимиты, вкладка журнала, быстрая запись из карточки клиента).
- `src/lib/bookings/availability.ts` — расчёт слотов из окон, фильтрация занятых и прошедших слотов.
- UI-компоненты — `src/components/ui/` (shadcn/ui), доменные компоненты — `src/components/<domain>/`.

При правках Next.js 16 сверяйтесь с локальной документацией в `node_modules/next/dist/docs/` и `AGENTS.md`.

Подробности: [`../docs/architecture.md`](../docs/architecture.md), [`../docs/user-guide.md`](../docs/user-guide.md), [`../docs/runbook.md`](../docs/runbook.md).
