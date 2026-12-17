export {
	createModulesApi,
	getModulesErrorMessage,
	modulesApi,
	type ConnectModulePayload,
} from './api'
export { getModuleHref, getModuleIcon, isModuleId } from './catalog'
export { MODULES_CATALOG_CACHE_TAG } from './constants'
export { ModulesProvider, useModules } from './context'
export type {
	CurrentSalonModules,
	ModuleConnection,
	ModuleDefinition,
	ModuleId,
	ModuleStatus,
	ModuleTreeParent,
	SalonModuleConnection,
} from './types'
