import 'server-only'

import { cookies } from 'next/headers'

import { ACCESS_TOKEN_COOKIE } from '@/lib/auth/routes'

export async function getServerCanCreateBookings(): Promise<boolean | undefined> {
	const base = (
		process.env.API_URL ??
		process.env.NEXT_PUBLIC_API_URL ??
		'http://localhost:3001'
	).replace(/\/+$/, '')
	const token = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value
	if (!token) return undefined

	// An unavailable billing status must not take down the booking journal.
	// The booking API always authorizes the actual create request.
	try {
		const response = await fetch(base + '/salons/current/billing', {
			headers: { cookie: ACCESS_TOKEN_COOKIE + '=' + token },
			cache: 'no-store',
			signal: AbortSignal.timeout(3000),
		})
		if (!response.ok) return undefined

		const value = await response.json() as { canCreateBookings?: unknown }
		return typeof value.canCreateBookings === 'boolean' ? value.canCreateBookings : undefined
	} catch {
		return undefined
	}
}
