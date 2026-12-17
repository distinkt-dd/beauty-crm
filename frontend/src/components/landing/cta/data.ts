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
		badge: 'Первые 30 клиентов',
		title: 'Модуль «Запись» в первый месяц',
		description:
			'Онлайн-запись и расписание для салона по специальной цене для первых 30 клиентов.',
		price: '999 ₽',
		oldPrice: '2999 ₽',
		discount: '−67%',
		note: 'Скидка 67 % на первый месяц.',
	},
	guarantee:
		'Если не понравится — в течение 14 дней есть возможность вернуть деньги.',
	actions: [
		{
			label: 'Начать за 999 ₽',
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
