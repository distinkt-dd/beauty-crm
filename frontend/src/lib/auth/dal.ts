import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import { ACCESS_TOKEN_COOKIE } from './routes'
import type { AuthUser } from './types'
import { validateAuthUser } from './validation'

function getApiBaseUrl(): string {
	return (
		process.env.API_URL ??
		process.env.NEXT_PUBLIC_API_URL ??
		'http://localhost:3001'
	).replace(/\/+$/, '')
}

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
	const token = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value
	if (!token) {
		return null
	}

	const response = await fetch(`${getApiBaseUrl()}/auth/me`, {
		headers: {
			Accept: 'application/json',
			cookie: `${ACCESS_TOKEN_COOKIE}=${token}`,
		},
		cache: 'no-store',
	})

	if (response.status === 401) {
		return null
	}
	if (!response.ok) {
		throw new Error(`Не удалось проверить сессию (HTTP ${response.status})`)
	}

	return validateAuthUser(await response.json())
})

export const verifySession = cache(
	async (nextPath = '/dashboard'): Promise<AuthUser> => {
		const user = await getCurrentUser()
		if (!user) {
			redirect(
				`/api/auth/session-expired?next=${encodeURIComponent(nextPath)}`,
			)
		}
		return user
	},
)
