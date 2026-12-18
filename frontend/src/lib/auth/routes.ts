export const ACCESS_TOKEN_COOKIE = 'access_token'
export const REFRESH_TOKEN_COOKIE = 'refresh_token'
export const DEFAULT_AUTH_REDIRECT = '/dashboard'

export const AUTH_ROUTES = ['/login', '/register'] as const
export const PROTECTED_ROUTES = ['/dashboard', '/onboarding'] as const

function matchesRoute(pathname: string, route: string): boolean {
	return pathname === route || pathname.startsWith(`${route}/`)
}

export function isAuthRoute(pathname: string): boolean {
	return AUTH_ROUTES.some(route => matchesRoute(pathname, route))
}

export function isProtectedRoute(pathname: string): boolean {
	return PROTECTED_ROUTES.some(route => matchesRoute(pathname, route))
}

export function resolvePostAuthRedirect(
	rawNext: string | null | undefined,
): string {
	const next = rawNext?.trim()
	if (!next) {
		return DEFAULT_AUTH_REDIRECT
	}
	if (
		!next.startsWith('/') ||
		next.startsWith('//') ||
		next.includes('\\') ||
		/[\u0000-\u001f\u007f]/.test(next)
	) {
		return DEFAULT_AUTH_REDIRECT
	}

	try {
		const url = new URL(next, 'http://localhost')
		if (
			url.origin !== 'http://localhost' ||
			isAuthRoute(url.pathname)
		) {
			return DEFAULT_AUTH_REDIRECT
		}
		return `${url.pathname}${url.search}${url.hash}`
	} catch {
		return DEFAULT_AUTH_REDIRECT
	}
}

export function buildLoginPath(nextPath?: string | null): string {
	if (!nextPath) {
		return '/login'
	}
	const resolved = resolvePostAuthRedirect(nextPath)
	return `/login?next=${encodeURIComponent(resolved)}`
}
