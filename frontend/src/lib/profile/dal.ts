import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import { verifySession } from '@/lib/auth/dal'
import { ACCESS_TOKEN_COOKIE } from '@/lib/auth/routes'

import type { UserProfile } from './types'
import { validateProfile } from './validation'

function getApiBaseUrl(): string {
	return (
		process.env.API_URL ??
		process.env.NEXT_PUBLIC_API_URL ??
		'http://localhost:3001'
	).replace(/\/+$/, '')
}

export const getServerProfile = cache(
	async (): Promise<UserProfile | null> => {
		const token = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value
		if (!token) {
			return null
		}

		const response = await fetch(`${getApiBaseUrl()}/profile`, {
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
			throw new Error(
				`Не удалось загрузить профиль (HTTP ${response.status})`,
			)
		}

		return validateProfile(await response.json())
	},
)

export const requireCompletedProfile = cache(
	async (nextPath = '/dashboard'): Promise<UserProfile> => {
		await verifySession(nextPath)
		const profile = await getServerProfile()
		if (!profile) {
			redirect(
				`/api/auth/session-expired?next=${encodeURIComponent(nextPath)}`,
			)
		}
		if (!profile.isProfileCompleted || !profile.salon) {
			redirect('/onboarding')
		}
		return profile
	},
)

export const requireOnboardingProfile = cache(
	async (): Promise<UserProfile> => {
		await verifySession('/onboarding')
		const profile = await getServerProfile()
		if (!profile) {
			redirect(
				'/api/auth/session-expired?next=%2Fonboarding',
			)
		}
		if (profile.isProfileCompleted && profile.salon) {
			redirect('/dashboard')
		}
		return profile
	},
)
