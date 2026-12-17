import type { FooterColumn } from './types'

export const footerColumns: readonly FooterColumn[] = [
	{
		title: 'Продукт',
		links: [
			{ label: 'Запись', href: '#how-it-works' },
			{ label: 'Статистика', href: '#features' },
		],
	},
	{
		title: 'Салонам',
		links: [
			{ label: 'Возможности', href: '#features' },
			{ label: 'Как это работает', href: '#how-it-works' },
			{ label: 'Модули', href: '#modules' },
		],
	},
	{
		title: 'Документы',
		links: [
			{ label: 'Политика данных', href: '/privacy' },
			{ label: 'Оферта', href: '/terms' },
		],
	},
]
