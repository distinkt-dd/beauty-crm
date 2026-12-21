import { NextResponse, type NextRequest } from 'next/server'

import {
	ACCESS_TOKEN_COOKIE,
	REFRESH_TOKEN_COOKIE,
	isAuthRoute,
	isProtectedRoute,
	resolvePostAuthRedirect,
} from '@/lib/auth/routes'

const LEGACY_REFRESH_COOKIE_PATH = '/auth'

type PendingCookie = {
	name: string
	value: string
	options: {
		path?: string
		maxAge?: number
		httpOnly?: boolean
		secure?: boolean
		sameSite?: 'strict' | 'lax' | 'none'
	}
}

type RefreshedAuth = {
	accessToken: string
	refreshToken: string
	cookies: PendingCookie[]
}

function getApiBaseUrl(): string {
	return (
		process.env.API_URL ??
		process.env.NEXT_PUBLIC_API_URL ??
		'http://localhost:3001'
	).replace(/\/+$/, '')
}

function hasUsableAccessToken(request: NextRequest): boolean {
	const token = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value
	if (!token) {
		return false
	}

	const segments = token.split('.')
	if (segments.length !== 3) {
		return false
	}

	try {
		const payload = JSON.parse(
			Buffer.from(segments[1], 'base64url').toString('utf8'),
		) as { exp?: unknown }

		return typeof payload.exp === 'number' && payload.exp * 1000 > Date.now()
	} catch {
		return false
	}
}

function getSetCookieHeaders(headers: Headers): string[] {
	const enhanced = headers as Headers & { getSetCookie?: () => string[] }
	if (typeof enhanced.getSetCookie === 'function') {
		return enhanced.getSetCookie()
	}
	const combined = headers.get('set-cookie')
	if (!combined) {
		return []
	}
	return combined.split(/,(?=\s*[^;,=]+=)/)
}

function parseSetCookie(header: string): PendingCookie | null {
	const [nameValue, ...attributeParts] = header.split(';')
	const separatorIndex = nameValue.indexOf('=')
	if (separatorIndex <= 0) {
		return null
	}
	const name = nameValue.slice(0, separatorIndex).trim()
	const value = nameValue.slice(separatorIndex + 1).trim()
	if (!name || !value) {
		return null
	}

	const options: PendingCookie['options'] = {}
	for (const attribute of attributeParts) {
		const [rawKey, ...rest] = attribute.trim().split('=')
		const key = rawKey.toLowerCase()
		const attributeValue = rest.join('=').trim()
		if (key === 'path' && attributeValue) {
			options.path = attributeValue
		} else if (key === 'max-age') {
			const parsed = Number(attributeValue)
			if (Number.isFinite(parsed) && parsed >= 0) {
				options.maxAge = parsed
			}
		} else if (key === 'httponly') {
			options.httpOnly = true
		} else if (key === 'secure') {
			options.secure = true
		} else if (key === 'samesite') {
			const sameSite = attributeValue.toLowerCase()
			if (
				sameSite === 'strict' ||
				sameSite === 'lax' ||
				sameSite === 'none'
			) {
				options.sameSite = sameSite
			}
		}
	}

	return { name, value, options }
}

async function refreshTokens(
	request: NextRequest,
): Promise<RefreshedAuth | null> {
	const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value
	if (!refreshToken) {
		return null
	}

	try {
		const response = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
			method: 'POST',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
				Cookie: `${REFRESH_TOKEN_COOKIE}=${refreshToken}`,
				Origin: process.env.APP_ORIGIN ?? request.nextUrl.origin,
				'X-CSRF-Protection': '1',
			},
			body: '{}',
			cache: 'no-store',
		})
		if (!response.ok) {
			return null
		}

		const cookies: PendingCookie[] = []
		let accessToken: string | null = null
		let nextRefreshToken: string | null = null
		for (const header of getSetCookieHeaders(response.headers)) {
			const parsed = parseSetCookie(header)
			if (!parsed) {
				continue
			}
			if (parsed.name === ACCESS_TOKEN_COOKIE) {
				accessToken = parsed.value
				cookies.push(parsed)
			} else if (parsed.name === REFRESH_TOKEN_COOKIE) {
				nextRefreshToken = parsed.value
				cookies.push(parsed)
			}
		}

		if (!accessToken || !nextRefreshToken) {
			return null
		}
		return { accessToken, refreshToken: nextRefreshToken, cookies }
	} catch {
		return null
	}
}

