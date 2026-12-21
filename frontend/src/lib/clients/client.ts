import { ApiError, ApiValidationError, api, type ApiClient } from '@/lib/api'

import type { Client, ClientDetail } from './types'
import { validateClientDetail, validateClients } from './validation'

export function createClientsApi(client: ApiClient = api) {
	return {
		getClients() {
			return client.get<Client[]>('/salons/current/clients', {
				validateResponse: validateClients,
			})
		},
		getClient(clientPhone: string) {
			return client.get<ClientDetail>(
				`/salons/current/clients/${encodeURIComponent(clientPhone)}`,
				{
					validateResponse: validateClientDetail,
				},
			)
		},
		updateClientNote(clientPhone: string, notes: string | null) {
			return client.patch<ClientDetail, { notes: string | null }>(
				`/salons/current/clients/${encodeURIComponent(clientPhone)}`,
				{ notes },
				{
					validateResponse: validateClientDetail,
				},
			)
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
