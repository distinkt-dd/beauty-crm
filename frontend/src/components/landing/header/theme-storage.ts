import type { ThemePreference } from './types'

export const THEME_STORAGE_KEY = 'theme'

export function isThemePreference(value: unknown): value is ThemePreference {
	return value === 'system' || value === 'light' || value === 'dark'
}

export function getInitialTheme(): ThemePreference {
	if (typeof window === 'undefined') return 'system'

	try {
		const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
		return isThemePreference(stored) ? stored : 'system'
	} catch {
		return 'system'
	}
}

export function applyTheme(theme: ThemePreference) {
	const isDark =
		theme === 'dark' ||
		(theme === 'system' &&
			window.matchMedia('(prefers-color-scheme: dark)').matches)

	document.documentElement.classList.toggle('dark', isDark)
}

export function persistTheme(theme: ThemePreference) {
	try {
		window.localStorage.setItem(THEME_STORAGE_KEY, theme)
	} catch {
		// localStorage may be unavailable, theme still applies for this session
	}
}

export function subscribeToSystemTheme(onChange: () => void) {
	const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
	mediaQuery.addEventListener('change', onChange)

	return () => mediaQuery.removeEventListener('change', onChange)
}