function applyAuthCookies(
	response: NextResponse,
	auth: RefreshedAuth,
): void {
	response.cookies.delete({
		name: REFRESH_TOKEN_COOKIE,
		path: LEGACY_REFRESH_COOKIE_PATH,
	})
	for (const cookie of auth.cookies) {
		response.cookies.set(cookie.name, cookie.value, cookie.options)
	}
}

function withRefreshedAuthCookies(
	header: string | null,
	auth: RefreshedAuth,
): string {
	const parts = (header ?? '')
		.split(';')
		.map(part => part.trim())
		.filter(Boolean)
		.filter(
			part =>
				!part.startsWith(`${ACCESS_TOKEN_COOKIE}=`) &&
				!part.startsWith(`${REFRESH_TOKEN_COOKIE}=`),
		)
	parts.push(`${ACCESS_TOKEN_COOKIE}=${auth.accessToken}`)
	parts.push(`${REFRESH_TOKEN_COOKIE}=${auth.refreshToken}`)
	return parts.join('; ')
}

function clearAuthCookies(response: NextResponse): void {
	response.cookies.delete({
		name: REFRESH_TOKEN_COOKIE,
		path: LEGACY_REFRESH_COOKIE_PATH,
	})
	response.cookies.set(ACCESS_TOKEN_COOKIE, '', { path: '/', maxAge: 0 })
	response.cookies.set(REFRESH_TOKEN_COOKIE, '', { path: '/', maxAge: 0 })
}

export async function proxy(request: NextRequest) {
	const { pathname, search } = request.nextUrl
	const protectedRoute = isProtectedRoute(pathname)
	const authRoute = isAuthRoute(pathname)
	if (!protectedRoute && !authRoute) {
		return NextResponse.next()
	}

	if (hasUsableAccessToken(request)) {
		if (authRoute) {
			const nextPath = request.nextUrl.searchParams.get('next')
			return NextResponse.redirect(
				new URL(resolvePostAuthRedirect(nextPath), process.env.APP_ORIGIN ?? request.url),
			)
		}
		return NextResponse.next()
	}

	const refreshed = await refreshTokens(request)
	if (refreshed) {
		if (authRoute) {
			const nextPath = request.nextUrl.searchParams.get('next')
			const response = NextResponse.redirect(
				new URL(resolvePostAuthRedirect(nextPath), process.env.APP_ORIGIN ?? request.url),
			)
			applyAuthCookies(response, refreshed)
			return response
		}

		const requestHeaders = new Headers(request.headers)
		requestHeaders.set(
			'cookie',
			withRefreshedAuthCookies(
				request.headers.get('cookie'),
				refreshed,
			),
		)
		const response = NextResponse.next({
			request: { headers: requestHeaders },
		})
		applyAuthCookies(response, refreshed)
		return response
	}

	if (protectedRoute) {
		const loginUrl = new URL('/login', process.env.APP_ORIGIN ?? request.url)
		loginUrl.searchParams.set('next', `${pathname}${search}`)

		const response = NextResponse.redirect(loginUrl)
		clearAuthCookies(response)
		return response
	}

	const response = NextResponse.next()
	if (
		request.cookies.has(ACCESS_TOKEN_COOKIE) ||
		request.cookies.has(REFRESH_TOKEN_COOKIE)
	) {
		clearAuthCookies(response)
	}
	return response
}

export const config = {
	matcher: ['/dashboard/:path*', '/onboarding', '/login', '/register'],
}

