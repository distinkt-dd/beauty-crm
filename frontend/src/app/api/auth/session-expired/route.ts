import { NextResponse, type NextRequest } from 'next/server'

import {
	ACCESS_TOKEN_COOKIE,
	REFRESH_TOKEN_COOKIE,
	buildLoginPath,
	resolvePostAuthRedirect,
} from '@/lib/auth/routes'

export function GET(request: NextRequest) {
	const nextPath = resolvePostAuthRedirect(
		request.nextUrl.searchParams.get('next'),
	)
	const response = NextResponse.redirect(
		new URL(buildLoginPath(nextPath), process.env.APP_ORIGIN ?? request.url),
	)
	response.cookies.delete({ name: REFRESH_TOKEN_COOKIE, path: '/auth' })
	response.cookies.set(ACCESS_TOKEN_COOKIE, '', { path: '/', maxAge: 0 })
	response.cookies.set(REFRESH_TOKEN_COOKIE, '', { path: '/', maxAge: 0 })
	return response
}
