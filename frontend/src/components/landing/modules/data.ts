import type { AutomationModule, ModulesSectionContent } from './types'

export const modulesSectionContent: ModulesSectionContent = {
	eyebrow: 'Модульная платформа',
	titleBefore: 'Автоматизация растёт ',
	titleAccent: 'по модулям',
	titleAfter: '',
	description:
		'Сейчас активен только модуль записи и расписания. Следом подключатся оповещения, AI-администратор, отзывы, оплаты и другие сценарии — в том же кабинете и на той же базе клиентов.',
}

export const automationModules: readonly AutomationModule[] = [
	{
		id: 'booking',
		title: 'Запись',
		description:
			'Онлайн-запись, расписание, статусы визитов и аналитика.',
		status: 'active',
		statusLabel: 'Уже доступно',
	},
	{
		id: 'notifications',
		title: 'Оповещения',
		description:
			'Напоминания клиентам, рассылки и уведомления мастерам.',
		status: 'next',
		statusLabel: 'Следующий модуль',
	},
	{
		id: 'ai-admin',
		title: 'AI-администратор',
		description:
			'Ответы на вопросы, помощь с выбором услуги и записью.',
		status: 'planned',
		statusLabel: 'В планах',
	},
	{
		id: 'reviews-payments',
		title: 'Отзывы и оплаты',
		description: 'Обратная связь, репутация и онлайн-оплата визитов.',
		status: 'planned',
		statusLabel: 'В планах',
	},
	{
		id: 'more',
		title: 'Дальше — больше',
		description:
			'Новые модули под задачи салона и смежные бизнес-сценарии.',
		status: 'planned',
		statusLabel: 'Развиваем платформу',
	},
]
