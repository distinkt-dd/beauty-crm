import { cache } from 'react'

import type { PublicSalon } from './types'
import { validatePublicSalon } from './validation'

function getApiBaseUrl(): string {
	return (
		process.env.API_URL ??
		process.env.NEXT_PUBLIC_API_URL ??
		'http://localhost:3001'
	).replace(/\/+$/, '')
}

export const getServerPublicSalon = cache(
	async (slug: string): Promise<PublicSalon | null> => {
		const response = await fetch(
			`${getApiBaseUrl()}/public/salons/${encodeURIComponent(slug)}`,
			{
				headers: { Accept: 'application/json' },
				cache: 'no-store',
			},
		)
		if (response.status === 404) {
			return null
		}
		if (!response.ok) {
			throw new Error(
				`Не удалось загрузить салон (HTTP ${response.status})`,
			)
		}
		return validatePublicSalon(await response.json())
	},
)
