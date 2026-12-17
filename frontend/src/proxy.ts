import { NextResponse, type NextRequest } from 'next/server'

import {
	ACCESS_TOKEN_COOKIE,
	isAuthRoute,
	isProtectedRoute,
	resolvePostAuthRedirect,
} from '@/lib/auth/routes'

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

export function proxy(request: NextRequest) {
	const { pathname, search } = request.nextUrl
	const isAuthenticated = hasUsableAccessToken(request)

	if (isProtectedRoute(pathname) && !isAuthenticated) {
		const loginUrl = new URL('/login', request.url)
		loginUrl.searchParams.set('next', `${pathname}${search}`)

		const response = NextResponse.redirect(loginUrl)
		if (request.cookies.has(ACCESS_TOKEN_COOKIE)) {
			response.cookies.delete({ name: ACCESS_TOKEN_COOKIE, path: '/' })
		}
		return response
	}

	if (isAuthRoute(pathname) && isAuthenticated) {
		const nextPath = request.nextUrl.searchParams.get('next')
		return NextResponse.redirect(
			new URL(resolvePostAuthRedirect(nextPath), request.url),
		)
	}

	return NextResponse.next()
}

export const config = {
	matcher: ['/dashboard/:path*', '/onboarding', '/login', '/register'],
}
