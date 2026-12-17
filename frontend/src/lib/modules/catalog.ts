import {
	BellRingIcon,
	BotIcon,
	CalendarDaysIcon,
	CalendarSyncIcon,
	CreditCardIcon,
	StarIcon,
} from 'lucide-react'

import type { ModuleDefinition, ModuleId } from './types'

export const MODULE_CATALOG: readonly ModuleDefinition[] = [
	{
		id: 'booking',
		title: 'Запись',
		category: 'Основа',
		description:
			'Онлайн-запись 24/7, расписание мастеров, статусы визитов и журнал клиентов в одном окне.',
		features: ['Онлайн-запись', 'Расписание мастеров', 'Статусы визитов'],
		icon: CalendarDaysIcon,
		href: '/dashboard/bookings',
	},
	{
		id: 'notifications',
		title: 'Оповещения',
		category: 'Коммуникации',
		description:
			'Напоминания клиентам, подтверждения записи и уведомления мастерам о новых визитах.',
		features: ['Напоминания', 'Подтверждения', 'Уведомления мастерам'],
		icon: BellRingIcon,
	},
	{
		id: 'ai-admin',
		title: 'AI-администратор',
		category: 'Автоматизация',
		description:
			'Отвечает на вопросы клиентов, помогает выбрать услугу и записывает в свободные слоты.',
		features: ['Ответы 24/7', 'Подбор услуги', 'Запись в чате'],
		icon: BotIcon,
	},
	{
		id: 'reviews',
		title: 'Отзывы',
		category: 'Репутация',
		description:
			'Собирает обратную связь после визита и помогает поддерживать рейтинг салона.',
		features: ['Запрос отзывов', 'Рейтинг салона', 'Ответы клиентам'],
		icon: StarIcon,
	},
	{
		id: 'payments',
		title: 'Онлайн-оплата',
		category: 'Финансы',
		description:
			'Предоплата и оплата услуг прямо на странице онлайн-записи, возвраты и история платежей.',
		features: ['Предоплата', 'Онлайн-оплата', 'История платежей'],
		icon: CreditCardIcon,
	},
	{
		id: 'calendar',
		title: 'Календари',
		category: 'Интеграции',
		description:
			'Двусторонняя синхронизация расписания мастеров с Google Календарём и Apple Календарём.',
		features: ['Google Calendar', 'Apple Calendar', 'Автосинхронизация'],
		icon: CalendarSyncIcon,
	},
]

const MODULE_IDS = new Set<string>(MODULE_CATALOG.map(module => module.id))

export function isModuleId(value: unknown): value is ModuleId {
	return typeof value === 'string' && MODULE_IDS.has(value)
}

export function getModuleDefinition(
	moduleId: ModuleId,
): ModuleDefinition | undefined {
	return MODULE_CATALOG.find(module => module.id === moduleId)
}
