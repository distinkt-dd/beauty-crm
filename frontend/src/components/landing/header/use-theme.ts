import { useEffect, useRef, useState } from 'react'

import {
	applyTheme,
	getInitialTheme,
	isThemePreference,
	persistTheme,
	subscribeToSystemTheme,
} from './theme-storage'
import type { ThemePreference } from './types'

export function useTheme() {
	const [theme, setTheme] = useState<ThemePreference>(getInitialTheme)
	const themeRef = useRef<ThemePreference>(theme)

	useEffect(() => {
		applyTheme(themeRef.current)

		return subscribeToSystemTheme(() => {
			if (themeRef.current === 'system') {
				applyTheme('system')
			}
		})
	}, [])

	function changeTheme(nextTheme: unknown) {
		if (!isThemePreference(nextTheme)) return

		themeRef.current = nextTheme
		setTheme(nextTheme)
		applyTheme(nextTheme)
		persistTheme(nextTheme)
	}

	return { theme, changeTheme }
}
