import { NextResponse, type NextRequest } from 'next/server'

import {
	ACCESS_TOKEN_COOKIE,
	buildLoginPath,
	resolvePostAuthRedirect,
} from '@/lib/auth/routes'

export function GET(request: NextRequest) {
	const nextPath = resolvePostAuthRedirect(
		request.nextUrl.searchParams.get('next'),
	)
	const response = NextResponse.redirect(
		new URL(buildLoginPath(nextPath), request.url),
	)
	response.cookies.delete({ name: ACCESS_TOKEN_COOKIE, path: '/' })
	return response
}
