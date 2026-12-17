'use client'

import { MonitorIcon, MoonIcon, SunIcon, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const THEME_STORAGE_KEY = 'theme'

type ThemePreference = 'system' | 'light' | 'dark'

const themeOptions: {
	value: ThemePreference
	label: string
	icon: LucideIcon
}[] = [
	{ value: 'system', label: 'Системная', icon: MonitorIcon },
	{ value: 'light', label: 'Светлая', icon: SunIcon },
	{ value: 'dark', label: 'Тёмная', icon: MoonIcon },
]

const focusRing = 'outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

function isThemePreference(value: unknown): value is ThemePreference {
	return value === 'system' || value === 'light' || value === 'dark'
}

function getInitialTheme(): ThemePreference {
	if (typeof window === 'undefined') return 'system'

	try {
		const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
		return isThemePreference(stored) ? stored : 'system'
	} catch {
		return 'system'
	}
}

function applyTheme(theme: ThemePreference) {
	const isDark =
		theme === 'dark' ||
		(theme === 'system' &&
			window.matchMedia('(prefers-color-scheme: dark)').matches)

	document.documentElement.classList.toggle('dark', isDark)
}

export function ThemeToggle() {
	const [theme, setTheme] = useState<ThemePreference>(getInitialTheme)
	const themeRef = useRef<ThemePreference>(theme)

	useEffect(() => {
		applyTheme(themeRef.current)

		const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
		const handleSystemThemeChange = () => {
			if (themeRef.current === 'system') {
				applyTheme('system')
			}
		}

		mediaQuery.addEventListener('change', handleSystemThemeChange)
		return () =>
			mediaQuery.removeEventListener('change', handleSystemThemeChange)
	}, [])

	function handleThemeChange(nextTheme: unknown) {
		if (!isThemePreference(nextTheme)) return

		themeRef.current = nextTheme
		setTheme(nextTheme)
		applyTheme(nextTheme)

		try {
			window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
		} catch {
			// localStorage may be unavailable, theme still applies for this session
		}
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<button
						type='button'
						aria-label='Выбрать тему'
						className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:bg-muted dark:border-input dark:bg-transparent dark:hover:bg-muted/50 ${focusRing}`}
					/>
				}
			>
				<SunIcon aria-hidden='true' className='size-5 dark:hidden' />
				<MoonIcon aria-hidden='true' className='hidden size-5 dark:block' />
			</DropdownMenuTrigger>
			<DropdownMenuContent align='end' sideOffset={8} className='w-44'>
				<DropdownMenuRadioGroup value={theme} onValueChange={handleThemeChange}>
					{themeOptions.map(option => (
						<DropdownMenuRadioItem key={option.value} value={option.value}>
							<option.icon aria-hidden='true' />
							{option.label}
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	)
}
