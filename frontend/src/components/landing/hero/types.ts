import type { LucideIcon } from 'lucide-react'

export type HeroStat = {
	value: string
	label: string
	icon: LucideIcon
}

export type DashboardNavItem = {
	label: string
	icon: LucideIcon
	active?: boolean
}

export type DashboardMetric = {
	label: string
	value: string
	trend: string
}

export type BookingStep = {
	label: string
	time: string
	done: boolean
	active?: boolean
	withChevron?: boolean
}

export type FunnelStep = {
	label: string
	value: string
}

export type ScheduleDay = {
	day: string
	available: boolean
}

export type DashboardRole = {
	title: string
	caption: string
	icon: LucideIcon
}
