import { ApiError, ApiValidationError, api, type ApiClient } from '@/lib/api'

import type { Analytics, AnalyticsPeriod } from './types'
import { validateAnalytics } from './validation'

export type AnalyticsRequestParams = {
	period?: AnalyticsPeriod
	masterId?: string
}

export function createAnalyticsApi(client: ApiClient = api) {
	return {
		getAnalytics(params: AnalyticsRequestParams = {}) {
			return client.get<Analytics>('/salons/current/analytics', {
				query: {
					period: params.period,
					masterId: params.masterId,
				},
				validateResponse: validateAnalytics,
			})
		},
	}
}

export const analyticsApi = createAnalyticsApi()

export function getAnalyticsErrorMessage(error: unknown): string {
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
