import {
	ApiError,
	ApiValidationError,
	api,
	type ApiClient,
} from '@/lib/api'

import type {
	CurrentSalonModules,
	ModuleDefinition,
	SalonModuleConnection,
} from './types'
import {
	parseConnectModuleBody,
	validateCurrentSalon,
	validateModuleCatalog,
	validateSalonModule,
} from './validation'

export type ConnectModulePayload = {
	moduleId: string
	parentModuleId?: string
}

export function createModulesApi(client: ApiClient = api) {
	return {
		getCatalog() {
			return client.get<ModuleDefinition[]>('/modules', {
				validateResponse: validateModuleCatalog,
			})
		},
		getCurrentSalon() {
			return client.get<CurrentSalonModules>('/modules/salons/current', {
				validateResponse: validateCurrentSalon,
			})
		},
		connectModule(salonId: string, payload: ConnectModulePayload) {
			return client.post<
				SalonModuleConnection,
				ConnectModulePayload
			>(
				`/modules/salons/${encodeURIComponent(salonId)}`,
				payload,
				{
					validateBody: parseConnectModuleBody,
					validateResponse: validateSalonModule,
				},
			)
		},
		disconnectModule(salonId: string, moduleId: string) {
			return client.delete<void>(
				`/modules/salons/${encodeURIComponent(salonId)}/${encodeURIComponent(moduleId)}`,
			)
		},
	}
}

export const modulesApi = createModulesApi()

export function getModulesErrorMessage(error: unknown): string {
	if (error instanceof ApiValidationError) {
		return error.issues.join(' ')
	}
	if (error instanceof ApiError) {
		return error.messages.join(' ')
	}
	if (error instanceof Error && error.message) {
		return error.message
	}
	return 'Не удалось выполнить запрос к серверу'
}
