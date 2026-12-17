-- CreateEnum
CREATE TYPE "ModuleStatus" AS ENUM ('AVAILABLE', 'IN_DEVELOPMENT');

-- AlterTable
ALTER TABLE "modules" ADD COLUMN     "features" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "status" "ModuleStatus" NOT NULL DEFAULT 'AVAILABLE';

-- Seed module catalog
INSERT INTO "modules" ("id", "title", "description", "category", "features", "status", "created_at", "updated_at")
VALUES
    (
        'booking',
        'Запись',
        'Онлайн-запись 24/7, расписание мастеров, статусы визитов и журнал клиентов в одном окне.',
        'Основа',
        ARRAY['Онлайн-запись', 'Расписание мастеров', 'Статусы визитов'],
        'AVAILABLE',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'notifications',
        'Оповещения',
        'Напоминания клиентам, подтверждения записи и уведомления мастерам о новых визитах.',
        'Коммуникации',
        ARRAY['Напоминания', 'Подтверждения', 'Уведомления мастерам'],
        'IN_DEVELOPMENT',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'ai-admin',
        'AI-администратор',
        'Отвечает на вопросы клиентов, помогает выбрать услугу и записывает в свободные слоты.',
        'Автоматизация',
        ARRAY['Ответы 24/7', 'Подбор услуги', 'Запись в чате'],
        'IN_DEVELOPMENT',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'reviews',
        'Отзывы',
        'Собирает обратную связь после визита и помогает поддерживать рейтинг салона.',
        'Репутация',
        ARRAY['Запрос отзывов', 'Рейтинг салона', 'Ответы клиентам'],
        'IN_DEVELOPMENT',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'payments',
        'Онлайн-оплата',
        'Предоплата и оплата услуг прямо на странице онлайн-записи, возвраты и история платежей.',
        'Финансы',
        ARRAY['Предоплата', 'Онлайн-оплата', 'История платежей'],
        'IN_DEVELOPMENT',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'calendar',
        'Календари',
        'Двусторонняя синхронизация расписания мастеров с Google Календарём и Apple Календарём.',
        'Интеграции',
        ARRAY['Google Calendar', 'Apple Calendar', 'Автосинхронизация'],
        'IN_DEVELOPMENT',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    )
ON CONFLICT ("id") DO NOTHING;
