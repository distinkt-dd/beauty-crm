import {
	BellRingIcon,
	BlocksIcon,
	BotIcon,
	CalendarDaysIcon,
	CalendarSyncIcon,
	CreditCardIcon,
	StarIcon,
	type LucideIcon,
} from 'lucide-react'

import type { ModuleId } from './types'

const MODULE_ICONS: Record<string, LucideIcon> = {
	booking: CalendarDaysIcon,
	notifications: BellRingIcon,
	'ai-admin': BotIcon,
	reviews: StarIcon,
	payments: CreditCardIcon,
	calendar: CalendarSyncIcon,
}

const MODULE_HREFS: Record<string, string> = {
	booking: '/dashboard/bookings',
}

export function getModuleIcon(moduleId: ModuleId): LucideIcon {
	return MODULE_ICONS[moduleId] ?? BlocksIcon
}

export function getModuleHref(moduleId: ModuleId): string | undefined {
	return MODULE_HREFS[moduleId]
}

export function isModuleId(value: unknown): value is ModuleId {
	return typeof value === 'string' && value.trim().length > 0
}
