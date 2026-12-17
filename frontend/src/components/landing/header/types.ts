import type { LucideIcon } from 'lucide-react'

export type NavigationItem = {
	label: string
	href: string
	hasDropdown?: boolean
}

export type ThemePreference = 'system' | 'light' | 'dark'

export type ThemeOption = {
	value: ThemePreference
	label: string
	icon: LucideIcon
}
