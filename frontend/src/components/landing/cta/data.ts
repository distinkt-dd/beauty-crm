import type { CtaContent } from './types';

export const ctaContent: CtaContent = {
	title: {
		before: 'Автоматизация салона начинается с ',
		accent: 'одного шага',
		after: '.',
	},
	description:
		'Зарегистрируйте салон, запустите онлайн-запись — а затем подключайте оповещения и новые модули в том же кабинете.',
	offer: {
		badge: 'Первые 30 салонов',
		title: 'Модуль «Запись»',
		description:
			'Онлайн-запись и расписание для салона по специальной цене для первых 30 салонов.',
		price: '999 ₽',
		oldPrice: '2999 ₽',
		discount: '−67%',
		note: 'Цена за месяц. Для первых 30 салонов скидка сохраняется при продлении.',
	},
	guarantee:
		'Если не понравится — в течение 14 дней есть возможность вернуть деньги.',
	actions: [
		{
			label: 'Подключить модуль',
			href: '/register',
			variant: 'primary',
		},
		{
			label: 'Посмотреть демо',
			href: '/showcase',
			variant: 'secondary',
		},
	],
}
