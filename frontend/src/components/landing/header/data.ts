import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react'

import type { NavigationItem, ThemeOption } from './types'

export const navigation: readonly NavigationItem[] = [
	{ label: 'Возможности', href: '#features', hasDropdown: true },
	{ label: 'Как это работает', href: '#how-it-works' },
	{ label: 'Модули', href: '#modules' },
	{ label: 'Вопросы', href: '#faq' },
]

export const themeOptions: readonly ThemeOption[] = [
	{ value: 'system', label: 'Системная', icon: MonitorIcon },
	{ value: 'light', label: 'Светлая', icon: SunIcon },
	{ value: 'dark', label: 'Тёмная', icon: MoonIcon },
]
