'use cache'

import { cacheLife, cacheTag } from 'next/cache'

import { createApiClient } from '@/lib/api'

import { createModulesApi } from './api'
import { MODULES_CATALOG_CACHE_TAG } from './constants'
import type { ModuleDefinition } from './types'

function getServerApiBaseUrl(): string {
	return (
		process.env.API_URL ??
		process.env.NEXT_PUBLIC_API_URL ??
		'http://localhost:3001'
	).replace(/\/+$/, '')
}

const serverModulesApi = createModulesApi(
	createApiClient({
		baseUrl: getServerApiBaseUrl(),
		credentials: 'omit',
	}),
)

export async function getModulesCatalog(): Promise<ModuleDefinition[]> {
	cacheTag(MODULES_CATALOG_CACHE_TAG)
	cacheLife('hours')

	return serverModulesApi.getCatalog()
}
