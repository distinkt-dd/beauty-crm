import { ApiError, ApiValidationError, api, type ApiClient } from '@/lib/api'

import type { Client } from './types'
import { validateClients } from './validation'

export function createClientsApi(client: ApiClient = api) {
	return {
		getClients() {
			return client.get<Client[]>('/salons/current/clients', {
				validateResponse: validateClients,
			})
		},
	}
}

export const clientsApi = createClientsApi()

export function getClientsErrorMessage(error: unknown): string {
	if (error instanceof ApiValidationError) {
		return error.issues.join(' ')
	}
	if (error instanceof ApiError) {
		return error.messages.join(' ')
	}
	if (error instanceof Error && error.message) {
		return error.message
	}
	return 'Не удалось выполнить запрос. Попробуйте позже.'
}
