import { ApiError, ApiValidationError, api, type ApiClient } from '@/lib/api'

import type {
	CreateServicePayload,
	Service,
	UpdateServicePayload,
} from './types'
import {
	parseCreateServiceBody,
	parseUpdateServiceBody,
	validateService,
	validateServices,
} from './validation'

function createImageFormData(file: File): FormData {
	const formData = new FormData()
	formData.append('file', file)
	return formData
}

export function createServicesApi(client: ApiClient = api) {
	return {
		getServices() {
			return client.get<Service[]>('/salons/current/services', {
				validateResponse: validateServices,
			})
		},
		getService(serviceId: string) {
			return client.get<Service>(
				`/salons/current/services/${encodeURIComponent(serviceId)}`,
				{ validateResponse: validateService },
			)
		},
		createService(payload: CreateServicePayload) {
			return client.post<Service, CreateServicePayload>(
				'/salons/current/services',
				payload,
				{
					validateBody: parseCreateServiceBody,
					validateResponse: validateService,
				},
			)
		},
		updateService(serviceId: string, payload: UpdateServicePayload) {
			return client.patch<Service, UpdateServicePayload>(
				`/salons/current/services/${encodeURIComponent(serviceId)}`,
				payload,
				{
					validateBody: parseUpdateServiceBody,
					validateResponse: validateService,
				},
			)
		},
		deleteService(serviceId: string) {
			return client.delete<void>(
				`/salons/current/services/${encodeURIComponent(serviceId)}`,
			)
		},
		addPhoto(serviceId: string, file: File) {
			return client.postForm<Service>(
				`/salons/current/services/${encodeURIComponent(serviceId)}/photos`,
				createImageFormData(file),
				{ validateResponse: validateService },
			)
		},
		deletePhoto(serviceId: string, photoId: string) {
			return client.delete<Service>(
				`/salons/current/services/${encodeURIComponent(serviceId)}/photos/${encodeURIComponent(photoId)}`,
				{ validateResponse: validateService },
			)
		},
	}
}

export const servicesApi = createServicesApi()

export function getServicesErrorMessage(error: unknown): string {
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
