import { cache } from 'react'

import type { InvitationInfo } from './types'
import { validateInvitationInfo } from './validation'

function getApiBaseUrl(): string {
	return (
		process.env.API_URL ??
		process.env.NEXT_PUBLIC_API_URL ??
		'http://localhost:3001'
	).replace(/\/+$/, '')
}

export const getServerInvitation = cache(
	async (token: string): Promise<InvitationInfo | null> => {
		const response = await fetch(
			`${getApiBaseUrl()}/invitations/${encodeURIComponent(token)}`,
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
				`Не удалось загрузить приглашение (HTTP ${response.status})`,
			)
		}
		return validateInvitationInfo(await response.json())
	},
)
