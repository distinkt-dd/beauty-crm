import {
	ArmchairIcon,
	BarChart3Icon,
	CalendarDaysIcon,
	CrownIcon,
	FileTextIcon,
	LayoutDashboardIcon,
	ScissorsIcon,
	SettingsIcon,
	UserRoundIcon,
	UsersIcon,
} from 'lucide-react'

import type {
	BookingStep,
	DashboardMetric,
	DashboardNavItem,
	DashboardRole,
	FunnelStep,
	HeroStat,
	ScheduleDay,
} from './types'

export const heroStats: readonly HeroStat[] = [
	{
		value: '24/7',
		label: 'клиенты записываются сами',
		icon: CalendarDaysIcon,
	},
	{
		value: '5',
		label: 'статусов записи под контролем',
		icon: UsersIcon,
	},
	{
		value: '1',
		label: 'кабинет для салона и команды мастеров',
		icon: ArmchairIcon,
	},
	{
		value: '0',
		label: 'двойных записей на слот',
		icon: FileTextIcon,
	},
]

export const dashboardNavigation: readonly DashboardNavItem[] = [
	{ label: 'Обзор', icon: LayoutDashboardIcon, active: true },
	{ label: 'Записи', icon: CalendarDaysIcon },
	{ label: 'Клиенты', icon: UsersIcon },
	{ label: 'Мастера', icon: UserRoundIcon },
	{ label: 'Услуги', icon: ScissorsIcon },
	{ label: 'Аналитика', icon: BarChart3Icon },
	{ label: 'Настройки', icon: SettingsIcon },
]

export const dashboardMetrics: readonly DashboardMetric[] = [
	{ label: 'Создано записей', value: '148', trend: '↑ 12%' },
	{ label: 'Завершено визитов', value: '96', trend: '↑ 8%' },
	{ label: 'Общая конверсия', value: '64,9%', trend: '↑ 4%' },
	{ label: 'Повторные клиенты', value: '41%', trend: '↑ 3%' },
	{ label: 'Выручка', value: '284 500 ₽', trend: '↑ 14%' },
	{ label: 'Средний чек', value: '2 963 ₽', trend: '↑ 7%' },
]

export const bookingSteps: readonly BookingStep[] = [
	{ label: 'Услуга', time: '10:00', done: true },
	{
		label: 'Мастер',
		time: '10:30',
		done: true,
		active: true,
		withChevron: true,
	},
	{ label: 'Время', time: '11:00', done: true },
	{ label: 'Контакты', time: '11:30', done: false },
]

export const funnelSteps: readonly FunnelStep[] = [
	{ label: 'Создано', value: '148' },
	{ label: 'Подтверждено', value: '121' },
	{ label: 'Завершено', value: '96' },
]

export const scheduleDays: readonly ScheduleDay[] = [
	{ day: 'Пн', available: true },
	{ day: 'Вт', available: true },
	{ day: 'Ср', available: true },
	{ day: 'Чт', available: true },
	{ day: 'Пт', available: true },
	{ day: 'Сб', available: true },
	{ day: 'Вс', available: false },
]

export const dashboardRoles: readonly DashboardRole[] = [
	{ title: 'Владелец', caption: 'весь салон', icon: CrownIcon },
	{ title: 'Мастер', caption: 'только своё', icon: UserRoundIcon },
]
